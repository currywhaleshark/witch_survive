'use strict';
// The event shares the first field's clock. A second field may fire later,
// but both footprints are locked when the warning appears.
const districtPatterns={
 train:{name:'야간 열차',hint:'선로 위아래로 피하세요',action:'열차 통과 중',r:34,delay:2.8,duration:1.8,color:'#ffb36e',alert:'warn',sound:'rush'},
 tide:{name:'소용돌이',hint:'물살에 적을 유인하세요',action:'별과 각인전을 모읍니다',r:154,delay:1,duration:5,color:'#79f5ee',alert:'mist',sound:'flood'},
 furnace:{name:'용광로 과열',hint:'파란 밸브 또는 원 밖으로',action:'냉각 성공 · 적 감속',r:140,delay:3.6,duration:3.5,color:'#ff9579',alert:'boiler',sound:'shatter'},
 dial:{name:'시계탑 종소리',hint:'시계판 안으로 유인하세요',action:'적과 탄환 정지',r:147,delay:1.5,duration:3.5,color:'#e0bdff',alert:'clockwork',sound:'reflect'}
};
const TRAIN_CAR=114,TRAIN_CARS=3,VALVE_RADIUS=26;

function streetTarget(g,start,reach=96,avoid=null){
 // Test the entire walk, not just the landing point of the valve.
 let best=0,point=null;
 for(let i=0;i<8;i++){
   const a=start+i*PI/4;
   const length=market?market.clearLength(g.shops,g,a,reach,market.PLAYER_R):reach;
   if(length<=best)continue;
   const candidate={x:g.x+Math.cos(a)*length,y:g.y+Math.sin(a)*length};
   if(avoid&&distance(candidate,avoid)<reach*1.4)continue;
   point=candidate;best=length;
   if(length>=reach)break;
 }
 return point||(avoid?null:{x:g.x,y:g.y});
}
function beginDistrictEvent(g,next){
 const kind=g.district.event,spec=districtPatterns[kind],elapsed=g.t-g.roundStart;
 const tier=Math.min(3,Math.floor((elapsed+1e-7)/300));
 let gap=0;
 if(kind==='train'&&tier>=2)gap=tier===2?1.6:.95;
 if(kind==='dial'&&tier===3)gap=1;
 // Reserve the longest possible sequence, even if the valve is never used.
 const end=elapsed+spec.delay+gap+spec.duration;
 const deadline=Math.min((next?.at??Infinity)-BOSS_WARNING,RING_TIMES[g.ringIndex]??Infinity,
   (HORDE_WAVES[g.hordeIndex]?.at??Infinity)-HORDE_WARNING);
 if(g.encirclement||g.horde||g.bossWarning||end>=deadline)return;
 // A skipped slot must not advance the actual sequence of track directions.
 const index=g.lastPattern?.tier===tier?g.lastPattern.index+1:0;
 g.lastPattern={tier,index};
 const heading=(1+index*2)*PI/4;
 const forward=tier&&g.velocity>0?g.face:heading;
 const field=(point,r=spec.r,offset=0)=>({
   kind,tier,r,x:point.x,y:point.y,start:g.t,trigger:g.t+spec.delay+offset,active:false
 });
 const p=g.districtEvent=field(g);
 if(kind==='train'){
   p.vertical=tier>0&&index%2===0;
   p.dir=(tier?Math.floor(index/2):index)%2?-1:1;
   if(tier>=2){
     p.second=field(g,p.r,gap);
     p.second.vertical=!p.vertical;p.second.dir=-p.dir;
   }
 }else if(kind==='tide'){
   Object.assign(p,streetTarget(g,forward));
   if(tier>=2){
     const other=streetTarget(g,angle(g,p)+PI,96,p);
     if(other){p.r=112;p.second=field(other,p.r)}
   }
 }else if(kind==='furnace'){
   const reach=tier?110:96;
   p.valve=streetTarget(g,tier?forward+PI/2:heading,reach);
   if(tier>=2)p.altValve=streetTarget(g,angle(g,p.valve)+PI,reach,p.valve);
 }else if(kind==='dial'){
   if(tier===1)Object.assign(p,streetTarget(g,forward));
   if(tier>=2){
     const ahead=streetTarget(g,forward,162);
     if(distance(g,ahead)>100){p.r=125;p.second=field(ahead,p.r,gap)}
   }
 }
 sfx(spec.alert);
}
function clockAt(g,o){
 const p=g.districtEvent;
 if(p?.kind!=='dial'||o.kind==='boss')return null;
 if(p.active&&distance(p,o)<=p.r)return p;
 const other=p.second;
 return other?.active&&distance(other,o)<=other.r?other:null;
}
function stoppedByClock(g,o){return !!clockAt(g,o)}

