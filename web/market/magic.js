import {fx,fxBurst} from './vfx.js';
// The transparent upper canvas keeps the existing hit markers, enemy tells and
// sprite animation in the same coordinate system as the Three.js street.
const TAU=Math.PI*2;
export const palette={
  gear:{core:'#ffeaa7',light:'#ff983b',ink:'#c6581b'},
  glass:{core:'#c1ffff',light:'#4bbcff',ink:'#3467e9'},
  thread:{core:'#ffdcf1',light:'#ff68ae',ink:'#b83177'},
  spore:{core:'#e6ffad',light:'#8ee756',ink:'#1c995c'}
};
const glows=new Map();
const litSheets=new WeakMap();
// A restored offscreen canvas can still be blank. Rebuild on the next use.
export function cacheBitmap(cache,key,canvas){
  cache.set(key,canvas);
  canvas.addEventListener('contextlost',()=>cache.delete(key),{once:true});
}
// Cache the rim and contrast once for a whole animation sheet. Keep the
// original images untouched and share the same player rim in the 2D view.
function litSheet(image,player,packed=false){
  if(litSheets.has(image))return litSheets.get(image);
  const atlas=document.createElement('canvas');
  atlas.width=image.naturalWidth;atlas.height=image.naturalHeight;
  const c=atlas.getContext('2d');
  if(player){
    // A fine continuous rim survives both bright spells and dark pavement.
    const d=packed?1.4:image.naturalHeight/8/108;
    for(const [x,y] of [[0,-d],[0,d],[-d,0],[d,0]])c.drawImage(image,x,y);
  }else c.drawImage(image,0,-2.5);
  c.globalCompositeOperation='source-in';
  c.fillStyle=player?'#fff1bd':'#ffab6f';c.fillRect(0,0,atlas.width,atlas.height);
  c.globalCompositeOperation='source-over';
  c.filter=player?'contrast(121%) saturate(135%) brightness(98%)':'contrast(112%) saturate(138%) brightness(123%)';
  c.drawImage(image,0,0);
  cacheBitmap(litSheets,image,atlas);
  return atlas;
}
export function glow(c,x,y,r,color,opacity,stretch=1){
  if(r<=0||opacity<=0)return;
  if(!glows.has(color)){
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const t=tile.getContext('2d'),grad=t.createRadialGradient(64,64,0,64,64,64);
    for(const [p,a] of [[0,'ff'],[.2,'aa'],[.54,'32'],[1,'00']])grad.addColorStop(p,color+a);
    t.fillStyle=grad;t.fillRect(0,0,128,128);
    cacheBitmap(glows,color,tile);
  }
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=opacity;
  c.drawImage(glows.get(color),x-r,y-r*stretch,r*2,r*2*stretch);c.restore();
}

export function spark(c,s,t,hero){
  const gold=s.value>1,lit=gold?'#ffb442':'#24f6e2',size=gold?8:6;
  const x=s.x,y=s.y+Math.sin(t*4+s.x)*2;
  if(s.pull){
    const a=Math.atan2(s.y-hero.y,s.x-hero.x);
    stroke(c,x,y,x+Math.cos(a)*12,y+Math.sin(a)*12,lit+'80',2);
  }
  glow(c,x,y,14+size,lit,.57+.21*Math.sin(t*6+s.x));
  c.save();c.translate(x,y);c.rotate(.14*Math.sin(t*4+s.x));
  c.beginPath();c.moveTo(0,-size);c.lineTo(size*.62,0);c.lineTo(0,size);c.lineTo(-size*.62,0);c.closePath();
  c.fillStyle=gold?'#d77d22':'#10bfb8';c.fill();
  c.lineWidth=1;c.strokeStyle=gold?'#fff1ae':'#96fffc';c.stroke();
  glint(c,0,0,size*.89,1);c.restore();
}
export function shadow(c,o,r){
  c.save();c.translate(o.x,o.y+r*.45);
  c.fillStyle='#03061865';
  for(const k of [1.5,1.18,.88]){
    c.beginPath();c.ellipse(0,1,r*k,r*k*.42,0,0,TAU);c.fill();
  }
  c.restore();
}

