'use strict';
const LIMIT=1200;
const LOW_HEALTH_RATIO=.3;
const BOSS_RADIUS=39;
const STEAM={delay:1.6,blast:55,duration:7.7,radius:48};
const ENEMY_MINE={radius:48,air:.9,burn:2.7};
// Base damage before district and guard modifiers. Shots and mines share ranged damage.
const ENEMY_DAMAGE={
 regular:{contact:10,rush:21,ranged:14},
 elite:{contact:20,rush:25,ranged:18},
 boss:{contact:33,rush:34,ranged:19},
 heavy:18,breach:22,steam:16,bleed:2
};
function enemyAttack(m){return ENEMY_DAMAGE[m.kind]??ENEMY_DAMAGE.regular}
const HOUND_TIMES=[38,76,110,136,149,170,191,206,222,235];
const RING_TIMES=[96,154,211];
for(let act=1;act<4;act++){
 for(let t=38;t<235;t+=19-2*act)HOUND_TIMES.push(act*300+t);
 for(const t of [63,122,174,225])RING_TIMES.push(act*300+t);
}
const HOUND_SPEED=480, RING_RADIUS=183;
// Leave room for scheduled formations even when the street is crowded.
const CROWD_LIMIT=156;
// The combat minute stops at 19 in endless mode. Bosses keep the base limit.
function streetLimit(g){return CROWD_LIMIT+(g.boss?0:4*Math.floor(g.stage/5))}
// Place the warning and arrival between hunts, intercepts and closing rings.
const HORDE_WARNING=3;
const HORDE_WAVES=[
 {at:126,count:24},
 {at:397,count:32},{at:500,count:36},
 {at:690,count:40},{at:795,count:44},
 {at:996,count:50},{at:1100,count:56}
];
// First appearance, initial and final intervals. The first enemy gets time on its own.
const SPECIALS={
 chalk:{start:60,initial:13,final:2.7},
 vendor:{start:120,initial:14,final:3.6},
 fuse:{start:180,initial:15,final:4.5}
};
// Local creatures replace ordinary bodies. Specialists occupy patrol slots.
// Both use the existing contact, telegraph, projectile and drop rules.
const localFoes={
 rim:{name:'림 투척수',sheet:'rim.webp',size:65,lift:21,stats:[10,16,52]},
 drum:{name:'드럼통 투척수',sheet:'drum.webp',size:66,lift:21,stats:[14,17,45]},
 chain:{name:'닻 사슬꾼',sheet:'chain.webp',size:78,lift:20,stats:[19,20,52]},
 impeller:{name:'펌프 임펠러',sheet:'impeller.webp',size:69,lift:15,stats:[15,19,52]},
 banner:{name:'현수막 유령',sheet:'banner.webp',size:68,lift:24,stats:[11,15,54]},
 brute:{name:'철문 아귀',sheet:'brute.webp',size:112,lift:15,stats:[17,22,29]},
 rag:{name:'넝마귀',sheet:'rag.webp',size:49,lift:7,stats:[1,10,54]},
 wraith:{name:'수로 망령',sheet:'wraith.webp',size:78,lift:21,stats:[7,14,58]},
 mimic:{name:'컨테이너 미믹',sheet:'mimic.webp',size:79,lift:11,stats:[15,21,0]},
 cart:{name:'폭주 손수레',sheet:'cart.webp',size:85,lift:7,attack:'rush',reach:134,pace:1.04},
 caller:{name:'보안등 부름귀',sheet:'caller.webp',size:74,lift:21,attack:'lamps',stats:[7,15,53]},
 gull:{name:'철조망 갈매기',sheet:'gull.webp',size:92,lift:18,attack:'rush',reach:165,pace:1.22},
 buoy:{name:'따개비 부표 거북',sheet:'buoy.webp',size:63,lift:13,attack:'buoy',stats:[14,19,40]},
 slag:{name:'쇳물 슬라임',sheet:'slag.webp',size:58,lift:7,attack:'cinder',reach:102,pace:.9},
 welder:{name:'태엽 용접공',sheet:'welder.webp',size:78,lift:20,attack:'torch',stats:[12,16,51]},
 winder:{name:'태엽 감개 벌레',sheet:'winder.webp',size:56,lift:7,pace:1.16},
 warper:{name:'시간 왜곡사',sheet:'warper.webp',size:88,lift:20,attack:'dial',stats:[14,18,49]}
};
// Each variant inherits a base family. Its special attack is defined in shift.js.
const VARIANTS={
 mob:[
   {sheet:'hatch.webp',tier:1,start:52,peak:190,share:.20,hp:3,scale:1.13,color:'#72e1dc'},
   {sheet:'grate.webp',tier:2,start:144,peak:280,share:.16,hp:7,scale:1.22,color:'#c4e478'}
 ],
 chalk:[
   {sheet:'plaster.webp',tier:1,start:105,peak:205,share:.32,hp:5,scale:1.09,color:'#fff0be'},
   {sheet:'roster.webp',tier:2,start:192,peak:275,share:.30,hp:10,scale:1.19,color:'#9bbfff'}
 ],
 hound:[{sheet:'iron.webp',tier:2,start:136,peak:250,share:.65,hp:9,scale:1.12,color:'#ff779f'}],
 vendor:[
   {sheet:'brass.webp',tier:1,start:160,peak:230,share:.33,hp:7,scale:1.11,color:'#ffcc6f'},
   {sheet:'counter.webp',tier:2,start:220,peak:285,share:.32,hp:14,scale:1.18,color:'#8ee2ff'}
 ]
};
const ELITES=[
 {name:'황동 징수관',art:VARIANTS.vendor[0],attacks:['plaster','rush']},
 {name:'금고 파수꾼',art:VARIANTS.vendor[1],attacks:['counter','fuse']}
];
// Each five-minute act has two hunts before its boss. HP is independent of street armor.
const ELITE_WAVES=[145,295,500,800,1180,1540,1980,2520].map((hp,i)=>({
 at:Math.floor(i/2)*300+(i%2?188:80),hp,spec:ELITES[i%2]
}));
function ramp(t,start,end){return Math.max(0,Math.min(1,(t-start)/(end-start)))}
function lateWaveScale(t,bonus){return 1+bonus*ramp(t,300,1080)}
function enemyHealth(base,variant,t,big=false){
 // Scale the extra armor only. A ring, breach or large body keeps its own base.
 const armor=variant?variant.hp*(1+(variant.tier===2?5:3)*ramp(t,240,1080)):0;
 // A fresh witch can still one-shot an opening shell in the market.
 const hp=Math.max(2,Math.round((base+armor)*1.25*(1+.8*ramp(t,300,1140))));
 // A heavy variant gets the late-wave bonus only once.
 return big||variant?hp*lateWaveScale(t,.35):hp;
}
function streetRate(t,stage){
 const rate=[2.1,3.2,4.2,5.2][stage]??(5.1+.8*(stage%5)+.55*Math.floor(stage/5));
 const surge=t%60>47?1.4:0;
 return (rate+surge)*(1.10+.15*ramp(t,45,240)+1.08*ramp(t,300,1080));
}
const stages=['야시장 입구','분필 망령','고장 난 자판기','과부하 배전함'];
const friends={
 gear:{name:'유진',tile:0,skill:'자폭인형',link:'다연장 포격',color:'#f8d88b',desc:'추적 폭발',combo:'집중 포격'},
 glass:{name:'지은',tile:1,skill:'깨진 유리밭',link:'쨍그랑',color:'#8be9ff',desc:'둔화',combo:'소멸 시 폭발'},
 thread:{name:'민지',tile:2,skill:'바늘 던지기',link:'실 당기기',color:'#ff9dc7',desc:'실 연결',combo:'3회마다 피해·회복'},
 spore:{name:'수진',tile:3,skill:'포자 주머니',link:'숙주 터뜨리기',color:'#a7eb84',desc:'씨눈 3중첩',combo:'연쇄 폭발'}
};
function announce(name){
 const box=$('wave');
 box.textContent=name;
 box.hidden=false;game.banner=game.t+1.5;
}
function timeText(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function badge(id){
 const c=document.createElement('canvas');c.width=c.height=72;
 paintTile(c,img.portraits,friends[id].tile*96,0,96);
 c.style.borderColor=friends[id].color;return c;
}
const partnerTimers=new Map();
let comboTimer;
function updateTeamTimers(g){
 for(const [p,timer] of partnerTimers)updateRing(timer,g.victory?0:p.cool,p.interval);
 if(comboTimer)updateRing(comboTimer,g.victory?0:g.comboNext-g.t,g.comboPeriod);
}
function showTeam(){
 const g=game,row=$('team');
 row.replaceChildren();partnerTimers.clear();comboTimer=null;
 for(const p of g.team){
   const item=ui(row,'span','partnerSlot'),c=badge(p.id),timer=cooldownRing();
   partnerTimers.set(p,timer);
   if(p.link)c.className='linked';
   item.append(c,timer);ui(item,'b','',p.lv);
   item.setAttribute('role','img');
   item.setAttribute('aria-label',friends[p.id].name+' Lv.'+p.lv+' · '+friends[p.id].skill);
 }
 g.comboSkill=g.team.every(p=>p.lv===ALLY_MAX)?pairSkill(g.team):null;
 if(g.comboSkill){
   const pair=ui(row,'span','comboSlot');
   pair.setAttribute('role','img');pair.setAttribute('aria-label',g.comboSkill.name);
   comboTimer=cooldownRing();
   pair.append(comboIcon(g.comboSkill),comboTimer);
   row.firstElementChild.after(pair);
 }
 row.classList.toggle('paired',!!g.comboSkill);
 row.title=g.comboSkill?.name||'';
 updateTeamTimers(g);
}
function choice(name,tag,desc,image,fn){
 const b=button('',()=>{if(state==='level'){sfx('select');fn()}},'card');
 b.append(image);
 const body=ui(b,'span');
 ui(body,'b','',name);
 if(tag)ui(body,'em','',tag);
 ui(body,'small','',desc);
 return b;
}
function partners(){
 const g=game,first=g.team[0];
 modal('level',first?'2 / 2':'1 / 2','짝꿍 선택');
 $('overlay').classList.add('draft','partners');
 const rule=ui($('summary'),'div','partnerRule');
 if(first){
   const member=ui(rule,'span');
   member.append(badge(first.id),friends[first.id].name+' Lv.'+first.lv);
   ui(rule,'span','','둘 다 Lv.'+ALLY_MAX+'에 연계기 해금');
 }else{
   ui(rule,'i','unlockStar').setAttribute('aria-hidden','true');
   rule.append(g.t>=90?'추가 기술 즉시 해금':'1분 30초에 추가 기술 해금');
   action('연계기 보기',()=>{
     showGuide();
     selectGuideTab($('pairsTab'));
   });
 }
 for(const [id,f] of Object.entries(friends)){
   if(g.hero===id||g.team.some(p=>p.id===id))continue;
   const face=document.createElement('div');
   face.className='partnerFace';
   face.append($('pick-'+id).querySelector('img').cloneNode());
   const pair=pairSkill([...g.team,{id}]);
   const card=choice(f.name,pair?f.skill:'',pair?pair.desc:f.skill+' · '+f.desc,face,()=>{
     g.team.push({id,lv:1,link:g.t>=90,cool:.1,volleys:0});
     showTeam();resume();refresh();soundtrack.greet(id);
   });
   card.dataset.partner=id;
   const body=card.querySelector('span');
   const bonus=ui(body,'span','partnerBonus');
   if(pair)bonus.append(comboIcon(pair));
   else ui(bonus,'i','unlockStar').setAttribute('aria-hidden','true');
   bonus.append(pair?pair.name:f.link+' · '+f.combo);
   if(pair)body.querySelector('small').before(bonus);
   card.title=f.name+' · '+f.skill+' → '+f.link;
 }
}
function initialEncounter(){
 return {stage:0,team:[],speaker:0,nextHpLine:0,nextComment:0,drops:[],fields:[],cans:[],bombs:[],threads:[],rings:[],nextBreach:15,
   districtEvent:null,lastPattern:null,districtTurns:0,specialists:[],warps:[],lobs:[],
  comboSkill:null,comboNext:0,comboPeriod:0,comboCasts:[],
  velocity:0,turn:0,houndIndex:0,ringIndex:0,eliteIndex:0,elite:null,encirclement:null,
  hordeIndex:0,horde:null,cartBlasts:[],
  special:Object.fromEntries(Object.entries(SPECIALS).map(([kind,s])=>[kind,s.start])),
  shares:{},localCount:0,patrolSeen:false,nextMagnet:23,nextHeart:42+rand()*15,banner:0,toast:0,restUntil:0,shellReady:0};
}
function chooseVariant(kind){
 const g=game,variants=VARIANTS[kind];
 if(!variants||g.boss)return null;
 // Accumulate fractional spawns instead of rolling a chance every frame.
 // Each model debuts once, then appears at increasingly short intervals.
 let pick=null;
 for(const v of variants){
   if(g.t<v.start)continue;
   const extra=kind==='mob'?.02*v.tier*ramp(g.t,300,1080):0;
   const fraction=(v.share+extra)*ramp(g.t,v.start,v.peak);
   const due=g.shares[v.sheet]=(g.shares[v.sheet]??1)+fraction;
   if(due>=1&&(!pick||due>g.shares[pick.sheet]))pick=v;
 }
 if(pick)g.shares[pick.sheet]--;
 return pick;
}
function spawn(a,r,kind='mob',role=''){
 const g=game,stage=Math.min(g.stage,4);
 const big=role==='brute'||role==='breach'||(!role&&kind==='mob'&&g.t>30&&rand()<.09);
 const fast=role==='rag'||(!role&&kind==='mob'&&!big&&g.t>18&&rand()<.18);
 const assigned=localFoes[role];
 const variant=fast||assigned?null:chooseVariant(kind);
 const regional=kind==='mob'&&g.district.local&&!role&&!variant&&!big&&!fast&&!g.boss&&g.localCount++%5<2;
 const foe=assigned||localFoes[regional?g.district.local:kind];
 const [hp,radius,speed]=foe?.stats||{
   hound:[12+stage*3,16,90+stage*5],
   mob:[big?7+stage*2:fast?2:1+Math.floor((stage+1)*.8),big?23:fast?11:15,(big?26:fast?76:37)+stage*6+rand()*10],
   chalk:[5+stage,14,64],vendor:[11+stage,17,48],fuse:[14+stage,18,48],boss:[850,BOSS_RADIUS,81],elite:[1,25,85],
   ring:[4+stage*2,17,42],breach:[9+stage,24,52]
 }[assigned?kind:role||kind];
 const base=role==='rag'?hp+Math.floor(stage/2):foe?.stats?hp+stage:hp;
 const health=enemyHealth(base,variant,g.t,big)*g.district.hp;
 const m={kind,variant,foe,x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r,hp:health,max:health,r:radius,speed:speed*(foe?.pace||1),phase:rand()*8,flash:0,big,fast,
    cool:.5+rand()*.65,wind:0,dash:0,recover:0,slow:0,poison:0,seeds:0,stitches:0,cycle:0};
 if(foe===localFoes.wraith)m.shiftIn=2.4+rand()*.8;
 if(foe===localFoes.mimic){m.anchored=true;m.lid=0;m.lock=angle(m,g);m.cool=0}
 market?.resolve(g.shops,m);
 // A wall can be right behind the witch. Never clamp an edge arrival on top of her.
 if(g.district.bounds&&r>=140&&distance(m,g)<120&&role!=='ring'){
   m.x=g.x+(Math.cos(a)<0?-1:1)*Math.min(r,230);m.y=g.y+Math.sin(a)*80;
   if(Math.abs(m.x)>g.district.bounds.x-m.r)m.x=2*g.x-m.x;
   market?.resolve(g.shops,m);
 }
 if(patrolSkills[kind])g.specialists.push(m);
 g.mobs.push(m);return m;
}
function edgeSpawn(kind,a=rand()*TAU,role=''){
 const g=game;
 if(g.district.bounds){
   // Spawn along the two approaches, or at an unoccupied rail on the deck.
   const b=g.district.bounds;
   if(!Number.isFinite(b.x))a=Math.atan2(Math.sin(a)*.68,Math.cos(a)<0?-1:1);
   else if(Math.abs(g.x+Math.cos(a)*160)>b.x||Math.abs(g.y+Math.sin(a)*160)>b.y)a+=PI;
 }
 const m=spawn(a,Math.min((W*.5+36)/Math.abs(Math.cos(a)),(H*.54+36)/Math.abs(Math.sin(a))),kind,role);
 if(g.district.bounds&&Math.abs(m.x-g.x)<W/2&&Math.abs(m.y-g.y)<H*.54)m.arriving=.65;
 return m;
}
function intercept(side){
 const g=game,wind=.8,run=150,lead=wind+run/HOUND_SPEED;
 // Predict a short arc, then freeze both the crossing and the charge direction.
 const half=g.turn*lead/2,heading=g.face+half;
 const reach=g.velocity*lead*(half?Math.sin(half)/half:1);
 const x=g.x+reach*Math.cos(heading),y=g.y+reach*Math.sin(heading);
 const lock=heading+side*PI/2;
 if(g.district.bounds){
   const b=g.district.bounds;
   if(Math.abs(x-run*Math.cos(lock))>b.x-16||Math.abs(y-run*Math.sin(lock))>b.y-16)return;
 }
 const m=spawn(0,0,'hound');
 Object.assign(m,{x:x-run*Math.cos(lock),y:y-run*Math.sin(lock),lock,
   attack:'rush',wind,total:wind,length:run*2,aimX:x,aimY:y});
 if(market){
   if(market.resolve(g.shops,m))m.lock=Math.atan2(y-m.y,x-m.x);
   market.limitRush(g.shops,m);
 }
 sfx(m.variant?'iron':'rush');
 return m;
}
function startRing(){
 const g=game;
 // Prefer a side exit away from existing enemies, steam and live explosives.
 let exit=0,best=-Infinity;
 const obstacles=[...g.mobs,...g.bombs,g.breach,g.vent].filter(Boolean);
 for(let i=0;i<12;i++){
   const a=g.face+i*TAU/12,dx=Math.cos(a),dy=Math.sin(a);
   let score=Math.abs(Math.sin(a-g.face))*28;
   if(market){
     const length=market.clearLength(g.shops,g,a,215,market.PLAYER_R);
     if(length<215)score-=10000+(215-length)*10;
   }
   for(const p of obstacles){
     const x=p.x-g.x,y=p.y-g.y,t=Math.max(0,Math.min(215,x*dx+y*dy));
     const d=hypot(x-t*dx,y-t*dy);
     if(d<68)score-=(68-d)*(p.kind?1:4);
   }
   if(score>best){best=score;exit=a}
 }
 const ring=g.encirclement={x:g.x,y:g.y,exit,start:g.t,end:g.t+4};
 const gap=g.stage<3?.76:.62,count=g.stage<3?23:26;
 for(let i=0;i<count;i++){
   const a=exit+gap+i*(TAU-2*gap)/(count-1);
   // Follow rays to the actual viewport edge, including its asymmetric vertical camera.
   const dx=Math.cos(a),dy=Math.sin(a),margin=62;
   const edge=Math.min((W/2+margin)/Math.abs(dx),(H*(dy<0?.46:.54)+margin)/Math.abs(dy));
   const m=spawn(a,edge,'mob','ring');
   if(g.district.bounds&&distance(m,g)<RING_RADIUS){
     g.mobs.pop();continue;
   }
   m.formation=ring;
   m.entry=g.district.bounds?distance(m,g):edge;
   m.inward=g.district.bounds?angle(m,g):a+PI;
 }
 g.nextBreach=Math.max(g.nextBreach,ring.end);
 sfx('warn');
}
function spawnElite(wave){
 const g=game;
 // Prefer a clear approach on the visible side of the stalls.
 let a=wave.spec===ELITES[0] ? .56 : PI-.56;
 for(let i=0;i<8&&market&&market.clearLength(g.shops,g,a,183,25)<183;i++)a+=PI/4;
 const m=g.elite=spawn(a,183,'elite');
 const base=g.laps?ELITE_WAVES.at(-1).hp:wave.hp;
 const hp=Math.round(base*g.district.hp*lateWaveScale(g.t,.30));
 Object.assign(m,{spec:wave.spec,hp,max:hp,cool:1.6});
 announce('정예 · '+m.spec.name);sfx('elite');soundtrack.partner('strong');
}
function hordeWave(g,elapsed){
 while(g.hordeIndex<HORDE_WAVES.length&&elapsed>=HORDE_WAVES[g.hordeIndex].at-HORDE_WARNING){
   const spec=HORDE_WAVES[g.hordeIndex++],at=g.roundStart+spec.at;
   if(g.t>=at||g.encirclement||g.bossWarning)continue;
   g.horde={at,side:rand()<.5?-1:1,count:g.laps?HORDE_WAVES.at(-1).count:spec.count};
   if(Number.isFinite(g.district.bounds?.x))g.horde.side=g.x<0?1:-1;
   sfx('warn');
 }
 const wave=g.horde;
 if(!wave)return;
 if(g.encirclement||g.bossWarning){g.horde=null;return}
 if(g.t<wave.at)return;
 g.horde=null;
 // Limit depth to five columns so the rear ranks aren't culled on entry
 // on landscape phones. Center the shorter final column on the witch.
 const count=Math.min(wave.count,streetLimit(g)-g.mobs.length);
 const rows=Math.max(8,Math.ceil(count/5));
 for(let i=0;i<count;i++){
   const column=Math.floor(i/rows),height=Math.min(rows,count-column*rows);
   const dx=wave.side*(W/2+65+column*33+rand()*9);
   const dy=(i%rows-(height-1)/2)*42+(column%2?10:-10)+rand()*10-5;
   const m=spawn(Math.atan2(dy,dx),hypot(dx,dy),'mob',i%3===2?'':'rag');
   if(g.district.bounds){
     if(Number.isFinite(g.district.bounds.x))m.x=wave.side*(g.district.bounds.x-m.r);
     m.y=dy;
     market?.resolve(g.shops,m);
     m.arriving=.4+column*.25;
   }
   m.speed+=42;
 }
 if(count>0)sfx('wave');
}
function scheduledWaves(){
 // Only scheduled encounters repeat. Cooldowns, projectiles, effects and
 // pickups stay on the monotonic combat clock throughout endless runs.
 const g=game,elapsed=g.t-g.roundStart;
 if(g.encirclement&&g.t>=g.encirclement.end)g.encirclement=null;
 while(elapsed>=RING_TIMES[g.ringIndex]){
   if(elapsed-RING_TIMES[g.ringIndex]<.5)startRing();
   g.ringIndex++;
 }
 while(elapsed>=HOUND_TIMES[g.houndIndex]){
   if(elapsed-HOUND_TIMES[g.houndIndex]<.5){
     intercept(g.houndIndex%2?1:-1);
   }
   g.houndIndex++;
 }
 while(g.eliteIndex<ELITE_WAVES.length&&elapsed>=ELITE_WAVES[g.eliteIndex].at){
   const wave=ELITE_WAVES[g.eliteIndex++];
   if(elapsed-wave.at<.5&&!g.elite&&!g.encirclement)spawnElite(wave);
 }
 hordeWave(g,elapsed);
}
// Give slow connections 20 game seconds (10 at double speed) before a debut.
// Elite hunts can use a sheet before it enters the regular spawn pool.
const ART_LEAD=20;
const variantArt=Object.values(VARIANTS).flat().map(foe=>({
 sheet:foe.sheet,at:Math.min(foe.start,...ELITE_WAVES.filter(w=>w.spec.art===foe).map(w=>w.at))
}));
function prepareEncounterArt(g){
 const {local,squad=[]}=g.district;
 g.foeImages={};
 if(local){
   const {sheet}=localFoes[local];
   g.foeImages[sheet]=battleImage(sheet);
 }
 const patrol=squad.map(id=>localFoes[id]).filter(Boolean).map(({sheet})=>({sheet,at:g.reinforce}));
 g.reinforcements=g.district.reinforcements.map(id=>({id,next:reinforcementTimes[id].at}));
 const extras=g.reinforcements.map(({id,next})=>({sheet:localFoes[id].sheet,at:next}));
 extras.push({sheet:localFoes.rag.sheet,at:HORDE_WAVES[0].at});
 g.upcomingArt=patrol.concat(variantArt,extras).sort((a,b)=>a.at-b.at);
}
function warmEncounterArt(g){
 while(g.upcomingArt.length&&g.t+ART_LEAD>=g.upcomingArt[0].at){
   const {sheet}=g.upcomingArt.shift();
   g.foeImages[sheet]=battleImage(sheet);
 }
}
function waves(dt){
 const g=game,stage=Math.min(19,Math.floor(g.t/60));
 if(stage!==g.stage){
   g.stage=stage;
   if(stage<4){announce(stages[stage]);sfx('wave')}
 }
 warmEncounterArt(g);
 const next=g.bosses[g.cleared];
 if(!g.boss&&next){
   if(g.t+ART_LEAD>=g.roundStart+next.at&&g.bossArt?.spec!==next){
     prepareBossArt(g,next);
     soundtrack.sync();
   }
   if(g.t>=g.roundStart+next.at)startBoss(next);
   else if(g.t>=g.roundStart+next.at-BOSS_WARNING&&g.bossWarning!==next){
     g.bossWarning=next;sfx('warn');
   }
 }
 if(!g.linked&&g.t>=90&&g.team.length){
   g.linked=true;const p=g.team[0],f=friends[p.id];p.link=true;
   showTeam();announce(f.name+' · '+f.link);sfx('link');
 }
 if(g.t>=180&&g.team.length===1){partners();return}
 if(!g.boss&&g.t>=g.restUntil){
   scheduledWaves();
   patrolWave(g);
   for(const k in SPECIALS){
     if(g.encirclement||g.t<g.special[k])continue;
     const s=SPECIALS[k],age=g.t-s.start;
     const cap=age<20?1:age<50?2:age<90?3:4;
     if(g.mobs.filter(m=>m.kind===k).length<cap){
       if(g.special[k]===s.start)spawn(-PI/2,Math.min(219,H*.24),k);
       else edgeSpawn(k);
     }
     const progress=ramp(g.t,s.start,270);
     g.special[k]=g.t+1/((1-progress)/s.initial+progress/s.final);
   }
   if(g.t>=g.nextBreach){
     g.nextBreach=g.t+(stage<4?14:stage<10?12:10);
     if(g.district.event&&g.districtTurns++%2===0)beginDistrictEvent(g,next);
     else{
       g.breach={x:g.x,y:g.y,life:STEAM.delay};
       sfx('hiss');
     }
   }
 }
 if(g.breach&&(g.breach.life-=dt)<=0){
   const p=g.breach;g.breach=null;
   if(distance(g,p)<STEAM.blast)hurt(ENEMY_DAMAGE.breach,p);
   if(g.t>45)g.vent={x:p.x,y:p.y,end:g.t+STEAM.duration};
   burst(p,'#ff714d',28,true);sfx('vent');
   const shell=Object.assign(spawn(0,0,'mob','breach'),{x:p.x,y:p.y});
   market?.resolve(g.shops,shell);
 }
 if(g.spawn<=0){
   // Retain fractional frames at high rates. Never bank spawns during a ring.
   if(g.boss)g.spawn+=1/((2.1+g.cleared*.4)*g.district.rate);
   else if(g.t<g.restUntil)g.spawn=1;
   else g.spawn+=1/(streetRate(g.t,stage)*g.district.rate);
   // Leave slots for the announced pack.
   if(!g.encirclement&&g.mobs.length<streetLimit(g)-(g.horde?.count||0))spawnStreetMob(g);
 }
}
function applyStatus(g,key,duration){
 g.statusPeriods[key]=duration;
 if(key==='immune')g.immune=duration;
 else g[key+'Until']=g.t+duration;
}
function healPlayer(amount){
 const g=game,gain=Math.min(amount,g.maxHP-g.hp);
 if(gain<=0)return false;
 g.hp+=gain;
 if(battleFX.healing){
   const last=g.healing;
   if(last&&g.t-last.start<.24)last.amount+=gain;
   else g.healing={amount:gain,start:g.t};
 }
 return true;
}
function hurt(amount,source=game){
 const g=game;if(g.immune>0)return;
 const previous=g.hp;
 if(!takeDamage(g,amount))return;
 g.hurtAt=g.t;market?.cue(g,'hurt',source);sfx('hurt');
 if(g.hp>0&&previous>g.maxHP*LOW_HEALTH_RATIO&&g.hp<=g.maxHP*LOW_HEALTH_RATIO)soundtrack.partner('hp');
 for(const o of g.mobs){
   if(!o.formation&&distance(g,o)<=64)displace(o,angle(g,o),36);
 }
 return true;
}
function enemyStep(m,dt){
 const g=game,k=m.kind,boss=k==='boss',elite=k==='elite',d=distance(g,m),a=angle(m,g);
 m.flash-=dt;m.slow-=dt;
 if(d>Math.max(H*.9,580)&&!boss&&!elite&&!m.bank){m.hp=0;return}
 if(m.foe===localFoes.wraith&&!stoppedByClock(g,m))stepWraith(m,dt);
 if(m.wound){tickWound(g,m);if(m.hp<=0)return}
 if(m.poison>0){m.poison-=dt;m.dot-=dt;if(m.dot<=0){m.dot=.6;hit(m,1,g.hero,m.poisonSource);if(m.hp<=0)return}}
 if(stoppedByClock(g,m))return;
 if(m.arriving>0){m.arriving-=dt;return}
 m.recover-=dt;
 if(m.bank)return stepSeam(g,m,dt);
 if(m.foe===localFoes.mimic)return stepMimic(g,m,dt,d,a);
 if((k==='caller'||k==='welder')&&d<240&&m.wind<=0&&m.recover<=0)tryPatrolSupport(g,m);
 let speed=m.speed*(m.slow>0?.48:m.comboSlowUntil>g.t?.7:1)*(m.hasteUntil>g.t?1.3:1),dir=a;
 const rushSpeed=boss?410:k==='hound'?HOUND_SPEED:360;
 if(m.formation&&m.formation!==g.encirclement)m.formation=null;
 const charging=m.dash>0;
 if(charging){
   m.dash-=dt;dir=m.lock;speed=rushSpeed;
   if(m.spec?.trail&&g.t>=(m.trail||0)){
     bombAt(m,m.x,m.y);m.trail=g.t+.21;
   }
   if(m.dash<=0)m.recover=.55;
 }else if(m.wind>0){
   // Track through the launch tick only. Rebuild the full lane before clipping
   // so turning away from a stall also restores the available distance.
   if(boss&&m.attack==='rush'){
     aimAtPlayer(m,g,a,d);
     market?.limitRush(g.shops,m);
   }
   if(m.attack==='snipe'&&m.wind>.75)aimThroughCover(g,m);
   m.wind-=dt;speed=0;
   if(m.wind<=0){
     if(m.attack==='rush'){
       m.dash=m.length/rushSpeed;
       if(m.length>0)sfx(boss?'bossRush':k==='hound'?'hound':'dash');
     }
     else if(regionalSkills[k])releaseRegionalCast(g,m,regionalSkills[k]);
     else firePattern(m);
     m.cool=regionalSkills[k]?.cooldown??(boss?1.45-.12*g.cleared:elite?2.4:k==='chalk'?3.6:k==='vendor'?2.6:4);
     m.recover=Math.max(m.recover,.24);
   }
 }else if(m.cast||m.recover>0)speed=0;
 else if(m.formation){
   dir=m.inward;
   const elapsed=g.t-m.formation.start;
   if(elapsed<1.1){
     const target=RING_RADIUS+(m.entry-RING_RADIUS)*(1-elapsed/1.1)**2;
     speed=Math.max(0,(distance(m,m.formation)-target)/dt);
   }
 }else if(k==='mob'&&(m.variant||m.foe?.attack&&g.t>=3)&&d<(m.foe?.reach||114)&&g.t>=g.shellReady&&!g.boss){
   // One nearby special at a time, shared by shell variants and locals.
   g.shellReady=g.t+4;
   m.wind=m.total=m.foe ? .82 : .68;m.lock=a;m.tx=g.x;m.ty=g.y;m.length=d+36;
   m.attack=m.foe?.attack||(m.variant.sheet==='hatch.webp'?'rush':'fuse');
   preparePattern(m);speed=0;
 }else if(m.foe===localFoes.winder){
   dir+=Math.sin(g.t*4+m.phase)*.52;
 }else if(regionalSkills[k]){
   const skill=regionalSkills[k];
   m.cool-=dt;
   if(d<=skill.reach&&m.cool<=0){
     startRegionalCast(g,m,a,d,skill);speed=0;
   }else if(d<skill.reach*.76)speed=0;
 }else if(k!=='mob'&&k!=='hound'){
   m.cool-=dt;
   // Only volleys advance the ray angle. Give the slower ground cast extra reach.
   const warp=k==='warper'&&m.attack!=='warp';
   const range=m.stationary?Infinity:warp?patrolSkills.warper.reach:boss||elite?205:k==='chalk'?192:185;
   if((boss||elite)&&d>225)speed=Math.min(256,110+(d-225)*1.7);
   if(m.follow?.type==='sweep')speed=0;
   else if(d<range&&m.cool<=0){
     if(m.foe)m.attack=warp?'warp':m.foe.attack;
     else if(m.spec)m.attack=m.spec.attacks[m.cycle++%m.spec.attacks.length];
     else m.attack=m.variant?m.variant.sheet.split('.')[0]:k==='chalk'?'rush':k==='fuse'?'fuse':'can';
     aimAtPlayer(m,g,a,d);
     m.wind=m.total=m.attack==='snipe'?1.45:m.attack==='lampBeam'?1.22:warp?1:m.attack==='rush'?(boss?1.15:.89):boss?.92:.65;
     preparePattern(m);
     speed=0;
   }else if(k!=='chalk'&&d<(boss?110:145))speed=0;
 }
 if(m.boundUntil>g.t&&!boss&&!m.dash)speed=0;
 let step=m.stationary?0:speed*dt;
 if(market&&step>0){
   if(charging){
     step=Math.min(step,m.remaining);
     m.remaining-=step;
     if(m.remaining<=0){m.dash=0;m.recover=.55}
   }else if(m.formation){
     if(market.clearLength(g.shops,m,dir,step,m.r)<step){
       m.formation=null;dir=market.chase(g.shops,m,g,a);step=m.speed*dt;
     }
   }else dir=market.chase(g.shops,m,g,a);
 }
 m.x+=Math.cos(dir)*step;m.y+=Math.sin(dir)*step;
 if(market)market.resolve(g.shops,m);
 if(!m.cast&&!(m.touchAfter>g.t)&&!m.phased&&!(m.touchDelay>0)&&distance(g,m)<m.r+8&&g.immune<=0&&!stoppedByClock(g,m)){
   const damage=enemyAttack(m);
   let amount=m.dash>0?damage.rush:m.big?ENEMY_DAMAGE.heavy:damage.contact;
   if(g.primary==='cutter'&&!g.evolved.cutter&&k==='mob'&&!charging)amount*=.65;
   if(!hurt(amount,m))return;
   if(m.variant?.sheet==='iron.webp'){applyStatus(g,'bleed',3);g.bleedTick=g.t+.6}
   if(m.variant?.sheet==='hatch.webp')applyStatus(g,'slow',1.2);
   if(m.variant?.sheet==='grate.webp')applyStatus(g,'slow',1.6);
   if(m.foe===localFoes.winder)applyStatus(g,'slow',1);
 }
}
function hazards(dt){
 const g=game;
 if(g.specialists.length||g.lobs.length)stepRegional(g,dt);
 if(g.cartBlasts.length)stepCartBlasts(g);
 if(g.warps.length||g.districtEvent?.kind==='dial')stepTimeWarps(g);
 if(g.boss?.hp>0)advanceRegionalBoss(g,g.boss,dt);
 if(g.boss?.hp>0&&g.boss.strikes?.length)resolveBossStrikes(g,g.boss);
 if(g.boss?.hp>0&&g.boss.follow)advanceBossFollowup(g,g.boss);
 if(g.t<g.bleedUntil&&g.t>=g.bleedTick){takeDamage(g,ENEMY_DAMAGE.bleed,true);g.bleedTick=g.t+.6}
 if(g.vent&&g.t>=g.vent.end)g.vent=null;
 if(g.vent&&distance(g,g.vent)<STEAM.radius)hurt(ENEMY_DAMAGE.steam,g.vent);
 // Split children start moving on the next simulation step.
 for(let i=0,n=g.cans.length;i<n;i++){
   const p=g.cans[i];
   if(stoppedByClock(g,p))continue;
   p.life-=dt;
   if(p.mode)advanceBossShot(g,p,dt);
   else{p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt}
   if(p.life<=0)continue;
   if(distance(g,p)<15&&!(p.clockGraceUntil>g.t)&&!stoppedByClock(g,p)){
     if(hurt(p.damage,p)&&p.chill)applyStatus(g,'slow',.65);
     market?.cue(g,'clash',p,p.chill||p.mode==='bounce'?'shatter':p.mode==='seek'?'cut':'blast');
     p.life=0;
   }
 }
 for(const p of g.bombs){
   const airborne=p.life>=ENEMY_MINE.burn;
   p.life-=dt;
   if(airborne&&p.life<ENEMY_MINE.burn&&distance(g,p)<260)sfx('mineBurst');
   if(p.life<ENEMY_MINE.burn&&distance(g,p)<ENEMY_MINE.radius)hurt(p.damage,p);
 }
 g.bombs=g.bombs.filter(p=>p.life>0);g.cans=g.cans.filter(p=>p.life>0);
}
function loot(m){
 const g=game;
 if(m.kind==='boss')return;
 const drop=(type,value=0)=>g.drops.push({x:m.x,y:m.y,type,value});
 if(m.kind==='elite'){
   g.elite=null;
   drop('elite');sfx('drop');soundtrack.partner('drop');
   return;
 }
 if(g.t>=g.nextCoin){
   drop('coin',m.variant||m.big?4:2);g.nextCoin=g.t+4+rand()*5;
 }
 const item=g.t>=g.nextMagnet?'magnet':g.t>=g.nextHeart?'heart':null;
 if(!item)return;
 if(item==='heart')g.nextHeart=g.t+55+rand()*25;
 else g.nextMagnet=g.t+30+rand()*9;
 drop(item);
}
function pickups(dt=1/60){
 const g=game;
 g.drops=g.drops.filter(p=>{
   const d=distance(p,g);
   if(p.type==='coin'&&(p.pull||d<90+g.pull||g.magnetUntil>g.t)&&d>35){
     p.pull=true;
     const step=Math.min(1,dt*Math.max(4,360/d));
     p.x+=(g.x-p.x)*step;p.y+=(g.y-p.y)*step;
   }
   if(d>42)return true;
   if(p.type==='coin'){bankCoins(p.value);market?.cue(g,'coin');sfx('coin');return false}
   if(p.type==='elite'||p.type==='royal'){openBox(p);return false}
   const heal=p.type==='heart';
   if(heal){
     if(!healPlayer(30))return true;
   }else{
     applyStatus(g,'magnet',6);
     for(const s of g.stars)s.pull=true;
   }
   market?.cue(g,p.type);
   sfx(heal?'heal':'magnet');burst(g,heal?'#ff889d':'#80dcff',17,true);
   return false;
 });
}
function cluster(range){
 const g=game;
 if(g.boss?.hp>0&&distance(g,g.boss)<range)return g.boss;
 let best=0,mark;
 for(const m of g.mobs){
   if(!canHit(m)||distance(g,m)>range)continue;
   let count=0;
   for(const other of g.mobs)if(canHit(other)&&(m.x-other.x)**2+(m.y-other.y)**2<65*65)count++;
   if(count>best){best=count;mark=m}
 }
 return mark;
}
function ring(m,color,r){
 game.rings.push({x:m.x,y:m.y,color,r,life:.33});
}
function seed(m,depth,source){
 if(!canHit(m))return;
 m.poisonSource=source;
 m.seeds=Math.min(3,m.seeds+1);m.poison=3*game.duration;m.dot=.4;
 if(depth>=3||m.seeds<3||!game.upgrade.spore&&!game.upgrade.flask&&!game.team.some(p=>p.id==='spore'&&p.link))return;
 const radius=(game.evolved.spore==='area'?86:65)*game.area;
 const burstSource=source==='ally:spore'?'link:spore':source;
 m.seeds=0;ring(m,'#aceb72',radius);sfx('seedBurst');
 for(const other of game.mobs){
   if(canHit(other)&&distance(m,other)<radius+other.r){
     hit(other,game.primary==='spore'?5+Math.floor(game.upgrade.spore/3):6,'spore',burstSource);
     if(other!==m)seed(other,depth+1,burstSource);
   }
 }
}
function support(dt){
 const g=game;
 for(const p of g.team){
   p.cool-=dt;if(p.cool>0)continue;
   const target=p.id==='thread'?nearest(g,270):cluster(258);
   if(!target){p.cool=.15;p.interval=0;continue}
   if(p.id==='gear'){
     sfx('clockwork');
     p.cool=4.5-(p.lv-1)*.35;
     g.doll={x:g.x,y:g.y,r:8,age:0,aim:angle(g,target),target,lv:p.lv,source:'ally:gear'};
   }else if(p.id==='thread'){
     sfx('needle');
     p.cool=1.45-.13*p.lv;p.volleys++;
     const n=3+2*Math.floor(p.lv/2);
     for(let i=0;i<n;i++){
       const a=angle(g,target)+(i-(n-1)/2)*.19;
       g.shots.push({x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),life:.55,needle:p.lv,hits:[],source:'ally:thread'});
     }
     if(p.link&&p.volleys%3===0)p.pull=.56;
   }else{
     const glass=p.id==='glass';
     sfx(glass?'scatter':'mist');
     p.cool=(glass?4.7:3.7)-p.lv*.3;
     g.fields.push({x:target.x,y:target.y,type:p.id,r:63+p.lv*6,life:glass?3.1:2.6,tick:0,owner:p});
   }
   p.interval=p.cool;
 }
 for(const p of g.team){
   if(!(p.pull>0))continue;
   p.pull-=dt;
   if(p.pull<=0){
     let count=0;
     for(const m of g.mobs)if(canHit(m)&&m.stitches>0){
       g.threads.push({x:m.x,y:m.y,life:.24});hit(m,m.stitches*3,g.hero,'link:thread');m.stitches=0;count++;
     }
     if(count){sfx('stitch');healPlayer(Math.min(2,count))}
   }
 }
 for(const f of g.fields){
   f.life-=dt;f.tick-=dt;const glass=f.type==='glass';
   if(f.tick<=0){
     f.tick=glass?.55:.8;
     for(const m of g.mobs)if(canHit(m)&&distance(m,f)<f.r+m.r){
       if(glass){m.slow=.65;hit(m,f.owner.lv,g.hero,'ally:glass')}
       else{seed(m,0,'ally:spore');hit(m,f.owner.lv*.7,g.hero,'ally:spore')}
     }
   }
   if(f.life<=0&&glass&&f.owner.link){
     sfx('shatter');
     ring(f,'#93efff',f.r+20);burst(f,'#a3faff',14);
     for(const m of g.mobs)if(distance(m,f)<f.r+20+m.r)hit(m,5+f.owner.lv*2,g.hero,'link:glass');
   }
 }
 g.fields=g.fields.filter(p=>p.life>0);
 g.threads=g.threads.filter(p=>(p.life-=dt)>0);
 g.rings=g.rings.filter(p=>(p.life-=dt)>0);
}
function segment(x,y,u,v,color,width){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function drawLoot(p,t){
 market?.beacon(ctx,p,t);
 if(p.type!=='heart'&&p.type!=='magnet'){drawPrize(p,t);return}
 const heart=p.type==='heart',color=heart?'#ff4669':'#54cbff';
 ctx.save();ctx.translate(p.x,p.y-5+Math.sin(t*4)*2);
 circle(0,0,19,color+'33');circle(0,0,14,'#0b1628',color,1.6);
 if(heart){
   ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(-20,-5,-5,-13,0,-6);ctx.bezierCurveTo(5,-13,20,-5,0,8);
   ctx.fillStyle=color;ctx.fill();ctx.fillStyle='white';ctx.fillRect(-1,-5,2,8);ctx.fillRect(-4,-2,8,2);
 }else{
   ctx.rotate(.45);ctx.lineWidth=5;ctx.strokeStyle=color;
   ctx.beginPath();ctx.moveTo(-6,-8);ctx.lineTo(-6,1);ctx.arc(0,1,6,PI,0,true);ctx.lineTo(6,-8);ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillRect(-9,-9,6,5);ctx.fillRect(3,-9,6,5);
 }
 ctx.restore();
}
function terrainFX(g){
 for(const fields of [g.zones,g.fields])for(const p of fields){
   if(Math.abs(p.x-g.x)>W*.5+p.r||Math.abs(p.y-g.y)>H*.55+p.r)continue;
   ctx.save();ctx.globalAlpha*=Math.min(1,p.life*3);
   if(market)market.spellFloor(ctx,p,p.type,p.r,g.t,market.reduceMotion);
   else circle(p.x,p.y,p.r,'#99efa819','#99efa8aa');
   ctx.restore();
 }
 for(const p of g.rings){
   if(market&&p.color!=='#93efff'){market.vines(ctx,p);continue}
   ctx.save();ctx.globalAlpha*=Math.min(1,p.life*3);circle(p.x,p.y,p.r*(1-p.life*2),null,p.color,3);ctx.restore();
 }
 for(const p of g.threads)segment(p.x,p.y,g.x,g.y,'#ff9dc7',2);
}
function danger(g){
 if(g.cartBlasts.length)drawCartBlasts(g);
 if(market)market.drawThreats(ctx,g,ENEMY_MINE,STEAM,market.reduceMotion);
 else{
   if(g.vent)circle(g.vent.x,g.vent.y,STEAM.radius,'#ee441c65','#ff6638',2);
   if(g.breach)circle(g.breach.x,g.breach.y,STEAM.blast,'#ff3c3438','#ff7269',2);
 }
 if(g.boss)drawRegionalBoss(g,g.boss);
 const b=g.boss||g.elite;
 if(b&&b.hp>0){
   const x=Math.max(-W/2+20,Math.min(W/2-20,b.x-g.x)),y=Math.max(-H*.46+140,Math.min(H*.54-40,b.y-g.y));
   if(x!==b.x-g.x||y!==b.y-g.y){
     ctx.save();ctx.translate(g.x+x,g.y+y);ctx.rotate(angle(g,b));ctx.fillStyle=g.boss?'#ff946e':'#ffe38a';
     ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,7);ctx.lineTo(-7,-7);ctx.closePath();ctx.fill();ctx.restore();
   }
 }
}
function drawEnemy(m,g){
 const boss=m.kind==='boss',regular=m.kind==='mob',elite=m.kind==='elite';
 if(boss&&m!==g.boss)return; // The defeated boss can remain in the list until the next tick.
 const v=m.variant;
 const size=m.foe?.size||(regular?m.r*2.8:boss?m.spec.size:elite?115:m.kind==='hound'?84:m.kind==='chalk'?76:m.kind==='fuse'?88:77)*(v?.scale||1);
 if(m.arriving>0){
   circle(m.x,m.y,m.r+4,'#ff692733','#ffbe84',2);
   ctx.globalAlpha=.42;
 }else if(m.phased){
   circle(m.x,m.y+3,m.r+2,null,'#71eeffad',1.5);
   circle(m.x,m.y+3,(m.r+2)*(1-m.shiftIn/WRAITH.phase),null,'#b0ffff',1);
 }else shadow(m,m.r);
 if(m.foe===localFoes.mimic)circle(m.x,m.y+4,m.r,null,mimicArmored(m)?'#9ad8ff':'#ff8259',2);
 if(!m.phased&&(g.specialists.length||m.hasteUntil>g.t||m.shelterUntil>g.t))drawPatrolBuffs(g,m);
 if(boss&&g.t-m.arrived<BOSS_ENTRANCE)market?.bossEntrance(ctx,m,(g.t-m.arrived)/BOSS_ENTRANCE,market.reduceMotion);
 if(elite)market?.eliteSeal(ctx,m,market.reduceMotion?0:g.t);
 if(m.formation)circle(m.x,m.y,m.r+2,'#ffad4f25','#ffad4f',1.5);
 if(m.kind==='hound')circle(m.x,m.y,19,'#ff488428','#ff76ac',2);
 if(m.big||m.fast||boss)circle(m.x,m.y+4,m.r,null,boss?'#ff645c':m.big?'#ffa65b':'#ed858a99',boss?3:1.4);
 if(m.phased)ctx.globalAlpha=.33;
 else if(m.shiftIn<.3)ctx.globalAlpha=.52+1.6*m.shiftIn;
 else if(m.flash>0)ctx.globalAlpha=.57;
 const posed=!regular||m.foe;
 const sweep=m.follow?.type==='sweep'?m.follow:null;
 const frozen=clockAt(g,m);
 const frameTime=frozen?frozen.trigger:g.t;
 const frame=(m.cast&&g.t>=m.cast.at)||m.openUntil>g.t?9:m.foe===localFoes.mimic&&m.wind<=0&&m.recover<=0?Math.round(m.lid*7):
   sweep?(sweep.active?9:8):posed&&m.wind>0?8:posed&&(m.dash>0||m.recover>0)?9:Math.floor(m.phase+frameTime*(m.fast?16:10))%8;
 const facing=sweep?sweep.angle:m.wind>0||m.dash>0||m.anchored||m.cast?m.lock:angle(m,m.formation||frozen||g);
 const groundLift=m.foe===localFoes.gull&&m.dash>0?5:m.foe?m.foe.lift:regular?4:m.kind==='hound'?8:size*.23;
 const lift=groundLift+(m.airHeight&&!market?.reduceMotion?m.airHeight:0);
 const art=elite?m.spec.art:v||m.foe;
 const sheet=boss?g.bossArt.image:m.bank?g.bossArt?.seam:art?g.foeImages[art.sheet]:img[m.kind];
 // Keep a visible, animated body even when a regional sheet is late or unavailable.
 if(sheet?.complete&&sheet.naturalHeight)sprite(sheet,frame,m,size,facing,-lift);
 else sprite(img[m.kind]||img.vendor,frame%8,m,size,facing,-lift);
 ctx.globalAlpha=1;
 const y=m.y-(m.foe===localFoes.mimic||m.foe===localFoes.brute?48:regular?34:size*.56);
 if(frozen){
   circle(m.x,y-7,7,'#28204e','#f6de9a');
   ctx.fillStyle='#ffedaf';ctx.fillRect(m.x-3,y-10,2,6);ctx.fillRect(m.x+1,y-10,2,6);
 }
 if(!frozen&&mimicArmored(m)){
   ctx.save();ctx.translate(m.x,y-8);
   circle(0,0,9,'#141427','#9ad8ff',1.6);drawArmorSymbol('#9ad8ff');ctx.restore();
 }
 if(elite)market?.eliteBadge(ctx,m);
 if(m.big||(v||m.anchored)&&m.hp<m.max){
   ctx.fillStyle='#101622';ctx.fillRect(m.x-15,y,30,3);
   ctx.fillStyle=mimicArmored(m)?'#9ad8ff':v?.color||'#ff985b';ctx.fillRect(m.x-15,y,30*m.hp/m.max,3);
 }
 if(m.boundUntil>g.t)circle(m.x,m.y+3,m.r+2,null,'#8af08f',2);
 if(m.seeds)for(let j=0;j<m.seeds;j++)circle(m.x-5+5*j,y-4,2.5,'#a6fe76');
 if(m.stitches)segment(m.x-5,y+4,m.x+5,y+4,'#ff99c7',2);
}

