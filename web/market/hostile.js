import {glow,glint,stroke} from './magic.js';
import {hotGround} from './ground.js';
const TAU=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(1,n));
const rushColor=m=>m.kind==='hound'?'#ff498c':'#ff5039';
const mineColor=attack=>attack==='vault'?'#ffbe39':attack==='tide'?'#56deff':attack==='steam'?'#ff8f55':'#ff6037';

export function nearThreat(g){
  const near=p=>Math.abs(p.x-g.x)<190&&Math.abs(p.y-g.y)<220;
  return !!(g.breach||g.boss?.follow||g.boss?.strikes?.length||g.vent&&near(g.vent)||g.bombs.some(near)||g.cans.some(near)||
    g.mobs.some(m=>m.wind>0||m.dash>0));
}

function disc(c,r,fill,edge,width=1){
  c.beginPath();c.arc(0,0,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}

// The same outline bounds both layers. Keep holes in shock waves transparent.
function strikeOutline(c,p,len){
  c.beginPath();
  if(p.end){
    c.arc(len,0,p.r,-Math.PI/2,Math.PI/2);
    c.arc(0,0,p.r,Math.PI/2,Math.PI*1.5);
    c.closePath();
  }else{
    c.arc(0,0,p.r,0,TAU);
    if(p.inner){c.moveTo(p.inner,0);c.arc(0,0,p.inner,0,TAU)}
  }
}
function strikeMarks(c,g,floor,reduced){
  const b=g.boss;
  if(!b?.strikes?.length)return;
  const color=b.spec.glow;
  for(const p of b.strikes){
    const age=g.t-p.at,f=clamp(1+age/b.total),active=p.fired;
    const left=clamp((p.until-g.t)/(p.until-p.at));
    if(!left)continue;
    const line=active&&p.end,flash=clamp(1-age/.2);
    const len=p.end?Math.hypot(p.end.x-p.x,p.end.y-p.y):0;
    c.save();c.translate(p.x,p.y);
    if(p.end)c.rotate(Math.atan2(p.end.y-p.y,p.end.x-p.x));
    c.globalAlpha*=active?(line?1:left):f===0?.36:1;
    strikeOutline(c,p,len);
    if(floor){
      c.fillStyle=line?'#f52436a3':active?color+'ac':'#dd163343';c.fill('evenodd');
      if(!active){
        c.clip('evenodd');
        c.fillStyle='#fa3c2759';
        if(p.end)c.fillRect(-p.r,-p.r,(len+p.r*2)*f,p.r*2);
        else disc(c,p.inner+(p.r-p.inner)*f,'#ff382456');
      }
      c.restore();continue;
    }
    c.strokeStyle='#2b081fe6';c.lineWidth=5.4;c.stroke();
    c.strokeStyle=active?'#fffbdc':'#ff5445';c.lineWidth=active?4:2.8;c.stroke();
    if(p.end){
      if(active){
        // Keep both edges visible until the hitbox expires. The bright core drains.
        stroke(c,0,0,len,0,color,7+6*flash);
        stroke(c,0,0,len*left,0,'#fffada',3+2*flash);
        if(!reduced&&flash)for(let i=0;i<len;i+=34)glint(c,i,0,10,.95*flash);
      }else{
        for(const side of [-1,1]){
          const y=side*(p.r-3);
          stroke(c,0,y,len*f,y,'#fff0b0',2.2);
          for(let x=8;x<len-6;x+=29)stroke(c,x,y,x+5,y-6*side,'#ffb38c',2);
        }
        const x=len*f;
        stroke(c,x,-p.r+4,x,p.r-4,'#fff3d2',2);
        if(!reduced)glow(c,x,0,p.r,color,.68);
      }
    }else if(active){
      const r=(p.inner+p.r)/2;
      disc(c,r,null,color,7);disc(c,r,null,'#fff7cc',2.5);
      if(!reduced)for(let i=0;i<12;i++){
        c.rotate(TAU/12);glint(c,r+age*65,0,6,.9);
      }
    }else{
      c.beginPath();c.arc(0,0,p.r-3.5,-TAU/4,TAU*(f-.25));
      c.strokeStyle='#fff4bc';c.lineWidth=2.5;c.stroke();
      for(let i=0;i<12;i++){
        c.rotate(TAU/12);
        stroke(c,0,p.r-5,0,p.r-(i%3===0?13:9),i%3===0?'#fff1c1':'#ff9b81',2);
      }
      if(!p.inner){
        disc(c,7,null,'#ffba90',2);
        for(let i=0;i<4;i++){c.rotate(TAU/4);stroke(c,0,5,0,14,'#ffe2ba',2)}
      }
    }
    c.restore();
  }
}

// Translucent fills and the slipstream stay behind all units. The more
// important edges and projectiles use the foreground even in a dense crowd.
export function threatFloor(c,g,mine,steam,reduced){
  strikeMarks(c,g,true,reduced);
  const sweep=g.boss?.follow;
  if(sweep?.type==='sweep'){
    c.save();c.translate(sweep.x,sweep.y);
    c.beginPath();c.moveTo(0,0);
    c.arc(0,0,sweep.length+sweep.width,sweep.angle,sweep.from+sweep.arc,sweep.arc<0);
    c.fillStyle='#e719303b';c.fill();c.restore();
  }
  if(g.breach){
    c.save();c.globalAlpha=.52+.48*clamp(1-g.breach.life/steam.delay);
    hotGround(c,g.breach,steam.blast,true,g.t,reduced);
    c.restore();
  }
  if(g.vent)hotGround(c,g.vent,steam.radius,true,g.t,reduced);
  for(const p of g.bombs){
    const age=mine.burn-p.life,color=mineColor(p.attack);
    if(age>0)hotGround(c,p,mine.radius,false,g.t,reduced);
    c.save();c.translate(p.x,p.y);
    if(age<=0)disc(c,mine.radius,'#ec232735');
    else if(age<.29&&!reduced){
      const f=clamp(age/.29);
      c.globalAlpha=1-f;
      disc(c,mine.radius*(1-(1-f)**3),color+'85','#ffffcc',5-3*f);
    }
    c.restore();
  }
  for(const m of g.mobs){
    if(m.wind>0&&m.targets)for(const p of m.targets){
      c.save();c.translate(p.x,p.y);disc(c,mine.radius,'#b40f313d');c.restore();
    }
    if(m.attack!=='rush'||!(m.wind>0||m.dash>0||m.recover>.24))continue;
    const color=rushColor(m),w=m.r+8;
    c.save();c.translate(m.x,m.y);c.rotate(m.lock);
    if(m.wind>0){
      const f=clamp(1-m.wind/m.total);
      const lane=c.createLinearGradient(0,-w,0,w);
      lane.addColorStop(0,color+'c0');lane.addColorStop(.25,'#8d132146');
      lane.addColorStop(.75,'#8d132146');lane.addColorStop(1,color+'c0');
      c.fillStyle=lane;c.fillRect(0,-w,m.length,2*w);
      c.fillStyle=color+'41';c.fillRect(0,-w,m.length*f,2*w);
      for(let x=0;x<m.length-10;x+=17)for(const side of [-1,1])
        stroke(c,x,side*(w-3),x+6,side*(w-9),'#ffe3ad99',3.5);
      const size=Math.min(10,w*.35);
      for(let x=15+(reduced?0:(f*77)%38);x<m.length-2;x+=38){
        c.beginPath();c.moveTo(x-size,-size);c.lineTo(x,0);c.lineTo(x-size,size);
        c.strokeStyle='#330d2266';c.lineWidth=5;c.stroke();
        c.strokeStyle='#fff8e4';c.lineWidth=2.3;c.stroke();
      }
      glow(c,m.length*f,0,w*1.3,color,.41,.92);
    }else if(!reduced){
      const d=Math.min(98,m.length-m.remaining);
      const fade=m.dash>0?1:clamp((m.recover-.24)/.31);
      c.globalAlpha=fade;
      for(let j=-3;j<=3;j++){
        const y=j*w*.25,end=-d*(.7+.24*Math.sin(j*8+g.t*31));
        stroke(c,0,y,end,y*1.26,color+'69',8);
        stroke(c,0,y,end*.85,y*1.26,'#fff0dcab',1.5);
      }
      if(m.dash<=0)disc(c,w*(1.8-fade),null,color,fade*4);
    }
    c.restore();
  }
}

function charge(c,m,f){
  const len=m.length,w=m.r+8,color=rushColor(m);
  if(len<2)return;
  c.save();c.translate(m.x,m.y);c.rotate(m.lock);c.lineCap='butt';
  for(const side of [-1,1]){
    const y=w*side;
    stroke(c,0,y,len,y,'#290d21dc',6);
    stroke(c,0,y,len,y,color,3.4);
    stroke(c,0,y,len*f,y,'#fffbe8',1.6);
  }
  stroke(c,len,-w,len,w,color,2);
  if(m.kind==='hound'){
    c.translate(Math.hypot(m.aimX-m.x,m.aimY-m.y),0);
    disc(c,11+17*(1-f),null,'#ffdaeb',2);
  }
  c.restore();
}

function aim(c,m,f,reduced){
  if(!m.rays.length)return;
  const color=m.tint,r=m.r+5;
  c.save();c.translate(m.x,m.y);
  for(const a of m.rays){
    c.save();c.rotate(a);
    stroke(c,r,0,225,0,'#23071ccc',3.6);
    stroke(c,r,0,225,0,'#ff604bd6',1.7);
    const head=r+f*(225-r);
    stroke(c,Math.max(r,head-22),0,head,0,'#fffee0',2);
    for(const side of [-1,1])stroke(c,head-6,side*4,head,0,'#fff3c2',1.6);
    if(!reduced){
      c.setLineDash([4,12]);c.lineDashOffset=-f*48;
      stroke(c,r,0,225,0,'#ffc89bbb',2);
    }
    c.restore();
  }
  glow(c,0,0,r+22,color,.36+f*.35);
  c.strokeStyle='#fff3d7';c.lineWidth=2;
  c.beginPath();c.arc(0,0,r,-TAU/4,TAU*(f-.25));c.stroke();
  glint(c,0,0,6+f*10,.86);
  c.restore();
}

// The fixed outer rim is the hit radius. The inner fuse fills up to impact,
// then drains over exactly the lifetime of the damaging ground.
function reticle(c,p,r,f,active){
  c.save();c.translate(p.x,p.y);
  if(!active)c.setLineDash([TAU*r/24*.71,TAU*r/24*.29]);
  disc(c,r,null,'#280819eb',6);
  disc(c,r,null,active?'#ff4529':'#ff6149',3.4);
  c.setLineDash([]);
  c.beginPath();c.arc(0,0,r-3.4,-TAU/4,TAU*(clamp(f)-.25));
  c.lineWidth=4;c.strokeStyle='#481121bf';c.stroke();
  c.lineWidth=2.2;c.strokeStyle='#fff3b6';c.stroke();
  c.rotate(Math.PI/4);
  for(let j=0;j<4;j++){
    c.rotate(TAU/4);
    const d=r-(active?5:6+6*f);
    c.beginPath();c.moveTo(d,-5);c.lineTo(d-6,0);c.lineTo(d,5);
    c.lineJoin='round';c.lineWidth=4.5;c.strokeStyle='#571629';c.stroke();
    c.lineWidth=2.3;c.strokeStyle=active?'#ff9364':'#ffebae';c.stroke();
  }
  c.restore();
}

function bomb(c,p,mine,reduced){
  const age=mine.burn-p.life,t=clamp(1+age/mine.air),color=mineColor(p.attack);
  reticle(c,p,mine.radius,age>0?p.life/mine.burn:.32+.68*t,age>0);
  if(age<=0){
    const x=p.fromX+(p.x-p.fromX)*t,y=p.fromY+(p.y-p.fromY)*t-280*t*(1-t);
    c.save();c.translate(x,y);
    glow(c,0,0,20,color,.88);
    if(!reduced)c.rotate(t*5);
    stroke(c,0,-7,3,-12,'#ffe883',2);
    glint(c,3,-12,5,1);
    disc(c,8,'#311933',color,2);
    stroke(c,-5,4,5,-4,'#fff2c5',2.5);
    c.restore();
  }else if(age<.34&&!reduced){
    const u=age/.34;
    c.save();c.translate(p.x,p.y);c.globalAlpha=1-u;
    for(let j=0;j<10;j++){
      c.rotate(TAU/10);
      stroke(c,11*u,0,11+u*(27+8*Math.sin(j*63)),0,color,4);
      stroke(c,13*u,0,8+u*24,0,'#fff9cd',2);
    }
    c.restore();
  }
}

function followWarning(c,g,reduced){
  const b=g.boss,f=b?.follow;
  if(!f)return;
  const u=clamp((g.t-f.start)/(f.at-f.start));
  c.save();
  if(f.type==='summon'){
    for(const p of f.portals){
      c.save();c.translate(p.x,p.y);
      glow(c,0,0,38,b.spec.glow,.45);
      disc(c,23,'#420c26cc','#ff5649',2.5);
      c.beginPath();c.arc(0,0,19,-TAU/4,TAU*(u-.25));
      c.strokeStyle='#ffdf97';c.lineWidth=3;c.stroke();
      for(let i=0;i<5;i++){
        c.rotate(TAU/5);
        stroke(c,-4,-25,0,-30,'#ffbaa0',2);stroke(c,4,-25,0,-30,'#ffbaa0',2);
      }
      // Two eyes and fangs distinguish a summon from an explosive target.
      for(const side of [-1,1]){
        stroke(c,side*9,-5,side*3,-2,'#fff39d',3);
        stroke(c,side*4,4,side*4,9,'#ffe6ba',2);
      }
      c.restore();
    }
  }else if(f.type==='sweep'){
    c.translate(f.x,f.y);
    const dir=Math.sign(f.arc),end=f.from+f.arc,r=f.length+f.width;
    c.beginPath();c.arc(0,0,r,f.angle,end,dir<0);
    c.strokeStyle='#380e26';c.lineWidth=6;c.stroke();
    c.strokeStyle='#ff5235';c.lineWidth=3;c.stroke();
    // Arrowheads follow the sweep direction. The trailing side is safe.
    for(let a=f.angle+.16*dir;(end-a)*dir>.05;a+=.34*dir){
      c.save();c.rotate(a);
      for(const side of [-1,1])stroke(c,r-8+side*4,-5*dir,r-8,3*dir,'#ffe0a3',2);
      c.restore();
    }
    c.rotate(f.angle);c.lineCap='round';
    if(f.active){
      if(!reduced){
        // Taper the wake backwards to show the safe side of the blade.
        for(let i=1;i<=8;i++){
          const a=-dir*i*.055;
          stroke(c,0,0,f.length*Math.cos(a),f.length*Math.sin(a),'#ff704229',f.width*1.5);
          c.beginPath();c.arc(0,0,f.length+3,a,a+dir*.058,dir<0);
          c.strokeStyle='#ffd979';c.lineWidth=9-i;c.stroke();
        }
      }
      stroke(c,0,0,f.length,0,'#6c0b30',f.width*2+3);
      stroke(c,0,0,f.length,0,'#ff402d',f.width*2);
      stroke(c,0,0,f.length,0,'#ffb74e',13);
      stroke(c,0,0,f.length,0,'#fff7d6',5);
      glint(c,f.length,0,17,1);
    }else{
      stroke(c,0,0,f.length,0,'#f82a3866',f.width*2);
      for(const side of [-1,1]){
        stroke(c,0,side*f.width,f.length,side*f.width,'#ff6951',2);
        stroke(c,0,side*f.width,f.length*u,side*f.width,'#fff0b3',2.5);
      }
    }
  }else{
    c.translate(f.x,f.y);
    const r=40+u*9;
    for(const a of f.rays){
      c.save();c.rotate(a);
      stroke(c,26,0,r+18,0,'#3a1024cc',5);
      stroke(c,26,0,r+18,0,'#ff6447',2.2);
      for(const side of [-1,1])stroke(c,r+11,side*5,r+18,0,'#ffefc2',2);
      c.translate(r,0);disc(c,5,'#4a1630','#ff5e41',2);disc(c,3.5,f.tint);
      c.restore();
    }
    c.beginPath();c.arc(0,0,31,-TAU/4,TAU*(u-.25));
    c.strokeStyle='#ffe3a1';c.lineWidth=2.2;c.stroke();
  }
  c.restore();
}

function missile(c,p,reduced){
  const color=p.tint||'#ff4439';
  const d=reduced?9:Math.min(28,(p.age??(3-p.life))*(p.speed||133));
  const coin=['brass','counter','gold','goldRing','vault'].includes(p.attack);
  c.save();c.translate(p.x,p.y);c.rotate(p.a);
  glow(c,-3,0,22,color,.58);
  stroke(c,-d,0,0,0,'#390e24be',9);
  stroke(c,-d,0,0,0,'#ff4937c7',5.5);
  stroke(c,-d*.8,0,0,0,'#fff6dcaa',2.4);
  disc(c,9,'#280f20','#ff644c',1.5);
  if(p.mode==='bounce'){
    if(!reduced&&p.age-p.bounced<.16)disc(c,13+66*(p.age-p.bounced),null,'#c8ffff',2);
    c.rotate(TAU/8);c.fillStyle=color;c.fillRect(-5,-5,10,10);
    if(p.bounces){c.strokeStyle='#226690';c.strokeRect(-3,-3,6,6)}
  }else if(p.mode==='seek'){
    c.beginPath();c.moveTo(9,0);c.lineTo(-6,7);c.lineTo(-3,0);c.lineTo(-6,-7);c.closePath();
    c.fillStyle=color;c.fill();stroke(c,-1,0,5,0,'#ffffff',2);
  }else if(p.mode==='split'){
    for(const side of [-1,1]){
      stroke(c,-3,0,7,side*5,color,4);
      if(p.age>.36)stroke(c,8,side*5,20,side*10,'#ffe8b3',2);
    }
    disc(c,3,'#fff9de');
  }else if(p.mode){
    disc(c,6,color);disc(c,3,'#fffbe4');
  }else if(!p.tint){
    if(!reduced)c.rotate(p.life*8);
    c.fillStyle='#601c38';c.fillRect(-6,-9,12,18);
    c.fillStyle='#ff3738';c.fillRect(-5,-8,10,16);
    c.fillStyle='#ffa287';c.fillRect(-4,-6,2,12);
    c.fillStyle='#ffecc4';
    for(const y of [-8,6])c.fillRect(-6,y,12,2);
    c.rotate(-.38);c.fillRect(-5,-1.7,10,3.4);
  }else if(p.attack==='dial'){
    // Keep the common red enemy outline around the clock face.
    disc(c,7,'#512d7d',color,1.4);
    if(!reduced)c.rotate(-p.life*5);
    stroke(c,0,-5,0,0,'#ffffff',1.7);
    stroke(c,0,0,3,2,'#ffe598',1.7);
  }else if(p.chill){
    c.beginPath();c.moveTo(-10,0);c.lineTo(-2,-6);c.lineTo(11,0);c.lineTo(-2,6);c.closePath();
    c.fillStyle='#226ecf';c.fill();c.strokeStyle='#d2ffff';c.lineWidth=1.6;c.stroke();
    c.beginPath();c.moveTo(-8,0);c.lineTo(-2,-5);c.lineTo(9,0);c.lineTo(-2,1);
    c.fillStyle=color;c.fill();stroke(c,-6,0,8,0,'#ffffff',1.6);
    if(!reduced)glint(c,-d*.72,-4,3,.96);
  }else if(coin){
    if(!reduced)c.rotate(p.life*6);
    disc(c,8,'#973c20','#fff2ab',1.2);
    disc(c,6.4,color,'#ffdb63',1.2);
    c.fillStyle='#85381d';c.fillRect(-2.7,-2.7,5.4,5.4);
    glint(c,4,-4,3.5,1);
  }else if(p.attack==='fire'||p.attack==='torch'){
    const flicker=reduced?0:Math.sin(p.life*28)*3;
    c.beginPath();c.moveTo(-d,flicker);c.lineTo(-3,-7);c.lineTo(5,0);c.lineTo(-3,7);
    c.fillStyle='#ff522b';c.fill();
    disc(c,6.8,'#ff8322','#ffcca7',1.4);disc(c,4,'#fffabc');
  }else if(p.attack==='lamps'){
    disc(c,7,'#164249',color,1.6);
    disc(c,4.5,color);
    glint(c,0,0,5,1);
  }else if(p.attack==='buoy'){
    disc(c,7,'#2d5b87',color,1.6);
    c.translate(-2,-2);disc(c,2,'#edffff');
  }else{
    disc(c,7,'#a14d39',color,2);
    c.rotate(.79);c.fillStyle='#fff8dc';c.fillRect(-3.3,-3.3,6.6,6.6);
  }
  c.restore();
}

// Windup paths go over friendly beams but never through the witch's face.
export function drawWindups(c,g,reduced){
  strikeMarks(c,g,false,reduced);
  followWarning(c,g,reduced);
  for(const m of g.mobs){
    if(m.wind>0){
      const f=clamp(1-m.wind/m.total);
      if(m.attack==='rush')charge(c,m,f);
      else aim(c,m,f,reduced);
    }else if(!reduced&&m.recover>0&&m.attack!=='rush'&&m.rays?.length){
      const f=m.recover/.24;
      glow(c,m.x,m.y,46,m.tint,f*.8);glint(c,m.x,m.y,23*f,f);
    }
  }
}
export function drawThreats(c,g,mine,steam,reduced){
  if(g.vent)reticle(c,g.vent,steam.radius,(g.vent.end-g.t)/steam.duration,true);
  if(g.breach){
    const p=g.breach;
    reticle(c,p,steam.blast,1-p.life/steam.delay,false);
    c.save();c.translate(p.x,p.y-steam.blast-4);
    disc(c,10,'#991e26','#ffca77',1.8);
    c.fillStyle='#fff9db';c.fillRect(-1.6,-6,3.2,8);c.fillRect(-1.6,4,3.2,3);
    c.restore();
  }
  for(const m of g.mobs)if(m.wind>0&&m.targets?.length){
    const f=clamp(1-m.wind/m.total);
    for(const p of m.targets)reticle(c,p,mine.radius,.32*f,false);
  }
  for(const p of g.bombs)bomb(c,p,mine,reduced);
  for(const p of g.cans)missile(c,p,reduced);
}
