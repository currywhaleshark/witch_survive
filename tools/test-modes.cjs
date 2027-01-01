// Use a fresh browser profile and the built game, or pass the published URL.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   fs.mkdirSync('check',{recursive:true});
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const snap=name=>p.screenshot({path:'check/mode-'+name+'.png'});
   await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
   const ready=async()=>{
     await p.waitForSelector('#start:enabled');
     await p.evaluate(async()=>{sound=false;await document.fonts.ready});
   };
   await ready();
   await p.evaluate(()=>{
     readCampaign({clears:[1,0],modes:[['hard','hard','bogus'],['fast']]});
     if(profile.campaign.modes.flat().join()!=='hard')throw Error('locked or malformed modes');
     readCampaign({clears:[1,0]});saveProfile();
   });
   await p.tap('#start');
   await p.tap('[data-route="1"]');
   assert.ok(await p.isDisabled('#chooseModes'));
   assert.ok(await p.isEnabled('#dispatch'));
   await snap('locked');
   await p.tap('[data-route="0"]');
   await p.tap('#chooseModes');
   await p.tap('[data-mode=hard]');
   await snap('one');
   await p.keyboard.press('Escape');
   assert.equal(await p.evaluate(()=>state+' '+profile.campaign.modes[0].length),'office 0');
   await p.tap('#chooseModes');
   for(const id of ['hard','fast','endless'])await p.tap('[data-mode='+id+']');
   assert.equal(await p.textContent('#modeCoins'),'각인전 +60%');
   assert.deepEqual(await p.locator('#modeOdds b').allTextContents(),['15%','40%','31%','14%']);
   for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[430,932]]){
     await p.setViewportSize({width,height});
     const failures=await p.evaluate(()=>{
       const d=$('modeDialog'),bad=[];
       if(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)bad.push('scroll');
       for(const b of d.querySelectorAll('button')){
         const r=b.getBoundingClientRect();
         if(r.height<44||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.textContent);
       }
       return bad;
     });
     assert.deepEqual(failures,[],width+'x'+height);
     if(width===390||width===568)await snap('options-'+width);
   }
   await p.setViewportSize({width:390,height:844});
   await p.tap('#applyModes');
   assert.deepEqual(await p.locator('.threat b').allTextContents(),['140%','125%','120%']);
   await p.tap('#chooseModes');await p.tap('[data-mode=fast]');
   await p.tap('#cancelModes');
   await p.tap('[data-route="1"]');await p.tap('[data-route="0"]');
   assert.match(await p.textContent('.route p'),/하드 · 무한 · 배속/);
   await snap('briefing');
   await p.reload();await ready();await p.tap('#start');await p.tap('#dispatch');
   await p.evaluate(()=>{
     if(!game.endless||game.speedFactor!==2||game.coinBonus!==60)throw Error('dispatch from saved modes');
     pause();
   });
   await snap('pause');
   await p.evaluate(()=>{
     const ok=(value,msg)=>{if(!value)throw Error(msg)};
     const c=profile.campaign;
     c.clears.fill(1);
     for(let i=0;i<districts.length;i++){
       let previous=0;
       for(let count=0;count<=3;count++){
         const weights=clearOdds(i,count);
         ok(weights.reduce((a,b)=>a+b)===100&&weights.slice(0,districts[i].min).every(v=>!v),'guaranteed rank');
         ok(weights[3]>previous,'rarity did not improve');previous=weights[3];
       }
     }
     ok(gearOdds.join()==='60,28,10,2','gacha unchanged');
     c.route=1;
     for(let bits=0;bits<8;bits++){
       const modes=c.modes[1]=['hard','endless','fast'].filter((_,i)=>bits&(1<<i));
       start();const g=game;
       ok(g.endless===!!(bits&2)&&g.district.hp===districts[1].hp*(bits&1?1.4:1),'mode combination '+bits);
       // Advance exactly one wall frame without scheduling an extra animation loop.
       const raf=window.requestAnimationFrame;
       try{
         window.requestAnimationFrame=()=>0;
         loop(last+1000/60);
         ok(Math.abs(g.t-(bits&4?2:1)/60)<1e-6,'fixed step speed');
       }finally{window.requestAnimationFrame=raf}
       const purse=profile.coins;
       for(let i=0;i<5;i++)bankCoins(1);
       ok(g.coins===5+modes.length&&profile.coins-purse===g.coins,'coin carry');
       openBox({type:'royal',final:true,x:0,y:0});
       ok(g.coins===30+6*modes.length,'chest payout');
       if(!g.endless){
         g.t=LIMIT;tick(1/60);
         ok(state==='end'&&!g.won,'ordinary timeout');
       }
     }
     const g=game,initial=c.bag.length,clears=c.clears[1],purse=profile.coins;
     for(let lap=0;lap<2;lap++){
       if(lap){
         g.t=g.roundStart+80;waves(1/60);
         ok(g.elite&&g.elite.hp>2000,'repeat elite');
         g.t=g.roundStart+123;waves(1/60);
         ok(g.horde?.count===56&&streetLimit(g)===168,'repeat horde and crowd limit');
         g.t+=3;waves(1/60);
       }
       for(const spec of g.bosses){
         g.t=g.roundStart+spec.at-4;waves(1/60);refresh();
         ok(g.bossWarning===spec&&$('bossCountdown').textContent==='4','repeat warning');
         g.t+=4;waves(1/60);refresh();
         ok(g.boss?.spec===spec&&$('bossTime').textContent==='∞','repeat boss');
         if(!lap&&spec===g.bosses[0]){
           g.t+=1250;tick(1/60);
           ok(state==='play'&&g.boss,'unlimited boss fight');
         }
         g.boss.hp=0;beatBoss();
       }
       clearDistrict(g);
       ok(!g.victory&&g.laps===lap+1&&!g.cleared&&c.clears[1]===clears+lap+1,'next round');
       ok(c.bag.length===initial+lap+1&&g.prize.rank>=1,'one gear per round');
       ok(profile.coins-purse===56*(lap+1),'district coins');
     }
     refresh();draw();pause();
   });
   await p.tap('[aria-controls=leaveDialog]');
   await p.tap('#confirmLeave');
   assert.match(await p.textContent('#summary'),/장비 2개/);
   assert.equal(await p.evaluate(()=>state),'end');
   await snap('result');
   await p.reload();await ready();
   assert.deepEqual(await p.evaluate(()=>[profile.campaign.bag.length,profile.campaign.clears[1]]),[2,3]);
   await p.evaluate(()=>{
     const c=profile.campaign;
     c.route=0;c.modes[0]=['endless'];start();
     game.hp=0;tick(1/60);
     if(state!=='end'||game.won||c.bag.length!==2)throw Error('no prize for incomplete round');
     c.modes[0]=['hard','fast'];start();
     const g=game;
     g.cleared=3;g.t=1140;waves(1/60);
     if(g.boss.max!==Math.round(12200*1.4))throw Error('hard boss HP');
     g.boss.hp=0;beatBoss();
     if(!g.victory||c.bag.length!==3)throw Error('normal victory with modifiers');
     openBox(g.drops.find(p=>p.final));
     if(g.coins!==35)throw Error('modified final box');
     finish(true);home();briefing(0);
   });
   await p.tap('#chooseModes');
   await p.tap('[data-mode=hard]');await p.tap('[data-mode=fast]');
   await p.tap('#applyModes');
   await p.tap('#dispatch');
   assert.deepEqual(await p.evaluate(()=>[game.modes,game.coinBonus,game.speedFactor]),[[],0,1]);
   await p.evaluate(()=>{
     readCampaign({clears:[1,1,1,1,1],route:4,modes:[[],[],[],[],['hard','endless']]});
     start();
     const g=game;
     g.cleared=3;g.t=1140;waves(1/60);
     if(g.boss.max!==58646)throw Error('hard tower finale');
     g.boss.hp=0;beatBoss();
     for(const [i,spec] of g.bosses.entries()){
       g.t=g.roundStart+spec.at;waves(1/60);
       if(g.boss.max!==(i===3?87969:59438))throw Error('second lap tower boss '+i);
       g.boss.hp=0;beatBoss();
     }
   });
   assert.deepEqual(errors,[]);
   console.log('Modes: district locks, persistence, layout, all 8 combinations, 2x clock, coins, odds and two endless rounds OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
