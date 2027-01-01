const {chromium}=require('playwright');
const fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url');
fs.mkdirSync('check',{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const errors=[];
 await page.addInitScript(()=>{
   let seed=1234;
   window.resetSeed=n=>{seed=n};
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 });
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const snap=async name=>page.screenshot({path:'check/'+name+'.png'});
 const url=process.argv[2]==='phone'?fs.readFileSync('check/phone.txt','utf8').trim():
   process.argv.find(arg=>arg.startsWith('http'))||pathToFileURL('night-shift.html').href;
 await page.goto(url);await page.waitForSelector('#start:enabled',{timeout:6000});await snap('title');
 for(const id of ['glass','thread','spore','gear']){
   await page.tap('#pick-'+id);await snap(id+'Title');
   await page.tap('#start');await page.tap('#dispatch');
   assert.equal(await page.evaluate(()=>game.hero),id);
   assert.equal(await page.evaluate(()=>{
     witchFire({x:game.x+100,y:game.y});return game.fire;
   }),{gear:.63,glass:.66,thread:.55,spore:.61}[id]);
   await page.evaluate(()=>{
     const extra={gear:['turret','artillery'],glass:['storm','lens'],thread:['shear','needle'],spore:['snare','flask']};
     for(const skill of [game.hero,...extra[game.hero]]){upgradeSkill(skill);upgradeSkill(skill)}
     game.t=3.2;
     game.fire=0;tick(1/60);draw();
   });
   await page.waitForTimeout(120);await snap(id+'Play');
   await page.evaluate(()=>{game.xp=game.need;tick(1/60);draw()});
   assert.equal(await page.locator('.card').count(),3);
   assert.ok(await page.evaluate(()=>![...$('options').children].some(c=>c.querySelector('b').textContent===friends[game.hero].name)));
   await page.locator('.card').first().tap();
   await page.evaluate(()=>{game.t=180;waves(.01)});
   assert.equal(await page.locator('.card').count(),2);
   await page.locator('.card').first().tap();
   assert.ok(await page.evaluate(()=>new Set([game.hero,...game.team.map(p=>p.id)]).size===3));
   await page.tap('#pause');await page.tap('.pauseLinks .secondary');await page.tap('#confirmLeave');
 }
 await page.setViewportSize({width:360,height:640});await snap('shortTitle');
 await page.setViewportSize({width:390,height:844});
 await page.tap('#start');await page.tap('#dispatch');await page.waitForTimeout(470);await snap('combat');
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 await page.evaluate(()=>{game.need=100});
 await touch('touchStart',150,560);await touch('touchMove',212,558);
 await page.waitForFunction(()=>game.x>5,null,{timeout:5000});
 await page.evaluate(()=>{if(state==='play'){game.xp=game.need;tick(1/60);draw()}});
 await touch('touchEnd');await snap('level');assert.equal(await page.evaluate(()=>state),'level');
 await page.locator('.card').nth(1).tap();await page.waitForTimeout(400);
 await page.waitForFunction(()=>game.team.length===1);
 assert.ok(await page.evaluate(()=>game.team[0].id==='thread'&&!stick));
 await page.tap('#pause');assert.equal(await page.evaluate(()=>state),'pause');await snap('paused');
 await page.tap('#options button');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 assert.equal(await page.evaluate(()=>state),'pause');
 await page.tap('#options button');
 await page.evaluate(()=>{game.hp=1;game.immune=0;spawn(0,1);tick(1/60)});
 assert.equal(await page.evaluate(()=>state),'end');await page.tap('#options button');
 assert.ok(await page.evaluate(()=>game.hp===100&&game.level===1&&game.guns.length===0));
 assert.deepEqual(await page.evaluate(()=>Array.from({length:8},(_,i)=>direction(i*Math.PI/4))),[0,1,2,3,4,5,6,7]);
 assert.deepEqual(await page.evaluate(()=>[img.hero,img.mob,img.turret].map(i=>i.width/(i.height/8))),[9,8,1]);
 assert.deepEqual(await page.evaluate(async()=>{
   prepareBossArt(game,bosses[0]);
   const sheet=game.bossArt.image;
   await sheet.decode();
   return [img.chalk,img.vendor,img.fuse,sheet].map(i=>i.width/(i.height/8));
 }),[10,10,10,10]);
 await page.evaluate(()=>{
   sound=false;start();game.t=250;game.stage=4;game.mobs=[];game.team=[{id:'glass',link:true},{id:'thread',link:true}];showTeam();
   const m=spawn(-1.05,165,'chalk');m.cool=0;enemyStep(m,.02);
   spawn(-2,193,'vendor');spawn(2.37,139,'fuse');
   for(let i=0;i<30;i++)spawn(i*.95,190+Math.random()*95);
   for(const [type,dx] of [['magnet',-74],['heart',74]])game.drops.push({x:dx,y:50,type});
   game.bombs.push({x:70,y:160,life:1.8,fromX:-100,fromY:150});game.cans.push({x:-90,y:-80,a:.75,life:1});
   refresh();draw();state='capture';
 });
 await snap('mixed');
 await page.evaluate(()=>{
   start();game.t=240;game.stage=4;game.team=[{id:'spore',link:true},{id:'glass',link:true}];showTeam();
   waves(.01);game.banner=0;const b=game.boss;b.cool=0;b.y=-164;b.cycle=1;enemyStep(b,.01);
   refresh();draw();state='capture';
 });
 await snap('boss');
 for(let i=1;i<4;i++){
   await page.evaluate(i=>{
     start();game.cleared=i;game.t=bosses[i].at;game.mobs=[];waves(.01);
     game.drops=[{type:'coin',x:-100,y:50},{type:'elite',x:82,y:50},{type:'royal',x:0,y:135}];
     const m=game.boss;m.cool=0;m.y=-170;enemyStep(m,.01);refresh();draw();state='capture';
   },i);
   await snap('boss'+i);
 }
 await page.evaluate(()=>{
   start();game.t=38;game.nextBreach=43;game.velocity=154;game.face=.68;
   game.mobs=[];waves(.016);refresh();draw();state='capture';
 });
 await snap('hound');
 assert.ok(await page.locator('#wave').isHidden());
 await page.evaluate(()=>{
   start();game.t=96;game.stage=1;game.nextBreach=99;game.face=.46;
   game.mobs=[];waves(.016);refresh();draw();state='capture';
 });
 assert.ok(await page.evaluate(()=>game.mobs.every(m=>Math.abs(m.x)>W/2+50||Math.abs(m.y)>H*(m.y<0?.46:.54)+50)));
 await snap('ringEntry');
 await page.evaluate(()=>{
   if(game.mobs.length!==23||!game.mobs.every(m=>m.formation===game.encirclement))throw Error('first ring entry');
   // Only paths intersecting a solid shop break formation to go around it.
   for(const m of game.mobs){
     const length=(m.entry-RING_RADIUS)*(1-(1-1/1.1)**2);
     m.clearPath=market.clearLength(game.shops,m,m.inward,length,m.r)>=length;
   }
   for(let f=0;f<60;f++){game.t+=1/60;for(const m of game.mobs)enemyStep(m,1/60)}
   draw();
 });
 await snap('ring');
 assert.ok(await page.locator('#wave').isHidden());
 const encounterChecks=await page.evaluate(()=>{
   const ok=(v,name)=>{if(!v)throw Error(name)};
   const g=game,r=g.encirclement;
   ok(r&&g.mobs.length===23&&g.mobs.every(m=>!!m.formation===m.clearPath),'first ring paths');
   ok(g.nextBreach>=r.end,'no new breach during ring');
   for(let f=0;f<88;f++){
     g.t+=1/60;g.x+=Math.cos(r.exit)*154/60;g.y+=Math.sin(r.exit)*154/60;
     waves(1/60);for(const m of g.mobs)enemyStep(m,1/60);
   }
   ok(g.hp===100&&distance(g,r)>RING_RADIUS,'walk through gap');
   g.t=r.end;waves(1/60);for(const m of g.mobs)enemyStep(m,1/60);
   ok(!g.encirclement&&!g.mobs.some(m=>m.formation),'release ring');
   for(const dodge of [false,true]){
     start();const g=game;g.mobs=[];g.t=38;g.nextBreach=43;g.face=0;g.velocity=154;
     waves(1/60);const h=g.mobs.find(m=>m.kind==='hound');
     ok(h&&h.wind>0&&h.aimX>150&&Math.abs(h.aimY)<1,'intercept in front');
     const lock=h.lock;
     for(let f=0;f<90;f++){
       g.t+=1/60;if(f<15||!dodge)g.x+=154/60;else g.y+=154/60;
       enemyStep(h,1/60);
     }
     ok(h.lock===lock&&g.hp===(dodge?100:79),'fixed charge hit and dodge');
   }
   start();game.t=211;game.stage=3;waves(1/60);
   ok(game.mobs.filter(m=>m.formation).length===26,'late ring');
   game.t=240;waves(1/60);ok(!game.encirclement&&!game.mobs.some(m=>m.formation||m.kind==='hound'),'boss cleanup');
   start();ok(!game.houndIndex&&!game.ringIndex,'schedule reset');
   return 'intercept, dodge, escape route, reset OK';
 });
 console.log(encounterChecks);
 await page.evaluate(()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   start();const g=game;
   ok(HORDE_WAVES.length===7,'horde count');
   for(const [i,at] of [126,397,500,690,795,996,1100].entries()){
     g.mobs=[];g.t=at-3.1;scheduledWaves();ok(!g.horde,'early alarm');
     g.t=at-3;scheduledWaves();const wave=g.horde;
     const count=[24,32,36,40,44,50,56][i];
     ok(wave?.at===at&&wave.count===count,'horde schedule '+at);
     for(const n of [3,2,1]){
       g.t=at-n;scheduledWaves();refresh();
       ok(wave===g.horde&&!g.mobs.length&&!$('bossBar').hidden&&$('bossVitals').hidden,'no early enemies');
       ok($('bossAlert').textContent==='적이 몰려옵니다'&&$('bossCountdown').textContent===String(n),'horde countdown');
       ok($('hordeSide').textContent===(wave.side<0?'왼쪽':'오른쪽'),'approach direction');
     }
     g.t=at;scheduledWaves();scheduledWaves();refresh();
     ok(!g.horde&&$('bossBar').hidden&&g.mobs.length===count,'one pack per warning');
     ok(g.mobs.every(m=>m.kind==='mob'&&(m.x-g.x)*wave.side>W/2),'entry from announced edge');
   }
   start();game.t=123;scheduledWaves();ok(game.horde&&game.hordeIndex===1,'reset horde');
   game.mobs=Array(CROWD_LIMIT-3).fill({kind:'mob'});
   game.t=126;scheduledWaves();ok(game.mobs.length===CROWD_LIMIT,'bounded pack');
   start();game.t=123;scheduledWaves();startBoss(bosses[0]);
   ok(!game.horde,'boss cancels wave');
 });
 await page.setViewportSize({width:568,height:320});
 await page.evaluate(()=>{
   resize();start();const g=game;
   g.cleared=3;g.t=1097;g.shops=[];g.nextBreach=Infinity;
   for(const k in g.special)g.special[k]=Infinity;
   // Stop normal arrivals once only the reserved slots remain.
   while(g.mobs.length<112)edgeSpawn('mob');
   g.spawn=0;waves(1/60);
   if(g.horde?.count!==56||g.mobs.length!==112)throw Error('reserve late pack');
   g.t=1100;g.spawn=0;waves(1/60);
   if(g.mobs.length!==168)throw Error('late crowd limit');
   for(const m of g.mobs.slice(112)){
     enemyStep(m,1/60);
     if(m.hp<=0)throw Error('rear column disappeared on landscape entry');
   }
   state='capture';
 });
 await page.setViewportSize({width:390,height:844});
 console.log('Horde warnings, directions, density, cap and reset OK');
 const incoming=await page.evaluate(()=>{
   start();const g=game;g.mobs=[];g.guard=0;
   const measure=attack=>{
     g.hp=100;g.immune=0;attack();
     return 100-g.hp;
   };
   const contact=m=>measure(()=>{m.x=g.x;m.y=g.y;enemyStep(m,1/60)});
   const ranged=(m,attack)=>measure(()=>{
     Object.assign(m,{x:g.x,y:g.y,tx:g.x,ty:g.y,lock:0,attack});
     preparePattern(m);firePattern(m);
     hazards(m.targets.length?1:1/60);
     g.cans=[];g.bombs=[];
   });
   const hits={regular:contact(spawn(0,0)),heavy:contact(spawn(0,0,'mob','breach'))};
   spawnElite(ELITE_WAVES[0]);const elite=g.elite;
   hits.elite=contact(elite);
   Object.assign(elite,{dash:.5,remaining:100,lock:0});
   hits.eliteRush=contact(elite);
   startBoss(bosses[0]);
   hits.boss=contact(g.boss);
   g.guard=.25;hits.guarded=contact(g.boss);g.guard=0;
   // Damage follows the attacker, even when a boss and regular enemies coexist.
   hits.shots=[ranged(spawn(0,0,'vendor'),'can'),ranged(elite,'plaster'),ranged(g.boss,'can')];
   hits.mines=[ranged(spawn(0,0,'fuse'),'fuse'),ranged(elite,'fuse'),ranged(g.boss,'steam')];
   hits.breach=measure(()=>{g.breach={x:g.x,y:g.y,life:0};waves(1/60)});
   hits.bleed=measure(()=>{g.bleedUntil=3;g.bleedTick=0;hazards(1/60)});
   return hits;
 });
 assert.deepEqual(incoming,{regular:10,heavy:18,elite:20,eliteRush:25,boss:33,guarded:24.75,
   shots:[14,18,19],mines:[14,18,19],breach:22,bleed:2});
 const progression=await page.evaluate(()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   start();const g=game;
   const counts=Array.from({length:20},()=>({mob:0,hound:0,chalk:0,vendor:0,fuse:0,elite:0,tough:0}));
   const seen=new Set(),baseHP=[],variantHP=[];
   // Empty each spawn group to measure the schedule independent of the player's damage.
   for(let frame=0;frame<LIMIT*60;frame++){
     g.t=frame/60;g.mobs=[];g.elite=null;g.spawn-=1/60;waves(1/60);
     if(g.boss&&g.t>=g.boss.spec.at+35){g.boss=null;g.cleared++}
     const row=counts[g.stage];
     for(const m of g.mobs){
       if(m.kind==='boss')continue;
       row[m.kind]++;
       const v=m.variant;
       if(v){
         ok(g.t>=v.start&&g.foeImages[v.sheet],'variant timing and preload');
         seen.add(v.sheet);row.tough++;
       }
       if(g.stage===12&&m.kind==='mob'&&!m.big&&!m.fast&&!m.formation)(v?variantHP:baseHP).push(m.max);
     }
   }
   ok(seen.size===7,'all seven variants spawn');
   ok(counts.reduce((total,row)=>total+row.elite,0)===8,'eight elite hunts');
   ok(Math.min(...variantHP)>Math.max(...baseHP)&&baseHP.length&&variantHP.length,'armored shells have extra hp');
   for(const k of ['chalk','vendor','fuse','hound']){
     const active=counts.map(r=>r[k]).filter(Boolean);
     ok(Math.max(...active)>active[0],k+' spawn ramp');
   }
   ok(counts[12].tough>counts[2].tough&&counts[2].tough>counts[0].tough,'rising variant count');
   // Five-minute totals at 60 Hz including formations and 35 seconds per boss.
   // Keep the first five minutes unchanged, then build to ~13% more enemies.
   const previous=[1528,2836,3653,4498];
   previous.forEach((n,i)=>{
     const current=counts.slice(i*5,i*5+5).reduce((sum,row)=>sum+row.mob,0);
     const target=[1,1.04,1.095,1.133][i];
     ok(Math.abs(current/n-target)<.005,'wave size in act '+(i+1)+' = '+current);
   });
   const [mid,high]=VARIANTS.mob;
   ok(enemyHealth(1,null,0)===2,'opening shell HP');
   ok(enemyHealth(5,null,1080)===11,'late unarmored HP');
   ok(enemyHealth(5,mid,1080)===37*1.35&&enemyHealth(5,high,1080)===102*1.35,'late armored HP');
   for(const [t,scale] of [[300,1],[690,1.175],[1080,1.35],[1140,1.35]]){
     ok(enemyHealth(15,null,t,true)===enemyHealth(15,null,t)*scale,'heavy HP at '+t);
     ok(enemyHealth(15,mid,t,true)===enemyHealth(15,mid,t),'heavy variant bonus applied twice');
   }
   for(const v of Object.values(VARIANTS).flat()){
     ok(enemyHealth(5,v,240)===Math.round((5+v.hp)*1.25),'base armor in first act');
     const early=enemyHealth(5,v,300),middle=enemyHealth(5,v,660),late=enemyHealth(5,v,1080);
     ok(early<middle&&middle<late,'armor progression '+v.sheet);
     const armored=5+v.hp*(v.tier===2?6:4);
     ok(late===enemyHealth(armored,null,1080)*1.35,'late variant HP '+v.sheet);
   }
   start();game.t=1080;game.stage=18;game.cleared=3;game.spawn=0;game.restUntil=1085;
   game.shares[mid.sheet]=game.shares[high.sheet]=0;
   const breach=spawn(0,180,'mob','breach');
   ok(breach.big&&!breach.variant&&breach.hp===28*1.35,'heavy spawn HP');
   waves(1/60);ok(game.spawn===1,'preserve rest cadence');
   game.t=1140;game.spawn=0;waves(1/60);
   ok(game.boss.max===12200&&game.spawn===1/(2.1+3*.4),'final boss HP and reinforcements');
   ok(streetLimit(game)===156,'boss limit');
   start();ok(!Object.keys(game.shares).length,'variant reset');
   return counts;
 });
 console.table(progression);
 await page.evaluate(async()=>{
   start();const g=game;g.t=276;g.stage=4;g.mobs=[];state='capture';
   warmEncounterArt(g);
   await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
   for(const [kind,list] of Object.entries(VARIANTS)){
     for(const v of list){
       const image=g.foeImages[v.sheet];
       if(image.naturalWidth/image.naturalHeight!==(kind==='mob'?1:1.25))throw Error('variant frames '+v.sheet);
     }
     const y={mob:-200,chalk:-95,hound:105,vendor:210}[kind];
     for(let i=0;i<=list.length;i++){
       const m=spawn(0,0,kind);
       m.x=(i-list.length/2)*110;m.y=y;m.variant=list[i-1]||null;
       m.fast=m.big=false;if(kind==='mob')m.r=15;
       if(i)m.hp=m.max*.8;
     }
   }
   refresh();draw();state='capture';
 });
 await snap('variants');
 await page.evaluate(()=>{
   start();game.t=58;game.nextBreach=71;
   game.breach={x:94,y:70,life:.001};waves(.016);refresh();draw();state='capture';
 });
 await snap('steamPlay');
 const checks=await page.evaluate(()=>{
   const ok=(v,name)=>{if(!v)throw Error(name)};
   ok(game.vent?.end===65.7&&$('tip').hidden,'steam without hint');
   hazards(.016);ok(game.hp===100,'outside steam');
   game.x=94;game.y=70;hazards(.016);hazards(.016);
   ok(game.hp===84,'steam damage and immunity');
   game.t=game.vent.end;game.immune=0;hazards(.016);
   ok(!game.vent&&game.hp===84,'steam expiry');
   start();game.t=44;game.nextBreach=57;
   game.breach={x:80,y:70,life:.001};waves(.016);ok(!game.vent,'early manhole');
   game.t=239;game.nextBreach=310;
   game.breach={x:80,y:70,life:.001};waves(.016);ok(game.vent,'late manhole');
   game.t=240;waves(.016);ok(!game.vent,'clear steam for boss');
   start();const g=game;
   ok($('time').textContent==='20:00','twenty minute clock');
   ok(g.nextHeart>=42,'heart pacing');
   for(const [kind,t] of [['magnet',24],['heart',57],['heart',58]]){
     if(t===58)g.nextMagnet=100;
     g.t=t;const m=spawn(0,80);hit(m,100);
     if(t===57&&g.drops.at(-1)?.type==='magnet')continue;
     ok(g.drops.some(p=>p.type===kind),'loot from enemy '+kind);
   }
   g.t=0;g.stars=[];g.drops=[];g.xp=0;
   // Keep the two test stars isolated from XP earned by auto-fire.
   g.mobs=[];g.spawn=g.fire=3;
   g.drops.push({type:'heart',x:0,y:0});pickups();ok(g.drops.length===1,'reserve heart');
   g.hp=55;pickups();ok(g.hp===85&&!g.drops.length,'heal');
   g.stars.push({x:1320,y:1115,value:1,age:0});g.drops.push({x:0,y:0,type:'magnet'});pickups();
   ok(g.stars[0].pull,'magnet');
   g.stars.push({x:-300,y:0,value:1,age:0});
   for(let f=0;f<100;f++)tick(1/60);
   ok(g.xp===1.70,'magnet collection at 85%');
   g.t=90;g.team=[{id:'spore',link:false}];waves(.01);ok(g.team[0].link,'link');
   g.t=180;waves(.01);ok(state==='level'&&$('options').children.length===2,'second picker');
   $('options').firstChild.click();ok(g.team.length===2&&g.team[1].link,'second');
   g.t=240;waves(.01);ok(g.boss?.hp>0,'boss');
   g.boss.y=-150;g.boss.cool=0;enemyStep(g.boss,.01);enemyStep(g.boss,1);
   ok(g.cans.length===7,'fan attack');
   g.boss.cool=0;g.boss.recover=0;enemyStep(g.boss,.01);enemyStep(g.boss,1.2);
   ok(g.boss.dash>0,'boss dash');
   g.t=g.deadline-.001;tick(1/60);ok(state==='end'&&!g.won,'timeout');
   start();ok(!game.boss&&!game.cans.length&&!game.team.length&&!game.drops.length,'reset');
   game.need=1e8;game.team=[{id:'glass',lv:1},{id:'thread',lv:1}];
   for(let i=0;i<4;i++){
     game.t=bosses[i].at;waves(.01);ok(game.boss.spec===bosses[i],'boss order');
     ok(game.boss.hp===[1650,4050,6950,12200][i]&&game.boss.max===game.boss.hp,'boss starting HP');
     hit(game.boss,game.boss.max);tick(1/60);
     const box=game.drops.find(p=>p.type==='royal');
     ok(state==='play'&&box,'boss chest');
     const {x,y}=box;
     game.magnetUntil=game.t+6;
     for(let j=0;j<50;j++)pickups();
     ok(game.boxes===i&&box.x===x&&box.y===y&&!box.pull,'stationary boss chest during magnet');
     game.x=x;game.y=y;pickups();pickups();
     ok(game.boxes===i+1&&!game.drops.includes(box),'walk to each boss chest');
   }
   ok(state==='play'&&game.victory.collected,'time to collect final reward');
   for(let i=0;i<60;i++)tick(1/60);
   ok(state==='end'&&game.won&&game.cleared===4&&game.boxes===4,'four bosses');
   start();game.t=1199.999;tick(1/60);ok(!game.won&&state==='end','final timeout');
   return 'items, four bosses, win, timeout and reset OK'
 });
 console.log(checks);
 await page.evaluate(()=>{start();game.drops=[{type:'coin',x:0,y:0,value:19}];pickups();finish(false)});
 const balance=await page.evaluate(()=>profile.coins);
 await page.tap('.forgeLink');await snap('shop');
 assert.equal(await page.locator('#staff img').getAttribute('alt'),'커피를 든 마레');
 await page.tap('[data-key="power"]');
 await snap('stamped');
 assert.equal(await page.locator('#staff img').getAttribute('alt'),'도장을 찍는 마레');
 await page.reload();await page.waitForSelector('#start:enabled');
 assert.deepEqual(await page.evaluate(()=>[profile.coins,profile.power]),[balance-18,1]);
 await page.setViewportSize({width:360,height:640});
 await page.tap('#forge');await snap('shopSmall');await page.tap('#leaveOffice');
 assert.equal(await page.evaluate(()=>state),'title');
 await page.setViewportSize({width:390,height:844});await page.tap('#start');await page.tap('#dispatch');
 assert.equal(await page.evaluate(()=>game.power),1.1);
 await page.evaluate(()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   for(const [kind,list] of Object.entries(VARIANTS))for(const variant of list){
     start();const g=game;g.mobs=[];const m=spawn(0,kind==='hound'?5:88,kind);
     m.variant=variant;m.cool=0;enemyStep(m,.016);enemyStep(m,1);
     const count={'plaster.webp':3,'roster.webp':3,'brass.webp':5,'counter.webp':6}[variant.sheet];
     if(count)ok(g.cans.length===count,variant.sheet);
     if(variant.sheet==='roster.webp')ok(g.cans.every(p=>p.chill),'chill');
     if(variant.sheet==='iron.webp')ok(g.bleedUntil>0,'bleed');
     if(variant.sheet==='hatch.webp')ok(m.dash>0,'shell charge');
     if(variant.sheet==='grate.webp')ok(g.bombs.length===1,'grate mine');
   }
   start();const g=game;
   for(let t=0;t<LIMIT;t+=5){
     g.t=t;
     for(const kind of ['mob','hound','chalk','fuse','vendor']){
       loot({kind,x:0,y:0});
       for(const variant of VARIANTS[kind]||[])loot({kind,variant,x:0,y:0});
     }
     loot({kind:'mob',big:true,x:0,y:0});
   }
   const drops=[...new Set(g.drops.map(p=>p.type))].sort();
   ok(drops.join(',')==='coin,heart,magnet','only coins, hearts and magnets from non-elites');
   for(const spec of bosses){
     start();game.t=spec.at;startBoss(spec);
     const m=game.boss;
     for(const attack of spec.attacks){
       m.attack=attack;m.lock=0;m.tx=0;m.ty=0;preparePattern(m);
       ok(attack==='rush'||m.targets.length+m.rays.length>0,'boss pattern '+attack);
     }
   }
 });
 console.log('seven variant attacks, regular loot and four boss patterns OK');
 await page.evaluate(async()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   for(let i=0;i<ELITE_WAVES.length;i++){
     start();
     const g=game,wave=ELITE_WAVES[i];
     g.mobs=[];g.t=wave.at;g.cleared=Math.floor(i/2);
     state='capture';warmEncounterArt(g);
     const image=g.foeImages[wave.spec.art.sheet];
     await image.decode();
     scheduledWaves();scheduledWaves();
     const m=g.elite;
     ok(m&&g.mobs.filter(o=>o.kind==='elite').length===1&&m.max===m.hp,'one elite per wave');
     ok(m.hp===[145,295,515,858,1352,1829,2498,3276][i],'elite starting HP '+wave.at);
     ok(image.complete&&distance(g,m)>120,'loaded elite and safe entry');
     for(const attack of m.spec.attacks){
       g.cans=[];g.bombs=[];
       Object.assign(m,{x:g.x+120,y:g.y,cool:0,wind:0,dash:0,recover:0});
       enemyStep(m,.01);
       ok(m.attack===attack&&m.wind>0&&(attack==='rush'||m.targets.length+m.rays.length),'elite telegraph');
       enemyStep(m,1);
       ok(m.dash>0||g.cans.length||g.bombs.length,'elite attack');
     }
     hit(m,m.max*2);hit(m,m.max*2);
     ok(!g.elite&&g.drops.length===1&&g.drops[0].type==='elite','one chest per elite');
     pickups();ok(!g.boxes&&g.drops.length===1,'walk to the elite chest');
     g.upgrade[g.hero]=7;upgradeSkill('haste');upgradeSkill('haste');
     Object.assign(g.drops[0],{x:g.x,y:g.y});pickups();pickups();
     ok(g.boxes===1&&g.evolutionBoxes===1&&!g.coins&&g.upgrade.haste===3,'elite chest rewards');
     ok($('treasure').querySelector('canvas')===market.chestArt('elite'),'matching reward icon');
   }
   start();game.t=80;scheduledWaves();game.t=188;scheduledWaves();
   ok(game.mobs.filter(m=>m.kind==='elite').length===1,'no stacked elites');
   startBoss(bosses[0]);
   ok(!game.elite&&!game.mobs.some(m=>m.kind==='elite')&&!game.drops.length,'boss clears live elite without loot');
   start();ok(!game.elite&&!game.eliteIndex,'elite schedule reset');
   game.mobs=[];game.spawn=game.fire=game.need=1e6;
   const collect=value=>{game.stars.push({x:game.x,y:game.y,value,age:0});tick(1/60)};
   for(let i=0;i<100;i++)collect(1);
   ok(game.xp===85,'exact XP with individual pickups');
   collect(2);collect(3);ok(game.xp===89.25,'all tiers reduced equally');
 });
 console.log('Elite waves, attacks, independent drops, evolution and XP rates OK');
 await page.evaluate(()=>{home();sound=false});
 if(process.argv.includes('--quick')){assert.deepEqual(errors,[]);return}
 const circleOnly=process.argv.includes('--circle');
 const sim=await page.evaluate(({circleOnly,trials})=>{
   const results=[],realRefresh=refresh;refresh=()=>{};
   for(let trial=0;trial<trials;trial++)for(const id of Object.keys(witches))for(let k=0;k<2;k++){
     for(const [key] of engravings)profile[key]=k?5:0;
     switchTo('title');selectWitch(id);
     window.resetSeed(456+trial);start();
     const evolvedAt=[],street=Array.from({length:4},()=>({samples:0,visible:0}));
     let max=0;
     for(let f=0;f<60*(LIMIT+VICTORY_SECONDS)+20;f++){
       const g=game;
       if(state==='level'){
         const cards=[...document.querySelectorAll('.card')];
         let which;
         if($('heading').textContent==='짝꿍 선택')which=cards[(trial+g.team.length)%cards.length];
         else if($('heading').textContent==='무기 진화'){which=cards[0];evolvedAt.push(Math.floor(g.t))}
         else {
           const order=[...(g.hp<52?['heal']:[]),g.hero,...g.weapons.flatMap(id=>Object.keys(weaponBook[id][4])).filter(id=>g.upgrade[id]<2),
             'haste','power','storm','turret','artillery','lens','coil',...g.weapons];
           for(const id of order){which=cards.find(el=>el.dataset.skill===id);if(which)break}
         }
         (which||cards[0]).click();
       }
       if(state==='end')break;
       const phase=f/[61,45,85][trial%3];
       stick={dx:32*Math.cos(phase),dy:32*Math.sin(phase),x:160,y:600};
       if(!circleOnly){
         if(g.vent&&distance(g.vent,g)<95){
           const a=angle(g.vent,g);stick.dx+=30*Math.cos(a);stick.dy+=30*Math.sin(a);
         }
         const r=g.encirclement;
         if(r&&distance(g,r)<205){
           stick.dx=32*Math.cos(r.exit);stick.dy=32*Math.sin(r.exit);
         }
         if(g.mobs.some(m=>m.kind==='hound'&&m.wind>.1))stick={dx:0,dy:0,x:160,y:600};
       }
       tick(1/60);max=Math.max(max,g.mobs.length);
       if(f%60===0&&!g.boss&&g.t>=g.restUntil&&g.t%300>=1&&g.t%300<240&&g.t<LIMIT){
         const act=street[Math.floor(g.t/300)];
         act.samples++;
         act.visible+=g.mobs.filter(m=>Math.abs(m.x-g.x)<W/2&&m.y-g.y>-H*.46&&m.y-g.y<H*.54).length;
       }
     }
     const g=game;
     const visible=street.map(s=>s.samples?(s.visible/s.samples).toFixed(1):'-').join('/');
     results.push({id,rank:k*5,t:Math.floor(g.victory?.time??g.t),hp:Math.ceil(g.hp),kills:g.kills,level:g.level,coins:g.coins,boxes:g.boxes,cleared:g.cleared,won:g.won,max,boss:Math.round(g.boss?.hp||0),evolutions:evolvedAt.join('/'),visible});
   }
   refresh=realRefresh;refresh();draw();return results;
 },{circleOnly,trials:process.argv.includes('--balance')?3:1});
 console.table(sim);
 await snap('result');
 await page.setViewportSize({width:360,height:640});await page.getByRole('button',{name:'한 판 더'}).tap();
 await page.evaluate(()=>{game.xp=game.need;tick(1/60);draw()});await snap('smallLevel');
 console.log('errors',errors);assert.deepEqual(errors,[]);
 if(!circleOnly)assert.ok(sim.some(r=>r.won));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
