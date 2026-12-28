'use strict';
const $=id=>document.getElementById(id);
const field=$('field'), ctx=field.getContext('2d',{alpha:false});
const PI=Math.PI, TAU=PI*2, rand=Math.random, hypot=Math.hypot;
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const img={}, keys=new Set();
let state='title', game, stick, W=400,H=800,scale=1, sound=true, audio, last=0, bank=0;
let best=0;
try {best=Number(localStorage.nightBest)||0; sound=localStorage.nightAudio!=='off'} catch {}
const trackBest=()=> $('record').textContent=best?'최고 기록  ·  '+best+'마리 처치':'';
trackBest();
for(let i=0;i<60;i++) {
 const mark=document.createElement('i');
 mark.style.transform='rotate('+i*6+'deg)';
 $('dial').append(mark);
}
function resize(){
 const rect=field.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 W=400; H=rect.height*W/rect.width;
 if(H<550){ W*=550/H;H=550 }
 field.width=Math.round(rect.width*dpr);field.height=Math.round(rect.height*dpr);
 scale=field.width/W;
 if(game)draw();
}
window.addEventListener('resize',resize);
resize();
function load(src){
 const im=new Image();img[src.split('.')[0]]=im;
 return new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error(src));im.src=src});
}
const variants=Object.values(VARIANTS).flat();
readProfile();
Promise.all(['hero.webp','jieun.webp','minji.webp','sujin.webp','abilities.webp',...Object.values(witches).map(w=>w.art),...variants.map(v=>v.sheet),'mob.webp','hound.webp','chalk.webp','vendor.webp','fuse.webp',...bosses.map(b=>b.sheet),'coin.png','mare.webp','stamp.webp','portraits.webp','gun.png','turret.webp','firearm.png','automation.png','street.jpg'].map(load)).then(()=>{
 for(const v of variants)v.image=img[v.sheet.split('.')[0]];
 for(const b of bosses)b.image=img[b.sheet.split('.')[0]];
 document.documentElement.style.setProperty('--coin','url("'+img.coin.src+'")');
 $('wallet').textContent=profile.coins;$('forge').disabled=false;$('forge').onclick=shop;
 makeStreet();initRoster();
 $('start').disabled=false;
}).catch(err=>{$('start').textContent='파일 로드 실패 · 새로고침';console.error(err)});
function soundIcon(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(sound?'M16 9Q19 12 16 15 M19 6Q25 12 19 18':'M16 9L22 15 M22 9L16 15')+'"/></svg>';
 $('sound').setAttribute('aria-pressed',sound);
}
soundIcon();
function wakeAudio(){
 if(!sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)(); if(audio.state==='suspended')audio.resume()}catch{}
}
function beep(start,end,len,volume,type='sine'){
 if(!sound||audio?.state!=='running')return;
 const t=audio.currentTime, osc=audio.createOscillator(),gain=audio.createGain();
 osc.type=type;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
 gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+len);
}
$('sound').onclick=()=>{sound=!sound;wakeAudio();soundIcon();beep(480,800,.13,.06);try{localStorage.nightAudio=sound?'on':'off'}catch{}};
function resetInput(){stick=null;keys.clear()}
function switchTo(next){
 resetInput();state=next;bank=0;last=performance.now();
 $('title').hidden=state!=='title';
 $('hud').hidden=state==='title'||state==='shop';
 $('overlay').classList.toggle('shop',next==='shop');
 $('treasure').hidden=true;
 $('overlay').hidden=['title','play'].includes(state);
 $('sound').hidden=!['title','pause'].includes(state);
 $('tip').hidden=true;
 if(next==='title')$('wave').hidden=true;
 $('options').replaceChildren();
}
function xpNeeded(level){return Math.round(8+1.8*level*level)}
function start(){
 wakeAudio();switchTo('play');
 game={...initialEncounter(),...witchState(),...runBonuses(),t:0,x:0,y:0,immune:0,face:PI/2,aim:0,walk:0,fire:0,shot:0,shake:0,
   level:1,nextLevel:0,xp:0,need:xpNeeded(1),kills:0,spawn:.4,
   deploy:0,barrage:0,mobs:[],shots:[],stars:[],parts:[],guns:[],marks:[],effects:[]};
 for(let i=0;i<10;i++)spawn(i*TAU/10,88+rand()*96);
 showTeam();refresh();draw();beep(300,600,.16,.045);
}
$('start').onclick=start;
function refresh(){
 const g=game;
 const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
 write('lv','Lv.'+g.level);
 write('time',timeText(Math.ceil(Math.max(0,LIMIT-g.t))));
 write('count',String(g.kills));
 write('earned',String(g.coins));
 $('treasure').hidden=state!=='play'||g.t>=g.treasureUntil;
 $('hp').style.width=g.hp*100/g.maxHP+'%';$('xp').style.width=Math.min(100,g.xp/g.need*100)+'%';
 $('bossBar').hidden=!g.boss;
 if(g.boss){
   write('bossName',g.boss.spec.name+'　'+Math.ceil(Math.max(0,g.deadline-g.t))+'초');
   $('bossHP').style.width=Math.max(0,100*g.boss.hp/g.boss.max)+'%';
 }
 $('wave').hidden=g.t>=g.banner;
 const message=g.toast>g.t?g.message:g.bleedUntil>g.t?'출혈':g.slowUntil>g.t?'냉기':g.magnetUntil>g.t?'자석  '+Math.ceil(g.magnetUntil-g.t)+'초':'';
 write('tip',message);
 $('tip').hidden=state!=='play'||!message;
}
function modal(next,tag,title,desc=''){
 switchTo(next);$('eyebrow').textContent=tag;$('heading').textContent=title;$('summary').innerHTML=desc;
}
function button(label,fn,css='primary'){
 const b=document.createElement('button');b.className=css;b.textContent=label;
 $('options').append(b);
 // Let the browser finish a menu tap before revealing the buttons under it.
 if(state!=='level'){b.onclick=fn;return b}
 // Only a fresh press that begins and ends on this button may activate it.
 // A synthetic click can be suppressed when a tap closely follows a drag.
 let press=null;
 b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   press=e.pointerId;b.setPointerCapture(press);
 };
 b.onpointercancel=()=>{press=null};
 b.onpointerup=e=>{
   if(e.pointerId!==press)return;
   press=null;
   const r=b.getBoundingClientRect();
   if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)fn();
 };
 b.onclick=e=>{if(e.detail===0)fn()};
 return b;
}
function resume(){wakeAudio();switchTo('play')}
function pause(){
 if(state!=='play')return;
 const g=game,next=bosses[g.cleared];
 modal('pause','야간당직','잠시 정지','보스 '+g.cleared+'/4　·　'+next.name+' '+timeText(next.at)+'<br>체력 '+Math.ceil(g.hp)+'/'+g.maxHP+'　·　각인전 +'+g.coins+'　·　상자 '+g.boxes+'<br><br>'+buildText());
 button('계속하기',resume);button('마녀 선택으로',home,'secondary');
}
$('pause').onclick=pause;
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
function finish(won){
 const g=game;g.won=won;
 if(g.kills>best){best=g.kills;try{localStorage.nightBest=best}catch{}}
 trackBest();
 modal('end',won?'야시장 · 당직 종료':'야시장 · 임무 실패',won?'민원 처리 완료':'야근 확정',
 (won?'최종 상자 개봉 · 각인전 +25 포함':g.t>=LIMIT||g.boss&&g.t>=g.deadline?'시간 초과 · '+(g.boss?.spec.name||'야시장'):'체력 소진')+
 '<br>전투 <b>'+timeText(Math.floor(g.t))+'</b>　처치 <b>'+g.kills+'마리</b>　<b>Lv.'+g.level+'</b><br>보스 '+g.cleared+'/4　·　상자 '+g.boxes+'개<br><span class="money">각인전 +'+g.coins+'　보유 '+profile.coins+'</span><br>'+(saved?'':'저장 불가 · 이 창에서만 유지<br>')+buildText());
 button('한 판 더',start);button('영구 각인',shop,'card forgeLink');button('마녀 선택으로',home,'secondary');
 beep(won?350:260,won?960:65,.42,.09);
}
const commonSkills={
 speed:['가벼운 발걸음',5,3,()=> '이동 속도가 8% 빨라집니다.'],
 reach:['별 수집',12,3,()=> '경험치 획득 반경을 30 늘립니다.'],
 heal:['긴급 수리',14,Infinity,()=> '체력을 즉시 35 회복합니다.']
};
function skillIcon(id,tile){
 const icon=document.createElement('canvas');icon.width=icon.height=64;
 const page=game.hero!=='gear'&&!(id in commonSkills)?img.abilities:id==='second'?img.automation:img.firearm;
 icon.getContext('2d').drawImage(page,tile%4*64,Math.floor(tile/4)*64,64,64,0,0,64,64);
 return icon;
}
function levelUp(){
 const g=game,u=g.upgrade;g.xp-=g.need;g.level++;g.need=xpNeeded(g.level);
 beep(550,1100,.25,.05);
 if(!g.team.length){partners();return}
 modal('level','LEVEL  '+g.level,'강화 선택');
 const sample=pool=>pool[Math.floor(rand()*pool.length)];
 const skills={...g.kit.weapons,...commonSkills};
 const available=Object.keys(skills).filter(id=>id==='heal'?g.hp<g.maxHP-20:u[id]<skills[id][2]);
 const arms=available.filter(id=>!['heal','speed','reach'].includes(id));
 const ally=g.team.filter(p=>p.lv<4);
 const common=available.filter(id=>!arms.includes(id));
 const pool=[g.level===3?'main':sample(arms),sample(ally),sample(common)].filter(Boolean);
 while(pool.length<3){
   const pick=sample([...available,...ally].filter(x=>!pool.includes(x)));
   if(!pick)break;pool.push(pick);
 }
 if(!pool.length)pool.push('heal');
 for(const id of pool){
   if(typeof id==='object'){
     const f=friends[id.id],desc={gear:'자동포탑의 발사 수가 늘고 연계 포격이 강해집니다.',glass:'유리밭이 넓어지고 피해가 증가합니다.',thread:'바늘을 더 자주 던지고 피해가 증가합니다.',spore:'포자 범위와 피해가 증가합니다.'};
     choice(f.skill,'Lv.'+(id.lv+1),desc[id.id],badge(id.id),()=>{id.lv++;resume();refresh()});continue;
   }
   const [name,tile,,explain]=skills[id],n=(u[id]||0)+1;
   choice(name,id==='heal'?'HP':n===1?'NEW':'Lv.'+n,explain(n),skillIcon(id,tile),()=>{
     if(id==='heal')g.hp=Math.min(g.maxHP,g.hp+35);else u[id]=n;
     if(id==='second')g.deploy=g.pulse=0;
     if(id==='third')g.barrage=g.cast=0;
     if(id==='main'&&n===2){specialize();return}
     resume();refresh();
   });
 }
}
field.onpointerdown=e=>{
 if(state!=='play'||stick||e.button!==0)return;
 field.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
field.onpointermove=e=>{
 if(e.pointerId!==stick?.id)return;
 let dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=hypot(dx,dy);
 if(d>46){stick.x+=dx*(1-46/d);stick.y+=dy*(1-46/d);dx*=46/d;dy*=46/d}
 stick.dx=dx;stick.dy=dy;
};
field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{if(stick?.id===e.pointerId)stick=null};
window.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase();
 if(e.repeat)return;
 if(key==='escape'){state==='shop'?home():state==='pause'?resume():pause();return}
 if(state==='shop')return;
 if(state==='title'&&['1','2','3','4'].includes(key))$('roster').children[+key-1]?.click();
 if(state==='level'&&['1','2','3'].includes(key))$('options').children[+key-1]?.click();
 if(key==='enter'){e.preventDefault();if(state==='title')$('start').click();else if(state!=='play'&&state!=='level')$('options').firstChild?.click()}
 if(state==='play')keys.add(key);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function nearest(origin,range){
 let target=null;
 for(const m of game.mobs){
   if(m.hp<=0)continue;
   const d=distance(m,origin);
   if(d<range){target=m;range=d}
 }
 return target;
}
function spray(from,a,n,arc,turret=false){
 const g=game;
 for(let i=0;i<n;i++){
   const dir=a+arc*(i-(n-1)/2)/Math.max(1,n-1),x=Math.cos(dir),y=Math.sin(dir);
   g.shots.push({x:from.x+x*10,y:from.y+y*10,dx:x,dy:y,life:turret?.59:.48,turret,hits:[]});
 }
}
function burst(m,color,n){
 const g=game;
 for(let i=0;i<n&&g.parts.length<150;i++){
   let a=rand()*TAU,s=rand()*125+22;
   g.parts.push({x:m.x,y:m.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,life:.15+rand()*.25});
 }
}
function hit(m,power){
 if(m.hp<=0)return;
 m.hp-=power*game.power;m.flash=.075;
 if(m.hp<=0){
   game.kills++;loot(m);burst(m,'#ffc26c',7);
   game.stars.push({x:m.x,y:m.y,value:m.big?3:m.kind==="mob"?1:2,age:0});
 }else burst(m,'#ffe9b3',2);
}
function artillery(rank){
 const g=game;
 const mark=cluster(235);
 if(!mark)return;
 for(let i=0;i<rank+2;i++){
   const a=i*2.4,r=i?42:0;
   g.marks.push({x:mark.x+r*Math.cos(a),y:mark.y+r*Math.sin(a),life:.38+i*.14});
 }
 g.barrage=5.2;
}
function tick(dt){
 const g=game,u=g.upgrade;
 g.t+=dt;
 if(g.t>=LIMIT-1e-7||g.boss&&g.t>=g.deadline-1e-7){g.t=g.boss?g.deadline:LIMIT;refresh();finish(false);return}
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let dx=held('d','arrowright')-held('a','arrowleft'),dy=held('s','arrowdown')-held('w','arrowup');
 if(stick){dx=stick.dx/32;dy=stick.dy/32}
 let speed=hypot(dx,dy);
 if(speed>.08){
   const heading=Math.atan2(dy,dx),delta=heading-g.face;
   const turn=g.walk?Math.atan2(Math.sin(delta),Math.cos(delta))/dt:0;
   g.turn+=(Math.max(-1.5,Math.min(1.5,turn))-g.turn)*Math.min(1,dt*6);
   g.velocity=Math.min(1,speed)*154*(1+.08*u.speed)*(g.t<g.slowUntil?.7:1);
   g.x+=dx/speed*g.velocity*dt;g.y+=dy/speed*g.velocity*dt;
   g.walk+=dt*12;g.face=heading;
 }else g.walk=g.velocity=g.turn=0;
 g.spawn-=dt;g.fire-=dt;g.shot-=dt;g.immune-=dt;g.shake=Math.max(0,g.shake-dt*32);
 waves(dt);
 if(state!=='play')return;
 for(let i=0;i<g.mobs.length;i++){
   const m=g.mobs[i];enemyStep(m,dt);
   if(m.dash>0||m.wind>0||m.hp<=0||m.formation)continue;
   for(let j=0;j<i;j++){
     const o=g.mobs[j],x=m.x-o.x,y=m.y-o.y,r=(m.r+o.r)*.78;
     if(Math.abs(x)>r||Math.abs(y)>r||o.dash>0||o.wind>0)continue;
     const len=hypot(x,y)||.01;
     if(len<r){
       const push=(r-len)*.23/len;
       if(m.kind!=='boss'){m.x+=x*push;m.y+=y*push}
       if(o.kind!=='boss'&&!o.formation){o.x-=x*push;o.y-=y*push}
     }
   }
 }
 hazards(dt);
 if(!g.hp){refresh();finish(false);return}
 support(dt);
 const target=nearest(g,215);
 if(target&&g.fire<=0)witchFire(target);
 if(g.hero!=='gear')witchSkills(dt);
 const engineer=g.team.find(p=>p.id==='gear');
 const turretRank=g.hero==='gear'?u.second:engineer?.lv||0;
 const artilleryRank=g.hero==='gear'?u.third:engineer?.link?engineer.lv:0;
 if(turretRank&&(g.deploy-=dt)<=0){
   g.deploy=6;g.guns.push({x:g.x,y:g.y,life:12,fire:0,aim:g.aim});burst(g,'#86e6ff',10);
 }
 for(const gun of g.guns){
   gun.life-=dt;gun.fire-=dt;
   if(gun.fire<=0){
     const m=nearest(gun,231);
     if(m){gun.fire=.46;gun.aim=angle(gun,m);spray(gun,gun.aim,turretRank,.18,true)}
   }
 }
 g.guns=g.guns.filter(o=>o.life>0);
 if(artilleryRank&&(g.barrage-=dt)<=0)artillery(artilleryRank);
 for(const p of g.marks){
   p.life-=dt;if(p.life>0)continue;
   for(const m of g.mobs)if(distance(p,m)<61+m.r)hit(m,5);
   g.effects.push({...p,life:.35});burst(p,'#ffab5c',23);g.shake=2.8;beep(105,30,.18,.1,'triangle');
 }
 g.marks=g.marks.filter(p=>p.life>0);
 for(const b of g.shots){
   b.x+=b.dx*480*dt;b.y+=b.dy*480*dt;b.life-=dt;
   for(const m of g.mobs){
     if(m.hp<=0||Math.abs(b.x-m.x)>m.r+4||distance(b,m)>m.r+4||b.hits.includes(m))continue;
     if(b.needle)m.stitches=Math.min(8,m.stitches+1);
     hit(m,b.needle|| (b.turret?1:g.spec==='focus'?3:2));
     const knock=b.needle||b.turret?2:g.spec==='wide'?11:5;
     if(m.kind!=='boss'&&m.wind<=0&&m.dash<=0){m.x+=b.dx*knock;m.y+=b.dy*knock}
     b.hits.push(m);
     if(b.needle||b.turret||b.hits.length>u.power){b.life=0;break}
   }
 }
 g.shots=g.shots.filter(b=>b.life>0);g.mobs=g.mobs.filter(m=>m.hp>0);
 if(g.boss?.hp<=0){beatBoss();if(state==='end')return}
 pickups(dt);
 let got=false;
 for(const s of g.stars){
   s.age+=dt;const d=distance(s,g)||1;
   if(d<88+u.reach*30+g.pull||g.magnetUntil>g.t)s.pull=true;
   if(s.pull){s.x+=(g.x-s.x)/d*Math.min(d/dt,g.magnetUntil>g.t?Math.max(560,d*5):365)*dt;s.y+=(g.y-s.y)/d*Math.min(d/dt,g.magnetUntil>g.t?Math.max(560,d*5):365)*dt}
   if(d<15){g.xp+=s.value;s.gone=true;got=true}
 }
 if(got){g.stars=g.stars.filter(s=>!s.gone);beep(850,1420,.075,.024)}
 for(const p of g.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
 g.parts=g.parts.filter(p=>p.life>0);g.effects=g.effects.filter(p=>(p.life-=dt)>0);
 if(g.xp>=g.need&&g.t>=g.nextLevel) {g.nextLevel=g.t+5;levelUp()}
 refresh();
}
const street=document.createElement('canvas');
function makeStreet(){
 street.width=street.height=1024;
 const c=street.getContext('2d');
 c.fillStyle='#23384b';c.fillRect(0,0,1024,1024);
 c.globalAlpha=.13;c.drawImage(img.street,0,0,1024,1024);c.globalAlpha=1;
 for(let y=0;y<1024;y+=64)for(let x=0;x<1024;x+=128){
   c.fillStyle='rgba(4,13,28,'+(.1+rand()*.13)+')';c.fillRect(x,y,127,63);
   c.fillStyle='#8eb5ca18';c.fillRect(x,y,126,1);
   c.fillStyle='#03153340';c.fillRect(x,y+62,128,2);c.fillRect(x+126,y,2,62);
 }
 c.fillStyle='#07142659';c.fillRect(176,0,672,1024);
 for(const x of [164,846]){
   c.fillStyle='#101e2e';c.fillRect(x-9,0,24,1024);
   for(let y=0;y<1024;y+=96){
     c.fillStyle=y%192?'#687584':'#af8a52';c.fillRect(x-8,y,22,88);
     c.fillStyle='#11223877';c.fillRect(x-8,y,22,88);
   }
 }
 c.fillStyle='#c19e5f77';
 for(const x of [498,518])c.fillRect(x,0,6,1024);
 for(let x=208;x<836;x+=72){
   c.fillStyle='#b4cada33';c.fillRect(x,730,42,160);
 }
 for(let y of [700,910])c.fillRect(204,y,616,7);
 for(let x of [210,755])for(let y of [170,570]){
   c.fillStyle='#405263';c.fillRect(x,y,62,92);
   c.fillStyle='#111e2c';
   for(let i=0;i<7;i++)c.fillRect(x+5,y+5+i*12,52,8);
 }
 for(let i=0;i<2200;i++){
   c.fillStyle=i%2?'#070d1c45':'#c7c8b61b';c.fillRect(rand()*1024,rand()*1024,rand()*12,rand()*4);
 }
 for(let i=0;i<65;i++){
   c.save();c.translate(rand()*1024,rand()*1024);c.rotate(rand()*TAU);
   c.fillStyle=i%3?'#d6905666':'#b8ad8299';c.beginPath();c.ellipse(0,0,7,3,0,0,TAU);c.fill();c.restore();
 }
 for(let x of [42,976]){
   let y=x===42?270:860;
   const grad=c.createRadialGradient(x,y,0,x,y,220);
   grad.addColorStop(0,x===42?'#27cccc3b':'#ffac5e3b');grad.addColorStop(1,'#00000000');
   c.fillStyle=grad;c.fillRect(x-220,y-220,440,440);
 }
}
function circle(x,y,r,fill,stroke,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function shadow(o,r){
 ctx.fillStyle='#030a16aa';ctx.beginPath();ctx.ellipse(o.x,o.y+r*.47,r,.41*r,0,0,TAU);ctx.fill();
}
function direction(a){return (Math.round(a*8/TAU)+8)%8}
function sprite(sheet,frame,o,size,a,offset=0){
 const cell=sheet.naturalHeight/8;
 ctx.drawImage(sheet,frame*cell,direction(a)*cell,cell,cell,o.x-size/2,o.y+offset-size/2,size,size);
}
function star(s,t){
 ctx.save();ctx.translate(s.x,s.y+Math.sin(t*4+s.x)*2);
 const color=s.value>1?'#ffc265':'#5bf7ed';
 circle(0,0,10,color+'22');circle(0,0,6,color+'44');
 ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<8;i++){
   const r=i%2?2.6:7;ctx.lineTo(Math.cos(i*PI/4)*r,Math.sin(i*PI/4)*r)
 }
 ctx.closePath();ctx.fill();circle(0,0,2,'#fff');ctx.restore();
}
function draw(){
 const g=game;if(!g)return;
 const cx=W/2,cy=H*.46, ox=cx-g.x+(rand()-.5)*g.shake,oy=cy-g.y+(rand()-.5)*g.shake;
 ctx.setTransform(scale,0,0,scale,0,0);ctx.save();ctx.translate(ox,oy);
 for(let x=Math.floor(-ox/512)*512;x<W-ox;x+=512)
   for(let y=Math.floor(-oy/512)*512;y<H-oy;y+=512)ctx.drawImage(street,x,y,512.1,512.1);
 for(const p of g.marks){
   circle(p.x,p.y,57,'#ffa54e14','#ffbc6d',1.2);
   circle(p.x,p.y,Math.max(3,Math.min(54,p.life*116)),null,'#ffbf8188',2);
   if(p.life<.2){ctx.fillStyle='#ffdc7a';ctx.fillRect(p.x-2,p.y-p.life*850-28,4,28)}
 }
 terrainFX(g);drawMagic(g);
 for(const s of g.stars)if(Math.abs(s.x-g.x)<W*.5+15&&Math.abs(s.y-g.y)<H*.55+15)star(s,g.t);
 for(const o of g.guns){
   shadow(o,19);circle(o.x,o.y+6,19,'#71fbff11','#8ffde7aa');
   sprite(img.turret,0,o,54,o.aim,-5);
 }
 for(const m of g.mobs){
   if(Math.abs(m.x-g.x)>W*.5+90||Math.abs(m.y-g.y)>H*.56+100)continue;
   drawEnemy(m,g);
 }
 for(const p of g.drops)if(Math.abs(p.x-g.x)<W*.5+20&&Math.abs(p.y-g.y)<H*.54+20)drawLoot(p,g.t);
 for(const b of g.shots){
   ctx.lineCap='round';ctx.strokeStyle=b.needle?'#ff99d9':b.turret?'#90f5ff':'#ffcc7a';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.dx*11,b.y-b.dy*11);ctx.stroke();circle(b.x,b.y,2,'#fff5ce');
 }
 for(const p of g.effects){
   ctx.globalAlpha=p.life/.35;
   circle(p.x,p.y,66-p.life*122,'#ff9c3e77','#ffe4ac',3);
   circle(p.x,p.y,42-p.life*92,'#ffcf7399');ctx.globalAlpha=1;
 }
 for(const p of g.parts){
   ctx.fillStyle=p.color;ctx.globalAlpha=Math.min(1,p.life*6);ctx.fillRect(p.x,p.y,3,3)
 }
 ctx.globalAlpha=1;
 shadow(g,20);
 circle(g.x,g.y+8,20,'#6ee4ec1f','#6fe5e580',1);
 if(g.immune>0)circle(g.x,g.y,29,'#ff76662b','#ffbeb0',1.5);
 if(g.immune>0&&Math.floor(g.immune*10)%2)ctx.globalAlpha=.55;
 sprite(img[g.kit.sheet],g.walk?1+Math.floor(g.walk)%8:0,g,g.hero==='gear'?127:141,g.face,-25+Math.sin(g.t*4)*.9);
 ctx.globalAlpha=1;
 if(g.hero==='gear'&&g.shot>0){
   // The summoned firearm aims independently so the staff stays in both hands.
   ctx.save();ctx.translate(g.x,g.y-10);ctx.rotate(g.aim);ctx.scale(1,Math.cos(g.aim)<0?-1:1);
   ctx.globalAlpha=Math.min(1,g.shot/.065);
   ctx.drawImage(img.gun,10-g.shot*32,-18,36,36);
   ctx.globalAlpha=g.shot/.12;circle(40,0,12,'#ffb53877');ctx.fillStyle='#fff5b9';
   ctx.beginPath();ctx.moveTo(37,-4);ctx.lineTo(58,0);ctx.lineTo(37,4);ctx.fill();
   ctx.restore();
 }
 danger(g);
 if(g.breach){
   const p=g.breach;
   circle(p.x,p.y,55,'#ff3c3438','#ff7269',2);
   circle(p.x,p.y,55*(1-p.life/1.6),'#ff4a3840','#ff9f88',1.8);
   ctx.textAlign='center';ctx.font='bold 22px Arial';ctx.fillStyle='#ffdbb3';ctx.fillText('!',p.x,p.y-26);
 }
 ctx.restore();
 const vignette=ctx.createRadialGradient(cx,cy,W*.3,cx,cy,H*.63);
 vignette.addColorStop(0,'#07122200');vignette.addColorStop(1,g.immune>.58?'#c8373999':'#03091699');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
 if(stick){
   const box=field.getBoundingClientRect(),unit=W/box.width,x=(stick.x-box.left)*unit,y=(stick.y-box.top)*unit;
   circle(x,y,46*unit,'#a8ecff14','#daffff77',1.4);
   circle(x+stick.dx*unit,y+stick.dy*unit,17*unit,'#c6f9fc88','#ffffffc9');
 }
}
function loop(now){
 if(state==='play'){
   bank+=Math.min(.15,Math.max(0,(now-last)/1000));
   while(bank>=1/60&&state==='play'){bank-=1/60;tick(1/60)}
   draw();
 }
 last=now;requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
