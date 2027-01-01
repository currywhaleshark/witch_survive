import { BLOCK, HALF_W, HALF_H,roofOpacity } from './layout.mjs';
import { groundTile,places,paintDistrict } from './districts.js';
import { paintStone } from './paving.js';
import { shops } from './stalls.js';
import { cacheBitmap, glow, palette, stroke } from './magic.js';

// Paint the street, four shopfronts and a strand of lanterns once. All the
// details are tied to world coordinates, independent of combat time and rolls.
const art=new Map();
const ink=n=>'#'+n.toString(16).padStart(6,'0');
function seeded(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function stamp(c,key,x,y,w,h,paint){
  if(!art.has(key)){
    const tile=document.createElement('canvas');
    tile.width=w*2;tile.height=h*2;
    const t=tile.getContext('2d');
    t.scale(2,2);t.translate(w/2,h/2);
    paint(t,key);
    cacheBitmap(art,key,tile);
  }
  c.drawImage(art.get(key),x-w/2,y-h/2,w,h);
}
function oval(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
}
function wash(c,x,y,w,h,color){
  const ramp=c.createLinearGradient(0,y,0,y+h);
  for(const [offset,tint] of color)ramp.addColorStop(offset,tint);
  c.fillStyle=ramp;c.fillRect(x,y,w,h);
}
export function paintRoad(c,route=0){
  const rand=seeded(3756);
  c.canvas.route=route;
  const {width:w,height:h}=groundTile(route);
  c.scale(c.canvas.width/w,c.canvas.height/h);
  if(route)paintDistrict(c,rand,route);
  else paintStone(c,rand);
  // Soft blue pools and broken slivers of sky on the wet stone.
  for(let i=0;i<35;i++){
    const x=rand()*w,y=rand()*h;
    for(const dx of [0,x<w/2?w:-w])for(const dy of [0,y<h/2?h:-h]){
      glow(c,x+dx,y+dy,87,route?ink(places[route].lamp):'#2968ab',route ? .063 : .13,.66);
    }
  }
  for(let i=0;i<1800;i++){
    const x=rand()*w,y=rand()*h;
    c.fillStyle=i%3?'#80d3f419':'#050b2033';
    c.fillRect(x,y,rand()**3*10+.4,rand()*.9+.25);
  }
}

function lantern(c,x,y,tint){
  stroke(c,x,y-14,x,y+13,'#f78036',1.3);
  oval(c,x,y,5.3,8,tint);
  for(let i=-2;i<=2;i++)stroke(c,x-5,y+i*2,x+5,y+i*2,'#96351699',.55);
  for(const side of [-1,1]){
    c.fillStyle='#a06a36';c.fillRect(x-3,y+side*7-1,6,2);
  }
  oval(c,x-1,y,2,5,'#fff4c1');
  glow(c,x,y,26,tint,.85);
}
function shopfront(c,id){
  const [name,short,dark,light,accent]=shops[id];
  const tint=ink(accent),lamp=id?'#ff8438':'#49e6d0',rand=seeded(id+384);
  const w=HALF_W,h=HALF_H;
  oval(c,0,24,70,27,'#07071e62');
  c.fillStyle='#080c1cc9';c.fillRect(-w-3,-h,2*w+6,2*h+5);
  wash(c,-w,-h,w*2,h*2,[[0,'#281b34'],[.58,'#613034'],[.82,'#271529'],[1,'#8f463a']]);
  for(let x=-48;x<=48;x+=8){
    stroke(c,x,23,x,36,'#221125',1);
    stroke(c,x+1,24,x+1,35,'#e896564c',.8);
  }
  // Lattice, hanging signs and a warm strip of light behind the counter.
  wash(c,-46,-24,92,44,[[0,'#281725'],[.54,'#ce5833'],[1,'#ffc881']]);
  for(let x=-46;x<=46;x+=9.2)stroke(c,x,-20,x,17,'#422138',2);
  for(const y of [-4,2,8])stroke(c,-46,y,46,y,'#442139',1.6);
  for(const side of [-1,1]){
    const x=side*49;
    stroke(c,x,-34,x,32,'#291930',6);
    stroke(c,x,-34,x,32,'#c97943',2);
    stroke(c,x,-41,side*69,-41,'#dcab60',2);
    c.fillStyle='#201a30';c.fillRect(side*65-7,-40,14,32);
    c.strokeStyle='#b37848';c.lineWidth=.9;c.strokeRect(side*65-7,-40,14,32);
    c.font='bold 10px "Malgun Gothic",sans-serif';c.textAlign='center';
    c.fillStyle=tint;c.fillText(short[0],side*65,-28);c.fillText(short[1],side*65,-15);
    glow(c,side*65,-22,20,tint,.18);
  }
  wash(c,-49,14,98,10,[[0,'#c97439'],[.5,'#f6b970'],[1,'#613233']]);
  stroke(c,-49,24,49,24,tint,1.3);
  for(let i=-4;i<=4;i++){
    const x=i*9.4,y=16+rand()*2;
    const colors=['#81e2ce','#de6d70','#efb954','#9dabe6'];
    if(id===1){
      for(let j=0;j<2+Math.abs(i%3);j++){
        c.fillStyle=colors[(i+4+j)%4];c.fillRect(x-4,y-j*3,8,2.5);
        c.fillStyle='#ede0c4';c.fillRect(x-2,y-j*3+.5,5,1);
      }
    }else if(id===2){
      oval(c,x,y,3.5,3,'#dfbe9a');oval(c,x,y-1,4.3,2,'#ffedc1');oval(c,x,y-1,3.5,1.5,'#c75625');
    }else{
      const col=colors[(i+4+id)%4],height=3+rand()*4;
      c.fillStyle=col;c.fillRect(x-1.2,y-height-3,2.4,4);
      oval(c,x,y-height/2,3.4,height*.7,col);
      c.fillStyle='#fff1b8';c.fillRect(x-2,y-height,1.4,3);
    }
  }
  glow(c,0,9,61,'#ff9140',.34,.44);
  // Striped awning, brass seams, scalloped hem and enamel shop sign.
  for(let i=-6;i<6;i++){
    const x=i*9.5,y=-15-.0018*x*x;
    c.fillStyle=ink(i%2?dark:light);
    c.fillRect(x,-57,9.7,57+y);
    c.beginPath();c.arc(x+4.75,y,4.75,0,Math.PI);c.fill();
    stroke(c,x,-56,x,y,'#ffdb9266',.55);
    stroke(c,x,y,x+9.5,y,'#f7c970',1);
  }
  wash(c,-57,-57,114,39,[[0,'#0c0b2599'],[.38,'#ffe5c12c'],[.8,'#15142c60'],[1,'#17112a99']]);
  stroke(c,-60,-58,60,-58,'#351728',5);stroke(c,-60,-59,60,-59,'#efb965',1.5);
  for(let i=0;i<175;i++){
    c.fillStyle='#f5e3d929';c.fillRect(rand()*112-56,-55+rand()*35,rand()*2,.5);
  }
  c.fillStyle='#21182b';c.fillRect(-39,-39,78,23);
  c.lineWidth=1;c.strokeStyle='#d69346';c.strokeRect(-39,-39,78,23);
  c.lineWidth=.5;c.strokeStyle=tint;c.strokeRect(-37,-37,74,19);
  c.font='bold 12px "Malgun Gothic",sans-serif';c.textAlign='center';
  c.shadowBlur=7;c.fillStyle=c.shadowColor=tint;c.fillText(name,0,-23,60);c.shadowBlur=0;
  for(const side of [-1,1]){
    lantern(c,side*51,1,lamp);
    const x=side*40;
    oval(c,x,32,8,4,'#1f152b');
    c.fillStyle='#bf5938';c.fillRect(x-5,24,10,8);
    for(let i=-2;i<=2;i++)oval(c,x+i*3,22+Math.abs(i)*1.5,2.2,6,i%2?'#388f75':'#7ba35c',i*.58);
    glow(c,side*48,42,56,lamp,.36,1.32);
  }
  // Broken, inverted reflections from the same sign and lanterns.
  c.save();c.globalCompositeOperation='lighter';
  for(let y=0;y<67;y++){
    c.globalAlpha=(.15+rand()*.28)*(1-y/67);
    const shift=(rand()-.5)*(2+y*.27);
    c.drawImage(c.canvas,28,(108+26-y)*2,304,2,-76+shift,39+y,152,1.1);
  }
  c.restore();
}

function strand(c){
  c.beginPath();c.moveTo(-129,-60);c.quadraticCurveTo(0,-6,129,-60);
  c.lineWidth=1.5;c.strokeStyle='#0b1224';c.stroke();
  for(let i=-8;i<=8;i++){
    const x=i*15,y=-56+27*(1-(x/129)**2);
    glow(c,x,y,16,'#ff8c30',.7);oval(c,x,y,2.2,2.6,'#ffedb2');
  }
  for(const x of [-129,129]){
    stroke(c,x,-63,x,3,'#17162c',4);stroke(c,x+1,-63,x+1,3,'#bb8247',.8);
    stroke(c,x-14,-60,x+14,-60,'#ca8844',2);
    for(const side of [-1,1])lantern(c,x+side*10,-46,'#ff773a');
    glow(c,x,4,48,'#ff812c',.43,1.32);
  }
}

export function flatStreet(c,g,stone,w,h,ox,oy,scenery){
  // Same paving origin and shop footprints as the orthographic camera.
  const left=-ox,top=-oy;
  const route=g.district?.art??g.route??0,ready=scenery?.complete&&scenery.naturalHeight;
  const tile=groundTile(route);
  const x0=Math.floor(left/tile.width+.5)*tile.width-tile.width/2;
  const y0=Math.floor((top-tile.top)/tile.height)*tile.height+tile.top;
  if(stone.route!==route){
    const ctx=stone.getContext('2d');
    ctx.save();paintRoad(ctx,route);ctx.restore();
  }
  for(let x=x0;x<left+w;x+=tile.width)for(let y=y0;y<top+h;y+=tile.height)
    c.drawImage(stone,x,y,tile.width+.5,tile.height+.5);
  for(const shop of g.shops){
    if(Math.abs(shop.x+ox-w/2)>w/2+126||Math.abs(shop.y+oy-h/2)>h/2+165)continue;
    c.save();c.translate(shop.x,shop.y);c.rotate(-shop.angle);
    if(ready){
      const color=ink(places[route].lights[shop.id===0?1:0]);
      oval(c,0,26,69,20,'#03061899');
      glow(c,0,38,79,color,.34,1.28);
      c.globalAlpha=roofOpacity(shop,g);
      c.drawImage(scenery,shop.id*400,0,400,440,-100,-160,200,220);
    }else stamp(c,shop.id,0,0,180,216,shopfront);
    c.restore();
  }
  for(let y=y0+tile.lamps;!g.district?.bounds&&y<top+h+86;y+=tile.height){
    const fade=Math.min(1,(Math.abs(y-g.y-12)-30)/58);
    if(fade<=0)continue;
    c.save();c.globalAlpha=fade;
    for(let x=Math.floor(left/BLOCK+.5)*BLOCK;x<left+w+182;x+=BLOCK){
      if(ready)c.drawImage(scenery,0,440,728,300,x-182,y-90,364,150);
      else stamp(c,'lights',x,y,364,176,strand);
    }
    c.restore();
  }
  glow(c,g.x,g.y,80,palette[g.hero].light,.27);
}