function enterTrain(g,p){
 // The camera is not vertically centered. Enter from just beyond the
 // visible edge and leave room for the tail on tall phone screens.
 const span=p.vertical?H:W;
 const edge=p.vertical?(p.dir>0?HERO_Y:1-HERO_Y):.5;
 p.entry=(p.vertical?g.y:g.x)-p.dir*(span*edge+36);
 p.speed=Math.max(810,(span+TRAIN_CAR*TRAIN_CARS+72)/districtPatterns.train.duration);
}
function runTrain(g,p){
 p.nose=p.entry+p.dir*(g.t-p.trigger)*p.speed;
 const onTrack=o=>{
   const behind=(p.nose-(p.vertical?o.y:o.x))*p.dir;
   const offset=p.vertical?o.x-p.x:o.y-p.y;
   return Math.abs(offset)<=p.r&&behind>=0&&behind<=TRAIN_CARS*TRAIN_CAR;
 };
 // A crossing is one hazard. Both trains still clear enemies independently.
 const event=g.districtEvent;
 if(!event.hit&&onTrack(g)){event.hit=true;hurt(16,p)}
 for(const m of g.mobs){
   if(!canHit(m)||m.kind==='boss'||m.kind==='elite'||!onTrack(m))continue;
   m.hp=0;defeatEnemy(m);
 }
}
function pullToTide(g,p,dt,release){
 // Each object follows one current even where the two circles overlap.
 function pull(o,speed){
   const other=p.second;
   const a=distance(o,p),b=other?distance(o,other):Infinity;
   const center=b<a?other:p,d=Math.min(a,b);
   if(d>center.r)return;
   if(release){o.pull=true;return}
   if(!d)return;
   const n=Math.min(1,speed*dt/d);
   o.x+=(center.x-o.x)*n;o.y+=(center.y-o.y)*n;
 }
 if(!release){
   pull(g,42);
   market?.resolve(g.shops,g,market.PLAYER_R);
   for(const m of g.mobs){
     if(m.anchored||m.phased||m.kind==='elite'||m.kind==='boss'||m.formation||m.wind>0||m.dash>0)continue;
     pull(m,112);
   }
 }
 for(const s of g.stars)if(!s.pull)pull(s,145);
 for(const d of g.drops)if(d.type==='coin'&&!d.pull)pull(d,145);
}
function stepField(g,p){
 if(p.finished)return;
 const spec=districtPatterns[p.kind];
 if(!p.active){
   const cooled=p.valve&&(distance(g,p.valve)<=VALVE_RADIUS||p.altValve&&distance(g,p.altValve)<=VALVE_RADIUS);
   if(!cooled&&g.t+1e-7<p.trigger)return;
   if(p.kind==='furnace'&&!cooled){
     if(distance(g,p)<=p.r)hurt(16,p);
     burst(p,'#ff8b46',32,true);sfx('vent');
     p.finished=true;return;
   }
   p.active=true;
   if(cooled)p.trigger=g.t;
   p.end=p.trigger+spec.duration;
   if(p.kind==='train')enterTrain(g,p);
   if(p===g.districtEvent||p.trigger!==g.districtEvent.trigger)sfx(spec.sound);
 }
 if(g.t+1e-7>=p.end){
   p.active=false;p.finished=true;
   if(p.kind==='dial'){
     // Only darts already touching the witch at release get grace.
     for(const shot of g.cans){
       if(distance(shot,p)<=p.r&&distance(shot,g)<15&&!stoppedByClock(g,shot))shot.clockGraceUntil=g.t+.3;
     }
   }
   return;
 }
 const age=Math.max(0,g.t-p.trigger);
 if(p.kind==='train')runTrain(g,p);
 if(p.kind==='tide'&&p.tier===3&&g.districtEvent.second)p.r=112+42*ramp(age,2.5,4);
 if(p.kind==='furnace'){
   if(p.tier===3)p.r=spec.r+70*ramp(age,0,1.5);
   for(const m of g.mobs)if(distance(m,p)<=p.r)m.slow=Math.max(m.slow,.2);
 }
}
function stepDistrictEvent(g,dt){
 const p=g.districtEvent;
 stepField(g,p);
 if(p.second)stepField(g,p.second);
 if(p.kind==='tide'&&(p.active||p.finished))pullToTide(g,p,dt,p.finished);
 if((p.second||p).finished)g.districtEvent=null;
}
function districtHint(p){
 const spec=districtPatterns[p.kind],second=p.second;
 if(p.kind==='train'){
   if(second){
     if(second.active)return second.vertical?'세로 열차 통과 중':'가로 열차 통과 중';
     const next=p.active?second:p;
     return (p.active?'다음은 ':'먼저 ')+(next.vertical?'세로 열차':'가로 열차');
   }
   if(!p.active&&p.vertical)return '선로 좌우로 피하세요';
 }else if(p.kind==='tide'&&second){
   if(!p.active)return '두 물살에 적을 유인하세요';
   if(p.tier===3)return '밀물 · 물살이 커집니다';
 }else if(p.kind==='furnace'){
   if(!p.active&&p.altValve)return '밸브 하나 또는 원 밖으로';
   if(p.active&&p.tier===3)return '냉각 확산 · 적 감속';
 }else if(p.kind==='dial'&&second){
   if(!p.active&&!p.finished)return p.tier===3?'두 시계가 차례로 멈춰요':'두 시계 안으로 유인하세요';
   if(!second.active)return '두 번째 종소리까지';
   if(p.finished)return '두 번째 시계만 정지';
 }
 return p.active?spec.action:spec.hint;
}
function updateDistrictNotice(g){
 const el=$('districtNotice'),p=g.districtEvent;
 if(!p){if(!el.hidden)el.hidden=true;return}
 const spec=districtPatterns[p.kind];
 const field=p.active||p.finished?p.second||p:p;
 const left=(field.active?field.end:field.trigger)-g.t;
 const hint=districtHint(p);
 const [title,desc,time]=el.children;
 if(el.hidden||desc.textContent!==hint){
   el.hidden=false;
   el.style.setProperty('--tone',p.kind==='furnace'&&p.active?'#84eaff':spec.color);
   title.textContent=p.second&&p.kind==='train'?'교차 열차':spec.name;desc.textContent=hint;
 }
 const seconds=(Math.max(1,Math.ceil(left*10-1e-6))/10).toFixed(1)+'초';
 if(time.textContent!==seconds)time.textContent=seconds;
 const duration=field.active?spec.duration:field.trigger-(field===p?p.start:p.trigger);
 el.style.setProperty('--remaining',Math.min(100,Math.ceil(left*100/duration))+'%');
}

