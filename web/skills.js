'use strict';
// Only the four signature weapons are restricted to their original witch.
// Evolution keys are passive ids, so cards, the HUD and combat share a recipe.
const WEAPON_SLOTS=4,PASSIVE_SLOTS=3,WEAPON_MAX=7,PASSIVE_MAX=3,REQUIRED_RANK=2;
const passiveBook={
 haste:['속사','firearm',13,'무기 사용 간격이 10% 짧아져요.'],
 pierce:['관통','firearm',12,'산탄과 바늘은 1회 더 관통하고 유리는 한 번 더 튕겨요.'],
 area:['범위','firearm',2,'폭발과 광역 기술의 반경이 12% 커져요.'],
 duration:['지속','automation',12,'소환물과 장판, 속박과 독이 20% 더 오래가요.'],
 crit:['치명타','automation',5,'두 배 피해를 줄 확률이 10%p 올라요.'],
 power:['마력','abilities',16,'모든 공격의 피해가 12% 늘어요.'],
 speed:['이동','abilities',15,'이동 속도가 8% 빨라져요.'],
 pull:['흡인','automation',14,'별과 각인전을 끌어오는 거리가 30 늘어요.']
};
const weaponBook={
 gear:['산탄포','firearm',0,'곁에 띄운 산탄총으로 여러 발을 부채꼴로 쏴요.',{
   pierce:['파쇄포','적을 꿰뚫고 첫 충돌 지점에서 파편을 흩뿌려요.'],
   haste:['개틀링 캐논','탄을 좁게 모아 세 배 속도로 난사해요.']}],
 glass:['유리 조각','abilities',0,'적 사이를 튕기는 파편을 던져요.',{
   pierce:['연쇄 파편','파편이 먼 적까지 찾아가며 네 번 더 튕겨요.'],
   crit:['집광 파편','보스와 강적에게 사격을 모으고 첫 타격이 강해져요.']}],
 thread:['가위 베기','cutting',0,'가까운 적을 향해 가위를 휘둘러 앞쪽을 베어요.',{
   haste:['쌍날 베기','양손에 날을 나눠 들고 사방을 베어요. 연속으로 맞히면 최대 8번까지 빨라져요.'],
   power:['천 가르기','가위를 크게 휘둘러 더 멀리 있는 적까지 두 배 피해를 줘요.']}],
 spore:['가시 씨앗','abilities',12,'씨눈이 세 개 쌓이면 연쇄 폭발해요.',{
   area:['번지는 씨눈','더 넓게 퍼지고 연쇄 폭발 반경도 커져요.'],
   power:['깊은 뿌리','씨눈을 두 개씩 심고 직격 피해를 두 배로 늘려요.']}],
 turret:['자동포탑','automation',4,'발밑에 포탑을 설치해 가까운 적을 쏴요.',{
   duration:['요새','포탑이 자라며 주변 적을 늦추고 더 많은 탄을 쏴요.'],
   haste:['군집 드론','두 기의 드론이 마녀를 따라다니며 연사해요.']}],
 artillery:['다연장 포격','firearm',8,'적이 모인 곳에 포탄을 떨어뜨려요.',{
   area:['융단폭격','포탄이 화면을 가로지르며 연달아 폭발해요.'],
   crit:['궤도포','가장 강한 적을 추적해 고위력 포격을 집중해요.']}],
 storm:['유리 폭풍','abilities',1,'주위를 도는 유리날이 접근한 적을 베어요.',{
   pull:['수정 소용돌이','넓은 소용돌이가 적을 붙잡아 이동을 늦춰요.'],
   haste:['광속 유리날','유리날이 두 배 빠르게 회전하며 연속으로 베어요.']}],
 lens:['등대 렌즈','abilities',2,'회전하는 광선으로 주변을 훑어요.',{
   area:['쌍둥이 등대','반대쪽으로도 광선을 발사해 두 방향을 훑어요.'],
   power:['태양 렌즈','굵어진 광선이 적을 태우며 연속 피해를 줘요.']}],
 boomerang:['부메랑 가위','abilities',6,'가위를 던져 갈 때와 돌아올 때 한 번씩 베어요.',{
   area:['넓은 재단','가위 세 개를 더 펼쳐 양옆의 적까지 베어요.'],
   speed:['겹쳐 베기','가위를 한곳에 모으고 돌아올 때 세 배 피해를 줘요.']}],
 shear:['큰가위 베기','abilities',7,'가까운 적을 크게 베고 밀어내요.',{
   area:['원형 재단','사방의 적을 한꺼번에 베고 멀리 밀쳐내요.'],
   duration:['시침 가위','칼끝에 닿은 적을 제자리에 꿰매어 묶어요.']}],
 needle:['재봉틀 박음질','abilities',8,'가까운 적에게 바늘을 연사해요.',{
   pierce:['금실 자수','세 갈래의 바늘이 적 무리를 뚫고 나가요.'],
   crit:['심장 꿰기','가장 강한 적을 노려 큰 피해를 줘요.']}],
 snare:['가시 올가미','abilities',13,'가시가 적을 붙들고 독을 묻혀요.',{
   duration:['가시 감옥','가시밭이 남아 뒤따라오는 적도 묶어요.'],
   pull:['뿌리 덫','넓은 범위의 적을 중심에 끌어모아 묶어요.']}],
 flask:['극약 플라스크','abilities',14,'적 무리에 독병을 던져요. 깨질 때 피해를 주고 씨눈을 심어요.',{
   duration:['맹독 안개','폭발한 자리에 독안개가 남아 계속 피해를 줘요.'],
   power:['과포화 용액','씨눈을 한 번에 세 개 심어 연쇄 폭발을 일으켜요.']}],
 coil:['낙뢰 코일','automation',2,'번개가 가까운 적을 차례로 타고 흘러요.',{
   speed:['섬광 질주','두 배 많은 적을 잇고 감전시켜 느리게 해요.'],
   crit:['천벌','가장 강한 적에게 벼락을 세 번 내리쳐요.']}],
 mine:['화약통','firearm',1,'지나온 자리에 적이 닿으면 터지는 통을 놓아요.',{
   pull:['진공 폭탄','폭발하기 전에 주변 적을 끌어당겨요.'],
   speed:['불꽃 행진','화약통을 빠르게 깔고 폭발 자리에 불길을 남겨요.']}]
};
function skillIcon(id){
 const [,sheet,base]=weaponBook[id]||passiveBook[id];
 const tile=id==='gear'&&game?.evolved.gear==='haste'?4:
   id==='thread'&&game?.evolved.thread==='haste'?7:base;
 const icon=document.createElement('canvas');icon.width=icon.height=64;
 icon.getContext('2d').drawImage(img[sheet],tile%4*64,Math.floor(tile/4)*64,64,64,0,0,64,64);
 return icon;
}
function loadout(hero){
 const upgrade=Object.fromEntries([...Object.keys(weaponBook),...Object.keys(passiveBook)].map(id=>[id,0]));
 upgrade[hero]=1;
 return {upgrade,weapons:[hero],passives:[],evolved:{},evolutionBoxes:0,area:1,duration:1,
   rerolls:2+profile.reroll,banishes:profile.banish,excluded:new Set()};
}
function skillName(id){
 const path=game.evolved[id];
 return path?weaponBook[id][4][path][0]:(weaponBook[id]||passiveBook[id])[0];
}
function readyPaths(id){
 if(game.evolved[id]||game.upgrade[id]<WEAPON_MAX)return [];
 return Object.keys(weaponBook[id][4]).filter(p=>game.upgrade[p]>=REQUIRED_RANK);
}
function evolutionOptions(){
 return game.weapons.flatMap(id=>readyPaths(id).map(passive=>({id,passive})));
}
function drawSlots(row){
 const g=game;
 row.replaceChildren();
 for(const [list,cap,type] of [[g.weapons,WEAPON_SLOTS,'weapon'],[g.passives,PASSIVE_SLOTS,'passive']]){
   const group=document.createElement('div');group.className=type;
   for(let i=0;i<cap;i++){
     const id=list[i],slot=document.createElement('div');
     slot.className='slot';group.append(slot);
     let label=(type==='weapon'?'무기':'패시브')+' 빈칸';
     if(id){
       const evolved=g.evolved[id],ready=type==='weapon'&&readyPaths(id).length;
       slot.dataset.id=id;
       if(evolved)slot.classList.add('evolved');
       if(id==='thread'&&evolved==='haste')slot.classList.add('dual');
       else if(ready)slot.classList.add('ready');
       const rank=document.createElement('b');rank.textContent=evolved?'':g.upgrade[id];
       slot.append(skillIcon(id),rank);
       label=skillName(id)+(evolved?' 진화 완료':' '+g.upgrade[id]+'레벨')+(ready?' · 상자에서 진화 가능':'');
       const piece=profile.campaign.sockets[id];
       if(piece){
         slot.dataset.piece=namePieces[piece].rank;
         label+=' · '+pieceText(piece);
       }
     }
     slot.title=label;slot.setAttribute('role','img');slot.setAttribute('aria-label',label);
   }
   row.append(group);
 }
}
function kitSummary(){
 const row=document.createElement('div');row.className='slots';drawSlots(row);
 $('summary').prepend(row);
}
function pathText(id){
 const g=game;
 return Object.keys(weaponBook[id][4]).map(p=>{
   const rank=g.upgrade[p],blocked=!rank&&(g.excluded.has(p)||g.passives.length===PASSIVE_SLOTS);
   const material=passiveBook[p][0]+(rank>=REQUIRED_RANK?' ✓':blocked?' ×':' Lv.2');
   return '<span class="'+(blocked?'blocked':rank>=REQUIRED_RANK?'matched':'')+'">'+material+'</span>';
 }).join('　');
}
function buildText(){
 const g=game;
 return '<b>'+friends[g.hero].name+'</b>　'+g.weapons.map(skillName).join(' · ')+
   (g.passives.length?'<br>'+g.passives.map(p=>skillName(p)+' '+g.upgrade[p]).join(' · '):'')+
   g.team.map(p=>'<br><b>'+friends[p.id].name+'</b>　'+friends[p.id].skill+' Lv.'+p.lv+(p.link?' + '+friends[p.id].link:'')).join('');
}
function recipeList(){
 const g=game;
 return '<div class="recipes"><button>진화 도감</button>'+g.weapons.map(id=>{
   const p=g.evolved[id];
   return '<div><b>'+skillName(id)+'</b><small>'+
     (p?'✦ '+passiveBook[p][0]+' 진화 완료':pathText(id))+'</small>'+socketLine(id)+'</div>';
 }).join('')+'</div>';
}
function showGuide(){
 const g=game,list=$('catalog');
 list.innerHTML='<p>무기 Lv.7과 아래 패시브 중 하나를 Lv.2까지 올린 뒤 정예 또는 중간 보스 상자를 여세요. 패시브는 여러 무기에 함께 쓸 수 있어요.</p>';
 const offered=[...$('options').querySelectorAll('[data-skill]')].map(b=>b.dataset.skill);
 const ids=new Set([...g.weapons,...offered.filter(id=>weaponBook[id]),...Object.keys(weaponBook).filter(id=>!witches[id])]);
 for(const id of ids){
   const w=weaponBook[id],part=document.createElement('section');
   const status=g.evolved[id]?'진화 완료':g.upgrade[id]?'Lv.'+g.upgrade[id]:g.excluded.has(id)?'제외':offered.includes(id)?'선택 가능':'';
   const heading=document.createElement('h3');
   heading.append(skillIcon(id),w[0]);
   const rank=document.createElement('small');rank.textContent=status;heading.append(rank);
   part.append(heading);
   for(const [p,[name,desc]] of Object.entries(w[4])){
     const el=document.createElement('div'),n=g.upgrade[p];
     if(g.evolved[id]===p||!g.evolved[id]&&n>=REQUIRED_RANK)el.className='matched';
     const need=passiveBook[p][0]+(n?' Lv.'+n:g.excluded.has(p)||g.passives.length===PASSIVE_SLOTS?' ×':'');
     el.innerHTML='<b>'+name+'</b><span>'+need+'</span><p>'+desc+'</p>';
     el.prepend(skillIcon(p));part.append(el);
   }
   list.append(part);
 }
 $('guide').showModal();list.scrollTop=0;
}
function upgradeSkill(id){
 const g=game;
 if(id==='heal'){g.hp=Math.min(g.maxHP,g.hp+35);sfx('heal');return}
 if(id==='coins'){bankCoins(8);sfx('coin');return}
 if(id.startsWith('ally-')){g.team.find(p=>p.id===id.slice(5)).lv++;return}
 const weapon=!!weaponBook[id],list=weapon?g.weapons:g.passives;
 if(!g.upgrade[id]){
   if(list.length>=(weapon?WEAPON_SLOTS:PASSIVE_SLOTS))return;
   list.push(id);
 }
 if(g.upgrade[id]>=(weapon?WEAPON_MAX:PASSIVE_MAX))return;
 g.upgrade[id]++;
 if(id==='pull')g.pull+=30;
 drawSlots($('slots'));
 if(weapon?readyPaths(id).length:g.upgrade[id]===REQUIRED_RANK&&g.weapons.some(w=>readyPaths(w).includes(id))){
   announce('진화 준비 완료 · 상자를 여세요');
 }
}
function availableSkills(){
 const g=game,ids=[];
 for(const [id,lv] of Object.entries(g.upgrade)){
   if(g.excluded.has(id))continue;
   if(weaponBook[id]){
     if(lv?lv<WEAPON_MAX:!witches[id]&&g.weapons.length<WEAPON_SLOTS)ids.push(id);
   }else if(lv?lv<PASSIVE_MAX:g.passives.length<PASSIVE_SLOTS)ids.push(id);
 }
 for(const p of g.team)if(p.lv<4)ids.push('ally-'+p.id);
 if(g.hp<g.maxHP-20)ids.push('heal');
 if(!ids.length)ids.push('coins');
 return ids;
}
// Give owned skills a chance even when most of the catalogue is still open.
function rollSkills(pool,skip=[],count=3){
 const out=[];
 while(out.length<count){
   const left=pool.filter(id=>!out.includes(id));
   if(!left.length)break;
   const fresh=left.filter(id=>!skip.includes(id));
   let from=fresh.length?fresh:left;
   const owned=from.filter(id=>game.upgrade[id]);
   if(owned.length&&rand()<.42)from=owned;
   out.push(from[Math.floor(rand()*from.length)]);
 }
 return out;
}
function describeCard(id){
 const g=game,n=g.upgrade[id]+1;
 if(id.startsWith('ally-')){
   const p=g.team.find(o=>o.id===id.slice(5)),f=friends[p.id];
   const text={gear:'인형이 더 자주 출격하고 폭발 범위와 피해, 연계 포탄 수가 늘어요.',glass:'유리밭이 넓어지고 피해가 늘어요.',thread:'바늘을 더 자주 던지고 피해가 늘어요.',spore:'포자 범위와 피해가 늘어요.'};
   return [f.name+' · '+f.skill,'짝꿍 '+(p.lv+1)+'/4',text[p.id],badge(p.id)];
 }
 if(id==='heal')return ['긴급 수리','회복','체력을 즉시 35 회복해요.',skillIcon('power')];
 if(id==='coins')return ['추가 수당','각인전','각인전 8개를 받아요.',skillIcon('mine')];
 const weapon=weaponBook[id],book=weapon||passiveBook[id];
 const tag=(weapon?'무기':'패시브')+' '+(n===1?'NEW':n+'/'+(weapon?WEAPON_MAX:PASSIVE_MAX));
 let desc=book[3];
 if(weapon){
   const level=n===1?desc:weaponUpgradeText(id,n);
   desc=level+socketLine(id)+'<span class="recipe">진화　'+pathText(id)+'</span>';
 }else{
   const links=g.weapons.filter(w=>!g.evolved[w]&&weaponBook[w][4][id]);
   if(links.length)desc+='<span class="recipe matched">연계　'+links.map(skillName).join(' · ')+'</span>';
 }
 return [book[0],tag,desc,skillIcon(id)];
}
function action(text,fn,disabled=false){
 const b=button(text,fn,'action');b.disabled=disabled;$('actions').append(b);return b;
}
function showOffers(ids,excluding=false){
 const g=game;
 modal('level','LEVEL  '+g.level,excluding?'제외할 기술 선택':'강화 선택');
 $('overlay').classList.add('draft');
 $('summary').textContent=excluding?'이번 판에 다시 등장하지 않아요.':'무기 Lv.7 + 패시브 Lv.2 → 상자에서 진화';
 kitSummary();
 const pool=availableSkills(),rest=pool.filter(id=>!ids.includes(id));
 for(const id of ids){
   const fresh=g.upgrade[id]===0;
   const card=choice(...describeCard(id),()=>{
     if(excluding){
       if(!fresh||!rest.length||!g.banishes)return;
       g.excluded.add(id);g.banishes--;
       showOffers(ids.map(x=>x===id?rollSkills(rest,[],1)[0]:x));return;
     }
     upgradeSkill(id);resume();refresh();
   });
   card.dataset.skill=id;
   if(weaponBook[id])card.classList.add('arm');
   if(passiveBook[id])card.classList.add('boon');
   card.disabled=excluding&&!fresh;
 }
 if(excluding){action('취소',()=>showOffers(ids));return}
 action('새로고침 '+g.rerolls,()=>{
   if(g.rerolls&&rest.length){g.rerolls--;showOffers(rollSkills(pool,ids))}
 },!g.rerolls||!rest.length);
 action('진화 도감',showGuide);
 if(profile.banish)action('제외　'+g.banishes,()=>showOffers(ids,true),
   !g.banishes||!rest.length||!ids.some(id=>g.upgrade[id]===0));
}
function levelUp(){
 const g=game;g.xp-=g.need;g.level++;g.need=xpNeeded(g.level);
 market?.cue(g,'level');sfx('level');
 if(!g.team.length){partners();return}
 showOffers(rollSkills(availableSkills()));
}
// One choice per chest. Multiple pickups in one frame are resolved before
// levelling up, so a second modal cannot swallow the reward or the XP.
function offerEvolution(page=0){
 const g=game,opts=evolutionOptions();
 if(!opts.length){g.evolutionBoxes=0;resume();refresh();return}
 modal('level','보물상자','무기 진화','이번 상자에서 한 가지를 선택하세요.');
 $('overlay').classList.add('draft','ascend');kitSummary();
 for(const {id,passive} of opts.slice(page*3,page*3+3)){
   const [name,text]=weaponBook[id][4][passive];
   const desc=text+'<span class="recipe">'+skillName(id)+' + '+skillName(passive)+'</span>';
   const b=choice(name,'✦ 진화',desc,skillIcon(id),()=>{
     g.evolved[id]=passive;g.evolutionBoxes--;
     if(id===g.hero)g.fire=0;else g.clocks[id]=0;
     drawSlots($('slots'));market?.cue(g,'level');sfx(id==='lens'&&passive==='power'?'sun':'evolve');
     if(g.evolutionBoxes){offerEvolution();return}
     resume();announce('✦ '+name+' 진화 완료');refresh();
   });
   b.dataset.evolve=id+'-'+passive;
 }
 if(opts.length>3)action('다른 진화 보기　'+(page+1)+' / '+Math.ceil(opts.length/3),()=>offerEvolution((page+1)%Math.ceil(opts.length/3)));
}
