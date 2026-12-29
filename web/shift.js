'use strict';
// Keep the existing save key so a previous purse and engraving ranks survive.
const SAVE_KEY='nightMarket.engraving.v1';
const engravings=[
 ['power','마력','모든 공격 피해 +10%',0],
 ['life','생명','최대 체력 +12',13],
 ['guard','수호','받는 피해 −5%',4],
 ['speed','속사','기본 공격 간격 −4%',9],
 ['pull','인력','별과 각인전 수집 반경 +12',2],
 ['reroll','재추첨','한 판에 새로고침 +1회',8],
 ['banish','봉인','한 판에 새 기술 제외 +1회',7]
];
const prices=[18,42,85,145,225];
const profile={coins:0};
let saved=true;
function readProfile(){
 let data;
 try{data=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}');saved=true}catch{saved=false}
 const amount=key=>Number.isSafeInteger(data?.[key])&&data[key]>=0?data[key]:0;
 profile.coins=amount('coins');
 for(const [key] of engravings)profile[key]=Math.min(prices.length,amount(key));
 readCampaign(data?.campaign);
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
 const desk=openOffice('mare',purchase||'한 번 새기면 네 명 모두에게 적용돼.',purchase?'stamp':'mare');
 section(desk,'각인 대장','단계당 효과');
 const rows=ui(desk,'div','engravingList');
 for(const [key,name,desc,tile] of engravings){
   const rank=profile[key],price=prices[rank];
   const buy=press(rows,'engraving','',()=>{
     if(!desk.contains(buy)||state!=='office'||profile[key]!==rank||price==null||profile.coins<price)return;
     profile.coins-=price;profile[key]++;saveProfile();wakeAudio();sfx('engrave');
     renderShop(name+' '+profile[key]+'단계 각인 완료.');
     desk.querySelector('[data-key="'+key+'"]').scrollIntoView({block:'nearest'});
   },price==null||profile.coins<price);
   buy.dataset.key=key;
   const art=document.createElement('canvas');art.width=art.height=64;
   art.getContext('2d').drawImage(img.abilities,tile%4*64,Math.floor(tile/4)*64,64,64,0,0,64,64);
   buy.append(art);
   const dots=prices.map((_,n)=>'<i class="'+(n<rank?'lit':'')+'"></i>').join('');
   buy.insertAdjacentHTML('beforeend','<span><b>'+name+'</b><em class="ranks">'+dots+'</em><small>'+desc+'</small></span>'+
      '<span class="price '+(price?'money':'')+'">'+(price||'최대')+'</span>');
   buy.setAttribute('aria-label',name+' '+rank+'단계, '+desc+(price?', 각인전 '+price:' 최대'));
 }
}
function home(){game=null;switchTo('title');selectWitch(selected);$('wallet').textContent=profile.coins}
function runBonuses(){
 const gear=equipment(selected),kit=witches[selected];
 const maxHP=100+(kit.health||0)+profile.life*12+gear.outfit;
 const route=profile.campaign.route;
 return {route,district:districts[route],reinforce:32,gear,mods:skillMods(profile.campaign.sockets),
   hp:maxHP,maxHP,coins:0,boxes:0,cleared:0,power:1+profile.power*.10+gear.medium/100,
   guard:(kit.guard||0)+profile.guard*.05+gear.brooch/100,tempo:1/(1+gear.gloves/100),
   cooldown:1-profile.speed*.04,pull:profile.pull*12+gear.head,nextCoin:4,
   slowUntil:0,bleedUntil:0,treasureUntil:0,magnetUntil:0,boss:null};
}
function treasure(type,n,levels){
 const notice=$('treasure'),title=type==='royal'?'보스 상자':'정예 상자';
 const gains=Object.entries(levels).map(([id,count])=>skillName(id)+' +'+count+' · Lv.'+game.upgrade[id]);
 notice.setAttribute('aria-label',[title,...gains,n?'각인전 +'+n:''].join(' '));
 notice.replaceChildren();
 const rewards=ui(notice,'div');
 for(const gain of gains)ui(rewards,'b','',gain);
 if(n)ui(rewards,'span','money','+'+n);
 if(market)notice.prepend(market.chestArt(type));
 game.treasureUntil=game.t+2.9;
}
function openBox(p){
 const g=game,royal=p.type==='royal',levels={};
 g.boxes++;
 // Prefer two different skills. A single remaining skill can take both ranks.
 let left=royal?2:1;
 while(!p.final&&left){
   const pool=[...g.weapons,...g.passives].filter(id=>g.upgrade[id]<(weaponBook[id]?WEAPON_MAX:PASSIVE_MAX));
   if(!pool.length)break;
   const id=randomFrom(pool.length>1?pool.filter(key=>!levels[key]):pool);
   upgradeSkill(id);
   levels[id]=(levels[id]||0)+1;
   left--;
 }
 const coins=royal?[0,12,25][left]:left?6+Math.floor(rand()*6):0;
 if(coins)bankCoins(coins);
 treasure(p.type,coins,levels);
 market?.cue(g,p.type);
 burst(p,'#ffdc63',22);if(!p.final)sfx(royal?'royal':'box');
 if(!p.final&&evolutionOptions().length)g.evolutionBoxes++;
}
function drawPrize(p,t){
 const coin=p.type==='coin';
 if(market?.reduceMotion)t=0;
 ctx.save();ctx.translate(p.x,p.y-5+Math.sin(t*4+p.x)*2);
 if(coin){
   circle(0,0,13,'#ffc14d31');
   circle(0,0,9,'#5c350e','#ffe17c',1.5);
   ctx.drawImage(img.coin,-11,-11,22,22);
 }else if(market){
   const size=p.type==='elite' ? .92 : 1;
   ctx.scale(size,size);
   ctx.drawImage(market.chestArt(p.type),-34,-33,68,58);
   const glint=.5+.5*Math.sin(t*4);
   market.glint(ctx,0,-2,3.4+2*glint,.7);
   market.glint(ctx,-16,-17,7*glint,.9);
   market.glint(ctx,18,14,6*(1-glint),.86);
 }else{
   ctx.fillStyle='#23627c';ctx.fillRect(-15,-11,30,23);
   ctx.strokeStyle='#f3c269';ctx.lineWidth=2;ctx.strokeRect(-15,-11,30,23);
   segment(-15,-2,15,-2,'#f3c269',3);circle(0,0,4,'#3e2830','#f3c269',2);
 }
 ctx.restore();
}
const bosses=[
 {at:240,name:'환불 불가',sheet:'boss.webp',hp:1500,size:157,attacks:['can','rush']},
 {at:540,name:'수문지기',sheet:'sluice.webp',hp:3600,size:151,attacks:['flood','rush','tide']},
 {at:840,name:'과열 보일러',sheet:'boiler.webp',hp:6100,size:165,attacks:['fire','rush','steam']},
 {at:1140,name:'중앙 환전금고',sheet:'vault.webp',hp:10600,size:175,attacks:['gold','vault','rush','goldRing']}
];
function startBoss(spec){
 const g=game;
 g.elite=g.breach=g.vent=g.encirclement=null;g.bombs=[];g.cans=[];
 g.mobs=g.mobs.filter(m=>m.kind==='mob'&&!m.formation).slice(0,12);
 const boss=g.boss=spawn(-PI/2,Math.min(215,H*.25),'boss');
 const hp=Math.round(spec.hp*g.district.hp);
 Object.assign(boss,{hp,max:hp,spec,cool:1.8});
 g.deadline=Math.min(LIMIT,spec.at+90);
 g.banner=0;soundtrack.sync();sfx(['danger','sluice','boiler','vault'][bosses.indexOf(spec)]||'danger');
 soundtrack.partner('strong');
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
 announce(b.spec.name+' 격파');soundtrack.sync();sfx('bossDown');
}
function bombAt(m,x,y){
 game.bombs.push({x,y,attack:m.attack,damage:enemyAttack(m).ranged,life:ENEMY_MINE.air+ENEMY_MINE.burn,fromX:m.x,fromY:m.y});
}
// Freeze the telegraph and use these same coordinates when the attack fires.
function preparePattern(m){
 m.rays=[];m.targets=[];m.tint='#ff826c';m.shotSpeed=145;
 if(m.attack==='rush'){
   market?.limitRush(game.shops,m);
   if(m.length>0)sfx(m.kind==='boss'?'windup':'chalk');
 }else if(m.attack==='fuse')sfx('fuse');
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
const attackCue={can:'can',plaster:'plaster',roster:'plaster',brass:'counter',counter:'counter',
 flood:'flood',tide:'flood',fire:'fire',steam:'vent',gold:'gold',goldRing:'gold',vault:'slam'};
function firePattern(m){
 const damage=enemyAttack(m).ranged;
 for(const a of m.rays)game.cans.push({x:m.x,y:m.y,a,attack:m.attack,damage,life:3,speed:m.shotSpeed,
   tint:m.attack==='can'?null:m.tint,chill:['flood','tide','roster'].includes(m.attack)});
 for(const p of m.targets)bombAt(m,p.x,p.y);
 if(m.attack==='can'&&m.kind==='boss')sfx('checkout');
 else if(attackCue[m.attack])sfx(attackCue[m.attack]);
}