function drawDistrictEvent(g){
 const p=g.districtEvent;
 // Keep the next moving train above the fading rails of the first.
 const onTop=p.kind==='train'&&p.second?.active;
 if(p.second&&!onTop)drawDistrictField(g,p.second);
 if(!p.finished)drawDistrictField(g,p);
 if(onTop)drawDistrictField(g,p.second);
 if(p.kind==='dial'){
   for(const shot of g.cans)if(stoppedByClock(g,shot))circle(shot.x,shot.y,12,null,'#ffe8a3',2);
 }
}
function drawDistrictField(g,p){
 const progress=p.active?Math.max(0,(g.t-p.trigger)/(p.end-p.trigger)):(g.t-p.start)/(p.trigger-p.start);
 const motion=market?.reduceMotion?0:g.t-p.start;
 ctx.save();
 ctx.translate(p.x,p.y);
 const later=p!==g.districtEvent&&p.trigger>g.districtEvent.trigger;
 ctx.globalAlpha=later&&!g.districtEvent.active&&!g.districtEvent.finished?.58:1;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.save();
 if(p.kind==='train')drawNightTrain(g,p,motion);
 else if(p.kind==='tide')drawWhirlpool(p,motion);
 else if(p.kind==='furnace')drawFurnace(p,motion);
 else drawClockFace(p,progress);
 ctx.restore();
 if(p.kind!=='train'){
   ctx.beginPath();ctx.arc(0,0,p.r,-PI/2,TAU*(1-progress)-PI/2);
   ctx.strokeStyle=p.active?'#fff3bc':'#fff6e2';ctx.lineWidth=3;ctx.stroke();
 }
 ctx.restore();
}
function drawNightTrain(g,p,t){
 if(p.vertical)ctx.rotate(PI/2);
 ctx.scale(p.dir,1);
 const origin=p.vertical?p.y:p.x;
 const center=((p.vertical?g.y:g.x)-origin)*p.dir;
 const half=p.vertical?H*Math.max(HERO_Y,1-HERO_Y):W/2;
 const left=center-half-12,right=center+half+12;
 ctx.fillStyle=p.active?'#101729a8':'#d7372454';
 ctx.fillRect(left,-p.r,right-left,p.r*2);
 for(let x=Math.floor(left/20)*20;x<right;x+=20){
   ctx.fillStyle='#27151ad4';ctx.fillRect(x,-27,8,54);
 }
 for(const side of [-1,1]){
   const y=side*p.r;
   segment(left,y,right,y,'#69231f',6);
   segment(left,y,right,y,'#ff8b4a',3);
   segment(left,side*19,right,side*19,'#201c29',5);
   segment(left,side*19,right,side*19,'#d0b8a0',2);
   for(let x=Math.floor(left/28)*28;x<right;x+=28)segment(x,y,x+13,y,'#ffeca5',3);
 }
 if(!p.active){
   for(let x=Math.floor(left/48)*48+t*60%48-24;x<right;x+=48){
     for(const side of [-1,1]){
       segment(x-10,side*10,x,0,'#741609',8);
       segment(x-10,side*10,x,0,'#ffed9a',4);
     }
   }
   return;
 }
 ctx.translate((p.nose-origin)*p.dir,0);
 const lamp=ctx.createLinearGradient(0,0,92,0);
 lamp.addColorStop(0,'#ffef9bbd');lamp.addColorStop(1,'#ffe98900');
 ctx.fillStyle=lamp;ctx.beginPath();ctx.moveTo(-6,-14);ctx.lineTo(92,-38);ctx.lineTo(92,38);ctx.lineTo(-6,14);ctx.fill();
 for(let i=0;i<TRAIN_CARS;i++){
   ctx.fillStyle='#12121e';ctx.fillRect(-TRAIN_CAR,-11,20,22);
   ctx.beginPath();ctx.roundRect(-TRAIN_CAR+5,-30,TRAIN_CAR-5,60,i?6:[5,16,16,5]);
   ctx.fillStyle='#334a59';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#0c1720';ctx.stroke();
   ctx.fillStyle='#9ec5c0';ctx.fillRect(-106,-28,93,6);
   ctx.fillStyle='#f6924a';ctx.fillRect(-108,14,105,6);
   ctx.fillStyle='#ffdfa6';ctx.fillRect(-108,13,105,2);
   for(let x=-99;x<-15;x+=23){
     ctx.fillStyle='#172632';ctx.fillRect(x-2,-16,22,24);
     ctx.fillStyle=x===-53?'#6ba9ac':'#fed078';ctx.fillRect(x,-14,18,19);
     ctx.fillStyle='#fffcce';ctx.fillRect(x,-14,18,4);
     ctx.fillStyle='#32495a';ctx.fillRect(x+8,-14,2,19);
   }
   ctx.fillStyle='#253847';ctx.fillRect(-69,-24,33,3);
   for(const x of [-88,-24]){
     ctx.fillStyle='#142738';ctx.fillRect(x-12,22,24,7);
     for(const dx of [-7,7])circle(x+dx,26,4,'#495969','#0c1928',2);
   }
   if(!i){
     ctx.fillStyle='#102936';ctx.fillRect(-10,-12,8,24);
     for(const y of [-15,15])circle(-5,y,4,'#fffcd2','#ffad42',2);
   }
   ctx.translate(-TRAIN_CAR,0);
 }
}
function drawWhirlpool(p,t){
 const r=p.r;
 const water=ctx.createRadialGradient(0,0,6,0,0,r);
 water.addColorStop(0,'#051928cc');water.addColorStop(.45,p.active?'#07749b88':'#09699640');
 water.addColorStop(1,p.active?'#20d9d853':'#24ccc623');
 circle(0,0,r,water,'#74f5ebc9',2);
 ctx.rotate(-t*(p.active?1.4:.45));
 for(let i=0;i<5;i++){
   ctx.rotate(TAU/5);
   ctx.beginPath();ctx.moveTo(r-7,0);
   ctx.bezierCurveTo(r*.7,r*.93,-r*.73,r*.44,-r*.3,-r*.1);
   ctx.quadraticCurveTo(-18,-41,6,-12);
   ctx.strokeStyle=p.active?'#64edeb97':'#9cefff65';ctx.lineWidth=p.active?4:2;ctx.stroke();
   ctx.beginPath();ctx.moveTo(r-19,18);ctx.quadraticCurveTo(r*.52,r*.68,0,r*.49);
   ctx.strokeStyle='#abfff589';ctx.lineWidth=1.5;ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,r-6,.62,.94);ctx.strokeStyle='#d6fffa';ctx.lineWidth=2;ctx.stroke();
   circle(r*.8,29,3,'#efffffce');circle(r*.82,20,1.5,'#efffffab');
 }
 circle(0,0,15,'#08253baf','#a9ffff',2);
}
function drawFurnace(p,t){
 const r=p.r,hot=!p.active,color=hot?'#ff7936':'#72e2ff';
 circle(0,0,r,hot?'#d9391950':'#3aacd941',color,2);
 ctx.save();
 ctx.rotate(t*.2);
 for(let i=0;i<24;i++){
   ctx.rotate(PI/12);
   segment(r-17,4,r-8,-3,color,5);
   if(i%3===0){
     segment(r-30,0,r-61,0,color+'aa',2);
     circle(r-61,0,3,'#142f35',color,1.5);
   }
 }
 ctx.restore();
 if(!hot)return;
 drawValve(p,p.valve,t);
 if(p.altValve)drawValve(p,p.altValve,t);
}
function drawValve(p,valve,t){
 const x=valve.x-p.x,y=valve.y-p.y;
 ctx.save();
 segment(0,0,x,y,'#2c2028',9);segment(0,0,x,y,'#b98c70',4);
 ctx.translate(x,y);
 segment(-7,-41,0,-35,'#bffcff',4);segment(7,-41,0,-35,'#bffcff',4);
 circle(0,0,VALVE_RADIUS+3,'#0dbff751','#65f9ff99',5);
 circle(0,0,VALVE_RADIUS,'#073666','#e1ffff',2);
 ctx.rotate(-t*.65);
 for(let j=0;j<6;j++){
   ctx.rotate(PI/3);
   segment(0,0,18,0,'#bafaff',3);
   circle(18,0,3,'#cbffff');
 }
 circle(0,0,16,null,'#30d8ff',4);circle(0,0,5,'#48d6fa','#fcffff',2);
 ctx.restore();
}
function drawClockFace(p,progress){
 const r=p.r,brass=p.active?'#ffe8a3':'#d1a6ff';
 circle(0,0,r,p.active?'#3b26678c':'#562f784f',brass,2);
 circle(0,0,r-19,null,brass+'77',1);
 ctx.save();
 for(let i=0;i<60;i++){
   const major=i%5===0;
   segment(0,r-5,0,r-(major?16:10),brass,major?3:1);
   ctx.rotate(TAU/60);
 }
 ctx.font='bold 16px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffeeb9';
 ctx.fillText('XII',0,33-r);ctx.fillText('VI',0,r-33);
 ctx.fillText('III',r-33,0);ctx.fillText('IX',33-r,0);
 ctx.rotate(p.active?0:TAU*(progress-1));
 segment(0,12,0,40-r,brass,4);
 ctx.rotate(p.active?0:(progress-1)*PI/2);
 segment(0,10,0,-69,'#fff5c9',5);
 circle(0,0,7,'#553b74',brass,3);
 ctx.restore();
}

