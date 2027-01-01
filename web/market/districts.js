import {BLOCK,ROW} from './layout.mjs';

// The two renderers share one world-space pavement and one set of fixtures.
// Lamp colors are display RGB, matching the vertex colors of the props.
export const places=[
  {lamp:0xff5c13,lights:[0xff421e,0x0896bf]},
  {lamp:0x3ff2a5,lights:[0x36e9ad,0x9bd25a],signs:['굴다리 상회','공구 수리','첫차 매점','야간 창고']},
  {lamp:0x719ffb,lights:[0x20acff,0xff985a],signs:['새벽 수산','동해 냉동','항구 식당','어판장']},
  {lamp:0xff5a16,lights:[0xff430a,0xff881f],signs:['제1 용광로','주물 공장','동력실','압연 공장']},
  {lamp:0xc781ff,lights:[0xe994f2,0xffbe66],signs:['천문대','은하 시계점','별빛 회관','달맞이 정원']},
  {lamp:0xffcc71,lights:[0x97de8e,0xffc054],signs:['둔치공원','음수대','농구장','쉼터']},
  {lamp:0x48dece,lights:[0x50d7ca,0x7cb8ff],signs:['암거','취수장','배수문','펌프실']},
  {lamp:0xffc04c,lights:[0xffa848,0xff6a41],signs:['해체 01','위험','해체 03','인양']},
  {lamp:0xff6325,lights:[0xfb7526,0xf6271c],signs:['선교','화물실','기관실','갑판']},
  {lamp:0xffb45a,lights:[0xffbf5e,0xa79dec],signs:['시계 공방','중앙 환전소','황동 상회','옛 등불']}
];

// Keep the shelters and their collision footprints on the combat grid. The
// park fits a full court between shelter rows, with lamps on the grass verge.
const streetTile={width:BLOCK,height:ROW*2,top:-ROW/2,lamps:70};
const parkTile={width:BLOCK*4,height:ROW*4,top:0,lamps:0};
export function groundTile(route){return route===5?parkTile:streetTile}