export function playerPart(c,sheet,o,[x,y,w,h,left,top],ratio,offset,legs=false,packed=true){
  sheet=litSheet(sheet,true,packed);
  const k=ratio*1.09,l=left*k,t=top*k+offset*1.09;
  c.save();c.translate(o.x,o.y);
  // A faint, foreshortened reflection and a single contact light per witch.
  c.save();c.translate(0,10);c.scale(1,-.58);c.globalAlpha*=.21;
  c.drawImage(sheet,x,y,w,h,l,t-10,w*k,h*k);
  c.restore();
  if(!legs)glow(c,0,-21,52,palette[o.hero].light,.15);
  c.drawImage(sheet,x,y,w,h,l,t,w*k,h*k);
  c.restore();
}
export function sprite(c,sheet,f,cell,d,o,size,offset){
  if(o.kit)return playerPart(c,sheet,o,[f*cell,d*cell,cell,cell,-cell/2,-cell/2],size/cell,offset,false,false);
  if(o.foe||o.kind==='mob'&&!o.variant)sheet=litSheet(sheet,false);
  const s=size*1.06,top=offset+size/2-s;
  c.save();c.translate(o.x,o.y);
  c.drawImage(sheet,f*cell,d*cell,cell,cell,-s/2,top,s,s);
  if(o.flash>0)glow(c,0,-5,28,'#ffb96a',.85);
  c.restore();
}
export function glint(c,x,y,r,a){
  c.save();c.globalAlpha*=a;c.translate(x,y);
  c.fillStyle='#efffff';c.beginPath();
  c.moveTo(0,-r);c.lineTo(.13*r,-.14*r);c.lineTo(.74*r,0);
  c.lineTo(.13*r,.14*r);c.lineTo(0,r);c.lineTo(-.13*r,.14*r);
  c.lineTo(-.74*r,0);c.lineTo(-.13*r,-.14*r);c.closePath();c.fill();c.restore();
}
function crystal(c,x,y,a,r){
  glow(c,x,y,r*1.7,'#46dfff',.6);
  fx(c,'ice',x,y,r*3.4,r*2.56,a);
}

