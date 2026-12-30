// Run after tools/share.py or pass the deployed URL. Only touches the isolated test profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const live=process.argv[2];
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',req=>errors.push(req.url().slice(0,100)));
  if(!live)p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('unexpected network request')});
  fs.mkdirSync('check',{recursive:true});
  const snap=name=>p.locator('#frame').screenshot({path:'check/title-'+name+'.png',animations:'disabled'});
  for(const file of live?[live]:['web/index.html','night-shift.html']){
   await p.goto(live||pathToFileURL(file).href,{timeout:60000});
   await p.waitForSelector('#start:enabled');
   await p.evaluate(async()=>{sound=false;await document.fonts.ready});
   assert.ok(await p.evaluate(()=>document.fonts.check('700 22px Duty')&&document.querySelectorAll('#art img').length===4));
   if(file==='web/index.html'){
    await p.evaluate(()=>{start();pause()});
    const paper=await p.locator('.runStats').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.ok(paper.includes(new URL('paper.webp',p.url()).href),paper);
   }
  }
  const baseStats={gear:['100'],glass:['90','+10%'],thread:['120','10%'],spore:['110','+20']};
  for(const [id,name] of Object.entries({gear:'유진',glass:'지은',thread:'민지',spore:'수진'})){
   await p.tap('#pick-'+id);
   assert.equal(await p.textContent('#dutyName'),name);
   assert.equal(await p.locator('#roster [aria-pressed=true]').count(),1);
   assert.equal(await p.locator('#art img:visible').getAttribute('id'),'figure-'+id);
   assert.ok(await p.evaluate(id=>{
    const drawn=$('weaponRibbon').querySelector('canvas');
    return $('playStyle').textContent.startsWith(weaponBook[id][0])&&
      drawn.toDataURL()===skillIcon(id,null).toDataURL();
   },id),id+' weapon');
   assert.deepEqual(await p.locator('.witchStat b').allTextContents(),baseStats[id]);
   await snap(id);
   await p.tap('#inspectWitch');
   assert.ok(await p.isVisible('#witchSheet'));
   assert.ok(await p.evaluate(id=>{
    const skill=survivalBook[id];
    return $('witchSheetName').textContent.startsWith(friends[id].name)&&
      $('witchAbilities').textContent.includes(skill.name)&&
      $('witchAbilities').textContent.includes('쿨타임 '+SURVIVAL_COOLDOWN+'초')&&
      [...$('witchValues').rows].every(row=>row.cells[1].textContent===row.cells[2].textContent);
   },id));
   await p.keyboard.press('1');
   await p.keyboard.press('Escape');
   assert.ok(await p.evaluate(id=>state==='title'&&selected===id&&!$('witchSheet').open,id));
  }
  await p.focus('#pick-thread');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('#roster [aria-pressed=true]').getAttribute('id'),'pick-thread');
  await p.evaluate(()=>{best=12345;trackBest();$('wallet').textContent=123456});
  for(const [width,height] of [[320,480],[320,568],[320,640],[360,800],[390,844],[430,932],[844,390],[568,320],[1280,900]]){
   await p.setViewportSize({width,height});
   await snap(width+'x'+height);
   const missed=await p.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const frame=rect('#title'),bad=[];
    for(const b of document.querySelectorAll('#title button,#settings')){
     const {left,top,right,bottom,width,height}=b.getBoundingClientRect();
     if(left<frame.left-1||top<0||bottom>frame.bottom+1||right>frame.right+1||width<43||height<43||
       !b.contains(document.elementFromPoint(left+width/2,top+height/2)))bad.push(b.id);
    }
    if(rect('.brand').right>rect('#wallet').left||rect('.brand').bottom>rect('#pick-gear').top)bad.push('logo');
    if(rect('#pick-spore span').bottom>rect('.intro').top)bad.push('roster');
    const card=rect('.duty');
    for(const selector of ['.witchStat:first-child','.witchStat:last-child','#survivalName']){
     const box=rect(selector);
     if(box.top<card.top||box.bottom>card.bottom||box.right>card.right||box.width<=0)bad.push(selector);
    }
    const hint=rect('#playStyle'),line=parseFloat(getComputedStyle($('playStyle')).lineHeight);
    if(hint.height>line+1||hint.bottom>rect('.duty').bottom||hint.right>rect('.duty').right)bad.push('description');
    return bad;
   });
   assert.deepEqual(missed,[],width+'x'+height);
   await p.tap('#inspectWitch');
   assert.ok(await p.locator('#witchSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),'witch sheet '+width+'x'+height);
   await p.tap('#closeWitchSheet');
  }
  await p.setViewportSize({width:320,height:568});
  await p.tap('#pick-spore');
  for(const [button,staff] of Object.entries({drawShop:'porta',workshop:'kalla',inscribe:'ella',start:'kang'})){
   await p.tap('#'+button);
   assert.equal(await p.locator('#office:visible').getAttribute('data-staff'),staff);
   await p.tap('#leaveOffice');
   assert.equal(await p.textContent('#dutyName'),'수진');
  }
  await p.tap('#forge');
  assert.equal(await p.locator('#office:visible').getAttribute('data-staff'),'mare');
  assert.equal(await p.locator('#desk [data-key]').count(),7);
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
   await p.setViewportSize({width,height});
   for(const id of ['kang','porta','kalla','ella','mare']){
    await p.tap('#counters [data-staff='+id+']');
    assert.equal(await p.locator('#office').getAttribute('data-staff'),id);
    assert.equal(await p.locator('#counters [aria-pressed=true]').getAttribute('data-staff'),id);
    await snap('desk-'+id+'-'+width);
    const overflow=await p.evaluate(()=>{
     const s=$('officeScroll');
     return [s.scrollWidth-s.clientWidth,s.scrollHeight-s.clientHeight];
    });
    assert.equal(overflow[0],0,id+' width '+width);
    assert.ok(overflow[1]<=1,id+' height '+height+' overflow '+overflow[1]);
   }
  }
  await p.evaluate(()=>{profile.coins=18;saveProfile()});
  await p.tap('#counters [data-staff=kang]');
  await p.tap('#counters [data-staff=mare]');
  await p.tap('#desk [data-key=power]');
  assert.equal(await p.textContent('#balance'),'0');
  assert.equal(await p.locator('[data-key=power] .lit').count(),1);
  assert.equal(await p.locator('#staff img').getAttribute('alt'),'도장을 찍는 마레');
  await p.setViewportSize({width:320,height:568});
  await p.keyboard.press('Escape');
  const expected=await p.evaluate(()=>{
   profile.coins=235;giveGear(2,'gear');
   const c=profile.campaign;
   c.clears[0]=1;c.route=1;c.stock.rok=2;c.sockets.gear='kal';
   saveProfile();
   localStorage.nightMarketBest='12345';
   localStorage.nightMarketAudio='off';
   localStorage.nightMarketMix='{"music":31,"fx":42,"voice":53}';
   localStorage.unrelated='keep';
   return {...localStorage};
  });
  await p.reload();await p.waitForSelector('#start:enabled');
  assert.ok(await p.evaluate(()=>profile.coins===235&&best===12345&&profile.campaign.route===1));
  await p.getByRole('button',{name:'설정',exact:true}).tap();
  assert.ok(await p.isVisible('#settingsPanel'));
  await snap('settings');
  await p.tap('#resetSave');
  assert.ok(!await p.isVisible('#resetBattle'));
  await p.getByRole('button',{name:'취소'}).tap();
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),expected);
  await p.tap('#resetSave');await p.keyboard.press('Escape');
  assert.ok(await p.isVisible('#settingsPanel'));
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),expected);
  await p.keyboard.press('Escape');
  await p.tap('#pick-thread');await p.tap('#start');await p.tap('#dispatch');
  assert.equal(await p.evaluate(()=>game.hero),'thread');
  await p.tap('#pause');await p.tap('#settings');await p.tap('#resetSave');
  assert.ok(await p.isVisible('#resetBattle'));
  await snap('reset');
  await p.tap('#confirmReset');
  assert.ok(await p.isVisible('#resetNotice'));
  assert.ok(await p.evaluate(()=>state==='title'&&!game&&!document.querySelector('dialog[open]')));
  delete expected['nightMarket.engraving.v1'];delete expected.nightMarketBest;
  for(const reload of [false,true]){
   if(reload){await p.reload();await p.waitForSelector('#start:enabled')}
   assert.deepEqual(await p.evaluate(()=>({...localStorage})),expected);
   assert.ok(await p.evaluate(()=>{
    const c=profile.campaign;
    return !sound&&!best&&!$('record').textContent&&$('wallet').textContent==='0'&&
      !profile.coins&&engravings.every(([key])=>!profile[key])&&!unlocked()&&!c.route&&
      !c.bag.length&&!Object.values(c.stock).some(Boolean)&&!Object.keys(c.sockets).length;
   }));
  }
  // Check alternate weapons and the equipped values against a real sortie.
  for(const id of Object.keys(baseStats)){
   await p.evaluate(id=>{
    const c=profile.campaign;
    profile.life=2;profile.guard=1;profile.pull=3;
    c.starters[id]=witches[id].alternate;
    c.bag=['cotton_coat','rubber_boots','cog_brooch','dawn_wreath'].map(base=>({base,rank:1,lv:2,who:id,uid:c.next++}));
    selectWitch(id);
   },id);
   await p.focus('#inspectWitch');await p.keyboard.press('Enter');
   assert.equal(await p.locator('#witchValues .boosted').count(),4);
   const values=await p.locator('#witchValues td:last-child').allTextContents();
   const weapon=await p.textContent('.witchAbility:first-child b');
   await p.tap('#closeWitchSheet');
   assert.deepEqual(await p.locator('.witchStat b').allTextContents(),baseStats[id]);
   const sortie=await p.evaluate(()=>{
    start();
    const stats=[String(game.maxHP),bonus(movementScale()-1),statValue(game.guard*100)+'%','+'+game.pull];
    const name=weaponBook[game.primary][0];home();return {stats,name};
   });
   assert.deepEqual(values,sortie.stats,id+' equipped stats');
   assert.equal(weapon,sortie.name);
  }
  assert.deepEqual(errors,[]);
  console.log('Title: 4 witches, 8 starter weapons, equipped stats, 9 viewport sizes, office services, settings, dispatch and save reset OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