// The old town repeats a pair of stopped hands. Collision and paint share
// their world positions, so leaving the shadow immediately restores speed.
const OLD_HANDS=[[47/60,147],[(4+47/60)/12,97]].map(([turn,length])=>({
 x:Math.sin(turn*2*Math.PI)*length,y:-Math.cos(turn*2*Math.PI)*length
}));
function townClock(g){
 return {x:Math.round((g.x-65)/480)*480+65,y:Math.round((g.y-110)/520)*520+110};
}
function inClockShadow(g){
 const o=townClock(g);
 return OLD_HANDS.some(h=>onAttackLine(g,o,{x:o.x+h.x,y:o.y+h.y},10));
}
function drawTownShadows(g){
 const o=townClock(g);
 ctx.save();ctx.lineCap='round';
 for(let i=-Math.ceil(W/960);i<=Math.ceil(W/960);i++)for(let j=-Math.ceil(H/1040);j<=Math.ceil(H/1040);j++){
   const x=o.x+i*480,y=o.y+j*520;
   if(Math.abs(x-g.x)>W*.5+165||Math.abs(y-g.y)>H*.54+165)continue;
   circle(x,y,151,null,'#ad87634f',2);
   ctx.save();ctx.translate(x,y);
   for(let n=0;n<12;n++){ctx.rotate(PI/6);segment(0,-150,0,-142,'#dbad766b',2)}
   for(const h of OLD_HANDS){
     segment(0,0,h.x,h.y,'#b6aeff7a',22);segment(0,0,h.x,h.y,'#100d27da',20);
     segment(0,0,h.x,h.y,'#575078',1);
     circle(h.x*.78,h.y*.78,5,'#1c1733','#a794c3',1.5);
   }
   circle(0,0,13,'#100e20','#bd9969',2);circle(0,0,5,'#a5835d');ctx.restore();
 }
 if(inClockShadow(g))circle(g.x,g.y,20,null,'#c2b4ff',2);
 ctx.restore();
}

