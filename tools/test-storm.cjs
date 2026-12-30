// Build night-shift.html first. Exercise both the hits and the two background modes.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   let seed=9321;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await p.goto(pathToFileURL('night-shift.html').href);await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{
   sound=false;profile.dispatched=true;
   window.check=(v,msg)=>{if(!v)throw Error(msg)};
   window.trial=()=>{
    home();selectWitch('gear');start();
    const g=game;g.mobs=[];g.power=1;g.gear.ring=0;g.spawn=g.need=g.fire=1e4;g.immune=100;
    return g;
   };
   window.foe=(x,y)=>Object.assign(spawn(0,30),{x,y,r:10,hp:1000,max:1000,speed:0});
   window.evolveStorm=()=>{
    const g=trial();
    for(let i=0;i<7;i++)upgradeSkill('storm');
    upgradeSkill('haste');upgradeSkill('haste');
    g.level=12;offerEvolution();
    document.querySelector('[data-evolve="storm-haste"]').click();
    witchSkills(1/60);
    check(g.stormBlades.length===6&&!g.stormRadius,'evolution');
    check(weaponDetails('storm')[1][1]==='6개','inspection');
    return g;
   };
   let g=trial(),inside=foe(50,0),outside=foe(130,0);
   upgradeSkill('storm');castSkill('storm',7);
   check(inside.hp<1000&&outside.hp===1000&&!g.stormBlades.length,'base orbit');
   g.evolved.storm='pull';castSkill('storm',7);
   check(outside.hp<1000&&outside.slow>0&&!g.stormBlades.length,'wide orbit');
   g=evolveStorm();
   const [blade]=g.stormBlades;
   g.stormBlades.length=1;
   const a=foe(-43,0),b=foe(49,0),miss=foe(0,58);
   const pass=()=>{
    Object.assign(blade,{x:-110,y:0,dx:1,dy:0,speed:1100});
    moveStormBlades(g,.2);
   };
   pass();
   check(a.hp<1000&&a.hp===b.hp&&miss.hp===1000,'swept path without invisible circle');
   const remaining=a.hp;
   pass();check(a.hp===remaining,'no multi-hit on one crossing');
   g.t+=skillInterval('storm');pass();
   check(a.hp<remaining&&g.damageBySkill.get('storm:haste')===2*(1000-a.hp),'damage report');
   Object.assign(blade,{x:W/2-14,y:-H*HERO_Y+104,dx:.6,dy:-.8});
   moveStormBlades(g,1/60);
   check(blade.dx<0&&blade.dy>0&&blade.x<W/2-14,'corner and residual movement');
   g=evolveStorm();state='capture';
   window.runBlades=()=>{
    const g=game,angles=new Set();
    for(let i=0;i<540;i++){
     g.t+=1/60;g.x+=Math.sin(g.t)*2.8;g.y-=2.6;
     witchSkills(1/60);
     for(const b of g.stormBlades){
      check(Math.abs(b.x-g.x)<=W/2-13.99&&b.y>=g.y-H*HERO_Y+103.99&&b.y<=g.y+H*(1-HERO_Y)-13.99,'camera bounds');
      check(b.path.length<=6&&Math.abs(Math.hypot(b.dx,b.dy)-1)<1e-6,'bounded trails and speed');
      if(b.bounce===g.t)angles.add(Math.abs(b.dx).toFixed(3));
     }
    }
    check(g.stormBlades.length===6&&angles.size>35,'varied angles and persistent count');
    draw();
   };
   runBlades();
  });
  await p.setViewportSize({width:850,height:460});
  await p.evaluate(()=>{resize();runBlades()});
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{
   resize();
   const g=trial();
   check(!g.stormBlades.length,'new run');
   g.comboSkill=pairSkills.find(p=>p.key==='lens');
   const target=foe(0,130);
   beginCombo(g,target);
   const cast=g.comboCasts[0];
   g.t=cast.last-.001;advanceCombo(g,cast);
   check(!g.zones.length,'no early fire');
   g.t=cast.last;advanceCombo(g,cast);
   const fire=g.zones[0];
   check(fire.type==='fire'&&fire.r===cast.skill.r&&fire.life===3&&g.zones.length===1,'impact fire');
   target.y=-100;
   const late=foe(0,140),far=foe(180,130);
   const hp=target.hp;
   for(let i=0;i<65;i++){g.t+=1/60;advanceCombo(g,cast);groundMagic(1/60)}
   check(late.hp<1000&&far.hp===1000&&target.hp<hp&&fire.y===130,'late arrivals and separate burn');
   check(g.damageBySkill.get('combo')===2000-late.hp-target.hp,'combo credit');
   for(let i=0;i<120;i++)groundMagic(1/60);
   check(!g.zones.length,'fire expiry');
   state='capture';
  });
  for(const active of [true,false]){
   await p.evaluate(active=>{
    market.set3D(active);
    const g=evolveStorm();
    g.team=['glass','spore'].map(id=>({id,lv:4,link:true,cool:99,volleys:0}));
    showTeam();
    const m=foe(-24,146);
    foe(28,176);foe(-68,129);foe(100,-123);foe(-118,22);foe(74,53);
    beginCombo(g,m);
    for(let i=0;i<91;i++){g.t+=1/60;updateCombo(g);witchSkills(1/60)}
    $('wave').hidden=true;refresh();draw();state='capture';
    check(market.active===active,'renderer');
   },active);
   await p.screenshot({path:'check/storm-'+(active?'3d':'2d')+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('Storm evolution, swept hits, corners, camera, resize, burn, ground fire and attribution OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