export function stroke(c,x,y,u,v,color,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

export function leaf(c,x,y,a,size,color){
  c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle=color;
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(size*.33,-size*.62,size,0);
  c.quadraticCurveTo(size*.61,size*.6,0,0);c.fill();
  stroke(c,0,0,size*.78,-.4,'#faffcc',.8);
  c.restore();
}

function scissors(c,b){
  c.save();c.translate(b.x,b.y);c.rotate(b.time*18);
  fx(c,'cut',0,0,49,45,b.time*2,.7);
  glow(c,0,0,23,'#ff4aaf',.56);
  for(const sign of [-1,1]){
    c.save();c.rotate(sign*(.28+.15*Math.cos(b.time*29)));
    c.beginPath();c.ellipse(-8,0,4.4,3,0,0,TAU);
    c.strokeStyle='#732445';c.lineWidth=4;c.stroke();
    c.strokeStyle='#ffadd6';c.lineWidth=1.9;c.stroke();
    stroke(c,-5,0,0,0,'#ffc88e',2.6);
    c.beginPath();c.moveTo(0,-2);c.lineTo(15,0);c.lineTo(3,2.2);c.lineTo(-1,1);
    c.fillStyle=sign===1?'#fff7ed':'#e1a8ed';c.fill();
    stroke(c,0,-1,14,0,'#ffffff',.8);c.restore();
  }
  c.fillStyle='#ffc152';c.beginPath();c.arc(0,0,2.6,0,TAU);c.fill();
  glint(c,10,3,5,.9);c.restore();
}

// The pivot sits behind the point that cuts the cloth. The two loops stay
// apart when the cutting edges meet, like the handles of dressmaking shears.
export function drawTailor(c,p,reduced,alpha){
  const t=p.age/p.duration,turn=p.turn;
  const open=reduced?.32:.03+.41*Math.sin(t*Math.PI*6)**2;
  const ink='#421442',gold='#ffbe55';
  c.save();c.translate(p.x,p.y-7);c.rotate(p.aim);
  c.globalAlpha*=alpha*Math.min(1,t*18,(1-t)*18);
  if(!reduced){
    c.save();if(p.returning)c.rotate(Math.PI);
    const trail=c.createLinearGradient(-148,0,0,0);
    trail.addColorStop(0,'#ff389000');trail.addColorStop(.7,'#ff398cc9');trail.addColorStop(1,'#ffe9f9');
    c.globalAlpha*=1-Math.sin(turn*Math.PI);
    stroke(c,-148,0,0,0,trail,5);
    c.setLineDash([6,5]);stroke(c,-127,0,0,0,'#fff4e4',1.5);c.setLineDash([]);
    for(const s of [-1,1]){
      stroke(c,-114,s*5,-15,s*14,trail,1.8);
      glint(c,-80,s*8,4,.86);
    }
    c.restore();
  }
  c.rotate(Math.PI*(reduced?Number(p.returning):turn*turn*(3-2*turn)));
  c.scale(p.scale,p.scale);c.translate(-19,0);
  c.lineCap=c.lineJoin='round';
  glow(c,9,0,62,'#ee247c',.48);
  const steel=c.createLinearGradient(0,0,65,0);
  for(const [at,color] of [[0,'#ab417e'],[.23,'#e88acc'],[.53,'#fff8ff'],[.7,'#bfb3ec'],[1,'#fffbf0']])
    steel.addColorStop(at,color);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.rotate(open);
    c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(-16,0,-20,-6);
    c.ellipse(-32,-11,13,8,.16,0,TAU);
    for(const [w,color] of [[9,ink],[6,gold],[3.5,'#be277f'],[1.3,'#ffe2a8']]){
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    c.beginPath();c.moveTo(-10,-3);c.lineTo(10,-1);c.lineTo(65,0);
    c.quadraticCurveTo(41,11,7,10);c.lineTo(-9,3);c.closePath();
    c.lineWidth=2.7;c.strokeStyle=ink;c.stroke();c.fillStyle=steel;c.fill();
    c.beginPath();c.moveTo(7,9);c.quadraticCurveTo(42,10,64,0);c.lineTo(13,5);
    c.fillStyle='#9e376b';c.fill();
    stroke(c,6,0,65,0,'#fffffa',2.1);stroke(c,11,8,49,4,'#ffa5ce',1.1);
    if(!reduced)glint(c,64,0,open<.1?12:5,.94);
    c.restore();
  }
  c.beginPath();c.arc(0,0,7,0,TAU);c.fillStyle=gold;c.fill();
  c.lineWidth=2;c.strokeStyle=ink;c.stroke();
  c.beginPath();c.arc(0,0,4,0,TAU);c.fillStyle='#b41d5c';c.fill();glint(c,-1,-1,4,1);
  c.restore();
}

// Mirror a single blade and its arc about the aim line. Both tips touch at
// the same instant the attack resolves, then the trails recede into the cut.
function closingCut(c,g,p,reduced){
  if(reduced&&!p.struck)return;
  const age=g.t-p.start,r=p.reach,heavy=p.heavy;
  const close=Math.min(1,age/p.contact),fade=Math.max(0,(age-p.contact)/(p.duration-p.contact));
  const tip=reduced?0:p.half*(1-close**1.65);
  const tail=p.half*(1-fade**1.4);
  const tint=heavy?'#ff385e':'#ff4aa6',light=heavy?'#ffdb89':'#ffb9ec';
  const width=heavy?22:15;
  c.save();c.translate(0,-8);c.rotate(p.aim);
  c.globalAlpha*=(reduced?.5:.96)*Math.min(1,.35+close*3,1.5*(1-fade));
  const arc=c.createRadialGradient(0,0,r-width,0,0,r);
  arc.addColorStop(0,tint+'00');arc.addColorStop(.84,tint+'a8');arc.addColorStop(1,light);
  const steel=c.createLinearGradient(12,0,r,0);
  steel.addColorStop(0,tint+'00');steel.addColorStop(.42,light);steel.addColorStop(.82,'#fff');steel.addColorStop(1,light);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    if(p===g.shear){
      c.setLineDash([5,5]);c.lineWidth=1.5;c.strokeStyle=light;
      c.beginPath();c.arc(0,0,r+7,tip,tail);c.stroke();c.setLineDash([]);
    }
    c.beginPath();c.arc(0,0,r,tip,tail);c.lineTo(0,0);c.fillStyle=arc;c.fill();
    c.beginPath();c.arc(0,0,r,tip,tail);
    c.lineWidth=heavy?10:7;c.strokeStyle=tint+'61';c.stroke();
    c.lineWidth=2;c.strokeStyle='#fff6fd';c.stroke();
    if(!reduced)for(let i=1;i<=4;i++){
      const a=tip+(tail-tip)*i/5,d=r+4*Math.sin(i*5);
      glint(c,d*Math.cos(a),d*Math.sin(a),6-i,.82);
    }
    c.rotate(tip);
    c.beginPath();c.moveTo(10,0);c.lineTo(r,0);c.quadraticCurveTo(r*.62,width*1.16,10,2);
    c.fillStyle=steel;c.fill();
    stroke(c,12,0,r,0,'#fffbee',2);
    if(!reduced&&!p.struck){
      glow(c,r,0,23,tint,.86);glint(c,r,0,10,1);
    }
    c.restore();
  }
  if(p.struck&&!reduced){
    const burst=(heavy?33:22)*(1-fade);
    glow(c,r,0,burst*1.65,tint,.94);
    for(const s of [-1,1])stroke(c,r-8,0,r+burst*.76,s*burst*.42,light,1.6);
    glint(c,r,0,burst,1);
  }
  c.restore();
}

