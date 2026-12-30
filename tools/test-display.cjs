// Run against the offline build or a deployed URL. Use an isolated browser profile.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(()=>{
   window.allocations=0;
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(type==='webgl2')allocations++;
    return original.call(this,type,...args);
   };
   let seed=43;
   Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  });
  const tap=id=>p.locator(id).tap();
  const shot=name=>p.locator('#frame').screenshot({path:'check/display-'+name+'.png',animations:'disabled'});
  const slider=p.locator('#allyTransparency');
  const ready=async()=>{
   await p.waitForSelector('#start:enabled',{timeout:30000});
   await p.evaluate(()=>{sound=false;profile.dispatched=true;return document.fonts.ready});
  };
  await p.goto(process.argv[2]||pathToFileURL('night-shift.html').href,{timeout:60000});
  await ready();
  await p.evaluate(()=>localStorage.setItem('nightMarketBattleFX',JSON.stringify({healing:false,shake:false})));
  await p.reload();await ready();
  assert.ok(await p.evaluate(()=>market.active&&!battleFX.healing&&!battleFX.shake&&battleFX.damage&&battleFX.background3D));
  await tap('#settings');
  assert.equal(await slider.inputValue(),'0');
  await tap('#background3D');await tap('#damageNumbers');
  await slider.press('End');
  assert.equal(await p.textContent('#transparencyValue'),'100%');
  assert.ok(await p.evaluate(()=>!market.active&&$('market').hidden&&$('graphicsNotice').hidden&&!$('retry3D')));
  await p.reload();await ready();
  assert.ok(await p.evaluate(()=>!allocations&&!market.active&&!battleFX.damage&&battleFX.transparency===100));
  await p.evaluate(()=>{
   selectWitch('glass');start();
   const g=game;
   g.t=98;g.level=17;g.kills=624;g.coins=37;g.xp=4;g.need=10;
   Object.assign(g.upgrade,{lens:5,storm:4});g.weapons.push('lens','storm');
   g.stormRadius=80;g.beamLength=225;g.sweep=-.45;
   g.fields=[{type:'spore',x:-72,y:57,r:79,life:2}];
   g.breach={x:60,y:78,life:.53};
   hit(g.mobs[0],1);
   if(!g.damageBySkill.size||g.damageNumbers?.length)throw Error('damage display affected statistics');
   drawSlots($('slots'));refresh();draw();state='capture';
   window.run=g;window.shopLayout=JSON.stringify(g.shops);
  });
  await shot('hidden');
  assert.equal(await p.evaluate(()=>allocations),0);
  await p.evaluate(()=>{state='play';pause()});await tap('#settings');
  await tap('#damageNumbers');
  await slider.press('Home');
  assert.equal(await p.textContent('#transparencyValue'),'0%');
  await tap('#settingsPanel .primary');
  await p.evaluate(()=>{
   hit(game.mobs[1],1);
   if(!game.damageNumbers?.length)throw Error('missing numbers');
   resume();state='capture';draw();
  });
  await shot('full');
  await p.evaluate(()=>{state='play';pause()});await tap('#settings');
  await tap('#damageNumbers');
  assert.equal(await p.evaluate(()=>game.damageNumbers.length),0);
  await slider.evaluate(el=>{el.value='65';el.dispatchEvent(new Event('input',{bubbles:true}))});
  await shot('settings');
  await tap('#settingsPanel .primary');
  await p.evaluate(()=>{resume();state='capture';draw()});
  await shot('faded');
  // The foreground, ground and incoming enemy warnings are separate layers.
  const levels=await p.evaluate(()=>{
   const out={};
   for(const key of ['magic','projectiles','drawThreats','threatFloor','playerSeal','spellFloor']){
    const fn=market[key];
    market[key]=function(c,...args){out[key]=c.globalAlpha;return fn(c,...args)};
   }
   draw();return [out,battleFX.transparency,market.nearThreat(game)];
  });
  assert.deepEqual(levels.slice(1),[65,true]);
  const a=levels[0];
  assert.ok(Math.abs(a.magic-.54*.35)<.001&&Math.abs(a.projectiles-.72*.35)<.001&&Math.abs(a.spellFloor-a.magic)<.001);
  assert.equal(a.drawThreats,1);assert.equal(a.threatFloor,1);assert.equal(a.playerSeal,1);
  await p.evaluate(()=>{state='play';pause()});await tap('#settings');
  await tap('#background3D');
  assert.ok(await p.evaluate(()=>market.active&&game===run&&state==='pause'&&game.t===98&&JSON.stringify(game.shops)===shopLayout));
  await p.evaluate(()=>{
   window.oldSurface=$('market');
   oldSurface.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
  });
  await p.waitForSelector('#retry3D');
  await tap('#background3D');
  await p.evaluate(()=>oldSurface.dispatchEvent(new Event('webglcontextrestored')));
  await p.waitForTimeout(4300);
  assert.ok(await p.evaluate(()=>!market.active&&$('market').hidden&&$('graphicsNotice').hidden&&!$('retry3D')&&game===run));
  await tap('#background3D');await tap('#settingsPanel .primary');
  assert.ok(await p.evaluate(()=>market.active&&$('market')!==oldSurface&&state==='pause'&&game.t===98));
  await tap('#closePause');
  assert.ok(await p.evaluate(()=>state==='play'&&game===run&&battleFX.transparency===65));
  assert.deepEqual(errors,[]);
  console.log('2D-only startup, live switching, cancelled recovery, damage statistics, independent enemy warnings and saved opacity OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
