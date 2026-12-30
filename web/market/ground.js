import {cacheBitmap,glint,glow,leaf,stroke} from './magic.js';

const TAU=2*Math.PI;
const tiles=new Map();
const ink={glass:'#8debff',spore:'#c9ff86',root:'#77efbe',poison:'#deff69',fire:'#ffc275',fort:'#80ebdf'};

function shape(c,path,fill,line,w=1){
  const p=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
}
function arc(c,r,color,w,start=0,end=TAU){
  c.beginPath();c.arc(0,0,r,start,end);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function wash(c,inside,middle,outside){
  const g=c.createRadialGradient(0,0,0,0,0,100);
  g.addColorStop(0,inside);g.addColorStop(.77,middle);g.addColorStop(1,outside);
  c.fillStyle=g;c.fillRect(-100,-100,200,200);
}
function shard(c,x,y,a,s){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  shape(c,'M-6 3L-8 -13L0 -26L7 -14L5 3L0 6Z','#205bbdca','#b8faff',1.2);
  shape(c,'M0 -26L-1 5L-6 -12Z','#68dfff');
  shape(c,'M0 -26L7 -14L-1 -9Z','#f5ffff');
  shape(c,'M-1 -9L7 -14L4 2Z','#77acff');
  stroke(c,-7,-13,-1,-9,'#ffffff',1.3);
  c.restore();
}
function glass(c){
  wash(c,'#0b579d32','#2078d837','#9ff5ff74');
  for(let j=0;j<6;j++){
    c.rotate(TAU/6);
    shape(c,'M0 -99L19 -62L-3 -26L-17 -54Z','#b8e6ff10','#97eaff59',1.1);
    shape(c,'M0 -99L-17 -54L-3 -26L-6 -67ZM46 -86L19 -62L29 -49Z','#93f4ff32');
    shape(c,'M-3 -26L19 -62L10 -73M19 -62L32 -66L45 -85',null,'#b8faff85',1.1);
    arc(c,92,'#c3faff8a',1.2,.12,.41);
    glow(c,0,-76,27,'#408aff',.65);
    shard(c,-7,-73,-.69,.62);
    shard(c,6,-74,.68,.48);
    shard(c,0,-74,.08,j%2?.7:.92);
    glint(c,-4,-83,4,.96);
  }
}
function garden(c,roots){
  wash(c,'#10302526',roots?'#12877144':'#79d94c3f','#19554385');
  const count=roots?4:5;
  for(let j=0;j<count;j++){
    c.rotate(TAU/count);
    const branch=roots?'M-62 -69C-13 -115 20 -35 69 -62':'M-52 -77Q-22 -56 -6 -78T57 -73';
    shape(c,branch,null,'#0a473dcd',roots?7:4);
    shape(c,branch,null,roots?'#58c090':'#c2f585',roots?3:1.6);
    if(roots){
      shape(c,'M-60 -71Q-24 -66 -45 -38Q-55 -24 -62 -35Q-65 -44 -54 -45M-34 -80C-47 -48 -5 -59 -13 -25Q-18 -14 -24 -25',null,'#99ef9cbb',2.5);
      shape(c,'M-26 -84L-15 -96L-17 -80M-3 -72L-3 -59L8 -68M23 -58L32 -73L33 -56','#9deab4');
      leaf(c,-36,-54,-2.71,17,'#6bd190');
      leaf(c,-18,-45,.51,22,'#45bb84');
      leaf(c,12,-64,1.23,22,'#66d690');
      leaf(c,41,-55,-.89,21,'#39ae80');
    }else{
      leaf(c,4,-81,-.29,20,'#83df60');
      leaf(c,-6,-72,2.57,17,'#64c892');
      c.save();c.translate(-4,-77);
      glow(c,0,0,24,'#baff5b',.54);
      for(let k=0;k<5;k++){
        c.rotate(TAU/5);
        shape(c,'M0 0Q-10 -13 0 -12Q9 -10 0 0','#f9ffb9de');
      }
      arc(c,2,'#ffb647',4);c.restore();
    }
    arc(c,95,'#d9ffb67d',1.4,.03,.59);
  }
}
function pool(c){
  wash(c,'#26552572','#78be2d63','#d7ff6c4d');
  const edge='M-81 -21C-99 -41 -70 -79 -39 -72C-22 -67 -27 -94 6 -92S35 -54 60 -61C88 -67 95 -16 78 -3C61 12 105 22 69 55S42 52 26 75C12 96 -42 94 -43 68C-44 44 -83 78 -90 36Q-94 21 -81 -1Z';
  shape(c,edge,'#64941443','#d8ff718f',2.2);
  shape(c,'M-71 -33Q-73 -69 -35 -62Q-61 -59 -71 -33M16 73Q32 71 44 49Q42 71 16 73','#deff8c8a');
  c.save();c.scale(.89,.89);shape(c,edge,null,'#edffb46e',1);
  for(let i=0;i<5;i++){
    c.rotate(TAU/5);glow(c,53,0,44,'#88e62a',.37);
    c.save();c.translate(52,0);c.scale(1,.5);
    arc(c,16,'#f2ffb6b0',2,.5,5);arc(c,10,'#adff6a',1.7);
    c.restore();
  }
  c.restore();
}
function gears(c,color){
  arc(c,85,color+'78',2);arc(c,74,color+'55',1);
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    shape(c,'M-7 -85L-5 -95H5L7 -85',color+'60',color+'ae',1.5);
    arc(c,79,color+'bb',1.8,.04,.22);
    if(i%3===0)shape(c,'M0 -81L7 -67L0 -54L-7 -67Z','#123139a0',color,1.5);
  }
}
function cinders(c,vines){
  wash(c,'#39111157','#ac381351','#ffab542a');
  if(vines){
    glow(c,0,0,85,'#ff7521',.5);
    for(let i=0;i<7;i++){
      c.rotate(TAU/7);
      const branch='M-46 -75Q-18 -103 1 -85T46 -75';
      shape(c,branch,null,'#713425',6);
      shape(c,branch,null,'#ffbe62',2);
      leaf(c,-16,-88,-.6,14,'#ffda74');
      leaf(c,22,-75,2.32,17,'#ff833c');
      arc(c,94,'#ffda94b0',1,.02,.54);
    }
  }else gears(c,ink.fire);
  for(let j=0;j<7;j++){
    c.rotate(TAU/7);
    shape(c,'M0 -89Q45 -64 20 -36Q54 -65 0 -89','#fb872e91');
    c.save();c.translate(0,-(j%2?49:70));
    glow(c,0,-5,28,'#ff711e',.7);
    shape(c,'M0 4C-16 2 -8 -9 -12 -16Q-5 -14 -5 -9C2 -17 -6 -23 3 -29Q1 -22 9 -12Q10 -18 13 -17C10 -12 16 3 0 4','#ff7526df','#ffb744',1.1);
    shape(c,'M0 3Q-7 1 -3 -9L-1 -5Q4 -9 2 -16Q12 0 0 3','#fff7a1');
    c.restore();
  }
}