// The dual evolution still uses alternating left/right attack clips.
function dualCut(c,g,p,reduced){
  const age=g.t-p.start,t=age/p.duration;
  const u=Math.min(1,Math.max(0,(age-p.contact)/p.duration+.22)*1.9);
  if(!u||reduced&&!p.struck)return;
  const r=p.reach,half=Math.PI/2;
  const end=reduced?half:half*(1-2*(1-u)**2);
  const start=reduced?-half:-half+half*Math.max(0,t-.42)*2.5;
  const fade=Math.min(1,(1-t)*2.8);
  c.save();c.translate(0,-8);c.rotate(p.aim+.44*p.side);c.scale(1,p.side);
  c.globalAlpha*=fade*(reduced?.58:.95);
  for(let side=0;side<2;side++){
    if(side)c.rotate(Math.PI);
    fx(c,'crescent',r*.47*Math.cos(end),r*.47*Math.sin(end),r*1.16,r*1.52,end,.74);
    const color=side?'#ffba62':'#ff67bb';
    const shine=side?'#fff2bb':'#ffe6fb';
    const edge=r*(.94+.06*u),width=18;
    const fill=c.createRadialGradient(0,0,edge-width,0,0,edge);
    fill.addColorStop(0,color+'00');fill.addColorStop(.85,color+'af');fill.addColorStop(1,shine);
    c.beginPath();c.arc(0,0,edge,start,end);c.lineTo(0,0);c.fillStyle=fill;c.fill();
    c.beginPath();c.arc(0,0,edge,start,end);
    c.strokeStyle=color+'66';c.lineWidth=7;c.stroke();
    c.strokeStyle=shine;c.lineWidth=2.2;c.stroke();
    const x=edge*Math.cos(end),y=edge*Math.sin(end);
    if(!reduced){
      // A thin, curved blade inside the cutting edge tapers into the trail.
      const back=end-.43;
      c.beginPath();c.moveTo(0,0);
      c.quadraticCurveTo(x*.65,y*.65,x,y);
      c.quadraticCurveTo(edge*.64*Math.cos(back),edge*.64*Math.sin(back),0,0);
      c.fillStyle=shine+'9c';c.fill();
      glow(c,x,y,22,color,.83);
      glint(c,x,y,11,1);
      for(let j=1;j<7;j++){
        const a=start+(end-start)*j/7,d=edge+7*Math.sin(j*8+t*3);
        glint(c,d*Math.cos(a),d*Math.sin(a),2.5+j*.62,.93);
      }
    }
  }
  c.restore();
}
function circularCut(c,g){
  const p=g.shear,f=(g.t-p.start)/p.duration,r=p.reach;
  const end=-1.88+3.76*Math.min(1,.42+f*1.95);
  c.save();c.rotate(p.aim);
  c.globalAlpha*=Math.min(1,(1-f)*p.duration*7);
  fx(c,'cut',r*.35,0,r*1.38,r*1.62,f*.36,.78);
  fx(c,'crescent',r*.34,0,r*1.37,r*1.96,end*.2,.84);
  // An outer line of stitches follows the advancing blade.
  c.setLineDash([5,5]);c.lineWidth=1.4;c.strokeStyle='#ffabc9';
  c.beginPath();c.arc(0,0,r+6,-1.88,end);c.stroke();c.setLineDash([]);
  for(const [w,tint] of [[16,'#f237ab36'],[7,'#ff5b9caa'],[2.5,'#fff5fe']]){
    c.beginPath();c.arc(0,0,r,-1.88,end);c.strokeStyle=tint;c.lineWidth=w;c.stroke();
  }
  c.beginPath();c.arc(0,0,r,-1.88,end);c.arc(0,0,r-17*(1-f),end,-1.88,true);
  c.fillStyle='#ff60a832';c.fill();
  for(let i=0;i<9;i++){
    const a=-1.88+(end+1.88)*i/9;
    glint(c,Math.cos(a)*r,Math.sin(a)*r,3+i*.47,.9);
  }
  glint(c,r*Math.cos(end),r*Math.sin(end),18,1);c.restore();
}

