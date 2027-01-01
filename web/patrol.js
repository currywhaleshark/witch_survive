'use strict';
// Patrol specialists keep their ordinary ranged attacks. The shield is a live
// aura, the warper alternates attacks, and only the two instant skills need timers.
const patrolSkills={
 ...regionalSkills,
 caller:{name:'비상 호출',color:'#79ffb8',radius:140,cooldown:10,duration:4},
 buoy:{name:'따개비 갑옷',color:'#7ee6ff',radius:112},
 welder:{name:'긴급 수리',color:'#ffc161',radius:160,cooldown:10},
 warper:{name:'시간 왜곡',color:'#ff7982',radius:60,reach:240,duration:4}
};
function canSupport(m,o){
 return m!==o&&o.hp>0&&o.kind!=='boss'&&o.kind!=='elite';
}
function tryPatrolSupport(g,m){
 if(m.supportAt>g.t)return;
 const skill=patrolSkills[m.kind];
 // Retry an empty search without scanning the whole crowd on every frame.
 m.supportAt=g.t+.2;
 if(m.kind==='caller'){
   let called=false;
   for(const o of g.mobs){
     if(o.kind!=='mob'||o.hp<=0||o.formation||o.hasteUntil>g.t||distance(m,o)>skill.radius)continue;
     o.hasteUntil=g.t+skill.duration;
     called=true;
   }
   if(!called)return;
   m.call={x:m.x,y:m.y,start:g.t};
 }else{
   let target=null;
   for(const o of g.mobs){
     if(!canSupport(m,o)||o.hp>=o.max||o.repairedUntil>g.t||distance(m,o)>skill.radius)continue;
     if(!target||o.hp/o.max<target.hp/target.max)target=o;
   }
   if(!target)return;
   target.hp=Math.min(target.max,target.hp+target.max*.25);
   target.repairedUntil=g.t+.7;
   m.repair={target,start:g.t};
 }
 m.supportAt=g.t+skill.cooldown;
}
// Check the small patrol list at impact so a dead turtle stops protecting
// its neighbors even between two hits from the same attack.
function armoredByBuoy(g,o){
 for(const m of g.specialists){
   if(m.kind==='buoy'&&m.hp>0&&canSupport(m,o)&&distance(m,o)<=patrolSkills.buoy.radius)return true;
 }
 return false;
}
function stepTimeWarps(g){
 const clock=g.districtEvent;
 const stopped=clock?.kind==='dial'&&(clock.active||clock.second?.active);
 const overlaps=(c,p)=>c?.active&&distance(c,p)<=c.r+patrolSkills.warper.radius;
 const cleared=p=>stopped&&(overlaps(clock,p)||overlaps(clock.second,p));
 if(g.warps.length)g.warps=g.warps.filter(p=>p.end>g.t&&!cleared(p));
 if(!stopped)return;
 // A frozen caster must not leave a red warning over the clock's safe zone.
 for(const m of g.specialists){
   if(m.attack==='warp'&&m.wind>0&&cleared({x:m.tx,y:m.ty})){
     m.wind=0;m.cool=4;
   }
 }
}
// Keep the floor separate from timed chill. Stepping off it must not apply
// lingering chill or erase a debuff from a projectile.
function warpRemaining(g){
 let left=0;
 for(const p of g.warps){
   if(distance(g,p)<=patrolSkills.warper.radius)left=Math.max(left,p.end-g.t);
 }
 return left;
}

