'use strict';
// Cast coordinates are in world space. Only the sniper locks late.
// All stationary strikes use the existing shared preview / collision geometry.
function planRegionalBoss(g,b,rage,{origin:o,target:t,shift,mark,strip,ray}){
 const a=b.lock,side=a+PI/2,at=g.t+b.total;
 const cast=(duration,props={})=>{
   b.cast={type:b.attack,at,until:at+duration,...props};
   return b.cast;
 };
 const line=(p,dir,len,r,delay=0,props)=>mark(p,r,delay,shift(p,dir,len),0,props);
 const spokes=(count,dir,r,delay=0)=>{
   for(let i=0;i<count;i++)ray(dir+i*TAU/count,r,delay);
 };
 const row=(r,gap,count,dt)=>{
   for(let i=0;i<count;i++)mark(shift(t,side,(i-(count-1)/2)*gap),r,i*dt);
 };
 // The predicted turns and the travelling boss use the same clipped segments.
 function run(turn){
   const move=cast(0,{legs:[],radius:turn==='bulkhead'?52:turn==='weave'?15:29});
   const leg=(from,dir,length,delay)=>{
     const len=market?market.clearLength(g.shops,from,dir,length,b.r):length;
     const end=shift(from,dir,len),duration=len/405;
     const until=at+delay+duration;
     const web=turn==='weave';
     const lane=mark(from,move.radius,delay,end,0,{until:until+(web?1.1:.05),travel:!web,web});
     move.legs.push({from,end,dir,start:at+delay,until,lane});
     move.until=until;
     return end;
   };
   if(turn==='flank'){
     const dir=market&&market.clearLength(g.shops,o,side,84,b.r)<68?side-PI:side;
     const corner=leg(o,dir,84,0);
     leg(corner,angle(corner,t),distance(corner,t)+96,move.until-at+.18);
   }else if(turn==='bulkhead'){
     // The jaws sweep a wide lane up to the rail. Leave both flanks open.
     const dir=Math.abs(o.x-t.x)>Math.abs(o.y-t.y)?(t.x>o.x?0:PI):(t.y>o.y?PI/2:-PI/2);
     leg(o,dir,560,0);
   }else if(turn==='ricochet'){
     // Reflect once on the deck, even for a shot parallel to one of its rails.
     const bounds=g.district.bounds;
     const edge=dir=>Math.min(...['x','y'].map((key,i)=>{
       const v=i?Math.sin(dir):Math.cos(dir);
       return v?(Math.sign(v)*(bounds[key]-b.r)-o[key])/v:Infinity;
     }));
     const corner=leg(o,a,Math.max(0,edge(a)),0);
     const bounce=Math.abs(corner.x)>=bounds.x-b.r-.01?PI-a:-a;
     const end=leg(corner,bounce,205,move.until-at+.22);
     mark(end,65,move.until-at+.46);
   }else{
     const end=leg(o,a,distance(o,t)+35,0);
     const dir=market&&market.clearLength(g.shops,end,side,157,b.r)<100?side-PI:side;
     leg(end,dir,157,move.until-at+.26);
   }
 }
 switch(b.attack){
 // Riverside court
 case 'flank':
   run('flank');break;
 case 'pounce':
   mark(t,57);mark(shift(t,side,(b.cycle%2?1:-1)*93),46,.48);break;
 case 'weave':
   run('weave');break;
 case 'webCross':
   strip(t,a,149,16);strip(t,side,149,16,.62);break;
 case 'gust':
   cast(2.6,{from:a-.6,angle:a-.6,length:217,width:.55});break;
 case 'fanBlades':
   spokes(5,a,13);break;
 case 'duet':
   for(const sign of [-1,1])line(shift(o,side,42*sign),a,335,22,sign===1?.68:0);
   break;
 case 'choralWave':
   // Each short chord is a piece of a ring. Leave a full running lane in it.
   for(let n=0;n<(rage?2:1);n++){
     const radius=122+76*n;
     for(let i=1;i<13;i++){
       const dir=a+(i+.5)*TAU/14;
       mark(shift(o,dir-PI/14,radius),16,n*.65,shift(o,dir+PI/14,radius));
     }
   }
   break;
 case 'resonance':
   mark(t,52);mark(t,145,.64,null,102);break;
 // Aqueduct
 case 'ambush':
   mark(t,57,0,null,0,{cold:true});cast(.22,{end:t});break;
 case 'undertow':
   for(const dx of [-90,0,90])mark({x:t.x+dx,y:t.y},41,.24*(1+dx/90),null,0,{cold:true});
   break;
 case 'jet':
   line(shift(t,PI,255),0,510,32,0,{water:true});break;
 case 'pipeBurst':
   mark(t,54);mark(o,134,.65,null,94);break;
 case 'surge':
   for(const n of [-1,0,1]){
     line(o,a+n*.59,293,19,0,{push:42,water:true});
     if(n)line(o,a+n*.59,293,19,1.25,{push:35,water:true});
   }
   break;
 case 'seamLash':
   ray(a,19);strip(t,0,151,17,.62);break;
 case 'glassRain':
   row(37,84,3,.3);break;
 case 'clothSweep':
   mark(o,122);mark(o,199,.63,null,155);break;
 // Salvage yard
 case 'wire':
   strip(t,side,151,18);mark(shift(t,side,-151),42);mark(shift(t,side,151),42);break;
 case 'shortCircuit':
   row(43,121,3,.22);break;
 case 'snipe':
   b.sight=line(o,a,410,14,0,{until:at+.2,snipe:true});
   aimThroughCover(g,b);break;
 case 'crossfire':
   for(const offset of [-.26,.26]){
     const dir=a+offset,len=coverLength(g,o,dir,348);
     line(o,dir,len,16);
   }
   break;
 case 'frequency':
   spokes(4,PI/4,16);spokes(4,0,16,1.14);break;
 case 'staticStorm':
   for(let i=0;i<4;i++)mark(shift(t,a,i*63),38,i*.27);
   break;
 case 'scan':
   cast(2.65,{from:a-1.16,angle:a-1.16,length:365});break;
 case 'broadside':
   for(const n of [-1,0,1])strip(shift(t,0,n*108),PI/2,194,18,(n+1)*.29);
   break;
 // Cargo deck
 case 'bulkhead':
   run('bulkhead');break;
 case 'hatchSlam':
   strip(t,0,188,38);break;
 case 'ricochet':
   run('ricochet');break;
 case 'ignition':
   mark(t,71);mark(t,153,.72,null,115);break;
 case 'press':{
   const x=Math.max(-190,Math.min(190,t.x));
   for(const n of [-1,1])strip({x:x+n*105,y:0},PI/2,225,51);
   strip({x,y:0},PI/2,225,51,1.4);break;
 }
 case 'piston':
   for(const n of [-1,1])strip(shift(t,PI/2,n*62),0,181,36);
   break;
 case 'blueFire':
   for(const n of [-1,0,1]){
     const dir=a+n*.57;
     line(o,dir,coverLength(g,o,dir,580),21,0,{blue:true});
   }
   break;
 case 'pressure':{
   // Place a lit valve on the rail nearest the witch. No interaction key.
   const {x,y}=g.district.bounds;
   const valve=Math.abs(t.x)/x>Math.abs(t.y)/y?
     {x:(t.x<0?-1:1)*(x-48),y:Math.sign(t.y)*118}:
     {x:(t.x<0?-1:1)*138,y:(t.y<0?-1:1)*(y-48)};
   cast(8,{valve});break;
 }
 case 'firebox':
   mark(t,64);spokes(5,a+.5,16,.53);break;
 // Old town
 case 'feathers':
   for(const n of [-1.5,-.5,.5,1.5])ray(a+n*.51,12);
   cast(.85,{from:o,end:t,delay:.72});mark(t,52,.72);break;
 case 'plumage':
   spokes(6,a,14);break;
 case 'leap':
   mark(t,59);cast(.25,{from:o,end:t,delay:0});
   for(let i=0;i<4;i++)line(t,i*PI/2,170,16,.5);
   break;
 case 'stoneFall':
   row(51,116,3,.24);break;
 case 'lampBeam':
   line(o,a,407,26,0,{blue:true,until:at+1.68});break;
 case 'wisps':
   for(let i=0;i<4;i++)mark(shift(t,side+i*PI/2,78),44,.22*i);
   break;
 case 'keyThrust':
   ray(a,22);mark(t,75,.7);
   if(rage)gateArc(1.56);
   break;
 case 'shieldDrop':
   mark(t,81);mark(t,166,.65,null,125);break;
 case 'gateSweep':
   gateArc(0);break;
 }
 function gateArc(delay){
   for(let i=-3;i<=3;i++)line(o,a+i*PI/6,154,24,delay+.08*(i+3));
 }
}

