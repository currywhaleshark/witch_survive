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
    const icon=skillTile(img.survival,tile).toDataURL();
    pause();
    for(const selector of ['#survivalName','#survivalHud','.survivalRecord']){
     ok(document.querySelector(selector+' canvas').toDataURL()===icon,selector+' icon '+id);
    }
    resume();
    ok(describeCard('survival')[3].toDataURL()===icon,'upgrade icon '+id);
    for(const skill of ['turret','storm','coil','area','power','crit'])upgradeSkill(skill);
    for(let rank=2;rank<=5;rank++){
     ok(availableSkills().includes('survival')&&describeCard('survival')[1]==='생존기 '+rank+'/5','eligible '+id);
     upgradeSkill('survival');
    }
    upgradeSkill('survival');
    ok(!availableSkills().includes('survival')&&g.upgrade.survival===5,'cap '+id);
    ok(!readyPaths('survival').length&&!upgradeHint('survival')&&!evolutionOptions().length,'no evolution '+id);
    ok(g.weapons.length===4&&g.passives.length===3&&!g.passives.includes('survival'),'slots '+id);
    hurt(id==='glass'?hp:70);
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
   g.t=6;g.immune=0;hurt(5);ok(g.hp===55&&g.immune===1.15,'shield expired');
   g.t=32;g.immune=0;tickSurvival(g);ok(survivalReady(g),'wait for next hit');
   hurt(1);ok(g.immune===4,'shield rearmed');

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
   g.x=zone.x+100;g.t=2;tickSurvival(g);tickSurvival(g);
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
  assert.match(await p.textContent('.survivalRecord'),/록샤인 향로 Lv.1.*발동 중/);
  await shot('pause');
  await p.evaluate(()=>{resume();showOffers(['survival','haste','spore'])});
  const card=p.locator('[data-skill="survival"]');
  assert.match(await card.textContent(),/록샤인 향로.*6%/);
  await shot('upgrade');
  assert.equal(await p.evaluate(()=>game.t),.4);
  await card.tap();
  assert.deepEqual(await p.evaluate(()=>[state,game.upgrade.survival,game.survival.readyAt]),['play',2,30]);
  assert.deepEqual(errors,[]);
  console.log('Four innate skills, base stats, mitigation, bleed, cooldown, area healing, restart, ranks and touch OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
