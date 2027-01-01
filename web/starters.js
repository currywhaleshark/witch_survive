'use strict';
// Alternative starting weapons share the primary attack clock and the normal
// weapon upgrade rules. Casts retain their original damage and evolution.
const starterPeriods={
 cutter:{base:.78,haste:.16,power:.19},
 focus:{base:.45,area:.55,power:.12},
 rend:{base:.88,area:.86,haste:.94},
 tea:{base:.69,pull:1.15,power:.55}
};
function starterPeriod(g){
 return starterPeriods[g.primary][g.evolved[g.primary]||'base'];
}
function starterReach(g){
 const id=g.primary,path=g.evolved[id],[reach]=weaponStats(id,g.upgrade[id]);
 const scale=id==='rend'&&path==='area'?1.6:id==='tea'&&path==='power'?1.65:1;
 return reach*scale*(1+passiveRate('area'))*g.mods[id].area;
}
function starterTarget(g){
 const id=g.primary,path=g.evolved[id],r=starterReach(g);
 if(id==='rend'||id==='tea'&&path==='pull')return cluster(215*g.mods[id].area);
 const last=g.focusTarget;
 if(id==='focus'&&canHit(last)&&distance(g,last)<r+last.r&&g.mobs.includes(last))return last;
 return nearest(g,r,true);
}
function focusDamage(g,m,damage){
 if(g.focusTarget===m&&g.t-g.focusAt<1.4)g.focusHits++;
 else g.focusHits=1;
 g.focusTarget=m;g.focusAt=g.t;
 return damage*(1+Math.min(5,g.focusHits-1)*.2);
}
function fireFocusBeam(g,p,target){
 const dx=Math.cos(p.a),dy=Math.sin(p.a),reach=p.r;
 let first=target;
 p.r=distance(p,target);
 // Resolve the nearest intersection at release. The afterglow cannot hit again.
 for(const m of g.mobs){
   if(m===target||!canHit(m))continue;
   const x=m.x-p.x,y=m.y-p.y,along=x*dx+y*dy;
   if(along<=0||along>=p.r||Math.abs(x*dy-y*dx)>m.r+2||distance(g,m)>reach+m.r)continue;
   first=m;p.r=along;
 }
 p.impact={x:p.x+dx*p.r,y:p.y+dy*p.r};
 const damage=focusDamage(g,first,p.damage);
 p.gold=g.focusHits%3===0;
 sfx('focusBeam',p.gold?1.18:1);
 hit(first,damage,'glass',p.source,false);
 if(first.hp<=0)g.fire=g.intervals.focus=g.fire*.75;
 p.life=Math.min(.28,g.fire);
}
function cutWound(g,m,p){
 if(!canHit(m))return;
 // A fresh cut extends bleeding without postponing its next damage tick.
 m.wound={next:m.wound?.next??g.t+.4,left:3,damage:p.damage*.42,source:p.source};
}
function tickWound(g,m){
 const w=m.wound;
 if(g.t<w.next)return;
 hit(m,w.damage,g.hero,w.source);
 if(!m.phased)burst(m,'#f84e62',3);
 w.next+=.4;
 if(!--w.left)m.wound=null;
}
function inStarterArc(g,m,p,half){
 return distance(g,m)<=p.r+m.r&&Math.cos(angle(g,m)-p.a)>=Math.cos(half);
}
function fireStarter(g,target){
 const id=g.primary,path=g.evolved[id],mod=g.mods[id];
 const damage=weaponStats(id,g.upgrade[id])[1]*mod.power*hitFactor(id,path);
 g.aim=angle(g,target);if(!g.walk)g.face=g.aim;
 g.fire=g.intervals[id]=basicInterval(g);
 g.shot=.12;
 const p={id,path,x:g.x,y:g.y,a:g.aim,r:starterReach(g),damage,source:weaponSource(id),age:0};
 g.casts.push(p);
 switch(id){
   case 'cutter':{
     const grind=path==='haste',saw=path==='power';
     // A grinder sweep or a saw cycle spans several damage ticks. A fresh
     // contact extends the motion without restarting the rotating mechanism.
     const last=g.toolSwing;
     const chain=path&&last?.path===path&&last.until>=g.t;
     const period=grind ? .46 : saw ? .32 : .36;
     g.toolSwing={path,aim:p.a,period,start:chain?last.start:g.t,
       until:g.t+(path?g.fire+.08:period)};
     p.life=Math.min(g.fire,(grind||saw) ? .19 : .32);
     p.half=grind?PI:saw ? .79 : 1.2;
     for(const m of g.mobs)if(canHit(m)&&inStarterArc(g,m,p,p.half)){
       hit(m,damage,'gear',p.source);
       if(grind)m.exposedUntil=g.t+1.5;
       else if(saw)cutWound(g,m,p);
       else m.slow=Math.max(m.slow,1.15);
     }
     sfx(grind?'coil':saw?'snipHit':'shear',.72);
     break;
   }
   case 'focus':{
     if(!path){fireFocusBeam(g,p,target);break}
     const prism=path==='area';
     p.life=prism ? .28 : g.fire+.02;
     p.rays=prism?[-.56,-.28,0,.28,.56]:[0];
     for(const m of g.mobs){
       if(!canHit(m)||distance(g,m)>p.r+m.r)continue;
       const delta=angle(g,m)-p.a,d=distance(g,m);
       const connects=p.rays.some(a=>Math.cos(delta-a)>0&&Math.abs(Math.sin(delta-a))*d<=m.r+(prism?5:10));
       if(connects)hit(m,!prism&&m===target?focusDamage(g,m,damage):damage,'glass',p.source);
     }
     if(prism)sfx('scatter');else sfx('ray');
     break;
   }
   case 'rend':{
     const rapid=path==='haste';
     p.target=target;p.x=target.x;p.y=target.y;
     p.left=rapid?5:2;p.every=rapid ? .15 : .26;p.next=.1;
     p.life=p.next+p.every*(p.left-1)+.22;
     g.rendSwing={start:g.t,aim:p.a,duration:Math.min(.39,g.fire)};
     break;
   }
   case 'tea':
     if(path==='pull'){
       p.sx=g.x;p.sy=g.y;p.x=target.x;p.y=target.y;
       p.flight=.24+distance(g,target)/1200;p.boom=p.flight+.32;p.life=p.boom+.38;
       sfx('toss');
     }else{
       const pressure=path==='power';
       p.life=.36;p.half=pressure ? .39 : 1.04;
       let steeped=false;
       for(const m of g.mobs)if(canHit(m)&&inStarterArc(g,m,p,p.half)){
         if(m.seeds)steeped=true;
         hit(m,damage,'spore',p.source);
         if(pressure)displace(m,p.a,43);
       }
       if(steeped)healPlayer(1);
       sfx('mist');
     }
     break;
 }
}
function advanceStarters(g,dt){
 for(const p of g.casts){
   p.age+=dt;
   if(p.id==='focus'&&p.path!=='area'){
     // The pulse and laser share Jieun's moving origin. Keep the pulse's
     // original hit point fixed for the short time its light remains visible.
     p.x=g.x;p.y=g.y;
     if(p.impact){p.a=angle(g,p.impact);p.r=distance(g,p.impact)}
   }else if(p.id==='rend'&&p.left&&p.age>=p.next){
     if(p.path==='haste'){
       if(!canHit(p.target))p.target=nearest(p,p.r*1.6)||p.target;
       if(canHit(p.target)){p.x=p.target.x;p.y=p.target.y}
     }
     p.a+=PI/2;p.last=p.next;p.next+=p.every;p.left--;
     for(const m of g.mobs)if(canHit(m)&&distance(m,p)<=m.r+p.r){
       hit(m,p.damage,'thread',p.source);
       if(p.path==='area')cutWound(g,m,p);
     }
     sfx('thread');
   }else if(p.id==='tea'&&p.path==='pull'&&p.age>=p.flight&&!p.exploded){
     if(p.age<p.boom){
       for(const m of g.mobs){
         const d=distance(p,m);
         if(canHit(m)&&d<p.r*1.5+m.r&&d>8)displace(m,angle(m,p),Math.min(d-8,dt*460));
       }
     }else{
       p.exploded=true;
       let steeped=false;
       for(const m of g.mobs)if(canHit(m)&&distance(p,m)<p.r+m.r){
         if(m.seeds)steeped=true;
         hit(m,p.damage,'spore',p.source);
       }
       if(steeped)healPlayer(1);
       burst(p,'#ffd877',18);sfx('boom');
     }
   }
 }
 g.casts=g.casts.filter(p=>p.age<p.life);
}

