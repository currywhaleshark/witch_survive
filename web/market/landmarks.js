import {batch, kiosk, garland} from './stalls.js';
import {places} from './districts.js';

const tau=2*Math.PI,ink=0x17192b,brass=0xb88246,gold=0xf2c170,ivory=0xffefbe;

// Fixtures use the same 104 x 72 contact area as a market counter.
function landmark(route,id){
  const b=batch(),{box,face,band,glow,roofLayer}=b;
  const accent=places[route].lamp,odd=id%2;
  const base=[0,0x365051,0x554237,0x48353b,0x554363,0x3d665a,0x28525a,0x75443e,0x49251c,0x43374a][route];
  const trim=[0,0x77a6a2,0xb69972,0xa46039,0xc7975d,0xa77546,0x507b77,0xd08e42,0xfe823e,0xc49256][route];
  const metal=0x273142;
  function sign(x,y,z,width,h){
    const l=x-width/2,r=x+width/2;
    box(x,y,z-1,width+3,3,h+2,trim);
    face([l,y+2,z],[r,y+2,z],[r,y+2,z+h],[l,y+2,z+h],ink,1,id*3);
    glow(x,y+4,z+h/2,width*.65,accent,.2);
  }
  function crate(x,y,z,col){
    box(x,y,z,21,15,15,col);
    for(let i=-1;i<=1;i++)box(x,y+8,z+7+i*5,22,1,1.5,trim);
    for(const s of [-1,1])box(x+s*8,y,z+15,2,16,1,trim);
  }
  function beacon(x,y,z,r,color){
    band(x,y,z,r,r,3,ink);band(x,y,z+3,r*.7,r*.7,9,color);
    band(x,y,z+12,r,0,4,trim);
    glow(x,y,z+8,r*5,color,.77);
  }
  // Front-facing disk in a vertical plane, used for dials and sight glasses.
  function dial(x,y,z,r,col,clock=false){
    const pt=(k,r)=>[x+Math.sin(k*tau/32)*r,y,z+Math.cos(k*tau/32)*r];
    for(let k=0;k<32;k++){
      face(pt(k,0),pt(k+1,r),pt(k,r),pt(k,0),col);
      face(pt(k,r),pt(k+1,r),pt(k+1,r+2),pt(k,r+2),k%4?brass:gold);
    }
    if(clock){
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        box(x+Math.sin(a)*(r-3),y+.7,z+Math.cos(a)*(r-3),1.8,1,i%3?2:3.6,0x694129);
      }
      for(const a of [-1.03,.71]){
        const u=x+Math.sin(a)*r*.72,v=z+Math.cos(a)*r*.72;
        face([x-1,y+1.5,z],[x+1,y+1.5,z-1],[u+1,y+1.5,v],[u-1,y+1.5,v+1],ink);
      }
    }
  }
  box(0,0,0,108,74,6,ink);
  for(let i=-1;i<=1;i++)box(0,i*23,6,104,22,2,base);
  if(route===5){
    // Timber park shelters and benches.
    for(const x of [-42,42])for(const y of [-23,23]){
      box(x,y,8,6,6,43,trim);band(x,y,9,6,4,6,ink);
    }
    for(let i=-2;i<=2;i++)box(0,i*6,11,86,5,4,0x996638);
    roofLayer(1);
    for(let i=0;i<10;i++){
      box(0,0,51+i*2,114-i*7,78-i*6,2,i%2?0x295650:0x437568);
    }
    sign(0,35,41,57,13);beacon(-44,28,22,4,accent);
  }else if(route===6){
    // Sunken water channel with lamps at the bridge ends.
    box(0,0,8,104,72,1,0x064356);
    for(const s of [-1,1]){
      box(0,s*34,8,105,4,4,trim);
      box(s*51,0,8,4,69,5,trim);
      for(const side of [-1,1])beacon(s*48,side*31,11,4,accent);
    }
    for(let i=-3;i<=3;i++)box(Math.sin(i+id)*19,i*7,9,15+i*2,1,1,0x348597);
  }else if(route===7){
    // Rusted hull ribs and an overhead lifting beam.
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)box(0,s*(20+j*3),8+j*5,93,5,6,j%2?0x8a4833:0x4d3837);
      box(0,s*32,33,96,6,2,trim);
    }
    for(let i=-3;i<=3;i++){
      box(i*14,0,8,4,44,6,metal);
      for(const s of [-1,1])box(i*14,s*23,8,4,5,22,metal);
    }
    for(const x of [-48,48])box(x,0,8,8,58,odd?29:74,odd?base:0xcd8532);
    if(!odd){
      roofLayer(1);box(0,0,80,120,15,10,0xe09d38);box(11,0,43,2,2,38,ink);
      box(11,0,41,7,7,8,trim);sign(-15,9,79,52,12);
    }
    beacon(44,26,32,4,accent);
  }else if(route===9){
    box(0,-4,7,100,63,53,odd?0x604244:base);
    for(let j=-2;j<=2;j++){
      const x=j*19;
      box(x,28,12,16,2,31,ink);box(x,30,15,12,1,25,odd?0xffb560:0xf1ce8c);
      box(x,31,14,2,1,28,base);box(x,31,29,13,1,2,base);
    }
    roofLayer(1);
    for(let i=0;i<13;i++)box(0,-4,58+i*2,110,71-i*5,2,i%2?0x343148:0x49445c);
    for(let i=-5;i<=5;i++)box(i*9,31,44,9,18,5,i%2?0xe3bb8b:0x882f3e);
    sign(0,35,51,63,14);beacon(-47,33,35,4,accent);
  }else if(route===1){
    // Striped bearing piers, corrugated shutters and a green tube light.
    box(0,-7,8,96,49,55,0x1a3031);
    for(let j=0;j<10;j++){
      box(0,18,9+j*5,82,2,4,odd?0x466560:0x375257);
      box(0,19,12+j*5,82,1,1,0x73a298);
    }
    for(const s of [-1,1]){
      const x=s*44;
      box(x,1,7,18,65,103,0x586165);
      box(x,1,39,19,66,14,0x187667);
      box(x,1,7,21,69,22,metal);
      for(let j=0;j<3;j++){
        const h=7+j*7;
        face([x-10,36,h],[x+2,36,h+7],[x+10,36,h+7],[x-2,36,h],0xecad3e);
      }
      box(x,0,97,24,70,8,0x293b41);
    }
    crate(-21,29,8,odd?0x1b7772:0xb46d36);crate(21,27,8,0x376275);
    if(odd)crate(21,27,24,0x934634);
    roofLayer(1);
    box(0,-6,58,90,63,3,0x1f5452);
    for(let i=-4;i<=4;i++)box(i*9,-5,61,1.6,60,2,0x518e85);
    sign(0,28,48,67,16);
    box(0,0,104,128,78,14,0x424e56);
    for(const y of [-39,33])box(0,y,114,135,8,6,0x637071);
    if(odd){
      // Cooling fans over the maintenance bays.
      for(const x of [-28,28]){
        box(x,0,118,51,51,6,0x748689);
        band(x,0,124,22,22,2,metal,20);
        band(x,0,126,22,0,.1,0x182636,20);
        for(let j=0;j<6;j++){
          const p=(k,r)=>[x+Math.cos(k)*r,Math.sin(k)*r*.68,127];
          const a=j*tau/6;
          face(p(a,3),p(a+.3,19),p(a+.95,18),p(a+.4,4),0x526872);
        }
        band(x,0,127,5,0,3,trim);
        for(let j=-2;j<=2;j++)box(x+8*j,0,130,1,48,1,0x202c33);
      }
    }else{
      for(let i=-5;i<=5;i++)box(i*11.5,0,117,2,69,4,0x263a43);
      for(const x of [-54,54])beacon(x,24,121,5,0xff943c);
    }
    for(let i=-5;i<=5;i++)box(i*11,40,109,6,2,6,i%2?0x1a2931:0xf4bc56);
    box(0,39,99,72,6,7,ink);box(0,43,100,64,3,3,0xb8ffea);
    glow(0,42,99,64,accent,.6);
  }else if(route===2){
    // Tide-worn timber, stacked fish boxes and a striped harbor beacon.
    for(let i=-6;i<=6;i++)box(i*8,0,8,7.5,70,1.5,0x78564a);
    for(const x of [-48,48])for(const y of [-31,32]){
      band(x,y,0,5,5,24,0x42313a);
      for(const z of [15,18,21])band(x,y,z,5.5,5.5,2,gold);
      band(x,y,24,5,0,.5,trim);
    }
    for(let j=0;j<3;j++){
      const x=-29+j*26;
      box(x,26,10,24,19,9,0x2b6e9a);box(x,26,19,23,18,1,0xc9e2e6);
      for(let k=0;k<3;k++){
        const y=20+5*k;
        face([x-8,y,21],[x-2,y+2,22],[x+8,y,21],[x-2,y-2,22],k===1?0x5da0b7:0x476686);
        face([x+5,y,21],[x+9,y-2,21],[x+9,y+2,21],[x+5,y,21],0x4d829a);
      }
    }
    crate(-36,-13,10,0x4b728a);crate(-36,-13,25,0x986039);
    roofLayer(1);
    if(!odd){
      for(let i=0;i<5;i++)band(9,-8,9+i*20,24-i*2.1,21.9-i*2.1,20,i%2?0xd4d1ba:0xb7393c);
      band(9,-8,109,22,22,5,metal);band(9,-8,114,14,14,19,ivory);
      for(let j=0;j<8;j++)box(9+14*Math.cos(j*tau/8),-8+10*Math.sin(j*tau/8),114,2,2,19,metal);
      band(9,-8,133,19,1,11,0xbd4344);beacon(9,-8,142,3,0xff4332);
      glow(9,2,122,43,0xffb659,.64);
    }else{
      box(0,-17,9,86,31,47,0x315675);
      for(let i=-3;i<=3;i++)box(i*11,0,26,9,2,22,0xf4cd89);
      for(const s of [-1,1])for(let i=-5;i<5;i++){
        const x=i*10;
        face([x,-13,82],[x+10,-13,82],[x+10,-13+s*32,52],[x,-13+s*32,52],i%2?0x245680:0x397298);
      }
      box(0,-13,82,106,4,3,0x70acbf);sign(0,19,45,66,16);
      glow(0,19,32,64,0xffac59,.5);
    }
  }else if(route===3){
    // Furnace doors, insulated pipes, pressure gauges and capped smokestacks.
    box(0,0,7,94,55,55,0x4f3436);
    for(const s of [-1,1]){
      const x=s*42;
      band(x,3,7,13,13,60,0x8e4725);
      for(let i=0;i<4;i++)band(x,3,8+i*17,14,14,5,metal);
      dial(x,20,45,8,ivory);
      box(x,21,44,1,1,7,ink);
    }
    for(const x of [-32,32]){
      box(x,29,7,5,7,56,metal);
      for(let j=0;j<5;j++)box(x,33,13+j*10,2,2,2,brass);
    }
    box(0,28,10,62,4,37,ink);box(0,31,14,52,2,26,0xff6012);
    box(0,32,14,51,2,10,0xffcd4e);
    for(let i=-3;i<=3;i++)box(i*7,34,12,3,5,31,0x512731);
    glow(0,37,24,67,0xff490c,.8);sign(0,32,46,64,15);
    roofLayer(1);
    for(const y of [11,20]){
      box(0,y,62,86,7,7,0xa25736);
      for(let i=-2;i<=2;i++)box(i*18,y,62,4,9,9,metal);
    }
    for(const x of odd?[0]:[-21,21]){
      const r=odd?24:15,h=odd?84:x<0?54:71;
      band(x,-6,61,r,r*.73,h,0x74403b);
      for(let j=0;j<4;j++){
        const z=61+h*j/4,a=r*(1-j*.0675)+1;
        band(x,-6,z,a,a,4,j===2?0xc58355:metal);
      }
      band(x,-6,61+h,r*.8,r*.8,5,ink);band(x,-6,66+h,r*.74,0,.1,0xff7227);
      band(x,-6,67+h,r*.56,0,.1,0x631a0a);
      glow(x,-6,h+66,38,0xff5126,.73);
    }
  }else{
    // Clock towers and flowering trees stand on matching stepped plinths.
    for(let j=0;j<3;j++)box(0,0,8+j*5,98-8*j,64-7*j,5,j===1?trim:0x78627c);
    for(const s of [-1,1])beacon(s*39,23,20,6,0xffbc67);
    roofLayer(1);
    if(!odd){
      box(0,0,21,60,44,84,0x654453);
      for(const x of [-28,28])box(x,23,21,6,4,84,brass);
      for(let i=-2;i<=2;i++)box(i*9,23,23,5,2,20,0xee9648);
      for(const h of [46,102])box(0,0,h,70,55,6,trim);
      dial(0,25,77,21,0xffdb89,true);glow(0,26,77,48,0xffb131,.4);
      for(const s of [-1,1]){
        face([-40,s*30,108],[40,s*30,108],[0,0,158],[0,0,158],0x424168,s>0?1.2:.85);
        face([s*40,-30,108],[s*40,30,108],[0,0,158],[0,0,158],0x2f2949);
        face([s*40,31,108],[s*37,31,108],[0,1,158],[0,1,158],brass);
        box(s*32,23,106,5,5,11,brass);band(s*32,23,117,4,0,10,gold);
      }
      for(let j=1;j<=4;j++)box(0,31-5*j,108+50*j/6,78-13*j,1.5,1.5,0x73739a);
      band(0,0,155,5,0,13,gold);
    }else{
      band(0,0,22,11,6,60,0x4d303c);
      for(let i=0;i<9;i++){
        const a=i*2.4,x=Math.cos(a)*42,y=Math.sin(a)*24,z=72+Math.sin(i*7)*12;
        face([-4,0,35],[4,0,35],[x+3,y,z],[x-3,y,z],0x704152);
      }
      for(let i=0;i<96;i++){
        const a=i*2.4,r=58*Math.sqrt(1-i/96),x=Math.cos(a)*r,y=Math.sin(a)*r*.63;
        const z=76+(58-r)*.56+9*Math.sin(i*19);
        const col=[0x995373,0xf3adc3,0xda87ab,0xc477ab,0xffc5d0][i%5];
        band(x,y,z,5,14,8,0x804474,6);band(x,y,z+8,14,2,10,col,6);
      }
      glow(0,24,78,61,0xe77abc,.29);
    }
  }
  return b.finish();
}