// One burning edge at a time. The inner lane stays clear even in the last act.
function stepDeckFire(g){
 if(g.boss||g.bossWarning||g.victory){g.deckFire=null;return}
 if(g.deckFire&&g.t>=g.deckFire.end)g.deckFire=null;
 if(!g.deckFire&&g.t>=(g.nextFlame??23)&&!g.encirclement&&g.t>=g.restUntil){
   const turn=g.flameTurn??0,tier=Math.min(3,Math.floor((g.t-g.roundStart)/300));
   const vertical=turn%2===1,sign=turn%4<2?-1:1;
   const edge=vertical?g.district.bounds.x:g.district.bounds.y;
   g.deckFire={vertical,sign,edge,depth:70+15*tier,at:g.t+2.6,end:g.t+6.6};
   g.nextFlame=g.t+23-tier*2;g.flameTurn=turn+1;sfx('hiss');
 }
 const p=g.deckFire;
 if(!p||g.t<p.at)return;
 if(p.sign*(p.vertical?g.x:g.y)>p.edge-p.depth)hurt(12,g);
}
function drawDeckFire(g,b){
 const p=g.deckFire;
 if(!p)return;
 const live=g.t>=p.at,w=p.vertical?b.y:b.x;
 ctx.save();
 if(p.vertical)ctx.rotate(-PI/2);
 ctx.scale(1,p.sign);
 const y=p.edge-p.depth;
 const grad=ctx.createLinearGradient(0,y,0,p.edge);
 grad.addColorStop(0,live?'#e538215e':'#ff363322');grad.addColorStop(1,live?'#de3103ed':'#ff5e284f');
 ctx.fillStyle=grad;ctx.fillRect(-w,y,2*w,p.depth);
 if(!live)ctx.setLineDash([9,5]);
 segment(-w,y,w,y,live?'#ffdf70':'#ff7042',3);ctx.setLineDash([]);
 if(!live){
   const line=y+p.depth*(p.at-g.t)/2.6;
   segment(-w,line,w,line,'#ffd48f',2);
 }
 for(let x=10-w;x<w;x+=20){
   if(live)drawFlame(x,p.edge-7,p.depth*.7,g.t+x);
   else{segment(x-5,y+14,x,y+6,'#ffda93',2);segment(x+5,y+14,x,y+6,'#ffda93',2)}
 }
 ctx.restore();
}
function drawFlame(x,y,h,t){
 const phase=market?.reduceMotion?x:t*6,sway=Math.sin(phase);
 const height=h*(.86+.14*Math.sin(phase*1.45)),w=h*.26;
 function tongue(u,v,a,r,bend,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(u-r,v);
   ctx.bezierCurveTo(u-r*1.7,v-a*.52,u+r*.16,v-a*.45,u+bend,v-a);
   ctx.bezierCurveTo(u+r*1.9,v-a*.42,u+r*.82,v-a*.3,u+r,v);
   ctx.quadraticCurveTo(u,v+r*.33,u-r,v);ctx.fill();
 }
 tongue(x,y,height,w,sway*w,'#ff521ada');
 tongue(x-w,y,height*.6,w*.65,-w*.5,'#ff8821de');
 tongue(x+w,y,height*.72,w*.66,sway*w*.65,'#ff8929df');
 tongue(x,y,height*.63,w*.78,sway*w*.6,'#ffcb55');
 tongue(x,y,height*.32,w*.45,0,'#fff7cb');
 circle(x+Math.cos(phase)*w,y-height*.86,h*.035,'#ffdc85');
}
function drawDistrictGround(g,ox,oy){
 if(g.district.art===9){drawTownShadows(g);return}
 const b=g.district.bounds;
 if(!b)return;
 const deck=Number.isFinite(b.x),left=-ox-2,top=-oy-2,right=left+W+4,bottom=top+H+4;
 const w=deck?b.x:Math.max(Math.abs(left),Math.abs(right));
 const t=market?.reduceMotion?0:g.t;
 ctx.save();
 // Clip the surrounding water and stonework to the outside of the play area.
 ctx.beginPath();ctx.rect(left,top,W+4,H+4);ctx.rect(-w,-b.y,2*w,2*b.y);
 ctx.clip('evenodd');
 ctx.fillStyle=deck?'#0a192b':'#0c1b25';ctx.fillRect(left,top,W+4,H+4);
 if(deck){
   for(let y=Math.floor(top/14)*14;y<bottom;y+=14)for(let x=Math.floor(left/90)*90;x<right;x+=90){
     const u=x+23*Math.sin(y*6.3+t*.43);
     segment(u,y,u+28+13*Math.cos(y),y-2,y%42?'#376f842e':'#54859d45',2);
   }
   // Raised bridge with warm portholes, aft wake and a double rail.
   ctx.fillStyle='#422b33';ctx.fillRect(-135,-b.y-89,270,89);
   for(let x=-109;x<=109;x+=31){
     ctx.fillStyle='#f4a352';ctx.fillRect(x,-b.y-65,20,17);
     ctx.fillStyle='#8c4430';ctx.fillRect(x,-b.y-51,20,3);
   }
   segment(-139,-b.y-87,139,-b.y-87,'#b16444',5);
   for(const sign of [-1,1]){
     const x=sign*b.x;
     segment(x,-b.y,x,b.y,'#382832',26);segment(x,-b.y,x,b.y,'#e6a865',5);
     for(let y=-b.y;y<b.y;y+=44)segment(x,y,x+11*sign,y,'#b17149',5);
   }
 }
 const begin=Math.floor(Math.max(-w,left)/48)*48,end=Math.min(w,right);
 for(const sign of [-1,1]){
   ctx.save();ctx.scale(1,sign);
   ctx.translate(0,b.y);
   if(!deck){
     for(let y=0;y<144;y+=18){
       for(let x=begin-24;x<end;x+=48){
         ctx.fillStyle=y%36?'#283341':'#303847';ctx.fillRect(x+y%36,1+y,46,16);
       }
     }
     for(let x=begin-192;x<end+110;x+=48){
       if(x%192)continue;
       circle(x,73,49,'#101e29','#46505c',9);
       ctx.fillStyle='#072a37';ctx.fillRect(x-45,72,90,70);
       for(let j=-3;j<=3;j++)segment(x+j*11,51,x+j*11,129,'#364954',4);
       circle(x+64,44,8,'#133f46','#b18742',3);circle(x+64,44,5,'#87ffee');
       for(let i=0;i<6;i++)segment(x-22+7*Math.sin(t+i),88+i*9,x+26,87+i*9,'#32829677',2);
     }
   }
   segment(-w,7,w,7,deck?'#4b2d28':'#2c5763',16);
   segment(-w,0,w,0,deck?'#ffc476':'#81c5bc',3);
   segment(-w,14,w,14,deck?'#a36540':'#528987',2);
   for(let x=begin;x<=end;x+=48){
     segment(x,0,x,15,deck?'#d3925c':'#56757b',4);
     if(deck&&x%144===0){
       ctx.save();ctx.translate(x,sign<0?17:43);ctx.scale(1,sign);
       drawFlame(0,0,34,x+t);ctx.restore();
     }
   }
   ctx.restore();
 }
 ctx.restore();
 if(deck)drawDeckFire(g,b);
}
