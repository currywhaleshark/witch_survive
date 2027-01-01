// Run with the same Playwright + Chrome setup as test.cjs after tools/share.py.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 fs.mkdirSync('check',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   const url=process.argv[2]||pathToFileURL('night-shift.html').href;
   page.on('request',req=>{if(req.url()!==url&&/^https?:/.test(req.url()))errors.push('online dependency')});
   await page.addInitScript(()=>{
     window.audit={files:[],starts:[],active:new Set(),loops:[]};
     window.matchesCue=(event,key)=>soundCuts[key][2].some(([start])=>start===event.offset);
     window.matchesLine=(event,key)=>originalLines[key].some(([start])=>start===event.offset)&&event.pitch===1;
     const base=AudioContext.prototype;
     const decode=base.decodeAudioData,compressor=base.createDynamicsCompressor;
     base.decodeAudioData=async function(...args){
       const buffer=await decode.apply(this,args);
       audit.files.push(buffer.duration);
       return buffer;
     };
     base.createDynamicsCompressor=function(){
       const comp=compressor.call(this),meter=this.createAnalyser();
       comp.connect(meter);audit.meter=meter;audit.ctx=this;
       // Capture just the game bus before Chrome's device gain for local review.
       const tap=this.createScriptProcessor(2048,1,1);
       audit.pcm=[];
       tap.onaudioprocess=e=>{
         if(audit.pcm.length<220)audit.pcm.push(e.inputBuffer.getChannelData(0).slice());
       };
       comp.connect(tap);tap.connect(this.destination);
       return comp;
     };
     const start=AudioBufferSourceNode.prototype.start;
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.loop){
         // Three tracks have the same length. Compare decoded samples without retaining the buffers.
         const pcm=this.buffer.getChannelData(0);
         const signature=Array.from({length:32},(_,i)=>Math.round(pcm[1234+i*4013]*1e5)).join(',');
         audit.loops.push({signature,offset:args[1],duration:this.buffer.duration});
       }else{
         audit.active.add(this);
         this.addEventListener('ended',()=>audit.active.delete(this));
       }
       audit.starts.push({length:this.buffer.duration,loop:this.loop,when:args[0],offset:args[1],pitch:this.playbackRate.value});
       return start.apply(this,args);
     };
     window.peak=()=>{
       const a=new Float32Array(audit.meter.fftSize);
       audit.meter.getFloatTimeDomainData(a);
       return Math.max(...a.map(Math.abs));
     };
   });
   await page.goto(url);
   await page.waitForSelector('#start:enabled');
   assert.ok(await page.evaluate(()=>!audit.ctx));
   assert.deepEqual(await page.evaluate(()=>[$('musicVolume').value,$('fxVolume').value]),['46','74']);
   await page.tap('#start');
   await page.waitForFunction(()=>audit.starts.some(e=>matchesLine(e,'kang')));
   await page.waitForFunction(()=>audit.files.length===2&&peak()>.001);
   await page.tap('#dispatch');
   await page.evaluate(()=>{game.need=1e6;game.immune=1e6});
   await page.waitForFunction(()=>audit.files.length===7&&audit.ctx.state==='running'&&peak()>.001,null,{timeout:15000});
   await page.evaluate(()=>{game.t=221;game.team=[{id:'thread',lv:1,cool:2,volleys:0},{id:'glass',lv:1,cool:1,volleys:0}]});
   await page.waitForFunction(()=>audit.files.length===8);
   assert.ok(await page.evaluate(()=>audit.loops.length===1&&!game.boss));
   const sizes=await page.evaluate(()=>audit.files.sort((a,b)=>a-b));
   assert.ok(sizes.every((s,i)=>Math.abs(s-[.42,.43,.6065,19.321,44,110.75,148.01,148.254][i])<.08));
   await page.waitForFunction(()=>audit.starts.some(x=>!x.loop));
   await page.waitForTimeout(2600);
   await page.evaluate(()=>{game.t=240;game.team=[{id:'thread',lv:1,cool:2,volleys:0},{id:'glass',lv:1,cool:1}];startBoss(bosses[0])});
   await page.waitForFunction(()=>audit.starts.some(x=>x.loop&&x.length<45));
   await page.waitForTimeout(2150);
   await page.evaluate(()=>hit(game.boss,10000));
   await page.waitForFunction(()=>audit.starts.filter(x=>x.loop&&x.length>100).length===2);
   assert.ok(await page.evaluate(()=>audit.starts.filter(x=>x.loop).at(-1).offset>1));
   await page.waitForTimeout(2200);
   await page.tap('#pause');
   await page.waitForTimeout(570);
   assert.ok(await page.evaluate(()=>peak()<.0005));
   await page.tap('#settings');
   await page.waitForFunction(()=>peak()>.001);
   await page.screenshot({path:'check/sound-settings.png',animations:'disabled'});
   await page.locator('#musicVolume').fill('0');
   await page.waitForTimeout(620);
   assert.ok(await page.evaluate(()=>peak()<.0005));
   await page.locator('#fxVolume').fill('66');
   await page.waitForFunction(()=>peak()>.002);
   assert.ok(await page.evaluate(()=>matchesCue(audit.starts.at(-1),'break')));
   await page.locator('#fxVolume').fill('0');
   assert.ok(await page.evaluate(()=>{
     const n=audit.starts.length;
     sfx('boom');sfx('box');sfx('xp');return n===audit.starts.length;
   }));
   await page.locator('#musicVolume').fill('39');
   await page.locator('#voiceVolume').fill('37');
   await page.waitForFunction(()=>matchesLine(audit.starts.at(-1),'gear'));
   await page.waitForFunction(()=>peak()>.002);
   await page.tap('#muteAll');
   await page.waitForTimeout(510);
   assert.ok(await page.evaluate(()=>!sound&&peak()<.0005&&localStorage.nightMarketAudio==='off'));
   const mix=await page.evaluate(()=>{
     const n=audit.pcm.length*2048,bytes=new Uint8Array(n*2),wave=new DataView(bytes.buffer);
     let i=0,max=0;
     for(const block of audit.pcm)for(const value of block){
       max=Math.max(max,Math.abs(value));
       wave.setInt16(i*2,Math.round(value*32767),true);i++;
     }
     let binary='';
     for(let j=0;j<bytes.length;j+=4096)binary+=String.fromCharCode(...bytes.subarray(j,j+4096));
     return {max,rate:audit.ctx.sampleRate,data:btoa(binary)};
   });
   assert.ok(mix.max<.99&&mix.max>.05);
   fs.writeFileSync('check/sound-test.pcm',Buffer.from(mix.data,'base64'));
   await page.reload();await page.waitForSelector('#start:enabled');
   await page.tap('#start');await page.tap('#dispatch');
   assert.ok(await page.evaluate(()=>!sound&&!audit.ctx));
   await page.tap('#pause');await page.tap('#settings');
   assert.deepEqual(await page.evaluate(()=>[$('musicVolume').value,$('fxVolume').value,$('voiceVolume').value]),['39','0','37']);
   await page.tap('#muteAll');
   await page.waitForFunction(()=>audit.files.length===2&&peak()>.002);
   await page.setViewportSize({width:320,height:568});
   await page.screenshot({path:'check/sound-settings-small.png',animations:'disabled'});
   await page.tap('#settingsPanel .primary');
   assert.ok(await page.evaluate(()=>!$('settingsPanel').open&&state==='pause'));
   await page.tap('#options button:first-child');
   await page.waitForFunction(()=>state==='play'&&peak()>.001);
   await page.reload();await page.waitForSelector('#start:enabled');
   await page.tap('#settings');
   await page.waitForFunction(()=>$('settingsPanel').open&&audit.meter&&peak()>.001);
   await page.locator('#musicVolume').fill('0');
   await page.locator('#voiceVolume').fill('0');
   await page.tap('#muteAll');
   assert.deepEqual(await page.evaluate(()=>[$('musicVolume').value,$('fxVolume').value,$('voiceVolume').value]),['46','74','68']);
   await page.tap('#settingsPanel .primary');
   // Disable automatic hits before waiting for the combat audio to decode.
   await page.evaluate(()=>{start();game.mobs=[];game.spawn=game.fire=game.need=1e6});
   await page.waitForFunction(()=>audit.files.length===7&&audit.loops.length);
   // Isolate one volley from automatic fire. Force a guaranteed crit in this test only.
   assert.ok(await page.evaluate(()=>{
     const m=spawn(0,130);m.hp=100;
     const n=audit.starts.length;
     hit(m,1);game.gear.ring=100;hit(m,1);
     const events=audit.starts.slice(n);
     return events.length===2&&matchesCue(events[0],'hit')&&matchesCue(events[1],'crit');
   }));
   await page.waitForTimeout(500);
   assert.ok(await page.evaluate(()=>{
     const n=audit.starts.length;
     hit(game.mobs[0],1000);
     Object.assign(game.stars[0],{x:game.x,y:game.y});
     tick(1/60);
     if(audit.starts.length!==n+2)return false;
     for(let i=0;i<250;i++)sfx('xp');
     const events=audit.starts.slice(n);
     return game.xp>0&&events.length===2&&matchesCue(events[0],'crit')&&
       matchesCue(events[1],'xp')&&Math.abs(events[1].length-.6065)<.001&&events[1].pitch===1;
   }));
   await page.waitForTimeout(250);
   assert.ok(await page.evaluate(()=>{
     sfx('xp');
     return audit.starts.at(-1).pitch>1;
   }));
   await page.waitForTimeout(100);
   assert.equal(await page.evaluate(()=>[...audit.active].filter(s=>Math.abs(s.buffer.duration-.6065)<.001).length),1);
   // Fill all ten regular voices, then collect XP during the same volley.
   await page.waitForFunction(()=>!audit.active.size);
   assert.ok(await page.evaluate(()=>{
     const n=audit.starts.length;
     const volley=['glass','thread','spore','gear','coil','boom','crit','box','warn','hurt'];
     for(const key of volley)sfx(key);
     game.stars.push({x:game.x,y:game.y,value:1,age:0});
     tick(1/60);
     const events=audit.starts.slice(n);
     return events.length===volley.length+1&&matchesCue(events.at(-1),'xp')&&
       events.at(-1).when-events.at(-2).when>=.033;
   }));
   await page.waitForTimeout(1200);
   assert.ok(await page.evaluate(()=>{
     const n=audit.starts.length;
     spawn(0,120);
     castSkill('flask',1);
     if(audit.starts.length!==n+1||Math.abs(audit.starts[n].length-.43)>.002)return false;
     moveFlasks(.8);
     return Math.abs(audit.starts[n+1].length-.42)<.002;
   }));
   await page.waitForFunction(()=>!audit.active.size);
   assert.ok(await page.evaluate(()=>{
     home();selectWitch('glass');profile.campaign.starters.glass='focus';start();
     game.mobs=[];game.fire=game.spawn=1e6;
     const target=spawn(0,140);target.hp=1e4;
     witchFire(target);
     return matchesCue(audit.starts.at(-1),'focusBeam');
   }));
   const originals=await page.evaluate(()=>{
     const ok=(condition,name)=>{if(!condition)throw new Error(name)};
     const said=key=>matchesLine(audit.starts.at(-1),key);
     const played=key=>matchesCue(audit.starts.at(-1),key);
     home();$('pick-spore').click();$('pick-spore').click();ok(said('spore'),'character greeting');
     drawDesk();ok(said('porta'),'Porta');
     const n=audit.starts.length;
     drawDesk('piece');ok(audit.starts.length===n,'no greeting on redraw');
     workbench();ok(said('kalla'),'Kalla');
     resonance();ok(said('ella'),'Ella');
     shop();ok(said('mare'),'Mare');
     home();start();game.mobs=[];game.fire=game.spawn=1e6;
     const g=game,m=spawn(0,110);
     m.hp=1e4;
     witchFire(m);ok(played('spore'),'independent voice and skill takes');
     castSkill('needle',1);advanceMachine(g,g.machine.period);
     ok(played('machine'),'machine downstroke');
     g.team=[{id:'gear',lv:1,cool:100},{id:'glass',lv:1,cool:100}];
     spawnElite(ELITE_WAVES[0]);ok(said('gear_strong'),'strong enemy');
     const before=audit.starts.length;
     soundtrack.partner('drop');ok(audit.starts.length===before,'do not overlap');
     // Sujin has 110 HP and her censer immediately restores 5% on the first hit.
     g.immune=0;hurt(g.maxHP*.8);ok(said('glass_hp'),'health interrupts');
     g.immune=0;g.hp=g.maxHP;hurt(g.maxHP*.8);ok(g.speaker===2,'low-health cooldown');
     state='capture';
     return [Object.values(originalEffects).flatMap(v=>v[2]).length,Object.values(originalLines).flat().length];
   });
   assert.deepEqual(originals,[104,54]);
   await page.waitForTimeout(150);
   assert.equal(await page.evaluate(()=>[...audit.active].filter(s=>Math.abs(s.buffer.duration-148.01)<.05).length),1);
   // Dispatch from the real briefing. Load only the selected district, then
   // check that the shared boss track gives way to the same song and cursor.
   const routes=[0,1,4,5,9];
   const songs=await page.evaluate(routes=>routes.map(i=>districts[i].music),routes);
   assert.deepEqual(songs,['night','underpass','harbor','foundry','clocktower']);
   const played=new Set([await page.evaluate(()=>audit.loops.at(-1).signature)]);
   const decoded=await page.evaluate(()=>audit.files.length);
   let boss;
   for(let route=1;route<songs.length;route++){
     const before=await page.evaluate(()=>{
       home();profile.campaign.clears.fill(1);
       return audit.loops.length;
     });
     await page.tap('#start');
     await page.tap('[data-route="'+routes[route]+'"]');
     await page.tap('#dispatch');
     await page.waitForFunction(n=>audit.loops.length>n,before);
     const field=await page.evaluate(()=>{
       game.need=game.immune=1e6;
       return audit.loops.at(-1);
     });
     assert.equal(field.offset,0);
     assert.ok(Math.abs(field.duration-(route===3?115.2:120))<.08);
     assert.ok(!played.has(field.signature),songs[route]);
     played.add(field.signature);
     await page.waitForTimeout(220);
     if(route===1){
       await page.evaluate(()=>{game.t=221;game.team=[{id:'thread',lv:1,cool:2},{id:'glass',lv:1,cool:1}]});
       await page.waitForFunction(()=>audit.files.some(n=>Math.abs(n-44)<.08));
     }
     const [fight,back]=await page.evaluate(()=>{
       startBoss(game.bosses[0]);
       game.boss.hp=0;beatBoss();
       return audit.loops.slice(-2);
     });
     assert.ok(Math.abs(fight.duration-44)<.08);
     boss??=fight.signature;
     assert.equal(fight.signature,boss);
     assert.ok(back.signature===field.signature&&back.offset>0);
     assert.equal(await page.evaluate(()=>audit.files.length),decoded+route+1);
   }
   assert.equal(played.size,5);
   assert.ok(await page.locator('#audioNotice').isHidden());
   assert.deepEqual(errors,[]);
   console.log('Five district loops, shared boss, resume, crits, XP streaks, pause, touch, mute, levels and persistence OK',sizes,mix.rate,mix.max);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
