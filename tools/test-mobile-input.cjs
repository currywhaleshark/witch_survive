// The overlay can appear between touchstart on the field and touchend over a card.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url().slice(0,120)));
  p.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url().slice(0,120))});
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,160))});
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{id:1,x,y}]});
  const center=async selector=>{
    const r=await p.locator(selector).boundingBox();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await p.waitForSelector('#start:enabled');
  await p.evaluate(()=>{sound=false;return document.fonts.ready});
  await p.tap('#start');await p.tap('#dispatch');
  await p.evaluate(()=>{
    game.immune=100;game.need=9999;
    window.overlayClicks=0;
    $('overlay').addEventListener('click',()=>overlayClicks++,true);
  });
  const level=()=>p.evaluate(()=>{game.xp=game.need;game.nextLevel=0;tick(1/60)});
  await touch('touchStart',135,453);await touch('touchMove',195,453);
  await p.waitForFunction(()=>stick?.dx>0&&game.x>0);
  await level();
  await touch('touchEnd');
  assert.deepEqual(await p.evaluate(()=>[state,game.team.length,stick,overlayClicks]),['level',0,null,0]);
  await p.tap('[data-partner=thread]');
  assert.deepEqual(await p.evaluate(()=>[state,game.team[0].id]),['play','thread']);

  // Small drags still move the player, but fall below the browser's tap threshold.
  await p.evaluate(()=>{game.need=9999;window.overlayClicks=0});
  await touch('touchStart',190,453);await touch('touchMove',195,453);
  await level();
  assert.ok(await p.evaluate(()=>!!document.elementFromPoint(195,453).closest('[data-skill]')));
  await touch('touchEnd');
  assert.deepEqual(await p.evaluate(()=>[state,overlayClicks]),['level',0]);
  const card='#options .card:nth-child(2)';
  await p.locator(card).evaluate(b=>b.dispatchEvent(new PointerEvent('click',{bubbles:true,pointerType:'touch',detail:0})));
  assert.equal(await p.evaluate(()=>state),'level','a touch click is not a keyboard shortcut');
  await touch('touchStart',...await center(card));await touch('touchCancel');
  assert.equal(await p.evaluate(()=>state),'level');
  const id=await p.locator(card).getAttribute('data-skill');
  const rank=()=>p.evaluate(id=>id.startsWith('ally-')?game.team[0].lv:game.upgrade[id],id);
  const before=await rank();
  await p.tap(card);
  assert.equal(await p.evaluate(()=>state),'play');
  assert.equal(await rank(),before+1);

  // Action buttons use native clicks. A field release must not open the guide either.
  const show=()=>p.evaluate(()=>showOffers(['gear','haste','area']));
  await show();
  const guide='#actions button:nth-child(2)',[x,y]=await center(guide);
  await p.evaluate(()=>{game.need=9999;resume()});
  await touch('touchStart',x,y);await show();await touch('touchEnd');
  assert.equal(await p.evaluate(()=>$('guide').open),false);
  await p.tap(guide);await p.waitForSelector('#guide[open]');
  await p.tap('#closeGuide');

  await touch('touchStart',...await center('#heading'));
  await p.waitForTimeout(750);
  await p.screenshot({path:'check/mobile-input-hold.png'});
  await touch('touchEnd');
  assert.ok(await p.evaluate(()=>{
    const heading=$('heading'),icon=document.querySelector('#options canvas');
    const blocked=(el,type)=>!el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
    return !getSelection().toString()&&getComputedStyle(heading).userSelect==='none'
      &&blocked(heading,'selectstart')&&blocked(heading,'contextmenu')&&blocked(icon,'dragstart');
  }),'hold, text selection, callout and icon drag');
  await p.keyboard.press('2');
  assert.equal(await p.evaluate(()=>state),'play');
  await p.tap('#pause');assert.equal(await p.evaluate(()=>state),'pause');
  assert.deepEqual(errors,[]);
  console.log('Field release, fresh taps, cancellation, guide, long press and keyboard OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
