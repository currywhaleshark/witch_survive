import {BLOCK,ROW} from './layout.mjs';

// The two renderers share one world-space pavement and one set of fixtures.
// Lamp colors are display RGB, matching the vertex colors of the props.
export const places=[
  {lamp:0xff5c13,lights:[0xff421e,0x0896bf]},
  {lamp:0x3ff2a5,lights:[0x36e9ad,0x9bd25a],signs:['굴다리 상회','공구 수리','첫차 매점','야간 창고']},
  {lamp:0x719ffb,lights:[0x20acff,0xff985a],signs:['새벽 수산','동해 냉동','항구 식당','어판장']},
  {lamp:0xff5a16,lights:[0xff430a,0xff881f],signs:['제1 용광로','주물 공장','동력실','압연 공장']},
  {lamp:0xc781ff,lights:[0xe994f2,0xffbe66],signs:['천문대','은하 시계점','별빛 회관','달맞이 정원']}
];

const tau=Math.PI*2, w=BLOCK,h=ROW*2;
export function paintDistrict(c,rand,route){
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
  if(route===1){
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
  for(let i=0;i<5200;i++)rect(rand()*w,rand()*h,rand()*2.3+.3,rand()*.7+.2,i%3?'#d1ded71c':'#08081854');
  c.restore();
}