const tau=Math.PI*2;
export function paintDistrict(c,rand,route){
  const {width:w,height:h}=groundTile(route);
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function line(x,y,u,v,color,s=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=s;c.stroke();
  }
  function ring(x,y,r,color,s=1){
    c.strokeStyle=color;c.lineWidth=s;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
  }
  function bolts(x,y,a,b){
    for(const u of [x+4,x+a-4])for(const v of [y+4,y+b-4]){
      rect(u-1.5,v-1.5,3,3,'#070f1ace');rect(u-1,v-1,1.6,1.4,'#a5c4d07c');
    }
  }
  function panel(x,y,a,b,colors){
    rect(x+.6,y+.6,a-1.2,b-1.2,colors[Math.floor(rand()*colors.length)]);
    rect(x+1,y+1,a-2,.8,'#afcfd530');rect(x+1,y+2,.8,b-3,'#bac9f025');
    rect(x+1,y+b-2,a-2,1,'#06061070');
  }
  function stripe(x,y,a,b){
    for(let i=0;i<a;i+=13){
      c.beginPath();c.moveTo(x+i,y);c.lineTo(x+i+6,y);c.lineTo(x+i+12,y+b);c.lineTo(x+i+6,y+b);
      c.closePath();c.fillStyle='#d29f49a1';c.fill();
    }
  }
  c.save();
  rect(0,0,w,h,'#0b1220');
  if(route===5){
    rect(0,0,w,h,'#183c36');
    for(let i=0;i<19000;i++){
      const x=rand()*w,y=rand()*h;
      if(Math.abs(x-w/2)<432&&Math.abs(y-h/2)<237)continue;
      line(x,y,x+rand()*5-3,y-4,rand()<.5?'#68904b66':'#123634',1.6);
    }
    c.save();c.translate(w/2,h/2);
    // Two 42-unit running lanes. Concentric bends keep the width constant.
    const straight=428;
    for(const [r,width,tint] of [[0,94,'#6b3731'],[0,2,'#edb78c9e'],[-42,2,'#f4aa81ab'],[42,2,'#f4aa81ab']]){
      const a=620+r,b=straight+r;
      c.beginPath();c.roundRect(-a,-b,2*a,2*b,356+r);
      c.strokeStyle=tint;c.lineWidth=width;c.stroke();
    }
    // Painted lane numbers and stagger marks make the straights legible
    // even when neither bend fits on a phone screen.
    c.save();c.fillStyle='#ffe4b990';c.font='bold 26px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    for(const side of [-1,1]){
      const y=side*straight,x=side*76;
      line(x,y-42,x,y+42,'#f8dcafa6',3);
      for(const lane of [-1,1]){
        const cy=y+side*lane*21;
        c.fillText(lane===1?'2':'1',x+side*21,cy);
        const mark=x-side*(lane===1?154:108);
        line(mark,cy-20,mark,cy+20,'#f5dcb373',2);
      }
    }
    c.restore();
    const chalk='#fbebbc96';
    // A 28 × 15 m court at 30 world units per metre.
    rect(-432,-237,864,474,'#265552');
    rect(-420,-225,840,450,'#1f4949');
    c.strokeStyle=chalk;c.lineWidth=2.4;c.strokeRect(-420,-225,840,450);
    line(0,-225,0,225,chalk,2.4);
    c.beginPath();c.arc(0,0,54,0,tau);c.fillStyle='#873e35aa';c.fill();c.stroke();
    for(const sign of [-1,1]){
      c.save();c.rotate(sign*Math.PI/2);c.translate(0,-420);
      rect(-73.5,0,147,174,'#873e35bb');c.strokeRect(-73.5,0,147,174);
      ring(0,174,54,chalk,2.4);
      c.beginPath();c.moveTo(-198,0);
      c.arc(0,47,202.5,Math.acos(-198/202.5),Math.acos(198/202.5),true);
      c.lineTo(198,0);c.stroke();
      line(-27,36,27,36,chalk,4);ring(0,47,8,'#efaa60',3);
      c.restore();
    }
    c.restore();
  }else if(route===6||route===9){
    const canal=route===6;
    for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
      const x=(i+j%2*.5)*w/8,y=j*h/24;
      panel(x,y,w/8,h/24,canal?['#17363f','#193744','#1d4149']:['#3b3946','#30323f','#343645']);
      if(rand()<.5)line(x+10,y+4,x+18,y+5,'#abaeb522');
    }
    for(const x of [32,332]){
      rect(x-9,0,18,h,canal?'#0e232d':'#282735');
      for(let y=0;y<h;y+=6)rect(x-7,y,14,3,canal?'#365e62':'#775944');
      for(const dx of [-10,10])rect(x+dx,0,1,h,canal?'#55b5a4':'#ba9144');
    }
    if(!canal){
      for(let x=0;x<w;x+=52)for(let y=0;y<h;y+=86){
        c.save();c.translate(x,y);c.rotate(tau/8);rect(-2,-2,4,4,'#a48b6388');c.restore();
      }
      for(const y of [104,412]){
        line(0,y,w,y,'#84664a',2);line(0,y+4,w,y+4,'#aa8253');
      }
    }
  }else if(route===7||route===8){
    const deck=route===8;
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=i*91,y=j*h/8;
      panel(x,y,91,h/8,deck?['#53302c','#47292a','#502d26']:['#3c3c43','#393b40','#333a42']);
      bolts(x,y,91,h/8);
      for(let k=0;k<9;k++)rect(x+rand()*78,y+rand()*62,rand()*15,1,'#b55e3145');
    }
    for(const x of [65,299]){
      if(!deck){
        rect(x-10,0,20,h,'#1f2530');
        for(let y=0;y<h;y+=12)rect(x-12,y,24,5,'#664d41');
        rect(x-3,0,6,h,'#787b80');rect(x-3,0,1,h,'#b3bbb5');
      }else{
        rect(x,0,3,h,'#dda3517a');
        for(let y=0;y<h;y+=129)stripe(x-12,y,21,7);
      }
    }
    for(const y of [80,338]){
      panel(123,y,118,68,[deck?'#381d20':'#262937']);
      stripe(125,y+3,106,7);stripe(125,y+58,106,7);
      for(let i=0;i<12;i++)rect(131+i*9,y+13,4,41,deck?'#8d4730':'#4d5056');
    }
  }else if(route===1){
    // Worn concrete expansion joints, broken lane paint and fluorescent drains.
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const x=i*91,y=j*h/5;
      panel(x,y,91,h/5,['#25363e','#263940','#1c3036','#1d3238']);
      for(let k=0;k<6;k++){
        const a=x+rand()*87,b=y+rand()*80;
        line(a,b,a-1,b+rand()*17,'#83958416',.8);
      }
    }
    for(let y=0;y<h;y+=h/6)rect(178,y+14,8,42,'#c2c59757');
    for(const x of [42,322]){
      rect(x-12,0,24,h,'#101a23');
      for(let y=0;y<h;y+=h/24){
        panel(x-10,y,20,h/24,['#334549','#364848']);
        for(let i=0;i<3;i++)rect(x-6,y+4+5*i,12,2.5,'#0c1e26');
      }
      rect(x-14,0,1,h,'#9ac3ae77');rect(x+13,0,1,h,'#9ac3ae77');
      rect(x+(x<100?22:-25),0,3,h,'#c69e4e99');
    }
    for(const x of [88,256])for(const y of [57,315]){
      c.save();c.translate(x,y);if(x<120)c.rotate(Math.PI);
      for(let i=0;i<2;i++){
        line(-12,12*i,0,12*i-8,'#aec3ac51',4);line(0,12*i-8,12,12*i,'#aec3ac51',4);
      }
      c.restore();
    }
    for(let i=0;i<2700;i++)rect(rand()*w,rand()*h,rand()*2,rand()*3,'#10162531');
  }else if(route===2){
    // Planks bridge the tide channels. Cross braces and ropes sit above water.
    rect(0,0,w,h,'#082849');
    for(let i=0;i<3000;i++)rect(rand()*w,rand()*h,rand()**2*16+.5,rand()*1.6,i%6?'#2f7fa92e':'#8ac6d049');
    for(const [x,a] of [[0,37],[63,238],[327,37]]){
      for(let j=0;j<32;j++){
        const y=j*h/32;
        panel(x,y,a,h/32,['#28364e','#303b4e','#343f52','#354455','#2b4050']);
        for(let i=0;i<a/4;i++){
          const length=rand()*a*.27;
          rect(x+rand()*(a-length),y+2+rand()*12,length,.4+rand()*.6,i%2?'#06092937':'#c29d821e');
        }
        if(a>90)for(const u of [x+10,x+a-10])rect(u,y+6,2,2,'#0b192c');
      }
    }
    for(const x of [50,314]){
      for(let y=0;y<h;y+=h/6){
        panel(x-24,y,48,14,['#513e38']);bolts(x-24,y,48,14);
        line(x-14,y+10,x+14,y+10,'#d19962',1);
      }
      const u=x<100?x+20:x-20;
      rect(u-2.5,0,5,h,'#655342');
      for(let i=0;i<h;i+=4)line(u-2,i,u+2,i+2.5,'#ceb783a0',1.4);
    }
    for(const y of [60,318]){
      c.save();c.translate(y===60?118:246,y);c.scale(1,.75);
      const ink='#a6cee369';ring(0,-18,5,ink,2);line(0,-13,0,16,ink,3);line(-11,-8,11,-8,ink,3);
      for(const s of [-1,1]){
        line(0,16,s*12,11,ink,3);line(s*12,11,s*17,3,ink,3);line(s*17,3,s*9,5,ink,2);
      }
      c.restore();
    }
  }else if(route===3){
    // Riveted iron plates, slag vents and recessed warning stripes.
    for(let x=0;x<w;x+=91)for(let y=0;y<h;y+=h/6){
      panel(x,y,91,86,['#292532','#332e38','#282735','#312c32']);
      bolts(x,y,91,86);
      for(let j=0;j<7;j++)for(let k=0;k<6;k++){
        const u=x+10+j*11,v=y+12+k*12,s=(j+k)%2?3:-3;
        line(u-s,v-2,u+s,v+2,'#91898724',1.55);
      }
    }
    for(const x of [54,310]){
      rect(x-13,0,26,h,'#120f1c');
      for(let y=0;y<h;y+=86){
        const fire=c.createLinearGradient(0,y,0,y+86);
        fire.addColorStop(0,'#301521');fire.addColorStop(.5,'#f77925');fire.addColorStop(1,'#431821');
        rect(x-8,y,16,85,fire);
        for(let j=0;j<12;j++)rect(x-10,y+j*86/12,20,4.5,'#16151e');
        for(const s of [-1,1])panel(x+10*s-2,y,4,86,['#78503d']);
      }
    }
    for(let i=0;i<2;i++){
      const x=i?209:77,y=i?383:114;
      panel(x,y,78,30,['#151522']);stripe(x,y+2,78,6);stripe(x,y+22,78,6);
      for(let j=0;j<12;j++)rect(x+5+j*6,y+10,2,10,'#85432d');
    }
  }else{
    // Lilac granite and a brass astronomical dial set flush with the square.
    for(let i=0;i<8;i++)for(let j=0;j<12;j++){
      const x=i*w/8,y=j*h/12;
      panel(x,y,w/8,h/12,['#39324c','#342e49','#37334f','#302944']);
      c.save();c.translate(x+23,y+21);c.rotate(Math.PI/4);rect(-3,-3,6,6,'#9996b52d');c.restore();
    }
    for(const [x,y,r] of [[182,129,139],[0,387,91],[364,387,91]]){
      c.save();c.translate(x,y);c.scale(1,.73);
      c.fillStyle='#19153281';c.beginPath();c.arc(0,0,r,0,tau);c.fill();
      for(const a of [1,.97,.8,.77,.59,.33,.12])ring(0,0,r*a,'#bc976db3',a===.8?2.1:1);
      for(let k=0;k<60;k++){
        c.save();c.rotate(k*tau/60);rect(-.6,-r*.96,1.2,k%5?4:9,'#c69f6fc7');
        if(k%5===0){
          c.fillStyle='#e8bd819c';c.font='bold '+r*.104+'px Georgia';c.textAlign='center';
          c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][k/5],0,-r*.82);
          line(0,-r*.76,r*.13,-r*.33,'#b89b747a');line(0,-r*.76,-r*.13,-r*.33,'#b89b747a');
        }
        c.restore();
      }
      for(const a of [-1.09,.88]){
        c.save();c.rotate(a);line(0,12,0,-r*.68,'#c4a575b0',2);
        ring(0,-r*.5,5,'#d7b16cbb',2);c.restore();
      }
      c.restore();
    }
    for(let i=0;i<160;i++){
      c.save();c.translate(rand()*w,rand()*h);c.rotate(rand()*tau);
      c.fillStyle=i%3?'#e292c876':'#f2acd797';c.beginPath();c.ellipse(0,0,1.4,3.2,0,0,tau);c.fill();c.restore();
    }
  }
  const specks=route===5?18000:5200;
  for(let i=0;i<specks;i++)rect(rand()*w,rand()*h,rand()*2.3+.3,rand()*.7+.2,i%3?'#d1ded71c':'#08081854');
  c.restore();
}
