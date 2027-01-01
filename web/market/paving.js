import * as T from 'three';
import {BLOCK,ROW} from './layout.mjs';
import {groundTile,paintDistrict} from './districts.js';

// Seeded separately from gameplay. The RGB map holds stone, seams and brass
// inlays. A second, tileable grain map breaks the reflected signs into puddles.
export function paving(route=0){
  let seed=3756;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function tile(canvas){
    const map=new T.CanvasTexture(canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.flipY=false;
    return map;
  }
  const canvas=document.createElement('canvas');
  canvas.width=BLOCK*3;canvas.height=ROW*6;
  const c=canvas.getContext('2d');
  const {width,height}=groundTile(route);
  c.scale(canvas.width/width,canvas.height/height);
  if(route)paintDistrict(c,random,route);
  else paintStone(c,random);
  const noise=document.createElement('canvas');
  noise.width=noise.height=256;
  const d=noise.getContext('2d'),data=d.createImageData(256,256);
  for(let i=0;i<data.data.length;i++)data.data[i]=i%4===3?255:random()*256;
  d.putImageData(data,0,0);
  return {stone:tile(canvas),grain:tile(noise)};
}

export function paintStone(c,random){
  c.fillStyle='#081022';c.fillRect(0,0,BLOCK,ROW*2);
  for(let j=0;j<32;j++){
    const h=ROW/16,y=j*h;
    for(let i=-1;i<10;i++){
      const w=BLOCK/10,x=i*w+(j%2)*w/2;
      const n=20+Math.floor(random()*10);
      c.fillStyle='rgb('+n+','+(n+13)+','+(n+33)+')';
      c.beginPath();c.roundRect(x+.5,y+.4,w-.9,h-.9,1+random()*1.5);c.fill();
      c.fillStyle='#7aa5bb40';c.fillRect(x+2,y+.5,w-5,.66);
      c.fillStyle='#040e215c';c.fillRect(x+1,y+h-1.8,w-3,1);
      c.fillStyle='#93aece29';c.fillRect(x+.65,y+2,.6,h-4);
      if(random()<.29){
        c.strokeStyle='#07132484';c.lineWidth=.53;
        c.beginPath();c.moveTo(x+4,y);c.lineTo(x+12,y+6);c.lineTo(x+11,y+8);c.lineTo(x+19,y+14);c.stroke();
      }
    }
  }
  for(const side of [-1,1]){
    const x=BLOCK/2+side*119;
    c.fillStyle='#080f20';c.fillRect(x-5,0,11,ROW*2);
    for(let j=0;j<24;j++){
      c.fillStyle=j%2?'#304052':'#344252';
      c.fillRect(x-4.5,j*21.5+.5,9.5,20.6);
      c.fillStyle='#b8bbac88';c.fillRect(x-4,j*21.5+1,1,19);
    }
    c.fillStyle='#cd9d4d70';c.fillRect(x-side*9,0,1,ROW*2);
    for(let j=0;j<8;j++){
      c.fillRect(x-side*12,64.5*j+2,.8,55);
      c.fillRect(x-side*12-1,64.5*j+60,3,2);
    }
    for(let j=0;j<2;j++){
      const y=ROW*j+(side>0?40:188);
      c.fillStyle='#0c1829';c.fillRect(x-10,y,20,33);
      c.strokeStyle='#53607a';c.lineWidth=1;c.strokeRect(x-10,y,20,33);
      c.fillStyle='#354757';
      for(let k=0;k<8;k++)c.fillRect(x-9,y+k*4,18,1.7);
    }
  }
  function medallion(x,y,r){
    c.save();c.translate(x,y);c.scale(1,.71);
    c.lineWidth=1.3;c.strokeStyle='#7c725e';c.fillStyle='#0c192b';
    for(const radius of [r,r-3,r-8]){
      c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.fill();c.stroke();
    }
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12);
      c.fillStyle='#86765c';c.fillRect(-.8,r-7,1.6,i%3?1.5:3.6);
      if(i%6===0){
        c.beginPath();c.moveTo(0,5);c.lineTo(0,r-10);c.lineTo(5,5);c.closePath();c.fill();
      }
    }
    c.restore();
  }
  medallion(126,114,27);medallion(239,388,23);
  for(let i=0;i<2400;i++){
    const x=random()*BLOCK,y=random()*ROW*2;
    if(i%24===0&&Math.abs(x-BLOCK/2)>58){
      c.save();c.translate(x,y);c.rotate(random()*Math.PI);
      c.fillStyle=i%72?'#c3665394':'#ffbc64a3';
      c.beginPath();c.ellipse(0,0,1.1,2.8,0,0,Math.PI*2);c.fill();c.restore();
    }else{
      c.fillStyle=i%2?'#bbc1ce26':'#05071370';
      c.fillRect(x,y,.3+random()*2,.35+random()*.65);
    }
  }
}

