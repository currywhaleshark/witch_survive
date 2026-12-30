'use strict';
// Each sortie starts with one innate skill. Its clock only advances in combat.
const SURVIVAL_MAX=5,SURVIVAL_COOLDOWN=30,CENSER_RADIUS=100,CENSER_SECONDS=5;
const survivalBook={
 gear:{
   name:'방패전개',tile:0,threshold:60,amount:n=>4+(n-1)*.5,
   describe(seconds){return '피격 후 체력 '+this.threshold+'% 이하 · '+seconds+'초간 피해 차단'}
 },
 glass:{
   name:'거울분신',tile:1,amount:n=>1.5+(n-1)*.5,
   describe(seconds){return '사망할 피해 1회 무효 · '+seconds+'초간 무적'}
 },
 thread:{
   name:'상처 꿰매기',tile:2,threshold:50,amount:n=>20+(n-1)*5,
   describe(percent){return '체력 '+this.threshold+'% 이하 · 최대 체력의 '+percent+'% 회복'}
 },
 spore:{
   name:'록샤인 향로',tile:3,threshold:70,amount:n=>5+(n-1),
   describe(percent){return '체력 '+this.threshold+'% 이하 · 장판 내 '+percent+'%씩 '+(CENSER_SECONDS+1)+'회 회복'}
 }
};
function survivalReady(g){return g.t+1e-7>=g.survival.readyAt}
function activateSurvival(g){
 const s=g.survival,amount=survivalBook[g.hero].amount(g.upgrade.survival);
 s.startedAt=g.t;
 s.readyAt=g.t+SURVIVAL_COOLDOWN;
 if(g.hero==='gear'||g.hero==='glass'){
   s.activeUntil=g.t+amount;
   applyStatus(g,'immune',Math.max(g.immune,amount));
   sfx('reflect');
 }else{
   if(g.hero==='thread'){
     healPlayer(g.maxHP*amount/100);
     s.activeUntil=g.t+.85;
   }else{
     // Snapshot the cast point and potency. Missed pulses cannot be collected later.
     s.censer={x:g.x,y:g.y,amount:g.maxHP*amount/100,next:g.t+1};
     s.activeUntil=g.t+CENSER_SECONDS;
     healPlayer(s.censer.amount);
   }
   sfx('heal');
 }
}
function checkSurvival(g,hit){
 if(!g.hp||g.victory||!survivalReady(g)||g.hero==='glass'||(g.hero==='gear'&&!hit))return;
 if(g.hp<=g.maxHP*survivalBook[g.hero].threshold/100)activateSurvival(g);
}
function tickSurvival(g){
 if(!g.hp||g.victory)return;
 const s=g.survival,p=s.censer;
 if(p){
   if(g.t<=s.activeUntil+1e-7&&g.t+1e-7>=p.next){
     if(distance(g,p)<=CENSER_RADIUS)healPlayer(p.amount);
     p.next++;
   }
   if(g.t+1e-7>=s.activeUntil)s.censer=null;
 }
 checkSurvival(g,false);
}
// Bleeding bypasses the ordinary contact grace period, but not a shield or mirror.
function takeDamage(g,amount,bleeding=false){
 const damage=amount*g.district.damage*(1-g.guard);
 if(damage<=0||!g.hp||g.victory)return false;
 if((g.hero==='gear'||g.hero==='glass')&&g.t<g.survival.activeUntil)return false;
 if(g.hero==='glass'&&damage>=g.hp&&survivalReady(g)){
   activateSurvival(g);
   return false;
 }
 g.hp=Math.max(0,g.hp-damage);
 if(!bleeding)applyStatus(g,'immune',1.15);
 checkSurvival(g,true);
 return true;
}