function overhead(route){
  const b=batch(),{box,face,band,glow}=b;
  const color=places[route].lamp;
  for(const x of [-129,129]){
    box(x,0,0,10,9,8,ink);
    box(x,0,8,4,4,76,ink);
    for(const z of [9,58,78])band(x,0,z,4,4,3,brass,8);
    if(route===4||route===9){
      for(const side of [-1,1]){
        box(x,0,83,32,2,2,brass);
        band(x+side*13,0,64,4,6,15,ivory,6);
        band(x+side*13,0,79,8,0,7,ink,6);
        glow(x+side*13,0,72,33,0xffb85a,.7);
      }
      band(x,0,82,4,0,16,gold);
    }
    glow(x,0,0,45,color,.25);
  }
  if(route===1){
    box(0,0,79,272,12,6,0x253844);
    for(let i=-2;i<=2;i++){
      box(52*i,0,75,38,7,4,0x0e1e29);box(52*i,5,75,33,3,3,0xbaffef);
      glow(52*i,0,74,36,color,.38);
    }
  }else if(route===2){
    for(let i=0;i<22;i++){
      const point=k=>[258*(k/22-.5),0,80-28*Math.sin(k*Math.PI/22)];
      const [x,y,h]=point(i),[u,,z]=point(i+1);
      face([x,y,h],[u,y,z],[u,y,z+1.4],[x,y,h+1.4],0x977457);
      if(i%3===0){
        band(x,0,h-9,3,3,8,ivory,7);
        glow(x,0,h-6,24,0xffc67c,.66);
      }else face([x,y,h],[u,y,z],[u-8,y,h-15],[u-8,y,h-15],i%2?0xbe5146:0x499cc0);
    }
  }else if(route===3){
    for(const z of [72,84]){
      box(0,0,z,266,6,6,0x823f32);
      box(0,2,z+4,266,3,1,0xd07a42);
      for(let i=-4;i<=4;i++)box(i*32,0,z-1,4,10,9,0x554b53);
    }
    for(const x of [-129,0,129]){
      box(x,0,65,14,8,6,0xffad4b);glow(x,0,65,34,0xff631a,.75);
    }
  }
  return b.finish();
}

export function fixtures(route){
  if(route===8)return []; // An unobstructed deck has only the perimeter rails.
  return route?[0,1,2,3].map(id=>landmark(route,id)).concat(overhead(route)):
    [0,1,2,3].map(kiosk).concat(garland());
}