export const wetStone=`
varying vec2 st;
uniform sampler2D stone, grain, reflection;
uniform vec2 center, size, hero, beam;
uniform float time, power;
uniform vec3 flashes[4];
uniform vec3 aura, lampTint, warm, cool;
uniform float rain;
uniform vec3 windows[6];
uniform vec4 pavingTile; // width, height, top, lamp offset
const float blockWidth = ${BLOCK}.0;
void main(){
  vec2 p = center + (st-.5)*size*vec2(1.,-1.);
  vec2 ground = p-vec2(0.,pavingTile.z);
  vec3 tile = texture2D(stone,ground/pavingTile.xy+vec2(.5,0.)).rgb;
  vec3 wide = texture2D(grain,p/6800.).rgb;
  vec3 wet = texture2D(grain,p/2030.).rgb;
  vec3 grit = texture2D(grain,p*vec2(.0023,.009)).rgb;
  float pool = smoothstep(.32,.72,.47*wide.r+.35*wet.r+.18*grit.g);
  vec2 warp = (grit.rg-.5)*vec2(13.,23.)+(wet.gb-.5)*5.;
  vec2 uv = clamp(st+warp/size,vec2(.001),vec2(.999));
  vec3 mirror = texture2D(reflection,uv).rgb;
  vec2 delta = p-hero;
  float rough = .5+grit.b*.44+wet.r*.26;
  float sheen = (.26+pool*.93)*rough;
  vec3 col = tile*(.87+.18*wet.b+.25*grit.g-.24*pool);
  col += vec3(.025,.09,.18)*sheen*wide.b;
  // The free-standing strings of lights and the sparse stalls have separate anchors.
  vec2 lamp=vec2(abs(fract(p.x/blockWidth+.5)-.5)*blockWidth-129.,
                 mod(ground.y-pavingTile.w+.5*pavingTile.y,pavingTile.y)-.5*pavingTile.y);
  col+=lampTint*exp(-dot(lamp,lamp)*.000245)*sheen*.66;
  for(int i=0;i<6;i++){
    if(windows[i].z==0.)break;
    vec2 light=p-windows[i].xy;
    vec3 tint=windows[i].z>0.?warm:cool;
    col+=tint*exp(-dot(light,light)*.00019)*sheen*.65;
  }
  col += mirror*mirror*sheen*.52+mirror*.16;
  // The four witches cast their own light on the wet road.
  float r=length(delta);
  col += aura*exp(-r*r*.00034)*(.14+sheen*.35);
  vec2 ray = delta-beam*clamp(dot(delta,beam),0.,229.);
  col += aura*exp(-dot(ray,ray)*.0016)*sheen*power*.52;
  for(int i=0;i<4;i++){
    vec2 q = p-flashes[i].xy;
    float b=flashes[i].z;
    col += (b<0.?vec3(1.,.32,.06):aura)*abs(b)*exp(-dot(q,q)*.0009)*sheen;
  }
  // Moving small ripples. Cell extents and timing are independent of the camera.
  vec2 cell=floor(p/57.);
  vec3 seed=texture2D(grain,(cell+.5)/256.).rgb;
  float phase=fract(time*.67+seed.r);
  vec2 ripple=(fract(p/57.)-.5+(seed.gb-.5)*.53)*vec2(1.,1.7);
  col += vec3(.26,.5,.68)*(1.-smoothstep(.0,.023,abs(length(ripple)-phase*.21)))*(1.-phase)*sheen*.43*rain;
  gl_FragColor=vec4(col,1.);
}`;
