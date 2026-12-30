// Run after tools/share.py, or pass a published game URL.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{let seed=157;Math.random=()=>(seed=seed*16807%2147483647)/2147483647});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href);
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{
   sound=false;profile.dispatched=true;profile.campaign.clears.fill(1);
   window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.trial=async(type,rage=false)=>{
     const route=districtBosses.findIndex(row=>row.some(s=>bossFollowups[s.sheet][0]===type));
     home();profile.campaign.route=route;selectWitch('gear');start();state='capture';
     const g=game;
     g.cleared=g.bosses.findIndex(s=>bossFollowups[s.sheet][0]===type);
     const spec=g.bosses[g.cleared];
     await spec.image.decode();
     g.mobs=[];g.shops=[];g.t=spec.at;startBoss(spec);g.t+=3;
     const b=g.boss;
     Object.assign(b,{x:0,y:-136,cool:0,hp:b.max*(rage?.4:1)});
     enemyStep(b,1/60);g.t+=b.wind;enemyStep(b,b.wind);
     check(b.follow?.type===type,'follow-up '+type);
     // Separate the secondary attack from the initial hit for collision checks.
     g.cans=[];g.bombs=[];b.strikes=[];g.guard=0;g.immune=0;
     g.t=b.follow.at-.01;hazards(1/60);
     check(!g.cans.length&&g.hp===g.maxHP&&g.mobs.length===1,'early fire');
     $('wave').hidden=true;refresh();draw();
     return b.follow;
   };
   window.steps=n=>{for(let i=0;i<n;i++){game.t+=1/60;hazards(1/60)}};
   const specs=districtBosses.flat();
   check(specs.every(s=>bossFollowups[s.sheet]?.length>=2),'missing rotation');
   const types=new Set(specs.flatMap(s=>bossFollowups[s.sheet]));
   check(types.size===7,'move count');
   let f=await trial('scatter');
   const first=f.rays.slice();
   steps(1);
   check(first.length===7&&game.cans.every((p,i)=>p.a===first[i]),'random warning disagrees with shot');
   f=await trial('scatter',true);
   check(f.rays.length===8&&first[0]!==f.rays[0],'random and rage');
   await trial('bounce',true);steps(1);
   const g=game,shot=g.cans[0];
   Object.assign(shot,{x:W/2-13,y:0,a:0});
   steps(1);
   check(shot.bounces===1&&Math.cos(shot.a)<0&&shot.x<W/2-12,'side bounce');
   Object.assign(shot,{x:0,y:-H*HERO_Y+105,a:-PI/2});
   steps(1);
   check(!shot.bounces&&Math.sin(shot.a)>0,'second bounce');
   steps(240);check(!g.cans.length,'expired bounce');
   f=await trial('seek');steps(1);
   const seeker=game.cans[0],delta=seeker.a-f.rays[0];
   check(delta>0&&delta<=.72/60+1e-7,'weak steering');
   game.x=410;steps(90);const heading=seeker.a;game.x=-410;steps(10);
   check(heading===seeker.a,'homing never ended');
   await trial('split');steps(36);
   check(game.cans.length===3,'early split');
   steps(2);
   check(game.cans.length===6&&game.cans.every(p=>p.mode==='shard'&&p.damage===ENEMY_DAMAGE.boss.ranged),'split children');
   steps(65);check(game.cans.every(p=>p.mode==='shard')&&game.cans.length<=6,'recursive split');
   f=await trial('barrage',true);
   game.x=400;steps(1);
   const initial=game.cans[0].a;
   steps(62);
   check(game.cans.length===32&&game.cans[8].a!==initial&&!game.boss.follow,'rotating barrage');
   await trial('summon',true);
   const b=game.boss;
   steps(1);check(game.mobs.filter(m=>m.summoned).length===3,'summoning');
   b.followIndex=0;queueBossFollowup(game,b);steps(60);
   check(game.mobs.filter(m=>m.summoned).length===5,'summon cap');
   b.followIndex=0;queueBossFollowup(game,b);
   check(!b.follow,'summon cap should suppress warning');
   beatBoss();check(!game.mobs.some(m=>m.summoned),'summon cleanup');
   f=await trial('sweep');
   steps(1);check(game.hp===game.maxHP&&f.active,'sweep hit whole sector');
   steps(31);check(game.hp<game.maxHP,'swept edge missed');
   const hp=game.hp;game.immune=0;steps(40);
   check(hp===game.hp&&!game.boss.follow,'multiple sweep hits');
   await trial('sweep',true);game.y=90;steps(65);
   check(game.hp===game.maxHP,'sweep safe distance');
   await trial('barrage');steps(1);beatBoss();steps(90);
   check(!game.cans.length,'boss death must cancel pending volleys');
   // Exercise complete rotations, including boss attacks shared with ordinary
   // enemies. Check that all scheduled moves remain reachable after a rush.
   for(const spec of specs){
     const g=game;
     g.route=districtBosses.findIndex(row=>row.includes(spec));
     g.bosses=districtBosses[g.route];g.district=districts[g.route];
     g.x=g.y=0;g.cleared=g.bosses.indexOf(spec);g.t=spec.at;
     g.mobs=[];g.parts=[];g.hp=g.maxHP=100000;g.victory=null;
     startBoss(spec);
     const b=g.boss,main=new Set(),extra=new Set();
     for(let i=0;i<60*42;i++){
       g.t+=1/60;g.immune-=1/60;
       if(i===900)b.hp=b.max*.4;
       enemyStep(b,1/60);hazards(1/60);
       if(b.wind>0)main.add(b.attack);
       if(b.follow)extra.add(b.follow.type);
       check(g.cans.every(p=>Number.isFinite(p.x+p.y+p.a)),'invalid shot '+spec.name);
       check(g.mobs.filter(m=>m.summoned).length<=BOSS_SUMMON_LIMIT,'summon overflow');
     }
     check(spec.attacks.every(k=>main.has(k)),spec.name+' skipped a primary');
     check(bossFollowups[spec.sheet].every(k=>extra.has(k)),spec.name+' skipped a follow-up');
   }
  });
  for(const [type,frames] of [['sweep',23],['barrage',61],['summon',0],['bounce',47],['seek',42],['split',33],['scatter',51]]){
   await p.evaluate(async({type,frames})=>{
     market.reduceMotion=type==='summon';market.set3D(type!=='split');
     await trial(type,true);steps(frames);refresh();draw();
   },{type,frames});
   await p.screenshot({path:'check/move-'+type+'.png'});
  }
  assert.deepEqual(errors,[]);
  console.log('20 full rotations, 7 follow-ups, telegraphs, steering, reflection, splitting, wave timing, summons, sweep collision and cleanup OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