// Record real positions before the physics step so ricochets and returning
// scissors leave trails along the route, including the point of impact.
export function trace(b){
  const path=b.path??=[];
  if(path.length>=9)path.shift();
  path.push({x:b.x,y:b.y});
}
function ribbon(c,b,opacity=1){
  const path=b.path;
  if(!path?.length)return;
  opacity*=c.globalAlpha;
  const {core,light}=b.type==='boomerang'?palette.thread:palette[b.type];
  c.save();c.lineCap='round';
  for(let i=0;i<path.length;i++){
    const p=path[i],q=path[i+1]||b,f=(i+1)/path.length;
    c.globalAlpha=f*.4*opacity;
    stroke(c,p.x,p.y,q.x,q.y,light,6*f+.5);
    c.globalAlpha=f*.92*opacity;
    stroke(c,p.x,p.y,q.x,q.y,core,1.5*f+.4);
    if(b.type==='boomerang'){
      const zig=3*Math.sin(i*.65+b.time*16);
      stroke(c,p.x+zig*b.dy,p.y-zig*b.dx,q.x+zig*b.dy,q.y-zig*b.dx,'#ff87c2',1.4);
    }else if(i%3===0)glint(c,p.x+4*Math.cos(i),p.y+4*Math.sin(i),4*f,1);
  }
  c.restore();
}

