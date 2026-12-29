// Run against the standalone game or a supplied URL, with an isolated save.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{sound=false;await document.fonts.ready});
  await p.tap('#workshop');
  assert.match(await p.textContent('#speech'),/꼬마 마녀/);
  await p.tap('.emptyBag button');
  assert.equal(await p.getAttribute('#office','data-staff'),'porta');
  await p.evaluate(()=>{
   selectWitch('gear');profile.coins=321;
   const c=profile.campaign;
   for(const [base,rank,lv,worn] of [
    ['glass_orb',1,2,true],['bp_shotgun',1,4],['cotton_coat',1,1],
    ['dress_pattern_dual',2,2],['rubber_boots',1,2,true],['spring_ring',3,5],
    ['clockwork_gauntlets',0,1],['dawn_wreath',2,5,true],['wind_boots',1,5],
    ['cotton_coat',2,3],['copper_ring',2,2],['amber_bead',2,1]
   ])c.bag.push({base,rank,lv,uid:c.next++,who:worn?'gear':''});
   saveProfile();
  });
  await p.tap('#counters [data-staff=kalla]');
  const gear=i=>'[data-item="'+i+'"]';
  const saved=()=>p.evaluate(()=>localStorage.getItem(SAVE_KEY));
  const before=await saved();
  await p.tap(gear(4));
  assert.ok(await p.isDisabled('#wear'));
  assert.match(await p.textContent('#speech'),/민지/);
  await p.tap(gear(6));assert.ok(await p.isDisabled('#temper'));
  await p.tap(gear(7));
  assert.ok(await p.evaluate(()=>document.querySelector('.gearBag .lootList').scrollTop>0));
  await p.tap('#temper');
  assert.ok(await p.isDisabled('#feed'));assert.ok(await p.isVisible('.emptyBag button'));
  await p.tap('#cancelFeed');
  await p.tap('[data-slot=medium]');
  assert.equal(await p.locator('[data-item]').count(),3);
  await p.tap(gear(2));
  assert.equal(await p.textContent('.forgeStat'),'공격 피해 +18% → +22%');
  assert.equal(await p.textContent('#wear'),'교체');
  await p.tap('#temper');
  assert.ok(await p.isDisabled('#feed'));
  assert.deepEqual(await p.locator('[data-item]').evaluateAll(rs=>rs.map(r=>+r.dataset.item)),[3,9]);
  await p.tap(gear(3));
  assert.match(await p.textContent('.forgeFuel'),/무명 덧옷.*소모 예정/);
  await p.tap('#cancelFeed');
  assert.equal(await saved(),before);
  assert.equal(await p.getAttribute('.equipped [aria-pressed=true]','data-slot'),'medium');
  await p.tap('#wear');
  assert.equal(await p.textContent('#wear'),'장착 해제');
  assert.ok(await p.isVisible(gear(1)));
  await p.tap('#temper');
  await p.focus(gear(3));await p.keyboard.press('Enter');
  assert.equal(await p.textContent('.forgeStat'),'공격 피해 +22% → +24%');
  await p.tap('#feed');
  assert.equal(await p.textContent('#temper'),'무료 승급');
  assert.ok(await p.evaluate(()=>!profile.campaign.bag.some(x=>x.uid===3)));
  await p.tap('#temper');
  assert.match(await p.textContent('#speech'),/희귀/);
  await p.tap('#wear');await p.tap('#wear');
  await p.reload();await p.waitForSelector('#start:enabled');
  assert.deepEqual(await p.evaluate(()=>{
   const bag=profile.campaign.bag,target=bag.find(x=>x.base==='bp_shotgun');
   return [profile.coins,bag.length,target.rank,target.lv,target.who,bag[0].who];
  }),[321,11,2,1,'gear','']);
  await p.tap('#workshop');
  await p.tap('.crew [data-witch=thread]');
  await p.tap('[data-slot=medium]');
  assert.ok(await p.isHidden('.inspection'));
  await p.tap('.bagBar button');
  assert.equal(await p.locator('[data-item]').count(),8);

  const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[1280,900]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const missed=await p.evaluate(()=>{
    const bad=[],bag=profile.campaign.bag;
    const item=bag.find(x=>x.base==='bp_shotgun'),mat=bag.find(x=>x.base==='cotton_coat');
    selectWitch('gear');
    for(const [i,args] of [[],[item,'medium'],[item,'medium',true,mat],[bag.find(x=>x.base==='dawn_wreath'),'head']].entries()){
     workbench(...args);
     const panel=$('officeScroll'),rows=document.querySelector('.gearBag .lootList');
     if(panel.scrollHeight>panel.clientHeight+1||panel.scrollWidth>panel.clientWidth+1||
        rows.clientHeight<44||rows.scrollWidth>rows.clientWidth+1)bad.push(i+' overflow');
     if($('speech').getBoundingClientRect().bottom>$('staff').getBoundingClientRect().bottom)bad.push(i+' speech');
     for(const b of document.querySelectorAll('#desk button:not(.lootRow)')){
      if(!b.getClientRects().length)continue;
      const {x,y,width,height}=b.getBoundingClientRect();
      if(width<43.9||height<43.9||!b.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(i+' '+b.textContent);
     }
    }
    return bad;
   });
   assert.deepEqual(missed,[],width+' x '+height+' '+missed.join(', '));
  }
  assert.deepEqual(errors,[]);
  console.log('Workshop: dialogue, filters, comparison, wear, materials, cancel, level cap, promotion, persistence and 8 sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
