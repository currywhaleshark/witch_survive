// Exercise the same combat and drawing functions on the web and standalone builds.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
  await p.addInitScript(()=>{
   let seed=364;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   localStorage.setItem('nightMarketBattleFX',JSON.stringify({background3D:false}));
  });
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{sound=false;profile.dispatched=true;profile.campaign.clears.fill(1)});
  await p.tap('#start');await p.tap('#dispatch');
  await p.waitForFunction(()=>game?.t>0);
  await p.evaluate(async()=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const near=(a,b)=>Math.abs(a-b)<1e-6;
   const reset=route=>{
    home();profile.campaign.route=route;selectWitch('gear');start();state='capture';
    const g=game;
    g.shops=[];g.mobs=[];g.power=1;g.gear.ring=0;g.guard=0;
    g.spawn=g.fire=g.nextLevel=g.nextBreach=Infinity;
    return g;
   };
   const add=(role,x,y=0)=>spawn(Math.atan2(y,x),Math.hypot(x,y),'mob',role);
   const {brute,rag,wraith,mimic,cart}=localFoes;
   for(let route=0;route<districts.length;route++){
    const g=reset(route);
    const has=foe=>!!g.foeImages[foe.sheet];
    check(![brute,rag,wraith,mimic].some(has),'no early downloads');
    for(const t of [28,52,85,106]){
     g.t=t-.1;warmEncounterArt(g);
     const foe=({28:brute,52:wraith,85:mimic,106:rag})[t];
     check(!has(foe),'sheet loaded too early '+foe.name);
     g.t=t;warmEncounterArt(g);
     check(has(foe)===(foe===rag||g.district.reinforcements.some(id=>localFoes[id]===foe)),'route art '+foe.name);
    }
    await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
    g.reinforce=g.special.chalk=Infinity;
    for(const id of g.district.reinforcements){
     g.spawn=0;waves(1/60);
     check(g.mobs.at(-1).foe===localFoes[id],'normal wave '+id);
    }
    check(g.mobs.length===g.district.reinforcements.length,'roster at 106 seconds');
    for(const m of g.mobs){
     check(has(m.foe)&&!m.variant,'unique enemy art');
     if(m.foe===mimic)check(distance(g,m)>MIMIC.wake,'spawn asleep');
    }
    g.mobs=[];g.t=123;hordeWave(g,123);g.t=126;hordeWave(g,126);
    const rags=g.mobs.filter(m=>m.foe===rag);
    check(g.mobs.length===24&&rags.length===16&&rags.every(m=>m.fast&&m.speed>90&&m.r===10),'mixed horde');
   }
   {
    const g=reset(0),wall=add('brute',100),mob=add('',80);
    check(wall.big&&wall.max>mob.max*5&&wall.speed<mob.speed,'durable slow brute');
    displace(wall,0,20);check(near(wall.x,105),'reduced knockback');
    g.t=48;g.spawn=0;g.horde={at:50,count:streetLimit(g)-g.mobs.length};waves(1/60);
    check(g.mobs.length===2,'reserve space for horde');
    g.horde=null;
    for(let i=0;i<10;i++){spawnStreetMob(g);g.t+=21}
    check(g.mobs.filter(m=>m.foe===brute).length===3,'live cap');
   }
   {
    const g=reset(1),hp=g.hp;
    const c=add('cart',16);
    check(c.foe===cart,'cart');
    g.t=3.5;hit(c,99);hit(c,99);drawCartBlasts(g);
    check(g.cartBlasts.length===1,'one blast per kill');
    const at=g.cartBlasts[0].at;
    g.t=at-.01;hazards(.01);check(g.hp===hp,'no instant hit');
    g.t=at;hazards(.01);check(near(hp-g.hp,CART_BLAST.damage*g.district.damage),'blast damage');
    g.immune=0;hit(add('cart',10),99);g.x=-55;g.t+=1;hazards(.01);
    check(near(hp-g.hp,CART_BLAST.damage*g.district.damage)&&!g.cartBlasts.length,'escape and no lingering damage');
    enemyStep(add('cart',1500),.01);check(!g.cartBlasts.length,'despawn does not explode');
    hit(add('cart',20),99);startBoss(g.bosses[0]);check(!g.cartBlasts.length,'boss cleanup');
   }
   {
    const g=reset(4),w=add('wraith',35),behind=add('brute',75);
    w.speed=0;w.shiftIn=.01;enemyStep(w,.02);
    check(w.phased&&nearest(g,100)===behind,'ghost is skipped by targeting');
    hit(w,99);seed(w,0,'test');displace(w,0,30);
    const b={x:0,y:0,dx:1,dy:0,life:1,hits:[],needle:1,source:'test'};
    g.shots.push(b);
    for(let i=0;i<12;i++)moveShots(1/60);
    check(w.hp===w.max&&w.x===35&&!w.stitches&&!w.seeds&&b.hits.length===1&&b.hits[0]===behind,'true passthrough');
    fireFocusBeam(g,{x:0,y:0,a:0,r:120,damage:1,source:'focus'},behind);
    check(g.focusTarget===behind&&w.hp===w.max,'beam skips phased body');
    g.mines.push({x:w.x-22,y:0,r:32,life:2,damage:4,source:'test'});
    groundMagic(.02);check(g.mines.length===1,'ghost does not trip a mine');
    w.x=1;const hp=g.hp;
    for(let i=0;i<82;i++)enemyStep(w,1/60);
    check(canHit(w)&&g.hp===hp,'safe phase exit');
    hit(w,1);check(w.hp<w.max,'can hit again');
    for(let i=0;i<24;i++)enemyStep(w,1/60);
    check(g.hp<hp,'contact after grace');
   }
   {
    const g=reset(4),box=add('mimic',160);
    hit(box,10);check(near(box.max-box.hp,1),'closed armor');
    displace(box,0,40);pullToTide(g,{x:100,y:0,r:70},.1,false);
    enemyStep(box,.1);check(box.x===160&&box.lid===0&&!box.wind,'anchored and asleep');
    g.x=45;enemyStep(box,.2);check(box.lid>0&&box.lid<1&&!box.wind,'opening');
    enemyStep(box,.25);check(box.lid===1&&box.wind>0&&!g.cans.length,'warning before firing');
    hit(box,10);check(near(box.max-box.hp,11),'open armor');
    g.x=20;g.y=20;const lock=box.lock;
    enemyStep(box,.81);check(g.cans.length===3&&g.cans[1].a===lock,'locked volley');
    enemyStep(box,.4);check(box.lid===1,'no flapping near wake radius');
    g.x=-20;enemyStep(box,.45);check(box.lid===0&&mimicArmored(box),'close after retreat');
    g.x=55;enemyStep(box,.45);check(box.lid===1&&box.wind<=0,'cannot reset cooldown');
   }
   // A staged portrait for reviewing scale, the two ghost states, lids and warning.
   const g=reset(4);g.t=135;warmEncounterArt(g);
   g.foeImages[cart.sheet]=battleImage(cart.sheet);
   await Promise.all(Object.values(g.foeImages).map(im=>im.decode()));
   add('brute',-80,-165);add('cart',85,-160);
   const open=add('mimic',-78,-68);enemyStep(open,.45);
   add('mimic',-110,152);add('wraith',84,-57);
   const ghost=add('wraith',128,78);ghost.shiftIn=0;enemyStep(ghost,.5);
   for(let i=0;i<10;i++)add('rag',-12+i%4*44+(i%2)*3,156+Math.floor(i/4)*42+16*Math.sin(i));
   hit(add('cart',-48,61),99);g.mobs=g.mobs.filter(m=>m.hp>0);
   g.t+=.48;enemyStep(open,.48);
   refresh();draw();
  });
  await p.evaluate(()=>draw());
  fs.mkdirSync('check',{recursive:true});
  await p.screenshot({path:'check/reinforcements.png'});
  assert.deepEqual(errors,[]);
  console.log('District rosters, deferred sheets, horde density, armor, ghost passthrough, death blasts and mimic transitions OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
