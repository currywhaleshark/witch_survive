// An isolated browser profile keeps test purchases out of the player's save.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(async()=>{sound=false;await document.fonts.ready});
  await p.tap('#forge');
  assert.match(await p.textContent('#speech'),/율무차/);
  assert.equal(await p.locator('.engraving:disabled').count(),7);
  const icons=await p.evaluate(()=>{
   const sheet=img.engravings,size=sheet.naturalHeight,ref=document.createElement('canvas');
   ref.width=ref.height=size;
   const ctx=ref.getContext('2d'),seen=new Set([ref.toDataURL()]);
   return ['power','life','guard','speed','pull','reroll','banish'].filter((key,i)=>{
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(sheet,-i*size,0);
    const expected=ref.toDataURL(),actual=document.querySelector('[data-key='+key+'] canvas').toDataURL();
    if(seen.has(actual)||actual!==expected)return true;
    seen.add(actual);
    return false;
   });
  });
  assert.deepEqual(icons,[],'Missing, repeated or mismatched engraving icons: '+icons);
  assert.equal(await p.getAttribute('#staff img','alt'),'커피를 든 마레');
  assert.equal(await p.textContent('[data-key=reroll] .engravingInfo small'),'한 판에 2회 → 3회');
  await p.evaluate(()=>{profile.coins=60;shop()});
  await p.tap('[data-key=power]');
  assert.equal(await p.textContent('#balance'),'42');
  assert.equal(await p.textContent('[data-key=power] .engravingInfo small'),'공격 피해 +10% → +20%');
  assert.equal(await p.getAttribute('#staff img','alt'),'도장을 찍는 마레');
  await p.tap('[data-key=guard]');
  assert.equal(await p.textContent('[data-key=power] .price small'),'18 부족');
  assert.ok(await p.isDisabled('[data-key=power]'));
  await p.evaluate(()=>{for(const [k] of engravings)profile[k]=0;profile.coins=3605;shop()});
  await p.focus('[data-key=life]');
  await p.keyboard.down('Enter');await p.keyboard.down('Enter');await p.keyboard.up('Enter');
  assert.equal(await p.evaluate(()=>profile.life),1);
  const checks=await p.evaluate(()=>{
   const costs=[18,42,85,145,225],bad=[];
   for(const b of document.querySelectorAll('.engraving')){
    const key=b.dataset.key;
    for(let n=profile[key];n<5;n++){
     const coins=profile.coins;
     if(b.disabled||Number(b.querySelector('.money').textContent)!==costs[n])bad.push(key+' price');
     b.click();
     if(profile[key]!==n+1||profile.coins!==coins-costs[n]||b.querySelectorAll('.lit').length!==n+1||
        !$('speech').textContent.includes(n===4&&key==='banish'?'마지막':b.querySelector('b').textContent))bad.push(key+' '+n);
    }
    const coins=profile.coins;
    b.click();
    if(!b.disabled||!b.querySelector('.seal')||profile[key]!==5||profile.coins!==coins)bad.push(key+' maximum');
   }
   return bad;
  });
  assert.deepEqual(checks,[]);
  assert.equal(await p.textContent('#balance'),'0');
  await p.reload();await p.waitForSelector('#start:enabled');
  await p.tap('#start');await p.tap('#dispatch');
  assert.deepEqual(await p.evaluate(()=>[game.maxHP,game.power,game.guard,game.cooldown,game.pull,game.rerolls,game.banishes]),
   [160,1.5,.25,.8,60,7,5]);
  await p.evaluate(()=>finish(false));
  await p.tap('#options .forgeLink');
  assert.equal(await p.locator('.engraving .seal').count(),7);

  const sizes=[[320,568],[360,640],[390,844],[430,932],[568,320],[667,375],[844,390],[1280,900]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const missed=await p.evaluate(()=>{
    const bad=[],rect=k=>document.querySelector(k).getBoundingClientRect();
    for(const coins of [0,123456]){
     profile.coins=coins;
     for(const [k] of engravings)profile[k]=4;
     shop();
     const panel=$('officeScroll');
     if(panel.scrollHeight>panel.clientHeight+1||panel.scrollWidth>panel.clientWidth+1||
        rect('#officeTitle').right>rect('#balance').left||rect('#staffName').top<rect('#staff').top-.5||
        rect('#speech').bottom>rect('#staff').bottom+.5)bad.push('bounds '+coins);
     for(const b of document.querySelectorAll('.engraving')){
      const {x,y,width,height}=b.getBoundingClientRect(),text=b.querySelector('.engravingInfo');
      if(text.scrollWidth>text.clientWidth+1||height<43.9||!b.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(b.dataset.key);
     }
    }
    return bad;
   });
   assert.deepEqual(missed,[],width+' x '+height+' '+missed.join(', '));
  }
  assert.deepEqual(errors,[]);
  console.log('Engravings: 7 icons, 35 upgrades, costs, shortages, keyboard, seals, dialogue, save, combat bonuses, results entry and 8 sizes OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
