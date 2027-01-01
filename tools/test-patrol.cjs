// Run after tools/share.py. Optional argument: HTTP URL of either build.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
  p.on('requestfailed',r=>errors.push(r.url().slice(0,120)));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{
   sound=false;profile.dispatched=true;profile.campaign.clears.fill(1);
   window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.near=(a,b)=>Math.abs(a-b)<1e-6;
   window.fixture=()=>{
    profile.campaign.route=9;home();selectWitch('gear');start();state='capture';
    const g=game;
    g.mobs=[];g.shops=[];g.t=35;g.power=1;g.gear.ring=0;
    g.fire=g.spawn=g.nextLevel=g.immune=100;
    return g;
   };
   window.addFoe=(kind,x,y=0,hp=100,max=100)=>Object.assign(spawn(0,0,kind),{x,y,hp,max});
   {
    const g=fixture(),a=addFoe('caller',120),b=addFoe('caller',150);
    const mob=addFoe('mob',80),far=addFoe('mob',350),guard=addFoe('chalk',110);
    Object.assign(mob,{speed:50,foe:null,variant:null});
    enemyStep(a,.01);enemyStep(b,.01);
    check(mob.hasteUntil===39&&!far.hasteUntil&&!guard.hasteUntil,'call radius, duration and unit type');
    enemyStep(mob,.1);check(near(mob.x,73.5),'one speed boost');
    g.t=39;enemyStep(mob,.1);check(near(mob.x,68.5),'speed expires');
    enemyStep(a,.01);check(mob.hasteUntil===39,'call cooldown');
    g.t=45;enemyStep(a,.01);check(mob.hasteUntil===49,'second call');
   }
   {
    const g=fixture(),a=addFoe('buoy',80),b=addFoe('buoy',110);
    const mob=addFoe('mob',95),far=addFoe('mob',290);
    const boss=addFoe('boss',95),elite=addFoe('elite',95);
    for(const m of [mob,far,boss,elite])hit(m,10);
    check(near(mob.hp,93.5)&&near(g.damageBySkill.get('gear'),36.5),'armor and credited damage');
    check([far,boss,elite].every(o=>o.hp===90),'armor exclusions');
    hit(a,1000);hit(mob,10);check(near(mob.hp,87),'one turtle remains');
    hit(b,10);check(near(b.hp,90),'no self armor');
    hit(b,1000);hit(mob,10);check(near(mob.hp,77),'instant armor removal');
   }
   {
    const g=fixture(),w=addFoe('welder',90,0,1),a=addFoe('mob',80,0,20,50),b=addFoe('vendor',110,0,30);
    const excluded=['boss','elite'].map(kind=>addFoe(kind,100,0,1));
    const far=addFoe('mob',340,0,1),dead=addFoe('mob',95,0,0);
    enemyStep(w,.01);
    check(b.hp===55&&a.hp===20&&w.repair.target===b,'lowest health fraction');
    check(dead.hp===0&&[far,w,...excluded].every(o=>o.hp===1),'repair exclusions');
    enemyStep(w,.01);check(a.hp===20,'repair cooldown');
    g.t+=10;a.hp=49;b.hp=100;enemyStep(w,.01);
    check(a.hp===50,'repair cap');
   }
   {
    const g=fixture(),m=addFoe('warper',0,-220),base=movementScale();
    m.cool=0;enemyStep(m,.01);
    g.x=90;
    enemyStep(m,.99);check(!g.warps.length&&m.wind>0,'one second tell');
    enemyStep(m,.011);
    check(g.warps.length===1&&g.warps[0].x===0&&movementScale()===base,'locked footprint');
    g.x=0;updateStatus(g);
    const slow=document.querySelector('[data-status=slow]');
    check(!slow.hidden&&near(movementScale(),base*.7),'ground chill and HUD');
    applyStatus(g,'slow',.65);
    check(near(movementScale(),base*.7),'chill does not stack');
    g.x=90;check(near(movementScale(),base*.7),'preserve shot chill');
    g.t+=.66;updateStatus(g);check(slow.hidden&&movementScale()===base,'exit');
    g.x=0;g.t=38.99;check(near(movementScale(),base*.7),'four second duration');
    g.t=39;hazards(.01);check(!g.warps.length&&movementScale()===base,'field expiry');
    firePattern(m);g.districtEvent={kind:'dial',active:false,second:{x:0,y:0,r:125,active:true}};
    hazards(.01);check(!g.warps.length&&movementScale()===base,'second bell dispels');
    const second=addFoe('warper',135);
    second.cool=0;enemyStep(second,.01);hazards(.01);
    check(second.wind===0&&second.cool>0,'cancel warning on active clock');
    g.districtEvent=null;firePattern(m);
    const mob=addFoe('mob',110);mob.hasteUntil=g.t+4;
    startBoss(g.bosses[0]);
    check(!g.specialists.length&&!g.warps.length&&!mob.hasteUntil,'boss cleanup');
   }
  });
  fs.mkdirSync('check/patrol',{recursive:true});
  await p.evaluate(async()=>{
   const g=fixture(),warper=addFoe('warper',-95,-97);
   warmEncounterArt(g);
   await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
   addFoe('buoy',-104,135);
   const welder=addFoe('welder',107,135),caller=addFoe('caller',112,-107);
   for(const [x,y] of [[60,-72],[137,-22],[-36,77],[-143,76],[-50,164],[48,198]]){
    const m=addFoe('mob',x,y,x===48?38:100);m.foe=m.variant=null;
   }
   warper.cool=0;enemyStep(warper,.01);
   enemyStep(welder,.01);enemyStep(caller,.01);
   g.t+=.37;enemyStep(warper,.37);
   refresh();draw();
  });
  await p.screenshot({path:'check/patrol/warning.png'});
  await p.evaluate(()=>{
   const g=game,m=g.specialists[0];
   g.t+=.64;enemyStep(m,.64);g.t+=.4;refresh();draw();
  });
  await p.screenshot({path:'check/patrol/active.png'});
  await p.evaluate(()=>{
   const g=fixture(),m=addFoe('warper',135);
   m.cool=0;
   const attacks=[];
   for(let i=0;i<900;i++){
    g.t+=1/60;
    const previous=m.attack;
    enemyStep(m,1/60);
    if(previous!==m.attack)attacks.push({attack:m.attack,t:g.t});
   }
   check(attacks.map(a=>a.attack).join(',')==='warp,dial,warp','live alternation');
   const gap=attacks[2].t-attacks[0].t;
   check(gap>=8&&gap<=12,'live cooldown');
  });
  assert.deepEqual(errors,[]);
  console.log('Patrol buffs, healing, armor, clock fields, timing, HUD and cleanup OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
