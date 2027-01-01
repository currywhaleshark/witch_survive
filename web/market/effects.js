import {glow,glint,stroke,palette,leaf} from './magic.js';
import {fx,fxBurst} from './vfx.js';
const TAU=Math.PI*2;
const items={
  heart:'#ff6888',magnet:'#44baff',coin:'#ffc163',elite:'#de94ff',royal:'#ffe978',
  xp:'#4df9e3',level:'#ffd878',hurt:'#ff4e62',boss:'#ff9d42'
};
const lifetimes={hit:.16,break:.32,boss:.81,level:.7,hurt:.36,xp:.25,coin:.32,clash:.21};
const hits={gear:'blast',glass:'shatter',thread:'cut',spore:'bloom'};
const clamp=n=>Math.min(1,Math.max(0,n));

// Sum pellets from the same volley without folding a crit into a normal hit.
export function showDamage(g,target,amount,crit){
  const list=g.damageNumbers??=[];
  for(let i=list.length-1;i>=0;i--){
    const p=list[i];
    if(g.t-p.start>.145)break;
    if(p.target===target&&p.crit===crit){
      p.amount+=amount;
      return;
    }
  }
  // Keep priority hits readable when an area attack hits a whole crowd.
  const priority=crit||target.kind==='boss'||target.kind==='elite';
  if(list.length>=4&&!priority)return;
  if(list.length>=6){
    const i=list.findIndex(p=>!p.crit&&p.target.kind!=='boss'&&p.target.kind!=='elite');
    list.splice(Math.max(i,0),1);
  }
  list.push({target,x:target.x,y:target.y,amount,crit,start:g.t,life:crit?.55:.38});
}

// Pick an open position just once. All numbers then rise at the same speed.
const positions=[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1],[0,1],[-1,1],[1,1]];
function obscuresAction(g,x,y,half,avoid){
  if(g.healing&&Math.abs(x-g.x)<34+half&&y>g.y-122&&y<g.y-55)return true;
  if(Math.abs(x-g.x)<28+half&&y>g.y-74&&y<g.y+54)return true;
  return avoid?.some(p=>Math.abs(p.x-x)<half+54&&Math.abs(p.y-y)<62);
}
function placeDamage(p,g,count,ox,oy,width,rise,avoid){
  const m=p.target;
  const lift=m.kind==='boss'?m.spec.size*.52:m.kind==='elite'?108:m.kind==='mob'?m.r+12:42;
  const above=p.y-lift;
  const y0=above+oy<145?p.y+m.r+20:above;
  const half=p.crit?25:15;
  for(const [column,row] of positions){
    const x=p.x+column*(half+30),y=y0+row*26-rise;
    if(x+ox<half||x+ox>width-half||y+oy<127)continue;
    if(obscuresAction(g,x,y,half,avoid))continue;
    let blocked=false;
    for(let i=0;i<count;i++){
      const other=g.damageNumbers[i];
      if(Math.abs(other.x-x)<half+other.half&&Math.abs(other.textY-y)<(p.crit||other.crit?25:19)){
        blocked=true;break;
      }
    }
    if(blocked)continue;
    p.x=x;p.y=y+rise;p.half=half;
    return true;
  }
  return false;
}

export function drawDamage(c,g,reduced,ox,oy,width,dangerNear){
  const list=g.damageNumbers;
  if(!list?.length)return;
  const avoid=dangerNear?g.bombs.concat(g.cartBlasts):null;
  if(avoid){
    if(g.breach)avoid.push(g.breach);
    if(g.vent)avoid.push(g.vent);
    for(const m of g.mobs)if(m.wind>0&&m.targets?.length)avoid.push(...m.targets);
  }
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  let keep=0;
  for(const p of list){
    const f=(g.t-p.start)/p.life;
    if(f>=1)continue;
    const rise=reduced?0:(g.t-p.start)*55;
    if(!p.half&&!placeDamage(p,g,keep,ox,oy,width,rise,avoid))continue;
    list[keep++]=p;
    p.textY=p.y-rise;
    if(obscuresAction(g,p.x,p.textY,p.half,avoid))continue;
    const label=String(p.amount<10?Math.round(p.amount*10)/10:Math.round(p.amount));
    c.save();c.translate(p.x,p.textY);
    c.globalAlpha=clamp((1-f)*3.1)*(dangerNear?.72:1);
    if(dangerNear)c.scale(.84,.84);
    if(p.crit){
      const pop=reduced||dangerNear?1:1+.24*clamp(1-f*4);
      c.scale(pop,pop);
      c.font='italic 900 20px Arial';
      const gold=c.createLinearGradient(0,-10,0,10);
      gold.addColorStop(0,'#fffde5');gold.addColorStop(.47,'#ffe964');gold.addColorStop(1,'#ff941f');
      c.lineWidth=5;c.strokeStyle='#50141a';c.fillStyle=gold;
      c.strokeText(label+'!',0,0);c.fillText(label+'!',0,0);
      if(f<.42)glint(c,-7-label.length*6,-8,6,1-f/.42);
    }else{
      c.font='bold 14px Arial';c.lineWidth=3.5;
      c.strokeStyle='#111127';c.fillStyle='#fffdf0';
      c.strokeText(label,0,0);c.fillText(label,0,0);
    }
    c.restore();
  }
  list.length=keep;
  c.restore();
}

