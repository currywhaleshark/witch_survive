'use strict';
// The first patrol slot is a caster. Only a released throw outlives its owner.
const regionalSkills={
 rim:{name:'림 투척',color:'#ff9954',reach:246,radius:36,wind:.55,air:.56,cooldown:3.2,damage:13},
 drum:{name:'중유통 투척',color:'#ffc35d',reach:252,radius:67,wind:.78,air:.93,cooldown:3.6,damage:17},
 chain:{name:'닻 사슬',color:'#ff8e71',reach:224,radius:17,wind:.92,cooldown:3,damage:17},
 impeller:{name:'급속 흡입',color:'#59f3fa',reach:159,radius:190,wind:.8,duration:1.25,cooldown:4.4},
 banner:{name:'바람 장막',color:'#b7c7ff',reach:225,radius:145,wind:.8,duration:3,cooldown:5.6}
};
function startRegionalCast(g,m,a,d,skill){
 aimAtPlayer(m,g,a,d);
 m.attack=m.kind;m.wind=m.total=skill.wind;
 m.rays=[];m.targets=[];
 if(m.kind==='chain'){
   // Both the marked lane and impact stay put even if the attacker is pushed.
   const length=market?market.clearLength(g.shops,m,a,skill.reach+45,0):skill.reach+45;
   m.lane={x:m.x,y:m.y,a,length,end:{x:m.x+length*Math.cos(a),y:m.y+length*Math.sin(a)}};
 }
}
function releaseRegionalCast(g,m,skill){
 if(skill.air){
   g.lobs.push({kind:m.kind,x:m.tx,y:m.ty,fromX:m.x,fromY:m.y,at:g.t+skill.air});
   sfx('can');
 }else if(m.kind==='chain'){
   if(onAttackLine(g,m.lane,m.lane.end,skill.radius))hurt(skill.damage,m);
   sfx('slam');
 }else if(m.kind==='impeller'){
   m.pullUntil=g.t+skill.duration;
   m.recover=skill.duration;
   sfx('flood');
 }else{
   // The original veil protects the caster too, but not other standards.
   for(const o of g.mobs){
     if(m===o||canSupport(m,o)&&o.kind!=='banner'&&distance(m,o)<=skill.radius)o.shelterUntil=g.t+skill.duration;
   }
   sfx('reflect');
 }
}
function stepRegional(g,dt){
 let pump=null,nearest=regionalSkills.impeller.radius;
 for(const m of g.specialists){
   if(m.hp<=0||!(m.pullUntil>g.t)||stoppedByClock(g,m))continue;
   const d=distance(m,g);
   if(d<nearest){pump=m;nearest=d}
 }
 // Two pumps can't overpower the player's walk. No pulling through a bridge.
 if(pump&&nearest>1){
   const f=Math.min(1,dt*74/nearest);
   g.x+=(pump.x-g.x)*f;g.y+=(pump.y-g.y)*f;
   market?.resolve(g.shops,g,market.PLAYER_R);
 }
 for(const p of g.lobs){
   if(p.at>g.t)continue;
   const skill=regionalSkills[p.kind];
   if(distance(p,g)<skill.radius)hurt(skill.damage,p);
   burst(p,skill.color,p.kind==='rim'?9:18,true);
   market?.cue(g,'clash',p,'blast');sfx('mineBurst');
 }
 if(g.lobs.length)g.lobs=g.lobs.filter(p=>p.at>g.t);
}
function drawRegionalFloor(g,m){
 const k=m.kind,s=regionalSkills[k],r=s.radius;
 const wind=m.wind>0,f=wind?1-m.wind/m.total:1;
 if(k==='chain'){
   if(!m.lane||!wind&&m.recover<=0)return;
   const {x,y,a,length:l}=m.lane;
   ctx.save();ctx.translate(x,y);ctx.rotate(a);
   segment(0,0,l,0,'#3b0d23c4',r*2+4);
   segment(0,0,l,0,wind?'#c73642b5':'#ff9957',r*2);
   for(const sign of [-1,1])segment(0,sign*r,l,sign*r,'#ffce91',2);
   if(wind)segment(0,0,l*f,0,'#ffe1b8',3);
   else{
     for(let i=8;i<l-8;i+=10){
       ctx.beginPath();ctx.ellipse(i,0,7,4,0,0,TAU);
       ctx.strokeStyle='#29213b';ctx.lineWidth=3;ctx.stroke();
     }
     ctx.translate(l,0);ctx.rotate(-PI/2);drawAnchor(0,0,'#fff5cc');
   }
   ctx.restore();return;
 }
 if(s.air){if(wind)drawLanding(m.tx,m.ty,s,f*s.wind/(s.air+s.wind));return}
 if(!wind&&!(m.pullUntil>g.t)&&!(m.recover>0))return;
 ctx.save();ctx.translate(m.x,m.y);
 circle(0,0,r,k==='banner'?'#6b67dc2f':'#0596ab30',s.color+'bf',1.6);
 if(wind){
   ctx.setLineDash([8,6]);circle(0,0,r*f,null,s.color,2);ctx.setLineDash([]);
 }
 if(k==='impeller'){
   const phase=market?.reduceMotion?0:wind?f:(g.t*2)%1;
   for(let i=0;i<12;i++){
     ctx.rotate(TAU/12);
     const x=wind?r-20:40+(1-phase)*(r-55);
     segment(x+11,-7,x,0,s.color,2.5);segment(x+11,7,x,0,s.color,2.5);
   }
 }
 ctx.restore();
}
function drawLanding(x,y,s,f){
 circle(x,y,s.radius,'#bc201e50','#441321',5);
 circle(x,y,s.radius,null,'#ff7057',2);
 circle(x,y,f*s.radius,null,'#ffe3a0',2.5);
 for(const sign of [-1,1])segment(x+sign*6,y-6,x-sign*6,y+6,'#ffeace',2);
}
function drawAnchor(x,y,color){
 circle(x,y-6,2,null,color,1.6);segment(x,y-4,x,y+6,color,2);
 segment(x-4,y-2,x+4,y-2,color,1.6);
 for(const sign of [-1,1])segment(x,y+6,x+sign*5,y+1,color,2);
}
function drawLobs(g){
 for(const p of g.lobs){
   const s=regionalSkills[p.kind],f=1-(p.at-g.t)/s.air;
   drawLanding(p.x,p.y,s,(s.wind+f*s.air)/(s.wind+s.air));
   const x=p.fromX+(p.x-p.fromX)*f,y=p.fromY+(p.y-p.fromY)*f;
   ctx.save();ctx.translate(x,y-16*(1-f)-Math.sin(PI*f)*(p.kind==='rim'?48:73));
   if(!market?.reduceMotion)ctx.rotate(f*TAU);
   if(p.kind==='rim'){
     circle(0,0,11,null,'#3b0f17',6);circle(0,0,11,null,'#ff772b',4);circle(0,0,9,null,'#ffebbb',1.5);
   }else{
     ctx.fillStyle='#2e2334';ctx.fillRect(-10,-13,20,26);
     ctx.strokeStyle='#ffb259';ctx.lineWidth=2;ctx.strokeRect(-10,-13,20,26);
     for(const h of [-7,7])segment(-11,h,11,h,'#eed79d',3);
     segment(0,-4,0,2,'#ffa649',3);circle(0,4,1,'#ffa649');
   }
   ctx.restore();
 }
}
