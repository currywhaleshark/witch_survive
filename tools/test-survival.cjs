// Exercise real damage, healing, time and upgrade paths with a clean profile.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{sound=false;profile.dispatched=true;return document.fonts.ready});
  await p.evaluate(()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   const near=(a,b)=>Math.abs(a-b)<1e-6;
   const bleed=g=>{g.bleedUntil=g.t+.5;g.bleedTick=g.t;hazards(1/60)};
   const newRun=hero=>{
    home();selectWitch(hero);start();
    game.mobs=[];game.spawn=1e5;
    return game;
   };
   for(const [id,name,hp,tile] of [['gear','방패전개',100,0],['glass','거울분신',90,1],['thread','상처 꿰매기',120,2],['spore','록샤인 향로',110,3]]){
    const g=newRun(id);
    ok(g.maxHP===hp&&g.hp===hp&&$('survivalName').textContent===name,'base stats '+id);
    ok(survivalReady(g)&&g.upgrade.survival===1&&!g.survival.censer,'clean start '+id);
    ok($('survivalHud').getAttribute('aria-label').includes(name),'HUD '+id);
    ok($('survivalEffect').hidden&&$('survivalHud').querySelector('i').hidden,'clean timers '+id);
    const icon=skillTile(img.survival,tile).toDataURL();
    pause();
    for(const selector of ['#survivalName','#survivalHud','#survivalEffect','.survivalRecord']){
     ok(document.querySelector(selector+' canvas').toDataURL()===icon,selector+' icon '+id);
    }
    resume();
    ok(describeCard('survival')[3].toDataURL()===icon,'upgrade icon '+id);
    for(const skill of ['turret','storm','coil','area','power','crit'])upgradeSkill(skill);
    for(let rank=2;rank<=5;rank++){
     const [,kind,,,next,cap]=describeCard('survival');
     ok(availableSkills().includes('survival')&&kind==='생존기'&&next===rank&&cap===5,'eligible '+id);
     upgradeSkill('survival');
    }
    upgradeSkill('survival');
    ok(!availableSkills().includes('survival')&&g.upgrade.survival===5,'cap '+id);
    ok(!readyPaths('survival').length&&!upgradeHint('survival')&&!evolutionOptions().length,'no evolution '+id);
    ok(g.weapons.length===4&&g.passives.length===3&&!g.passives.includes('survival'),'slots '+id);
    hurt(id==='glass'?hp:70);
    refresh();
    ok($('survivalEffect').hidden===(id==='thread'),'instant heal has no duration '+id);
    ok($('survivalHud').getAttribute('aria-label').includes('재사용까지 30초'),'cooldown '+id);
    if(id==='gear')ok(g.immune===6,'max shield');
    if(id==='glass')ok(g.immune===3.5&&g.hp===hp,'max mirror');
    if(id==='thread')ok(g.hp===105,'max stitches');
    if(id==='spore')ok(near(g.survival.censer.amount,9.9),'max censer');
   }

   let g=newRun('gear');
   hurt(39);ok(g.hp===61&&survivalReady(g),'above threshold');
   g.t=2;g.immune=0;hurt(1);
   ok(g.hp===60&&g.immune===4&&g.survival.readyAt===32,'shield on threshold');
   hurt(90);bleed(g);ok(g.hp===60,'block contact and bleed');
   g.t=3;refresh();
   ok($('survivalHud').querySelector('b').textContent==='29s','live cooldown during shield');
   ok($('survivalEffect').style.getPropertyValue('--elapsed')==='25%','one second into four second shield');
   ok($('survivalHud').getAttribute('aria-label').includes('차단 3초 · 재사용까지 29초'),'distinct timers');
   upgradeSkill('survival');g.t=4;refresh();
   ok($('survivalEffect').style.getPropertyValue('--elapsed')==='50%','rank applies on next cast');
   g.t=6;g.immune=0;hurt(5);ok(g.hp===55&&g.immune===1.15,'shield expired');
   refresh();ok($('survivalEffect').hidden&&$('survivalHud').textContent==='26s','effect ends before recharge');
   g.t=32;g.immune=0;tickSurvival(g);ok(survivalReady(g),'wait for next hit');
   refresh();ok($('survivalHud').textContent==='2'&&$('survivalHud').querySelector('i').hidden,'rank on recharge');
   hurt(1);ok(g.immune===4.5,'shield rearmed at new rank');

   g=newRun('glass');
   ok(near(movementScale(),1.1),'base movement');
   upgradeSkill('speed');ok(near(movementScale(),1.14),'movement stacks');
   g.guard=.2;g.hp=10;hurt(10);
   ok(g.hp===2&&survivalReady(g),'check lethal after mitigation');
   g.immune=0;hurt(2.5);
   ok(g.hp===2&&g.immune===1.5&&g.survival.readyAt===30,'exact lethal hit');
   bleed(g);ok(g.hp===2,'follow-up bleed blocked');
   g.t=29.99;g.immune=0;hurt(10);ok(!g.hp,'one use per cooldown');
   g=newRun('glass');g.hp=1;bleed(g);
   ok(g.hp===1&&!survivalReady(g),'lethal bleed');
   g.t=30;g.immune=0;hurt(100);ok(g.hp===1&&g.survival.readyAt===60,'lethal hit after recharge');

   g=newRun('thread');hurt(70);
   ok(g.guard===.1&&g.hp===81,'guard before self-heal');
   g.hp=20;g.t=29.99;tickSurvival(g);ok(g.hp===20,'no early heal');
   upgradeSkill('survival');upgradeSkill('haste');
   g.t=30;tickSurvival(g);ok(g.hp===50&&g.survival.readyAt===60,'heal on recharge');
   g=newRun('thread');hurt(200);tickSurvival(g);ok(!g.hp,'no revival');

   g=newRun('spore');ok(g.pull===20,'base pickup');
   upgradeSkill('pull');ok(g.pull===35,'pickup stacks');
   hurt(44);
   const zone=g.survival.censer;
   ok(zone.x===g.x&&zone.y===g.y&&g.hp===71.5,'initial pulse');
   upgradeSkill('survival');
   g.x=zone.x+101;g.t=1;tickSurvival(g);ok(g.hp===71.5,'outside zone');
   refresh();ok($('survivalEffect').classList.contains('outside'),'out of range cue');
   ok(Math.abs(parseFloat($('survivalEffect').style.getPropertyValue('--elapsed'))-20)<=1,'censer keeps counting outside');
   g.x=zone.x+100;refresh();
   ok(!$('survivalEffect').classList.contains('outside'),'immediate return without waiting for the next tick');
   g.t=2;tickSurvival(g);tickSurvival(g);
   refresh();ok(!$('survivalEffect').classList.contains('outside'),'inside at boundary');
   ok(g.hp===77&&zone.amount===5.5,'re-enter at boundary, one pulse at original rank');
   for(let t=3;t<=5;t++){g.t=t;tickSurvival(g)}
   ok(g.hp===93.5&&!g.survival.censer,'final pulse and expiry');
   g.hp=77;g.t=30;tickSurvival(g);
   ok(near(g.hp,83.6)&&g.survival.censer.x===g.x,'recast at new position');
   g.hp=109;g.t=31;tickSurvival(g);ok(g.hp===110,'cap healing at max HP');
   g.hp=0;g.t=32;tickSurvival(g);ok(!g.hp,'zone cannot revive');
   state='capture';
  });
  const shot=key=>p.locator('#frame').screenshot({path:'check/survival-'+key+'.png'});
  for(const hero of ['gear','glass','thread','spore']){
   await p.evaluate(id=>{
    home();selectWitch(id);start();
    const g=game;
    hurt(id==='glass'?100:70);
    if(id==='spore')g.x+=58;
    g.t=.4;refresh();draw();state='capture';
   },hero);
   await shot(hero);
  }
  await p.setViewportSize({width:320,height:568});
  await p.evaluate(()=>{state='play';pause()});
  assert.equal(await p.textContent('.survivalLine strong'),'록샤인 향로 Lv.1');
  assert.equal(await p.textContent('.survivalLine span'),'장판 4.6초');
  assert.equal(await p.textContent('.survivalLine em'),'재사용까지 30초');
  await shot('pause');
  await p.evaluate(()=>{resume();showOffers(['survival','haste','spore'])});
  const card=p.locator('[data-skill="survival"]');
  assert.match(await card.textContent(),/록샤인 향로.*\n.*5%\s*→\s*6%/);
  await shot('upgrade');
  assert.equal(await p.evaluate(()=>game.t),.4);
  await card.tap();
  assert.deepEqual(await p.evaluate(()=>[state,game.upgrade.survival,game.survival.readyAt]),['play',2,30]);
  await p.setViewportSize({width:568,height:320});
  await p.evaluate(()=>{
   game.team=['gear','glass'].map(id=>({id,lv:4,link:true,cool:1,interval:3,volleys:0}));
   game.x=game.survival.censer.x+101;
   pause();
  });
  assert.match(await p.textContent('.survivalRecord'),/장판 .*범위 밖/);
  assert.ok(await p.evaluate(()=>{
   const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
   return bounds('.survivalRecord').bottom<=bounds('.statLine').top+1;
  }),'survival and stats fit with a linked pair');
  await p.evaluate(()=>{resume();showOffers(['survival','haste','spore'])});
  assert.ok(await p.locator('.popup').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),'upgrade and actions fit in landscape');
  assert.deepEqual(errors,[]);
  console.log('Four innate skills, base stats, mitigation, bleed, cooldown, area healing, restart, ranks and touch OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
