'use strict';
const witches={
 gear:{
   sheet:'hero',title:'기계장치',style:'산탄포로 길을 열고 포탑으로 엄호해요.',glow:'#40768c',
   art:'yujinart.webp',
   weapons:{
     main:['산탄포',2,4,n=>'한 번에 산탄 '+(1+n*2+(game.spec==='wide'?2:0))+'발을 쏩니다.'],
     second:['자동포탑',4,3,n=>n===1?'발밑에 6초마다 포탑을 세웁니다.':'포탑이 한 번에 '+n+'발씩 쏩니다.'],
     third:['다연장 포격',8,3,n=>'몹이 몰린 곳에 포탄 '+(n+2)+'발을 떨어뜨립니다.'],
     haste:['재장전 기구 개선',13,3,()=> '산탄포 발사 간격을 16% 줄입니다.'],
     power:['탄도 계산',12,2,()=> '산탄이 적 한 마리를 더 관통합니다.']
   },
   paths:[['확산 산탄','산탄 2발을 더 쏘고 넓게 밀어냅니다.',2],['집중 산탄','산탄을 좁게 모아 한 발당 피해를 1 늘립니다.',3]]
 },
 glass:{
   sheet:'jieun',title:'유리',style:'적 사이를 튕기는 유리 조각으로 싸워요.',glow:'#665b94',
   art:'jieunart.webp',
   weapons:{
     main:['유리 조각',0,4,n=>n+1+'개의 유리 조각이 적을 맞히고 튕깁니다.'],
     second:['유리 폭풍',1,3,n=>'몸 주위를 도는 유리날 '+(n+2)+'개로 접근한 적을 벱니다.'],
     third:['등대 렌즈',2,3,n=>'회전 광선이 주변을 훑으며 '+(n+2)+' 피해를 줍니다.'],
     haste:['초점 거리',3,3,()=> '유리 조각 발사 간격이 16% 줄어듭니다.'],
     power:['유리날',4,2,()=> '유리 조각의 피해가 1 늘어납니다.']
   },
   paths:[['연쇄 파편','두 번 더 튕기며 밀집한 적을 쓸어냅니다.',0],['집광 파편','큰 적에게 조각을 모아 첫 타격 피해를 2 늘립니다.',5]]
 },
 thread:{
   sheet:'minji',title:'재봉',style:'던진 가위가 돌아오며 한 번 더 베어요.',glow:'#914d69',
   art:'minjiart.webp',
   weapons:{
     main:['부메랑 가위',6,4,n=>'가위 '+n+'개가 적을 관통한 뒤 손으로 돌아옵니다.'],
     second:['큰가위 베기',7,3,n=>'가까운 적을 반경 '+(72+n*15)+' 안에서 크게 베고 밀쳐냅니다.'],
     third:['재봉틀 박음질',8,3,n=>'가장 가까운 적에게 바늘 '+(3+n*2)+'발을 연사합니다.'],
     haste:['날랜 손',9,3,()=> '가위를 던지는 간격이 16% 줄어듭니다.'],
     power:['가위 갈기',10,2,()=> '왕복하는 가위의 피해가 1 늘어납니다.']
   },
   paths:[['넓은 재단','가위 한 개를 더 던지고 넓게 펼칩니다.',6],['겹쳐 베기','가위를 한곳에 모으고 돌아올 때 피해가 2 늘어납니다.',11]]
 },
 spore:{
   sheet:'sujin',title:'약초',style:'가시 씨앗으로 몹 사이에 연쇄 폭발을 일으켜요.',glow:'#42785b',
   art:'sujinart.webp',
   weapons:{
     main:['가시 씨앗 튕기기',12,4,n=>'씨앗 '+(n+1)+'발을 쏩니다. 씨눈 3개가 모이면 폭발합니다.'],
     second:['가시 올가미',13,3,n=>'적 무리를 '+(1.5+.5*n)+'초 동안 가시로 묶고 독을 묻힙니다.'],
     third:['극약 플라스크',14,3,n=>'적이 몰린 곳에 극약을 뿌려 '+(4+n*2)+' 피해를 주고 씨눈을 심습니다.'],
     haste:['공중 발아',15,3,()=> '씨앗 발사 간격이 16% 줄어듭니다.'],
     power:['민감한 포자',16,2,()=> '씨앗과 씨눈 폭발의 피해가 늘어납니다.']
   },
   paths:[['번지는 씨눈','가시가 퍼지는 범위가 넓어지고 독이 번집니다.',15],['깊은 뿌리','씨앗을 좁게 모아 직격 피해를 1 늘립니다.',17]]
 }
};
let selected='gear';
function initRoster(){
 for(const [id,w] of Object.entries(witches)){
   const figure=img[w.art.split('.')[0]];
   figure.id='figure-'+id;figure.alt=friends[id].name;
   $('art').append(figure);
   const b=document.createElement('button');b.id='pick-'+id;b.append(badge(id),friends[id].name);
   b.onclick=()=>selectWitch(id);$('roster').append(b);
 }
 selectWitch(selected);
}
function selectWitch(id){
 if(state!=='title')return;
 selected=id;
 const w=witches[id],name=friends[id].name;
 for(const key in witches){
   $('pick-'+key).setAttribute('aria-pressed',key===id);
   $('figure-'+key).hidden=key!==id;
 }
 $('title').style.setProperty('--glow',w.glow);
 $('className').textContent=w.title+'의 마녀 · '+name;
 $('playStyle').textContent=w.style;
 $('playerName').textContent=name;$('playerFace').replaceChildren(badge(id));
 $('start').textContent=name+(id==='thread'?'로':'으로')+' 당직 시작';
}
function witchState(){
 return {hero:selected,kit:witches[selected],upgrade:{main:1,second:0,third:0,haste:0,power:0,speed:0,reach:0},
   specialShots:[],pulse:0,cast:0,sweep:0,streak:0,volley:0,needleWait:0};
}
function projectile(type,a){
 const g=game;
 g.specialShots.push({type,x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),time:0,hits:[],returning:false});
}
function witchFire(target){
 const g=game,u=g.upgrade,wide=g.spec==='wide',focus=g.spec==='focus';
 g.aim=angle(g,target);
 if(!g.walk)g.face=g.aim;
 g.fire=({gear:.63,glass:.66,thread:.74,spore:.61})[g.hero]*Math.pow(.84,u.haste)*g.cooldown;
 g.shot=.12;
 if(g.hero==='gear'){
   spray(g,g.aim,1+2*u.main+(wide?2:0),focus?.47:.53+.135*u.main);
   beep(145,34,.115,.095,'sawtooth');return;
 }
 const n=g.hero==='thread'?u.main+Number(wide):u.main+1;
 const spacing=focus?.072:wide?.36:.24;
 for(let i=0;i<n;i++){
   let a=g.aim+(i-Math.floor(n/2))*spacing;
   if(g.hero==='glass'&&!focus&&i){
     const next=g.mobs.find(m=>m.hp>0&&m!==target&&distance(m,g)<220&&Math.abs(Math.sin(angle(g,m)-a))<.3);
     if(next)a=angle(g,next);
   }
   projectile(g.hero,a);
 }
 if(g.hero==='glass')beep(990,1780,.11,.028);
 else if(g.hero==='thread')beep(450,100,.11,.045,'triangle');
 else beep(320,650,.08,.05);
}
function redirect(b,m){
 const a=angle(b,m);b.dx=Math.cos(a);b.dy=Math.sin(a);
}
function moveSpecials(dt){
 const g=game,u=g.upgrade,wide=g.spec==='wide',focus=g.spec==='focus';
 for(const b of g.specialShots){
   const scissors=b.type==='thread',glass=b.type==='glass';
   b.time+=dt;
   if(scissors&&b.time>=.43){
     if(!b.returning){b.returning=true;b.hits=[]}
     if(distance(g,b)<10){b.dead=true;continue}
     redirect(b,g);
   }
   const advance=dt*(b.returning?625:490);
   b.x+=b.dx*advance;b.y+=b.dy*advance;
   for(const m of g.mobs){
     if(m.hp<=0||distance(m,b)>m.r+(scissors?11:5)||b.hits.includes(m))continue;
     b.hits.push(m);
     if(scissors){
       hit(m,3+u.power+(b.returning&&focus?2:0));
     }else if(glass){
       hit(m,2+u.power+(focus&&b.hits.length===1?2:0));
       if(b.hits.length>=(wide?4:2)){b.dead=true;break}
       let close=null,range=150;
       for(const other of g.mobs){
         if(other.hp<=0||b.hits.includes(other))continue;
         const d=distance(other,b);if(d<range){close=other;range=d}
       }
       if(!close)b.dead=true;else redirect(b,close);
       break;
     }else{
       const radius=wide?56:35;
       ring(b,'#b5ea7b',radius);
       for(const other of g.mobs)if(distance(b,other)<radius+other.r){
         seed(other,0);
         hit(other,other===m?2+u.power+Number(focus):1);
       }
       b.dead=true;break;
     }
   }
 }
 g.specialShots=g.specialShots.filter(b=>!b.dead&&b.time<1.25);
}
function witchSkills(dt){
 const g=game,u=g.upgrade;
 g.streak-=dt;g.pulse-=dt;g.cast-=dt;g.needleWait-=dt;
 if(g.hero==='glass'){
   if(u.second&&g.pulse<=0){
     g.pulse=.39;
     for(const m of g.mobs)if(distance(m,g)<68+m.r)hit(m,1+u.second);
   }
   if(u.third){
     g.sweep=g.t*3;
     if(g.cast<=0){
       g.cast=.08;
       for(const m of g.mobs){
         const ang=angle(g,m)-g.sweep,d=distance(g,m);
         if(d<229&&Math.cos(ang)>0&&Math.abs(Math.sin(ang))*d<m.r+13&&!(m.laser>g.t)){
           hit(m,u.third+2);m.laser=g.t+.4;
         }
       }
     }
   }
 }else if(g.hero==='thread'){
   if(u.second&&g.pulse<=0){
     const range=72+15*u.second,target=nearest(g,range+15);
     if(target){
       g.pulse=1.16;g.streak=.27;g.cut=angle(g,target);
       for(const m of g.mobs)if(distance(m,g)<range+m.r&&Math.cos(angle(g,m)-g.cut)>-.3){
         hit(m,3+u.second*2);
         if(!m.wind&&!m.dash&&m.kind!=='boss'){const a=angle(g,m);m.x+=22*Math.cos(a);m.y+=22*Math.sin(a)}
       }
     }
   }
   if(u.third&&g.cast<=0){g.volley=3+2*u.third;g.cast=2.75}
   if(g.volley&&g.needleWait<=0){
     const m=nearest(g,270);
     if(m){
       const a=angle(g,m);g.volley--;g.needleWait=.085;
       g.shots.push({x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),life:.6,needle:2,hits:[]});
     }
   }
 }else if(g.hero==='spore'){
   for(const key of ['second','third']){
     const snare=key==='second',cd=snare?'pulse':'cast',rank=u[key];
     if(!rank||g[cd]>0)continue;
     const m=cluster(240);g[cd]=.12;if(!m)continue;
     g[cd]=snare?3.7:3.2;const radius=69+rank*6;
     ring(m,snare?'#a6ef71':'#eee75f',radius);
     burst(m,snare?'#a6ef71':'#eee75f',15);
     for(const o of g.mobs)if(distance(o,m)<radius+o.r){
       if(snare)o.boundUntil=g.t+1.5+.5*rank;
       seed(o,0);hit(o,snare?rank+1:4+rank*2);
     }
   }
 }
 moveSpecials(dt);
}
function prism(x,y,a,len){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 ctx.fillStyle='#9ce9ff';ctx.beginPath();ctx.moveTo(len,0);ctx.lineTo(-len,-4);
 ctx.lineTo(-len/2,4);ctx.closePath();ctx.fill();segment(-len,0,len,0,'#fff',1.4);
 ctx.restore();
}
function drawMagic(g){
 const u=g.upgrade;
 if(g.hero==='glass'){
   if(u.second){
     const n=u.second+2;
     circle(g.x,g.y,68,'#74defb0f','#a3ecff73');
     for(let i=0;i<n;i++){
       const a=i*TAU/n+g.t*3.6;
       prism(g.x+Math.cos(a)*68,g.y+Math.sin(a)*68,a+PI/2,10);
     }
   }
   if(u.third){
     const x=g.x+229*Math.cos(g.sweep),y=g.y+229*Math.sin(g.sweep);
     segment(g.x,g.y,x,y,'#72bfff60',10);segment(g.x,g.y,x,y,'#ccfbff',2);
   }
 }
 if(g.streak>0){
   ctx.save();ctx.translate(g.x,g.y);
   ctx.globalAlpha=Math.min(1,g.streak*6);ctx.strokeStyle='#ff95ba';ctx.lineWidth=6;
   ctx.beginPath();ctx.arc(0,0,72+u.second*15,g.cut-1.88,g.cut+1.88);ctx.stroke();
   ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 for(const b of g.specialShots){
   if(b.type==='glass')prism(b.x,b.y,Math.atan2(b.dy,b.dx),9);
   else if(b.type==='thread'){
     ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.time*17);
     for(const sign of [-1,1]){
       circle(-7,4*sign,3.4,'#6c193d','#ffb3bb',2);
       segment(-4,3*sign,12,-4*sign,'#ff9db5',4);
       segment(-4,3*sign,12,-4*sign,'#fffde4',1.8);
     }
     circle(0,0,2,'#ffd388');ctx.restore();
   }else{
     segment(b.x,b.y,b.x-13*b.dx,b.y-13*b.dy,'#90eb7599',4);
     circle(b.x,b.y,5,'#9adc5d','#edffb5',1.6);
   }
 }
}

