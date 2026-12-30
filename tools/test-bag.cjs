// Use an isolated Chrome profile. Accepts a live game URL or the offline build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const ready=async()=>{
   await p.waitForSelector('#start:enabled',{timeout:30000});
   await p.evaluate(()=>{sound=false;return document.fonts.ready});
  };
  const tap=s=>p.tap(s);
  const snap=name=>p.locator('#office').screenshot({path:'check/bag-'+name+'.png'});
  const slot=key=>'[data-slot='+key+']';
  const gear=uid=>'.gearGrid [data-item="'+uid+'"]';
  const action='.forgeActions .goldAction';
  const worn=()=>p.evaluate(()=>profile.campaign.bag.slice(0,6).map(x=>x.who));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await ready();await tap('#equipmentBag');await snap('empty');
  assert.equal(await p.isDisabled('#autoEquip'),true);
  await tap('.emptyBag button');
  assert.equal(await p.getAttribute('#office','data-staff'),'porta');
  await p.evaluate(()=>{
   const c=profile.campaign;
   profile.coins=325;
   for(const [base,rank,lv,who=''] of [
    ['glass_orb',1,2,'gear'],['bp_shotgun',2,3],['cotton_coat',1,4,'gear'],
    ['dress_pattern_dual',2,2],['rubber_boots',1,2,'gear'],['spring_ring',3,5,'glass'],
    ['clockwork_gauntlets',3,2],['dawn_wreath',2,5,'gear'],['wind_boots',1,5],
    ['cotton_coat',2,3],['copper_ring',2,2],['amber_bead',2,1],
    ['starlight_ring',3,1],['cog_brooch',1,3],['specimen_twilight_forest',3,1]
   ])c.bag.push({base,rank,lv,uid:c.next++,who});
   for(let j=0;j<58;j++)c.bag.push({base:Object.keys(equipBases)[(j*13+15)%226],rank:j%3,lv:j%5+1,uid:c.next++,who:''});
   saveProfile();
  });
  await tap('#counters [data-staff=bag]');
  assert.equal(await p.locator('.gearGrid button').count(),73);
  await tap(gear(2));await snap('compare');
  assert.match(await p.textContent('.inspection .forgeStat'),/18% → \+30%/);
  await tap(slot('medium'));await snap('slot');
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.gearGrid button')].every(b=>equipBases[profile.campaign.bag[+b.dataset.item-1].base].slot==='medium')));
  await tap(gear(2));await tap(action);
  assert.deepEqual(await worn(),['','gear','gear','','gear','glass']);
  await tap(action);assert.equal((await worn())[1],'');
  await tap(action);
  await tap('.bagTools button');
  await tap(gear(4));assert.equal(await p.textContent(action),'민지 선택');
  await tap(action);assert.equal((await worn())[3],'');
  await tap(action);assert.equal((await worn())[3],'thread');
  await tap(gear(6));assert.equal(await p.textContent(action),'지은 선택');
  await tap(action);assert.equal((await worn())[5],'glass');
  const filter=p.getByLabel('착용 상태',{exact:true}),order=p.getByLabel('장비 정렬',{exact:true});
  await filter.selectOption('on');assert.equal(await p.locator('.gearGrid button').count(),6);
  await filter.selectOption('ready');
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.gearGrid button')].every(b=>{
   const x=profile.campaign.bag[+b.dataset.item-1],owner=equipBases[x.base].owner;
   return !x.who&&(!owner||owner===selected);
  })));
  await filter.selectOption('all');await order.selectOption('recent');
  assert.equal(await p.locator('.gearGrid button').first().getAttribute('data-item'),'73');
  await order.selectOption('slot');
  await tap(gear(15));
  const bad=[];
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[1280,900],[568,320],[844,390]]){
   await p.setViewportSize({width,height});
   await snap(width+'x'+height);
   const misses=await p.evaluate(()=>{
    const issues=[],rect=s=>document.querySelector(s).getBoundingClientRect();
    for(const sel of ['#officeScroll','.bagTools','.gearStats','.inspection','.forgeActions','#counters']){
     const el=document.querySelector(sel);
     if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)issues.push([sel,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
    }
    if(rect('.gearGrid').height<rect('.gearGrid button').height)issues.push('grid');
    if(rect('#autoEquip').left<rect('#officeTitle').right||rect('#autoEquip').height<44)issues.push('auto equip');
    for(const b of document.querySelectorAll('#autoEquip,#counters button,.forgeActions button,.crew button,.equipped button')){
     const {x,y,width,height}=b.getBoundingClientRect();
     if(!b.contains(document.elementFromPoint(x+width/2,y+height/2)))issues.push(b.textContent);
    }
    return issues;
   });
   if(misses.length)bad.push([width,misses]);
  }
  await p.setViewportSize({width:390,height:844});
  await tap('.forgeActions .minorAction');
  assert.equal(await p.getAttribute('#office','data-staff'),'kalla');
  assert.match(await p.textContent('.inspection .lootInfo b'),/황혼의 포자림/);
  await p.reload();await ready();await tap('#equipmentBag');
  assert.deepEqual(await worn(),['','gear','gear','thread','gear','glass']);
  await tap('#counters [data-staff=kang]');await tap('#dispatch');
  assert.equal(await p.evaluate(()=>game.gear.medium),30);
  // A rare crystal beats a higher-rank blueprint. Stronger gear either belongs
  // to another witch or is reserved for her. Equal bonuses keep the worn copy.
  await p.evaluate(()=>{
   home();selectWitch('gear');
   const c=profile.campaign;
   c.bag=[];c.next=1;
   for(const [base,rank,lv,who=''] of [
    ['glass_orb',0,1,'gear'],['bp_shotgun',3,1],['crystal_core',2,5],
    ['dress_pattern_dual',3,5],['glass_orb',3,5,'glass'],
    ['dawn_wreath',2,3],['dawn_wreath',2,3,'gear'],['cotton_coat',1,4],
    ['clockwork_gauntlets',3,5,'gear'],['clockwork_gauntlets',2,3],
    ['rubber_boots',0,2,'gear'],['wind_boots',1,5],['cog_brooch',1,3],
    ['spring_ring',3,5,'glass'],['copper_ring',1,2]
   ])c.bag.push({base,rank,lv,uid:c.next++,who});
   saveProfile();
  });
  await tap('#equipmentBag');await snap('auto-before');
  await tap(slot('medium'));await filter.selectOption('on');
  await tap('#autoEquip');
  assert.equal(await p.textContent('#autoEquip'),'5개 장착');
  assert.equal(await p.isDisabled('#autoEquip'),true);
  assert.equal(await filter.inputValue(),'on');
  assert.equal(await p.getAttribute(slot('medium'),'aria-pressed'),'true');
  assert.equal(await p.locator('.equipped .justEquipped').count(),5);
  const owners=['','','gear','','glass','','gear','gear','gear','','','gear','gear','glass','gear'];
  assert.deepEqual(await p.evaluate(()=>profile.campaign.bag.map(x=>x.who)),owners);
  assert.equal(await p.evaluate(()=>equipBest('gear').length),0);
  await snap('auto-after');
  await tap('.crew [data-witch=thread]');await tap('#autoEquip');
  owners[3]='thread';owners[5]='thread';owners[9]='thread';owners[10]='thread';
  assert.deepEqual(await p.evaluate(()=>profile.campaign.bag.map(x=>x.who)),owners);
  await p.reload();await ready();await tap('#equipmentBag');
  assert.deepEqual(await p.evaluate(()=>profile.campaign.bag.map(x=>x.who)),owners);
  await tap('#counters [data-staff=kang]');
  assert.equal(await p.locator('#autoEquip').count(),0);
  assert.ok(await p.isVisible('#balance'));
  await tap('#dispatch');
  assert.deepEqual(await p.evaluate(()=>game.gear),{medium:39,head:46,outfit:44,gloves:25,shoes:14,brooch:10,ring:9});
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  console.log('Bag: manual and automatic gear, best bonuses, ties, ownership, filters, workshop, save, combat and seven layouts OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