// A fine ray stops at a solid hull. Let a witch standing just behind it
// make use of cover without being grazed by the rounded end of the beam.
function coverLength(g,p,a,len){
 return market?market.clearLength(g.shops,p,a,len,.01):len;
}
function aimThroughCover(g,b){
 const a=b.lock=angle(b,g),len=coverLength(g,b,a,410);
 b.sight.end={x:b.x+len*Math.cos(a),y:b.y+len*Math.sin(a)};
}
function pushAlong(g,a,length){
 const step=market?market.clearLength(g.shops,g,a,length,market.PLAYER_R):length;
 g.x+=step*Math.cos(a);g.y+=step*Math.sin(a);
 market?.resolve(g.shops,g,market.PLAYER_R);
}
function bossTimedMark(b,p,r,at,wind){
 b.strikes.push({x:p.x,y:p.y,r,inner:0,at,until:at+.24,wind});
}
function advanceRegionalBoss(g,b,dt){
 if(b.spec.sheet==='warden.webp'&&!b.split&&b.hp<=b.max/2)splitWarden(g,b);
 const c=b.cast;
 if(!c)return;
 const age=g.t-c.at;
 if(c.end&&c.from&&!c.landed){
   // Lift off late enough to reveal the marked landing site before impact.
   const t=Math.max(0,Math.min(1,1+(age-c.delay)/.48));
   b.x=c.from.x+(c.end.x-c.from.x)*t;
   b.y=c.from.y+(c.end.y-c.from.y)*t;
   b.airHeight=4*t*(1-t)*(c.type==='leap'?76:52);
 }
 if(age<0)return;
 const progress=c.until<=c.at?1:Math.min(1,age/(c.until-c.at));
 if(c.legs){
   for(const leg of c.legs){
     if(g.t<leg.start||leg.done)continue;
     if(!leg.started){leg.started=true;sfx('bossRush')}
     const t=leg.until<=leg.start?1:Math.min(1,(g.t-leg.start)/(leg.until-leg.start));
     const prev={x:b.x,y:b.y};
     b.x=leg.from.x+(leg.end.x-leg.from.x)*t;
     b.y=leg.from.y+(leg.end.y-leg.from.y)*t;
     b.lock=leg.dir;
     if(leg.lane.web){
       // Lay the damaging thread behind the spider as it advances.
       leg.lane.tip={x:b.x,y:b.y};
     }else if(!leg.hit&&onAttackLine(g,prev,b,c.radius)){
       hurt(enemyAttack(b).rush,b);leg.hit=true;
     }
     if(t>=1)leg.done=true;
   }
 }else if(c.end){
   if(!c.landed&&age>=(c.delay||0)){
     b.x=c.end.x;b.y=c.end.y;b.airHeight=0;market?.resolve(g.shops,b);
     c.landed=true;b.touchAfter=g.t+.58;
     burst(b,b.spec.glow,12);
   }
 }else if(c.type==='gust'){
   b.lock=c.angle=c.from+TAU*progress;
   const diff=angle(b,g)-c.angle;
   if(distance(b,g)<c.length&&Math.cos(diff)>Math.cos(c.width)){
     if(!c.hit){hurt(enemyAttack(b).ranged,b);c.hit=true}
     pushAlong(g,angle(b,g),dt*146);
   }
 }else if(c.type==='scan'){
   b.lock=c.angle=c.from+TAU*progress;
   const length=coverLength(g,b,c.angle,c.length);
   const tip={x:b.x+length*Math.cos(c.angle),y:b.y+length*Math.sin(c.angle)};
   const d=distance(b,g);
   if(!c.found&&onAttackLine(g,b,tip,14)&&coverLength(g,b,angle(b,g),d)>=d-.01){
     c.found=true;
     bossTimedMark(b,g,67,g.t+1.05,1.05);sfx('warn');
   }
 }else if(c.type==='pressure'){
   if(distance(g,c.valve)<33&&g.t<=c.until+1e-7){
     b.openUntil=g.t+3.2;
     b.recover=3.2;b.cast=null;
     burst(b,'#99faff',18);sfx('vent');announce('압력 해제 · 주기관 약화');
     return;
   }
   if(progress>=1){
     // One last warning, followed by a local blast with a safe outer deck.
     bossTimedMark(b,b,190,g.t+1.1,1.1);
     sfx('windup');
   }
 }
 if(progress>=1){b.cast=null;b.recover=.42}
}