// Draw in the same world coordinates used by collision checks. These effects
// sit below enemy warnings and obey the allied effects visibility setting.
function starterLine(x,y,tx,ty,color,width){
 ctx.strokeStyle=color;ctx.lineWidth=width;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
}
function drawTool(p,t){
 market?.fxBurst(ctx,'blast',p.r*.84,0,p.r*.32,t,market.reduceMotion);
 const grind=p.path==='haste',saw=p.path==='power';
 const r=p.r;
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-p.half,p.half);ctx.closePath();
 ctx.fillStyle='#fc96211f';ctx.fill();
 ctx.beginPath();ctx.arc(0,0,r,-p.half,p.half);
 ctx.strokeStyle='#ffbf5cad';ctx.lineWidth=2;ctx.stroke();
 if(grind){
   ctx.save();ctx.rotate(t*1.7);
   market?.fx(ctx,'fire',0,0,r*1.88,r*1.88,t*2.8,.63);
   for(let i=0;i<4;i++){
     ctx.rotate(PI/2);
     ctx.beginPath();ctx.arc(0,0,r*.88,0,1.02);
     ctx.strokeStyle='#fff2bc';ctx.lineWidth=3;ctx.stroke();
   }
   ctx.restore();
 }else if(saw){
   market?.fx(ctx,'slash',r*.7,0,r*.76,r*.73,0,.93);
   for(const side of [-1,1]){
     const y=side*(6+5*t);
     starterLine(r*.48,y,r*.96,y*.6,'#ff6c3999',3);
     starterLine(r*.58,y,r*.89,y*.6,'#ffe2a5',1.2);
   }
 }else{
   // Leave the actual tool to the equipped character. Only the impact trails
   // and the outline of the damage area belong to the allied effects layer.
   for(const side of [-1,1]){
     const a=side*(.05+Math.max(0,1-t*4)*.56);
     ctx.beginPath();ctx.arc(0,0,r*.84,Math.min(a,a+side*.32),Math.max(a,a+side*.32));
     ctx.strokeStyle='#fff3b9';ctx.lineWidth=2.4;ctx.stroke();
   }
 }
 for(let i=0;i<9;i++){
   const a=i*2.4,d=9+19*t,x=r*.83,y=i%2?5:-5;
   starterLine(x+d*.4*Math.cos(a),y+d*.4*Math.sin(a),x+d*Math.cos(a),y+d*Math.sin(a),'#ffdc76',1.6);
 }
}
function focusFacet(x,y,dx,dy,width,color){
 const mid=x+dx*.55,edge=y+dy*.55+width;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(mid,edge);ctx.lineTo(x+dx,y+dy);
 ctx.lineTo(mid,edge-width*1.3);ctx.closePath();
 ctx.fillStyle=color;ctx.fill();
 starterLine(mid,edge,x+dx,y+dy,'#c3f5ffd9',.55);
}
function drawFocusBeam(p,alpha){
 const t=p.age/p.life,gold=p.gold,f=market?.reduceMotion ? .35 : t;
 const span=p.r,w=gold?1.5:1;
 const tint=gold?'#ffac31':'#28c6ff';
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
 ctx.globalAlpha=alpha*Math.min(1,(1-t)*2.6);
 ctx.lineJoin=ctx.lineCap='round';
 // Blue glass facets slide along a narrow white core.
 const halo=ctx.createLinearGradient(0,-11*w,0,11*w);
 for(const [at,opacity] of [[0,'00'],[.4,'50'],[.5,'cc'],[.6,'50'],[1,'00']])
   halo.addColorStop(at,tint+opacity);
 ctx.fillStyle=halo;ctx.fillRect(0,-11*w,span,22*w);
 const n=Math.max(1,Math.round(span/43)),size=span/n;
 for(let i=0;i<n;i++){
   const h=(i%2?1:-1)*Math.min(6,size*.15);
   const x=size*(i+.15*f);
   focusFacet(x,0,size*.84,0,h,'#1466e9c9');
   focusFacet(x+size*.18,h*.55,size*.43,-h*.55,h*.38,'#37b8ffbf');
 }
 if(gold)for(const side of [-1,1])focusFacet(0,0,span*.36,side*7,side*1.8,'#ffb42ddd');
 starterLine(0,0,span,0,tint,3*w);
 starterLine(0,0,span,0,'#fffef2',1.55*w);
 ctx.translate(span,0);
 if(gold){
   for(const side of [-1,1])for(let j=0;j<3;j++){
     const x=(6+j*4)*f,y=(j+1)*side;
     focusFacet(x,y,(1-f*.45)*(38-j*7),y*(j+2),side*(2+j*.35),j===1?'#ffbe40':'#368bff');
   }
 }
 market?.glow(ctx,0,0,(gold?32:15)*(1-f*.4),'#ffae37',.87);
 ctx.rotate(gold ? .39 : -p.a);
 const flash=(gold?28:10)*(1-f*.52);
 ctx.fillStyle='#ffb82f';ctx.beginPath();
 for(let i=0;i<4;i++){
   ctx.lineTo(0,-flash*(i%2?.72:1));ctx.lineTo(flash*.14,-flash*.13);ctx.rotate(PI/2);
 }
 ctx.closePath();ctx.fill();
 market?.glint(ctx,0,0,flash*.84,1);
 ctx.restore();
}
function drawFocus(p){
 const spectrum=['#fd6395','#ffc35f','#80ffac','#62e9ff','#ac8eff'];
 p.rays.forEach((ray,i)=>{
   const color=p.path==='area'?spectrum[i]:'#ff4259';
   ctx.save();ctx.rotate(ray);
   const w=p.path==='area'?7:14;
   starterLine(0,0,p.r,0,color+'37',w*2.4);
   starterLine(0,0,p.r,0,color+'ad',w);
   starterLine(0,0,p.r,0,'#fff8de',w*.32);
   market?.fx(ctx,'bolt',p.r,0,p.r*1.21,w*3.4,0,.85);
   circle(p.r,0,w/2,'#fffde0');ctx.restore();
 });
}
function drawRend(p){
 const phase=p.last===undefined?0:Math.min(1,(p.age-p.last)/.21);
 const open=p.last===undefined ? .55*(1-p.age/p.next) : phase*.43;
 const serrated=p.path==='area',r=p.r;
 circle(0,0,r,'#ff70941c','#ffadbe9e',1.3);
 if(p.last!==undefined){
   const w=(1-phase)*5+1;
   market?.fxBurst(ctx,'cut',0,0,r,phase,market.reduceMotion);
   starterLine(-r,0,r,0,'#ff38698f',w*2.5);
   starterLine(-r,0,r,0,'#fff1d5',w);
 }
 ctx.translate(-r*.38,0);
 for(const side of [-1,1]){
   ctx.save();ctx.scale(1,side);ctx.rotate(open);
   circle(-r*.37,-r*.14,r*.125,'#45152d','#ff526e',4);
   starterLine(-r*.28,-r*.09,0,0,'#ed365d',6);
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*.12,r*.13);
   ctx.quadraticCurveTo(r*.86,r*.18,r*1.28,0);
   if(serrated)for(let i=11;i>0;i--)ctx.lineTo(i*r*.1,i%2?r*.072:0);
   ctx.closePath();
   ctx.fillStyle=serrated?'#eb7290':'#a0cfe2';ctx.fill();
   ctx.lineWidth=1.7;ctx.strokeStyle='#fffbf4';ctx.stroke();ctx.restore();
 }
 circle(0,0,4,'#755241','#ffda88',2);
}
function drawTea(p,t){
 if(p.path==='pull'){
   if(p.exploded){
     const f=(p.age-p.boom)/.38;
     market?.fxBurst(ctx,'blast',0,0,p.r,f,market.reduceMotion);
     circle(0,0,p.r*(.35+f*.65),'#ffa92e50','#ffe6a8',3);
     for(let i=0;i<6;i++){
       const a=i*TAU/6;
       market?.fx(ctx,'smoke',Math.cos(a)*p.r*f,Math.sin(a)*p.r*f,32+30*f,32+30*f,a,.62);
     }
   }else{
     const f=Math.min(1,p.age/p.flight);
     circle(0,0,p.r,'#ffbc4324','#ffd36b9e',1.5);
     if(f===1)circle(0,0,p.r*1.5*(p.boom-p.age)/.32,null,'#fff8bd',2);
     const x=(p.sx-p.x)*(1-f),y=(p.sy-p.y)*(1-f)-Math.sin(PI*f)*52;
     ctx.drawImage(img.starters,192,64,64,64,x-20,y-20,40,40);
   }
   return;
 }
 const pressure=p.path==='power';
 const d=p.r*(.7+.3*t);
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,d,-p.half,p.half);ctx.closePath();
 const wash=ctx.createRadialGradient(0,0,0,0,0,d);
 wash.addColorStop(0,'#ed853f00');wash.addColorStop(.76,pressure?'#63cce566':'#e560244a');wash.addColorStop(1,'#ffe18c6e');
 ctx.fillStyle=wash;ctx.fill();
 for(let i=0;i<17;i++){
   const a=p.half*(i/8-1),r=d*(.68+.25*Math.sin(i*3.6)+t*.12);
   const x=Math.cos(a)*r,y=Math.sin(a)*r;
   if(i%2===0)market?.fx(ctx,'smoke',x,y,29+t*23,25+t*27,a,pressure?.72:.46);
   starterLine(x*.52,y*.52,x,y,pressure?'#fffbd6b3':'#ffb53db0',i%2?1.6:3.5);
   circle(x,y,2+i%3,'#fff3b3');
 }
}
function drawStarters(g){
 for(const p of g.casts){
   if(p.id==='focus'&&!p.path)continue; // Draw the pulse and its impact above enemies.
   const t=p.age/p.life;
   ctx.save();ctx.lineJoin=ctx.lineCap='round';
   ctx.globalAlpha*=Math.min(1,(1-t)*3);
   ctx.translate(p.x,p.y);
   if(p.id!=='tea'||p.path!=='pull')ctx.rotate(p.a);
   if(p.id==='cutter')drawTool(p,market?.reduceMotion ? .25 : t);
   if(p.id==='focus')drawFocus(p);
   if(p.id==='rend')drawRend(p);
   if(p.id==='tea')drawTea(p,t);
   ctx.restore();
 }
}
