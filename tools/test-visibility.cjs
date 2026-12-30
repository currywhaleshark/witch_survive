// Capture the same overlaps at a fixed combat time in both street renderers.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   let seed=3782;
   Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  });
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>{sound=false;profile.dispatched=true;return document.fonts.ready});
  function stage(scene){
   home();selectWitch(scene==='fields'?'spore':scene==='vault'?'gear':'glass');start();
   const g=game;
   Object.assign(g,{t:95.25,level:10,kills:295,mobs:[],coins:14,xp:4,need:10});
   if(scene==='fields'){
    g.fields=[{type:'glass',x:-84,y:-120,r:87,life:2},{type:'spore',x:86,y:-108,r:80,life:2}];
    for(const [type,x,y,r] of [['fire',-88,80,81],['root',87,78,80],['poison',0,219,85]])
     zone(type,{x,y},r,3,2);
   }else if(scene==='fort'){
    g.guns=[{x:-75,y:-123,fort:true,age:8,aim:0}];
    g.marks=[{x:95,y:-35,r:61,life:.16}];
    g.vent={x:48,y:119,end:g.t+5};
   }else if(scene==='steam'){
    g.vent={x:0,y:0,end:g.t+4.8};
    Object.assign(g.upgrade,{storm:3,lens:4});
    g.stormRadius=73;g.beamLength=229;g.sweep=-.6;
    for(let i=0;i<20;i++){
     const m=spawn(i*2.4,79+(i*53%116));
     if(i%4===1)market.showDamage(g,m,12,true);
    }
   }else if(scene==='breach'){
    g.breach={x:0,y:0,life:.51};
   }else{
    g.t=1143.1;g.cleared=3;startBoss(bosses[3]);
    const b=g.boss;
    Object.assign(b,{attack:scene==='rush'?'rush':'vault',x:0,y:-140,tx:0,ty:0,lock:Math.PI/2,wind:.25,total:.92,length:247});
    preparePattern(b);
    if(scene==='vault'){b.wind=0;firePattern(b);g.immune=1;hazards(1.08);g.immune=0}
    else{
     for(let i=0;i<9;i++)spawn(i*2.4,90+i*8);
     g.comboSkill=pairSkills.find(s=>s.key==='mirrors');
     beginCombo(g,{x:0,y:-68});
     Object.assign(g.comboCasts[0],{start:g.t-.75,beat:2});
     Object.assign(g.upgrade,{storm:4,lens:5});
     g.stormRadius=73;g.beamLength=229;g.sweep=-.7;
     g.fields=[{type:'glass',x:-42,y:-88,r:87,life:2}];
     for(const m of g.mobs.slice(0,5))market.showDamage(g,m,30,true);
     g.banner=0;
    }
   }
   drawSlots($('slots'));refresh();state='capture';
   if(market.nearThreat(g)!==(scene!=='fields'))throw Error('Unexpected danger emphasis in '+scene);
   const snapshot=()=>JSON.stringify([g.t,g.x,g.y,g.hp,g.vent,g.breach,g.cans,g.bombs,g.fields,g.zones,g.boss?.wind]);
   const before=snapshot(),random=Math.random;
   try{
    Math.random=()=>{throw Error('Drawing consumed a combat roll')};
    draw();draw();
   }finally{Math.random=random}
   if(before!==snapshot())throw Error('Drawing changed combat state');
   if(ctx.globalAlpha!==1||ctx.getLineDash().length||ctx.globalCompositeOperation!=='source-over')throw Error('Leaked drawing state');
   for(const n of g.damageNumbers||[]){
    if(Math.abs(n.x-g.x)<28+n.half&&n.textY>g.y-74&&n.textY<g.y+54)throw Error('Damage over player');
    if(g.boss?.targets.some(pt=>Math.abs(n.x-pt.x)<54+n.half&&Math.abs(n.textY-pt.y)<62))throw Error('Damage over mine');
   }
  }
  for(const scene of ['fields','breach','steam','rush','overlap','vault','fort','small','flat']){
   if(scene==='fort')await p.setViewportSize({width:1280,height:900});
   if(scene==='small')await p.setViewportSize({width:320,height:568});
   if(scene==='flat')await p.evaluate(()=>{market.active=false;market.reduceMotion=true;$('market').hidden=true});
   await p.evaluate(stage,scene==='flat'?'steam':scene);
   await p.locator('#frame').screenshot({path:'check/visibility-'+scene+'.png'});
  }
  await p.evaluate(()=>{
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=160;
   const c=canvas.getContext('2d',{willReadFrequently:true}),center={x:80,y:80};
   // Every atlas frame must keep a visible contact point, including shots
   // whose painted tails have a different length from their neighbours.
   const bolts=['brass','ice','needle','seed','ember','frost','seeker','soul',
    'fork','coin','thorn','volt','can','chalk','bomb','bolt'];
   const fields=['fire','glass','vines','poison','summon','crater','surf','time',
    'blast','shatter','cut','bloom','flame','smoke','slash','crescent'];
   for(const key of [...bolts,...fields]){
    c.clearRect(0,0,160,160);market.fx(c,key,80,80,72);
    const side=bolts.includes(key)?18:104;
    const pixels=c.getImageData(80-side/2,80-side/2,side,side).data;
    if(!pixels.some((a,i)=>i%4===3&&a>150))throw Error('Empty VFX frame or misplaced anchor '+key);
   }
   const battle={t:.5,mobs:[],bombs:[],cans:[{...center,attack:'can',a:0,life:2}],
     specialShots:[],shots:[{...center,dx:1,dy:0,life:.2}]};
   const visible=()=>c.getImageData(70,70,20,20).data.some((a,i)=>i%4===3&&a>128);
   c.clearRect(0,0,160,160);c.globalAlpha=0;
   market.projectiles(c,battle,true);
   if(visible())throw Error('Allied shot ignored opacity');
   c.globalAlpha=1;market.projectiles(c,battle,true);
   if(!visible())throw Error('Allied shot missing');
   c.clearRect(0,0,160,160);
   market.drawThreats(c,battle,ENEMY_MINE,STEAM,true);
   if(!visible())throw Error('Ordinary enemy shot missing');
   const field=(t,reduced)=>{
    c.clearRect(0,0,160,160);market.spellFloor(c,center,'fire',65,t,reduced);
    return canvas.toDataURL();
   };
   if(field(0,false)===field(.25,false)||field(0,true)!==field(.25,true))throw Error('Field clock or reduced motion');
   function rim(radius){
    const data=c.getImageData(0,0,160,160).data;
    let colored=0;
    for(let i=0;i<96;i++){
     const a=2*Math.PI*i/96;
     const x=Math.floor(80+radius*Math.cos(a)),y=Math.floor(80+radius*Math.sin(a));
     if(data[(160*y+x)*4+3]>30)colored++;
    }
    return colored;
   }
   for(const type of ['glass','spore','root','poison','fire','fort']){
    c.clearRect(0,0,160,160);
    market.spellFloor(c,center,type,65,0,true);
    if(rim(64)<84||rim(70))throw Error('Wrong field radius for '+type);
   }
   const empty={t:0,mobs:[],cans:[],bombs:[]};
   function boundary(state,r){
    c.clearRect(0,0,160,160);
    market.drawThreats(c,{...empty,...state},ENEMY_MINE,STEAM,true);
    if(rim(r+5))throw Error('Warning outside hazard');
    return rim(r);
   }
   const lock=boundary({bombs:[{...center,life:ENEMY_MINE.burn+.2,fromX:80,fromY:-170}]},ENEMY_MINE.radius);
   const mine=boundary({bombs:[{...center,life:1}]},ENEMY_MINE.radius);
   const vent=boundary({vent:{...center,end:4}},STEAM.radius);
   if(lock<55||lock>=90||mine!==96||vent!==96)throw Error('Dashed lock or active hazard rim missing');
  });
  assert.deepEqual(errors,[]);
  console.log('Ally fields, breach, steam, rush, crossfire, mines, compact and reduced-motion fallback OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
