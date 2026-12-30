import {cacheBitmap,glint,glow,leaf,stroke} from './magic.js';
import {fx,firePlumes} from './vfx.js';

const TAU=2*Math.PI;
const colors={glass:'#8debff',spore:'#c9ff86',root:'#77efbe',poison:'#deff69',fire:'#ffc275',fort:'#80ebdf'};
const fields={glass:'glass',spore:'bloom',root:'vines',poison:'poison',fire:'fire',fort:'time'};
const tiles=new Map();
function arc(c,r,color,w,start=0,end=TAU){
  c.beginPath();c.arc(0,0,r,start,end);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}

// Textures and particles stay inside the simulation radius, even on a small phone.
export function spellFloor(c,p,type,r,t,reduced){
  if(!(r>0))return;
  const phase=reduced?0:t,spin=phase*(type==='glass'?.55:type==='fire'?-1.1:type==='fort'?.22:.09);
  const color=colors[type],vines=type==='fire'&&p.source==='combo';
  c.save();c.translate(p.x,p.y);
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  c.fillStyle=type==='fire'?'#69131253':type==='poison'?'#59840f58':'#071a3037';c.fill();
  if(type==='fire'){
    if(vines)fx(c,'vines',0,0,2*r,2*r,0,.78);
    else fx(c,'crater',0,0,1.93*r,1.93*r,.43,.72);
    firePlumes(c,r,phase,reduced);
  }
  if(type==='root')fx(c,'vines',0,0,1.45*r,1.45*r,.64-spin,.75);
  if(type==='poison')fx(c,'poison',0,0,1.36*r,1.36*r,-spin*3,.48);
  if(type==='spore'){
    // Clusters open in succession and release pollen toward the outer edge.
    for(let i=0;i<7;i++){
      const u=(phase*.44+i*.381)%1,a=TAU*i/7+spin;
      const d=r*(.51+u*.29),size=r*(.3+.45*u);
      fx(c,'bloom',Math.cos(a)*d,Math.sin(a)*d,size,size,a+u,Math.sin(u*Math.PI)*.88);
    }
  }
  if(type==='fort')fx(c,'surf',0,0,1.64*r,1.64*r,-spin,.5);
  const d=r*(vines?1.82:2.06);
  fx(c,fields[type],0,0,d,d,spin,type==='spore'?.58:type==='fort'?.78:.94);
  // Preserve contrast at the actual edge without covering the painted texture.
  arc(c,r-1,color+'b5',1.5);
  for(let i=0;i<9;i++){
    const u=(phase*.68+i*.38)%1,fade=Math.sin(u*Math.PI);
    const a=i*2.4+spin*.7,dist=r*(.19+.68*Math.sin(i*53)**2);
    const x=dist*Math.cos(a),y=dist*Math.sin(a)-u*13;
    if(type==='poison'){
      c.save();c.translate(x,y);
      const size=(3+i%4)*fade;
      glow(c,0,0,size*2,'#99d223',.52);
      if(size>.2)arc(c,size,'#d2f975ad',1.2);
      glint(c,-size*.4,-size*.5,3,fade);c.restore();
    }else if(type==='root'&&i%2)leaf(c,x,y,a+u,7*fade,'#9edc4f');
    else if(type==='fire')stroke(c,x,y,x+1,y-6*fade,'#ffdc87',1.7*fade+.1);
    else{
      glow(c,x,y,11,color,.46*fade);
      glint(c,x,y,(type==='glass'?7:4)*fade,fade);
    }
  }
  c.restore();
}
function grate(c){
  fx(c,'crater',0,0,204,204);
  const metal=c.createLinearGradient(-40,-46,36,54);
  for(const [p,color] of [[0,'#ffe09e'],[.31,'#975039'],[.54,'#452232'],[.83,'#c96f39'],[1,'#361a25']])metal.addColorStop(p,color);
  arc(c,56,'#371225',15);arc(c,56,metal,10);arc(c,62,'#ff9552',1.8);
  c.save();c.rotate(-.55);c.beginPath();c.arc(0,0,49,0,TAU);c.clip();
  c.fillStyle='#ff7427';c.fillRect(-50,-50,100,100);
  glow(c,0,0,54,'#ffd963',1);
  for(let x=-42;x<=42;x+=14){
    stroke(c,x,50,x,-50,'#351621',9);
    stroke(c,x-3,50,x-3,-50,'#c15b32',1.8);
  }
  stroke(c,-50,0,50,0,'#441624',6);
  c.restore();
  for(let j=0;j<8;j++){
    c.rotate(TAU/8);c.fillStyle='#461d20';c.fillRect(-4,-60,8,8);
    c.fillStyle='#ffd083';c.fillRect(-3,-59,6,4);
  }
}
export function hotGround(c,p,r,steam,t,reduced){
  c.save();c.translate(p.x,p.y);
  if(steam){
    let tile=tiles.get('vent');
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=256;
      const t=tile.getContext('2d');t.translate(128,128);t.scale(1.28,1.28);
      grate(t);cacheBitmap(tiles,'vent',tile);
    }
    c.drawImage(tile,-r,-r,2*r,2*r);
    for(let j=0;j<3;j++){
      const u=reduced?.34:(t*.94+j*.33)%1;
      const size=r*(.48+u*.77);
      fx(c,'smoke',(j-1)*12,-r*(.16+u*.79),size,size,.7*j+u,.46*Math.sin(u*Math.PI));
    }
  }else{
    fx(c,'crater',0,0,r*2.04,r*2.04,p.x*.13);
    fx(c,'fire',0,0,r*1.81,r*1.81,reduced?0:-t,.84);
    firePlumes(c,r,t,reduced);
  }
  for(let i=0;i<11;i++){
    const u=((reduced?0:t*1.1)+i*.38)%1,a=i*2.4;
    const d=r*(.37+.39*Math.sin(i*37)**2),x=d*Math.cos(a),y=d*Math.sin(a)-u*10;
    const light=Math.sin(u*Math.PI);
    glow(c,x,y,11,'#ff581e',light*.85);
    stroke(c,x,y,x+1,y-5*light,'#ffdf7a',1.8*light+.1);
  }
  c.restore();
}
