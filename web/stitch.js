'use strict';
// Only the downstroke deals damage. Gold embroidery has no burst limit.
const SEAM_LIFE=1.2;
const STITCH_STEP=58;
function embroideryPeriod(){
 // A count bonus speeds up the continuous needle by the same proportion.
 const [size]=weaponStats('needle',game.upgrade.needle);
 return skillInterval('needle',.075)*size/(size+game.mods.needle.count);
}
function inSewingRange(g,s,m){
 return canHit(m)&&Math.abs(m.x-g.x)<W/2-6&&m.y>g.y-H*HERO_Y+28&&
   m.y<g.y+H*(1-HERO_Y)-8&&distance(g,m)<=s.reach;
}
function embroideryGroup(mobs,head){
 let best,score=0;
 for(const m of mobs){
   let density=0;
   for(const n of mobs)if((m.x-n.x)**2+(m.y-n.y)**2<68**2)density++;
   // Prefer a nearby knot when groups are equally dense.
   const value=density-distance(m,head)/1000;
   if(value>score){score=value;best=m}
 }
 return best;
}
function pickStitch(g,s){
 const mobs=g.mobs.filter(m=>inSewingRange(g,s,m));
 if(!mobs.length)return false;
 const i=s.steps;
 if(s.path==='crit'){
   s.target=mobs.includes(g.boss)?g.boss:mobs.includes(g.elite)?g.elite:
     mobs.reduce((a,b)=>a.max>b.max||a.max===b.max&&distance(g,a)<distance(g,b)?a:b);
   s.lockedAt=i;
   return true;
 }
 let pool=mobs;
 if(s.path==='pierce'){
   if(!mobs.includes(s.center)||i>=s.regroupAt){
     s.center=embroideryGroup(mobs,s);
     s.regroupAt=i+4;
     s.visited.clear();
   }
   pool=mobs.filter(m=>distance(m,s.center)<=68);
 }
 // Cross the pack before doubling back. Keep the same destination for
 // intermediate stitches so a moving crowd can't reverse the needle mid-run.
 if(pool.every(m=>s.visited.has(m)))s.visited.clear();
 // A short detour can finish a wounded enemy even if we just visited it.
 const finishDamage=2*attackDamage(s.damage);
 let best=Infinity;
 for(const m of pool){
   const d=distance(s,m);
   if(!s.path&&m.hp<m.max&&m.hp<=finishDamage&&d<=STITCH_STEP){
     s.target=m;return true;
   }
   if(s.visited.has(m))continue;
   const cost=s.path==='pierce'?Math.abs(d-37):Math.abs(d-(i?128:92));
   if(cost<best){best=cost;s.target=m}
 }
 return true;
}
function startMachine(g,path,count,damage,source){
 if(!g.mobs.length)return false;
 const mod=g.mods.needle,gold=path==='pierce';
 const s={x:g.x,y:g.y,path,damage,source,marks:[],visited:new Set(),steps:0,count:gold?Infinity:count,phase:0,
   reach:(path==='crit'?295:270)*mod.area,radius:(gold?23:19)*g.area*mod.area,
   capacity:(gold?2:1)+mod.pierce,
   period:gold?embroideryPeriod():Math.min(path==='crit'?.11:.125,skillInterval('needle')/(count+1))};
 if(!pickStitch(g,s))return false;
 const a=angle(s.target,g);
 s.x=s.target.x+Math.cos(a)*29;s.y=s.target.y+Math.sin(a)*29;
 s.from={x:s.x,y:s.y};
 g.machine=s;
 return true;
}
function stitchImpact(g,s){
 s.steps++;
 s.marks.push({x:s.x,y:s.y,t:g.t});
 sfx('machine');
 let left=s.capacity;
 function punch(m){
   m.stitches=Math.min(8,m.stitches+1);
   const strong=s.path==='crit'&&(m===g.boss||m===g.elite);
   hit(m,s.damage*(strong?3.6:hitFactor('needle',s.path)),'thread',s.source,false);
   left--;
 }
 // The locked enemy gets the first hit even in a pile of smaller enemies.
 if(distance(s.target,s)<=s.target.r+s.radius)punch(s.target);
 for(const m of g.mobs){
   if(m===s.target||!canHit(m)||distance(m,s)>m.r+s.radius)continue;
   if(left<=0&&!canPierce(1-left))break;
   punch(m);
 }
}
function advanceMachine(g,dt){
 const s=g.machine,i=s.steps;
 if(s.done){
   if(g.t-s.done>=SEAM_LIFE)g.machine=null;
   return;
 }
 if(s.path==='pierce'){
   // Long fights only need the visible thread. Keep the zigzag phase independent.
   while(s.marks.length&&g.t-s.marks[0].t>=SEAM_LIFE)s.marks.shift();
   s.period=embroideryPeriod();
   s.radius=23*g.area*g.mods.needle.area;
 }
 // Boss transitions can remove living enemies between two stitches.
 if(!s.target||!inSewingRange(g,s,s.target)||!g.mobs.includes(s.target)){
   if(!pickStitch(g,s)){s.done=g.t;return}
 }
 const m=s.target;
 let x=m.x,y=m.y;
 if(s.path==='crit'){
   // Through the heart, out to the far side, back through the heart.
   const step=i-s.lockedAt,side=[0,1,0,-1][step%4];
   const span=Math.min(42,m.r+12)*side;
   x+=span;y+=span*(Math.floor(step/4)%2?.43:-.43);
 }else if(s.path==='pierce'){
   x+=i%2?9:-9;y+=i%2?-12:12;
 }else{
   x+=Math.cos(i*2.4)*14;y+=Math.sin(i*2.4)*14;
 }
 const dx=x-s.from.x,dy=y-s.from.y;
 const stride=Math.min(1,(s.path==='pierce'?44:STITCH_STEP)/(hypot(dx,dy)||1));
 s.phase+=dt/s.period;
 const t=.5-.5*Math.cos(PI*Math.min(1,s.phase));
 s.x=s.from.x+dx*stride*t;s.y=s.from.y+dy*stride*t;
 if(s.phase<1-1e-8)return;
 stitchImpact(g,s);
 s.phase=Math.max(0,s.phase-1);
 s.from=s.marks.at(-1);
 if(s.steps>=s.count){s.done=g.t;return}
 if(s.path==='crit'&&stride<1)s.lockedAt=i+1;
 if(stride===1&&s.path!=='crit'){
   s.visited.add(m);
   s.target=null;
 }
}

