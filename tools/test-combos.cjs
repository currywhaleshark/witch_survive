// After python tools/share.py. An optional URL runs the checks against the web build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  fs.mkdirSync('check',{recursive:true});
  const snap=name=>p.screenshot({path:'check/pair-'+name+'.png',animations:'disabled'});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{
   sound=false;
   window.check=(v,msg)=>{if(!v)throw Error(msg)};
   for(const id of Object.keys(passiveBook)){
    start();const g=game;
    for(let i=0;i<7;i++){
     check(availableSkills().includes(id),'eligible '+id+' '+i);
     upgradeSkill(id);
    }
    upgradeSkill(id);
    check(g.upgrade[id]===7&&!availableSkills().includes(id),'passive cap '+id);
    if(id==='pull')check(g.pull===105,'pull applied once per rank');
    if(id==='pierce')check(canPierce(3)&&!canPierce(5),'pierce bounds');
   }
   start();const g=game;
   openBox({type:'elite'});
   check(g.upgrade.gear===2&&!g.coins&&g.passives.length===0,'one learned rank');
   openBox({type:'royal'});
   check(g.upgrade.gear===4&&!g.coins,'single skill takes two ranks');
   upgradeSkill('haste');upgradeSkill('gear');upgradeSkill('gear');
   openBox({type:'royal'});
   check(g.upgrade.gear===7&&g.upgrade.haste===2&&g.evolutionBoxes===1,'two distinct ranks unlock evolution');
   for(let i=0;i<4;i++)upgradeSkill('haste');
   openBox({type:'royal'});
   check(g.upgrade.haste===7&&g.coins===12,'one unused rank');
   openBox({type:'royal'});
   check(g.coins===37,'maxed boss payout');
   openBox({type:'elite'});
   check(g.coins>=43&&g.coins<=48,'maxed elite payout');
   start();openBox({type:'royal',final:true});
   check(game.coins===25&&game.upgrade.gear===1&&!game.evolutionBoxes,'last chest');
   start();upgradeSkill('boomerang');upgradeSkill('artillery');
   for(const id of ['gear','boomerang','artillery'])while(game.upgrade[id]<7)upgradeSkill(id);
   upgradeSkill('turret');upgradeSkill('speed');upgradeSkill('pull');upgradeSkill('duration');
   openBox({type:'royal'});refresh();state='capture';
  });
  await snap('chest');
  assert.equal(await p.locator('#treasure b').count(),2);
  const pairs=await p.evaluate(()=>pairSkills.map(s=>s.key));
  assert.equal(new Set(pairs).size,6);
  for(const key of pairs){
   await p.evaluate(key=>{
    const skill=pairSkills.find(s=>s.key===key);
    home();selectWitch(Object.keys(witches).find(id=>!skill.ids.includes(id)));start();
    const g=game;
    g.team=skill.ids.map(id=>({id,lv:1,link:true,cool:100,volleys:0}));
    check(pairSkill([...g.team].reverse())===skill,'order '+key);
    g.t=200;g.level=30;g.mobs=[];g.shops=[];g.spawn=100;g.immune=100;
    for(const member of g.team)for(let i=0;i<3;i++){
     if(member===g.team[1]&&i===2)break;
     upgradeSkill('ally-'+member.id);
    }
    const target=spawn(-PI/2,90);
    Object.assign(target,{hp:10000,max:10000,speed:0});
    updateCombo(g);check(!g.comboCasts.length&&!g.comboSkill,'locked '+key);
    for(let i=0;i<2;i++)upgradeSkill('ally-'+g.team[1].id);
    check(g.team.every(m=>m.lv===4)&&!availableSkills().some(id=>id.startsWith('ally-')),'partner cap');
    g.mobs=[];updateCombo(g);check(!g.comboCasts.length&&!g.comboNext,'no target');
    g.mobs=[target];updateCombo(g);
    check(g.comboCasts[0].skill===skill&&g.comboNext===203.5,'cast '+key);
    g.t+=skill.delay+(skill.count>1?.1:-.12);updateCombo(g);refresh();draw();state='capture';
   },key);
   await snap(key);
   await p.evaluate(key=>{
    const g=game,m=g.mobs[0];
    for(let i=0;i<110;i++){g.t+=1/60;updateCombo(g)}
    check(m.hp<10000&&m.hp>0,'damage '+key);
    if(key==='kegs')check(distance(g,m)>90,'knockback');
    if(key==='dust')check(m.slow>0,'dust slow');
    if(['lens','mirrors','seam'].includes(key))check(m.boundUntil>200,'root '+key);
    g.t=203.49;updateCombo(g);check(g.comboNext===203.5,'attack interval');
    $('wave').textContent='test';
    g.t=203.5;updateCombo(g);
    check(g.comboCasts.at(-1).start===203.5&&g.comboNext===207,'repeat on time');
    check($('wave').textContent==='test','no repeated banner');
    if(key==='dust'||key==='lens')check(g.comboCasts.length===2,'overlap '+key);
    g.mobs=[];g.t=209;updateCombo(g);
    check(!g.comboCasts.length&&g.comboNext===207,'cleanup without consuming attack');
    for(let i=0;i<7;i++)upgradeSkill('haste');
    g.tempo=.8;g.mobs=[m];updateCombo(g);
    check(Math.abs(g.comboNext-210.82)<1e-6,'haste and gloves');
    const boss={kind:'boss'},elite={kind:'elite'};
    comboBind(boss,2);comboBind(elite,2);
    check(!boss.boundUntil&&boss.comboSlowUntil===211&&elite.boundUntil===210,'control limits');
   },key);
  }
  await p.evaluate(()=>{state='play';pause()});
  await snap('pause');
  await p.tap('#summary .action');
  assert.equal(await p.locator('.pairGuide article').count(),1);
  await snap('guide');
  await p.evaluate(()=>{
   check(game.t===209&&Math.abs(game.comboNext-210.82)<1e-6,'pause');
   $('guide').close();start();
   check(!game.comboSkill&&!game.comboCasts.length&&!game.comboNext&&!$('team').classList.contains('paired'),'run reset');
  });
  assert.deepEqual(errors,[]);
  console.log('Six automatic combos, haste, overlapping effects, crowd control, rewards, passive caps and reset OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