export function projectiles(c,g,reduced){
  if(!c.globalAlpha){
    if(g.traces)g.traces.length=0;
    return;
  }
  if(g.traces){
    let count=0;
    for(const b of g.traces){
      const fade=1-(g.t-b.ended)/.105;
      if(fade<=0)continue;
      g.traces[count++]=b;ribbon(c,b,fade*.75);
    }
    g.traces.length=count;
  }
  for(const b of g.specialShots){
    ribbon(c,b);
    const a=Math.atan2(b.dy,b.dx);
    if(b.type==='glass')crystal(c,b.x,b.y,a,10);
    else if(b.type==='boomerang')scissors(c,b);
    else{
      glow(c,b.x,b.y,19,'#86fe57',.58);
      fx(c,'seed',b.x,b.y,39,32,a);
    }
  }
  c.save();c.lineCap='round';
  for(const b of g.shots){
    const hue=b.needle?palette.thread:b.turret?palette.glass:palette.gear;
    const key=b.needle?'needle':b.turret?'bolt':'brass';
    const len=b.needle?53:b.turret?34:38;
    const y=b.y-(b.lift||0),a=Math.atan2(b.dy,b.dx);
    glow(c,b.x,y,15,hue.light,.55);
    fx(c,key,b.x,y,len,b.needle?26:21,a);
    if(!reduced){
      const age=(g.t*6+(b.life||0)*2.5)%1;
      const drift=Math.sin(b.x*.017+b.y*.027+age*6)*5*age;
      glint(c,b.x-b.dx*len*age-b.dy*drift,y-b.dy*len*age+b.dx*drift,3,.74*(1-age));
    }
  }
  c.restore();
}
export function muzzle(c,life){
  c.save();c.globalAlpha*=Math.min(1,life/.08);
  glow(c,0,0,43,'#ff9832',.83,.85);
  const size=32+Math.min(1,life*13)*25;
  fx(c,'blast',7,0,size,size*.7,life*2);
  fx(c,'slash',19,0,60,38,0,.93);
  glint(c,0,0,14,1);c.restore();
}

