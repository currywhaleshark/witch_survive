// Check the full selection flow in an isolated save, then isolate each attack.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tap=s=>page.locator(s).tap();
  const shot=id=>page.locator('#frame').screenshot({path:'check/starter-'+id+'.png'});
  await page.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await page.waitForSelector('#start:enabled');
  await page.evaluate(async()=>{sound=false;profile.dispatched=true;await document.fonts.ready});
  const pairs={gear:'cutter',glass:'focus',thread:'rend',spore:'tea'};
  await tap('#start');
  for(const [hero,id] of Object.entries(pairs)){
   await tap('.crew [data-witch='+hero+']');
   assert.deepEqual(await page.locator('[data-starter]').evaluateAll(bs=>bs.map(b=>b.dataset.starter)),[hero,id]);
   assert.equal(await page.getAttribute('[data-starter='+hero+']','aria-pressed'),'true');
   await tap('[data-starter='+id+']');
   assert.equal(await page.getAttribute('[data-starter='+id+']','aria-pressed'),'true');
   assert.equal(await page.locator('.starterPaths span').count(),2);
   await shot('pick-'+id);
   await tap('#dispatch');
   await page.evaluate(({hero,id})=>{
    const g=game;
    if(g.primary!==id||g.hero!==hero||g.weapons.join()!==id||g.upgrade[id]!==1||g.upgrade.survival!==1||
       g.firearm||g.sewing||g.maxHP!==witches[hero].health)throw Error('loadout '+id);
    if(availableSkills().filter(k=>weaponOwner[k]).join()!==id)throw Error('exclusive pool');
    upgradeSkill(hero);
    if(g.upgrade[hero]||g.weapons.length!==1)throw Error('other starter added');
    pause();showGuide();
    const list=[...document.querySelectorAll('#weaponGuide [data-skill-id]')].map(b=>b.dataset.skillId);
    if(list.length!==12||list.filter(k=>weaponOwner[k]).join()!==id)throw Error('guide '+list);
    $('guide').close();
    document.querySelector('.inspectSlot').click();
    const details=$('skillDetails').textContent;
    if(!details.includes(weaponBook[id][0])||/NaN|undefined/.test(details))throw Error('details '+details);
    home();
   },{hero,id});
   await tap('#start');
  }
  await page.reload();await page.waitForSelector('#start:enabled');
  assert.deepEqual(await page.evaluate(()=>profile.campaign.starters),pairs);
  await tap('#start');await tap('[data-starter=gear]');await tap('#dispatch');
  assert.equal(await page.evaluate(()=>game.primary),'gear');
  await page.evaluate(()=>{
   sound=false;
   const ok=(v,msg)=>{if(!v)throw Error(msg)};
   const near=(v,n)=>Math.abs(v-n)<1e-5;
   window.trial=(id,path)=>{
    home();const hero=weaponOwner[id];selectWitch(hero);
    profile.campaign.starters[hero]=id;
    start();const g=game;
    g.mobs=[];g.spawn=1e5;g.need=1e6;g.immune=20;
    if(path){
     for(let n=1;n<7;n++)upgradeSkill(id);
     upgradeSkill(path);upgradeSkill(path);
     ok(readyPaths(id).join()===path,'recipe '+id);
     g.level=9;
     offerEvolution();
     document.querySelector('[data-evolve="'+id+'-'+path+'"]').click();
     ok(state==='play'&&g.evolved[id]===path,'evolution '+id);
    }
    return g;
   };
   window.dummy=(x,y=0)=>Object.assign(spawn(0,110),{x,y,speed:0,hp:10000,max:10000,r:10});
   const step=n=>{for(let i=0;i<n;i++){game.t+=1/60;advanceStarters(game,1/60)}};
   let g=trial('cutter'),a=dummy(48),b=dummy(-48);
   witchFire(a);ok(a.hp===9991&&a.slow>0&&b.hp===10000,'cutter cone and slow');
   const contact=(kind,dash=0)=>{
     g.immune=0;
     const hp=g.hp,m=Object.assign(dummy(8),{kind,dash,lock:0});
     enemyStep(m,0);
     return hp-g.hp;
   };
   ok(near(contact('mob'),6.5),'cutter reduces regular contact');
   ok(contact('mob',.3)===21&&contact('elite')===20,'no reduction on rush or elite');
   g=trial('cutter','haste');a=dummy(48);b=dummy(-48);witchFire(a);
   ok(a.hp<10000&&b.hp<10000&&b.exposedUntil>g.t,'grind around caster');
   ok(contact('mob')===10,'grinder does not inherit contact protection');
   const hp=b.hp;hit(b,10);ok(near(hp-b.hp,12),'exposure');
   g=trial('cutter','power');a=dummy(48);witchFire(a);
   const first=a.hp;g.t=.41;enemyStep(a,1/60);ok(a.hp<first&&a.wound.left===2,'saw bleed');
   g=trial('focus');a=dummy(185);b=dummy(220);witchFire(a);
   const beam=g.casts[0];
   ok(a.hp===9995&&b.hp===10000&&!beam.gold,'instant single target beam');
   ok(beam.x===g.x&&beam.y===g.y,'focus beam starts at Jieun');
   for(let frame=0;frame<12;frame++){
     g.x-=1;g.y+=2;step(1);
     ok(beam.x===g.x&&beam.y===g.y,'moving beam origin');
     ok(near(beam.x+Math.cos(beam.a)*beam.r,a.x)&&near(beam.y+Math.sin(beam.a)*beam.r,a.y),'fixed impact');
   }
   g.x=g.y=0;step(8);ok(!g.casts.length&&a.hp===9995&&b.hp===10000,'afterglow deals no damage');
   for(let i=2;i<=7;i++){
     witchFire(a);
     ok(g.casts[0].gold===(i%3===0),'gold on every third hit '+i);
     step(20);
   }
   ok(a.hp===9945&&b.hp===10000,'focus ramp and double damage cap');
   const blocker=dummy(85,0);
   witchFire(a);
   ok(blocker.hp===9995&&a.hp===9945&&g.focusTarget===blocker&&!g.casts[0].gold,'interception resets streak');
   step(90);witchFire(blocker);
   ok(blocker.hp===9990&&g.focusHits===1,'streak expires');
   g.mobs=[b];ok(starterTarget(g)===b,'release a despawned target');
   upgradeSkill('haste');upgradeSkill('haste');
   const period=basicInterval(g),fragile=dummy(70);
   fragile.hp=1;witchFire(b);
   ok(fragile.hp<=0&&near(g.fire,period*.75)&&g.intervals.focus===g.fire,'intercepting kill shortens the next interval and HUD timer');
   witchFire(b);
   ok(near(g.fire,period)&&g.intervals.focus===g.fire,'focus bonus expires after one shot');
   g=trial('focus','area');a=dummy(105);b=dummy(106,66);const behind=dummy(-90);
   witchFire(a);ok(a.hp<10000&&b.hp<10000&&behind.hp===10000,'prism spread');
   a.hp=1;witchFire(a);
   ok(a.hp<=0&&near(g.fire,basicInterval(g)),'prism kill retains its own interval');
   g=trial('focus','power');a=dummy(50);b=dummy(170);witchFire(a);
   ok(a.hp<10000&&b.hp<10000&&g.fire<.13,'laser pierces');
   g.x=4;g.y=-7;step(2);
   ok(g.casts[0].x===g.x&&g.casts[0].y===g.y,'laser shares the same moving origin');
   g=trial('rend');a=dummy(140);b=dummy(15);witchFire(a);step(40);
   ok(a.hp===9992&&b.hp===10000,'two remote cuts');
   g=trial('rend','area');a=dummy(140);b=dummy(35);witchFire(a);step(10);
   ok(a.wound&&b.wound,'pinking area');
   g=trial('rend','haste');a=dummy(140);witchFire(a);step(10);a.x=20;step(40);
   ok(near(10000-a.hp,5*16*.75),'rapid cuts follow');
   g=trial('tea');a=dummy(90);b=dummy(-60);a.seeds=1;g.hp-=5;witchFire(a);
   ok(g.hp===g.maxHP-4&&a.hp===9994&&b.hp===10000,'tea cone and seed healing');
   g=trial('tea','pull');a=dummy(90);b=dummy(-82);witchFire(a);step(28);
   ok(b.x>-82&&b.hp===10000,'kettle pulls first');
   step(28);ok(b.hp<10000,'kettle explodes');
   g=trial('tea','power');a=dummy(75);b=dummy(0,75);witchFire(a);
   ok(a.x>75&&a.hp<10000&&b.hp===10000,'pressurised steam');
   g=trial('focus');a=dummy(110);witchFire(a);g.evolved.focus='area';step(20);
   ok(g.damageBySkill.has('focus')&&!g.damageBySkill.has('focus:area'),'retain pre-evolution source');
   for(const hero of Object.keys(witches)){
    const id=witches[hero].alternate;
    g=trial(id);a=dummy(60);tick(1/60);refresh();
    ok(g.intervals[id]>0&&!document.querySelector('#slots .cooldown').hidden,'HUD timer '+id);
    ok(!g.intervals[hero]&&g.weapons.length===1,'only selected weapon attacks');
   }
   state='capture';
  });
  for(const id of Object.values(pairs)){
   for(const path of await page.evaluate(id=>[null,...Object.keys(weaponBook[id][4])],id)){
    await page.evaluate(({id,path})=>{
     const g=trial(id,path);
     const mark=dummy(id==='cutter'?60:128);dummy(95,41);dummy(110,-65);dummy(166,3);dummy(-71,0);
     g.immune=0;
     witchFire(mark);
     const steps=id==='tea'&&path==='pull'?29:id==='rend'?9:id==='focus'&&!path?10:4;
     for(let i=0;i<steps;i++){g.t+=1/60;advanceStarters(g,1/60)}
     refresh();draw();state='capture';
    },{id,path});
    await shot(id+(path?'-'+path:''));
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Starter selection, save, guide, timers, eight evolutions, targeting, damage and effects OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