// Spawn once. Each piece stays on its own bank and follows horizontally.
// Pieces are normal auto-targetable enemies with no separate boss timer.
const seamArt={sheet:'seam.webp',size:87,lift:15};
function splitWarden(g,b){
 b.split=true;b.loose=0;
 for(const bank of [-1,1]){
   const x=b.x+bank*86,y=bank*133;
   const m=spawn(angle(g,{x,y}),hypot(g.x-x,g.y-y),'mob');
   const hp=Math.ceil(b.max*.026);
   Object.assign(m,{x,y,foe:seamArt,variant:null,big:false,fast:false,bank,summoned:true,
     anchored:true,arriving:.8,lock:angle(m,g),hp,max:hp,r:18,cool:bank===1?2.1:.65});
 }
 sfx('hiss');announce('천과 유리 조각을 깨면 파수꾼이 약해집니다');
}
function stepSeam(g,m,dt){
 const b=g.boss;
 if(!b||b.hp<=0){m.hp=0;return}
 m.lock=angle(m,g);
 const dx=g.x-m.x;
 if(Math.abs(dx)>82)m.x+=Math.sign(dx)*Math.min(Math.abs(dx)-82,dt*(Math.abs(dx)>250?204:114));
 m.cool-=dt;
 if(m.cool>0||Math.abs(dx)>239)return;
 m.cool=4.2;
 if(m.bank<0){
   // The cloth piece sweeps a short section of the upper path.
   bossTimedMark(b,m,96,g.t+.98,.98);
 }else{
   for(const side of [-1,0,1])bossShot(g,m,'shard',m.lock+side*.38,enemyAttack(m).ranged);
 }
 m.recover=.35;sfx(m.bank<0?'windup':'gold');
}