// Short ivory stitches sit on a continuous strand. The last stitch feeds
// through the needle's eye as the presser foot travels to the next hole.
function drawMachine(g,opacity){
 const s=g.machine,gold=s.path==='pierce',heart=s.path==='crit';
 const tint=gold?'#ffbc2f':heart?'#ff3159':'#ff72c0';
 const shine=gold?'#ffffa9':heart?'#ffcfbd':'#ffedf9';
 const ink=gold?'#572912':heart?'#510e37':'#591449';
 const reduced=market?.reduceMotion;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.translate(0,-6);
 for(let i=0;i<s.marks.length;i++){
   const m=s.marks[i],age=g.t-m.t;
   if(age>=SEAM_LIFE)continue;
   ctx.globalAlpha=opacity*Math.min(1,(SEAM_LIFE-age)*2);
   const next=s.marks[i+1];
   if(next){
     const a=angle(m,next),d=distance(m,next);
     ctx.save();ctx.translate(m.x,m.y);ctx.rotate(a);
     segment(0,0,d,0,ink,5);
     segment(0,0,d,0,tint,2.7);
     for(let j=3;j<d-3;j+=10)segment(j,-.5,Math.min(d-2,j+5),-.5,shine,2.1);
     if(gold)for(let j=6;j<d-3;j+=10)segment(j-2,3,j+1,-3,shine,1.4);
     ctx.restore();
   }
   circle(m.x,m.y,2.6,ink,shine,1.2);
   if(age<.15&&!reduced){
     const f=age/.15;
     ctx.globalAlpha*=1-f;
     circle(m.x,m.y,4+f*12,tint+'54',shine,1.8);
     for(let j=0;j<5;j++){
       const a=j*TAU/5+i*2,x=Math.cos(a),y=Math.sin(a),r=7+f*14;
       segment(m.x+x*r,m.y+y*r,m.x+x*(r+4),m.y+y*(r+4),shine,2);
     }
   }
 }
 const fade=s.done?1-(g.t-s.done)/.16:1;
 if(fade>0){
   ctx.globalAlpha=opacity*fade;
   const lift=(reduced?5:21)*(s.done?1-fade:Math.sin(s.phase*PI));
   const last=s.marks.at(-1);
   if(last){
     ctx.beginPath();ctx.moveTo(last.x,last.y);
     ctx.quadraticCurveTo(s.x+9,last.y-3,s.x,s.y-lift-10);
     ctx.strokeStyle=ink;ctx.lineWidth=3.8;ctx.stroke();
     ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.stroke();
   }
   if(heart&&canHit(s.target)){
     ctx.save();ctx.translate(s.target.x-s.target.r-7,s.target.y-s.target.r-6);
     ctx.beginPath();ctx.moveTo(0,7);
     ctx.bezierCurveTo(-17,-3,-5,-11,0,-5);
     ctx.bezierCurveTo(5,-11,17,-3,0,7);
     ctx.fillStyle=tint;ctx.fill();ctx.strokeStyle=shine;ctx.lineWidth=1.6;ctx.stroke();
     circle(-3,-3,1.4,'#fff');ctx.restore();
   }
   ctx.translate(s.x,s.y);
   ctx.fillStyle='#110e25a0';ctx.beginPath();ctx.ellipse(0,2,12,4,0,0,TAU);ctx.fill();
   // Split foot stays against the cloth while the needle reciprocates.
   for(const side of [-1,1]){
     segment(4*side,-5,8*side,1,'#1c1835',5);
     segment(4*side,-5,8*side,1,'#d1e9f9',2.6);
   }
   ctx.translate(0,-lift);
   ctx.beginPath();ctx.moveTo(-3,-34);ctx.lineTo(0,2);ctx.lineTo(3,-34);ctx.closePath();
   ctx.strokeStyle='#14152f';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#a0c0df';ctx.fill();
   segment(-1,-30,0,-4,'#fffef2',1.8);
   // Thread from the spool down to the eye.
   ctx.beginPath();ctx.moveTo(5,-39);ctx.quadraticCurveTo(17,-21,0,-10);
   ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.stroke();ctx.lineWidth=1.6;ctx.strokeStyle=tint;ctx.stroke();
   circle(0,-10,1.7,ink,shine,1);
   ctx.fillStyle=ink;ctx.fillRect(-7,-46,14,17);
   ctx.fillStyle=tint;ctx.fillRect(-5,-44,10,13);
   for(let j=-42;j<-32;j+=3)segment(-4,j,3,j-1,shine,1.2);
   for(const y of [-46,-30]){
     segment(-7,y,7,y,'#211533',5);
     segment(-7,y,7,y,'#ffe4a6',2.4);
   }
 }
 ctx.restore();
}