// Draw the intricate parts once at a nominal radius of 100. Each live stamp
// scales directly to the combat radius. Only the drifting particles need time.
function stamp(c,key,r,paint){
  let tile=tiles.get(key);
  if(!tile){
    tile=document.createElement('canvas');tile.width=tile.height=256;
    const t=tile.getContext('2d');
    t.translate(128,128);t.scale(1.28,1.28);
    t.beginPath();t.arc(0,0,100,0,TAU);t.clip();
    paint(t);
    cacheBitmap(tiles,key,tile);
  }
  c.drawImage(tile,-r,-r,r*2,r*2);
}
function enchant(c,type,vines){
  if(type==='glass')glass(c);
  else if(type==='spore'||type==='root')garden(c,type==='root');
  else if(type==='poison')pool(c);
  else if(type==='fire')cinders(c,vines);
  else gears(c,ink.fort);
  arc(c,99,ink[type]+'aa',1.7);
}
export function spellFloor(c,p,type,r,t,reduced){
  c.save();c.translate(p.x,p.y);
  const vines=type==='fire'&&p.source==='combo';
  stamp(c,vines?'burningVines':type,r,tile=>enchant(tile,type,vines));
  if(type!=='fort')for(let i=0;i<10;i++){
    const a=i*2.4,d=r*Math.sqrt((i+.5)/13),u=((reduced?0:t*.7)+i*.38)%1;
    const x=d*Math.cos(a),y=d*Math.sin(a)-u*12;
    const fade=Math.sin(u*Math.PI);
    if(type==='poison'){
      c.save();c.translate(x,y);c.globalAlpha*=fade;
      const s=3+i%5;
      arc(c,s,'#cfff6ec7',1.4);arc(c,s*.7,'#ffffdf',1.5,3.5,4.7);
      c.restore();
    }else if(type==='fire')stroke(c,x,y,x+1,y-4*fade,'#ffdc87',1.7*fade+.1);
    else if(type==='spore'){
      glow(c,x,y,13,'#beff47',.44*fade);
      glint(c,x,y,4,fade);
    }else glint(c,x,y,5*fade,fade*.88);
  }
  c.restore();
}

// Hot fissures in the paving. The grate stays below the witch even when the
// vent opens exactly at her feet.
function fracture(c){
  wash(c,'#fc6327cb','#ad211f8a','#ff482c96');
  for(let j=0;j<8;j++){
    c.save();c.rotate(j*TAU/8+.22*Math.cos(j*35));c.scale(1,.64+.36*Math.sin(j*84)**2);
    shape(c,'M-2 -13L-18 -66L-6 -54L4 -77L20 -72L8 -41L17 -36Z','#3714257f');
    shape(c,'M1 -5L8 -46L-2 -53L11 -96L3 -54L12 -48ZM4 -68L-7 -71L-14 -86L-6 -74L5 -70','#ffb447');
    stroke(c,10,-48,1,-15,'#fff3a2',1.7);
    shape(c,'M8 -43L28 -47L32 -57L30 -45L7 -39','#ff8044');
    c.restore();
  }
}
function grate(c){
  fracture(c);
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
  stamp(c,steam?'grate':'scorch',r,steam?grate:fracture);
  if(steam){
    const haze=c.createLinearGradient(0,8,0,-r);
    haze.addColorStop(0,'#ffeea6');haze.addColorStop(1,'#ffd49900');
    for(let i=-1;i<=1;i++){
      const x=i*13,y=reduced?0:4*Math.sin(t*5+i*3);
      c.beginPath();c.moveTo(x,7);
      c.bezierCurveTo(x+16,y-12,x-14,y-15,x,y-r);
      c.strokeStyle=haze;c.lineWidth=4;c.stroke();
    }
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