function survivalIcon(hero){
 return skillTile(img.survival,survivalBook[hero].tile);
}
function survivalRemaining(g){
 // Minji heals immediately. Her brief stitch animation isn't a timed buff.
 const left=g.survival.activeUntil-g.t;
 return g.hero==='thread'||g.victory||left<=1e-7?0:left;
}
function outsideCenser(g){
 const p=g.survival.censer;
 return !!p&&distance(g,p)>CENSER_RADIUS;
}
function survivalEffectText(g,left=survivalRemaining(g)){
 if(!left)return '';
 const label=g.hero==='gear'?'차단':g.hero==='glass'?'무적':'장판';
 return label+' '+Math.ceil(left*10-1e-7)/10+'초';
}
function survivalStatus(g){
 if(survivalReady(g))return '준비 완료';
 return '재사용까지 '+Math.ceil(g.survival.readyAt-g.t-1e-7)+'초';
}
function updateSurvivalHud(g){
 const box=$('survivalHud'),effect=$('survivalEffect'),s=g.survival,rank=g.upgrade.survival;
 if(box.dataset.hero!==g.hero){
   box.dataset.hero=g.hero;
   box.querySelector('canvas')?.remove();
   box.prepend(survivalIcon(g.hero));
   box.style.color=friends[g.hero].color;
   effect.replaceChildren(survivalIcon(g.hero));
 }
 // The duration is fixed at activation, even if a rank is gained mid-cast.
 const duration=survivalRemaining(g);
 updateRing(effect,duration,s.activeUntil-s.startedAt);
 const left=survivalReady(g)?0:s.readyAt-g.t;
 updateRing(box.querySelector('i'),left,SURVIVAL_COOLDOWN);
 const outside=duration>0&&outsideCenser(g);
 const status=(duration?survivalEffectText(g,duration)+' · ':'')+(outside?'범위 밖 · ':'')+survivalStatus(g);
 if(s.status===status&&s.rank===rank)return;
 s.status=status;s.rank=rank;
 effect.classList.toggle('outside',outside);
 box.querySelector('b').textContent=left?Math.ceil(left-1e-7)+'s':rank;
 box.setAttribute('aria-label',survivalBook[g.hero].name+' Lv.'+rank+' · '+status);
}
function showSurvival(record,g){
 const skill=survivalBook[g.hero],rank=g.upgrade.survival;
 const row=ui(record,'div','survivalRecord');
 row.append(survivalIcon(g.hero));
 const info=ui(row,'div'),line=ui(info,'div','survivalLine');
 ui(line,'strong','',skill.name+' Lv.'+rank);
 const ready=survivalReady(g),effect=survivalEffectText(g);
 if(effect||ready)ui(line,'span','',effect||'준비 완료');
 ui(line,'em','',ready?'쿨타임 '+SURVIVAL_COOLDOWN+'초':survivalStatus(g));
 const description=ui(info,'div','',skill.describe(skill.amount(rank)));
 if(effect&&outsideCenser(g))ui(description,'strong','outOfRange','범위 밖');
}

function drawSurvivalName(g,x,y){
 const left=g.survival.startedAt+1.1-g.t;
 if(g.victory||!g.survival.readyAt)return;
 const outside=survivalRemaining(g)>0&&outsideCenser(g);
 if(left<=0&&!outside)return;
 const name=outside?'향로 범위 밖':survivalBook[g.hero].name;
 ctx.save();
 ctx.globalAlpha=outside?1:Math.min(1,left*4);
 ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineJoin='round';ctx.lineWidth=5;
 ctx.strokeStyle='#071624';ctx.fillStyle=outside?'#ffcf87':friends[g.hero].color;
 ctx.strokeText(name,x,y+59);ctx.fillText(name,x,y+59);
 ctx.restore();
}
function drawCenser(g){
 const p=g.survival.censer;
 if(!p)return;
 ctx.save();ctx.translate(p.x,p.y);
 const r=CENSER_RADIUS;
 const light=ctx.createRadialGradient(0,0,0,0,0,r);
 light.addColorStop(0,'#7dffa52b');light.addColorStop(.8,'#48ff990e');light.addColorStop(1,'#70ffd936');
 circle(0,0,r,light,'#b9ffd9',2);
 circle(0,0,r-5,null,'#6bffc481');
 const phase=market?.reduceMotion?0:g.t*.32;
 ctx.fillStyle='#d9ffd6';
 for(let i=0;i<6;i++){
   ctx.save();
   const a=phase+i*TAU/6;
   ctx.translate(Math.cos(a)*(r-14),Math.sin(a)*(r-14));
   ctx.fillRect(-5,-1.5,10,3);ctx.fillRect(-1.5,-5,3,10);
   ctx.restore();
 }
 circle(0,0,19,'#113d33dc','#f1d69e',1.5);
 const size=img.survival.naturalHeight;
 ctx.drawImage(img.survival,survivalBook.spore.tile*size,0,size,size,-16,-16,32,32);
 ctx.restore();
}
function drawSurvival(g,frame){
 const left=g.survival.activeUntil-g.t;
 if(left<=0||g.hero==='spore'||g.victory)return;
 ctx.save();
 const color=friends[g.hero].color;
 ctx.globalAlpha*=Math.min(1,left*4);
 if(g.hero==='glass'){
   ctx.globalAlpha*=.48;
   for(const side of [-1,1]){
     const offset=market?.reduceMotion?32:35+4*Math.sin(g.t*6);
     sprite(img.jieun,frame,{x:g.x+side*offset,y:g.y},141,g.face,-25);
   }
 }else{
   ctx.translate(g.x,g.y-23);
   if(g.hero==='gear'){
     const glow=ctx.createRadialGradient(0,0,10,0,0,48);
     glow.addColorStop(0,'#ffc45203');glow.addColorStop(1,'#ffc45258');
     circle(0,0,48,glow,color,2);
     ctx.setLineDash([16,8]);circle(0,0,44,null,'#fff6b8',2);
   }else{
     const rise=market?.reduceMotion?0:(.85-left)*42;
     ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash([5,4]);
     ctx.beginPath();ctx.ellipse(0,12-rise,36,13,-.3,0,TAU);ctx.stroke();
     ctx.beginPath();ctx.ellipse(0,12-rise,36,13,.3,0,TAU);ctx.stroke();
   }
 }
 ctx.restore();
}
