// Run after tools/share.py, or pass the deployed URL. Keep real saves out of the test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Keep enemy placement the same between reference captures.
  await p.addInitScript(()=>{let n=12367;Math.random=()=>(n=n*16807%2147483647)/2147483647});
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>document.fonts.ready);
  fs.mkdirSync('check',{recursive:true});
  function stageHud(which){
   sound=false;home();
   profile.dispatched=true; // Capture ongoing combat at every size. First launch has its own test.
   const id={early:'gear',full:'thread',boss:'glass',wave:'spore'}[which];
   selectWitch(id);
   profile.campaign.sockets=which==='full'?{thread:'sol',turret:'kal'}:{};
   start();const g=game;
   if(which==='early'){
    Object.assign(g,{t:7,kills:12,coins:3,xp:g.need*.34});
   }else{
    const full=which==='full';
    Object.assign(g,{level:full?32:24,t:full?1039:550,cleared:full?3:1,kills:full?5732:2914,coins:full?326:157,hp:full?43:70,need:320,xp:full?221:111});
    const ranks=full?{thread:6,turret:7,storm:5,shear:4,haste:3,area:2,power:5}:{[id]:6,lens:6,flask:3,pierce:3,area:2};
    for(const [skill,n] of Object.entries(ranks))for(let i=0;i<n;i++)upgradeSkill(skill);
    if(full){g.evolved.thread='haste';g.sewing.stacks=5}
    const team=full?['glass','gear']:which==='boss'?['thread','spore']:['gear','thread'];
    g.team=team.map((id,k)=>({id,lv:full?4:3-k,link:true,cool:1,volleys:0}));
    if(!full)g.drops=[{type:'elite',x:-85,y:-1100},{type:'royal',x:900,y:110}];
   }
   g.banner=0;
   if(which==='boss')startBoss(bosses[1]);
   if(which==='wave'){g.t=488;spawnElite(ELITE_WAVES[3])}
   showTeam();drawSlots($('slots'));refresh();draw();state='capture';
  }
  for(const [width,height,suffix] of [[390,844,''],[320,568,'-small'],[568,320,'-short'],[1280,900,'-desktop']]){
   await p.setViewportSize({width,height});
   const firstWeapon=()=>p.locator('#slots .weapon .slot').first().boundingBox();
   let initial;
   for(const which of ['early','full','boss','wave']){
    await p.evaluate(stageHud,which);
    const key=which+suffix;
    if(which==='early')initial=await firstWeapon();
    else assert.deepEqual(await firstWeapon(),initial,key+' moved or resized the first weapon');
    await p.screenshot({path:'check/battle-hud-'+key+'.png',animations:'disabled'});
    const misses=await p.evaluate(()=>{
     const missed=[],rect=id=>$(id).getBoundingClientRect();
     const bar=rect('hud'),clock=rect('time'),kit=rect('kitBar'),pause=rect('pause');
     const badge=rect('survivalHud');
     if(badge.left<rect('lv').right+3||badge.right+3>clock.left||badge.top<bar.top||
        badge.bottom>bar.bottom||badge.width<25)missed.push('survival badge');
     const tally=document.querySelector('.tally').getBoundingClientRect();
     if(Math.abs(clock.left+clock.right-bar.left-bar.right)>1||rect('lv').right>clock.left||
       tally.left<clock.right||tally.right>pause.left)missed.push('clock');
     if(pause.width<44||pause.height<44||!$('pause').contains(document.elementFromPoint(pause.x+22,pause.y+22)))missed.push('pause');
     if(rect('slots').right+5>rect('team').left||rect('team').right>kit.right)missed.push('kit');
     for(const icon of document.querySelectorAll('#slots [data-id],#team>span')){
      const box=icon.getBoundingClientRect();
      if(box.width<25||box.top<kit.top||box.bottom>kit.bottom)missed.push('skill size');
     }
     if(Math.abs(rect('xp').width/bar.width-game.xp/game.need)>.001)missed.push('xp');
     if(document.elementFromPoint(clock.x+10,clock.y+12)!==field)missed.push('blocked steering');
     if(!$('wave').hidden){
      const unit=W/field.clientWidth,top=rect('wave').bottom;
      const arrows=chestArrows(game,top*unit,H);
      if(top<kit.bottom-1||arrows.length!==2||arrows.some(a=>a.y<top*unit+27||
        Math.abs(a.x-W/2)<40&&Math.abs(a.y-H*HERO_Y)<58))missed.push('wave and arrows');
     }
     return missed;
    });
    assert.deepEqual(misses,[],key);
    if(which==='full'){
     assert.equal(await p.locator('#slots .slot:visible').count(),7);
     assert.equal(await p.locator('#team.paired canvas').count(),2);
     assert.equal(await p.textContent('#time'),'02:41');
     assert.ok(await p.locator('#slots .ready[data-piece]').evaluate(el=>
      getComputedStyle(el,'::before').content.includes('✦')&&getComputedStyle(el,'::after').content!=='none'));
     assert.equal(await p.locator('#slots .dual').evaluate(el=>getComputedStyle(el).getPropertyValue('--flurry')),'62.5%');
    }
   }
  }
  await p.setViewportSize({width:320,height:568});
  await p.evaluate(()=>{
   start();Object.assign(game,{kills:12345,coins:1234,level:100,t:1191,cleared:3,xp:0});
   activateSurvival(game);refresh();
  });
  assert.ok(await p.evaluate(()=>$('time').getBoundingClientRect().right<document.querySelector('.tally').getBoundingClientRect().left));
  assert.ok(await p.evaluate(()=>{
   const label=document.createRange();label.selectNodeContents($('lv'));
   const text=label.getBoundingClientRect(),badge=$('survivalHud'),timer=badge.querySelector('b').getBoundingClientRect();
   return text.left>=$('playerFace').getBoundingClientRect().right&&text.right<$('lv').getBoundingClientRect().right&&
    !$('survivalEffect').hidden&&badge.textContent==='30s'&&timer.right<$('time').getBoundingClientRect().left;
  }),'level and survival countdown at 320px');
  await p.tap('#pause',{timeout:4000});
  assert.equal(await p.evaluate(()=>state),'pause');
  await p.tap('#options .primary',{timeout:4000});
  assert.equal(await p.evaluate(()=>state),'play');
  assert.deepEqual(errors,[]);
  console.log('HUD: four witches, 4 sizes, XP, skill markers, duo, arrows, touch and pause OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