// Foreground cues stay legible over allied attacks, including reduced motion.
function drawRegionalBoss(g,b){
 const c=b.cast;
 if(b.openUntil>g.t||b.loose)circle(b.x,b.y,b.r+6,null,'#83ffe1',3);
 if(!c)return;
 const active=g.t>=c.at;
 const tint=active?'#fff1a4':'#ffab69';
 ctx.save();
 ctx.lineJoin='round';
 if(c.type==='scan'){
   const a=c.angle,len=coverLength(g,b,a,c.length);
   ctx.translate(b.x,b.y);ctx.rotate(a);
   const color=c.found?'#ff9973':'#8affb4';
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,len,-.23,0);
   ctx.fillStyle=color+'33';ctx.fill();
   segment(0,0,len,0,'#003433',6);
   segment(0,0,len,0,color,3);
   for(let i=40;i<len;i+=40)segment(i,-6,i,6,color,2);
   circle(0,0,53,null,color,2);
 }else if(c.type==='gust'){
   ctx.translate(b.x,b.y);ctx.rotate(c.angle);
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,c.length,-c.width,c.width);ctx.closePath();
   ctx.fillStyle=active?'#75ffff5a':'#ff564334';ctx.fill();
   ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.stroke();
   for(let i=0;i<4;i++){
     const r=48+((market?.reduceMotion?0:g.t*108)+i*42)%168;
     ctx.beginPath();ctx.arc(0,0,r,-c.width+.05,c.width-.05);
     ctx.strokeStyle='#c4ffff';ctx.lineWidth=2;ctx.stroke();
   }
 }else if(c.type==='pressure'){
   const v=c.valve,left=Math.ceil(c.until-g.t);
   // Keep a directional cue above the timer when the valve is offscreen.
   const x=g.x+Math.max(-W/2+36,Math.min(W/2-36,v.x-g.x));
   const y=g.y+Math.max(-H*HERO_Y+147,Math.min(H*(1-HERO_Y)-120,v.y-g.y));
   ctx.translate(x,y);
   const color=left<=2?'#ffbc79':'#80ffe8';
   if(hypot(x-v.x,y-v.y)>1){
     ctx.save();ctx.rotate(angle({x,y},v));
     ctx.beginPath();ctx.moveTo(35,-8);ctx.lineTo(49,0);ctx.lineTo(35,8);
     ctx.fillStyle=color;ctx.fill();ctx.restore();
   }
   circle(0,0,33,'#092544eb',color,2);
   ctx.beginPath();ctx.arc(0,0,27,-PI/2,TAU*Math.min(1,(c.until-g.t)/8)-PI/2);
   ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();
   ctx.save();
   for(let i=0;i<6;i++){
     ctx.rotate(TAU/6);segment(0,14,0,25,color,3);
   }
   ctx.restore();
   ctx.textAlign='center';ctx.font='bold 17px sans-serif';ctx.fillStyle='#fff';
   ctx.fillText(Math.min(8,left),0,6);
   ctx.font='bold 14px sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#07162c';
   ctx.strokeText('밸브 밟기',0,-40);ctx.fillText('밸브 밟기',0,-40);
 }else if(c.type==='ambush'&&!active){
   for(let i=0;i<3;i++){
     const progress=(1-b.wind/b.total)*3-i;
     if(progress>0)circle(c.end.x+18*(i-1),c.end.y-13*progress,5+progress*3,'#91f3ff77','#ceffff',2);
   }
 }
 ctx.restore();
}
