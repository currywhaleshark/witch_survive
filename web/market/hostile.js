import {glow,glint,stroke} from './magic.js';
import {hotGround} from './ground.js';
import {fx,fxBurst} from './vfx.js';
const TAU=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(1,n));
const rushColor=m=>m.kind==='hound'?'#ff498c':'#ff5039';
const mineColor=attack=>attack==='vault'?'#ffbe39':attack==='tide'?'#56deff':attack==='steam'?'#ff8f55':'#ff6037';
const districtSeal=['summon','summon','surf','crater','time'];

export function nearThreat(g){
  const near=p=>Math.abs(p.x-g.x)<190&&Math.abs(p.y-g.y)<220;
  return !!(g.breach||g.boss?.follow||g.boss?.cast||g.boss?.strikes?.length||g.vent&&near(g.vent)||g.bombs.some(near)||g.cartBlasts.some(near)||g.cans.some(near)||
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
  for(const p of b.strikes){
    const color=p.blue?'#68eaff':p.water?'#6dffe8':p.web?'#efffff':b.spec.glow;
    const age=g.t-p.at,f=clamp(1+age/(p.wind||b.total)),active=p.fired;
    const left=clamp((p.until-g.t)/(p.until-p.at));
    if(!left)continue;
    const line=active&&p.end,flash=clamp(1-age/.2);
    const end=p.tip||p.end;
    const len=end?Math.hypot(end.x-p.x,end.y-p.y):0;
    c.save();c.translate(p.x,p.y);
    if(p.end)c.rotate(Math.atan2(p.end.y-p.y,p.end.x-p.x));
    c.globalAlpha*=active?(line?1:left):f===0?.36:1;
    strikeOutline(c,p,len);
    if(floor){
      const lane=p.blue?'#1564cbe0':p.water?'#00789adb':p.web?'#a02058b0':'#ac0b29c9';
      c.fillStyle=line?lane:active?color+'9c':'#dd16333f';c.fill('evenodd');
      c.clip('evenodd');
      if(p.end){
        // Advect a broken seam of plasma through the actual strike lane.
        const t=reduced?0:g.t;
        const phase=(t*185)%118;
        for(let x=-phase;x<len+118;x+=118){
          fx(c,'slash',x,0,188,p.r*(active?5:3.8),0,active?.98:.31);
          if(active&&!p.blue&&!p.water&&!p.web&&!p.travel)fx(c,'flame',x+p.r*.52,0,p.r*1.6,p.r*3.6,Math.PI/2,.74);
        }
      }else{
        const spin=reduced?0:age*(active?1.55:.56);
        fx(c,districtSeal[g.district.art]||'summon',0,0,p.r*2.05,p.r*2.05,spin,active?.92:.5);
        if(active&&!p.inner)fxBurst(c,g.district.art===2?'shatter':g.district.art===4?'cut':'blast',0,0,p.r,1-left,reduced);
      }
      if(!active){
        c.fillStyle='#fa3c2759';
        if(p.end)c.fillRect(-p.r,-p.r,(len+p.r*2)*f,p.r*2);
        else disc(c,p.inner+(p.r-p.inner)*f,'#ff382456');
      }
      c.restore();continue;
    }
    c.strokeStyle='#2b081fdf';c.lineWidth=4;c.stroke();
    c.strokeStyle=active?'#ffb77d':'#ff5445';c.lineWidth=active?2.6:2.3;c.stroke();
    if(p.end){
      if(active){
        // Keep both edges visible until the hitbox expires. The bright core drains.
        if(p.web){
          for(let i=0;i+24<len;i+=24){
            stroke(c,i,-p.r,i+24,p.r,'#fcfaff',1.6);
            stroke(c,i,p.r,i+24,-p.r,'#fcfaff',1.6);
          }
        }
        stroke(c,0,0,len*left,0,color,5+3*flash);
        stroke(c,0,0,len*left,0,'#fffada',2+2*flash);
        if(!reduced)for(let i=0;i<len;i+=34){
          const u=(age*2+i*.23)%1;
          glint(c,i-u*11,p.r*Math.sin(i)*u,4+flash*7,1-u);
        }
      }else{
        if(p.snipe){
          // Thin tracking laser, then a bright fixed core for the last 750 ms.
          const locked=age>=-.75;
          stroke(c,0,0,len,0,locked?'#fff8ab':'#ff6356',locked?4:1.4);
        }
        for(const side of [-1,1]){
          const y=side*(p.r-3);
          stroke(c,0,y,len*f,y,'#fff0b0',2.2);
          for(let x=8;x<len-6;x+=29)stroke(c,x,y,x+5,y-6*side,'#ffb38c',2);
        }
        const x=len*f;
        fx(c,'slash',x,0,p.r*2,p.r*1.34,Math.PI/2,.83);
        if(!reduced)glow(c,x,0,p.r,color,.68);
      }
    }else if(active){
      const r=(p.inner+p.r)/2;
      if(p.inner){disc(c,r,null,color,6);disc(c,r,null,'#fff7cc',1.8)}
      else fxBurst(c,g.district.art===2?'shatter':g.district.art===4?'cut':'blast',0,0,p.r*.82,1-left,reduced);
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
    if(age<=0){
      disc(c,mine.radius,'#ec232735');
      fx(c,'summon',0,0,mine.radius*2,mine.radius*2,reduced?0:age,.57);
    }
    else if(age<.29&&!reduced){
      const f=clamp(age/.29);
      c.globalAlpha=1-f;
      fxBurst(c,'blast',0,0,mine.radius,f);
    }
    c.restore();
  }
  for(const m of g.mobs){
    if(m.wind>0&&m.targets)for(const p of m.targets){
      fx(c,'summon',p.x,p.y,mine.radius*2,mine.radius*2,reduced?0:m.wind,.46);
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
      fx(c,'slash',m.length/2,0,m.length,w*3.8,0,.48);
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
      fx(c,'smoke',-d*.54,0,d*1.22,w*1.5,0,.46);
      fx(c,'slash',-d*.5,0,d*1.5,w*2.5,0,.84);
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
    glow(c,x,y,20,color,.88);
    const a=Math.atan2(p.y-p.fromY-280*(1-2*t),p.x-p.fromX);
    fx(c,'bomb',x,y,49,48,a);
  }else if(age<.34&&!reduced){
    const u=age/.34;
    c.save();c.translate(p.x,p.y);c.globalAlpha=1-u;
    fxBurst(c,'blast',0,0,mine.radius*.9,u);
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
      fx(c,'summon',0,0,74,74,reduced?0:-u*1.7);
      c.beginPath();c.arc(0,0,30,-TAU/4,TAU*(u-.25));
      c.strokeStyle='#ffdf97';c.lineWidth=3;c.stroke();
      disc(c,12,'#350f24dc');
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
      stroke(c,0,0,f.length,0,'#ce1635bb',f.width*2);
      fx(c,'slash',f.length*.52,0,f.length*1.23,f.width*7.1);
      fx(c,'ember',f.length,0,64,44,dir*1.54);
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
      fx(c,ordnance[f.type],r,0,19,16,0,.92);
      c.restore();
    }
    c.beginPath();c.arc(0,0,31,-TAU/4,TAU*(u-.25));
    c.strokeStyle='#ffe3a1';c.lineWidth=2.2;c.stroke();
  }
  c.restore();
}

const ordnance={
  can:'can',plaster:'chalk',roster:'frost',brass:'coin',counter:'coin',
  flood:'frost',tide:'frost',buoy:'frost',lamps:'thorn',dial:'soul',torch:'volt',
  gold:'coin',goldRing:'coin',vault:'coin',fire:'ember',
  scatter:'ember',bounce:'frost',seek:'seeker',barrage:'soul',split:'fork',shard:'volt'
};
function missile(c,p,reduced){
  const key=ordnance[p.attack]||'ember',age=p.age??(3-p.life);
  const len=p.mode==='barrage'?34:p.mode==='shard'?33:key==='can'||key==='coin'?41:45;
  const height=p.mode==='barrage'?30:p.mode==='shard'?25:36;
  // The red corona belongs to every hostile projectile, including cold shots.
  c.save();c.translate(p.x,p.y);c.rotate(p.a);
  glow(c,-2,0,21,'#ff2818',.82);
  if(!reduced){
    const sparks=p.mode==='barrage'?1:3;
    for(let j=0;j<sparks;j++){
      const u=(age*4+j*.37)%1,side=Math.sin(j*37+p.a*7);
      const x=-len*(.43+.61*u),y=side*(3+6*u);
      glint(c,x,y,(1-u)*3.4,.84*(1-u));
    }
    if(p.bounced!==undefined)fxBurst(c,'shatter',-(p.age-p.bounced)*p.speed,0,23,(p.age-p.bounced)/.19);
  }
  fx(c,key,0,0,len,height);
  if(p.mode==='split'&&p.age>.36)for(const sign of [-1,1]){
    stroke(c,6,sign*4,20,sign*11,'#57131b',3.2);
    stroke(c,6,sign*4,20,sign*11,'#ffe8b3',1.7);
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
