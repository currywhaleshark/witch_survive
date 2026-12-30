// Run after tools/share.py, or pass the deployed URL. Each device has an isolated save.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  for(const touch of [true,false]){
   const viewport=touch?{width:390,height:844}:{width:1280,height:900};
   const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(10000);
   const open=async()=>{
    await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
    await p.waitForSelector('#start:enabled',{timeout:30000});
    await p.evaluate(()=>{sound=false;return document.fonts.ready});
   };
   const press=id=>touch?p.tap(id):p.click(id);
   const dispatch=async()=>{await press('#start');await press('#dispatch')};
   const hint=p.locator('#moveHint');
   const check=async visible=>assert.equal(await hint.isVisible(),visible);
   await open();
   await press('#start');await check(false);
   await p.keyboard.press('Escape');
   await dispatch();
   await hint.waitFor();
   assert.equal((await hint.innerText()).replace(/\s+/g,' '),touch?'드래그로 이동 공격은 자동':'방향키 또는 WASD로 이동 공격은 자동');
   await p.locator('#frame').screenshot({path:'check/first-'+(touch?'touch':'keyboard')+'.png'});
   for(const size of [{width:320,height:568},{width:568,height:320},viewport]){
    await p.setViewportSize(size);
    assert.ok(await hint.evaluate(el=>{
     const box=el.getBoundingClientRect(),frame=$('frame').getBoundingClientRect();
     return el.scrollWidth<=el.clientWidth&&box.left>=frame.left&&box.right<=frame.right&&
       box.top>$('playerHealth').getBoundingClientRect().bottom&&box.bottom<frame.bottom&&
       document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===field;
    }),JSON.stringify(size));
   }
   await press('#pause');await check(false);
   await press('#options .primary');await hint.waitFor();
   if(touch){
    const box=await hint.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await p.touchscreen.tap(x,y);await check(true);
    const cdp=await p.context().newCDPSession(p);
    const drag=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dx==null?[]:[{x:x+dx,y,id:1}]});
    await drag('touchStart',0);await drag('touchMove',48);
    await p.waitForFunction(()=>game.x>0);
    await drag('touchEnd');
   }else{
    await p.keyboard.press('Shift');await check(true);
    await p.keyboard.down('ArrowUp');
    await p.waitForFunction(()=>game.y<0);
    await p.keyboard.up('ArrowUp');
   }
   await check(false);
   // Chrome can skip the click for a tap immediately after dragging.
   if(touch)await press('#pause');
   else await p.locator('#pause').press('Enter');
   assert.deepEqual(await p.evaluate(()=>[state,$('settingsPanel').open]),['pause',false]);
   await press('#options .primary');await check(false);
   await press('#pause');await press('.pauseLinks .secondary');await press('#confirmLeave');
   await dispatch();await check(false);
   await open();await dispatch();await check(false);
   await press('#pause');await press('#settings');await press('#resetSave');await press('#confirmReset');
   await dispatch();await hint.waitFor();
   if(!touch){
    await p.keyboard.down('d');await p.waitForFunction(()=>game.x>0);await p.keyboard.up('d');
    await check(false);
   }
   // A dispatch from before this feature has no flag, even with zero kills and coins.
   await p.evaluate(()=>localStorage.setItem(SAVE_KEY,JSON.stringify({coins:0,campaign:{clears:[0]}})));
   await open();await dispatch();await check(false);
   assert.deepEqual(errors,[]);
   await p.close();
  }
  console.log('First sortie: touch, keyboard, layout, pause/resume, repeat, reload, reset and legacy saves OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
