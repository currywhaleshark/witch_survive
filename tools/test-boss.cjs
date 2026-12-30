// Run after tools/share.py or pass the published game URL.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{let n=73;Math.random=()=>(n=n*16807%2147483647)/2147483647});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>{sound=false;profile.dispatched=true;return document.fonts.ready});
  const snap=key=>p.locator('#frame').screenshot({path:'check/boss-'+key+'.png',animations:'disabled'});
  for(const [i,w,h] of [[0,390,844],[1,568,320],[2,320,568],[3,1280,900]]){
   await p.setViewportSize({width:w,height:h});
   await p.emulateMedia({reducedMotion:i===2?'reduce':'no-preference'});
   await p.evaluate(i=>{
    home();selectWitch('glass');start();
    const g=game,s=bosses[i];
    market.reduceMotion=i===2;
    battleFX.transparency=i===1?100:0;
    if(i===2)market.set3D(false);
    if(i===3)market.set3D(true);
    Object.assign(g,{cleared:i,level:18+i*6,restUntil:s.at,kills:1783,coins:92,xp:6,spawn:100,
     team:['gear','thread'].map(id=>({id,lv:3,link:true,cool:1,volleys:0})),linked:true});
    for(const skill of ['storm','lens','area','pierce'])upgradeSkill(skill);
    showTeam();drawSlots($('slots'));
    window.pose=offset=>{
     g.t=s.at+offset;waves(1/60);refresh();draw();
     const bar=$('bossBar').getBoundingClientRect(),fieldBox=field.getBoundingClientRect();
     if(!$('bossBar').hidden&&(bar.top<fieldBox.height*.6||bar.bottom>fieldBox.height||
       document.elementFromPoint(bar.x+bar.width/2,bar.bottom-20)!==field))throw Error('boss UI obscures controls');
    };
    pose(-5.1);
    if(!$('bossBar').hidden)throw Error('early warning');
    for(const n of [5,4,3,2,1]){
     pose(-n);
     if(g.boss||$('bossWarning').hidden||!$('bossVitals').hidden||$('bossCountdown').textContent!==String(n))throw Error('countdown '+n);
     if(n===3&&i===0){pause();return}
    }
    pose(-1.6);state='capture';
   },i);
   if(i===0){
    assert.equal(await p.evaluate(()=>[state,game.t,$('bossCountdown').textContent].join('/')),'pause/237/3');
    await p.evaluate(()=>{resume();state='capture'});
   }
   await snap('alarm-'+i);
   await p.evaluate(i=>{
    pose(-.01);
    if(game.boss||$('bossCountdown').textContent!=='1')throw Error('last warning');
    pose(0);pose(.38);
    const b=game.boss;
    const top=(H*HERO_Y+b.y-game.y-b.spec.size*.6)*field.clientWidth/W;
    if(top<$('slots').getBoundingClientRect().bottom||Math.abs(distance(game,b)-Math.min(215,H*.25))>.01)throw Error('entry position');
    if(b.spec!==bosses[i]||$('bossName').textContent!==b.spec.name||!$('bossWarning').hidden||
       $('bossVitals').hidden||!$('bossVitals').classList.contains('arriving')||
       $('bossTime').textContent!==(i===3?'01:00':'01:30'))throw Error('entrance');
   },i);
   await snap('arrival-'+i);
   await p.evaluate(()=>{
    const g=game,b=g.boss;
    b.hp=b.max*.45;pose(1.6);
    if($('bossVitals').classList.contains('arriving')||$('bossHP').style.width!=='45%')throw Error('boss health');
    pose(g.deadline-b.spec.at-10);
    if(!$('bossTime').classList.contains('urgent'))throw Error('time limit');
    Object.assign(b,{cool:0,cycle:b.spec.attacks.indexOf('rush'),x:-40,y:-142});
    enemyStep(b,1/60);g.x=49;g.y=18;enemyStep(b,.76);draw();
   });
   await snap('tracking-'+i);
   await p.evaluate(()=>{
    const g=game,b=g.boss,check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const near=(a,b)=>Math.abs(a-b)<1e-6;
    check(b.attack==='rush'&&near(b.lock,angle(b,g))&&near(b.length,distance(b,g)+104),'tracking');
    // A stall directly ahead clips the preview. A sidestep restores its full length.
    Object.assign(b,{x:0,y:0});
    g.shops=[{x:0,y:153,c:1,s:0}];g.x=0;g.y=220;enemyStep(b,.1);
    check(near(b.length,153-36-b.r)&&b.remaining===b.length,'blocked');
    g.x=173;g.y=0;enemyStep(b,.1);
    check(near(b.lock,0)&&near(b.remaining,277)&&b.tx===173&&b.ty===0,'clear again');
    g.x=0;g.y=-190;enemyStep(b,b.wind);
    check(b.dash>0&&near(b.lock,-PI/2)&&near(b.remaining,294),'launch tick');
    g.x=-140;g.y=36;
    for(let j=0;j<60&&b.dash>0;j++)enemyStep(b,1/60);
    check(!b.dash&&near(b.x,0)&&near(b.y,-294),'straight dash to preview endpoint');
    Object.assign(b,{x:0,y:0,wind:.15,total:1.15});g.x=0;g.y=200;
    enemyStep(b,.15);
    for(let j=0;j<30&&b.dash>0;j++)enemyStep(b,1/60);
    check(near(b.y,153-36-b.r)&&!b.dash,'dash stops at stall');
    const chalk=spawn(0,128,'chalk');
    chalk.cool=0;enemyStep(chalk,1/60);
    const lock=chalk.lock;
    g.y+=50;enemyStep(chalk,.2);
    check(chalk.attack==='rush'&&chalk.lock===lock,'ordinary charge must stay fixed');
    beatBoss();refresh();check($('bossBar').hidden,'stale boss UI');
   });
  }
  assert.deepEqual(errors,[]);
  console.log('All four boss warnings, pause, entrances, timers, tracking, stall clipping and straight launches OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
