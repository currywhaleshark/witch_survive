'use strict';
const $=id=>document.getElementById(id);
const market=window.nightMarket;
const field=$('field'), ctx=field.getContext('2d',{alpha:!!market});
const PI=Math.PI, TAU=PI*2, rand=Math.random, hypot=Math.hypot;
const HERO_SCALE=.82,HERO_Y=.46;
const XP_PERCENT=85;
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
// Capsule collision for combo lines and fast projectiles between simulation steps.
function onAttackLine(m,a,b,width){
 const x=b.x-a.x,y=b.y-a.y,dx=m.x-a.x,dy=m.y-a.y;
 const t=Math.max(0,Math.min(1,(dx*x+dy*y)/(x*x+y*y||1)));
 return (dx-x*t)**2+(dy-y*t)**2<(width+(m.r??0))**2;
}
const img={}, keys=new Set();
let state='title', game, stick, W=400,H=800,scale=1, sound=true, last=0, bank=0;
const BEST_KEY='nightMarketBest';
let best=0;
try {best=Number(localStorage.getItem(BEST_KEY))||0; sound=localStorage.nightMarketAudio!=='off'} catch {}
const trackBest=()=> $('record').textContent=best?'최고 '+best+'마리 처치':'';
trackBest();
function resize(){
 const rect=field.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 W=400; H=rect.height*W/rect.width;
 if(H<550){ W*=550/H;H=550 }
 field.width=Math.round(rect.width*dpr);field.height=Math.round(rect.height*dpr);
 scale=field.width/W;
 $('playerVitals').style.top=rect.height*(HERO_Y+31/H)+'px';
 if(game)draw();
}
window.addEventListener('resize',resize);
field.addEventListener('contextrestored',draw);
resize();
// A restored 2D context has an empty bitmap, even for a canvas outside the DOM.
function paintArt(canvas,paint){
 const c=canvas.getContext('2d');
 const redraw=()=>{c.save();paint(c);c.restore()};
 canvas.addEventListener('contextrestored',redraw);
 redraw();
}
function paintTile(canvas,sheet,x,y,size){
 paintArt(canvas,c=>c.drawImage(sheet,x,y,size,size,0,0,canvas.width,canvas.height));
}
// The offline build embeds the same files. CSS only resolves a URL when the artwork is visible.
function assetURL(src){return typeof assets==='undefined'?src:assets[src]}
function setArtwork(element,key,src){
 element.style.setProperty('--'+key,'url("'+assetURL(src)+'")');
}
function load(src){
 const im=new Image();img[src.split('.')[0]]=im;
 return new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error(src));im.src=assetURL(src)});
}
// Optional sheets belong to a single run. A late load can never replace another run's art.
function battleImage(src){
 const image=new Image();
 image.decoding='async';
 image.onerror=()=>console.warn('이미지 로드 실패',src);
 image.src=assetURL(src);
 return image;
}
const meleeSheets=['toolwalk.webp','toolhit.webp','toolmove.webp','strides.webp','snipmove.webp'];
readProfile();
setArtwork($('frame'),'seal','seal.webp');
setArtwork($('frame'),'overtime','overtime.webp');
Promise.all([...meleeSheets,'ordnance.webp','arcana.webp','stock.webp','porta.webp','kalla.webp','ella.webp','kang.webp','hero.webp','jieun.webp','minji.webp','minjicut.webp','cutting.png','sujin.webp','abilities.webp','survival.png','starters.png','evolutions.webp','passives.webp','repair.webp','engravings.webp',...Object.values(witches).map(w=>w.art),...pairSkills.map(s=>s.icon),'mob.webp','hound.webp','chalk.webp','vendor.webp','fuse.webp','coin.png','mare.webp','stamp.webp','portraits.webp','mechanics.webp','turret.webp','firearm.png','automation.png','street.jpg'].map(load)).then(()=>{
 market?.setVFX(img.ordnance,img.arcana);
 document.documentElement.style.setProperty('--coin','url("'+img.coin.src+'")');
 // Match the HUD without applying a filter to every dropped coin each frame.
 img.coinDrop=document.createElement('canvas');
 img.coinDrop.width=img.coin.naturalWidth;img.coinDrop.height=img.coin.naturalHeight;
 paintArt(img.coinDrop,coinArt=>{
   coinArt.filter=getComputedStyle(document.documentElement).getPropertyValue('--coin-tone').trim();
   coinArt.drawImage(img.coin,0,0);
 });
 $('wallet').textContent=profile.coins;
 paintArt(street,makeStreet);initRoster();initOffice();
 $('settings').disabled=false;
 $('dispatchLabel').textContent='출동 준비';$('start').disabled=false;
 market?.ready(battleFX.background3D);
 if(skillLab)skillLab.mount();
}).catch(err=>{$('dispatchLabel').textContent='로드 실패 · 새로고침';console.error(err)});
if(skillLab)sound=false;
soundtrack.init();
const battleFX={healing:true,shake:true,damage:true,background3D:true,transparency:0};
const effectSwitches={healingNumbers:'healing',heavyShake:'shake',damageNumbers:'damage',background3D:'background3D'};
try{
 const prefs=JSON.parse(localStorage.getItem('nightMarketBattleFX'));
 for(const key of Object.values(effectSwitches))if(typeof prefs?.[key]==='boolean')battleFX[key]=prefs[key];
 const t=prefs?.transparency;
 if(Number.isInteger(t)&&t>=0&&t<=100)battleFX.transparency=t;
}catch{}
function saveBattleOptions(){
 try{localStorage.setItem('nightMarketBattleFX',JSON.stringify(battleFX))}catch{}
}
function syncTransparency(){
 const slider=$('allyTransparency'),value=battleFX.transparency+'%';
 slider.value=battleFX.transparency;
 slider.style.setProperty('--level',value);
 slider.setAttribute('aria-valuetext',value+(battleFX.transparency===100?' · 숨김':battleFX.transparency===0?' · 그대로':''));
 $('transparencyValue').value=value;
 slider.parentElement.style.setProperty('--strength',1-battleFX.transparency/100);
}
function syncBattleOptions(){
 $('heavyShake').disabled=!!market?.reduceMotion;
 $('background3D').disabled=!market;
 for(const [id,key] of Object.entries(effectSwitches))$(id).setAttribute('aria-checked',battleFX[key]&&!$(id).disabled);
 syncTransparency();
}
for(const [id,key] of Object.entries(effectSwitches)){
 $(id).onclick=()=>{
   battleFX[key]=!battleFX[key];
   if(key==='background3D')market.set3D(battleFX.background3D);
   if(game&&!battleFX[key]){
     if(key==='healing')game.healing=null;
     if(key==='shake')game.shakeAt=-1;
     if(key==='damage')game.damageNumbers=[];
   }
   syncBattleOptions();saveBattleOptions();
   if(game)draw();
 };
}
$('allyTransparency').oninput=e=>{
 battleFX.transparency=e.target.valueAsNumber;
 syncTransparency();saveBattleOptions();
 if(game)draw();
};
syncBattleOptions();
$('resetSave').onclick=()=>{
 $('resetBattle').hidden=state!=='pause';
 $('resetError').hidden=true;
 $('resetDialog').showModal();
};
let resetTimer;
$('confirmReset').onclick=()=>{
 try{
   localStorage.removeItem(SAVE_KEY);
   localStorage.removeItem(BEST_KEY);
 }catch{
   $('resetError').hidden=false;
   return;
 }
 readProfile();
 best=0;trackBest();
 $('resetDialog').close();
 $('settingsPanel').close();
 home();
 $('resetNotice').hidden=false;
 clearTimeout(resetTimer);
 resetTimer=setTimeout(()=>{$('resetNotice').hidden=true},2200);
};
function resetInput(){stick=null;keys.clear()}
function switchTo(next){
 resetInput();state=next;bank=0;last=performance.now();
 // Move the shared settings button out before the next modal clears its summary.
 if($('overlay').contains($('settings')))$('settingsPanel').before($('settings'));
 $('settings').classList.toggle('action',next==='pause');
 $('title').hidden=state!=='title';
 $('office').hidden=state!=='office';
 $('hud').hidden=['title','office'].includes(state);
 $('hud').inert=next!=='play';
 $('overlay').classList.remove('draft','offers','ascend','partners','report','cleared','overtime','excluding');
 $('overlay').classList.toggle('paused',next==='pause');
 if($('guide').open)$('guide').close();
 if($('witchSheet').open)$('witchSheet').close();
 if($('leaveDialog').open)$('leaveDialog').close();
 if($('modeDialog').open)$('modeDialog').close();
 if($('synthesis').open)$('synthesis').close();
 $('actions').replaceChildren();
 $('overlay').firstElementChild.scrollTop=0;
 $('treasure').hidden=true;
 $('overlay').hidden=['title','play','office'].includes(state);
 $('settings').hidden=!['title','pause'].includes(state);
 $('tip').hidden=true;
 $('moveHint').hidden=true;
 if(next==='title')$('wave').hidden=true;
 $('options').replaceChildren();
 soundtrack.sync();
}
// Chest upgrades supplement XP over the 20-minute run.
function xpNeeded(level){return Math.round(8+Math.min(1.8*level*level,6*level+.2*level*level))}
function start(){
 wakeAudio();
 game={...initialEncounter(),...witchState(),...runBonuses(),t:0,x:0,y:0,immune:0,face:PI/2,aim:0,walk:0,fire:0,shot:0,shakeAt:-1,healing:null,
   level:1,nextLevel:0,xp:0,need:xpNeeded(1),kills:0,spawn:.4,damageBySkill:new Map(),moveHint:!profile.dispatched,
   get evolutionBoxes(){return this.evolutionGains.length},
   doll:null,barrage:0,mobs:[],shots:[],stars:[],parts:[],guns:[],marks:[],effects:[]};
 prepareEncounterArt(game);
 $('time').classList.toggle('endlessClock',game.endless);
 $('time').setAttribute('aria-label',game.endless?'무한 모드 경과 시간':'남은 시간');
 profile.dispatched=true;saveProfile();
 if(game.firearm)trackFirearm(game,null,0);
 switchTo('play');
 market?.updateLayout(game,W,H);
 if(skillLab){skillLab.prepare(game);refresh();draw();return}
 for(let i=0;i<10;i++)spawn(i*TAU/10,88+rand()*96);
 drawSlots($('slots'));showTeam();refresh();draw();sfx('route'+Math.min(4,game.district.art));
}
$('start').onclick=()=>briefing();
const statusIcons=[...$('statusBar').children];
function updateStatus(g){
 let empty=true;
 for(const icon of statusIcons){
   const key=icon.dataset.status,left=key==='immune'?g.immune:g[key+'Until']-g.t;
   const warp=key==='slow'?warpRemaining(g):0;
   if(warp>0&&warp>left)updateRing(icon,warp,patrolSkills.warper.duration);
   else updateRing(icon,left,g.statusPeriods[key]);
   if(!icon.hidden)empty=false;
 }
 const bar=$('statusBar');
 if(bar.hidden!==empty)bar.hidden=empty;
}
function updateBossBar(g,write){
 const b=g.boss,next=g.bossWarning||g.horde,bar=$('bossBar');
 if(!b&&!next){if(!bar.hidden)bar.hidden=true;return}
 bar.hidden=false;
 $('bossWarning').hidden=!next;
 const vitals=$('bossVitals');
 vitals.hidden=!b;
 if(next){
   const horde=next===g.horde,left=next.at+(horde?0:g.roundStart)-g.t;
   const warning=$('bossWarning'),timer=$('bossCountdown');
   const side=horde?(next.side<0?'left':'right'):'';
   if(warning.dataset.side!==side){
     warning.dataset.side=side;
     write('hordeSide',horde?(next.side<0?'왼쪽':'오른쪽'):'');
     timer.setAttribute('aria-label',horde?'무리 출현까지 남은 초':'보스 출현까지 남은 초');
   }
   write('bossAlert',horde?'적이 몰려옵니다':!g.endless&&next===g.bosses.at(-1)?'최종 보스 출현 임박':'보스 출현 임박');
   write('bossCountdown',String(Math.max(1,Math.ceil(left))));
   timer.style.setProperty('--left',Math.round(360*left/(horde?HORDE_WARNING:BOSS_WARNING))+'deg');
   return;
 }
 const {spec}=b,art=g.bossArt,portrait=$('bossPortrait');
 if(!art.portrait&&art.image.complete&&art.image.naturalHeight){
   const cell=art.image.naturalHeight/8;
   const tile=art.portrait=document.createElement('canvas');
   tile.width=tile.height=96;
   paintTile(tile,art.image,0,cell*2,cell);
 }
 if(art.portrait&&!portrait.contains(art.portrait)){
   portrait.querySelector('canvas')?.remove();
   portrait.append(art.portrait);
   vitals.style.setProperty('--aura',spec.glow);
 }
 vitals.classList.toggle('arriving',g.t-b.arrived<BOSS_ENTRANCE);
 write('bossName',spec.name);
 const left=Math.ceil(Math.max(0,g.deadline-g.t));
 write('bossTime',g.endless?'∞':timeText(left));
 $('bossTime').classList.toggle('urgent',left<=10);
 const hp=$('bossHP');
 if(b.shownHP!==b.hp){
   b.shownHP=b.hp;
   hp.style.width=Math.max(0,100*b.hp/b.max)+'%';
   hp.parentElement.setAttribute('aria-valuenow',Math.max(0,Math.ceil(b.hp)));
   hp.parentElement.setAttribute('aria-valuemax',b.max);
 }
}
function refresh(){
 const g=game;
 if(skillLab){skillLab.refresh(g);return}
 const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
 write('lv','Lv.'+g.level);
 write('time',g.endless?'∞ '+timeText(Math.floor(g.t)):timeText(Math.ceil(Math.max(0,LIMIT-(g.victory?.time??g.t)))));
 write('count',String(g.kills));
 write('earned',String(g.coins));
 if(g.sewing&&g.shownStacks!==g.sewing.stacks){
   g.shownStacks=g.sewing.stacks;
   $('slots').style.setProperty('--flurry',g.shownStacks*12.5+'%');
 }
 $('treasure').hidden=state!=='play'||g.t>=g.treasureUntil;
 $('hud').classList.toggle('lowHealth',!g.victory&&g.hp>0&&g.hp<=g.maxHP*LOW_HEALTH_RATIO);
 if(g.shownHP!==g.hp||g.shownMax!==g.maxHP){
   g.shownHP=g.hp;g.shownMax=g.maxHP;
   $('hp').style.width=g.hp*100/g.maxHP+'%';
   $('playerHealth').setAttribute('aria-valuenow',Math.ceil(g.hp));
   $('playerHealth').setAttribute('aria-valuemax',g.maxHP);
 }
 const progress=Math.min(100,g.xp/g.need*100);
 if(g.shownXP!==progress){
   g.shownXP=progress;
   $('xp').style.width=progress+'%';
   $('xp').parentElement.setAttribute('aria-valuenow',Math.floor(progress));
 }
 updateBossBar(g,write);
 updateDistrictNotice(g);
 $('wave').hidden=g.t>=g.banner;
 updateStatus(g);
 updateSurvivalHud(g);
 updateWeaponTimers(g);
 updateTeamTimers(g);
 const message=g.victory?(g.victory.collected?'':'보스 상자에 다가가세요 · ')+'정산까지 '+Math.ceil(g.victory.end-g.t)+'초':'';
 write('tip',message);
 $('tip').hidden=state!=='play'||!message;
 if(g.moveHint){
   const hint=$('moveHint'),hide=state!=='play'||!!message||!$('treasure').hidden;
   if(hint.hidden!==hide)hint.hidden=hide;
 }
}
function modal(next,tag,title,desc=''){
 switchTo(next);$('eyebrow').textContent=tag;$('heading').textContent=title;$('summary').innerHTML=desc;
}
function button(label,fn,css='primary'){
 const b=document.createElement('button');b.className=css;b.textContent=label;
 $('options').append(b);
 // Let the browser finish a menu tap before revealing the buttons under it.
 if(state==='level')onBattlePress(b,fn);
 else b.onclick=fn;
 return b;
}
function onBattlePress(b,fn){
 // Only a fresh press that begins and ends on this button may activate it.
 // A synthetic click can be suppressed when a tap closely follows a drag.
 let press=null;
 b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   press=e.pointerId;b.setPointerCapture(press);
 };
 b.onpointercancel=b.onlostpointercapture=()=>{press=null};
 b.onpointerup=e=>{
   if(e.pointerId!==press)return;
   press=null;
   const r=b.getBoundingClientRect();
   if(!b.disabled&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)fn();
 };
 // Leave keyboard and assistive activation available. Some touch clicks also have detail 0.
 b.onclick=e=>{if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents)fn()};
}
function resume(){wakeAudio();switchTo('play')}
function districtScene(parent,g){
 const scene=ui(parent,'span','clearScene');
 scene.setAttribute('aria-hidden','true');
 setArtwork(scene,'district-view',g.district.view);
 const figure=$('figure-'+g.hero).cloneNode();
 figure.removeAttribute('id');
 scene.append(figure);
}
function battleRecord(g,host=$('summary'),inspect){
 kitSummary(inspect);
 const row=ui(host,'div','runStats');
 const defeated=g.endless?g.laps*g.bosses.length+g.cleared:g.cleared+'/'+bosses.length;
 const stats=state==='pause'?
   [['체력',Math.ceil(g.hp)+'/'+g.maxHP],['보스',defeated],['상자',g.boxes],['각인전','+'+g.coins]]:
   [['시간',timeText(Math.floor(g.victory?.time??g.t))],['처치',g.kills],['보스',defeated],['상자',g.boxes]];
 for(const [label,value] of stats)ui(ui(row,'span','',label),'b','',value);
 if(g.won)ui(row,'i','seal').setAttribute('aria-hidden','true');
 if(g.team.length){
   const team=ui(host,'div','allies');
   for(const p of g.team){
     const ally=ui(team,'span','',friends[p.id].name+' Lv.'+p.lv);
     ally.prepend(badge(p.id));
     if(p.link)ally.title=friends[p.id].link;
   }
   const pair=pairSkill(g.team);
   if(pair)ui(host,'div','duoStatus',pair.name+' · '+(g.comboSkill?'자동 공격 '+comboInterval().toFixed(1)+'초':'둘 다 Lv.'+ALLY_MAX+'에 해금'));
 }
}
function askLeave(){
 if(state!=='pause')return;
 const {victory,coins}=game;
 $('leaveTitle').textContent=victory?'전투 종료':'전투 포기';
 $('confirmLeave').textContent=victory?'나가기':'포기하기';
 $('leaveWarning').textContent=!victory?'이번 전투는 이어서 할 수 없습니다.':
   victory.collected?'정산 화면을 건너뜁니다.':'남은 보스 상자는 열 수 없습니다.';
 const kept=$('leaveKept');
 kept.hidden=!victory&&!coins;
 kept.textContent=victory?'클리어 기록과 획득한 보상은 유지됩니다.':'모은 각인전 '+coins+'개는 유지됩니다.';
 if(game.endless){
   $('leaveTitle').textContent='무한 도전 종료';
   $('confirmLeave').textContent='정산하기';
   $('leaveWarning').textContent='현재 회차를 끝내고 전투 기록을 확인할까요?';
   kept.hidden=false;
   kept.textContent='장비 '+game.laps+'개와 각인전 '+coins+'개는 유지됩니다.';
 }
 $('leaveDialog').showModal();
}
$('confirmLeave').onclick=()=>{
 if(state!=='pause'||!$('leaveDialog').open)return;
 if(game.endless)finish(false);
 else home();
};
function pause(){
 if(state!=='play')return;
 if(skillLab){skillLab.pause();return}
 const g=game,next=g.bosses[g.cleared];
 modal('pause','Lv.'+g.level,'일시 정지');
 $('overlay').classList.add('draft');
 const close=press($('summary'),'','',resume);
 close.id='closePause';
 close.setAttribute('aria-label','일시정지 닫고 전투 재개');
 close.title='전투 재개 (Esc)';
 const sheet=ui($('summary'),'div','bookPage pauseSheet');
 const record=ui(sheet,'div','pauseRecord');
 const district=ui(record,'div','pauseDistrict');
 districtScene(district,g);
 ui(district,'b','',g.district.name);
 if(g.modes.length)ui(district,'span','bossNote',modeNames(g.modes,g.district.hardLevel)+(g.endless?' · '+(g.laps+1)+'회차':''));
 if(next){
   const secs=Math.ceil(Math.max(0,(g.boss?g.deadline:g.roundStart+next.at)-g.t));
   ui(district,'span','bossNote',next.name+' · '+(g.endless&&g.boss?'전투 중':timeText(secs)+(g.boss?' 남음':' 후 등장')));
 }else if(g.victory){
   ui(district,'span','bossNote',g.victory.collected?'정산까지 '+Math.ceil(g.victory.end-g.t)+'초':'보스 상자에 다가가세요');
 }
 const details=ui(sheet,'div','skillDetails');
 details.id='skillDetails';details.setAttribute('aria-live','polite');
 details.hidden=true;
 let selectedSlot=null;
 function inspect(id,slot){
   const prev=selectedSlot;
   prev?.setAttribute('aria-pressed','false');
   selectedSlot=slot===prev?null:slot;
   record.inert=!!selectedSlot;
   details.hidden=!selectedSlot;
   details.replaceChildren();
   if(selectedSlot){
     selectedSlot.setAttribute('aria-pressed','true');
     showSkillDetails(details,id,()=>{inspect(id,slot);slot.focus({preventScroll:true})});
   }
 }
 battleRecord(g,record,inspect);
 showSurvival(record,g);
 if(!g.team.length)ui(record,'div','inspectHint','무기나 패시브를 눌러 효과를 확인하세요');
 showBattleStats(sheet,g);
 const links=ui($('summary'),'div','pauseLinks');
 press(links,'action','진화 도감',showGuide);
 links.append($('settings'));
 const leave=press(links,'action secondary',g.endless?'도전 종료':g.victory?'나가기':'전투 포기',askLeave);
 leave.setAttribute('aria-haspopup','dialog');
 leave.setAttribute('aria-controls','leaveDialog');
 button('계속하기',resume);
}
onBattlePress($('pause'),pause);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
function damageLabel(source,g){
 const [id,path]=source.split(':');
 if(id==='combo')return [g.comboSkill.name,[comboIcon(g.comboSkill)]];
 if(id==='ally'||id==='link'){
   const friend=friends[path];
   return [friend.name+' · '+(id==='link'?friend.link:friend.skill),[badge(path)]];
 }
 const book=weaponBook[id];
 return [path?book[4][path][0]:book[0],[skillIcon(id,path||null)]];
}
function showDamageStats(g){
 const skills=[...g.damageBySkill].filter(([,amount])=>amount>0).sort((a,b)=>b[1]-a[1]);
 if(!skills.length)return;
 const total=skills.reduce((sum,[,amount])=>sum+amount,0);
 const number=n=>n<1?'<1':Math.round(n).toLocaleString('ko-KR');
 const share=n=>n/total<.001?'<0.1%':(100*n/total).toFixed(1)+'%';
 const stats=ui($('summary'),'details','damageStats');
 const toggle=ui(stats,'summary');
 toggle.title='기술별 피해량 순위';
 const peek=ui(toggle,'span','damagePeek');
 ui(peek,'b','',skills[0][1]===skills[1]?.[1]?'공동 1위':'피해 1위');
 const full=ui(toggle,'span','damageTotal');
 ui(full,'b','','기술별 피해량');
 ui(full,'strong','','합계 '+number(total));
 const list=ui(stats,'ol');
 let rank=0;
 for(const [i,[source,amount]] of skills.entries()){
   if(amount!==skills[i-1]?.[1])rank=i+1;
   const [name,icons]=damageLabel(source,g);
   if(!i){
     ui(peek,'strong','',name);
     ui(peek,'span','',number(amount));
     ui(peek,'em','',share(amount));
   }
   const row=ui(list,'li');
   row.dataset.source=source;
   const pos=ui(row,'b','',rank);
   pos.setAttribute('aria-hidden','true');
   const icon=ui(row,'span','damageIcon');
   if(source.startsWith('ally:')||source.startsWith('link:'))icon.classList.add('faces');
   icon.append(...icons);
   ui(row,'strong','',name);
   ui(row,'span','',number(amount));
   ui(row,'em','',share(amount));
   const bar=ui(row,'i');
   bar.style.setProperty('--share',amount/total*100+'%');
 }
 stats.ontoggle=()=>{if(stats.open)stats.scrollIntoView({block:'start'})};
}
function finish(won){
 const g=game;
 if(g.endless)won=g.laps>0;
 g.won=won;
 if(g.kills>best){best=g.kills;try{localStorage.setItem(BEST_KEY,best)}catch{}}
 trackBest();
 modal('end',routeNumber(g.route)+'　'+g.district.name,g.endless?'무한 도전 종료':won?'민원 처리 완료':'야근 확정');
 $('overlay').classList.add('report',won?'cleared':'overtime');
 if(won)districtScene($('heading'),g);
 else{
   const scene=ui($('heading'),'span','overtimeScene');
   scene.setAttribute('aria-hidden','true');
   scene.dataset.hero=g.hero;
   const timedOut=!g.endless&&(g.t>=LIMIT||g.boss&&g.t>=g.deadline);
   ui($('heading'),'span',timedOut?'reason timeout':'reason',timedOut?'시간 초과':g.hp>0&&g.endless?'도전 종료':'체력 소진');
 }
 battleRecord(g);
 if(g.modes.length)ui($('summary'),'div','modeResult',modeNames(g.modes,g.district.hardLevel)+' · 각인전 +'+g.coinBonus+'%'+(g.endless?' · 장비 '+g.laps+'개':''));
 const reward=ui($('summary'),'div','rewardTotal',friends[g.hero].name+' Lv.'+g.level);
 ui(reward,'span','money','+'+g.coins);
 ui(reward,'small','','보유 '+profile.coins);
 if(!saved)ui($('summary'),'strong','','저장 불가 · 이 창에서만 유지');
 if(won)showPrize(g);
 showDamageStats(g);
 button('한 판 더',start,won&&g.route+1<districts.length?'card forgeLink':'primary');
 if(won)button('장비 공방',()=>workbench(g.prize),'forgeLink');
 button('영구 각인',shop,'card forgeLink');button('마녀 선택',home,'secondary');
 sfx(won?'win':'loss');
}
// A touch belongs to the field until release, even when a level-up clears stick.
// Keep Pointer Events for movement, but suppress the browser's retargeted mouse click.
for(const type of ['touchstart','touchend']){
 field.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
}
for(const type of ['selectstart','dragstart','contextmenu']){
 document.addEventListener(type,e=>{
   const target=e.target instanceof Element?e.target:e.target.parentElement;
   if(!target?.closest('#frame,#labPanel')||target.closest('input,select,textarea'))return;
   if(type==='contextmenu'&&e.pointerType==='mouse'&&!e.sourceCapabilities?.firesTouchEvents)return;
   e.preventDefault();
 });
}
field.onpointerdown=e=>{
 if(state!=='play'||stick||e.button!==0)return;
 field.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
field.onpointermove=e=>{
 if(e.pointerId!==stick?.id)return;
 let dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=hypot(dx,dy);
 if(d>46){stick.x+=dx*(1-46/d);stick.y+=dy*(1-46/d);dx*=46/d;dy*=46/d}
 stick.dx=dx;stick.dy=dy;
};
field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{if(stick?.id===e.pointerId)stick=null};
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 const key=e.key.toLowerCase();
 if(e.repeat)return;
 if(key==='escape'){state==='office'?home():state==='pause'?resume():pause();return}
 if(state==='office'){if(key==='enter'&&e.target===document.body)$('dispatch')?.click();return}
 if(state==='title'&&['1','2','3','4'].includes(key))$('roster').children[+key-1]?.click();
 if(state==='level'&&['1','2','3'].includes(key))$('options').children[+key-1]?.click();
 // Native activation must win over the default shortcut when a button has focus.
 if(key==='enter'&&e.target===document.body){
   if(state==='title')$('start').click();
   else if(state==='end'||state==='pause')$('options').firstChild?.click();
 }
 if(state==='play')keys.add(key);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function nearest(origin,range,edge=false){
 let target=null;
 for(const m of game.mobs){
   if(!canHit(m))continue;
   const d=distance(m,origin)-(edge?m.r:0);
   if(d<range){target=m;range=d}
 }
 return target;
}
function spray(from,a,n,arc,props={}){
 for(let i=0;i<n;i++){
   const dir=a+arc*(i-(n-1)/2)/Math.max(1,n-1),x=Math.cos(dir),y=Math.sin(dir);
   const muzzle=from===game.firearm,offset=muzzle?0:10;
   let life=props.fragment?.24:props.turret||props.needle?.59:.48;
   if(muzzle){
     // Terminate on the old player-centered range circle, even at an oblique angle.
     const rx=from.x-game.x,ry=from.y-game.y,along=rx*x+ry*y;
     life=(Math.sqrt(((10+480*life)*game.mods.gear.area)**2-rx*rx-ry*ry+along*along)-along)/480;
   }
   game.shots.push({x:from.x+x*offset,y:from.y+y*offset,dx:x,dy:y,life,
     hits:props.fragment?[from]:[],...props});
 }
}
function burst(m,color,n,keepVisible=false){
 const g=game;
 for(let i=0;i<n&&g.parts.length<150;i++){
   let a=rand()*TAU,s=rand()*125+22;
   g.parts.push({x:m.x,y:m.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,life:.15+rand()*.25,keepVisible});
 }
}
const impactCue={gear:'hit',glass:'glassHit',thread:'snipHit',spore:'seedHit'};
// Keep the cast's identity even if a projectile lands after a weapon evolution.
function weaponSource(id){
 const path=game.evolved[id];
 return path?id+':'+path:id;
}
function hit(m,power,style=game.hero,source=weaponSource(game.primary),impact=true){
 if(!canHit(m))return;
 const chance=criticalChance(),critical=chance>0&&rand()<chance;
 const weak=m.openUntil>game.t?1.6:m.loose?1+.2*m.loose:1;
 const damage=attackDamage(power)*weak*(critical?2:1)*(m.exposedUntil>game.t?1.2:1)*(m.shelterUntil>game.t?.6:armoredByBuoy(game,m)?.65:1)*(mimicArmored(m)?.1:1);
 const totals=game.damageBySkill;
 totals.set(source,(totals.get(source)||0)+Math.min(m.hp,damage));
 m.hp-=damage;m.flash=.075;
 if(battleFX.damage)market?.showDamage(game,m,damage,critical);
 // The sewing machine and focus beam supply their own contact flash and sound.
 if((impact||critical||m.hp<=0)&&distance(m,game)<220)sfx(critical?'crit':m.hp>0?impactCue[style]:'break');
 if(impact||m.hp<=0)market?.cue(game,m.hp>0?'hit':m.kind==='boss'?'boss':'break',m,style);
 if(m.hp<=0)defeatEnemy(m);
 else burst(m,'#ffe9b3',2);
}
function defeatEnemy(m){
 if(skillLab){game.kills++;burst(m,'#ffc26c',7);return}
 if(m.bank&&game.boss?.split){
   game.boss.loose++;
   announce('파수꾼 솔기 해제 · 받는 피해 +'+(20*game.boss.loose)+'%');
 }
 if(m.foe===localFoes.cart)game.cartBlasts.push({x:m.x,y:m.y,at:game.t+CART_BLAST.delay});
 game.kills++;loot(m);burst(m,'#ffc26c',7);
 game.stars.push({x:m.x,y:m.y,value:m.big?3:m.kind==='mob'?1:2,age:0});
}
// Only the main impact of a heavy cast can move the camera.
function heavyImpact(point){
 const g=game;
 if(!battleFX.shake||market?.reduceMotion||g.t-g.shakeAt<1)return;
 const y=point.y-g.y+H*HERO_Y;
 if(Math.abs(point.x-g.x)>W/2||y<0||y>H)return;
 g.shakeAt=g.t;
}
function artillery(count,damage,path,area=1,extra=0,source=weaponSource('artillery')){
 const g=game,focus=path==='crit',line=path==='area';
 const mark=focus?strongest(350):cluster(235);
 if(!mark)return false;
 sfx('call');
 const n=(line?Math.max(9,count):count)+extra;
 for(let i=0;i<n;i++){
   const a=i*2.4,r=i&&!focus?42:0;
   const x=line?g.x-W*.52+W*1.04*i/(n-1):mark.x+r*Math.cos(a);
   g.marks.push({x,y:mark.y+(line?0:r*Math.sin(a)),life:.38+i*.14,r:61*g.area*area,source,
     heavy:focus&&i===0||line&&i===Math.floor(n/2),
     damage:damage*hitFactor('artillery',path),track:focus?mark:null});
 }
 return true;
}
function deployGun(count,damage,path,drone=0){
 const g=game;
 sfx('assemble');
 g.guns.push({x:g.x,y:g.y,count,damage,fort:path==='duration',drone,age:0,source:weaponSource('turret'),
   life:drone?Infinity:12*g.duration,fire:0,aim:g.aim});
 burst(g,'#86e6ff',10);
}
function explode(p,r,damage,cue='boom'){
 const g=game;
 sfx(cue);
 for(const m of g.mobs)if(distance(p,m)<r+m.r)hit(m,damage,'gear',p.source);
 g.effects.push({x:p.x,y:p.y,r,life:.35});burst(p,'#ffab5c',23);
 if(p.heavy)heavyImpact(p);
}
function runDoll(g,dt){
 const p=g.doll;
 p.age+=dt;
 if(!canHit(p.target)||!g.mobs.includes(p.target))p.target=nearest(p,260);
 if(p.target&&p.age>.14){
   p.aim=angle(p,p.target);
   if(market)p.aim=market.chase(g.shops,p,p.target,p.aim);
   const step=Math.min(248*dt,distance(p,p.target));
   p.x+=Math.cos(p.aim)*step;p.y+=Math.sin(p.aim)*step;
   market?.resolve(g.shops,p);
 }
 if(p.age<2.8&&!(p.age>.24&&p.target&&distance(p,p.target)<p.target.r+10))return;
 explode(p,(58+6*p.lv)*g.area,8+5*p.lv,'detonate');
 g.doll=null;
}
function fortGrowth(gun){return gun.fort?Math.min(4,Math.floor(gun.age/2)):0}
function fortRadius(gun){return 70+fortGrowth(gun)*9}
function machinery(dt){
 const g=game,engineer=g.team.find(p=>p.id==='gear');
 if(g.doll)runDoll(g,dt);
 if(engineer?.link&&(g.barrage-=dt)<=0)g.barrage=artillery(engineer.lv+2,5,null,1,0,'link:gear')?5.2:.2;
 for(const gun of g.guns){
   gun.life-=dt;gun.fire-=dt;gun.age+=dt;
   if(gun.drone){
     gun.x=g.x+gun.drone*Math.cos(g.t*2)*59;
     gun.y=g.y+gun.drone*Math.sin(g.t*2)*42;
   }
   if(gun.fire>0)continue;
   const mod=g.mods.turret,m=nearest(gun,231*mod.area);
   if(!m){gun.fire=.1;gun.interval=0;continue}
   gun.fire=gun.interval=turretInterval(g,gun.drone);gun.aim=angle(gun,m);
   const bonus=fortGrowth(gun);
   if(gun.fort){
     const r=fortRadius(gun);
     for(const o of g.mobs)if(canHit(o)&&distance(o,gun)<r)o.slow=.6;
   }
   if(distance(gun,g)<260)sfx('turret');
   spray(gun,gun.aim,gun.count+bonus,.18,{turret:true,source:gun.source,damage:gun.damage,life:.59*mod.area,pierce:mod.pierce});
 }
 g.guns=g.guns.filter(o=>o.life>0);
 for(const p of g.marks){
   if(canHit(p.track)){p.x=p.track.x;p.y=p.track.y}
   p.life-=dt;if(p.life>0)continue;
   explode(p,p.r,p.damage);
 }
 g.marks=g.marks.filter(p=>p.life>0);
}
function moveShots(dt){
 const g=game;
 for(const b of g.shots){
   b.x+=b.dx*480*dt;b.y+=b.dy*480*dt;b.life-=dt;
   for(const m of g.mobs){
     if(!canHit(m)||Math.abs(b.x-m.x)>m.r+4||distance(b,m)>m.r+4||b.hits.includes(m))continue;
     if(b.needle)m.stitches=Math.min(8,m.stitches+1);
     hit(m,b.needle||b.damage||2,b.needle?'thread':'gear',b.source);
     if(b.shatter&&!b.hits.length)spray(m,Math.atan2(b.dy,b.dx),4,PI,{damage:b.damage*.7,fragment:true,lift:b.lift,source:b.source});
     displace(m,Math.atan2(b.dy,b.dx),b.needle||b.turret?2:5);
     b.hits.push(m);
     const extra=b.hits.length-(b.pierce||0)-(b.shatter?2:0);
     if(b.fragment||(b.turret?extra>0:!canPierce(extra))){b.life=0;break}
   }
 }
 g.shots=g.shots.filter(b=>b.life>0);
}
function tick(dt){
 const g=game;
 g.area=1+passiveRate('area');g.duration=1+passiveRate('duration');
 g.t+=dt;
 if(!g.endless&&!g.victory&&(g.t>=LIMIT-1e-7||g.boss&&g.t>=g.deadline-1e-7)){g.t=g.boss?g.deadline:LIMIT;refresh();finish(false);return}
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let dx=held('d','arrowright')-held('a','arrowleft'),dy=held('s','arrowdown')-held('w','arrowup');
 if(stick){dx=stick.dx/32;dy=stick.dy/32}
 market?.updateLayout(g,W,H);
 let speed=hypot(dx,dy);
 if(speed>.08){
   const heading=Math.atan2(dy,dx),delta=heading-g.face;
   const turn=g.walk?Math.atan2(Math.sin(delta),Math.cos(delta))/dt:0;
   g.turn+=(Math.max(-1.5,Math.min(1.5,turn))-g.turn)*Math.min(1,dt*6);
   g.velocity=Math.min(1,speed)*154*movementScale();
   const fromX=g.x,fromY=g.y;
   g.x+=dx/speed*g.velocity*dt;g.y+=dy/speed*g.velocity*dt;
   if(market?.resolve(g.shops,g,market.PLAYER_R))g.velocity=hypot(g.x-fromX,g.y-fromY)/dt;
   g.walk=g.velocity>1?g.walk+dt*12:0;g.face=heading;
   if(g.moveHint&&g.walk){g.moveHint=false;$('moveHint').hidden=true}
 }else g.walk=g.velocity=g.turn=0;
 g.spawn-=dt;g.fire-=dt;g.shot-=dt;g.immune-=dt;
 if(!g.victory)combatStep(g,dt);
 else if(g.firearm)trackFirearm(g,null,dt);
 if(state!=='play')return;
 pickups(dt);
 collectStars(g,dt);
 for(const p of g.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
 g.parts=g.parts.filter(p=>p.life>0);g.effects=g.effects.filter(p=>(p.life-=dt)>0);
 if(g.victory){
   if(g.t>=g.victory.end-1e-7){finish(true);return}
 }else if(g.evolutionBoxes)offerEvolution();
 else if(g.xp>=g.need&&g.t>=g.nextLevel){g.nextLevel=g.t+5;levelUp()}
 refresh();
}
function combatStep(g,dt){
 tickSurvival(g);
 if(skillLab)skillLab.wave(g);
 else waves(dt);
 if(state!=='play')return;
 if(g.districtEvent)stepDistrictEvent(g,dt);
 if(g.district.art===8)stepDeckFire(g);
 for(let i=0;i<g.mobs.length;i++){
   const m=g.mobs[i];
   if(m.hp<=0)continue;
   enemyStep(m,dt);
   if(m.arriving>0||m.dash>0||m.wind>0||!canHit(m)||m.formation||stoppedByClock(g,m))continue;
   for(let j=0;j<i;j++){
     const o=g.mobs[j],x=m.x-o.x,y=m.y-o.y,r=(m.r+o.r)*.78;
     if(Math.abs(x)>r||Math.abs(y)>r||o.dash>0||o.wind>0||o.arriving>0)continue;
     const len=hypot(x,y)||.01;
     if(len<r&&canHit(o)&&!stoppedByClock(g,o)){
       const push=(r-len)*.23/len;
       if(m.kind!=='boss'&&!m.anchored){m.x+=x*push;m.y+=y*push}
       if(o.kind!=='boss'&&!o.anchored&&!o.formation){o.x-=x*push;o.y-=y*push}
     }
   }
 }
 // Separation and knockback can also move monsters against a counter.
 if(market)for(const m of g.mobs)market.resolve(g.shops,m);
 hazards(dt);
 if(!g.hp){refresh();finish(false);return}
 support(dt);
 updateCombo(g);
 if(g.sewing)advanceCut(g);
 const target=g.primary!==g.hero?(g.fire<=0&&starterTarget(g)):
   g.sewing?(g.fire<=0&&nearest(g,scissorsReach(g),true)):nearest(g,215*g.mods[g.primary].area);
 if(g.firearm)trackFirearm(g,target,dt);
 if(target&&g.fire<=0)witchFire(target);
 if(g.casts.length)advanceStarters(g,dt);
 witchSkills(dt);
 machinery(dt);
 moveShots(dt);
 g.mobs=g.mobs.filter(m=>m.hp>0);
 if(g.specialists.length)g.specialists=g.specialists.filter(m=>m.hp>0);
 if(g.boss?.hp<=0)beatBoss();
}
function collectStars(g,dt){
 let collected=0;
 for(const s of g.stars){
   s.age+=dt;const d=distance(s,g)||1;
   if(d<88+g.pull||g.magnetUntil>g.t)s.pull=true;
   if(s.pull){s.x+=(g.x-s.x)/d*Math.min(d/dt,g.magnetUntil>g.t?Math.max(560,d*5):365)*dt;s.y+=(g.y-s.y)/d*Math.min(d/dt,g.magnetUntil>g.t?Math.max(560,d*5):365)*dt}
   if(d<15){collected+=s.value;s.gone=true}
 }
 if(collected){
   // Hundredths keep a single star and a magnet sweep worth the same per pickup.
   g.xp=(Math.round(g.xp*100)+collected*XP_PERCENT)/100;
   g.stars=g.stars.filter(s=>!s.gone);market?.cue(g,'xp');sfx('xp');
 }
}
const street=document.createElement('canvas');
street.width=market?market.BLOCK*2:1024;
street.height=market?market.ROW*4:1024;
function makeStreet(c){
 if(market)return market.paintRoad(c,game?.district.art||0);
 c.fillStyle='#23384b';c.fillRect(0,0,1024,1024);
 c.globalAlpha=.13;c.drawImage(img.street,0,0,1024,1024);c.globalAlpha=1;
 for(let y=0;y<1024;y+=64)for(let x=0;x<1024;x+=128){
   c.fillStyle='rgba(4,13,28,'+(.1+rand()*.13)+')';c.fillRect(x,y,127,63);
   c.fillStyle='#8eb5ca18';c.fillRect(x,y,126,1);
   c.fillStyle='#03153340';c.fillRect(x,y+62,128,2);c.fillRect(x+126,y,2,62);
 }
 c.fillStyle='#07142659';c.fillRect(176,0,672,1024);
 for(const x of [164,846]){
   c.fillStyle='#101e2e';c.fillRect(x-9,0,24,1024);
   for(let y=0;y<1024;y+=96){
     c.fillStyle=y%192?'#687584':'#af8a52';c.fillRect(x-8,y,22,88);
     c.fillStyle='#11223877';c.fillRect(x-8,y,22,88);
   }
 }
 c.fillStyle='#c19e5f77';
 for(const x of [498,518])c.fillRect(x,0,6,1024);
 for(let x=208;x<836;x+=72){
   c.fillStyle='#b4cada33';c.fillRect(x,730,42,160);
 }
 for(let y of [700,910])c.fillRect(204,y,616,7);
 for(let x of [210,755])for(let y of [170,570]){
   c.fillStyle='#405263';c.fillRect(x,y,62,92);
   c.fillStyle='#111e2c';
   for(let i=0;i<7;i++)c.fillRect(x+5,y+5+i*12,52,8);
 }
 for(let i=0;i<2200;i++){
   c.fillStyle=i%2?'#070d1c45':'#c7c8b61b';c.fillRect(rand()*1024,rand()*1024,rand()*12,rand()*4);
 }
 for(let i=0;i<65;i++){
   c.save();c.translate(rand()*1024,rand()*1024);c.rotate(rand()*TAU);
   c.fillStyle=i%3?'#d6905666':'#b8ad8299';c.beginPath();c.ellipse(0,0,7,3,0,0,TAU);c.fill();c.restore();
 }
 for(let x of [42,976]){
   let y=x===42?270:860;
   const grad=c.createRadialGradient(x,y,0,x,y,220);
   grad.addColorStop(0,x===42?'#27cccc3b':'#ffac5e3b');grad.addColorStop(1,'#00000000');
   c.fillStyle=grad;c.fillRect(x-220,y-220,440,440);
 }
}
function circle(x,y,r,fill,stroke,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function shadow(o,r){
 if(market)return market.shadow(ctx,o,r);
 ctx.fillStyle='#030a16aa';ctx.beginPath();ctx.ellipse(o.x,o.y+r*.47,r,.41*r,0,0,TAU);ctx.fill();
}
function direction(a){return (Math.round(a*8/TAU)+8)%8}
function sprite(sheet,frame,o,size,a,offset=0){
 const cell=sheet.naturalHeight/8;
 if(market)return market.sprite(ctx,sheet,frame,cell,direction(a),o,size,offset);
 ctx.drawImage(sheet,frame*cell,direction(a)*cell,cell,cell,o.x-size/2,o.y+offset-size/2,size,size);
}
function meleeLayer(g,key,frame,facing,offset){
 const rect=meleeFrames[key][frame][direction(facing)];
 const ratio=(g.hero==='gear'?127/2.38:141/2.65)/poseScale;
 if(market)return market.playerPart(ctx,img[key],g,rect,ratio,offset,key==='strides');
 const [x,y,w,h,l,t]=rect;
 ctx.drawImage(img[key],x,y,w,h,g.x+l*ratio,g.y+t*ratio+offset,w*ratio,h*ratio);
}
function attackPose(g){
 if(g.victory)return null;
 if(g.primary==='cutter'){
   const p=g.toolSwing;
   return p&&p.path===g.evolved.cutter&&g.t<p.until?p:null;
 }
 const p=g.rendSwing;
 return g.sewing?.swing||(p&&g.t-p.start<p.duration?p:null);
}
function toolFrame(swing,age){
 // The bite closes on frame 4. The grinder and saw loop through repeated hits.
 if(swing.path)return Math.floor(age/swing.period%1*10);
 const close=.08;
 return age<close?Math.floor(4*age/close):4+Math.min(5,Math.floor(6*(age-close)/(swing.period-close)));
}
function drawWitch(g,walkFrame){
 const offset=-25+Math.sin(g.t*4)*.9;
 const tool=g.primary==='cutter',path=g.evolved.cutter;
 const module=path==='haste'?1:path==='power'?2:0;
 const swing=attackPose(g);
 if(!swing){
   if(tool)return meleeLayer(g,'toolwalk',module*9+walkFrame,g.face,offset);
   if(g.evolved.thread==='haste')return sprite(img.minjicut,walkFrame,g,141*3.8/2.65,g.face,offset);
   return sprite(img[g.kit.sheet],walkFrame,g,g.hero==='gear'?127:141,g.face,offset);
 }
 // Feet follow the existing locomotion clock, even across chained attacks.
 // Backpedal when facing a target behind the direction of travel.
 if(g.walk){
   const back=Math.cos(g.face-swing.aim)<-.5;
   const step=walkFrame-1;
   meleeLayer(g,'strides',(tool?0:8)+(back?(8-step)%8:step),g.face+(back?PI:0),offset);
 }
 const age=Math.max(0,g.t-swing.start);
 if(tool){
   return meleeLayer(g,g.walk?'toolmove':'toolhit',module*10+toolFrame(swing,age),swing.aim,offset);
 }
 const first=swing.dual?(swing.side<0?7:13):0,count=swing.dual?6:7;
 const frame=first+Math.min(count-1,Math.floor(age*count/swing.duration));
 if(g.walk)return meleeLayer(g,'snipmove',frame,swing.aim,offset);
 sprite(img.minjicut,frame+9,g,141*3.8/2.65,swing.aim,offset);
}
function star(s,t){
 if(market)return market.spark(ctx,s,t,game);
 ctx.save();ctx.translate(s.x,s.y+Math.sin(t*4+s.x)*2);
 const color=s.value>1?'#ffc265':'#5bf7ed';
 circle(0,0,10,color+'22');circle(0,0,6,color+'44');
 ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<8;i++){
   const r=i%2?2.6:7;ctx.lineTo(Math.cos(i*PI/4)*r,Math.sin(i*PI/4)*r)
 }
 ctx.closePath();ctx.fill();circle(0,0,2,'#fff');ctx.restore();
}
const HEAL_TIME=.85;
function drawHealing(g,x,y){
 const age=g.t-g.healing.start;
 const rise=market?.reduceMotion?0:18*(1-(1-age/HEAL_TIME)**2);
 const label='+'+Math.max(.1,Math.round(g.healing.amount*10)/10);
 ctx.save();
 ctx.translate(x,y-78-rise);
 ctx.globalAlpha=Math.min(1,(HEAL_TIME-age)/.26);
 ctx.font='900 22px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.lineWidth=5;ctx.strokeStyle='#06251a';ctx.fillStyle='#80ff94';
 ctx.strokeText(label,0,0);ctx.fillText(label,0,0);
 ctx.restore();
}
function drawAllyFloor(g,alpha){
 if(!alpha)return;
 ctx.save();ctx.globalAlpha=alpha;
 for(const p of g.marks){
   if(market){market.aim(ctx,p,market.reduceMotion);continue}
   circle(p.x,p.y,57,'#ffa54e14','#ffbc6d',1.2);
   circle(p.x,p.y,Math.max(3,Math.min(54,p.life*116)),null,'#ffbf8188',2);
   if(p.life<.2){ctx.fillStyle='#ffdc7a';ctx.fillRect(p.x-2,p.y-p.life*850-28,4,28)}
 }
 terrainFX(g);
 for(const o of g.guns)if(o.fort){
   const r=fortRadius(o);
   if(market)market.spellFloor(ctx,o,'fort',r,g.t,market.reduceMotion);
   else circle(o.x,o.y,r,'#71fbff0c','#8ffde781',1);
 }
 for(const cast of g.comboCasts)drawCombo(cast);
 if(!g.victory)market?.magic(ctx,g,market.reduceMotion);
 if(!g.victory&&g.casts.length)drawStarters(g);
 if(g.flasks.length)market?.flaskGround(ctx,g,market.reduceMotion);
 ctx.restore();
}
function draw(){
 const g=game;if(!g||ctx.isContextLost?.())return;
 market?.updateLayout(g,W,H);
 const cx=W/2,cy=H*HERO_Y;
 if(g.healing&&g.t-g.healing.start>=HEAL_TIME)g.healing=null;
 const age=g.t-g.shakeAt;
 const shake=age>=0&&age<.15?2.2*(1-age/.15)**2:0;
 const ox=cx-g.x+Math.sin(age*67)*shake*.65;
 const oy=cy-g.y+Math.cos(age*83)*shake;
 // The fallback tile may itself be blank during a GPU reset. Never rely on
 // drawImage to clear last frame's projectiles, even at fractional desktop DPI.
 ctx.resetTransform();
 const ally=1-battleFX.transparency/100;
 if(market?.active)market.render(g,W,H,ox,oy,scale,ally);
 if(market?.active)ctx.clearRect(0,0,field.width,field.height);
 else{
   ctx.fillStyle='#23384b';
   ctx.fillRect(0,0,field.width,field.height);
 }
 ctx.setTransform(scale,0,0,scale,0,0);
 ctx.save();ctx.translate(ox,oy);
 if(market&&!market.active){
   if(g.district.scenery&&!g.scenery)g.scenery=battleImage(g.district.scenery);
   market.flatStreet(ctx,g,street,W,H,ox,oy,g.scenery);
 }
 else if(!market){
   for(let x=Math.floor(-ox/512)*512;x<W-ox;x+=512)
     for(let y=Math.floor(-oy/512)*512;y<H-oy;y+=512)ctx.drawImage(street,x,y,512.1,512.1);
 }
 drawDistrictGround(g,ox,oy);
 const event=g.districtEvent;
 const dangerNear=market?.nearThreat(g)||event?.kind==='train'||event?.kind==='furnace'&&!event.active||
   g.warps.some(p=>Math.abs(p.x-g.x)<W/2+patrolSkills.warper.radius&&Math.abs(p.y-g.y)<H*.54+patrolSkills.warper.radius);
 drawAllyFloor(g,ally*(dangerNear?.54:1));
 if(g.districtEvent)drawDistrictEvent(g);
 // The healing boundary still matters when allied attacks are hidden.
 if(!g.victory)drawCenser(g);
 if(g.specialists.length||g.warps.length)drawPatrolFloor(g);
 market?.threatFloor(ctx,g,ENEMY_MINE,STEAM,market.reduceMotion);
 ctx.globalAlpha=ally;
 if(ally&&g.mines.length)market?.drawBarrels(ctx,g,img.mechanics,market.active,market.reduceMotion);
 ctx.globalAlpha=1;
 for(const s of g.stars)if(Math.abs(s.x-g.x)<W*.5+15&&Math.abs(s.y-g.y)<H*.55+15)star(s,g.t);
 ctx.globalAlpha=ally;
 if(ally)for(const o of g.guns){
   shadow(o,19);circle(o.x,o.y+6,19,'#71fbff11','#8ffde7aa');
   sprite(img.turret,0,o,o.drone?40:54+fortGrowth(o)*5,o.aim,o.drone?-13:-5);
 }
 ctx.globalAlpha=1;
 for(const m of g.mobs){
   if(m===g.elite)continue;
   if(Math.abs(m.x-g.x)>W*.5+90||Math.abs(m.y-g.y)>H*.56+100)continue;
   drawEnemy(m,g);
 }
 if(g.elite)drawEnemy(g.elite,g);
 if(g.specialists.length)drawPatrolSigns(g);
 if(ally&&!g.victory&&g.primary==='focus'){
   for(const p of g.casts)if(!p.path)drawFocusBeam(p,ally*(dangerNear?.54:1));
 }
 if(ally&&g.machine)drawMachine(g,ally*(dangerNear?.64:1));
 if(ally&&g.doll){
   ctx.globalAlpha=ally;market?.drawDoll(ctx,g.doll,img.mechanics,market.active,market.reduceMotion);ctx.globalAlpha=1;
 }
 for(const p of g.drops)if(Math.abs(p.x-g.x)<W*.5+20&&Math.abs(p.y-g.y)<H*.54+20)drawLoot(p,g.t);
 if(market){
   ctx.save();
   const strength=dangerNear?.72:1;
   ctx.globalAlpha=strength*ally;
   market.projectiles(ctx,g,market.reduceMotion);
   ctx.globalAlpha=strength;
   market.foreground(ctx,g,ally,market.reduceMotion);
   ctx.restore();
   // Keep the moving blades above overlapping hit sparks but below enemy tells.
   if(ally&&g.tailor)market.drawTailor(ctx,g.tailor,market.reduceMotion,ally*(dangerNear?.64:1));
   if(battleFX.damage)market.drawDamage(ctx,g,market.reduceMotion,ox,oy,W,dangerNear);
   market.drawWindups(ctx,g,market.reduceMotion);
   if(g.lobs.length)drawLobs(g);
 }else drawBasicEffects(g,ally);
 // The weapon uses world coordinates independently of the witch's sprite scale.
 const gunInFront=g.firearm&&g.firearm.y>g.y+9;
 if(g.firearm&&!gunInFront)market?.drawFirearm(ctx,g,img.mechanics,market.active,market.reduceMotion,ally);
 ctx.save();ctx.translate(g.x,g.y);ctx.scale(HERO_SCALE,HERO_SCALE);ctx.translate(-g.x,-g.y);
 shadow(g,20);
 if(market)market.playerSeal(ctx,g,market.reduceMotion);
 else circle(g.x,g.y+8,20,'#6ee4ec1f','#6fe5e580',1);
 if(g.immune>0){
   circle(g.x,g.y,29,'#ff766615','#ffbeb0',1.5);
   if(!market?.reduceMotion)ctx.globalAlpha=.92+.08*Math.cos(g.immune*24);
 }
 const frame=g.walk?1+Math.floor(g.walk)%8:0;
 if(ally){
   ctx.save();ctx.globalAlpha*=ally;
   drawSurvival(g,frame);
   ctx.restore();
 }
 drawWitch(g,frame);
 ctx.globalAlpha=1;
 ctx.restore();
 if(gunInFront)market?.drawFirearm(ctx,g,img.mechanics,market.active,market.reduceMotion,ally);
 if(ally&&g.flasks.length){
   ctx.globalAlpha=ally;market?.drawFlasks(ctx,g,market.active,market.reduceMotion);ctx.globalAlpha=1;
 }
 if(market?.active&&!market.reduceMotion)market.air(ctx,g,W,H,ox,oy);
 danger(g);
 ctx.restore();
 const vignette=ctx.createRadialGradient(cx,cy,W*.3,cx,cy,H*.63);
 const pain=1-(g.t-g.hurtAt)/.35;
 vignette.addColorStop(0,'#07122200');
 vignette.addColorStop(1,pain>0?'rgba(205,42,57,'+(.25+.55*pain)+')':market?.active?'#03091666':'#03091699');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
 if(g.healing)drawHealing(g,g.x+ox,g.y+oy);
 drawSurvivalName(g,cx,cy);
 drawChestArrows(g);
 if(stick){
   const box=field.getBoundingClientRect(),unit=W/box.width,x=(stick.x-box.left)*unit,y=(stick.y-box.top)*unit;
   circle(x,y,46*unit,'#a8ecff14','#daffff77',1.4);
   circle(x+stick.dx*unit,y+stick.dy*unit,17*unit,'#c6f9fc88','#ffffffc9');
 }
}
function drawBasicEffects(g,ally){
 ctx.globalAlpha=ally;
 for(const b of g.shots){
   ctx.lineCap='round';ctx.strokeStyle=b.needle?'#ff99d9':b.turret?'#90f5ff':'#ffcc7a';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.dx*11,b.y-b.dy*11);ctx.stroke();circle(b.x,b.y,2,'#fff5ce');
 }
 for(const p of g.effects){
   ctx.globalAlpha=ally*p.life/.35;
   circle(p.x,p.y,66-p.life*122,'#ff9c3e77','#ffe4ac',3);
   circle(p.x,p.y,42-p.life*92,'#ffcf7399');ctx.globalAlpha=1;
 }
 for(const p of g.parts){
   ctx.fillStyle=p.color;ctx.globalAlpha=(p.keepVisible?1:ally)*Math.min(1,p.life*6);ctx.fillRect(p.x,p.y,3,3)
 }
 ctx.globalAlpha=1;
}
function loop(now){
 if(state==='play'){
   bank+=Math.min(.15,Math.max(0,(now-last)/1000))*(game.victory?1:game.speedFactor);
   // Fast monitors may request several frames for the very same simulation tick.
   const step=1/60;
   if(bank+1e-9>=step){
     while(bank+1e-9>=step&&state==='play'){bank=Math.max(0,bank-step);tick(step)}
     draw();
   }
 }
 last=now;requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
