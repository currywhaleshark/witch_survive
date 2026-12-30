import {glint,glow,stroke} from './magic.js';
import {drawFlask} from './models.js';
import {fx,fxBurst} from './vfx.js';

const TAU=Math.PI*2;

// Linear travel across the paving, constant downward acceleration above it.
// The trail samples the same trajectory as the bottle, independent of frame rate.
export function flaskPose(p,age){
  const t=age/p.flight;
  const x=p.sx+(p.x-p.sx)*t,floor=p.sy+(p.y-p.sy)*t;
  const height=(1-t)*(27+750*p.flight*age);
  return {x,floor,y:floor-height,height};
}

export function flaskGround(c,g,reduced){
  for(const p of g.flasks){
    c.save();
    if(p.age<p.flight){
      const {x,floor,height}=flaskPose(p,p.age);
      c.fillStyle='#06102586';
      c.beginPath();c.ellipse(x,floor,10+height*.05,5,0,0,TAU);c.fill();
      glow(c,x,floor,25,'#b3e828',.44-height*.003,.49);
      c.translate(p.x,p.y);
      const t=p.age/p.flight;
      c.strokeStyle='#ddff83ac';c.lineWidth=1.65;
      for(let j=0;j<4;j++){
        c.rotate(TAU/4);c.beginPath();c.arc(0,0,8+15*(1-t),-.49,.49);c.stroke();
      }
    }else{
      const age=p.age-p.flight;
      const f=1-(1-Math.min(1,age/.23))**3;
      c.translate(p.x,p.y);c.globalAlpha*=Math.min(1,(.62-age)*2.7);
      glow(c,0,0,p.r*1.26,'#9fee2a',.8-.6*f);
      fx(c,'poison',0,0,p.r*2*f,p.r*2*f,reduced?0:age*.6);
      c.fillStyle='#b4ee382c';c.strokeStyle='#d4ff6fbb';c.lineWidth=1.4;
      c.beginPath();c.arc(0,0,p.r,0,TAU);c.fill();c.stroke();
      // Irregular lobes of the spreading liquid and a narrow foam edge.
      c.beginPath();
      for(let i=0;i<96;i++){
        const a=i*TAU/96;
        const r=(.7+.12*Math.sin(7*a)+.09*Math.sin(11*a)+.06*Math.cos(19*a))*p.r*f;
        c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      c.closePath();c.fillStyle='#82cd2766';c.fill();
      c.strokeStyle='#edffc2';c.lineWidth=3-f*2;c.stroke();
      for(let j=0;j<19;j++){
        const a=j*2.4,r=(.87+.09*Math.cos(j*33))*p.r*f;
        const x=r*Math.cos(a),y=r*Math.sin(a);
        c.beginPath();c.ellipse(x,y,2.8+1.4*Math.cos(j),1.7,a,0,TAU);
        c.fillStyle='#c2ed52';c.fill();
      }
    }
    c.restore();
  }
}

function shatter(c,p,reduced){
  const age=p.age-p.flight;
  c.save();c.translate(p.x,p.y);
  const flash=Math.max(0,1-age/.2);
  fxBurst(c,'bloom',0,0,p.r*.8,age/.43,reduced);
  glow(c,0,-5,p.r*.77,'#c8ff37',flash);
  glint(c,0,-4,34*flash,flash);
  const count=reduced?8:28;
  for(let i=0;i<count;i++){
    const a=i*2.4,life=.37+.24*(.5+.5*Math.cos(i*7)),t=age/life;
    if(t>=1)continue;
    const r=(.69+.29*Math.sin(i*11))*p.r*(1-(1-t)**2);
    const h=620*age*(life-age);
    const x=r*Math.cos(a),y=r*Math.sin(a)-h;
    c.save();c.globalAlpha*=Math.min(1,4*(1-t));
    if(!i){
      c.translate(x,y);c.rotate(t*9);
      c.fillStyle='#b45823';c.fillRect(-3,-4,6,8);
      c.fillStyle='#ffcd6c';c.fillRect(-3,-4,6,2);
    }else if(i%3===1){
      c.translate(x,y);c.rotate(a+t*10);
      c.beginPath();c.moveTo(-3,-5);c.lineTo(3,-2);c.lineTo(0,7);c.closePath();
      c.fillStyle='#85f9e5c5';c.fill();c.strokeStyle='#f4ffff';c.lineWidth=1;c.stroke();
      if(i%2)glint(c,2,-2,4,1);
    }else{
      const size=1.5+1.4*(1+Math.sin(i));
      if(t<.43)stroke(c,x*.7,y*.7,x,y,'#c6ff46c7',size);
      c.beginPath();c.arc(x,y,size,0,TAU);c.fillStyle='#b5ed2e';c.fill();
      c.strokeStyle='#f8ffbd';c.lineWidth=1;c.stroke();
    }
    c.restore();
  }
  c.restore();
}

export function drawFlasks(c,g,active,reduced){
  for(const p of g.flasks){
    if(p.age>=p.flight){shatter(c,p,reduced);continue}
    const t=p.age/p.flight,dir=p.x>=p.sx?1:-1;
    const {x,y}=flaskPose(p,p.age);
    if(!reduced){
      let last={x,y};
      for(let j=1;j<=10&&j*.014<p.age;j++){
        const sample=flaskPose(p,p.age-j*.014);
        const size=1-j/11;
        stroke(c,last.x,last.y,sample.x,sample.y,'#bcff534c',size*8);
        stroke(c,last.x,last.y,sample.x,sample.y,'#e6ffb9b3',size*2);
        if(j%3===0)glint(c,sample.x+Math.sin(j)*6,sample.y+4,5*size,.92);
        last=sample;
      }
    }
    glow(c,x,y,30,'#9aed29',.62);
    const roll=dir*(.39+t*(reduced?.8:TAU*1.23));
    drawFlask(c,x,y,roll,reduced?0:.43*Math.sin(TAU*t+.2),active);
  }
}