// Effect age comes from combat time. No extra timers or random rolls in combat.
export function cue(g,kind,at=g,style=g.hero){
  if(kind==='xp'&&g.t-(g.lastCollect??-1)<.09)return;
  if(kind==='xp')g.lastCollect=g.t;
  const list=g.cues??=[];
  if(list.length>=48)list.shift();
  const origin=kind==='hurt'?g:at;
  list.push({kind,x:origin.x,y:origin.y,style,start:g.t,life:lifetimes[kind]??.53,
    angle:Math.atan2(at.y-g.y,at.x-g.x)});
}

export function aim(c,p,reduced){
  const z=clamp(p.life/.46);
  c.save();c.translate(p.x,p.y);
  if(!reduced)c.rotate(-p.life*1.2);
  c.scale(p.r/61,p.r/61);
  c.fillStyle='#ffa34410';c.beginPath();c.arc(0,0,61,0,TAU);c.fill();
  for(let i=0;i<4;i++){
    c.rotate(TAU/4);
    c.beginPath();c.arc(0,0,60,.11,1.46);c.lineWidth=1.25;c.strokeStyle='#ffbd5bbb';c.stroke();
    c.beginPath();c.arc(0,0,54,-.31,.31);c.lineWidth=2;c.strokeStyle='#ffd388';c.stroke();
    c.beginPath();c.moveTo(37,0);c.lineTo(51,-5);c.lineTo(60,0);c.lineTo(51,5);c.closePath();
    c.fillStyle='#783c1a';c.fill();c.lineWidth=1.3;c.stroke();
    stroke(c,43,0,53,0,'#fff5b3',2);
  }
  c.beginPath();c.arc(0,0,6+38*z,0,TAU);c.lineWidth=1.35;c.strokeStyle='#fff1b8aa';c.stroke();
  c.restore();
  if(p.life<.21){
    const y=p.y-p.life*740;
    const grad=c.createLinearGradient(p.x,y-88,p.x,y);
    grad.addColorStop(0,'#ff991000');grad.addColorStop(1,'#ffbb5a');
    stroke(c,p.x,y-88,p.x,y,grad,6);glow(c,p.x,y,27,'#ff811c',.78);
    stroke(c,p.x,y-12,p.x,y,'#fff8d7',3);
    fx(c,'ember',p.x,y,82,39,Math.PI/2);
  }
}
function blast(c,p,reduced){
  const f=clamp(1-p.life/.35),r=12+(p.r-12)*(1-(1-f)**3);
  c.save();c.translate(p.x,p.y);
  glow(c,0,0,108,'#ff6e19',1-f);
  fxBurst(c,'blast',0,0,p.r,f,reduced);
  c.globalAlpha*=1-f;
  for(let i=0;i<14;i++){
    const a=i*2.4,d=r*(.74+.15*Math.sin(i*37));
    const x=Math.cos(a),y=Math.sin(a);
    stroke(c,x*d,y*d,x*(d+12),y*(d+12),'#ffd685',1.55);
  }
  for(let j=0;j<5&&!reduced;j++){
    const a=j*2.4,d=r*(.45+.26*Math.sin(j*79));
    const x=Math.cos(a)*d,y=Math.sin(a)*d-25*f;
    glow(c,x,y,22+14*f,'#ff9326',.74);
    fx(c,'flame',x,y,19,34,a*.18,1-f);
  }
  for(const [w,color] of [[6,'#fd663760'],[1.8,'#ffdfa5']]){
    c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  glint(c,0,-7,41*(1-f),1);c.restore();
}

export function beacon(c,p,t){
  const color=items[p.type];
  const chest=p.type==='elite'||p.type==='royal',r=chest?27:p.type==='coin'?12:18;
  const y=p.y-5+Math.sin(4*t+p.x)*2;
  glow(c,p.x,y,1.86*r,color,.32+.1*Math.sin(t*4+p.x));
  if(p.type==='coin')return;
  c.save();c.translate(p.x,p.y);
  const h=chest?82:49;
  const beam=c.createLinearGradient(0,0,0,-h);
  beam.addColorStop(0,color+'93');beam.addColorStop(1,color+'00');
  c.beginPath();c.moveTo(-r*.48,0);c.lineTo(-r*.95,-h);
  c.lineTo(r*.95,-h);c.lineTo(r*.48,0);c.fillStyle=beam;c.fill();
  c.strokeStyle=color+'dd';c.lineWidth=1.25;
  c.beginPath();c.ellipse(0,5,r,r*.42,0,0,TAU);c.stroke();
  for(let i=0;i<4;i++){
    const u=(t*.71+i*.245)%1;
    glint(c,Math.sin(i*4+t)*r*.79,-9-u*h*.86,3+2*(i%2),Math.sin(u*Math.PI));
  }
  c.restore();
}
function pickup(c,p,f,color){
  const level=p.kind==='level',xp=p.kind==='xp',count=level?13:xp?4:7;
  const size=level?76:xp?25:47;
  const r=size*(.4+.6*f);
  c.globalAlpha*=1-f;
  c.strokeStyle=color;c.lineWidth=1.9-f;
  c.beginPath();c.ellipse(0,6,r,r*.62,0,0,TAU);c.stroke();
  glow(c,0,3,r*1.35,color,.55,.55);
  for(let j=0;j<count;j++){
    const a=j*TAU/count+f*.6;
    const x=Math.cos(a)*r,y=6+Math.sin(a)*r*.43-f*size*(1+j%3*.21);
    stroke(c,x,y,x,y+size*.22,color+'85',1.1);
    glint(c,x,y,level?7:4.2,1);
  }
}

function impact(c,p,f,reduced){
  const big=p.kind==='boss',kill=big||p.kind==='break',hue=palette[p.style];
  const color=big?items.boss:hue.light,spread=big?84:kill?32:17;
  const r=spread*(1-(1-f)**3);
  c.translate(0,big?-20:-5);
  fxBurst(c,big?'blast':hits[p.style],0,0,spread*1.11,f,reduced);
  c.globalAlpha*=1-f;
  glow(c,0,0,spread*1.33,color,.71);
  c.rotate(p.angle);
  if(kill){
    c.lineWidth=1.5;c.strokeStyle=hue.core;
    c.beginPath();c.arc(0,0,r,.4,2.3);c.arc(0,0,r,3.3,5.6);c.stroke();
  }
  const n=big?21:kill?7:3;
  for(let j=0;j<n;j++){
    c.rotate(2.4);
    const d=r*(.74+.3*Math.cos(j*18));
    if(p.style==='spore'&&kill)leaf(c,d,0,.5,8,color);
    else{
      c.beginPath();c.moveTo(d+7,0);c.lineTo(d,-2);c.lineTo(d-6,1);c.lineTo(d,2);
      c.fillStyle=j%2?hue.core:color;c.fill();
    }
  }
  glint(c,0,0,(big?55:kill?21:12)*(1-f),1);
}
export function foreground(c,g,ally=1,reduced=false){
  const strength=c.globalAlpha;
  c.save();c.lineCap='round';
  c.globalAlpha=strength*ally;
  if(ally)for(const p of g.effects)blast(c,p,reduced);
  for(const p of g.parts){
    c.globalAlpha=strength*(p.keepVisible?1:ally)*clamp(p.life*5);
    stroke(c,p.x,p.y,p.x-p.vx*.048,p.y-p.vy*.048,p.color,1.75);
  }
  c.restore();
  if(!g.cues)return;
  let keep=0;
  for(const p of g.cues){
    const f=(g.t-p.start)/p.life;
    if(f>=1)continue;
    g.cues[keep++]=p;
    c.save();c.translate(p.x,p.y);
    if(p.kind==='clash'){
      fxBurst(c,p.style,0,0,19,f,reduced);
    }else if(p.kind==='hurt'){
      c.rotate(p.angle);
      fxBurst(c,'cut',19,0,26,f,reduced);
      glow(c,19,0,38,items.hurt,.6*(1-f));
      c.globalAlpha=1-f;c.strokeStyle='#ffb9be';c.lineWidth=4-3*f;
      c.beginPath();c.arc(0,0,27+20*f,-.98,.98);c.stroke();
      for(let j=-2;j<=2;j++){
        c.save();c.rotate(j*.37);stroke(c,30+f*28,0,38+f*32,0,items.hurt,2);c.restore();
      }
    }else if(p.kind==='hit'||p.kind==='break'||p.kind==='boss'){
      c.globalAlpha*=ally;
      if(ally)impact(c,p,f,reduced);
    }
    else pickup(c,p,f,items[p.kind]||items.xp);
    c.restore();
  }
  g.cues.length=keep;
}

// A short-lived summoning seal, distinct from the circular attack markers.
// Driven by battle time only, so a pause or level-up freezes the whole cue.
export function bossEntrance(c,m,progress,reduced){
  const color=m.spec.glow,f=reduced?.4:progress;
  const lift=1-(1-f)**3,fade=Math.min(1,(1-progress)*3);
  c.save();c.translate(m.x,m.y+6);c.globalAlpha=fade;
  glow(c,0,-46,105,color,.63);
  c.save();c.scale(1,.51);c.rotate(-.65*lift);
  const r=48+34*lift;
  glow(c,0,0,r*1.5,color,.88);
  c.beginPath();c.arc(0,0,r,0,TAU);
  c.fillStyle='#240e29a3';c.fill();
  c.lineWidth=5;c.strokeStyle=color;c.stroke();
  c.lineWidth=1.8;c.strokeStyle='#fff1b9';c.stroke();
  c.beginPath();c.arc(0,0,r-12,0,TAU);c.stroke();
  for(let j=0;j<8;j++){
    c.rotate(TAU/8);
    stroke(c,0,-r+12,(r-12)*.707,(r-12)*.707,color,2);
    c.beginPath();c.moveTo(0,-r-14);c.lineTo(6,-r+6);
    c.lineTo(0,-r+15);c.lineTo(-6,-r+6);c.closePath();
    c.fillStyle=color;c.fill();c.strokeStyle='#ffefad';c.lineWidth=1.6;c.stroke();
    for(let i=1;i<6;i++){
      const a=i*TAU/48;
      stroke(c,Math.sin(a)*(r-4),-Math.cos(a)*(r-4),Math.sin(a)*(r-8),-Math.cos(a)*(r-8),'#ffdd98',2);
    }
  }
  c.restore();
  // Shafts of light pull up from the seal, then break into rising sparks.
  for(let j=0;j<16;j++){
    const a=j*TAU/16,x=Math.cos(a)*r*.93,y=Math.sin(a)*r*.47;
    const h=(72+36*Math.sin(j*17))*lift;
    const ray=c.createLinearGradient(0,y,0,y-h);
    ray.addColorStop(0,color+'ba');ray.addColorStop(1,color+'00');
    c.fillStyle=ray;c.fillRect(x-3,y-h,6,h);
    glint(c,x,y-h*(.5+f),j%3?4:8,1);
  }
  c.restore();
}

export function eliteSeal(c,m,t){
  c.save();c.translate(m.x,m.y+8);c.scale(1,.57);
  glow(c,0,0,61,'#a846ff',.7);
  c.rotate(t*.6);c.strokeStyle='#ffdb7f';c.lineWidth=2;
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    c.beginPath();c.arc(0,0,34,.1,Math.PI/2-.1);c.stroke();
    c.fillStyle='#fff4b7';c.fillRect(-2,30,4,8);
  }
  c.beginPath();c.arc(0,0,30,0,TAU);c.lineWidth=1.1;c.strokeStyle='#f7b3ff';c.stroke();
  c.restore();
}

export function eliteBadge(c,m){
  c.save();c.translate(m.x,m.y-73);
  c.fillStyle='#180e29';c.fillRect(-28,-4,56,8);
  c.strokeStyle='#ffd273';c.lineWidth=1;c.strokeRect(-27.5,-3.5,55,7);
  c.fillStyle='#e38aff';c.fillRect(-26,-2,52*Math.max(0,m.hp/m.max),4);
  c.beginPath();c.moveTo(-8,-4);c.lineTo(-11,-16);c.lineTo(-5,-12);
  c.lineTo(0,-20);c.lineTo(5,-12);c.lineTo(11,-16);c.lineTo(8,-4);c.closePath();
  c.strokeStyle='#351733';c.lineJoin='round';c.lineWidth=3;c.stroke();
  c.fillStyle='#ffca54';c.fill();c.strokeStyle='#fff2ae';c.lineWidth=1.2;c.stroke();
  c.translate(0,-10);c.rotate(Math.PI/4);c.fillStyle='#761aca';c.fillRect(-2.6,-2.6,5.2,5.2);
  c.restore();
}
