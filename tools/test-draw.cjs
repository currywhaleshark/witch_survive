// Use an isolated browser profile against the standalone build or a supplied URL.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{sound=false;await document.fonts.ready});
  await p.tap('#drawShop');
  assert.equal(await p.locator('[data-roll]:disabled').count(),2);
  assert.match(await p.textContent('.drawNotice'),/60개 부족/);
  await p.tap('[data-kind=piece]');
  assert.match(await p.textContent('.drawNotice'),/40개 부족/);
  assert.ok(await p.isHidden('#desk .crew'));
  assert.match(await p.textContent('#speech'),/엘라/);
  await p.evaluate(()=>{profile.coins=600;saveProfile();drawDesk()});
  for(const id of ['gear','glass','thread','spore']){
   await p.tap('#desk .crew [data-witch='+id+']');
   assert.equal(await p.getAttribute('.crew [aria-pressed=true]','data-witch'),id);
   assert.ok(await p.evaluate(()=>$('speech').textContent.includes(friends[selected].name+' 아가씨')));
   assert.equal(await p.locator('.drawStage .lootIcon').count(),3);
  }
  const total=()=>p.evaluate(()=>[profile.coins,profile.campaign.bag.length,
   Object.values(profile.campaign.stock).reduce((n,x)=>n+x,0)]);
  const tray=()=>p.locator('.drawStage .lootRow').allTextContents();
  const latest={};
  assert.deepEqual(await total(),[600,0,0]);
  for(const gear of [true,false]){
   if(!gear){
    await p.tap('#counters [data-staff=porta]');
    await p.focus('[data-kind=piece]');await p.keyboard.press('Enter');
    assert.ok(await p.isVisible('[data-kind=piece]:focus'));
   }
   assert.deepEqual(await p.locator('.drawActions .money').allTextContents(),gear?['60','300']:['40','200']);
   for(const n of [1,5]){
    await p.tap('[data-roll="'+n+'"]');
    const count=n===1?1:6;
    const balance=gear?600-60*count:240-40*count;
    assert.equal(await p.textContent('#balance'),String(balance));
    assert.deepEqual(await total(),[balance,gear?count:6,gear?0:count]);
    assert.equal(await p.locator('.drawStage button').count(),n);
    assert.deepEqual(await p.locator('.odds b').allTextContents(),gear?['60%','28%','10%','2%']:['65%','27%','8%']);
    latest[gear?'gear':'piece']=await tray();
    await p.tap(gear?'[data-kind=piece]':'[data-kind=gear]');
    if(!gear)assert.deepEqual(await tray(),latest.gear);
    await p.tap(gear?'[data-kind=gear]':'[data-kind=piece]');
    assert.deepEqual(await tray(),latest[gear?'gear':'piece']);
    assert.deepEqual(await total(),[balance,gear?count:6,gear?0:count]);
   }
   const first=p.locator('.drawStage button').first();
   const item=await first.locator('b').textContent();
   await first.tap();
   if(gear){
    assert.equal(await p.textContent('#office[data-staff=kalla] .inspection .lootInfo b'),item);
    assert.ok(await p.isEnabled('#wear'));
   }else{
    assert.equal(await p.inputValue('#office[data-staff=ella] #pieceSkill'),'spore');
    assert.ok((await p.locator('[data-crystal] .lootInfo b').first().textContent()).startsWith(item+' ×'));
   }
  }
  await p.reload();await p.waitForSelector('#start:enabled');
  assert.deepEqual(await total(),[0,6,6]);
  await p.tap('#drawShop');
  assert.ok(await p.isVisible('[data-kind=piece][aria-pressed=true]'));
  assert.deepEqual(await tray(),latest.piece);
  await p.tap('[data-kind=gear]');
  await p.tap('#desk .crew [data-witch=glass]');
  assert.deepEqual(await tray(),latest.gear);
  await p.tap('#leaveOffice');await p.tap('#drawShop');
  assert.deepEqual(await tray(),latest.gear);
  assert.deepEqual(await total(),[0,6,6]);
  // Every syllable needs its own nonempty tile, including the final atlas row.
  assert.equal(await p.evaluate(()=>{
   const ids=Object.keys(namePieces);
   for(const id of ids)profile.campaign.stock[id]=1;
   resonance();
   const icons=new Set();
   for(const id of ids){
    const icon=document.querySelector('[data-crystal="'+id+'"] canvas');
    if(!Number.isInteger(namePieces[id].tile)||!icon)continue;
    const pixels=icon.getContext('2d').getImageData(0,0,icon.width,icon.height).data;
    if(pixels.some((v,i)=>i%4===3&&v>0))icons.add(icon.toDataURL());
   }
   return icons.size;
  }),15);
  const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[1280,900]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const missed=await p.evaluate(()=>{
    const bad=[],rect=k=>document.querySelector(k).getBoundingClientRect();
    const gear=Object.keys(equipBases).filter(k=>equipBases[k].owner==='spore')
     .sort((a,b)=>equipBases[b].name.length-equipBases[a].name.length).slice(0,5)
     .map((base,i)=>({base,rank:i===3?3:1,lv:1}));
    for(const kind of ['gear','piece'])for(const n of [0,1,5]){
     const key=kind+n,items=kind==='gear'?gear:['ro','te','in','pi','ro'];
     drawDesk(kind,items.slice(0,n));
     const tray=document.querySelector('.drawStage');
     if(n===5){
      const rank=kind==='gear'?'고유':'청염';
      if(!($('speech').textContent.includes(rank)&&tray.querySelector('em').textContent===rank))bad.push(key+' rank');
     }
     for(const box of [$('officeScroll'),tray,...tray.querySelectorAll('button')]){
      if(box.scrollHeight>box.clientHeight+1||box.scrollWidth>box.clientWidth+1)bad.push(key+' overflow');
     }
     if(rect('#speech').bottom>rect('#staff').bottom||rect('#staffName').top<rect('#staff').top||
        rect('.drawNotice').bottom>rect('#counters').top+1)bad.push(key+' bounds');
     for(const b of document.querySelectorAll('#desk button')){
      if(!b.getClientRects().length)continue;
      const {x,y,width,height}=b.getBoundingClientRect();
      if(width<43.9||height<43.9||!b.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(key+' '+b.textContent);
     }
    }
    return bad;
   });
   assert.deepEqual(missed,[],width+' x '+height+' '+missed.join(', '));
  }
  // Five identical items: consuming the first must not retarget its link to
  // the second, even after the save loader renumbers the remaining bag.
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{
   home();selectWitch('gear');readCampaign();profile.coins=340;
   const c=profile.campaign;
   const gear=recruit('gear',5);
   const [piece]=recruit('piece',1);
   if(!slotPiece('gear',piece))throw Error('socket last draw');
   const base=gear[0].base;
   for(const item of [...gear,...c.draws.gear])Object.assign(item,{base,rank:0});
   if(!improve(gear[1],gear[0]))throw Error('material');
   if(recruit('gear',1).length)throw Error('overdraft');
  });
  await p.reload();await p.waitForSelector('#start:enabled');
  await p.tap('#drawShop');
  assert.equal(await p.locator('.drawStage button').count(),1);
  await p.tap('.drawStage button');assert.ok(await p.isVisible('#unsocket'));
  await p.tap('#counters [data-staff=porta]');await p.tap('[data-kind=gear]');
  await p.reload();await p.waitForSelector('#start:enabled');await p.tap('#drawShop');
  assert.equal(await p.locator('.drawStage .lootRow').count(),5);
  assert.equal(await p.locator('.drawStage button').count(),4);
  assert.match(await p.textContent('.drawStage .lootRow:first-child'),/강화 재료로 사용/);
  assert.match(await p.locator('.drawStage button').first().textContent(),/Lv\.1/);
  fs.mkdirSync('check',{recursive:true});
  await p.locator('#frame').screenshot({path:'check/draw-retained.png'});
  await p.locator('.drawStage button').first().tap();
  assert.match(await p.textContent('.inspection .forgeMeta'),/Lv\.2/);
  await p.tap('#counters [data-staff=porta]');
  assert.deepEqual(await total(),[0,4,0]);
  await p.tap('#leaveOffice');await p.tap('#settings');await p.tap('#resetSave');await p.tap('#confirmReset');
  await p.tap('#drawShop');
  assert.equal(await p.locator('.drawPage[data-view=preview]').count(),1);
  await p.tap('[data-kind=piece]');
  assert.equal(await p.locator('.drawPage[data-view=preview]').count(),1);
  assert.deepEqual(errors,[]);
  console.log('Draw: both pools, 1/5 rolls, navigation, reload, duplicates, material, socket, reset, odds, costs and 8 sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
