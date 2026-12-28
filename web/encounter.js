'use strict';
const LIMIT=1200;
const VENT_DURATION=7.7,VENT_RADIUS=48;
const HOUND_TIMES=[38,76,110,136,149,170,191,206,222,235];
const RING_TIMES=[96,154,211];
for(let act=1;act<4;act++){
 for(let t=38;t<235;t+=19-2*act)HOUND_TIMES.push(act*300+t);
 for(const t of [63,122,174,225])RING_TIMES.push(act*300+t);
}
const HOUND_SPEED=480, RING_RADIUS=183;
// First appearance, initial and final intervals. The first enemy gets time on its own.
const SPECIALS={
 chalk:{start:60,initial:14,final:3},
 vendor:{start:120,initial:16,final:4},
 fuse:{start:180,initial:17,final:5}
};
// Each variant inherits a base family. Its special attack is defined in shift.js.
const VARIANTS={
 mob:[
   {sheet:'hatch.webp',start:52,peak:190,share:.20,hp:3,scale:1.13,color:'#72e1dc'},
   {sheet:'grate.webp',start:144,peak:280,share:.16,hp:7,scale:1.22,color:'#c4e478'}
 ],
 chalk:[
   {sheet:'plaster.webp',start:105,peak:205,share:.32,hp:5,scale:1.09,color:'#fff0be'},
   {sheet:'roster.webp',start:192,peak:275,share:.30,hp:10,scale:1.19,color:'#9bbfff'}
 ],
 hound:[{sheet:'iron.webp',start:136,peak:250,share:.65,hp:9,scale:1.12,color:'#ff779f'}],
 vendor:[
   {sheet:'brass.webp',start:160,peak:230,share:.33,hp:7,scale:1.11,color:'#ffcc6f'},
   {sheet:'counter.webp',start:220,peak:285,share:.32,hp:14,scale:1.18,color:'#8ee2ff'}
 ]
};
function ramp(t,start,end){return Math.max(0,Math.min(1,(t-start)/(end-start)))}
const stages=['야시장 입구','분필 망령','고장 난 자판기','과부하 배전함'];
const friends={
 gear:{name:'유진',tile:0,skill:'자동포탑',link:'다연장 포격',color:'#f8d88b',desc:'6초마다 발밑에 포탑을 설치해요.',combo:'적 무리 위로 포탄이 쏟아져요.'},
 glass:{name:'지은',tile:1,skill:'깨진 유리밭',link:'쨍그랑',color:'#8be9ff',desc:'몹이 몰린 자리에 유리를 깔아 발을 늦춰요.',combo:'사라지는 유리밭이 폭발해요.'},
 thread:{name:'민지',tile:2,skill:'바늘 던지기',link:'실 당기기',color:'#ff9dc7',desc:'바늘로 적에게 땀을 놓아요.',combo:'세 번째 사격 후 실을 당겨 피해를 주고 회복해요.'},
 spore:{name:'수진',tile:3,skill:'포자 주머니',link:'숙주 터뜨리기',color:'#a7eb84',desc:'독포자를 뿌려 씨눈을 심어요.',combo:'씨눈이 3개 쌓이면 주변까지 연쇄 폭발해요.'}
};
function announce(name){
 const box=$('wave');
 box.textContent=name;
 box.hidden=false;game.banner=game.t+1.5;
}
function timeText(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function badge(id){
 const c=document.createElement('canvas');c.width=c.height=72;
 c.getContext('2d').drawImage(img.portraits,friends[id].tile*96,0,96,96,0,0,72,72);
 c.style.borderColor=friends[id].color;return c;
}
function showTeam(){
 $('team').replaceChildren(...game.team.map(p=>{
   const c=badge(p.id);if(p.link)c.className='linked';return c;
 }));
}
function choice(name,tag,desc,image,fn){
 const b=button('',()=>{if(state==='level'){beep(420,750,.12,.045);fn()}},'card');
 b.append(image);
 b.insertAdjacentHTML('beforeend','<span><b>'+name+'</b><em>'+tag+'</em><small>'+desc+'</small></span>');
}
function partners(){
 const g=game,second=g.team.length>0;
 modal('level',second?'지원 요청 · 2명째':'첫 번째 지원 요청','짝꿍 선택',second?'두 기술을 바로 사용할 수 있어요.':'전투 1분 30초에 연계 기술이 열려요.');
 for(const [id,f] of Object.entries(friends)){
   if(g.hero===id||g.team.some(p=>p.id===id))continue;
   choice(f.name,f.skill,f.desc+'<br><strong>'+f.link+'</strong> · '+f.combo,badge(id),()=>{
     g.team.push({id,lv:1,link:g.t>=90,cool:.1,volleys:0});
     showTeam();resume();refresh();
   });
 }
}
function buildText(){
 const g=game;
 const w=g.kit.weapons;
 const main=g.spec?g.kit.paths[g.spec==='wide'?0:1][0]:w.main[0];
 return '<b>'+friends[g.hero].name+'</b>　'+[main,g.upgrade.second?w.second[0]:'',g.upgrade.third?w.third[0]:''].filter(Boolean).join(' · ')+
 g.team.map(p=>{const f=friends[p.id];return '<br><b>'+f.name+'</b>　'+f.skill+(p.link?' + '+f.link:'')}).join('');
}
function specialize(){
 const g=game;
 modal('level',g.kit.weapons.main[0]+' · 특화','공격 방식 선택');
 g.kit.paths.forEach(([name,desc,tile],i)=>{
   choice(name,i?'집중':'광역',desc,skillIcon('main',tile),()=>{g.spec=i?'focus':'wide';resume();refresh()});
 });
}
function initialEncounter(){
 return {stage:0,team:[],drops:[],fields:[],cans:[],bombs:[],threads:[],rings:[],nextBreach:15,
  velocity:0,turn:0,houndIndex:0,ringIndex:0,encirclement:null,
  special:Object.fromEntries(Object.entries(SPECIALS).map(([kind,s])=>[kind,s.start])),
  shares:{},nextMagnet:23,nextHeart:42+rand()*15,banner:0,toast:0,restUntil:0,shellReady:0};
}
function chooseVariant(kind){
 const g=game,variants=VARIANTS[kind];
 if(!variants||g.boss)return null;
 // Accumulate fractional spawns instead of rolling a chance every frame.
 // Each model debuts once, then appears at increasingly short intervals.
 let pick=null;
 for(const v of variants){
   if(g.t<v.start)continue;
   const fraction=v.share*ramp(g.t,v.start,v.peak);
   const due=g.shares[v.sheet]=(g.shares[v.sheet]??1)+fraction;
   if(due>=1&&(!pick||due>g.shares[pick.sheet]))pick=v;
 }
 if(pick)g.shares[pick.sheet]--;
 return pick;
}
function spawn(a,r,kind='mob',role=''){
 const g=game,stage=Math.min(g.stage,4);
 const big=role==='breach'||(!role&&kind==='mob'&&g.t>30&&rand()<.09);
 const fast=!role&&kind==='mob'&&!big&&g.t>18&&rand()<.18;
 const variant=fast?null:chooseVariant(kind);
 const [hp,radius,speed]={
   hound:[12+stage*3,16,90+stage*5],
   mob:[big?7+stage*2:fast?2:1+Math.floor((stage+1)*.8),big?23:fast?11:15,(big?26:fast?76:37)+stage*6+rand()*10],
   chalk:[5+stage,14,64],vendor:[11+stage,17,48],fuse:[14+stage,18,48],boss:[850,39,81],
   ring:[4+stage*2,17,42],breach:[9+stage,24,52]
 }[role||kind];
 const health=Math.round((hp+(variant?.hp||0))*(1+.72*ramp(g.t,300,1140)));
 const m={kind,variant,x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r,hp:health,max:health,r:radius,speed,phase:rand()*8,flash:0,big,fast,
    cool:.5+rand()*.65,wind:0,dash:0,recover:0,slow:0,poison:0,seeds:0,stitches:0,cycle:0};
 g.mobs.push(m);return m;
}
function edgeSpawn(kind){
 const a=rand()*TAU;
 return spawn(a,Math.min((W*.5+36)/Math.abs(Math.cos(a)),(H*.54+36)/Math.abs(Math.sin(a))),kind);
}
function intercept(side){
 const g=game,wind=.8,run=150,lead=wind+run/HOUND_SPEED;
 // Predict a short arc, then freeze both the crossing and the charge direction.
 const half=g.turn*lead/2,heading=g.face+half;
 const reach=g.velocity*lead*(half?Math.sin(half)/half:1);
 const x=g.x+reach*Math.cos(heading),y=g.y+reach*Math.sin(heading);
 const lock=heading+side*PI/2;
 const m=spawn(0,0,'hound');
 Object.assign(m,{x:x-run*Math.cos(lock),y:y-run*Math.sin(lock),lock,
   attack:'rush',wind,total:wind,length:run*2,aimX:x,aimY:y});
 beep(625,210,.22,.06,'triangle');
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
   m.formation=ring;m.entry=edge;m.inward=a+PI;
 }
 g.nextBreach=Math.max(g.nextBreach,ring.end);
 beep(190,540,.35,.06,'triangle');
}
function scheduledWaves(){
 const g=game;
 if(g.encirclement&&g.t>=g.encirclement.end)g.encirclement=null;
 while(g.t>=RING_TIMES[g.ringIndex]){
   if(g.t-RING_TIMES[g.ringIndex]<.5)startRing();
   g.ringIndex++;
 }
 while(g.t>=HOUND_TIMES[g.houndIndex]){
   if(g.t-HOUND_TIMES[g.houndIndex]<.5){
     intercept(g.houndIndex%2?1:-1);
   }
   g.houndIndex++;
 }
}
function waves(dt){
 const g=game,stage=Math.floor(g.t/60);
 if(stage!==g.stage){
   g.stage=stage;
   if(stage<4){announce(stages[stage]);beep(280,690,.35,.05)}
 }
 const next=bosses[g.cleared];
 if(!g.boss&&next&&g.t>=next.at)startBoss(next);
 if(!g.linked&&g.t>=90&&g.team.length){
   g.linked=true;const p=g.team[0],f=friends[p.id];p.link=true;
   showTeam();announce(f.name+' · '+f.link);beep(400,930,.32,.05);
 }
 if(g.t>=180&&g.team.length===1){partners();return}
 if(!g.boss&&g.t>=g.restUntil){
   scheduledWaves();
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
     g.breach={x:g.x,y:g.y,life:1.6};
     beep(275,170,.34,.07,'triangle');
   }
 }
 if(g.breach&&(g.breach.life-=dt)<=0){
   const p=g.breach;g.breach=null;
   if(distance(g,p)<55)hurt(13);
   if(g.t>45)g.vent={x:p.x,y:p.y,end:g.t+VENT_DURATION};
   burst(p,'#ff714d',28);beep(130,27,.21,.11,'triangle');
   Object.assign(spawn(0,0,'mob','breach'),{x:p.x,y:p.y});
 }
 if(g.spawn<=0){
   const wave=g.boss?1.8+g.cleared*.35:g.t<g.restUntil?1:
     [2.1,3.2,4.2,5.2][stage]??(5.1+.8*(stage%5)+.55*Math.floor(stage/5));
   const surge=g.t%60>47&&!g.boss&&g.t>=g.restUntil;
   g.spawn=1/(wave+(surge?1.4:0));
   if(!g.encirclement&&g.mobs.length<106)edgeSpawn('mob');
 }
}
function hurt(amount){
 const g=game;if(g.immune>0)return;
 g.hp=Math.max(0,g.hp-amount*(1-g.guard));g.immune=1.15;g.shake=4;beep(160,42,.2,.11,'triangle');
 for(const o of g.mobs){
   if(o.kind==='boss'||o.wind>0||o.dash>0||o.formation||distance(g,o)>64)continue;
   const a=angle(g,o);o.x+=Math.cos(a)*36;o.y+=Math.sin(a)*36;
 }
}
function enemyStep(m,dt){
 const g=game,k=m.kind,boss=k==='boss',d=distance(g,m),a=angle(m,g);
 m.flash-=dt;m.slow-=dt;m.recover-=dt;
 if(d>Math.max(H*.9,580)&&!boss){m.hp=0;return}
 if(m.poison>0){m.poison-=dt;m.dot-=dt;if(m.dot<=0){m.dot=.6;hit(m,1);if(m.hp<=0)return}}
 let speed=m.speed*(m.slow>0?.48:1),dir=a;
 const rushSpeed=boss?410:k==='hound'?HOUND_SPEED:360;
 if(m.formation&&m.formation!==g.encirclement)m.formation=null;
 if(m.dash>0){
   m.dash-=dt;dir=m.lock;speed=rushSpeed;
   if(m.spec===bosses[2]&&g.t>=(m.trail||0)){
     bombAt(m,m.x,m.y);m.trail=g.t+.21;
   }
   if(m.dash<=0)m.recover=.55;
 }else if(m.wind>0){
   m.wind-=dt;speed=0;
   if(m.wind<=0){
     if(m.attack==='rush')m.dash=m.length/rushSpeed;
     else firePattern(m);
     m.cool=boss?1.45-.12*g.cleared:k==='chalk'?3.6:k==='vendor'?2.6:4;
     m.recover=.24;
   }
 }else if(m.recover>0)speed=0;
 else if(m.formation){
   dir=m.inward;
   const elapsed=g.t-m.formation.start;
   if(elapsed<1.1){
     const target=RING_RADIUS+(m.entry-RING_RADIUS)*(1-elapsed/1.1)**2;
     speed=Math.max(0,(distance(m,m.formation)-target)/dt);
   }
 }else if(k==='mob'&&m.variant&&d<114&&g.t>=g.shellReady&&!g.boss){
   // One active shell special at a time even in a packed formation.
   g.shellReady=g.t+4;
   m.wind=m.total=.68;m.lock=a;m.tx=g.x;m.ty=g.y;m.length=d+36;
   m.attack=m.variant.sheet==='hatch.webp'?'rush':'fuse';
   preparePattern(m);speed=0;
 }else if(k!=='mob'&&k!=='hound'){
   m.cool-=dt;
   const range=boss?205:k==='chalk'?192:185;
   if(boss&&d>225)speed=Math.min(256,110+(d-225)*1.7);
   if(d<range&&m.cool<=0){
     m.attack=boss?m.spec.attacks[m.cycle++%m.spec.attacks.length]:
       m.variant?m.variant.sheet.split('.')[0]:k==='chalk'?'rush':k==='fuse'?'fuse':'can';
     m.lock=a;m.tx=g.x;m.ty=g.y;m.length=d+(boss?104:83);
     preparePattern(m);
     m.wind=m.total=m.attack==='rush'?(boss?1.15:.89):boss?.92:.65;
     speed=0;
   }else if(k!=='chalk'&&d<(boss?110:145))speed=0;
 }
 if(m.boundUntil>g.t&&!boss&&!m.dash)speed=0;
 m.x+=Math.cos(dir)*speed*dt;m.y+=Math.sin(dir)*speed*dt;
 if(distance(g,m)<m.r+8&&g.immune<=0){
   hurt(boss?16:m.dash>0?11:m.big?9:5);
   if(m.variant?.sheet==='iron.webp'){g.bleedUntil=g.t+3;g.bleedTick=g.t+.6}
   if(m.variant?.sheet==='hatch.webp')g.slowUntil=g.t+1.2;
   if(m.variant?.sheet==='grate.webp')g.slowUntil=g.t+1.6;
 }
}
function hazards(dt){
 const g=game;
 if(g.t<g.bleedUntil&&g.t>=g.bleedTick){g.hp=Math.max(0,g.hp-(1-g.guard));g.bleedTick=g.t+.6}
 if(g.vent&&g.t>=g.vent.end)g.vent=null;
 if(g.vent&&distance(g,g.vent)<VENT_RADIUS)hurt(9);
 for(const p of g.cans){
   p.life-=dt;p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt;
   if(distance(g,p)<15){if(p.chill&&g.immune<=0)g.slowUntil=g.t+.65;hurt(8);p.life=0}
 }
 for(const p of g.bombs){
   p.life-=dt;
   if(p.life<2.7&&distance(g,p)<48)hurt(8);
 }
 g.bombs=g.bombs.filter(p=>p.life>0);g.cans=g.cans.filter(p=>p.life>0);
}
function loot(m){
 const g=game;
 if(m.kind==='boss')return;
 const drop=(type,value=0)=>g.drops.push({x:m.x,y:m.y,type,value});
 if(g.t>=g.nextCoin){
   drop('coin',m.variant||m.big?4:2);g.nextCoin=g.t+4+rand()*5;
 }
 if(g.t>=g.nextBox&&(rand()<.025||g.t>g.nextBox+24)){
   drop('chest');g.nextBox=g.t+72+rand()*48;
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
   if(p.type==='royal'||p.type==='coin'&&(d<90+g.pull||g.magnetUntil>g.t))p.pull=true;
   if(p.pull&&!p.final&&d>35){
     const step=Math.min(1,dt*Math.max(4,360/d));
     p.x+=(g.x-p.x)*step;p.y+=(g.y-p.y)*step;
   }
   if(!p.final&&d>42)return true;
   if(p.type==='coin'){bankCoins(p.value);beep(900,1550,.075,.032);return false}
   if(p.type==='chest'||p.type==='royal'){openBox(p);return false}
   const heal=p.type==='heart';
   if(heal){
     if(g.hp>=g.maxHP)return true;
     const gain=Math.min(g.maxHP-g.hp,30);
     g.hp+=gain;g.message='체력 +'+Math.ceil(gain);g.toast=g.t+1.6;
   }else{
     g.magnetUntil=g.t+6;
     for(const s of g.stars)s.pull=true;
   }
   beep(460,920,.23,.07);burst(g,heal?'#ff889d':'#80dcff',17);
   return false;
 });
}
function cluster(range){
 const g=game;
 if(g.boss&&distance(g,g.boss)<range)return g.boss;
 let best=0,mark;
 for(const m of g.mobs){
   if(m.hp<=0||distance(g,m)>range)continue;
   let count=0;
   for(const other of g.mobs)if((m.x-other.x)**2+(m.y-other.y)**2<65*65)count++;
   if(count>best){best=count;mark=m}
 }
 return mark;
}
function ring(m,color,r){
 game.rings.push({x:m.x,y:m.y,color,r,life:.33});
}
function seed(m,depth){
 if(m.hp<=0)return;
 m.seeds=Math.min(3,m.seeds+1);m.poison=3;m.dot=.4;
 if(depth>=3||m.seeds<3||game.hero!=='spore'&&!game.team.some(p=>p.id==='spore'&&p.link))return;
 const radius=game.hero==='spore'&&game.spec==='wide'?77:65;
 m.seeds=0;ring(m,'#aceb72',radius);
 for(const other of game.mobs){
   if(other.hp>0&&distance(m,other)<radius+other.r){
     hit(other,game.hero==='spore'?5+game.upgrade.power:6);
     if(other!==m)seed(other,depth+1);
   }
 }
}
function support(dt){
 const g=game;
 for(const p of g.team){
   if(p.id==='gear')continue;
   p.cool-=dt;if(p.cool>0)continue;
   const target=p.id==='thread'?nearest(g,270):cluster(258);
   if(!target){p.cool=.15;continue}
   if(p.id==='thread'){
     p.cool=1.45-.13*p.lv;p.volleys++;
     const n=3+2*Math.floor(p.lv/2);
     for(let i=0;i<n;i++){
       const a=angle(g,target)+(i-(n-1)/2)*.19;
       g.shots.push({x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),life:.55,needle:p.lv,hits:[]});
     }
     if(p.link&&p.volleys%3===0)p.pull=.56;
   }else{
     const glass=p.id==='glass';
     p.cool=(glass?4.7:3.7)-p.lv*.3;
     g.fields.push({x:target.x,y:target.y,type:p.id,r:63+p.lv*6,life:glass?3.1:2.6,tick:0,owner:p});
   }
 }
 for(const p of g.team){
   if(!(p.pull>0))continue;
   p.pull-=dt;
   if(p.pull<=0){
     let count=0;
     for(const m of g.mobs)if(m.stitches>0){
       g.threads.push({x:m.x,y:m.y,life:.24});hit(m,m.stitches*3);m.stitches=0;count++;
     }
     if(count)g.hp=Math.min(g.maxHP,g.hp+Math.min(2,count));
   }
 }
 for(const f of g.fields){
   f.life-=dt;f.tick-=dt;const glass=f.type==='glass';
   if(f.tick<=0){
     f.tick=glass?.55:.8;
     for(const m of g.mobs)if(distance(m,f)<f.r+m.r){
       if(glass){m.slow=.65;hit(m,f.owner.lv)}
       else{seed(m,0);hit(m,f.owner.lv*.7)}
     }
   }
   if(f.life<=0&&glass&&f.owner.link){
     ring(f,'#93efff',f.r+20);burst(f,'#a3faff',14);
     for(const m of g.mobs)if(distance(m,f)<f.r+20+m.r)hit(m,5+f.owner.lv*2);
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
 for(const p of g.fields){
   const color=friends[p.type].color;
   circle(p.x,p.y,p.r,color+'18',color+'a0',1.4);
   for(let i=0;i<15;i++){
     const a=i*2.4,x=p.x+Math.sin(a)*p.r*Math.sqrt(i/15),y=p.y+Math.cos(a)*p.r*Math.sqrt(i/15);
     if(p.type==='glass'){
       ctx.fillStyle='#b2edff99';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+3,y+4);ctx.lineTo(x-4,y+2);ctx.fill();
     }else circle(x,y+Math.cos(g.t*3+i)*4,3,'#bbff87a0');
   }
 }
 for(const p of g.rings){
   ctx.globalAlpha=p.life*3;circle(p.x,p.y,p.r*(1-p.life*2),null,p.color,3);ctx.globalAlpha=1;
 }
 for(const p of g.threads)segment(p.x,p.y,g.x,g.y,'#ff9dc7',2);
}
function chevrons(x,y,a,color,spacing){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineJoin='round';
 ctx.beginPath();
 for(let i=-1;i<=1;i++){
   const u=i*spacing;
   ctx.moveTo(u-5,-7);ctx.lineTo(u+2,0);ctx.lineTo(u-5,7);
 }
 ctx.lineWidth=5;ctx.strokeStyle='#10162a';ctx.stroke();
 ctx.lineWidth=2.7;ctx.strokeStyle=color;ctx.stroke();ctx.restore();
}
function danger(g){
 if(g.vent){
   const {x,y,end}=g.vent;
   const left=Math.max(0,end-g.t);
   ctx.save();ctx.translate(x,y);
   circle(0,0,VENT_RADIUS,'#ee441c65','#ff6638',2);
   ctx.lineWidth=3;ctx.strokeStyle='#ffda8a';
   ctx.beginPath();ctx.arc(0,0,VENT_RADIUS-3,-PI/2,TAU*left/VENT_DURATION-PI/2);ctx.stroke();
   circle(0,0,22,'#361922cf','#ff9752',2);
   for(let i=-1;i<=1;i++){
     const x=i*10,t=g.t*6+i*1.8;
     ctx.beginPath();ctx.moveTo(x,10);
     for(let j=0;j<=25;j++)ctx.lineTo(x+3*Math.sin(t+j*.26),10-j);
     ctx.lineWidth=2.4;ctx.strokeStyle='#ffe3ac';ctx.stroke();
   }
   ctx.restore();
 }
 for(const m of g.mobs){
   if(m.kind==='hound'&&m.dash>0){
     const dx=Math.cos(m.lock),dy=Math.sin(m.lock);
     segment(m.x-dx*57,m.y-dy*57,m.x,m.y,'#ff448d82',9);
     segment(m.x-dx*43,m.y-dy*43,m.x,m.y,'#ffdfef',2);
   }
   if(m.wind<=0)continue;
   const boss=m.kind==='boss';
   if(m.kind==='hound'){
     const dx=Math.cos(m.lock),dy=Math.sin(m.lock);
     const x=m.x+dx*m.length,y=m.y+dy*m.length;
     segment(m.x,m.y,x,y,'#ff277652',2*(m.r+8));
     for(const side of [-1,1]){
       const u=side*dy*(m.r+8),v=-side*dx*(m.r+8);
       segment(m.x+u,m.y+v,x+u,y+v,'#ff77ac',1.5);
     }
     circle(m.aimX,m.aimY,12+19*m.wind/m.total,null,'#ffdae9',2);
     chevrons(m.aimX,m.aimY,m.lock,'#ff99c5',10);
   }else if(m.attack==='rush'){
     const dx=Math.cos(m.lock)*m.length,dy=Math.sin(m.lock)*m.length;
     segment(m.x,m.y,m.x+dx,m.y+dy,boss?'#ff65483b':'#fff9de33',m.r*2);
     ctx.setLineDash([9,6]);segment(m.x,m.y,m.x+dx,m.y+dy,boss?'#ff8d6d':'#fffde2',2);ctx.setLineDash([]);
     circle(m.x,m.y,m.r+7,null,'#fffcec',1.4);
   }else{
     for(const a of m.rays)segment(m.x,m.y,m.x+Math.cos(a)*225,m.y+Math.sin(a)*225,m.tint+'89',1.5);
     for(const p of m.targets)circle(p.x,p.y,48,'#ffc03322','#ffcf69',1.6);
   }
 }
 for(const p of g.cans){
   if(p.tint){
     const dx=Math.cos(p.a),dy=Math.sin(p.a);
     segment(p.x-14*dx,p.y-14*dy,p.x,p.y,p.tint+'77',5);
     circle(p.x,p.y,6,p.tint,'#fff4ca',1.4);
     circle(p.x,p.y,2,'#513943');continue;
   }
   ctx.save();ctx.translate(p.x,p.y);circle(0,0,10,'#ff3c4244','#ffc2a1',1);
   ctx.rotate(p.life*8);ctx.fillStyle='#ff4847';ctx.fillRect(-5,-7,10,14);
   ctx.fillStyle='#fff8d9';for(const i of [-7,0,6])ctx.fillRect(-5,i,10,2);ctx.restore();
 }
 for(const p of g.bombs){
   const t=Math.min(1,(3.6-p.life)/.9);
   circle(p.x,p.y,48,t<1?'#ffc03322':'#ef912e60','#ffda58',2);
   if(t===1){
     for(let j=0;j<6;j++){
       const a=j*TAU/6+p.life*2;
       segment(p.x+Math.cos(a)*15,p.y+Math.sin(a)*15,p.x+Math.cos(a+.35)*40,p.y+Math.sin(a+.35)*40,'#ffe971',2);
     }
   }
   const x=p.fromX+(p.x-p.fromX)*t,y=p.fromY+(p.y-p.fromY)*t-70*Math.sin(PI*t);
   circle(x,y,8,'#341628','#ffce66',2);
   segment(x-3,y+4,x+3,y-4,'#fff5ad',3);
 }
 if(g.boss&&g.boss.hp>0){
   const b=g.boss,x=Math.max(-W/2+20,Math.min(W/2-20,b.x-g.x)),y=Math.max(-H*.46+140,Math.min(H*.54-40,b.y-g.y));
   if(x!==b.x-g.x||y!==b.y-g.y){
     ctx.save();ctx.translate(g.x+x,g.y+y);ctx.rotate(angle(g,b));ctx.fillStyle='#ff946e';
     ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,7);ctx.lineTo(-7,-7);ctx.closePath();ctx.fill();ctx.restore();
   }
 }
}
function drawEnemy(m,g){
 const boss=m.kind==='boss',regular=m.kind==='mob';
 const v=m.variant;
 const size=(regular?m.r*2.8:boss?m.spec.size:m.kind==='hound'?84:m.kind==='chalk'?76:m.kind==='fuse'?88:77)*(v?.scale||1);
 shadow(m,m.r);
 if(m.formation)circle(m.x,m.y,m.r+2,'#ffad4f25','#ffad4f',1.5);
 if(m.kind==='hound')circle(m.x,m.y,19,'#ff488428','#ff76ac',2);
 if(m.big||m.fast||boss)circle(m.x,m.y+4,m.r,null,boss?'#ff645c':m.big?'#ffa65b':'#ed858a99',boss?3:1.4);
 if(m.flash>0)ctx.globalAlpha=.57;
 const frame=!regular&&m.wind>0?8:!regular&&(m.dash>0||m.recover>0)?9:Math.floor(m.phase+g.t*(m.fast?16:10))%8;
 const facing=m.wind>0||m.dash>0?m.lock:angle(m,m.formation||g);
 sprite(boss?m.spec.image:v?v.image:img[m.kind],frame,m,size,facing,regular?-4:m.kind==='hound'?-8:-size*.23);
 ctx.globalAlpha=1;
 const y=m.y-(regular?34:size*.56);
 if(m.big||v&&m.hp<m.max){
   ctx.fillStyle='#101622';ctx.fillRect(m.x-15,y,30,3);
   ctx.fillStyle=v?.color||'#ff985b';ctx.fillRect(m.x-15,y,30*m.hp/m.max,3);
 }
 if(m.boundUntil>g.t)circle(m.x,m.y+3,m.r+2,null,'#8af08f',2);
 if(m.seeds)for(let j=0;j<m.seeds;j++)circle(m.x-5+5*j,y-4,2.5,'#a6fe76');
 if(m.stitches)segment(m.x-5,y+4,m.x+5,y+4,'#ff99c7',2);
}

