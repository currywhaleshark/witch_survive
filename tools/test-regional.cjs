// Playwright smoke test and deterministic checks for the five new patrol leaders.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   fs.mkdirSync('check/regional',{recursive:true});
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   await page.addInitScript(()=>{
     localStorage.setItem('nightMarket.engraving.v1',JSON.stringify({campaign:{
       clears:[6,4,3,2,1],route:4,hardLevels:[1,2,3,4,5],modes:[[],[],['fast'],[],['hard']]
     }}));
   });
   await page.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
   await page.waitForSelector('#start:enabled');
   await page.evaluate(()=>{
     sound=false;
     window.check=(ok,label)=>{if(!ok)throw Error(label)};
     const c=profile.campaign;
     check(c.clears.join()==='6,4,0,0,3,2,0,0,0,1'&&unlocked()===9&&c.route===9,'5 → 10');
     check(c.hardLevels.join()==='1,2,1,1,3,4,1,1,1,5'&&c.modes[4][0]==='fast'&&c.modes[9][0]==='hard','old modes');
     readCampaign(c);
     check(JSON.stringify(profile.campaign)===JSON.stringify(c),'idempotent migration');
     readCampaign({clears:[1,1,0,0,0],route:2});
     check(profile.campaign.route===4&&unlocked()===4,'retain last accessible district');
     readCampaign(c);
   });
   await page.tap('#start');
   assert.equal(await page.locator('.stageRail button').count(),10);
   assert.equal(await page.textContent('.route h3'),'시계탑 광장');
   await page.tap('[data-route="3"]');
   await page.screenshot({path:'check/regional/briefing.png'});
   await page.tap('#dispatch');
   await page.waitForFunction(()=>state==='play'&&game.t>.1);
   await page.keyboard.down('ArrowUp');
   await page.waitForFunction(()=>game.y<-40);
   await page.keyboard.up('ArrowUp');
   await page.evaluate(()=>{
     check(game.route===3&&game.district.bounds.x===Infinity,'wrong dispatch');
     state='capture';
     window.resetDistrict=route=>{
       home();profile.campaign.route=route;selectWitch('gear');start();state='capture';
       const g=game;
       g.t=g.reinforce;g.mobs=[];g.immune=0;g.guard=0;g.banner=0;
       warmEncounterArt(g);patrolWave(g);
       return g;
     };
   });
   const tests=[[2,'rim'],[3,'impeller'],[6,'drum'],[7,'chain'],[8,'banner']];
   for(const [route,kind] of tests){
     await page.evaluate(async({route,kind})=>{
       const g=resetDistrict(route),m=g.mobs[0],s=regionalSkills[kind];
       check(m.kind===kind&&m.foe===localFoes[kind]&&g.specialists.includes(m),'patrol '+kind);
       for(const id of Object.keys(regionalSkills)){
         check(Boolean(g.foeImages[localFoes[id].sheet])===(id===kind),'art leakage '+id);
       }
       await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
       const im=g.foeImages[m.foe.sheet];
       check(im.naturalWidth===960&&im.naturalHeight===768,'sheet dimensions');
       if(g.scenery)await g.scenery.decode();
       g.mobs=[m];g.specialists=[m];g.banner=0;$('wave').hidden=true;
       Object.assign(m,{x:kind==='impeller'?0:82,y:-126,cool:0,arriving:0});
       const ally=spawn(0,0,'mob','ring');
       Object.assign(ally,{x:39,y:-74,hp:500,max:500});
       for(const [x,y] of [[-103,110],[-52,136],[98,104],[-65,-115],[107,-70]]){
         const o=spawn(0,0,'mob','ring');o.x=x;o.y=y;
       }
       enemyStep(m,.01);
       check(m.wind===s.wind&&m.attack===kind,'windup '+kind);
       g.t+=s.wind*.65;enemyStep(m,s.wind*.65);
       check(g.hp===g.maxHP&&!g.lobs.length&&!(m.pullUntil>g.t)&&!(ally.shelterUntil>g.t),'early effect '+kind);
       if(kind==='chain'){g.t=23;stepDeckFire(g)}
       refresh();draw();
     },{route,kind});
     if(process.env.TEST_WEBGL)assert.ok(await page.evaluate(()=>market.active),'WebGL unavailable '+kind);
     const snap=phase=>page.screenshot({path:'check/regional/'+kind+'-'+phase+'.png'});
     await snap('wind');
     await page.evaluate(kind=>{
       const g=game,m=g.mobs[0],s=regionalSkills[kind];
       g.t+=m.wind;enemyStep(m,m.wind);
       if(s.air){
         check(g.lobs.length===1&&g.hp===g.maxHP,'airborne');
         g.t+=s.air*.52;
       }
       if(kind==='chain')check(g.hp<g.maxHP,'chain impact');
       if(kind==='banner')check(g.mobs[1].shelterUntil===g.t+3,'shelter');
       if(kind==='impeller')check(m.pullUntil>g.t,'suction');
       refresh();draw();
     },kind);
     await snap('hit');
     await page.evaluate(({kind,route})=>{
       const g=game,m=g.mobs[0],s=regionalSkills[kind];
       if(s.air){
         const p=g.lobs[0];m.hp=0;g.t=p.at-.01;hazards(.01);
         check(g.hp===g.maxHP,'early impact');
         g.t=p.at;hazards(.01);
         check(g.hp<g.maxHP&&!g.lobs.length,'landing after death');
       }
       if(kind==='impeller'){
         const second=spawn(0,0,'impeller');Object.assign(second,{x:0,y:-141,pullUntil:g.t+2});
         hazards(.1);check(Math.abs(g.y+7.4)<.001,'non-stacking pull');
         m.hp=second.hp=0;const y=g.y;hazards(.1);check(y===g.y,'dead pump');
       }
       if(kind==='banner'){
         const o=g.mobs[1];g.power=1;
         const other=spawn(0,0,'banner');Object.assign(other,{x:m.x+5,y:m.y});
         const elite=spawn(0,0,'elite');
         releaseRegionalCast(g,other,s);
         check(!elite.shelterUntil&&m.shelterUntil===g.t+3,'caster and elite');
         hit(o,10);check(o.hp===494,'non-stacking 40% damage reduction');
         g.t+=3;hit(o,10);check(o.hp===484,'veil expiry');
       }
       if(s.air||kind==='chain'){
         const game2=resetDistrict(route),a=game2.mobs[0];
         Object.assign(a,{x:150,y:0,cool:0,arriving:0});
         enemyStep(a,.01);game2.y=93;enemyStep(a,s.wind+.01);
         game2.t+=1;hazards(.01);
         check(game2.hp===game2.maxHP,'sidestep '+kind);
       }
       startBoss(game.bosses[0]);check(!game.specialists.length&&!game.lobs.length,'boss transition');
     },{kind,route});
   }
   await page.evaluate(()=>{
     for(const route of [3,7]){
       const g=resetDistrict(route),b=g.district.bounds;
       for(const x of [-1,1])for(const y of [-1,1]){
         g.x=x*1900;g.y=y*2000;market.updateLayout(g,W,H);market.resolve(g.shops,g,10);
         check(Math.abs(g.y)===b.y-10&&Math.abs(g.x)===(route===3?1900:b.x-10),'bounds');
         market.updateLayout(g,W,H);g.mobs=[];
         for(let i=0;i<32;i++){
           const m=edgeSpawn('mob',TAU*i/32);
           check(Math.abs(m.x)+m.r<=b.x&&Math.abs(m.y)+m.r<=b.y&&distance(m,g)>100,'wall entry');
         }
         startRing();
         check(market.clearLength(g.shops,g,g.encirclement.exit,215,10)>=214.9,'blocked escape');
       }
     }
     const deck=resetDistrict(7);deck.y=-228;deck.t=23;stepDeckFire(deck);
     check(deck.hp===deck.maxHP&&deck.deckFire,'fire warning');
     deck.t=deck.deckFire.at;stepDeckFire(deck);check(deck.hp<deck.maxHP,'burning rail');
     const town=resetDistrict(8),base=movementScale();
     Object.assign(town,townClock(town));check(movementScale()===base*.82,'4:47 shadow');
   });
   assert.deepEqual(errors,[]);
   console.log('10 routes, save migration, art, patrols, warnings, dodges, collision, buffs and stage boundaries OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
