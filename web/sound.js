'use strict';
// Each cue has relative gain, retrigger gap, then [offset, duration] takes.
const soundCuts={
 ...originalEffects,
 xp:[.37,.20,[[0,.6065]]],
 evolve:[.68,.8,[[11.159,1.87]]],
 win:[.86,1.5,[[14.999,1.75]]],
 loss:[.61,1.5,[[16.869,1.852]]],
 toss:[.48,.30,[[0,.430]]],
 smash:[.5,.30,[[0,.420]]]
};
const soundtrack=(()=>{
 let ctx,master,music,fx,otherFx,speech,current,pickupVoice;
 const loading=new Map();
 let line=null,pending=null;
 const tracks={},lastCue={},takeIndex={},voices=new Set();
 const separate=new Set(['xp','toss','smash']);
 const alerts=new Set(['hurt','rush','iron','chalk','warn','danger','hiss','elite','sluice','boiler','vault','windup']);
 const priority=new Set([...alerts,'box','royal','level','evolve','win','loss','select','heal','drop','magnet']);
 const impacts=new Set(['hit','break','snipHit','glassHit','seedHit']);
 const fixed=new Set(['level','evolve','danger','win','loss','select']);
 const defaults={music:46,fx:74,voice:68};
 const volume={...defaults};
 const cursors={};
 let districtSong=null;
 let variation=0,activity=0,previous=0,pickupStep=0,lastOther=-1;
 function smooth(node,target,seconds=.02){
   const now=ctx.currentTime;
   node.gain.cancelScheduledValues(now);
   node.gain.setTargetAtTime(target,now,seconds);
 }
 function take(name,list){
   const index=takeIndex[name]||0;
   takeIndex[name]=(index+1)%list.length;
   return list[index];
 }
 function stopLine(){
   pending=null;
   if(!line)return;
   smooth(line.gain,0,.009);
   line.source.stop(ctx.currentTime+.045);
   line=null;
 }
 function playPending(){
   if(!pending||!tracks.voices||ctx.state!=='running')return;
   const {key,screen}=pending;
   pending=null;
   if(!sound||document.hidden||!volume.voice||state!==screen)return;
   const [offset,duration]=take('voice/'+key,originalLines[key]);
   const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
   line={source,gain,screen};
   source.buffer=tracks.voices;
   gain.gain.value=.51;
   gain.gain.setValueAtTime(.51,now+duration-.028);
   gain.gain.linearRampToValueAtTime(0,now+duration);
   source.connect(gain);gain.connect(speech);
   source.onended=()=>{
     if(line?.source===source)line=null;
     source.disconnect();gain.disconnect();
   };
   source.start(now,offset,duration);
 }
 function greet(key){
   if(!sound||document.hidden)return;
   wake();
   if(!ctx||!volume.voice)return;
   stopLine();
   pending={key,screen:state};
   playPending();
 }
 function partner(event){
   const g=game;
   if(!g?.team.length||state!=='play'||!sound||!volume.voice||document.hidden)return;
   // Alternate partners. A health warning can interrupt a loot remark.
   if(event==='hp'){
     if(g.t<g.nextHpLine)return;
     g.nextHpLine=g.t+40;
   }else if(line||pending||g.t<g.nextComment)return;
   g.nextComment=g.t+12;
   const who=g.team[g.speaker++%g.team.length];
   greet(who.id+'_'+event);
 }
 function sync(){
   if(!ctx)return;
   const preview=$('settingsPanel').open;
   const enabled=sound&&!document.hidden;
   const playing=state==='play'||state==='level';
   if(!enabled||!volume.voice||line&&line.screen!==state||pending&&pending.screen!==state)stopLine();
   const district=game?.district??districts[profile.campaign.route];
   const next=enabled&&volume.music&&(playing||preview)?(game?.boss&&state!=='end'?'boss':district.music):null;
   if(enabled&&volume.fx){
     loadTrack('original');
     if(playing)for(const name of ['spells',...separate])loadTrack(name);
   }
   if(enabled&&volume.voice)loadTrack('voices');
   // Don't fetch a boss loop in the office or for an early defeat.
   if(next==='boss'||(next&&playing&&game?.bossArt))loadTrack('boss');
   else if(!sound||!volume.music||!game?.bossArt||state==='end')loading.get('boss')?.abort();
   if(next&&next!=='boss'){
     if(next!==districtSong){
       loading.get(districtSong)?.abort();
       delete tracks[districtSong];
       districtSong=next;
     }
     loadTrack(next,true);
   }else if(!sound||!volume.music||(!next&&!playing&&state!=='pause')){
     loading.get(districtSong)?.abort();
   }
   smooth(master,enabled?1.16:0,.009);
   smooth(music,volume.music*.01*(state==='level'?.36:1),.07);
   smooth(fx,!preview&&state==='pause'?0:volume.fx*.01,.012);
   smooth(speech,volume.voice*.01,.012);
   // If the warning was skipped on a slow network, continue the field song until the boss loop is ready.
   if(current?.name===next||(next==='boss'&&!tracks.boss))return;
   const now=ctx.currentTime;
   if(current){
     const {name,source,gain,start,offset}=current;
     cursors[name]=(offset+now-start)%source.buffer.duration;
     smooth(gain,0,next?.16:.036);
     source.stop(now+(next?.86:.21));
     current=null;
   }
   if(!next)return;
   if(!tracks[next])return;
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=tracks[next];source.loop=true;
   gain.gain.value=0;source.connect(gain);gain.connect(music);
   source.onended=()=>{source.disconnect();gain.disconnect()};
   const offset=cursors[next]??0;
   source.start(now,offset);
   smooth(gain,1,.19);
   current={source,gain,name:next,start:now,offset};
 }
 async function loadTrack(name,isDistrict=false){
   if(tracks[name]||loading.has(name)&&!loading.get(name).signal.aborted)return;
   const request=new AbortController();
   loading.set(name,request);
   const file='audio/'+name+(separate.has(name)?'.wav':'.mp3');
   try{
     let bytes;
     if(typeof assets==='undefined'){
       const response=await fetch(file,{signal:request.signal});
       if(!response.ok)throw Error('audio unavailable');
       bytes=await response.arrayBuffer();
     }else{
       // The single-file edition also works with network requests disabled.
       const encoded=assets[file].split(',')[1];
       if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded).buffer;
       else{
         const raw=atob(encoded),array=new Uint8Array(raw.length);
         for(let i=0;i<raw.length;i++)array[i]=raw.charCodeAt(i);
         bytes=array.buffer;
       }
     }
     if(request.signal.aborted)return;
     const buffer=await ctx.decodeAudioData(bytes);
     if(request.signal.aborted)return;
     tracks[name]=buffer;
     if(name==='voices')playPending();
     if(isDistrict||name==='boss')sync();
   }catch{
     if(request.signal.aborted)return;
     $('audioNotice').hidden=false;
   }finally{
     if(loading.get(name)===request)loading.delete(name);
   }
 }
 function wake(){
   if(!sound||document.hidden)return;
   try{
     if(!ctx){
       const Audio=window.AudioContext||window.webkitAudioContext;
       try{ctx=new Audio({sampleRate:32000})}catch{ctx=new Audio()}
       master=ctx.createGain();fx=ctx.createGain();music=ctx.createGain();speech=ctx.createGain();
       otherFx=ctx.createGain();otherFx.connect(fx);
       const limiter=ctx.createDynamicsCompressor();
       limiter.threshold.value=-7;limiter.knee.value=6;limiter.ratio.value=10;
       limiter.attack.value=.003;limiter.release.value=.14;
       master.gain.value=0;music.connect(master);fx.connect(master);speech.connect(master);
       master.connect(limiter);limiter.connect(ctx.destination);
     }
     if(ctx.state!=='running')ctx.resume().then(playPending).catch(()=>{});
     sync();
   }catch{$('audioNotice').hidden=false}
 }
 function play(name,amount=1){
   const clip=tracks[originalEffects[name]?'original':separate.has(name)?name:'spells'];
   if(!sound||!volume.fx||document.hidden||ctx?.state!=='running'||!clip)return;
   const [level,gap,takes]=soundCuts[name];
   const now=ctx.currentTime;
   if(now-lastCue[name]<gap)return;
   // XP has its own voice, even when all regular effects are busy.
   const pickup=name==='xp';
   if(!pickup&&voices.size>=(priority.has(name)?10:name==='crit'||name==='smash'?8:6))return;
   const impact=impacts.has(name);
   // A normal hit in the same volley must never suppress the critical cue.
   if(impact&&now-lastCue.impact<.14)return;
   if(impact||name==='crit')lastCue.impact=now;
   // Leave up to 34 ms between transients. Lone pickups play immediately.
   if(!pickup)lastOther=now;
   const startTime=pickup?Math.max(now,lastOther+.034):now;
   if(pickup){
     // Let a single chime ring out. Fade its tail when the next star sounds.
     if(pickupVoice){
       pickupVoice.volume.cancelScheduledValues(startTime);
       pickupVoice.volume.setTargetAtTime(0,startTime,.003);
       pickupVoice.source.stop(startTime+.015);
     }
     pickupStep=now-lastCue.xp<.65?Math.min(4,pickupStep+1):0;
     // Make room for the pop without ducking music, damage or warning cues.
     const gain=otherFx.gain;
     gain.setValueAtTime(1,startTime);
     gain.linearRampToValueAtTime(.48,startTime+.005);
     gain.setValueAtTime(.48,startTime+.060);
     gain.linearRampToValueAtTime(1,startTime+.150);
   }else if(!priority.has(name)){
     activity*=Math.exp((previous-now)/.36);
     amount*=Math.max(name==='crit'?.85:impact?.72:.48,1/(1+.19*activity));
     previous=now;activity++;
   }
   lastCue[name]=now;
   const [offset,duration]=take(name,takes);
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=clip;
   // Use an independent pitch cycle so muting never changes combat rolls.
   const pitch=pickup?1+.065*pickupStep:fixed.has(name)?1:1+.052*Math.sin(++variation*2.4);
   source.playbackRate.value=pitch;
   const end=startTime+duration/pitch;
   gain.gain.value=level*amount;
   gain.gain.setValueAtTime(level*amount,end-.018);
   gain.gain.linearRampToValueAtTime(0,end);
   source.connect(gain);gain.connect(pickup||alerts.has(name)?fx:otherFx);
   if(pickup)pickupVoice={source,volume:gain.gain};
   else voices.add(source);
   source.onended=()=>{
     if(pickupVoice?.source===source)pickupVoice=null;
     voices.delete(source);source.disconnect();gain.disconnect();
   };
   source.start(startTime,offset);source.stop(end);
 }
 function updateUI(){
   const enabled=sound&&Object.values(volume).some(Boolean);
   $('settingsPanel').classList.toggle('muted',!enabled);
   $('muteLabel').textContent=enabled?'전체 음소거':'소리 켜기';
   for(const key of Object.keys(volume)){
     const input=$(key+'Volume'),percent=volume[key]+'%';
     input.value=volume[key];
     input.style.setProperty('--level',percent);
     input.setAttribute('aria-valuetext',percent);
     $(key+'Value').textContent=percent;
   }
 }
 function save(){
   try{
     localStorage.nightMarketAudio=sound?'on':'off';
     localStorage.nightMarketMix=JSON.stringify(volume);
   }catch{}
   updateUI();
   if(sound)wake();else sync();
 }
 function init(){
   try{
     const prefs=JSON.parse(localStorage.nightMarketMix||'{}');
     if(prefs.fx===0&&prefs.voice==null)volume.voice=0;
     for(const key of Object.keys(volume)){
       if(Number.isInteger(prefs[key])&&prefs[key]>=0&&prefs[key]<=100)volume[key]=prefs[key];
     }
   }catch{}
   updateUI();
   $('settings').onclick=()=>{stopLine();$('settingsPanel').showModal();wake()};
   $('settingsPanel').onclose=()=>{stopLine();sync()};
   $('muteAll').onclick=()=>{
     if(!Object.values(volume).some(Boolean)){Object.assign(volume,defaults);sound=true}
     else sound=!sound;
     save();play('select');
   };
   for(const key of Object.keys(volume)){
     const input=$(key+'Volume');
     input.oninput=()=>{volume[key]=Number(input.value);if(volume[key])sound=true;save()};
     if(key==='fx')input.onchange=()=>play('break');
     if(key==='voice')input.onchange=()=>greet(selected);
   }
   document.addEventListener('visibilitychange',()=>{
     if(!ctx)return;
     if(document.hidden){
       sync();
       pickupVoice?.source.stop();
       for(const source of voices)source.stop();
       ctx.suspend().catch(()=>{});
     }
     else if(state==='level'||$('settingsPanel').open)wake();
   });
 }
 return {init,wake,sync,play,greet,partner};
})();
const sfx=soundtrack.play,wakeAudio=soundtrack.wake;
