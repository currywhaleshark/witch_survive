import * as T from 'three';
import { BLOCK, HALF_W, HALF_H } from './layout.mjs';

// Positions are (street x, street y, height). Uncompress the depth axis once
// so an orthographic projection of the paving matches the combat coordinates.
export const SIN=.68, COS=Math.sqrt(1-SIN*SIN);
const shops=[
  ['월광당','약방',0x055064,0x128890,0x93fff1],
  ['별빛 서점','서점',0x333259,0x615490,0xfab1ff],
  ['초승 국수','국수',0x992843,0xe05556,0xffc164],
  ['달밤 다방','다방',0x68314e,0xb64e73,0xff929e]
];

// A flat fallback still needs to mark every solid footprint, even without WebGL.
export function flatStalls(c,g){
  for(const shop of g.shops){
    const [name,,roof,stripe,tint]=shops[shop.id];
    const css=v=>'#'+v.toString(16).padStart(6,'0');
    c.save();c.translate(shop.x,shop.y);c.rotate(-shop.angle);
    c.fillStyle='#060c1fc4';c.fillRect(-HALF_W-4,-HALF_H+5,HALF_W*2+8,HALF_H*2);
    c.fillStyle='#503444';c.fillRect(-HALF_W,-HALF_H,HALF_W*2,HALF_H*2);
    for(let i=-5;i<5;i++){
      c.fillStyle=css(i%2?roof:stripe);c.fillRect(i*10,-35,10,50);
      c.beginPath();c.arc(i*10+5,15,5,0,Math.PI);c.fill();
    }
    c.strokeStyle='#eaba75';c.lineWidth=1.3;c.strokeRect(-HALF_W,-HALF_H,HALF_W*2,HALF_H*2);
    c.fillStyle='#d69154';c.fillRect(-49,25,98,6);
    c.fillStyle='#101328';c.fillRect(-38,-19,76,22);
    c.fillStyle=css(tint);c.font='bold 12px "Malgun Gothic", sans-serif';c.textAlign='center';
    c.fillText(name,0,-4,68);
    for(const x of [-44,44]){
      c.fillStyle='#ffd887';c.beginPath();c.ellipse(x,14,4,6,0,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
}

export function lettering(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  c.textAlign='center';c.textBaseline='middle';
  shops.forEach(([name,short,,,tint],i)=>{
    const y=i*128, ink='#'+tint.toString(16);
    c.fillStyle='#101328';c.fillRect(0,y,1024,128);
    for(const [x,w] of [[4,756],[768,128],[896,128]]){
      c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(x+7,y+8,w-14,112);
      c.strokeStyle='#c68846';c.lineWidth=2;c.strokeRect(x+14,y+15,w-28,98);
    }
    c.fillStyle=ink;c.shadowBlur=18;c.shadowColor=ink;
    c.font='bold 93px "Malgun Gothic",sans-serif';
    c.fillText('✦ '+name+' ✦',384,y+69,696);
    c.font='bold 91px "Malgun Gothic",sans-serif';
    c.fillStyle='#fff5c7';
    c.fillText(short[0],832,y+69,92);c.fillText(short[1],960,y+69,92);
    c.shadowBlur=0;
  });
  const texture=new T.CanvasTexture(canvas);
  return texture;
}

function batch(){
  const pos=[],color=[],uv=[],index=[],halos=[],canopy=[];
  let cover=0;
  function vertex([x,y,h],tint,k,u=-1,v=-1){
    pos.push(x,h,y/SIN);
    color.push((tint>>16)*k/255,((tint>>8)&255)*k/255,(tint&255)*k/255);
    uv.push(u,v);
    canopy.push(cover);
  }
  function face(a,b,c,d,tint,k=1,label=-1){
    const start=pos.length/3;
    if(label<0){
      for(const p of [a,b,c,d])vertex(p,tint,k);
    }else{
      const part=label%3;
      const v=1-Math.floor(label/3)*.25, left=[0,.75,.875][part], right=[.75,.875,1][part];
      vertex(a,tint,k,left,v-.249);vertex(b,tint,k,right,v-.249);
      vertex(c,tint,k,right,v-.001);vertex(d,tint,k,left,v-.001);
    }
    index.push(start,start+1,start+2,start,start+2,start+3);
  }
  function box(x,y,h,w,d,z,tint){
    const l=x-w/2,r=x+w/2,f=y+d/2,b=y-d/2,t=h+z;
    face([l,f,h],[r,f,h],[r,f,t],[l,f,t],tint,.83);
    face([l,b,h],[l,f,h],[l,f,t],[l,b,t],tint,.57);
    face([r,f,h],[r,b,h],[r,b,t],[r,f,t],tint,.68);
    face([l,b,h],[r,b,h],[r,b,t],[l,b,t],tint,.55);
    face([l,b,t],[l,f,t],[r,f,t],[r,b,t],tint,1.14);
    face([l,b,h],[l,f,h],[r,f,h],[r,b,h],tint,.4);
  }
  function band(x,y,h,r,s,z,tint,n=12){
    const point=(i,r,height)=>[x+Math.cos(i*2*Math.PI/n)*r,y+Math.sin(i*2*Math.PI/n)*r*SIN,height];
    for(let i=0;i<n;i++){
      face(point(i,r,h),point(i+1,r,h),point(i+1,s,h+z),point(i,s,h+z),tint,.88+.18*Math.sin(i*2*Math.PI/n));
    }
  }
  function glow(x,y,h,r,tint,intensity){halos.push({x,y,h,r,tint,intensity})}
  function lamp(x,y,h,r,tint){
    const brass=0xa96631;
    band(x,y,h-1.48*r,0,r*.55,.28*r,brass);
    band(x,y,h-1.2*r,r*.51,r,.57*r,tint);
    for(let i=-2;i<2;i++){
      band(x,y,h+i*.32*r,r,r,.29*r,i===0?0xfff2b4:tint);
      band(x,y,h+(i+.9)*.32*r,r,r,.035*r,brass);
    }
    band(x,y,h+.64*r,r,.48*r,.56*r,tint);
    band(x,y,h+1.2*r,r*.6,0,.28*r,brass);
    box(x,y,h-2.25*r,1.6,1,r*.85,0xd53635);
    glow(x,y,h,r*4.4,tint,.64);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('canopy',new T.Float32BufferAttribute(canopy,1));
    geo.setIndex(index);
    return {geo,halos};
  }
  return {box,face,band,lamp,glow,finish,roofLayer:value=>{cover=value}};
}

export function kiosk(id){
  const {box,face,band,lamp,glow,finish,roofLayer}=batch();
  const [,,roof,stripe,tint]=shops[id];
  const wood=0x553141, dark=0x261c32, gold=0xe0a950;
  // Raised wooden deck, lattice and illuminated back wall.
  box(0,0,0,110,77,4,dark);
  for(let i=-6;i<=6;i++)box(i*8,0,4,7.7,74,1,i%3?0x734039:0x824042);
  box(0,-28,4,103,7,64,wood);
  for(let i=-4;i<=4;i++){
    box(i*10.8,-24,31,9,2,34,tint);
    box(i*10.8,-22,45,10,2,1.5,wood);
  }
  for(const x of [-49,49]){
    box(x,3,4,4,64,23,wood);
    box(x,3,26,6,64,3,gold);
    for(const y of [-29,31]){
      box(x,y,2,5,5,79,wood);
      for(const h of [5,58,72])box(x,y,h,6,6,3,gold);
    }
    // Hang both characters clear of the eaves, even on the angled stalls.
    box(x*1.29,15,88,36,2,3,wood);
    box(x*1.57,15,52,21,5,56,dark);
    box(x*1.57,15,108,1.6,1.6,5,gold);
    const l=x*1.57-10,r=l+20;
    for(let j=0;j<2;j++){
      const z=80-27*j;
      face([l,18,z],[r,18,z],[r,18,z+27],[l,18,z+27],0xffffff,1,3*id+1+j);
    }
    glow(x*1.57,19,81,32,tint,.19);
    lamp(x*1.07,40,51,7.6,id===0?0x53ffdf:0xff7331);
    box(x*1.07,40,61,1,1,12,gold);
  }
  box(0,27,4,93,15,21,wood);
  for(let i=-5;i<=5;i++)box(i*8.3,35,5,7,1.5,20,i%2?0x975538:0x723c35);
  box(0,28,25,102,19,3,0xeb9b54);
  box(0,37,23,100,1.3,1.6,tint);
  for(let i=-6;i<=6;i++){
    const x=i*6.6,h=5+Math.abs((i*43+id*5)%7);
    if(id===0||id===3){
      const glass=[0x93ffc3,0xf07396,0x79cdff,0xffc273][(i+6+id)%4];
      band(x,29,28,2.7,2.8,h*.6,glass,7);
      band(x,29,28+h*.6,2.8,1.1,h*.25,glass,7);
      box(x,29,28+h*.85,2,1.5,h*.2,gold);
    }else if(id===1){
      for(let j=0;j<h/3;j++)box(x,30,28+3*j,6,7,2.6,[0x5098ac,0xcf5149,0xe9bb74][j%3]);
    }else if(i%2===0){
      band(x,29,28,3,5,5,0xfce7ca);
      band(x,29,33,4.7,0,.5,0xf78931);
    }
  }
  glow(0,30,40,78,0xff9239,.32);
  // Curved striped canopy, gold ridge, scalloped valance and cloth banner.
  roofLayer(1);
  const ribs=[[-41,71],[-25,86],[-8,96],[4,95],[22,80],[34,75],[44,74]];
  for(let i=-6;i<6;i++){
    const l=i*10,r=l+10,t=i%2||id===1?roof:stripe;
    for(let j=1;j<ribs.length;j++){
      const [y,h]=ribs[j-1],[v,z]=ribs[j];
      const lift=x=>.002*x*x;
      face([l,y,h+lift(l)],[r,y,h+lift(r)],[r,v,z+lift(r)],[l,v,z+lift(l)],t,[0,.58,.86,1.24,1,.82,.96][j]);
      if(i%3===0)face([l,y,h+lift(l)+.2],[l+1,y,h+lift(l)+.2],[l+1,v,z+lift(l)+.2],[l,v,z+lift(l)+.2],gold,.85);
    }
    face([l,44,74+.002*l*l],[r,44,74+.002*r*r],[r,44,65],[l,44,65],t,.8);
    face([l,44,65],[r,44,65],[r-3,44,61],[l+3,44,61],t,.7);
    box(l+.35,44.3,65,.65,1,8,gold);
    box(l+5,44.5,64,8,1,.9,gold);
  }
  box(0,-3,96,124,3,7,wood);
  box(0,-3,103,123,2,1,gold);
  box(0,44,73,123,1.5,1.5,gold);
  for(const x of [-59,59])band(x,-3,103,3,0,9,gold);
  box(0,46,61,79,3,22,0x754332);
  face([-38,48,62],[38,48,62],[38,48,82],[-38,48,82],0xffffff,1,id*3);
  glow(0,48,73,48,tint,.26);
  roofLayer(0);
  // Potted plants and shipping crates.
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      const p=side*(23+15*i),q=46+5*i;
      if(i===id%2){
        box(p,q,0,14,12,12,wood);
        for(let j=-1;j<2;j++)box(p+j*5,q,12,4.5,12,1,0xbe7846);
        box(p,q+6,5,14,1,1.5,gold);
      }else{
        band(p,q,0,5,8,11,0xab5249);
        for(let j=0;j<12;j++){
          const a=j*2.4,u=Math.cos(a),v=Math.sin(a);
          face([p,q,9],[p-v*4+u*6,q+v*6,19],[p+u*13,q+v*10,23+j%4*3],[p+v*4+u*6,q+v*6,19],j%2?0x2e9280:0x496774);
        }
      }
    }
  }
  return finish();
}

// A sagging cable over the open lane. Far enough above the combat plane
// that its projection can be faded independently of the stalls.
export function garland(){
  const {face,box,band,lamp,glow,finish}=batch();
  const span=BLOCK-106;
  for(const x of [-span/2,span/2]){
    box(x,0,0,10,8,9,0x261c32);
    box(x,0,9,3.5,3,73,0x261c32);
    box(x,0,79,31,3,3,0xe0a950);
    for(const h of [11,55,72,84])band(x,0,h,3.7,3,2,0xe0a950);
    for(const k of [-1,1]){
      const xp=x+k*12;
      box(xp,0,68,1,1,12,0x553141);
      lamp(xp,0,58,6.4,0xff8b34);
    }
  }
  const height=x=>84-35*(1-4*x*x/(span*span));
  for(let i=0;i<32;i++){
    const x=(i/32-.5)*span,u=x+span/32;
    face([x,0,height(x)],[u,0,height(u)],[u,0,height(u)+1.6],[x,0,height(x)+1.6],0x151324);
    if(i%2){
      const h=height(x),color=i%4===1?0xffb555:0xffdf8c;
      band(x,0,h-4,1.45,1.45,4,0x302132,6);
      band(x,0,h-11,0,3.1,3.5,color,8);
      band(x,0,h-7.5,3.1,1.5,3.5,0xfff5be,8);
      glow(x,0,h-8,17,0xff9a39,.82);
    }
  }
  return finish();
}
