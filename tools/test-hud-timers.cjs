// Use a private profile with the offline build or a deployed URL.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('check',{recursive:true});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{sound=false;profile.dispatched=true;return document.fonts.ready});
  await p.evaluate(()=>{
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   const elapsed=el=>el.hidden?-1:parseFloat(el.style.getPropertyValue('--elapsed'));
   const status=id=>elapsed(document.querySelector('[data-status="'+id+'"]'));
   const weapon=id=>elapsed(document.querySelector('#slots [data-id="'+id+'"] .cooldown'));
   const newRun=hero=>{home();selectWitch(hero);start();game.mobs=[];game.spawn=100;return game};
   const target=()=>Object.assign(spawn(0,48),{x:48,y:0,hp:1e6,speed:0});
   const partnerRings=()=>[...document.querySelectorAll('#team .partnerSlot .cooldown')].map(elapsed);
   const comboRing=()=>elapsed(document.querySelector('#team .comboSlot .cooldown'));
   for(const skill of pairSkills){
    const g=newRun(Object.keys(witches).find(id=>!skill.ids.includes(id)));
    g.team=skill.ids.map((id,i)=>({id,lv:ALLY_MAX-i,link:true,cool:.1,volleys:0}));
    showTeam();support(.15);refresh();
    ok(!$('team').querySelector('.comboSlot')&&partnerRings().every(n=>n===-1),'locked or waiting '+skill.key);
    target();support(.16);refresh();
    ok(partnerRings().every(n=>n===0),'partners firing '+skill.key);
    g.team[0].cool*=.25;g.team[1].cool*=.5;g.team[1].lv++;showTeam();
    ok(partnerRings().join()==='75,50','preserve attack periods on level up '+skill.key);
    const middle=$('team').children[1];
    ok(middle.getAttribute('aria-label')===skill.name&&middle.querySelector('img').src===img[skill.icon.split('.')[0]].src,'combo icon '+skill.key);
    ok(comboRing()===-1,'ready '+skill.key);
    updateCombo(g);refresh();ok(comboRing()===0,'combo start '+skill.key);
    g.t=g.comboNext-g.comboPeriod/2;upgradeSkill('haste');refresh();
    ok(Math.abs(comboRing()-50)<=1,'combo progress '+skill.key);
    g.t=g.comboNext;g.mobs=[];g.team.forEach(p=>p.cool=0);support(.01);updateCombo(g);refresh();
    ok(comboRing()===-1&&partnerRings().every(n=>n===-1),'no target '+skill.key);
    target();updateCombo(g);refresh();
    ok(comboRing()===0&&g.comboPeriod<COMBO_INTERVAL,'faster next cast '+skill.key);
   }
   for(const [id,hero] of Object.entries(weaponOwner)){
    profile.campaign.starters[hero]=id;
    const g=newRun(hero);witchFire(target());refresh();
    ok(weapon(id)===0,'first cast '+id);
    g.fire*=.5;refresh();ok(weapon(id)===50,'primary progress '+id);
    g.fire=0;refresh();ok(weapon(id)===-1,'ready '+id);
    profile.campaign.starters[hero]=hero;
   }
   for(const id of Object.keys(weaponBook).filter(id=>!weaponOwner[id])){
    const g=newRun('gear');upgradeSkill(id);upgradeSkill('haste');
    if(targetRetry[id]||id==='needle'){
     witchSkills(1/60);refresh();ok(weapon(id)===-1,'waiting for target '+id);
    }
    target();g.clocks[id]=0;witchSkills(1/60);refresh();
    ok(weapon(id)===0,'cooldown start '+id);
    if(id==='lens')g.sweep=Math.PI;
    else g.clocks[id]*=.5;
    refresh();ok(weapon(id)===50,'cooldown progress '+id);
    upgradeSkill('haste');refresh();ok(weapon(id)===50,'redraw '+id);
   }
   let g=newRun('gear');
   ok(!$('team').childElementCount,'clear partner timers');
   upgradeSkill('turret');g.evolved.turret='haste';drawSlots($('slots'));
   witchSkills(1/60);machinery(1/60);refresh();ok(weapon('turret')===-1,'idle drone');
   target();machinery(.12);refresh();ok(weapon('turret')===0,'drone firing');
   g=newRun('gear');g.drops=[{type:'magnet',x:0,y:0}];pickups();
   g.cans=[{x:0,y:0,life:3,speed:0,a:0,damage:1,chill:true}];hazards(1/60);
   applyStatus(g,'bleed',3);refresh();
   ok(['bleed','slow','magnet','immune'].every(id=>status(id)===0)&&$('tip').hidden,'all statuses');
   g.t=.325;g.immune-=g.t;refresh();
   ok(status('slow')===50&&status('magnet')===5&&status('bleed')===10,'independent timers');
   applyStatus(g,'slow',1.6);refresh();ok(status('slow')===0,'refresh duration');
   g.t+=.8;g.immune=0;refresh();ok(status('slow')===50&&status('immune')===-1,'different slow length');
   g.t=3.5;refresh();ok(status('bleed')===-1&&status('magnet')>0,'independent expiry');
   g.t=6;refresh();ok($('statusBar').hidden,'expiry');
   applyStatus(g,'magnet',6);refresh();
   g=newRun('thread');ok($('statusBar').hidden,'new battle');
   Object.assign(g,{t:313,level:29,xp:81,need:184,kills:873,coins:122});
   for(const [id,n] of Object.entries({thread:6,flask:5,artillery:7,turret:6,area:3,haste:3,power:2}))
    for(let i=0;i<n;i++)upgradeSkill(id);
   g.evolved.thread='haste';g.sewing.stacks=5;
   g.team=['spore','gear'].map(id=>({id,lv:4,link:true,cool:0,volleys:0}));showTeam();
   profile.campaign.sockets.flask='kal';drawSlots($('slots'));
   witchFire(target());witchSkills(1/60);
   support(1/60);updateCombo(g);
   for(const p of g.team)p.cool-=.68;
   g.fire*=.6;g.clocks.flask*=.28;g.clocks.artillery*=.51;g.clocks.turret*=.79;
   for(const [key,time] of [['bleed',3],['slow',1.6],['magnet',6],['immune',1.15]])applyStatus(g,key,time);
   g.t+=.68;g.immune-=.68;g.banner=0;
   g.drops=[{type:'elite',x:-300,y:-780},{type:'royal',x:580,y:-900}];
   refresh();draw();
   ok(document.querySelectorAll('#slots .cooldown:not([hidden])').length===4,'four weapons');
   ok(document.querySelectorAll('#team .cooldown:not([hidden])').length===3,'partners and combo');
   ok(!document.querySelector('.passive .cooldown'),'no passive sweep');
   pause();ok(!document.querySelector('#summary .cooldown'),'pause summary untouched');
  });
  const rings=()=>p.locator('#kitBar .cooldown, #statusBar span').evaluateAll(els=>els.map(el=>el.style.cssText));
  const paused=await rings();await p.waitForTimeout(180);assert.deepEqual(await rings(),paused);
  await p.evaluate(()=>{resume();refresh();draw();state='capture'});
  for(const [width,height] of [[390,844],[320,568],[568,320],[1280,900]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{
    if(innerWidth===320||innerWidth===568)announce('정예 · 금고 파수꾼');else $('wave').hidden=true;
    draw();
    const rect=id=>$(id).getBoundingClientRect(),bar=rect('statusBar'),fieldBox=rect('field');
    const pair=$('team').querySelector('.comboIcon');
    if(!pair.naturalWidth||rect('team').right>fieldBox.right||rect('slots').right+5>rect('team').left)
     throw Error('Partner icons clipped at '+innerWidth);
    if(bar.top<rect('kitBar').bottom||bar.top<rect('wave').bottom||bar.right>fieldBox.right)
     throw Error('HUD overlap '+JSON.stringify({width:innerWidth,bar,kit:rect('kitBar'),wave:rect('wave')}));
    if(document.elementFromPoint(bar.left+10,bar.top+10)!==field)throw Error('Blocked touch');
   });
   await p.locator('#frame').screenshot({path:'check/timers-'+width+'.png',animations:'disabled'});
  }
  assert.deepEqual(errors,[]);
  console.log('Four statuses, weapons, all partners, six combo icons, idle, haste, pause, restart and four sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
