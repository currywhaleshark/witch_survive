'use strict';
// Each witch brings one signature weapon. Other slots are for common weapons.
// Evolution keys are passive ids, so cards, the HUD and combat share a recipe.
const WEAPON_SLOTS=4,PASSIVE_SLOTS=3,WEAPON_MAX=7,PASSIVE_MAX=7,ALLY_MAX=4,REQUIRED_RANK=2;
const passiveStep={haste:5,area:6,duration:10,crit:5,power:6,speed:4,pull:15};
const passiveBook={
 haste:['속사','passives',0,'무기 사용 간격'],
 pierce:['관통','passives',1,'산탄·바늘 관통 / 유리 튕김'],
 area:['범위','passives',2,'공격 반경'],
 duration:['지속','passives',3,'소환·장판·속박·독'],
 crit:['치명타','passives',4,'발동 확률'],
 power:['마력','passives',5,'모든 공격 피해'],
 speed:['이동','passives',6,'이동 속도'],
 pull:['흡인','passives',7,'별·각인전 수집 반경']
};
function passiveRate(id){return game.upgrade[id]*passiveStep[id]/100}
function weaponIntervalScale(){return (1-passiveRate('haste'))*game.tempo}
function attackDamage(power){return power*game.power*(1+passiveRate('power'))}
function criticalChance(){return passiveRate('crit')+game.gear.ring/100}
function movementScale(){
 const slowed=game.t<game.slowUntil||warpRemaining(game)>0;
 return (1+(game.kit.speed||0)+passiveRate('speed')+game.gear.shoes/100)*(slowed?.7:game.district.art===9&&inClockShadow(game)?.82:1);
}
// Each pair of ranks guarantees one extra hit. Roll only at the fractional limit.
function canPierce(extra){
 const ranks=game.upgrade.pierce;
 return 2*extra<=ranks||2*extra===ranks+1&&rand()<.5;
}
// Each evolution stores its name, effect and zero-based tile in its atlas.
const weaponBook={
 gear:['산탄포','firearm',0,'전방에 부채꼴로 산탄 발사',{
   pierce:['파쇄포','관통 +2회 · 첫 명중 시 파편 발사',0],
   haste:['개틀링 캐논','발사각 축소 · 연사 속도 약 3배',5]}],
 glass:['유리 조각','abilities',0,'적 사이를 튕기는 유리 파편',{
   pierce:['연쇄 파편','튕김 +4회 · 다음 표적 탐색 거리 증가',10],
   crit:['집광 파편','강적 집중 사격 · 첫 타격 피해 2.4배',15]}],
 thread:['가위 베기','cutting',0,'양쪽 가윗날을 맞물려 전방 140° 베기',{
   haste:['쌍날 베기','전방위 연속 베기 · 명중 시 공격 간격 −5% (최대 8중첩)',20],
   power:['일격 재단','베기 거리 +35% · 피해 2배',25]}],
 spore:['가시 씨앗','abilities',12,'씨눈 3개가 쌓이면 연쇄 폭발',{
   area:['번지는 씨눈','씨앗 분산 범위와 폭발 반경 증가',13],
   power:['깊은 뿌리','한 번에 씨눈 2개 · 직격 피해 2배',18]}],
 cutter:['볼트커터','starters',0,'전방 물기와 둔화 · 일반 적 접촉 피해 35% 감소',{
   haste:['그라인더','주변을 빠르게 갈아 적이 받는 피해 +20%',4],
   power:['전기톱','전방을 연속으로 베며 출혈 부여',8]}],
 focus:['집광탄','starters',1,'연속 명중 시 강해지는 빔 · 처치 시 다음 발사 간격 −25%',{
   area:['프리즘 확산광선','부채꼴로 갈라지는 관통 광선 5줄기',5],
   power:['집광 레이저','같은 적을 계속 비추면 강해지는 관통 광선',9]}],
 rend:['천 가르기','starters',2,'적 무리를 큰 가위로 두 번 자르기',{
   area:['핑킹가위','넓은 범위를 톱니로 잘라 출혈 부여',6],
   haste:['연속 재단','적 무리를 따라가며 연속으로 5회 재단',10]}],
 tea:['끓는 찻물','starters',3,'뜨거운 찻물을 끼얹고 씨눈 적중 시 회복',{
   pull:['증기다관폭발','다관으로 적을 끌어모은 뒤 폭발',7],
   power:['압력 증류기','고압 증기를 길게 뿜어 적을 밀어냄',11]}],
 turret:['자동포탑','automation',4,'근처 적 자동 사격',{
   duration:['요새','포탑 성장 시 발사 수 증가 · 주변 적 둔화',1],
   haste:['군집 드론','드론 2기가 마녀를 따라다니며 연사',6]}],
 artillery:['다연장 포격','firearm',8,'적이 밀집한 곳에 포격',{
   area:['융단폭격','화면을 가로지르는 연속 폭격',2],
   crit:['궤도포','가장 강한 적을 추적해 집중 포격',7]}],
 storm:['유리 폭풍','abilities',1,'주변을 도는 유리날',{
   pull:['수정 소용돌이','회전 반경 증가 · 범위 내 적 둔화',11],
   haste:['광속 유리날','화면 가장자리에서 무작위로 튕기며 적을 관통',16]}],
 lens:['등대 렌즈','abilities',2,'회전 광선으로 주변 공격',{
   area:['쌍둥이 등대','양방향으로 회전 광선 발사',12],
   power:['태양 렌즈','광선 폭 증가 · 연속 타격',17]}],
 boomerang:['부메랑 가위','abilities',6,'투척·회수 시 각각 1회 타격',{
   area:['넓은 재단','가위 +3개 · 투척 각도 확대',21],
   speed:['겹쳐 베기','한곳에 집중 투척 · 회수 시 피해 3배',26]}],
 shear:['큰가위 베기','abilities',7,'큰 가위를 닫아 앞쪽의 적을 베고 밀어내기',{
   area:['원형 재단','전방위 베기 · 밀쳐내는 거리 증가',22],
   haste:['마름질','큰 가위가 화면을 왕복하며 적을 최대 2회 베기',27]}],
 needle:['재봉틀 박음질','abilities',8,'적 사이를 누비며 박음질 · 근처 약해진 적 우선',{
   pierce:['금실 자수','적 무리를 따라 쉬지 않고 지그재그로 박음질',23],
   crit:['심장 꿰기','강적을 가로질러 왕복 · 일반 2.6배, 보스·정예 3.6배',28]}],
 snare:['가시 올가미','abilities',13,'적을 묶고 씨눈 1개 부여',{
   duration:['가시 감옥','가시밭에 들어온 적도 속박',24],
   pull:['뿌리 덫','주변 적을 중심으로 끌어당겨 속박',29]}],
 flask:['극약 플라스크','abilities',14,'독병 폭발 · 씨눈 +1',{
   duration:['맹독 안개','폭발 지점에 독안개 생성 · 지속 피해',14],
   power:['과포화 용액','씨눈 3개를 한 번에 심어 즉시 폭발',19]}],
 coil:['낙뢰 코일','automation',2,'가까운 적부터 연쇄 감전',{
   speed:['섬광 질주','감전 횟수 2배 · 감전된 적 둔화',3],
   crit:['천벌','가장 강한 적에게 낙뢰 3회',8]}],
 mine:['화약통','firearm',1,'적이 닿으면 폭발',{
   pull:['진공 폭탄','폭발 직전 주변 적을 끌어당김',4],
   speed:['불꽃 행진','설치 간격 단축 · 폭발 후 화염 지대 생성',9]}]
};
function skillTile(art,tile,cols=4){
 const size=art.naturalWidth/cols;
 const icon=document.createElement('canvas');icon.width=icon.height=size;
 icon.setAttribute('aria-hidden','true');
 paintTile(icon,art,tile%cols*size,Math.floor(tile/cols)*size,size);
 return icon;
}
function skillIcon(id,path=game?.evolved[id]){
 const [,sheet,base,,paths]=weaponBook[id]||passiveBook[id];
 const evolution=paths?.[path];
 if(!evolution)return skillTile(img[sheet],base);
 const icon=sheet==='starters'?skillTile(img.starters,evolution[2]):skillTile(img.evolutions,evolution[2],5);
 icon.className='evolutionIcon';
 return icon;
}
function loadout(primary){
 const upgrade=Object.fromEntries([...Object.keys(weaponBook),...Object.keys(passiveBook)].map(id=>[id,0]));
 upgrade[primary]=1;
 upgrade.survival=1;
 return {primary,upgrade,weapons:[primary],passives:[],evolved:{},evolutionGains:[],area:1,duration:1,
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
// Only the live HUD has timers. Menus reuse the same icons without the sweep.
const weaponTimers=new Map();
function cooldownRing(){
 const timer=document.createElement('i');
 timer.className='cooldown';timer.hidden=true;timer.setAttribute('aria-hidden','true');
 return timer;
}
function drawSlots(row,inspect){
 const g=game;
 const live=row.id==='slots';
 if(live)weaponTimers.clear();
 row.replaceChildren();
 for(const [list,cap,type] of [[g.weapons,WEAPON_SLOTS,'weapon'],[g.passives,PASSIVE_SLOTS,'passive']]){
   const group=document.createElement('div');group.className=type;
   for(let i=0;i<cap;i++){
     const id=list[i],slot=document.createElement('div');
     slot.className='slot';
     let label=(type==='weapon'?'무기':'패시브')+' 빈칸';
     if(id){
       const evolved=g.evolved[id],ready=type==='weapon'&&readyPaths(id).length;
       slot.dataset.id=id;
       if(evolved)slot.classList.add('evolved');
       if(id==='thread'&&evolved==='haste')slot.classList.add('dual');
       else if(ready)slot.classList.add('ready');
       const rank=document.createElement('b');rank.textContent=evolved?'':g.upgrade[id];
       slot.append(skillIcon(id),rank);
       if(live&&type==='weapon'){
         const timer=cooldownRing();
         rank.before(timer);weaponTimers.set(id,timer);
       }
       label=skillName(id)+(evolved?' 진화 완료':' '+g.upgrade[id]+'레벨')+(ready?' · 상자에서 진화 가능':'');
       const piece=profile.campaign.sockets[id];
       if(piece){
         slot.dataset.piece=namePieces[piece].rank;
         label+=' · '+pieceText(piece);
       }
     }
     if(id&&inspect){
       const b=press(group,'inspectSlot','',()=>inspect(id,b));
       b.title=label;b.setAttribute('aria-label',label+' 상세');
       b.setAttribute('aria-pressed','false');b.setAttribute('aria-controls','skillDetails');
       b.append(slot);
     }else{
       slot.title=label;slot.setAttribute('role','img');slot.setAttribute('aria-label',label);
       group.append(slot);
     }
   }
   row.append(group);
 }
 if(live)updateWeaponTimers(g);
}
function updateRing(el,left,period){
 const hide=!(left>0&&period>0);
 if(el.hidden!==hide)el.hidden=hide;
 if(hide)return;
 const elapsed=Math.min(99,Math.max(0,Math.floor(100*(1-left/period))));
 if(elapsed!==el.elapsed){
   el.style.setProperty('--elapsed',elapsed+'%');
   el.elapsed=elapsed;
 }
}
function updateWeaponTimers(g){
 for(const [id,timer] of weaponTimers){
   let left=id===g.primary?g.fire:g.clocks[id],period=g.intervals[id];
   // The lens is continuous. Follow the rotating beam, not its hit-test loop.
   if(id==='lens'&&g.beamLength){
     period=g.evolved.lens==='area'?PI:TAU;
     left=period-g.sweep%period;
   }else if(id==='turret'&&g.evolved.turret==='haste'){
     // Permanent drones have no redeployment timer.
     const gun=g.guns.find(o=>o.drone&&o.interval&&o.fire>0);
     left=gun?.fire;period=gun?.interval;
   }
   const rapid=id==='lens'||period<.35;
   if(timer.rapid!==rapid){
     timer.classList.toggle('rapid',rapid);
     timer.rapid=rapid;
   }
   updateRing(timer,g.victory?0:left,period);
 }
}
function kitSummary(inspect){
 const row=document.createElement('div');row.className='slots';drawSlots(row,inspect);
 $('summary').prepend(row);
}

// The summary shows shared bonuses. Socket and evolution modifiers belong to the
// weapon that uses them, and the basic attack interval includes that weapon's own haste.
function statValue(n){return Math.round(n*100)/100}
function seconds(n){return Math.round(n*1000)/1000+'초'}
function bonus(n){return (n>=0?'+':'')+statValue(n*100)+'%'}
function statLine(parent,cls,values){
 const line=ui(parent,'div','statLine '+cls);
 for(const [name,value] of values)ui(ui(line,'span','',name),'b','',value);
}
function showBattleStats(sheet,g){
 statLine(sheet,'battleStats',[
   ['피해 증가',bonus(attackDamage(1)-1)],['기본기 간격',seconds(basicInterval(g))],
   ['치명타 확률',statValue(criticalChance()*100)+'%'],['피해 감소',statValue(g.guard*100)+'%']
 ]);
}
function weaponDetails(id){
 const g=game,path=g.evolved[id],mod=g.mods[id],[size,base]=weaponStats(id,g.upgrade[id]);
 const power=attackDamage(base*mod.power*hitFactor(id,path));
 const damage=id==='glass'&&path==='crit'?'첫 타격':id==='needle'&&path==='crit'?'일반 피해':
   id==='spore'?'직격 피해':id==='boomerang'?'투척 피해':'타격 피해';
 let delay=id===g.primary?basicInterval(g):skillInterval(id),timing='사용 간격';
 let count=size+mod.count,measure='발사 수',unit='발';
 const radius=size*(1+passiveRate('area'))*mod.area;
 switch(id){
   case 'cutter':case 'focus':case 'rend':case 'tea':
     measure=id==='rend'||id==='tea'&&path==='pull'?'반경':'사거리';
     count=starterReach(g);unit='';break;
   case 'gear':if(path==='haste')count=5+mod.count;break;
   case 'thread':measure='베기 거리';count=radius*(path==='power'?1.35:1);unit='';break;
   case 'boomerang':if(path==='area')count+=3;break;
   case 'artillery':if(path==='area')count=Math.max(9,size)+mod.count;break;
   case 'turret':
     timing='사격 간격';delay=turretInterval(g,path==='haste');
     measure=path==='duration'?'초기 탄수':path==='haste'?'드론당 탄수':'포탑당 탄수';break;
   case 'coil':
     count=(path==='crit'?3:path==='speed'?size*2:size)+mod.count;
     measure=path==='crit'?'낙뢰':'최대 감전';unit='회';break;
   case 'lens':
     timing='재타격 간격';delay=lensHitInterval(g);measure='광선 길이';count=radius;unit='';break;
   case 'needle':
     if(path==='pierce')return [[damage,statValue(power)],['박음 간격',seconds(embroideryPeriod())],['재사용 대기','없음']];
     measure='박음 횟수';unit='회';break;
   case 'storm':
     if(path==='haste'){
       timing='재타격 간격';measure='유리날 수';count=stormCount(g.upgrade.storm);unit='개';
     }else{measure='반경';unit='';count=radius*(path==='pull'?1.52:1)}
     break;
   case 'shear':
     if(path==='haste')return [[damage,statValue(power)],['베기 폭',statValue(tailorRadius(radius)*2)],['왕복 간격',seconds(delay)]];
     measure='반경';unit='';count=radius;break;
   case 'mine':case 'flask':case 'snare':
     measure='반경';unit='';
     count=radius*(id==='snare'&&path==='pull'?1.65:1);break;
 }
 return [[damage,statValue(power)],[measure,statValue(count)+unit],[timing,seconds(delay)]];
}
function showSkillDetails(host,id,back){
 const g=game,n=g.upgrade[id],path=g.evolved[id],weapon=weaponBook[id];
 const head=ui(host,'div','skillHeading');
 head.append(skillIcon(id));
 ui(head,'b','',skillName(id));
 ui(head,'strong','',path?'진화':'Lv.'+n);
 press(head,'backToRecord','‹ 현황',back).setAttribute('aria-label','전투 현황으로 돌아가기');
 const effect=ui(host,'div','skillEffect');
 if(weapon){
   effect.textContent=path?weapon[4][path][1]:weapon[3];
   if(id==='thread'&&path==='haste')effect.textContent='전방위 연속 베기 · 가속 '+g.sewing.stacks+'/8중첩';
   const piece=profile.campaign.sockets[id];
   if(piece)ui(effect,'span','socketEffect',pieceText(piece));
   statLine(host,'weaponStats',weaponDetails(id));
 }else{
   effect.classList.add('passiveEffect');
   effect.textContent=passiveBook[id][3];
   ui(effect,'strong','',passiveAmount(id,n));
   if(id==='crit')effect.append('치명타 피해 2배');
 }
 statLine(host,'extraStats',[
   ['이동 속도',bonus(movementScale()-1)],['공격 범위',bonus(passiveRate('area'))],
   ['지속 시간',bonus(passiveRate('duration'))],['수집 반경','+'+g.pull]
 ]);
}
function selectGuideTab(tab){
 for(const button of $('guideTabs').children){
   const active=button===tab;
   button.setAttribute('aria-selected',active);
   button.tabIndex=active?0:-1;
   $(button.getAttribute('aria-controls')).hidden=!active;
 }
}
function guidePage(id,rule,source){
 const page=$(id);
 page.replaceChildren();
 const line=ui(page,'p','guideRule',rule);
 if(source)ui(line,'span','',source);
 const list=ui(page,'div','guideList');
 list.tabIndex=0;
 list.setAttribute('aria-label',$(page.getAttribute('aria-labelledby')).textContent);
 return list;
}
function guideBlocked(id){
 const g=game,full=weaponBook[id]?g.weapons.length>=WEAPON_SLOTS:g.passives.length>=PASSIVE_SLOTS;
 return !g.upgrade[id]&&(g.excluded.has(id)||full);
}
function guideRank(id,offers){
 const g=game;
 if(g.upgrade[id])return 'Lv.'+g.upgrade[id]+(offers.has(id)?' → '+(g.upgrade[id]+1):'');
 if(g.excluded.has(id))return '제외';
 if(guideBlocked(id))return '빈칸 없음';
 return offers.has(id)?'신규 후보':'';
}
// A single pick must satisfy both requirements. Two offers cannot be combined.
function unlocksRoute(w,p,pick){
 const levels=game.upgrade;
 return pick===w?levels[w]+1===WEAPON_MAX&&levels[p]>=REQUIRED_RANK:
   pick===p&&levels[w]===WEAPON_MAX&&levels[p]+1===REQUIRED_RANK;
}
function guideState(w,p,offers){
 if(game.evolved[w])return game.evolved[w]===p?'complete':'alternate';
 if(guideBlocked(w)||guideBlocked(p))return 'blocked';
 if(readyPaths(w).includes(p))return 'ready';
 if((offers.has(w)&&unlocksRoute(w,p,w))||(offers.has(p)&&unlocksRoute(w,p,p)))return 'next';
 return 'pending';
}
function guideRoute(card,w,p,partner,offers,state){
 const [name,desc]=weaponBook[w][4][p];
 const rank=state==='alternate'&&partner===w?'다른 진화':guideRank(partner,offers);
 const row=ui(card,'details','guideRoute '+state);
 row.dataset.recipe=w+'-'+p;
 if(state==='alternate'||state==='blocked')row.classList.add('unavailable');
 const line=ui(row,'summary');
 const source=ui(line,'span','guideSource');
 source.append(skillIcon(partner,null));
 ui(source,'span','',(weaponBook[partner]||passiveBook[partner])[0]);
 if(rank)ui(source,'small','',rank);
 ui(line,'i','guideArrow').setAttribute('aria-hidden','true');
 const result=ui(line,'strong');
 result.append(skillIcon(w,p));
 ui(result,'span','',name);
 const status={ready:'진화 가능',complete:'진화 완료',next:'선택 시 해금'}[state];
 if(status){
   const note=ui(result,'small','',status);
   if(state!=='next'){
     const mark=ui(note,'i',state==='complete'?'guideCheck':'unlockStar');
     mark.setAttribute('aria-hidden','true');
     note.prepend(mark);
   }
 }
 const effect=ui(row,'p','',desc);
 if(state==='pending'||state==='next'){
   const missing=[];
   if(game.upgrade[w]<WEAPON_MAX)missing.push(weaponBook[w][0]+' Lv.'+WEAPON_MAX);
   if(game.upgrade[p]<REQUIRED_RANK)missing.push(passiveBook[p][0]+' Lv.'+REQUIRED_RANK);
   ui(effect,'span','guideNeed',missing.join(' + ')+' 필요');
 }
 row.ontoggle=()=>{if(row.open)row.scrollIntoView({block:'nearest'})};
}
function guideHeader(card,id,offers){
 const g=game,offered=offers.has(id),weapon=weaponBook[id];
 const h=ui(card,'h3');
 const medal=ui(h,'span','guideMedal');
 medal.append(skillIcon(id,null));
 if(offered){
   card.classList.add('offered');
   ui(medal,'em','',g.upgrade[id]?'후보':'신규');
 }
 ui(h,'span','',(weapon||passiveBook[id])[0]);
 const rank=guideRank(id,offers);
 if(rank&&(!offered||g.upgrade[id])){
   const info=ui(h,'small','guideRank',rank);
   if(g.upgrade[id])rankMarks(info,g.upgrade[id],weapon?WEAPON_MAX:PASSIVE_MAX,offered);
   if(guideBlocked(id))info.classList.add('blocked');
 }
 if(weapon&&profile.campaign.sockets[id])h.insertAdjacentHTML('afterend',socketLine(id));
}
function showGuide(){
 const g=game;
 const offers=new Set([...$('options').querySelectorAll('[data-skill]')].map(b=>b.dataset.skill));
 const weapons=[...g.weapons,...Object.keys(weaponBook).filter(w=>!weaponOwner[w]&&!g.upgrade[w])];
 const passives=[...g.passives,...Object.keys(passiveBook).filter(p=>!g.upgrade[p])];
 // Both tabs show the same paths, grouped by different ingredients.
 const routes=weapons.flatMap(w=>Object.keys(weaponBook[w][4]).map(p=>({w,p,state:guideState(w,p,offers)})));
 const order={ready:0,next:1,complete:2,pending:3,blocked:4,alternate:5};
 routes.sort((a,b)=>order[a.state]-order[b.state]);
 const available=new Set(routes.filter(r=>r.state==='ready'||r.state==='next').flatMap(r=>[r.w,r.p]));
 const priority=id=>offers.has(id)?0:available.has(id)?1:g.upgrade[id]?2:guideBlocked(id)?4:3;
 const rule='무기 Lv.'+WEAPON_MAX+' + 패시브 Lv.'+REQUIRED_RANK;
 for(const [page,ids] of [['weaponGuide',weapons],['passiveGuide',passives]]){
   const list=guidePage(page,rule,'정예·중간 보스 상자');
   ids.sort((a,b)=>priority(a)-priority(b));
   for(const id of ids){
     const weapon=weaponBook[id];
     const card=ui(list,'section',weapon?'guideCard':'guideCard boon');
     card.dataset.skillId=id;
     guideHeader(card,id,offers);
     for(const {w,p,state} of routes){
       if(id===w||id===p)guideRoute(card,w,p,weapon?p:w,offers,state);
     }
   }
 }
 showComboGuide(guidePage('partnerGuide','둘 다 Lv.'+ALLY_MAX+' · '+comboInterval().toFixed(1)+'초마다 자동 공격'));
 const tabs=[...$('guideTabs').children];
 for(const tab of tabs)tab.onclick=()=>selectGuideTab(tab);
 $('guideTabs').onkeydown=e=>{
   const i=tabs.indexOf(e.target);
   const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();selectGuideTab(tabs[next]);tabs[next].focus();
 };
 selectGuideTab(!weapons.some(id=>offers.has(id))&&passives.some(id=>offers.has(id))?$('passivesTab'):$('weaponsTab'));
 $('guide').showModal();
}
function upgradeSkill(id){
 const g=game;
 if(id==='survival'){
   if(g.upgrade.survival<SURVIVAL_MAX)g.upgrade.survival++;
   updateSurvivalHud(g);
   return;
 }
 if(id==='heal'){healPlayer(35);sfx('heal');return}
 if(id==='coins'){bankCoins(8);sfx('coin');return}
 if(id.startsWith('ally-')){
   const p=g.team.find(p=>p.id===id.slice(5));
   if(p&&p.lv<ALLY_MAX){p.lv++;showTeam()}
   return;
 }
 const weapon=!!weaponBook[id],list=weapon?g.weapons:g.passives;
 if(weaponOwner[id]&&id!==g.primary)return;
 if(!g.upgrade[id]){
   if(list.length>=(weapon?WEAPON_SLOTS:PASSIVE_SLOTS))return;
   list.push(id);
 }
 if(g.upgrade[id]>=(weapon?WEAPON_MAX:PASSIVE_MAX))return;
 g.upgrade[id]++;
 if(id==='pull')g.pull+=passiveStep.pull;
 drawSlots($('slots'));
 if(weapon?readyPaths(id).length:g.upgrade[id]===REQUIRED_RANK&&g.weapons.some(w=>readyPaths(w).includes(id))){
   announce('상자 진화 가능');
 }
}
function availableSkills(){
 const g=game,ids=[];
 for(const [id,lv] of Object.entries(g.upgrade)){
   if(g.excluded.has(id))continue;
   if(id==='survival'){
     if(lv<SURVIVAL_MAX)ids.push(id);
   }else if(weaponBook[id]){
     if(lv?lv<WEAPON_MAX:!weaponOwner[id]&&g.weapons.length<WEAPON_SLOTS)ids.push(id);
   }else if(lv?lv<PASSIVE_MAX:g.passives.length<PASSIVE_SLOTS)ids.push(id);
 }
 for(const p of g.team)if(p.lv<ALLY_MAX)ids.push('ally-'+p.id);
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
function passiveAmount(id,n){
 if(id==='pierce'){
   const guaranteed=Math.floor(n/2);
   return (guaranteed?'+'+guaranteed+'회'+(n%2?' · ':' '):'')+(n%2?'50%로 +1회':'확정');
 }
 const sign=id==='haste'?'−':'+',unit=id==='pull'?'':id==='crit'?'%p':'%';
 return sign+n*passiveStep[id]+unit;
}
function describeCard(id){
 const g=game,n=g.upgrade[id]+1;
 if(id==='survival'){
   const skill=survivalBook[g.hero];
   const unit=g.hero==='gear'||g.hero==='glass'?'초':'%';
   const change=skill.amount(n-1)+unit+'\u00a0→\u00a0'+skill.amount(n);
   return [skill.name,'생존기',skill.describe(change).replace(' · ','\n'),survivalIcon(g.hero),n,SURVIVAL_MAX];
 }
 if(id.startsWith('ally-')){
   const p=g.team.find(o=>o.id===id.slice(5)),f=friends[p.id];
   const text={gear:'출격 간격 −0.35초 · 폭발 피해 +5',glass:'공격 반경 +6 · 타격 피해 +1',
     thread:'연사 간격 −0.13초 · 바늘 피해 +1',spore:'공격 반경 +6 · 타격 피해 +0.7'};
   return [f.skill,f.name,text[p.id],badge(p.id),p.lv+1,ALLY_MAX];
 }
 if(id==='heal')return ['긴급 수리','회복','체력 '+Math.ceil(g.hp)+' → '+Math.ceil(Math.min(g.hp+35,g.maxHP)),skillTile(img.repair,0,1)];
 if(id==='coins')return ['추가 수당','보상','각인전 +'+coinPayout(game,8),skillTile(img.coin,0,1)];
 const weapon=weaponBook[id],book=weapon||passiveBook[id];
 if(weapon)return [book[0],'무기',n>1?weaponUpgradeText(id,n):book[3],skillIcon(id),n,WEAPON_MAX];
 const effect=id==='pierce'?book[3]+' · '+passiveAmount(id,n):
   book[3]+' '+(n>1?passiveAmount(id,n-1)+' → ':'')+passiveAmount(id,n)+(id==='crit'?' · 피해 2배':'');
 return [book[0],'패시브',effect,skillIcon(id),n,PASSIVE_MAX];
}
function rankMarks(host,level,cap,preview=false){
 const marks=ui(host,'span','rankMarks');
 marks.setAttribute('aria-hidden','true');
 for(let i=1;i<=cap;i++)ui(marks,'i',i<=level?'owned':preview&&i===level+1?'next':'');
}
function offerRank(body,rank,cap){
 const line=ui(body,'span','offerRank');
 body.querySelector('small').before(line);
 if(rank===1){
   line.classList.add('fresh');
   line.textContent='신규';
   return;
 }
 rankMarks(line,rank-1,cap,true);
 line.append(rank+'/'+cap);
 line.setAttribute('role','img');
 line.setAttribute('aria-label',(rank-1)+'레벨에서 '+rank+'레벨로 강화, 최대 '+cap+'레벨');
}
function highlightGain(effect){
 // A comparison highlights the new value only. Standalone changes show every delta.
 const text=effect.textContent;
 const parts=text.includes('→')
   ? text.split(/(→\s*[+−]?\d+(?:\.\d+)?(?:%p?|초|회)?)/)
   : text.split(/([+−]\d+(?:\.\d+)?(?:%p?|초|회)?)/);
 if(parts.length===1)return;
 effect.replaceChildren();
 parts.forEach((part,i)=>{
   if(i%2)ui(effect,'strong','',part);
   else effect.append(part);
 });
}
// A weapon previews its matching passives. A passive previews the weapons in this run.
function upgradeHint(id){
 const g=game;
 if(id.startsWith('ally-')){
   const pair=pairSkill(g.team);
   if(!pair)return;
   const left=g.team.reduce((n,p)=>n+ALLY_MAX-p.lv,0)-1;
   return {ready:!left,pair,text:pair.name+(left?' · '+left+'단계 남음':' · 연계기 해금')};
 }
 const weapon=weaponBook[id];
 let partners;
 if(weapon&&!g.evolved[id]){
   partners=g.passives.filter(p=>weapon[4][p]);
   if(!partners.length&&g.passives.length<PASSIVE_SLOTS){
     partners=Object.keys(weapon[4]).filter(p=>!g.excluded.has(p));
   }
 }else if(passiveBook[id]){
   partners=g.weapons.filter(w=>!g.evolved[w]&&weaponBook[w][4][id]);
 }else return;
 if(!partners.length)return;
 partners.sort((a,b)=>g.upgrade[b]-g.upgrade[a]);
 const routes=partners.map(partner=>{
   const [w,p]=weapon?[id,partner]:[partner,id];
   const ready=unlocksRoute(w,p,id);
   return {partner,ready,weapon:w,passive:p};
 });
 return {routes,ready:routes.some(row=>row.ready)};
}
function noteChoice(card,hint){
 if(!hint)return;
 card.classList.toggle('unlocks',!!hint.ready);
 if(!hint.routes){
   const link=ui(card,'span',hint.ready?'pathHint unlock':'pathHint',hint.text);
   link.prepend(comboIcon(hint.pair));
   return;
 }
 const group=ui(card,'span','evolutionRoutes');
 for(const {partner,weapon,passive,ready} of hint.routes){
   const line=ui(group,'span',ready?'recipe unlock':'recipe');
   line.append(skillIcon(partner,null),skillName(partner));
   ui(line,'span','routeArrow',' → ');
   line.append(skillIcon(weapon,passive));
   ui(line,'strong','',weaponBook[weapon][4][passive][0]);
   if(ready){
     const star=ui(line,'i','unlockStar');
     star.setAttribute('role','img');
     star.setAttribute('aria-label','상자 진화 해금');
   }
 }
}
function action(text,fn,disabled=false){
 // Wait for the complete click before replacing the action bar or opening the guide.
 // On touch, changing it on pointerup can send the same tap to the next button.
 return press($('actions'),'action',text,fn,disabled);
}
function showOffers(ids,excluding=false){
 const g=game;
 modal('level','Lv.'+g.level,excluding?'기술 제외':'강화 선택');
 $('overlay').classList.add('draft','offers');
 if(excluding){
   $('overlay').classList.add('excluding');
   $('summary').textContent='선택한 기술은 이번 전투에서 나오지 않습니다.';
 }
 kitSummary();
 const pool=availableSkills(),rest=pool.filter(id=>!ids.includes(id));
 for(const id of ids){
   const fresh=g.upgrade[id]===0;
   const [name,kind,description,icon,rank,cap]=describeCard(id);
   const card=choice(name,kind,description,icon,()=>{
     if(excluding){
       if(!fresh||!rest.length||!g.banishes)return;
       g.excluded.add(id);g.banishes--;
       showOffers(ids.map(x=>x===id?rollSkills(rest,[],1)[0]:x));return;
     }
     upgradeSkill(id);resume();refresh();
   });
   card.dataset.skill=id;
   const body=card.querySelector('span');
   body.className='offerInfo';
   const ribbon=body.querySelector('em');
   ribbon.className='offerKind';
   body.before(ribbon);
   if(rank)offerRank(body,rank,cap);
   highlightGain(body.querySelector('small'));
   if(weaponBook[id])card.classList.add('arm');
   if(passiveBook[id])card.classList.add('boon');
   if(id==='survival')card.classList.add('survival');
   if(id.startsWith('ally-'))card.classList.add('ally');
   if(!excluding)noteChoice(card,upgradeHint(id));
   card.disabled=excluding&&!fresh;
 }
 if(excluding){action('취소',()=>showOffers(ids));return}
 action('재추첨 '+g.rerolls,()=>{
   if(g.rerolls&&rest.length){g.rerolls--;showOffers(rollSkills(pool,ids))}
 },!g.rerolls||!rest.length);
 action('진화 도감',showGuide);
 if(profile.banish)action('제외 '+g.banishes,()=>showOffers(ids,true),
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
 if(!opts.length){g.evolutionGains.length=0;resume();refresh();return}
 modal('level','Lv.'+g.level,'무기 진화');
 $('overlay').classList.add('draft','ascend');kitSummary();
 if(g.evolutionGains.length){
   // A weapon can offer two paths but only evolve once. Show all remaining gains on the last pick.
   const count=opts.every(o=>o.id===opts[0].id)?g.evolutionGains.length:1;
   for(const gain of g.evolutionGains.slice(0,count))showChestReward(ui($('summary'),'div','chestGain'),gain);
   g.treasureUntil=0;
 }
 for(const {id,passive} of opts.slice(page*3,page*3+3)){
   const [name,text]=weaponBook[id][4][passive];
   const b=choice(name,'',text,skillIcon(id,passive),()=>{
     g.evolved[id]=passive;g.evolutionGains.shift();
     if(id==='needle')g.machine=null;
     if(id==='shear')g.shear=null;
     if(id===g.primary)g.fire=0;else g.clocks[id]=0;
     drawSlots($('slots'));market?.cue(g,'level');sfx(id==='lens'&&passive==='power'?'sun':'evolve');
     if(g.evolutionBoxes){offerEvolution();return}
     resume();announce('✦ '+name);refresh();
   });
   b.dataset.evolve=id+'-'+passive;
   const recipe=ui(b.querySelector('span'),'span','recipe');
   recipe.append(skillIcon(id),skillName(id),' + ',skillIcon(passive),skillName(passive));
 }
 if(opts.length>3)action('다음 '+(page+1)+' / '+Math.ceil(opts.length/3),()=>offerEvolution((page+1)%Math.ceil(opts.length/3)));
}
