// Run with the offline build or a deployed URL. Only the test tab loses WebGL.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=process.argv[2]||pathToFileURL('night-shift.html').href;

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  for(const mode of ['3d','flat','compat']){
   const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.25});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(mode=>{
    window.bitmaps=new Set();
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,options){
     if(type==='webgl2'&&(window.block3D||mode==='flat'||mode==='compat'&&options?.antialias))return null;
     if(type==='2d')bitmaps.add(this);
     return getContext.call(this,type,options);
    };
   },mode);
   await page.goto(url,{timeout:60000});
   await page.waitForSelector('#start:enabled');
   await page.evaluate(()=>{
    sound=false;profile.dispatched=true;selectWitch('thread');start();
    upgradeSkill('flask');upgradeSkill('haste');
    game.team=['gear','glass'].map(id=>({id,lv:4,link:true,cool:0,volleys:0}));
    showTeam();game.t=777;refresh();draw();state='capture';
    window.savedRun=game;
    window.gl=$('market').getContext('webgl2');
    window.lose=gl?.getExtension('WEBGL_lose_context');
    window.originalWidth=$('market').width;
   });
   assert.equal(await page.evaluate(()=>market.active),mode!=='flat',mode+' startup');
   if(mode==='3d'){
    assert.deepEqual(await page.evaluate(()=>{
     // Count simulated display refreshes without changing the active run.
     const saved=[requestAnimationFrame,draw,tick,last,bank,state];
     let ticks=0,renders=0;
     try{
      requestAnimationFrame=()=>{};
      tick=()=>ticks++;draw=()=>renders++;last=bank=0;state='play';
      for(let i=1;i<=144;i++)loop(1000*i/144);
     }finally{[requestAnimationFrame,draw,tick,last,bank,state]=saved}
     return [ticks,renders];
    }),[60,60]);
    await page.evaluate(()=>lose.loseContext());
    await page.waitForFunction(()=>!market.active&&$('market').hidden);
   }
   if(mode!=='compat'){
    // A GPU reset can also erase the bitmaps of cached 2D canvases.
    const result=await page.evaluate(()=>{
     const notice=$('graphicsNotice');
     if(notice.hidden||!notice.textContent.includes(lose?'연결':'WebGL 2'))throw Error('Missing 2D reason');
     const icons=[...document.querySelectorAll('#hud canvas'),img.coinDrop,market.chestArt('royal')];
     const sheet=img[game.kit.sheet];
     const atlas=()=>[...bitmaps].filter(c=>c.width===sheet.naturalWidth&&c.height===sheet.naturalHeight);
     const before=atlas();
     if(!before.length)throw Error('Player sheet not cached');
     const cached=[street,...icons];
     for(const canvas of [...cached,...before]){
      canvas.dispatchEvent(new Event('contextlost'));
      canvas.width=canvas.width;
     }
     ctx.resetTransform();ctx.fillStyle='#ff00ff';ctx.fillRect(5,5,24,24);
     draw();
     const oldPixel=[...ctx.getImageData(10,10,1,1).data];
     for(const canvas of cached)canvas.dispatchEvent(new Event('contextrestored'));
     field.width=field.width;field.dispatchEvent(new Event('contextrestored'));
     const painted=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>0);
     return {oldPixel,street:painted(street),icons:icons.length>=7&&icons.every(painted),field:painted(field),
      player:atlas().some(c=>!before.includes(c)&&painted(c))};
    });
    console.log(mode,result);
    assert.ok(result.oldPixel[0]<120&&result.oldPixel[3]===255,'erase old projectile with opaque ground');
    assert.ok(result.street&&result.icons&&result.field&&result.player,'restore the road, HUD, player and paused frame');
    await page.locator('#frame').screenshot({path:'check/recovery-'+mode+'-flat.png'});
   }
   if(mode==='3d'){
    await page.evaluate(()=>lose.restoreContext());
    await page.waitForFunction(()=>!gl.isContextLost()&&market.active&&!$('market').hidden,null,{timeout:8000});
    assert.ok(await page.evaluate(()=>$('market').width<originalWidth&&$('market').width===W));
    // Lose the same street again, this time with no browser restore event.
    await page.evaluate(()=>{window.oldSurface=$('market');gl.getExtension('WEBGL_lose_context').loseContext()});
    await page.waitForFunction(()=>!market.active);
    await page.waitForFunction(()=>market.active&&$('market')!==oldSurface,null,{timeout:12000});
   }
   if(mode==='compat'){
    // A blocked manual attempt must leave a working 2D game and allow retry.
    await page.evaluate(()=>{state='play';pause();window.oldSurface=$('market');window.block3D=true;lose.loseContext()});
    await page.waitForFunction(()=>!market.active);
    await page.click('#settings');
    await page.click('#retry3D');
    assert.ok(await page.evaluate(()=>!market.active&&$('market')===oldSurface&&state==='pause'));
    await page.evaluate(()=>window.block3D=false);
    await page.click('#retry3D');
    assert.ok(await page.evaluate(()=>market.active&&$('market')!==oldSurface&&state==='pause'&&$('settingsPanel').open));
    await page.click('#settingsPanel .primary');
    await page.evaluate(()=>{resume();state='capture'});
   }
   if(mode!=='flat'){
    assert.ok(await page.evaluate(()=>{
     oldSurface.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
     oldSurface.dispatchEvent(new Event('webglcontextrestored'));
     window.gl=$('market').getContext('webgl2');
     return market.active&&!$('market').hidden&&document.querySelectorAll('#market').length===1&&
       $('market').width===W&&!gl.getContextAttributes().antialias;
    }),'one lightweight 3D street, unaffected by late events');
    assert.ok(await page.evaluate(()=>$('graphicsNotice').hidden),'no fallback notice in 3D');
    assert.ok(await page.evaluate(()=>{
     draw();
     const rgba=new Uint8Array(32*32*4);
     gl.readPixels(10,10,32,32,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
     return rgba.some((n,i)=>i%4!==3&&n>18)&&gl.getError()===gl.NO_ERROR;
    }),'3D street drawn after recovery');
    await page.locator('#frame').screenshot({path:'check/recovery-'+mode+'.png'});
   }else{
    await page.evaluate(()=>$('settingsPanel').showModal());
    await page.locator('#settingsPanel').screenshot({path:'check/recovery-notice.png'});
    await page.evaluate(()=>$('settingsPanel').close());
   }
   assert.ok(await page.evaluate(()=>game===savedRun&&game.t===777&&state==='capture'&&game.team.length===2));
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('144 Hz, native restore, auto/manual reconnect, late events, lightweight 3D, 2D recovery and unsupported WebGL OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