function drawPatrolFloor(g){
 ctx.save();
 ctx.lineCap='round';
 for(const m of g.specialists){
   if(regionalSkills[m.kind]){drawRegionalFloor(g,m);continue}
   const {radius:r,color}=patrolSkills[m.kind];
   if(m.kind==='buoy'){
     circle(m.x,m.y,r,'#238ac323',color+'8c',1.5);
     ctx.setLineDash([8,7]);
     circle(m.x,m.y,r-4,null,color+'66',1.5);
     ctx.setLineDash([]);
   }
   if(m.call&&g.t-m.call.start<.7){
     const f=(g.t-m.call.start)/.7;
     ctx.globalAlpha=1-f;
     circle(m.call.x,m.call.y,r*(market?.reduceMotion?1:1-(1-f)**2),'#3dff9b24',color,3);
     ctx.globalAlpha=1;
   }
   if(m.attack==='warp'&&m.wind>0)drawTimeWarp(m.tx,m.ty,1-m.wind/m.total,false);
 }
 for(const p of g.warps)drawTimeWarp(p.x,p.y,1-(p.end-g.t)/patrolSkills.warper.duration,true);
 ctx.restore();
}
function drawTimeWarp(x,y,progress,active){
 const r=patrolSkills.warper.radius;
 ctx.save();ctx.translate(x,y);
 if(!active)ctx.setLineDash([9,5]);
 circle(0,0,r,active?'#b0083d80':'#8c0c343d','#400c20',5);
 circle(0,0,r,null,active?'#ff4861':'#ff8186',2.8);
 ctx.setLineDash([]);
 ctx.beginPath();ctx.arc(0,0,r-4,-PI/2,TAU*(active?1-progress:progress)-PI/2);
 ctx.strokeStyle='#fff1bc';ctx.lineWidth=2.5;ctx.stroke();
 for(let i=0;i<12;i++){
   const major=i%3===0;
   segment(0,7-r,0,(major?16:11)-r,'#ffcfbe',major?3:1.6);
   ctx.rotate(TAU/12);
 }
 // Reverse hands distinguish this hazard from the clock tower's safe zone.
 ctx.rotate(market?.reduceMotion?0:-TAU*progress*(active?2:1));
 segment(0,6,0,19-r,'#ff9290',4);
 segment(0,6,0,19-r,'#fff0cf',1.5);
 ctx.rotate(-PI*.64);
 segment(0,0,0,-24,'#ffc5bb',4);
 circle(0,0,4,'#4a1122','#ffd1ba',2);
 ctx.restore();
}
function drawPatrolBuffs(g,m){
 if(m.shelterUntil>g.t){
   ctx.save();ctx.translate(m.x,m.y-m.r*.55);
   ctx.beginPath();ctx.ellipse(0,0,m.r+4,m.r+8,0,0,TAU);
   ctx.fillStyle='#8586ff33';ctx.fill();ctx.strokeStyle='#b7c7ff';ctx.lineWidth=1.7;ctx.stroke();
   ctx.translate(m.r,-m.r);drawArmorSymbol('#d9dfff');ctx.restore();
 }else if(armoredByBuoy(g,m)){
   ctx.beginPath();ctx.ellipse(m.x,m.y+4,m.r+3,m.r*.53,0,0,TAU);
   ctx.strokeStyle='#78e6ff';ctx.lineWidth=2;ctx.stroke();
 }
 if(m.hasteUntil>g.t){
   ctx.save();ctx.translate(m.x,m.y);ctx.rotate(angle(m,g));
   for(const x of [-m.r-4,-m.r-9]){
     segment(x,-4,x+3,0,'#7dffb0',2.5);
     segment(x,4,x+3,0,'#7dffb0',2.5);
   }
   ctx.restore();
 }
}
function drawArmorSymbol(color){
 ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(4.5,-3.5);
 ctx.quadraticCurveTo(5,3,0,5.5);ctx.quadraticCurveTo(-5,3,-4.5,-3.5);ctx.fill();
}
function drawPatrolSigns(g){
 ctx.save();ctx.lineJoin=ctx.lineCap='round';
 for(const m of g.specialists){
   const color=patrolSkills[m.kind].color;
   if(m.repair&&g.t-m.repair.start<.7&&m.repair.target.hp>0){
     const o=m.repair.target,f=(g.t-m.repair.start)/.7;
     ctx.globalAlpha=Math.min(1,(1-f)*3);
     segment(m.x,m.y-11,o.x,o.y-7,'#9b4b14',5);
     segment(m.x,m.y-11,o.x,o.y-7,color,3);
     segment(m.x,m.y-11,o.x,o.y-7,'#fffbd6',1);
     const y=o.y-17-(market?.reduceMotion?0:12*f);
     circle(o.x,o.y-7,4,'#fff7c7',color,2);
     segment(o.x-4,y,o.x+4,y,'#86ffac',3);segment(o.x,y-4,o.x,y+4,'#86ffac',3);
     ctx.globalAlpha=1;
   }
   if(stoppedByClock(g,m))continue; // The pause symbol occupies the same space.
   ctx.save();ctx.translate(m.x,m.y-m.foe.size*.56-9);
   circle(0,0,9,'#141427',color,1.6);
   if(m.kind==='chain')drawAnchor(0,0,color);
   else if(m.kind==='rim')circle(0,0,5,null,color,2.4);
   else if(m.kind==='drum'){
     ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.strokeRect(-4,-5,8,10);
     for(const h of [-2,2])segment(-5,h,5,h,color,1.6);
   }else if(m.kind==='impeller'){
     for(let i=0;i<4;i++){ctx.rotate(PI/2);segment(0,0,5,3,color,2)}
   }else if(m.kind==='banner')drawArmorSymbol(color);
   else if(m.kind==='caller'){
     for(const y of [-4,1]){
       segment(-4,y+3,0,y,color,2);segment(4,y+3,0,y,color,2);
     }
   }else if(m.kind==='buoy'){
     drawArmorSymbol(color);
   }else if(m.kind==='welder'){
     segment(-4,0,4,0,color,3);segment(0,-4,0,4,color,3);
   }else{
     circle(0,0,5,null,color,1.5);
     segment(0,-3,0,0,color,1.5);segment(0,0,2,1,color,1.5);
   }
   ctx.restore();
 }
 ctx.restore();
}