export function vines(c,p){
  const f=Math.min(1,(.33-p.life)*7),r=p.r*(.37+f*.63);
  c.save();c.translate(p.x,p.y);c.globalAlpha*=Math.min(1,p.life*6);
  glow(c,0,0,r*1.15,'#60e673',.27);
  fx(c,'vines',0,0,r*2,r*2,f*.25);
  const petals=p.r>60?9:6;
  for(let i=0;i<petals;i++){
    c.rotate(TAU/petals);
    const end=r*(.56+.22*Math.cos(i*29));
    c.beginPath();c.moveTo(r,0);c.bezierCurveTo(r*.82,-r*.19,r*.63,r*.14,end,0);
    c.strokeStyle='#71dc87';c.lineWidth=1.5;c.stroke();
    leaf(c,end,0,Math.PI+.62,5+r*.08,'#9ee65d');
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12+f*.22,b=a+TAU/12;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(Math.cos(a+.24)*r*1.21,Math.sin(a+.24)*r*1.21,Math.cos(b)*r,Math.sin(b)*r);
    c.lineWidth=3;c.strokeStyle='#279763';c.stroke();
    c.lineWidth=1;c.strokeStyle=p.color;c.stroke();
    leaf(c,x,y,a+2.2,9+4*Math.sin(i*2),p.color);
  }
  c.restore();
}
export function finishTrace(g,b){
  if(!b.path?.length)return;
  const list=g.traces??=[];
  if(list.length>=12)list.shift();
  list.push({x:b.x,y:b.y,dx:b.dx,dy:b.dy,path:b.path,ended:g.t,type:b.type,time:b.time});
}
function lightning(c,g){
  for(const p of g.arcs){
    c.save();c.globalAlpha*=p.life/.24;c.lineJoin='round';
    const d=Math.hypot(p.tx-p.x,p.ty-p.y);
    fx(c,'bolt',p.tx,p.ty,d*1.28,38,Math.atan2(p.ty-p.y,p.tx-p.x));
    c.beginPath();c.moveTo(p.x,p.y);
    for(let j=1;j<8;j++){
      const x=p.x+(p.tx-p.x)*j/8,y=p.y+(p.ty-p.y)*j/8;
      c.lineTo(x+7*Math.sin(j*9+p.tx),y+7*Math.cos(j*9+p.ty));
    }
    c.lineTo(p.tx,p.ty);
    for(const [width,hue] of [[9,'#7664ff55'],[4,'#70d5ff'],[1.7,'#ffffff']]){
      c.strokeStyle=hue;c.lineWidth=width;c.stroke();
    }
    fxBurst(c,'shatter',p.tx,p.ty,14,1-p.life/.24);
    glint(c,p.tx,p.ty,13,1);c.restore();
  }
}
// This contact seal belongs to the player, above spells and below her sprite.
export function playerSeal(c,g,reduced){
  c.save();c.translate(g.x,g.y);
  const shade=c.createRadialGradient(0,-21,9,0,-21,55);
  shade.addColorStop(0,'#050f21c9');shade.addColorStop(1,'#050f2100');
  c.fillStyle=shade;c.fillRect(-55,-76,110,110);
  c.translate(0,9);c.scale(1,.62);
  if(!reduced)c.rotate(-g.t*.65);
  const tint=palette[g.hero];
  c.beginPath();c.arc(0,0,30,0,TAU);
  c.fillStyle='#0412269c';c.fill();c.strokeStyle='#091525df';c.lineWidth=5;c.stroke();
  c.strokeStyle=tint.core+'bc';c.lineWidth=1.15;
  for(const r of [26,30]){
    c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  }
  for(let i=0;i<16;i++){
    c.rotate(TAU/16);c.fillStyle=i%4?tint.core:'#ffe7a7';
    c.fillRect(-.85,25,1.7,i%4?3:9);
  }
  c.restore();
}
export function magic(c,g,reduced){
  const t=g.t,rank=g.upgrade;
  lightning(c,g);
  c.save();c.translate(g.x,g.y);
  const swing=g.sewing?.swing;
  if(swing?.dual)dualCut(c,g,swing,reduced);
  else if(swing)closingCut(c,g,swing,reduced);
  if(g.shear?.circle){
    circularCut(c,g);
    c.save();c.rotate(Math.PI);circularCut(c,g);c.restore();
  }else if(g.shear){
    closingCut(c,g,g.shear,reduced);
  }
  if(rank.lens)for(let side=0;side<(g.evolved.lens==='area'?2:1);side++){
    c.save();c.rotate(g.sweep+side*Math.PI);
    c.scale(g.beamLength/229,g.evolved.lens==='power'?2:1);
    c.globalCompositeOperation='lighter';
    const beam=c.createLinearGradient(0,0,229,0);
    beam.addColorStop(0,'#0090ff00');beam.addColorStop(.21,'#1585ffbb');beam.addColorStop(.94,'#5aabffac');beam.addColorStop(1,'#7bdfff00');
    c.strokeStyle=beam;
    const strength=c.globalAlpha;
    for(const w of [28,14,7,3]){
      c.globalAlpha=strength*2.7/w;c.lineWidth=w;
      c.beginPath();c.moveTo(0,0);c.lineTo(229,0);c.stroke();
    }
    c.globalAlpha=strength;c.fillStyle='#c8ffff';c.fillRect(4,-.85,221,1.7);
    fx(c,'bolt',204,0,251,33,0,.58);
    c.fillStyle='#ff70b887';c.fillRect(11,2.4,211,.84);
    for(let i=0;i<11;i++){
      const d=(t*175+i*45)%223;
      glint(c,d,Math.sin(i*45+t*4)*10,1.5+2*Math.sin(i+2)**2,.78);
    }
    glow(c,225,0,26,'#74bbff',.72);glint(c,225,0,10,1);
    c.restore();
  }
  if(rank.storm&&g.evolved.storm!=='haste'){
    const n=Math.ceil(rank.storm/2)+2,r=g.stormRadius;
    c.save();c.rotate(t*3.6);
    fx(c,'glass',0,0,r*2.06,r*2.06,reduced?-t*3.6:-t*2.7,.61);
    c.beginPath();c.arc(0,0,r,0,TAU);
    c.fillStyle='#2a61f211';c.fill();c.strokeStyle='#8cfff8aa';c.lineWidth=.72;c.stroke();
    for(let i=0;i<n;i++){
      c.rotate(TAU/n);
      for(let j=0;j<12;j++){
        const a=-j*.079;
        c.beginPath();c.arc(0,0,r,a-.082,a);c.lineWidth=3-j*.21;
        c.strokeStyle='rgba(112,221,255,'+(.77-j*.063)+')';c.stroke();
        if(j%2===1)glint(c,Math.cos(a)*(r-7+j),Math.sin(a)*(r-7+j),3.4,1-j/12);
      }
      crystal(c,r,0,Math.PI/2,12);
      glint(c,r,-4,6,1);
    }
    c.restore();
  }
  c.restore();
  // The bouncing blades and their trails live in world space.
  for(const b of g.stormBlades){
    if(!reduced){
      ribbon(c,b,.78);
      const flash=1-(t-b.bounce)/.13;
      if(flash>0){
        glow(c,b.bx,b.by,26,'#5bdfff',flash*.75);
        fxBurst(c,'shatter',b.bx,b.by,19,1-flash);
        glint(c,b.bx,b.by,4+flash*9,flash);
      }
    }
    crystal(c,b.x,b.y,Math.atan2(b.dy,b.dx),b.r);
    glint(c,b.x-b.dx*3,b.y-b.dy*3,4,.9);
  }
}

