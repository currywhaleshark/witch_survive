'use strict';
// Keep the existing save key so a previous purse and engraving ranks survive.
const SAVE_KEY='nightMarket.engraving.v1';
// Key, name, effect, tile in engravings.webp, step, unit, starting value (before engraving).
const engravings=[
 ['power','마력','공격 피해',0,10,'%'],
 ['life','생명','최대 체력',1,12,''],
 ['guard','수호','받는 피해',2,-5,'%'],
 ['speed','속사','공격 간격',3,-4,'%'],
 ['pull','인력','수집 반경',4,12,''],
 ['reroll','재추첨','한 판에',5,1,'회',2],
 ['banish','봉인','새 기술 제외',6,1,'회']
];
const prices=[18,42,85,145,225];
const profile={coins:0};
let saved=true;
function readProfile(){
 let data;
 try{data=skillLab?{}:JSON.parse(localStorage.getItem(SAVE_KEY)||'{}');saved=true}catch{saved=false}
 const amount=key=>Number.isSafeInteger(data?.[key])&&data[key]>=0?data[key]:0;
 profile.coins=amount('coins');
 for(const [key] of engravings)profile[key]=Math.min(prices.length,amount(key));
 readCampaign(data?.campaign);
 // Older builds saved the campaign on dispatch, before the first pickup.
 profile.dispatched=typeof data?.dispatched==='boolean'?data.dispatched:
   !!data?.campaign||profile.coins>0||engravings.some(([key])=>profile[key]>0);
}
function saveProfile(){
 if(skillLab)return;
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(profile));saved=true}catch{saved=false}
 $('wallet').textContent=profile.coins;
}
function coinPayout(g,n){
 // Carry fractional bonuses between pickups, including single coins.
 return Math.floor((n*(100+g.coinBonus)+g.coinCarry)/100);
}
function bankCoins(n){
 const g=game,paid=coinPayout(g,n);
 g.coinCarry=(g.coinCarry+n*g.coinBonus)%100;
 g.coins+=paid;profile.coins+=paid;saveProfile();
 return paid;
}
function mareLine(purchased){
 const remaining=engravings.filter(([key])=>profile[key]<prices.length);
 if(!remaining.length)return '됐다, 마지막 칸까지 다 찍었다. 이젠 너희 넷 다 무사히 돌아오기만 해.';
 if(!purchased){
   const needed=Math.min(...remaining.map(([key])=>prices[profile[key]]))-profile.coins;
   if(needed>0)return '각인전이 '+needed+'개 모자라네. 율무차나 한 잔 하고 가라. 특별 봉사반은 공짜야.';
   return '뭐 하러 넷이 다 줄을 서냐? 도장 한 번이면 다음 당직부터 다 같이 쓸 수 있어.';
 }
 const [key,name,,,,,base=0]=purchased,rank=profile[key];
 if(rank===prices.length)return name+' 각인은 여기까지야. 빈칸이 있어야 나도 도장을 더 찍어 주지.';
 const remarks={
   power:'힘 좀 붙었다고 혼자 앞장서진 마라.',
   life:'체력 좀 늘었다고 밤새울 생각은 말고.',
   guard:'그래도 바닥이 번쩍이면 일단 피해라.',
   speed:'내 도장 찍는 손도 좀 빨라지면 좋겠네.',
   pull:'이제 별이랑 각인전 줍겠다고 멀리 갈 일은 좀 줄겠네.',
   reroll:'영 마음에 안 들면 다시 골라. 한 판에 '+(base+rank)+'번이야.',
   banish:'안 배울 기술은 미리 줄 그어 둬. 두 번 들춰 보지 말고.'
 };
 return name+' '+rank+'단계, 찍었다. '+remarks[key];
}
function shop(){
 const desk=openOffice('mare',mareLine());
 const cards=engravings.map(entry=>{
   const [key,name,,tile]=entry;
   const buy=press(desk,'engraving bookPage','',()=>{
     const price=prices[profile[key]];
     if(state!=='office'||!desk.contains(buy)||price==null||profile.coins<price)return;
     profile.coins-=price;profile[key]++;saveProfile();wakeAudio();sfx('engrave');
     if(!saved&&!desk.querySelector('.notice'))ui(desk,'p','notice','저장 불가 · 이 창에서만 유지');
     $('balance').textContent=profile.coins;
     $('speech').textContent=mareLine(entry);
     showClerk('mare','stamp');
     refresh(key);
   });
   buy.dataset.key=key;
   buy.onkeydown=e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()};
   const art=ui(buy,'canvas'),size=img.engravings.naturalHeight;
   art.width=art.height=size;
   paintTile(art,img.engravings,tile*size,0,size,size);
   const info=ui(buy,'span','engravingInfo');
   const line=ui(info,'b','',name);
   const ranks=ui(line,'span','ranks');
   for(const _ of prices)ui(ranks,'i');
   const effect=ui(info,'small'),cost=ui(buy,'span','price');
   return {entry,buy,ranks,effect,cost};
 });
 // Keep the controls mounted while the new balance changes affordability across the book.
 function refresh(purchased){
   for(const {entry,buy,ranks,effect,cost} of cards){
     const [key,name,label,,step,unit,base=0]=entry;
     const rank=profile[key],price=prices[rank],max=price==null;
     const value=n=>{
       const v=base+n*step;
       return (v<0?'−':step>0&&unit!=='회'?'+':'')+Math.abs(v)+unit;
     };
     buy.disabled=max||profile.coins<price;
     buy.classList.toggle('complete',max);
     buy.classList.toggle('justBought',key===purchased);
     for(const [i,dot] of [...ranks.children].entries()){
       dot.classList.toggle('lit',i<rank);
       dot.classList.toggle('fresh',key===purchased&&i===rank-1);
     }
     effect.replaceChildren();
     if(key==='speed')ui(effect,'span','basicAttack','기본 ');
     effect.append(label+' '+value(rank));
     if(!max)ui(effect,'strong','',' → '+value(rank+1));
     cost.replaceChildren();
     if(max){
       ui(cost,'i','seal');cost.append('최대');
     }else{
       ui(cost,'span','money',price);
       if(buy.disabled&&profile.coins)ui(cost,'small','',(price-profile.coins)+' 부족');
     }
     const status=max?'최대 단계':'각인전 '+price+'개'+(buy.disabled?', '+(price-profile.coins)+'개 부족':'');
     buy.setAttribute('aria-label',name+' '+rank+'단계, '+effect.textContent+', '+status);
   }
 }
 refresh();
}
function home(){game=null;switchTo('title');selectWitch(selected);$('wallet').textContent=profile.coins}
function runBonuses(){
 const gear=equipment(selected),kit=witches[selected];
 const maxHP=kit.health+profile.life*12+gear.outfit;
 const c=profile.campaign,route=c.route,modes=validModes(c,route);
 const district=combatDistrict(route,modes,0,c.hardLevels[route]);
 return {route,district,bosses:districtBosses[route],reinforce:regionalSkills[district.squad?.[0]]?14:32,gear,mods:skillMods(profile.campaign.sockets),
   modes,endless:modes.includes('endless'),speedFactor:modes.includes('fast')?2:1,
   coinBonus:district.coinBonus,coinCarry:0,roundStart:0,laps:0,
   hp:maxHP,maxHP,coins:0,boxes:0,cleared:0,power:1+profile.power*.10+gear.medium/100,
   guard:(kit.guard||0)+profile.guard*.05+gear.brooch/100,tempo:1/(1+gear.gloves/100),
   cooldown:1-profile.speed*.04,pull:(kit.pull||0)+profile.pull*12+gear.head,nextCoin:4,
   statusPeriods:{},slowUntil:0,bleedUntil:0,treasureUntil:0,magnetUntil:0,boss:null,victory:null};
}
function showChestReward(row,{type,ranks,coins}){
 row.replaceChildren();
 const source=ui(row,'span','chestSource');
 if(market){
   const art=market.chestArt(type);
   // The HUD owns the cached sprite. Simultaneous pickups need independent copies in the book.
   const icon=row===$('treasure')?art:art.cloneNode();
   if(icon!==art)paintArt(icon,c=>c.drawImage(market.chestArt(type),0,0));
   source.append(icon);
 }
 const title=type==='royal'?'보스 상자':'정예 상자';
 source.append(title);
 const label=[title];
 const rewards=ui(row,'div','chestRewards');
 for(const {id,from,to} of ranks){
   // A later evolution choice must not rename the base skill that received these ranks.
   const name=(weaponBook[id]||passiveBook[id])[0];
   const gain=ui(rewards,'b',passiveBook[id]?'boon':'arm');
   gain.append(skillIcon(id,null),name+' ');
   const change=ui(gain,'span','rankChange',from+' → ');
   ui(change,'strong','',to);
   label.push(name+' '+from+'레벨에서 '+to+'레벨');
 }
 if(coins){
   ui(rewards,'span','money','각인전 +'+coins);
   label.push('각인전 '+coins+'개');
 }
 if(row!==$('treasure'))row.setAttribute('role','group');
 row.setAttribute('aria-label',label.join(', '));
}
function openBox(p){
 const g=game,royal=p.type==='royal',levels={};
 if(p.final&&g.victory){
   g.victory.collected=true;
   g.victory.end=Math.min(g.victory.end,g.t+1);
 }
 g.boxes++;
 // Prefer two different skills. A single remaining skill can take both ranks.
 let left=royal?2:1;
 while(!p.final&&left){
   const pool=[...g.weapons,...g.passives].filter(id=>g.upgrade[id]<(weaponBook[id]?WEAPON_MAX:PASSIVE_MAX));
   if(!pool.length)break;
   const id=randomFrom(pool.length>1?pool.filter(key=>!levels[key]):pool);
   upgradeSkill(id);
   levels[id]=(levels[id]||0)+1;
   left--;
 }
 const base=royal?[0,12,25][left]:left?6+Math.floor(rand()*6):0;
 const coins=base?bankCoins(base):0;
 // Snapshot the ranks before another chest in the same frame can change them.
 const ranks=Object.entries(levels).map(([id,n])=>({id,from:g.upgrade[id]-n,to:g.upgrade[id]}));
 const reward={type:p.type,ranks,coins};
 showChestReward($('treasure'),reward);
 g.treasureUntil=g.t+2.9;
 market?.cue(g,p.type);
 burst(p,'#ffdc63',22,true);sfx(royal?'royal':'box');
 if(!g.victory&&!p.final&&evolutionOptions().length)g.evolutionGains.push(reward);
}
function drawPrize(p,t){
 const coin=p.type==='coin';
 if(market?.reduceMotion)t=0;
 ctx.save();ctx.translate(p.x,p.y-5+Math.sin(t*4+p.x)*2);
 if(coin){
   circle(0,0,13,'#ffc14d31');
   circle(0,0,9,'#5c350e','#ffe17c',1.5);
   ctx.drawImage(img.coinDrop,-11,-11,22,22);
 }else if(market){
   const size=p.type==='elite' ? .92 : 1;
   ctx.scale(size,size);
   ctx.drawImage(market.chestArt(p.type),-34,-33,68,58);
   const glint=.5+.5*Math.sin(t*4);
   market.glint(ctx,0,-2,3.4+2*glint,.7);
   market.glint(ctx,-16,-17,7*glint,.9);
   market.glint(ctx,18,14,6*(1-glint),.86);
 }else{
   ctx.fillStyle='#23627c';ctx.fillRect(-15,-11,30,23);
   ctx.strokeStyle='#f3c269';ctx.lineWidth=2;ctx.strokeRect(-15,-11,30,23);
   segment(-15,-2,15,-2,'#f3c269',3);circle(0,0,4,'#3e2830','#f3c269',2);
 }
 ctx.restore();
}
// Project onto the visible field from the witch's feet, below the HUD.
function chestArrows(g,top,bottom,status=null){
 const inset=28,cx=W/2,cy=H*HERO_Y,w=W-2*inset,h=bottom-top-2*inset;
 const arrows=[];
 // Walk along the perimeter when several chests lie in the same direction.
 function edge(s){
   const length=2*(w+h);
   s=(s%length+length)%length;
   const x=inset,y=top+inset;
   if(s<w)return {x:x+s,y};
   if(s<w+h)return {x:x+w,y:y+s-w};
   if(s<2*w+h)return {x:x+2*w+h-s,y:y+h};
   return {x,y:y+length-s};
 }
 function crowded(pos){
   // A wave banner on a short screen can bring the top edge down to the witch.
   return status&&pos.x<status.right+26&&pos.y<status.bottom+26||
     Math.abs(pos.x-cx)<40&&Math.abs(pos.y-cy)<58||arrows.some(a=>distance(a,pos)<39);
 }
 for(const p of g.drops){
   if(p.type!=='elite'&&p.type!=='royal')continue;
   const dx=p.x-g.x,dy=p.y-g.y;
   if(Math.abs(dx)<=cx&&cy+dy>=top&&cy+dy<=bottom)continue;
   const tx=(cx-inset)/Math.abs(dx);
   const ty=(dy<0?cy-top-inset:bottom-inset-cy)/Math.abs(dy);
   const t=Math.min(tx,ty),x=cx+dx*t-inset,y=cy+dy*t-top-inset;
   const s=tx<ty?(dx>0?w+y:2*(w+h)-y):(dy>0?2*w+h-x:x);
   let pos=edge(s);
   for(let i=1;i<=2*arrows.length+(status?12:4)&&crowded(pos);i++){
     pos=edge(s+42*Math.ceil(i/2)*(i%2?1:-1)*(dx<0?-1:1));
   }
   arrows.push({...pos,type:p.type,a:angle(g,p)});
 }
 return arrows;
}
function drawChestArrows(g){
 if(!g.drops.some(p=>p.type==='elite'||p.type==='royal'))return;
 const unit=W/field.clientWidth;
 const top=($('wave').hidden?$('kitBar'):$('wave')).getBoundingClientRect().bottom*unit;
 const bottom=$('bossBar').hidden?H:$('bossBar').getBoundingClientRect().top*unit;
 const bar=$('statusBar'),status=bar.hidden?null:{
   right:(bar.offsetLeft+bar.offsetWidth)*unit,bottom:bar.getBoundingClientRect().bottom*unit
 };
 for(const p of chestArrows(g,top,bottom,status)){
   const royal=p.type==='royal',color=royal?'#ffbe60':'#e5a4ff';
   ctx.save();ctx.translate(p.x,p.y);
   circle(0,0,16,'#100b1dec','#100b1d',3);
   circle(0,0,15,royal?'#5e1528':'#39205b',color,1.6);
   if(market)ctx.drawImage(market.chestArt(p.type),-15,-12,30,26);
   ctx.rotate(p.a);
   ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(14,-9);ctx.lineTo(17,0);ctx.lineTo(14,9);ctx.closePath();
   ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#160e22';ctx.stroke();
   ctx.fillStyle=color;ctx.fill();ctx.restore();
 }
}
const BOSS_WARNING=5,BOSS_ENTRANCE=1.5;
const bosses=[
 {at:240,name:'환불 불가',sheet:'boss.webp',glow:'#ff4156',hp:1650,size:157,attacks:['can','rush']},
 {at:540,name:'수문지기',sheet:'sluice.webp',glow:'#47d8ff',hp:4050,size:151,attacks:['flood','rush','tide']},
 {at:840,name:'과열 보일러',sheet:'boiler.webp',glow:'#ff6824',hp:6950,size:165,attacks:['fire','rush','steam'],trail:true},
 {at:1140,name:'중앙 환전금고',sheet:'vault.webp',glow:'#ffbc32',hp:12200,size:175,attacks:['gold','vault','rush','goldRing']}
];
// Keep the four hunt times and base HP independent of the local boss mechanics.
const districtBosses=[bosses,...[
 [
   ['건널목 감시자','crossing.webp','#97ef73',158,['crosswalk','lamps','rush']],
   ['무임승차 단속반','turnstile.webp','#6ddfff',163,['barrier','rush','crosswalk']],
   ['고압 셔터','shutter.webp','#ffbd48',162,['shutters','rush','roster']],
   ['길 잃은 문턱','threshold.webp','#bc89ff',180,['maze','shutters','rush','barrier']]
 ],[
   ['공원 벤치 들개','bench.webp','#ffb369',153,['flank','pounce','rush']],
   ['괘도 거미','chart.webp','#e4ffad',155,['weave','webCross','rush']],
   ['철망 선풍기귀','fan.webp','#86ffef',165,['gust','fanBlades','lamps']],
   ['합창하는 교탁','chorus.webp','#ffce75',176,['duet','choralWave','resonance']]
 ],[
   ['수로 익사귀','drowned.webp','#7be9b8',150,['ambush','undertow','rush']],
   ['청동 배수관 골렘','pipejet.webp','#6ccfff',164,['jet','pipeBurst','rush']],
   ['역류하는 배수 펌프','backflow.webp','#53ffe0',168,['surge','tide','jet']],
   ['이름을 기워 입은 파수꾼','warden.webp','#d1a4ff',175,['seamLash','glassRain','clothSweep']]
 ],[
   ['심해 아귀','angler.webp','#71ffdf',154,['lure','rush','buoy']],
   ['가라앉은 닻','anchor.webp','#62bdff',166,['anchor','tide','rush']],
   ['하역 크레인','gantry.webp','#ffb24c',176,['cargo','lure','flood']],
   ['작살잡이','harpoon.webp','#36e8fa',174,['harpoon','tide','rush','anchor']]
 ],[
   ['폭주 지게차','forklift.webp','#ffe344',164,['fork','rush','torch']],
   ['회전 절단기','saw.webp','#f39752',156,['saw','rush','fork']],
   ['끓는 용광로','furnace.webp','#ff541d',172,['slag','fire','steam']],
   ['불벼락 모루','anvil.webp','#ff7e2f',180,['forge','fire','rush','slag'],true]
 ],[
   ['해무 고압선 까마귀','fogcrow.webp','#94deff',154,['wire','shortCircuit','rush']],
   ['해무 저격수','sniper.webp','#9bffea',154,['snipe','crossfire','snipe']],
   ['혼선된 연안 무전기','radio.webp','#fde783',166,['frequency','staticStorm','buoy']],
   ['폭주한 항만 레이더','radar.webp','#8bffbc',180,['scan','broadside','crossfire']]
 ],[
   ['방수격벽 아귀','bulkhead.webp','#ffa686',158,['bulkhead','hatchSlam','rush']],
   ['용접 가스통 굴림귀','gas.webp','#ff8f55',154,['ricochet','ignition','rush']],
   ['선창 유압 프레스','press.webp','#ffbb6e',162,['press','piston','fork']],
   ['청염 보일러 주기관','engine.webp','#63dcff',182,['blueFire','pressure','firebox']]
 ],[
   ['태엽 까마귀 군단','clockcrow.webp','#f3c165',154,['feathers','plumage','rush']],
   ['시계탑 놋쇠 가고일','gargoyle.webp','#c89cff',166,['leap','stoneFall','rush']],
   ['꺼진 청염 가로등지기','lamp.webp','#65d8ff',165,['lampBeam','wisps','dial']],
   ['시계탑 정문 놋쇠 문지기','gate.webp','#ffd474',178,['keyThrust','shieldDrop','gateSweep']]
 ],[
   ['시침 파수꾼','dialguard.webp','#90bfef',164,['hands','rush','dial']],
   ['뒤틀린 천구의','orrery.webp','#9971ff',165,['orbit','hands','flood']],
   ['자정의 집행자','executor.webp','#ef6191',174,['sentence','rush','hands']],
   ['멈춰 버린 진자','pendulum.webp','#e5a0ff',180,['pendulum','orbit','rush','sentence']]
 ]
].map(row=>row.map(([name,sheet,glow,size,attacks,trail],i)=>({
 name,sheet,glow,size,attacks,trail,at:bosses[i].at,hp:bosses[i].hp
})))];
// A single boss sheet and its HUD portrait are enough, including on endless laps.
function prepareBossArt(g,spec){
 if(g.bossArt?.spec===spec)return;
 $('bossPortrait').querySelector('canvas')?.remove();
 g.bossArt={spec,image:battleImage(spec.sheet)};
 if(spec.sheet==='warden.webp')g.bossArt.seam=battleImage('seam.webp');
}
// Keep the usual distance, but don't introduce the boss under the equipment
// row on short screens or push it into the witch when a counter is in the way.
function bossEntryAngle(g,spec,r){
 const top=($('slots').getBoundingClientRect().bottom+4)*W/field.clientWidth;
 for(const a of [-PI/2,-PI/3,-2*PI/3,-PI/4,-3*PI/4,PI/6,5*PI/6,PI/3,2*PI/3,PI/2]){
   const x=r*Math.cos(a),y=r*Math.sin(a);
   if(Math.abs(x)>W/2-65||H*HERO_Y+y-spec.size*.6<top)continue;
   if(!market?.resolve(g.shops,{x:g.x+x,y:g.y+y},BOSS_RADIUS))return a;
 }
 return PI/2;
}
function startBoss(spec){
 const g=game;
 prepareBossArt(g,spec);
 g.bossWarning=g.horde=null;
 g.elite=g.breach=g.vent=g.encirclement=g.districtEvent=null;g.bombs=[];g.cartBlasts=[];g.cans=[];
 g.mobs=g.mobs.filter(m=>m.kind==='mob'&&!m.formation&&!m.anchored).slice(0,12);
 g.specialists=[];g.warps=[];g.lobs=[];
 for(const m of g.mobs)m.hasteUntil=m.shelterUntil=0;
 const radius=Math.min(215,H*.25);
 const boss=g.boss=spawn(bossEntryAngle(g,spec,radius),radius,'boss');
 // Later endless laps share the final base HP, but only the finale gets the district bonus.
 const final=g.bosses.at(-1),base=g.laps?final.hp:spec.hp;
 const hp=Math.round(base*g.district.hp*(spec.at===final.at?g.district.finalBossScale:1));
 Object.assign(boss,{hp,max:hp,spec,cool:1.8,arrived:g.t,followIndex:0,strikes:[]});
 if(spec.sheet==='engine.webp'){
   // Anchor amidships, offset away from a witch already in the centre.
   const d=hypot(g.x,g.y),offset=Math.max(0,138-d);
   Object.assign(boss,{x:d?-g.x/d*offset:0,y:d?-g.y/d*offset:-offset,stationary:true});
 }
 g.deadline=g.endless?Infinity:Math.min(LIMIT,spec.at+90);
 g.banner=0;soundtrack.sync();sfx(['danger','sluice','boiler','vault'][g.cleared]||'danger');
 soundtrack.partner('strong');
}
const VICTORY_SECONDS=5;
function beatBoss(){
 const g=game,b=g.boss;
 g.bossArt=null;
 $('bossPortrait').querySelector('canvas')?.remove();
 g.boss=null;g.deadline=null;g.cleared++;g.cans=[];g.bombs=[];g.cartBlasts=[];applyStatus(g,'immune',Math.max(2,g.immune));
 g.mobs=g.mobs.filter(m=>!m.summoned);
 g.bleedUntil=g.slowUntil=0;
 const box={x:b.x,y:b.y,type:'royal',final:g.cleared===bosses.length};
 g.drops.push(box);
 announce(b.spec.name+' 격파');soundtrack.sync();sfx('bossDown');
 if(box.final&&g.endless){
   clearDistrict(g);
   g.laps++;
   g.district=combatDistrict(g.route,g.modes,g.laps,g.district.hardLevel);
   g.roundStart=g.t;g.districtTurns=0;g.lastPattern=null;
   g.cleared=g.houndIndex=g.ringIndex=g.eliteIndex=g.hordeIndex=0;
   announce('무한 '+(g.laps+1)+'회차 · '+equipRanks[g.prize.rank]+' 장비 획득');
 }else if(box.final){
   // Secure the clear now. The player can still walk to loot before the results.
   g.victory={time:g.t,end:g.t+VICTORY_SECONDS,collected:false};
   clearDistrict(g);
   g.immune=0;
   g.doll=g.machine=g.shear=g.tailor=null;
   if(g.sewing)g.sewing.swing=null;
   for(const list of [g.mobs,g.shots,g.specialShots,g.marks,g.guns,g.mines,g.flasks,
       g.comboCasts,g.fields,g.threads,g.rings,g.zones,g.arcs,g.stormBlades])list.length=0;
   return;
 }else if(g.endless){
   // A long boss fight must not consume the next act's waves.
   g.roundStart=Math.max(g.roundStart,g.t-b.spec.at-60);
 }
 g.restUntil=g.t+6;g.nextBreach=g.restUntil+5;
 for(const k in g.special)g.special[k]=g.restUntil+rand()*5;
}
function bombAt(m,x,y){
 game.bombs.push({x,y,attack:m.attack,damage:enemyAttack(m).ranged,life:ENEMY_MINE.air+ENEMY_MINE.burn,fromX:m.x,fromY:m.y});
}
function aimAtPlayer(m,g,a,d){
 m.lock=a;m.tx=g.x;m.ty=g.y;m.length=d+(m.kind==='boss'?104:83);
}
// Strikes are fixed in world space once marked. The warning and the hit share
// the same capsule, disc or annulus. Delayed hits are owned by this boss only.
const BOSS_LINE_HOLD=.9;
function planBossStrikes(m,rage){
 const origin={x:m.x,y:m.y},target={x:m.tx,y:m.ty},a=m.lock;
 const shift=(p,dir,d)=>({x:p.x+d*Math.cos(dir),y:p.y+d*Math.sin(dir)});
 // The last sweep can still be live when the next pattern begins.
 const strikes=m.strikes,previous=strikes.length;
 function mark(p,r,delay=0,end=null,inner=0,options){
   const at=game.t+m.total+delay;
   const strike={x:p.x,y:p.y,r,end,inner,at,wind:m.total,until:at+(end?BOSS_LINE_HOLD:.24),fired:false,hit:false,...options};
   strikes.push(strike);
   return strike;
 }
 function strip(p,dir,length,r,delay=0){
   mark(shift(p,dir,-length),r,delay,shift(p,dir,length));
 }
 function ray(dir,r,delay=0){
   mark(origin,r,delay,shift(origin,dir,310));
 }
 const side=a+PI/2;
 switch(m.attack){
 case 'crosswalk':
   for(const y of [-102,0,102])strip(shift(target,PI/2,y),0,180,19);
   break;
 case 'barrier':
   strip(target,a,158,20);strip(target,side,158,20);
   break;
 case 'shutters':
   for(let i=-2;i<=2;i++)strip(shift(target,0,i*74),PI/2,175,29,(2-Math.abs(i))*.32);
   break;
 case 'maze':
   for(const n of [-1,0,1]){
     strip(shift(target,0,n*115),PI/2,182,17);
     strip(shift(target,PI/2,n*115),0,182,17,.64);
   }
   break;
 case 'lure':
   for(let i=0;i<4;i++)mark(shift(target,a,58*(i-1)),41,.21*i);
   break;
 case 'anchor':
   mark(origin,19,0,target);strip(target,side,96,22);mark(target,69,.52);
   break;
 case 'cargo':
   for(let row=0;row<3;row++)for(let i=-1;i<=1;i++){
     mark({x:target.x+i*125+(row%2?0:58),y:target.y+(row-1)*100},43,row*.36);
   }
   break;
 case 'harpoon':
   ray(a,16);for(const sign of [-1,1])ray(a+sign*.67,16,.42);
   if(rage)ray(a,16,.84);
   break;
 case 'fork':
   for(const sign of [-1,1])strip(shift(target,side,sign*42),a,177,24);
   break;
 case 'saw':
   mark(origin,116,0,null,63);mark(origin,202,.54,null,145);
   break;
 case 'slag':
   for(let i=0;i<5;i++)mark(shift(target,a+i*PI/2,i===0?0:92),49,.18*i);
   break;
 case 'forge':
   mark(target,60);mark(target,132,.47,null,90);
   if(rage)mark(target,202,.94,null,166);
   break;
 case 'hands':
   for(let i=0;i<4;i++)ray(a+i*PI/2,15);
   for(let i=0;i<4;i++)ray(a+(i+.5)*PI/2,15,.6);
   break;
 case 'orbit':
   for(let i=0;i<6;i++)mark(shift(target,a+i*TAU/6,113),38,i*.16);
   mark(target,61,.8);
   break;
 case 'sentence':
   strip(target,PI/4,182,23);strip(target,-PI/4,182,23);
   strip(target,PI/2,205,31,.62);
   break;
 case 'pendulum':
   for(let i=0;i<5;i++)ray(a+(i-2)*.44,21,i*.23);
   if(rage)ray(a,18,1.25);
   break;
 default:
   planRegionalBoss(game,m,rage,{origin,target,shift,mark,strip,ray});
 }
 if(strikes.length>previous||m.cast)sfx('windup');
}
function resolveBossStrikes(g,b){
 let impact=false;
 for(let i=b.strikes.length-1;i>=0;i--){
   const p=b.strikes[i];
   if(g.t+1e-7>=p.until){b.strikes.splice(i,1);continue}
   if(g.t+1e-7<p.at||p.hit)continue;
   if(!p.fired){p.fired=true;impact=true}
   else if(!p.end)continue; // Discs and rings still hit only on impact.
   if(p.travel)continue; // The moving body deals damage along this preview.
   const d=distance(g,p);
   if(p.end?onAttackLine(g,p,p.tip||p.end,p.r):d>=p.inner&&d<p.r){
     p.hit=true;
     if(hurt(enemyAttack(b).ranged,p)){
       if(p.cold)applyStatus(g,'slow',.8);
       if(p.push)pushAlong(g,angle(p,p.end),p.push);
     }
   }
 }
 if(impact)sfx(['slam','slam','flood','fire','gold'][g.district.art]||'slam');
}
// Build the pattern and play its cue just once, even for a tracking rush.
function preparePattern(m){
 m.rays=[];m.targets=[];m.tint='#ff826c';m.shotSpeed=145;
 if(m.attack==='rush'){
   market?.limitRush(game.shops,m);
   if(m.length>0)sfx(m.kind==='boss'?'windup':'chalk');
 }else if(m.attack==='fuse')sfx('fuse');
 const fan=(count,gap,offset=0)=>{
   for(let i=0;i<count;i++)m.rays.push(m.lock+offset+(i-(count-1)/2)*gap);
 };
 const mines=(count,radius)=>{
   for(let i=0;i<count;i++){
     const a=m.lock+TAU*i/count;
     m.targets.push({x:m.tx+radius*Math.cos(a),y:m.ty+radius*Math.sin(a)});
   }
 };
 const rage=m.hp<m.max/2;
 if(m.kind==='boss')planBossStrikes(m,rage);
 switch(m.attack){
 case 'lamps':m.tint='#9affc9';m.shotSpeed=130;fan(3,.42);break;
 case 'buoy':m.tint='#8cdeff';m.shotSpeed=122;fan(6,TAU/6,Math.PI/6);break;
 case 'cinder':m.targets.push({x:m.x,y:m.y});break;
 case 'torch':m.tint='#ffb153';m.shotSpeed=185;fan(1,0);mines(1,0);break;
 case 'dial':m.tint='#deb2ff';m.shotSpeed=136;fan(4,TAU/4,m.cycle%2?Math.PI/4:0);if(!m.spec)m.cycle++;break;
 case 'can':fan(m.spec?(rage?9:7):1,.26);m.shotSpeed=m.spec?173:133;break;
 case 'fuse':mines(1,0);break;
 case 'plaster':m.tint='#ffeec0';fan(3,.21);break;
 case 'roster':m.tint='#89c2ff';m.shotSpeed=178;fan(3,.31,m.cycle%2?.14:-.14);if(!m.spec)m.cycle++;break;
 case 'scrap':m.tint='#ff9348';m.shotSpeed=176;fan(3,.34);break;
 case 'brass':m.tint='#ffcb46';fan(5,.29);break;
 case 'counter':m.tint='#ffe094';fan(6,.25);m.shotSpeed=176;break;
 case 'flood':m.tint='#56e5ff';fan(rage?16:12,TAU/(rage?16:12));break;
 case 'tide':m.tint='#56e5ff';fan(5,.32);mines(3,96);break;
 case 'fire':m.tint='#ff7450';fan(7,.29);mines(1,0);break;
 case 'steam':mines(1,0);mines(rage?6:4,117);break;
 case 'gold':m.tint='#ffbb41';fan(rage?11:9,.23);m.shotSpeed=193;break;
 case 'vault':m.tint='#ffe26c';fan(5,.43);mines(4,107);break;
 case 'goldRing':m.tint='#ffbb41';fan(18,TAU/18);m.shotSpeed=178;break;
 }
}
const attackCue={scrap:'counter',lamps:'plaster',buoy:'flood',cinder:'vent',torch:'fire',dial:'gold',
 can:'can',plaster:'plaster',roster:'plaster',brass:'counter',counter:'counter',
 flood:'flood',tide:'flood',fire:'fire',steam:'vent',gold:'gold',goldRing:'gold',vault:'slam'};
function firePattern(m){
 if(m.attack==='warp'){
   game.warps.push({x:m.tx,y:m.ty,end:game.t+patrolSkills.warper.duration});
   sfx('clockwork');return;
 }
 const damage=enemyAttack(m).ranged;
 for(const a of m.rays)game.cans.push({x:m.x,y:m.y,a,attack:m.attack,damage,life:3,speed:m.shotSpeed,
   tint:m.attack==='can'?null:m.tint,chill:['flood','tide','roster','dial'].includes(m.attack)});
 for(const p of m.targets)bombAt(m,p.x,p.y);
 if(m.attack==='can'&&m.kind==='boss')sfx('checkout');
 else if(attackCue[m.attack])sfx(attackCue[m.attack]);
 if(m===game.boss&&!m.cast)queueBossFollowup(game,m);
}
