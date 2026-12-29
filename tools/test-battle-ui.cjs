// Run in a fresh Chrome context, locally or against the published game.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled',{timeout:30000});
  await p.evaluate(()=>document.fonts.ready);
  const tap=s=>p.locator(s).tap();
  const snap=key=>p.screenshot({path:'check/battle-'+key+'.png',animations:'disabled'});
  async function layouts(key){
   for(const [width,height,suffix] of [[390,844,''],[320,568,'-small'],[430,932,'-large'],[844,390,'-wide'],[1280,900,'-desktop']]){
    await p.setViewportSize({width,height});
    await snap(key+suffix);
    const overflow=await p.evaluate(()=>{
     const popup=document.querySelector('.popup');
     const clipped=[...popup.querySelectorAll('button,.lootInfo,.pathHint,.card small')].filter(e=>e.scrollWidth>e.clientWidth+1);
     return [popup.scrollWidth-popup.clientWidth,popup.scrollHeight-popup.clientHeight,clipped.map(e=>e.textContent)];
    });
    assert.equal(overflow[0],0,key+suffix+' horizontal overflow');
    if(height>=568)assert.equal(overflow[1],0,key+suffix+' vertical overflow');
    assert.deepEqual(overflow[2],[],key+suffix+' clipped labels');
   }
   await p.setViewportSize({width:390,height:844});
  }
  await p.evaluate(()=>{
   sound=false;home();selectWitch('gear');start();
   const g=game;
   g.t=519;g.level=21;g.cleared=1;g.banishes=1;profile.banish=1;
   g.team=[{id:'glass',lv:4,link:true,cool:1},{id:'thread',lv:3,link:true,cool:1,volleys:0}];
   showTeam();
   for(const [id,n] of Object.entries({gear:6,turret:3,storm:3,pierce:3,haste:1})){
    for(let k=0;k<n;k++)upgradeSkill(id);
   }
   refresh();draw();showOffers(['haste','ally-thread','needle']);
  });
  const haste='[data-skill=haste]';
  assert.match(await p.textContent(haste),/−5% → −10%.*개틀링 캐논/);
  assert.match(await p.textContent('[data-skill=ally-thread]'),/반사 시침.*해금/);
  assert.equal(await p.evaluate(()=>game.upgrade.haste),1);
  await layouts('draft');
  await tap('#actions button:nth-child(2)');await tap('#guide button');
  await tap('#actions button:nth-child(3)');
  assert.ok(await p.isDisabled(haste));
  await tap('#actions button');
  await p.focus(haste);await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>game.upgrade.haste),2);
  assert.equal(await p.evaluate(()=>upgradeHint('haste').ready),false);
  await p.evaluate(()=>{
   start();
   for(let k=0;k<6;k++)upgradeSkill('gear');
   upgradeSkill('haste');
   openBox({type:'elite',x:0,y:0});openBox({type:'elite',x:0,y:0});tick(1/60);
  });
  assert.match(await p.textContent('.chestGain'),/정예 상자.*속사 1 → 2/);
  assert.equal(await p.locator('.chestGain').count(),2);
  await tap('[data-evolve=gear-haste]');
  assert.deepEqual(await p.evaluate(()=>[game.evolved.gear,state,game.evolutionBoxes]),['haste','play',0]);

  async function win(hero,route,rank,base){
   await p.evaluate(({hero,route,rank,base})=>{
    home();selectWitch(hero);
    const c=profile.campaign;
    c.route=route;c.clears.fill(1);c.bag=[];
    if(rank!==null)c.bag.push({uid:c.next++,base,rank,lv:2,who:hero});
    start();
    const g=game;
    Object.assign(g,{t:1163.4,kills:6791,coins:404,boxes:10,cleared:4,level:42});
    profile.coins=2227;
    g.team=['glass','thread','spore'].filter(id=>id!==hero).slice(0,2).map(id=>({id,lv:4,link:true,cool:1}));
    showTeam();
    for(const [id,n] of Object.entries({[hero]:6,storm:7,turret:6,coil:5,haste:5,pierce:3,power:4})){
     for(let k=0;k<n;k++)upgradeSkill(id);
    }
    g.evolved[hero]=Object.keys(weaponBook[hero][4]).find(id=>g.upgrade[id]>=2);
    clearDistrict(g);Object.assign(g.prize,{base,rank:Math.max(route<3?1:2,rank||0),lv:1});
    saveProfile();refresh();draw();finish(true);
   },{hero,route,rank,base});
  }
  await win('gear',0,0,'rubber_boots');
  assert.match(await p.textContent('.wonItem'),/이동 속도 \+4% → \+8%/);
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.seal')).animationName),'none');
  await layouts('clear');
  const equipped=()=>p.evaluate(()=>profile.campaign.bag.map(x=>x.who));
  await p.focus('.equipPrize');await p.keyboard.press('Enter');
  assert.deepEqual(await equipped(),['','gear']);
  assert.equal(await p.textContent('.equipPrize'),'되돌리기');
  await tap('.equipPrize');assert.deepEqual(await equipped(),['gear','']);
  await tap('.equipPrize');await tap('#options .primary');
  assert.equal(await p.getAttribute('[data-route="1"]','aria-pressed'),'true');
  await p.reload();await p.waitForSelector('#start:enabled',{timeout:30000});
  assert.deepEqual(await equipped(),['','gear']);
  await p.evaluate(()=>{sound=false});
  await win('glass',1,1,'rubber_boots');
  assert.equal(await p.textContent('.wonItem .lower'),'+8%');
  await snap('lower');await tap('.equipPrize');await tap('.equipPrize');
  assert.deepEqual(await equipped(),['glass','']);
  await win('thread',2,null,'cotton_coat');
  await snap('empty');await tap('.equipPrize');assert.deepEqual(await equipped(),['thread']);
  await tap('.equipPrize');assert.deepEqual(await equipped(),['']);
  await win('spore',3,1,'cotton_coat');await snap('coat');
  assert.doesNotMatch(await p.textContent('.lootInfo small'),/%/);
  await win('gear',4,null,'rubber_boots');
  assert.equal(await p.textContent('#options .primary'),'한 판 더');
  await tap('#options .primary');assert.equal(await p.evaluate(()=>state),'play');
  assert.deepEqual(errors,[]);
  console.log('Draft, guide, exclusion, evolution, clear, gear swap/undo, persistence and next district OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