const motes=['#ff993a','#7bffbc','#84cfff','#ff6823','#ffaccf','#baff91','#68e4e1','#ffb560','#ff7e42','#ffcf92'];
export function air(c,g,w,h,ox,oy){
  c.save();
  const t=g.t,route=g.district?.art??g.route??0,forge=route===3||route===8,blossom=route===4;
  const rate=blossom ? .15 : forge ? .35 : .26;
  // Only use the game clock. Pausing freezes the weather without touching RNG.
  for(let i=0;i<(blossom?24:46);i++){
    const life=(t*rate+i*.613)%1;
    const x=(w+i*137.59+Math.sin(t+i)*(blossom?23:8))%w-ox;
    const y=(i*93.13+h+life*(blossom?170:forge?-110:-37))%h-oy;
    const a=Math.sin(life*Math.PI);
    glow(c,x,y,forge?8:5,motes[route],a*.61);
    c.save();c.globalAlpha*=a;
    if(blossom){
      c.fillStyle='#ffc5dd';c.beginPath();
      c.ellipse(x,y,1.4+.7*Math.cos(i+t*3),3.6,i+t*1.6,0,TAU);c.fill();
    }else{
      c.fillStyle=route===1||route===2?'#c1faff':'#ffd27e';
      c.fillRect(x,y,1.5,forge?3:1.5);
    }
    c.restore();
  }
  if(route<3){
    c.beginPath();
    for(let i=0;i<45;i++){
      const dx=i*79.2-t*54;
      const x=dx-Math.floor(dx/w)*w-ox;
      const y=(i*177.33+t*(310+i*4))%h-oy;
      c.moveTo(x,y);c.lineTo(x-1.4,y+7+i%6);
    }
    c.lineWidth=.72;c.strokeStyle='#afdfff45';c.stroke();
  }
  if(g.vent){
    for(let j=0;j<9;j++){
      const f=(j/9+t*.84)%1;
      glow(c,g.vent.x+Math.sin(18*j+f*3)*14,g.vent.y-f*76,13+f*24,'#ffd6bc',.23*(1-f),1.3);
    }
  }
  c.restore();
}
