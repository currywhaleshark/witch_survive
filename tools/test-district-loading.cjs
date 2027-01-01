// Run against the multi-file web build. A fresh context and routing disable the HTTP cache.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const errors=[],requests=[];
   const name=url=>new URL(url).pathname.split('/').at(-1);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',req=>requests.push(name(req.url())));
   const count=file=>requests.filter(n=>n===file).length;
   const fetches=names=>requests.filter(n=>names.includes(n)).sort();
   const waitFor=file=>page.waitForResponse(res=>name(res.url())===file&&res.ok());
   const tap=selector=>page.tap(selector);
   await page.addInitScript(()=>{
     localStorage.setItem('nightMarketBattleFX',JSON.stringify({background3D:false}));
     localStorage.setItem('nightMarket.engraving.v1',JSON.stringify({campaign:{clears:[1,1,1,1,1]}}));
   });
   let release;
   const slow=new Promise(resolve=>{release=resolve});
   await page.route('**/audio/clocktower.mp3',async route=>{
     await slow;
     await route.continue().catch(()=>{}); // The prior run may already have been abandoned.
   });
   await page.route('**/winder.webp',route=>route.abort());
   await page.goto(process.argv[2]||'http://127.0.0.1:8000/web/index.html',{timeout:60000});
   await page.waitForSelector('#start:enabled');
   const groups=await page.evaluate(()=>({
     preview:districts.map(d=>d.view),flat:districts.map(d=>d.scenery).filter(Boolean),
     foes:Object.values(localFoes).map(v=>v.sheet),bosses:districtBosses.flat().map(b=>b.sheet),
     variants:variantArt.map(v=>v.sheet),music:districts.map(d=>d.music+'.mp3').concat('boss.mp3')
   }));
   assert.deepEqual(fetches(Object.values(groups).flat()),[]);
   assert.ok(!requests.some(file=>/\.(mp3|wav)$/.test(file)));
   await Promise.all([waitFor('district1.webp'),tap('#start')]);
   await Promise.all([waitFor('district5.webp'),tap('[data-route="4"]')]);
   assert.deepEqual(fetches(groups.preview),['district1.webp','district5.webp']);
   assert.deepEqual(fetches([...groups.foes,...groups.flat,...groups.bosses,...groups.music]),[]);
   fs.mkdirSync('check',{recursive:true});
   await page.screenshot({path:'check/district-selection.png'});
   const aborted=page.waitForEvent('requestfailed',r=>name(r.url())==='clocktower.mp3');
   await Promise.all([waitFor('scenery5.webp'),tap('#dispatch')]);
   await page.waitForFunction(()=>game.t>.2&&game.foeImages['winder.webp'].complete);
   assert.equal(await page.evaluate(()=>game.foeImages['winder.webp'].naturalWidth),0);
   assert.deepEqual(fetches(groups.foes),['winder.webp']);
   assert.deepEqual(fetches(groups.music),['clocktower.mp3']);
   assert.deepEqual(fetches([...groups.bosses,...groups.variants]),[]);
   await page.evaluate(()=>{home();briefing(1)});
   await Promise.all([waitFor('underpass.mp3'),tap('#dispatch')]);
   release();await aborted;
   await page.waitForFunction(()=>game.foeImages['cart.webp'].naturalWidth>0);
   assert.deepEqual(await page.evaluate(()=>Object.keys(game.foeImages)),['cart.webp']);
   await page.evaluate(()=>{
     const g=game;g.immune=g.need=1e6;g.team=[{id:'thread',lv:1,cool:2},{id:'glass',lv:1,cool:2}];
     g.t=15;
   });
   await page.waitForFunction(()=>game.foeImages['caller.webp']?.naturalWidth>0);
   assert.deepEqual(fetches(groups.foes),['caller.webp','cart.webp','winder.webp']);
   assert.deepEqual(fetches(groups.bosses),[]);
   assert.equal(count('boss.mp3'),0);
   await Promise.all([waitFor('boss.mp3'),page.evaluate(()=>{game.t=221})]);
   await page.waitForFunction(()=>game.bossArt?.image.naturalWidth>0);
   assert.deepEqual(fetches(groups.bosses),['crossing.webp']);
   await page.evaluate(()=>{game.t=240});
   await page.waitForFunction(()=>game.boss&&game.bossArt.portrait);
   assert.equal(count('boss.mp3'),1);
   assert.equal(count('underpass.mp3'),1);
   assert.ok(await page.locator('#audioNotice').isHidden());
   await page.evaluate(()=>{home();sound=false;profile.campaign.route=2;start();game.t=222;waves(1/60)});
   await page.waitForFunction(()=>game.bossArt?.image.naturalWidth>0);
   assert.deepEqual(fetches(groups.music),['boss.mp3','clocktower.mp3','underpass.mp3']);
   assert.deepEqual(fetches(groups.bosses),['angler.webp','crossing.webp']);
   assert.deepEqual(errors,[]);
   console.log('District-only images, combat timing, boss prefetch, mute, failed sprites and cancelled music OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
