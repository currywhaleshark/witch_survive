'use strict';
// Shared across all four witches. Only the purse and purchased ranks survive a run.
const SAVE_KEY='nightShift.engraving.v1';
const engravings=[
 ['power','마력','모든 공격 피해 +10%',0],
 ['life','생명','최대 체력 +12',13],
 ['guard','수호','받는 피해 −5%',4],
 ['speed','속사','기본 공격 간격 −4%',9],
 ['pull','인력','별과 각인전 수집 반경 +12',2]
];
const prices=[18,42,85,145,225];
const profile={coins:0};
let saved=true;
function readProfile(){
 let data;
 try{data=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}')}catch{saved=false}
 const amount=key=>Number.isSafeInteger(data?.[key])&&data[key]>=0?data[key]:0;
 profile.coins=amount('coins');
 for(const [key] of engravings)profile[key]=Math.min(prices.length,amount(key));
}
function saveProfile(){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(profile));saved=true}catch{saved=false}
 $('wallet').textContent=profile.coins;
}
function bankCoins(n){
 game.coins+=n;profile.coins+=n;saveProfile();
}
function shop(){renderShop('')}
function renderShop(purchase){
 modal('shop','보급 담당 · 마레','영구 각인');
 const portrait=purchase?img.stamp:img.mare;
 portrait.alt=purchase?'도장을 찍는 마레':'커피를 든 마레';
 $('summary').innerHTML='<span class="money">각인전 '+profile.coins+'</span><p aria-live="polite"></p>';
 $('summary').prepend(portrait);
 $('summary').lastChild.textContent=!saved?'저장 불가 · 이 창에서만 유지':purchase||'한 번 새기면 네 명 모두에게 적용돼.';
 for(const [key,name,desc,tile] of engravings){
   const rank=profile[key],price=prices[rank];
   const buy=button('',()=>{
     if(state!=='shop'||profile[key]!==rank||price==null||profile.coins<price)return;
     profile.coins-=price;profile[key]++;saveProfile();beep(520,1100,.2,.07);
     renderShop(name+' '+profile[key]+'단계, 각인 완료!');
   },'card');
   buy.dataset.key=key;buy.disabled=price==null||profile.coins<price;
   const art=document.createElement('canvas');art.width=art.height=64;
   art.getContext('2d').drawImage(img.abilities,tile%4*64,Math.floor(tile/4)*64,64,64,0,0,64,64);
   buy.append(art);
   const dots=prices.map((_,n)=>'<i class="'+(n<rank?'lit':'')+'"></i>').join('');
   buy.insertAdjacentHTML('beforeend','<span><b>'+name+'</b><em class="ranks">'+dots+'</em><small>'+desc+' / 단계</small></span>'+
      '<span class="price '+(price?'money':'')+'">'+(price||'최대')+'</span>');
   buy.setAttribute('aria-label',name+' '+rank+'단계, '+desc+(price?', 각인전 '+price:' 최대'));
 }
 button('마녀 선택으로',home,'secondary');
}
function home(){game=null;switchTo('title');$('wallet').textContent=profile.coins}
function runBonuses(){
 const maxHP=100+profile.life*12;
 return {hp:maxHP,maxHP,coins:0,boxes:0,cleared:0,power:1+profile.power*.10,guard:profile.guard*.05,
   cooldown:1-profile.speed*.04,pull:profile.pull*12,nextCoin:4,nextBox:45+rand()*25,
   slowUntil:0,bleedUntil:0,treasureUntil:0,magnetUntil:0,boss:null};
}
function treasure(title,detail){
 $('treasure').innerHTML='<b>'+title+'</b>'+detail;
 game.treasureUntil=game.t+2.9;
}
function openBox(p){
 const g=game,royal=p.type==='royal',n=royal?25:6+Math.floor(rand()*6);
 bankCoins(n);g.boxes++;
 let reward='';
 if(!p.final){
   const roll=rand();
   if(roll<.4){g.power+=.08;reward='공격력 +8%'}
   else if(roll<.7){g.maxHP+=10;g.hp+=10;reward='최대 체력 +10'}
   else{g.cooldown*=.95;reward='공격 간격 −5%'}
   if(royal){g.power+=.1;reward+=' · 피해 +10%'}
 }
 treasure(royal?'보스 상자':'야시장 상자','각인전 +'+n+(reward?'　'+reward:''));
 burst(p,'#ffdc63',22);beep(410,1320,.32,.07);
}
function drawPrize(p,t){
 const coin=p.type==='coin',gold=p.type==='royal';
 ctx.save();ctx.translate(p.x,p.y-5+Math.sin(t*4+p.x)*2);
 circle(0,0,coin?13:23,'#ffc14d31');
 if(coin){
   circle(0,0,9,'#5c350e','#ffe17c',1.5);
   ctx.drawImage(img.coin,-11,-11,22,22);
 }else{
   if(gold)ctx.scale(1.18,1.18);
   const trim=gold?'#ffed9b':'#f3c269';
   ctx.fillStyle='#140e21';ctx.fillRect(-17,-13,34,27);
   ctx.fillStyle=gold?'#803951':'#23627c';ctx.fillRect(-15,-11,30,23);
   ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.strokeRect(-15,-11,30,23);
   for(const x of [-10,10])segment(x,-11,x,11,trim,2);
   segment(-15,-2,15,-2,trim,3);circle(0,0,5,'#3e2830',trim,2);
   circle(0,0,2,'#fff2b0');
   for(let i=0;i<3;i++){
     const y=-17-((t*15+i*7)%19);segment(i*10-10,y,i*10-10,y-3,trim,2);
   }
 }
 ctx.restore();
}
const bosses=[
 {at:240,name:'환불 불가',sheet:'boss.webp',hp:580,size:157,attacks:['can','rush']},
 {at:540,name:'수문지기',sheet:'sluice.webp',hp:1400,size:151,attacks:['flood','rush','tide']},
 {at:840,name:'과열 보일러',sheet:'boiler.webp',hp:2350,size:165,attacks:['fire','rush','steam']},
 {at:1140,name:'중앙 환전금고',sheet:'vault.webp',hp:4100,size:175,attacks:['gold','vault','rush','goldRing']}
];
function startBoss(spec){
 const g=game;
 g.breach=g.vent=g.encirclement=null;g.bombs=[];g.cans=[];
 g.mobs=g.mobs.filter(m=>m.kind==='mob'&&!m.formation).slice(0,12);
 const boss=g.boss=spawn(-PI/2,Math.min(215,H*.25),'boss');
 Object.assign(boss,{hp:spec.hp,max:spec.hp,spec,cool:1.8});
 g.deadline=Math.min(LIMIT,spec.at+90);
 g.banner=0;beep(360,90,.5,.085,'triangle');
}
function beatBoss(){
 const g=game,b=g.boss;
 g.boss=null;g.deadline=null;g.cleared++;g.cans=[];g.bombs=[];g.immune=Math.max(2,g.immune);
 g.bleedUntil=g.slowUntil=0;
 const box={x:b.x,y:b.y,type:'royal',final:g.cleared===bosses.length};
 g.drops.push(box);
 if(box.final){pickups();refresh();finish(true);return}
 g.restUntil=g.t+6;g.nextBreach=g.restUntil+5;
 for(const k in g.special)g.special[k]=g.restUntil+rand()*5;
 announce(b.spec.name+' 격파');beep(330,990,.35,.065);
}
function bombAt(m,x,y){
 game.bombs.push({x,y,life:3.6,fromX:m.x,fromY:m.y});
}
// Freeze the telegraph and use these same coordinates when the attack fires.
function preparePattern(m){
 m.rays=[];m.targets=[];m.tint='#ff826c';m.shotSpeed=145;
 const fan=(count,gap,offset=0)=>{
   for(let i=0;i<count;i++)m.rays.push(m.lock+offset+(i-(count-1)/2)*gap);
 };
 const mines=(count,radius)=>{
   for(let i=0;i<count;i++){
     const a=m.lock+TAU*i/count;
     m.targets.push({x:m.tx+radius*Math.cos(a),y:m.ty+radius*Math.sin(a)});
   }
 };
 const rage=m.hp<m.max/2;
 switch(m.attack){
 case 'can':fan(m.spec?(rage?9:7):1,.26);m.shotSpeed=m.spec?173:133;break;
 case 'fuse':mines(1,0);break;
 case 'plaster':m.tint='#ffeec0';fan(3,.21);break;
 case 'roster':m.tint='#89c2ff';m.shotSpeed=178;fan(3,.31,m.cycle++%2?.14:-.14);break;
 case 'brass':m.tint='#ffcb46';fan(5,.29);break;
 case 'counter':m.tint='#ffe094';fan(6,.25);m.shotSpeed=176;break;
 case 'flood':m.tint='#56e5ff';fan(rage?16:12,TAU/(rage?16:12));break;
 case 'tide':m.tint='#56e5ff';fan(5,.32);mines(3,96);break;
 case 'fire':m.tint='#ff7450';fan(7,.29);mines(1,0);break;
 case 'steam':mines(1,0);mines(rage?6:4,117);break;
 case 'gold':m.tint='#ffbb41';fan(rage?11:9,.23);m.shotSpeed=193;break;
 case 'vault':m.tint='#ffe26c';fan(5,.43);mines(4,107);break;
 case 'goldRing':m.tint='#ffbb41';fan(18,TAU/18);m.shotSpeed=178;break;
 }
}
function firePattern(m){
 for(const a of m.rays)game.cans.push({x:m.x,y:m.y,a,life:3,speed:m.shotSpeed,
   tint:m.attack==='can'?null:m.tint,chill:['flood','tide','roster'].includes(m.attack)});
 for(const p of m.targets)bombAt(m,p.x,p.y);
 if(m.rays.length)beep(210,80,.1,.035,'triangle');
}
