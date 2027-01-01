'use strict';
const offices={
 kang:['강미경 주무관','출동 준비','출동'],
 porta:['포르타','습득물 창구','뽑기'],
 bag:['','장비 가방','장비 가방'],
 kalla:['칼라','장비 공방','장비 강화'],
 ella:['엘라','이름조각 공명','이름조각'],
 mare:['마레','영구 각인','영구 각인']
};
const rankColors=['#d7e5df','#8bbdff','#ffe180','#ff9c58'];
const crystalColors=['#e5c599','#ff9055','#69dbff'];
const gradeInk=['#4d564e','#265888','#815512','#a3331a'];
const pieceInk=['#654529','#a53714','#175d87'];
function ui(parent,tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 parent.append(node);
 return node;
}
function press(parent,cls,text,act,disabled=false){
 const b=ui(parent,'button',cls,text);
 b.disabled=disabled;b.onclick=act;
 return b;
}
function pieceText(id){return namePieces[id].name+' · '+pieceEffect(id).label}
function socketLine(skill){
 const id=profile.campaign.sockets[skill];
 return id?'<small class="inscription">'+pieceText(id)+'</small>':'';
}
function stockIcon(parent,value,showLevel=true){
 const piece=typeof value==='string',entry=piece?namePieces[value]:equipBases[value.base];
 const tile=entry.tile,rank=piece?entry.rank:value.rank;
 const icon=ui(parent,'span','lootIcon');
 icon.style.setProperty('--quality',(piece?crystalColors:rankColors)[rank]);
 const c=ui(icon,'canvas');c.width=c.height=96;
 paintTile(c,img.stock,tile%16*96,Math.floor(tile/16)*96,96);
 if(showLevel&&!piece&&value.lv)ui(icon,'small','','Lv.'+value.lv);
 icon.setAttribute('aria-hidden','true');
 return icon;
}
function lootRow(parent,value,act,right=''){
 const piece=typeof value==='string',entry=piece?namePieces[value]:equipBases[value.base];
 const row=act?press(parent,'lootRow','',act):ui(parent,'div','lootRow');
 stockIcon(row,value);
 const info=ui(row,'span','lootInfo');
 const tag=piece?pieceRanks[entry.rank]:equipRanks[value.rank];
 const grade=ui(info,'em','',tag);
 grade.style.color=(piece?pieceInk:gradeInk)[piece?entry.rank:value.rank];
 ui(info,'b','',entry.name);
 const detail=ui(info,'small');
 if(!piece)ui(detail,'span','lootSlot',equipSlots[entry.slot]+' · ');
 detail.append(piece?pieceEffect(value).label:gearLabel(value));
 if(right)ui(row,'strong','',right);
 row.setAttribute('aria-label',tag+' '+entry.name+' '+detail.textContent+' '+right);
 return row;
}
function initOffice(){
 $('leaveOffice').onclick=home;
 const links={kang:()=>briefing(),porta:()=>drawDesk(),bag:openBag,kalla:()=>workbench(),ella:()=>resonance(),mare:()=>shop()};
 for(const [id,open] of Object.entries(links)){
   const b=press($('counters'),'',offices[id][2],open);
   b.dataset.staff=id;
   if(id==='kang')b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"><path d="M3 8l9-4 9 4 8-4v20l-8 4-9-4-9 4zM12 4v7m0 9v4m9-16v3m0 10v7"/><path d="M23 10l-5 8-8 4 5-8z" fill="currentColor"/></svg>');
 }
 for(const [buttonId,id] of [['drawShop','porta'],['equipmentBag','bag'],['workshop','kalla'],['inscribe','ella'],['forge','mare']]){
   const b=$(buttonId);
   b.onclick=links[id];b.disabled=false;
 }
}
function showClerk(id,portrait=id){
 const current=$('staff').querySelector('img');
 if(current?.src===img[portrait].src)return;
 current?.remove();
 const face=img[portrait].cloneNode();
 face.alt=id!=='mare'?offices[id][0]:portrait==='stamp'?'도장을 찍는 마레':'커피를 든 마레';
 $('staff').prepend(face);
}
function openOffice(id,line){
 const entering=state!=='office'||$('office').dataset.staff!==id;
 if(state!=='office'){game=null;switchTo('office')}
 $('office').dataset.staff=id;
 const [name,title]=offices[id];
 $('officeTitle').textContent=title;
 $('autoEquip')?.remove();
 $('balance').textContent=profile.coins;
 $('staff').hidden=!name;
 if(entering)soundtrack.greet(name?id:selected);
 if(name){
   showClerk(id);$('staffName').textContent=name;
 }
 $('speech').textContent=line;
 for(const b of $('counters').children)b.setAttribute('aria-pressed',b.dataset.staff===id);
 $('officeScroll').scrollTop=0;
 const desk=$('desk');desk.replaceChildren();
 if(!saved)ui(desk,'p','notice','저장 불가 · 이 창에서만 유지');
 return desk;
}
function crew(desk,change){
 const row=ui(desk,'div','crew');
 for(const [id,f] of Object.entries(friends)){
   const b=press(row,'',f.name,()=>{
     selected=id;change(id);soundtrack.greet(id);
   });
   b.dataset.witch=id;
   b.prepend(badge(id));b.setAttribute('aria-pressed',id===selected);
 }
 return row;
}
// One line per weapon in the two side-by-side tabs.
const starterHints={
 gear:'부채꼴 사격',cutter:'근접 타격 · 둔화',
 glass:'적 사이로 튕김',focus:'같은 적 연타 강화',
 thread:'근접 부채꼴 베기',rend:'원거리 2연속 베기',
 spore:'씨눈 3개로 폭발',tea:'씨눈 적중 시 회복'
};
function starterPicker(desk){
 const group=ui(desk,'div','starterPicker');
 group.setAttribute('role','group');group.setAttribute('aria-label','시작 무기 선택');
 const paths=ui(group,'div','starterPaths arm');
 paths.setAttribute('aria-live','polite');paths.setAttribute('aria-atomic','true');
 function select(id){
   profile.campaign.starters[selected]=id;
   saveProfile();sfx('select');update();
 }
 const buttons=starterPair(selected).map(()=>{
   const b=press(group,'','',()=>select(b.dataset.starter));
   paths.before(b);
   return b;
 });
 function update(){
   const weapon=chosenWeapon(selected);
   starterPair(selected).forEach((id,i)=>{
     const b=buttons[i],book=weaponBook[id];
     if(b.dataset.starter!==id){
       b.dataset.starter=id;
       b.replaceChildren(skillIcon(id,null));
       const text=ui(b,'span');
       ui(text,'b','',book[0]);ui(text,'small','',starterHints[id]);
       b.title=book[3]+' · '+Object.entries(book[4]).map(([p,[name]])=>passiveBook[p][0]+' → '+name).join(' / ');
     }
     b.setAttribute('aria-pressed',id===weapon);
   });
   paths.replaceChildren();
   paths.setAttribute('aria-label',weaponBook[weapon][0]+' 진화 조합');
   for(const [passive,[name]] of Object.entries(weaponBook[weapon][4])){
     const item=ui(paths,'span','recipe');
     item.append(skillIcon(passive));
     ui(item,'b','',passiveBook[passive][0]);
     ui(item,'i','','→');
     item.append(skillIcon(weapon,passive),name);
     item.title=weaponBook[weapon][0]+' Lv.'+WEAPON_MAX+' + '+passiveBook[passive][0]+' Lv.'+REQUIRED_RANK+' → '+name;
   }
 }
 return update;
}
function modeNames(modes,hardLevel){
 return modes.map(id=>id==='hard'?'하드 '+hardLevel+'단계':challengeModes[id]).join(' · ');
}
function chooseModes(route,update){
 const c=profile.campaign,dialog=$('modeDialog');
 if(!c.clears[route]||route>unlocked()||dialog.open)return;
 const draft=new Set(validModes(c,route));
 const buttons=$('modeList').querySelectorAll('[data-mode]');
 let level=c.hardLevels[route];
 $('modeRoute').textContent=districts[route].name;
 function preview(){
   const d=combatDistrict(route,[...draft],0,level),boost=hardBoost(level);
   for(const b of buttons)b.setAttribute('aria-pressed',draft.has(b.dataset.mode));
   $('hardLevel').value=level;
   $('hardDown').disabled=level===1;
   $('hardUp').disabled=level===hardLevelMax;
   $('hardStats').textContent='적 체력 +'+boost.hp+'% · 피해 +'+boost.damage+'%\n일반 적 출현 빈도 +'+boost.rate+'%';
   $('modeCoins').textContent='각인전 +'+d.coinBonus+'%';
   const list=$('modeOdds');
   list.replaceChildren();
   d.prizeOdds.forEach((chance,i)=>{
     const entry=ui(list,'span','',equipRanks[i]);
     entry.style.color=rankColors[i];
     ui(entry,'b','',chance+'%');
   });
 }
 function changeLevel(delta){
   level+=delta;draft.add('hard');sfx('select');preview();
 }
 $('hardDown').onclick=()=>changeLevel(-1);
 $('hardUp').onclick=()=>changeLevel(1);
 for(const b of buttons)b.onclick=()=>{
   const id=b.dataset.mode;
   if(draft.has(id))draft.delete(id);else draft.add(id);
   sfx('select');preview();
 };
 $('cancelModes').onclick=()=>dialog.close();
 $('applyModes').onclick=()=>{
   c.modes[route]=validModes(c,route,[...draft]);
   c.hardLevels[route]=level;
   saveProfile();dialog.close();update();sfx('select');
 };
 preview();dialog.showModal();dialog.scrollTop=0;
}
function briefing(i=profile.campaign.route){
 const c=profile.campaign,open=unlocked(),desk=openOffice('kang','');
 const stages=ui(desk,'div','stageRail');
 stages.setAttribute('role','group');stages.setAttribute('aria-label','출동 구역');
 districts.forEach((route,k)=>{
   const status=k>open?'잠김':c.clears[k]?'완료':'출동 가능';
   const b=press(stages,k>open?'locked':c.clears[k]?'done':'available',routeNumber(k),()=>selectDistrict(k));
   b.dataset.route=k;
   b.setAttribute('aria-label','제'+(k+1)+'구역 '+route.name+', '+status);
   ui(b,'small','',status);
 });
 const page=ui(desk,'div','briefSheet bookPage');
 page.setAttribute('aria-live','polite');page.setAttribute('aria-atomic','true');
 const area=ui(page,'div','route');
 const record=ui(area,'small');
 const name=ui(area,'h3');
 const rules=ui(area,'p');
 const modes=press(area,'modePicker','',()=>chooseModes(i,()=>selectDistrict(i)));
 modes.id='chooseModes';
 modes.setAttribute('aria-haspopup','dialog');
 modes.setAttribute('aria-controls','modeDialog');
 const stats=ui(page,'div','threat');
 const values=['적 체력','적 피해','출현 빈도'].map(label=>ui(ui(stats,'span','',label),'b'));
 const reward=ui(page,'div','reward');
 if(market)reward.append(market.chestArt('chest'));
 const words=ui(reward,'div');
 ui(words,'small','','클리어 보상');
 const gear=ui(words,'b'),bonus=ui(reward,'span','money');
 const party=crew(desk,()=>{
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   updateWeapon();updateDispatch();
 });
 party.setAttribute('role','group');party.setAttribute('aria-label','출동 마녀');
 const updateWeapon=starterPicker(desk);
 updateWeapon();
 const go=press(desk,'goldAction','',()=>{
   if(i>unlocked()||state!=='office'||!desk.contains(go))return;
   c.route=i;selectRosterHero();start();
 });
 go.id='dispatch';
 function updateDispatch(){
   const name=friends[selected].name;
   const line=districts[i].brief.replace('{이름}',name);
   if($('speech').textContent!==line)$('speech').textContent=line;
   go.disabled=i>open;
   go.textContent=go.disabled?districts[i-1].name+' 클리어 필요':name+' 출동';
 }
 // Keep the controls mounted so switching previews preserves focus and scroll position.
 function selectDistrict(index){
   i=index;
   const active=validModes(c,i),d=combatDistrict(i,active,0,c.hardLevels[i]);
   const names=modeNames(active,d.hardLevel);
   modes.disabled=!c.clears[i]||i>open;
   modes.classList.toggle('modified',!!active.length);
   modes.textContent=modes.disabled?'모드 잠김':active.length?'모드 '+active.length+'/3':'모드 선택';
   modes.title=modes.disabled?'이 구역을 클리어하면 모드가 열립니다':(names||'출동 모드 선택');
   modes.setAttribute('aria-label',modes.disabled?modes.title:'모드 선택'+(active.length?', '+names:''));
   rules.textContent=active.length?names:'제한 시간 '+LIMIT/60+'분　·　보스 '+bosses.length+'명';
   for(const b of stages.children)b.setAttribute('aria-pressed',Number(b.dataset.route)===i);
   const chosen=stages.children[i];
   if(stages.scrollWidth>stages.clientWidth){
     stages.scrollLeft+=chosen.getBoundingClientRect().left-stages.getBoundingClientRect().left-(stages.clientWidth-chosen.offsetWidth)/2;
   }
   area.dataset.district=i;
   setArtwork(area,'district-view',d.view);
   area.style.setProperty('--zone',d.tint);
   record.textContent='제'+(i+1)+'구역'+(d.bounds?(Number.isFinite(d.bounds.x)?' · 제한 구역':' · 좌우 무한'):'')+(c.clears[i]?'　·　클리어 '+c.clears[i]+'회':'');
   name.textContent=d.name;
   [d.hp,d.damage,d.rate].forEach((value,k)=>values[k].textContent=Math.round(value*100)+'%');
   gear.textContent=equipRanks[d.min]+' 이상 장비 1개';
   const payout=d.coins*(100+d.coinBonus)/100;
   bonus.hidden=!payout&&!active.length;
   bonus.textContent=payout?'+'+payout:'+'+d.coinBonus+'%';
   bonus.setAttribute('aria-label','각인전 '+bonus.textContent);
   updateDispatch();
 }
 selectDistrict(i);
}
function selectRosterHero(){
 // Keep the battle portrait in sync even after changing witches at a counter.
 $('playerFace').setAttribute('aria-label',friends[selected].name);
 $('playerFace').replaceChildren(badge(selected));
}
function showPrize(g){
 const item=g.prize,slot=equipBases[item.base].slot;
 const before=profile.campaign.bag.find(x=>x.who===g.hero&&equipBases[x.base].slot===slot);
 const row=lootRow($('summary'),item,null);
 row.classList.add('wonItem');
 row.removeAttribute('aria-label');
 const line=row.querySelector('.lootInfo small');
 line.setAttribute('role','status');
 const equip=press(row,'equipPrize','',()=>{
   if(state!=='end'||game!==g)return;
   // wear toggles an equipped item off, or replaces it with the old one.
   const undo=item.who===g.hero;
   if(!wear(undo&&before?before:item,g.hero))return;
   sfx('wear');update();
 });
 function update(){
   const on=item.who===g.hero;
   row.classList.toggle('equippedPrize',on);
   equip.textContent=on?'되돌리기':before?'교체':'장착';
   if(!before||on){
     line.textContent=(on?'착용 중':equipSlots[slot])+' · '+gearLabel(item);
   }else if(gearValue(item)===gearValue(before)){
     line.textContent=gearLabel(item)+' · 동일';
   }else{
     line.textContent=gearLabel(before)+' → ';
     const next=ui(line,'b','',gearAmount(item));
     if(gearValue(item)<gearValue(before))next.className='lower';
   }
 }
 update();
 if(g.route+1<districts.length){
   button('다음 구역 브리핑',()=>briefing(g.route+1));
 }
}
// Porta's lost-property counter. Previews never consume rolls or change the inventory.
function portaLine(kind,results){
 const witch=friends[selected].name;
 if(!results.length)return kind==='gear'?
   '어머, '+witch+' 아가씨~ 경계 틈새에서 건진 거야. 매개체는 네 손에 맞는 걸로 골라 뒀어.':
   '쉿, 들리지? 길 잃은 이름조각들이야. 엘라한테 데려가면 네 기술에 새겨 줄 거야~';
 if(kind==='gear'&&results.some(x=>x.rank===3))
   return '어머나, 고유 장비네~ 경계문을 종일 열어 둬도 좀처럼 안 보이던 녀석인데.';
 if(kind==='piece'&&results.some(id=>namePieces[id].rank===2))
   return '어쩐지 문틈이 파랗게 빛나더라니… 청염이었구나. 엘라가 보면 반가워하겠어~';
 if(results.length===5)return '하나, 둘… 다섯. 다들 길 한 번 안 잃고 네 가방까지 잘도 찾아갔네~';
 return kind==='gear'?'자, 가방에 넣어 뒀어. 칼라한테 가는 길? 으음… 저 문이 공방이었던가?':
   '아까부터 '+namePieces[results[0]].name+'이 달그락대더라니, 널 기다렸나 봐~';
}
function previousRollLine(kind,hero){
 if(kind==='piece')return '지난번에 뽑은 이름조각이야~ 엘라한테 가는 문, 열어 줄까?';
 if(hero!==selected)return '이건 지난번에 '+friends[hero].name+' 아가씨가 뽑은 거야~ 이번엔 '+friends[selected].name+' 아가씨 몫을 찾아볼까?';
 return '지난번에 뽑은 장비야~ 또 깜빡할까 봐 장부에 적어 뒀지.';
}
function drawResultRow(stage,kind,x,previous){
 const {bag,stock,sockets}=profile.campaign;
 if(kind==='piece'){
   const skill=!stock[x]&&Object.keys(sockets).find(id=>sockets[id]===x);
   if(previous&&!stock[x]&&!skill){
     const row=lootRow(stage,x,null,'합성에 사용');
     row.classList.add('spent');
     return;
   }
   lootRow(stage,x,()=>{
     if(weaponOwner[skill])selected=weaponOwner[skill];
     resonance(skill||chosenWeapon(selected),x);
   },skill?'장착 중 ›':'공명 ›');
   return;
 }
 const item=previous?bag.find(o=>o.uid===x.uid):x;
 if(item){
   lootRow(stage,x,()=>workbench(item),'공방 ›');
 }else{
   const row=lootRow(stage,x,null);
   row.querySelector('.lootInfo small').textContent='강화 재료로 사용';
   row.removeAttribute('aria-label');
   row.classList.add('spent');
 }
}
function drawDesk(kind=profile.campaign.draws.kind,results){
 const draws=profile.campaign.draws;
 const desk=openOffice('porta','');
 const tabs=ui(desk,'div','pair drawTabs');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','뽑기 종류');
 for(const [id,title] of [['gear','장비 뽑기'],['piece','이름조각 뽑기']]){
   const b=press(tabs,'',title,()=>{
     if(kind===id)return;
     kind=id;render();
   });
   b.dataset.kind=id;
 }
 const page=ui(desk,'div','drawPage bookPage');
 const stage=ui(page,'div','drawStage');
 const odds=ui(page,'div','odds');
 odds.setAttribute('role','group');odds.setAttribute('aria-label','등급별 획득 확률');
 const party=crew(desk,()=>render());
 party.setAttribute('role','group');party.setAttribute('aria-label','장비를 받을 마녀');
 const actions=ui(desk,'div','pair drawActions');
 for(const n of [1,5]){
   const b=press(actions,'',n+'회 뽑기',()=>{
     if(state!=='office'||!desk.contains(b))return;
     const rolls=recruit(kind,n);
     if(!rolls.length)return;
     wakeAudio();sfx(kind==='gear'?'drawGear':'drawPiece');
     render(rolls);
     stage.querySelector('button').focus({preventScroll:true});
   });
   b.dataset.roll=n;ui(b,'span','money');
 }
 const notice=ui(desk,'p','drawNotice');notice.setAttribute('role','status');
 function render(items){
   const gear=kind==='gear',price=gear?gearCost:pieceCost;
   const ranks=gear?equipRanks:pieceRanks;
   const previous=!items&&draws[kind].length>0;
   items??=draws[kind];
   if(previous&&draws.kind!==kind){draws.kind=kind;saveProfile()}
   $('speech').textContent=previous?previousRollLine(kind,draws.hero):portaLine(kind,items);
   $('balance').textContent=profile.coins;
   for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.kind===kind);
   party.hidden=!gear;
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   stage.replaceChildren();stage.scrollTop=0;
   page.dataset.view=items.length===5?'five':items.length?'single':'preview';
   if(items.length){
     stage.setAttribute('role','group');stage.setAttribute('aria-label',(previous?'지난 뽑기 ':'획득한 ')+(gear?'장비':'이름조각')+' '+items.length+'개');
     const rank=x=>gear?x.rank:namePieces[x].rank;
     for(const x of [...items].sort((a,b)=>rank(b)-rank(a))){
       drawResultRow(stage,kind,x,previous);
     }
   }else{
     stage.removeAttribute('role');stage.removeAttribute('aria-label');
     const medium={gear:'bp_shotgun',glass:'pattern_glass_shards',thread:'dress_pattern_dual',spore:'specimen_vine'};
     if(gear){
       for(const [base,rank] of [['clockwork_gauntlets',1],['dawn_wreath',3],[medium[selected],2]])stockIcon(stage,{base,rank});
     }else{
       for(const id of ['ro','kal','a'])stockIcon(stage,id);
     }
     ui(stage,'small','',gear?Object.keys(equipSlots).length+'부위 · 무작위 장비':Object.keys(namePieces).length+'음절 · 무작위 이름조각');
   }
   odds.replaceChildren();
   (gear?gearOdds:pieceOdds).forEach((chance,i)=>{
     const cell=ui(odds,'span','',ranks[i]);
     cell.style.color=(gear?gradeInk:pieceInk)[i];
     ui(cell,'b','',chance+'%');
   });
   for(const b of actions.children){
     const n=Number(b.dataset.roll),cost=n*price;
     b.disabled=profile.coins<cost;
     b.querySelector('.money').textContent=cost;
     b.setAttribute('aria-label',(gear?'장비':'이름조각')+' '+n+'회 뽑기, 각인전 '+cost+'개');
   }
   notice.hidden=profile.coins>=price;
   notice.textContent=notice.hidden?'':'각인전 '+(price-profile.coins)+'개 부족 · 야시장에서 획득';
 }
 render(results);
}

function kallaLine(item,slot,feeding,mat,count){
 if(feeding){
   if(!count)return '이런, 같이 녹일 게 없구먼. 같은 등급으로 하나만 더 가져와라!';
   if(mat)return '이 녀석을 녹이면 도로 못 꺼낸다! 자, 풀무를 좀 더 밟아 볼까?';
   return '같은 등급으로 딱 하나만 골라 봐라. 그놈을 녹여서 이 녀석을 벼려 주마!';
 }
 if(!item){
   if(slot)return count?'어디, 네 손에 맞는 놈부터 골라 봐라! 나머진 이 칼라가 손봐 주마.':
     '이 자린 비었구먼. 포르타한테 쓸 만한 게 들어왔나 물어 봐라!';
   return count||profile.campaign.bag.some(x=>x.who===selected)?
     '하하! 어서 와라, 꼬마 마녀! 마침 쇠 벼리기 딱 좋게 불이 올랐구먼!':
     '하하! 어서 와라, 꼬마 마녀! 포르타한테서 장비를 받아 오면 내가 손봐 주마!';
 }
 const owner=equipBases[item.base].owner;
 if(owner&&owner!==selected)return '이건 '+friends[owner].name+' 손에 맞춰 벼린 거다. 아무리 탐나도 주인이 따로 있지!';
 if(item.lv===gearLimit)return item.rank===equipRanks.length-1?
   '하하! 이만하면 내 망치도 쉴 때가 됐구먼. 더는 손댈 데가 없다!':
   '허, 벌써 '+gearLimit+'레벨이냐? 약속대로 승급은 이 칼라가 거저 해 주마!';
 if(item.who)return '제법 손에 익었나 보구먼! '+gearLimit+'레벨까지 벼리면 승급은 거저 해 주마!';
 return '어디 보자, 쇳결이 썩 괜찮구먼! 네 손에 맞게 한 번 더 벼려 볼까?';
}
function equipmentRack(desk,choose){
 const rack=ui(desk,'div','equipped');
 rack.setAttribute('role','group');rack.setAttribute('aria-label','착용 장비');
 const worn=key=>profile.campaign.bag.find(x=>x.who===selected&&equipBases[x.base].slot===key);
 for(const [key,label] of Object.entries(equipSlots)){
   const b=press(rack,'','',()=>choose(key));
   b.dataset.slot=key;
   ui(b,'small','',key==='medium'?'매개체':key==='head'?'머리':label);
 }
 function update(slot){
   let equipped=0;
   for(const b of rack.children){
     const key=b.dataset.slot,x=worn(key);
     if(x)equipped++;
     b.setAttribute('aria-pressed',key===slot);
     b.setAttribute('aria-label',equipSlots[key]+' · '+(x?equipBases[x.base].name+' '+gearLabel(x):'비어 있음'));
     const base=Object.keys(equipBases).find(id=>equipBases[id].slot===key);
     b.querySelector('.lootIcon')?.remove();
     const icon=stockIcon(b,x||{base,rank:0});
     icon.classList.toggle('vacant',!x);b.prepend(icon);
   }
   return equipped;
 }
 return {rack,worn,update};
}
// One catalogue for every witch. The workshop still owns all material consumption.
function openBag(){
 const bag=profile.campaign.bag,desk=openOffice('bag','');
 let slot='',item=null;
 const party=crew(desk,()=>refresh(item));
 party.setAttribute('role','group');party.setAttribute('aria-label','장비를 쓸 마녀');
 const sheet=ui(desk,'div','gearSheet');
 sheet.setAttribute('role','group');sheet.setAttribute('aria-label','착용 장비 효과');
 const portrait=ui(sheet,'img');portrait.alt='';
 const stats=ui(sheet,'div','gearStats');
 const {rack,worn,update}=equipmentRack(desk,key=>{
   slot=slot===key?'':key;
   refresh(slot?worn(slot):item);
 });
 const auto=press($('balance').parentElement,'','자동 장착',()=>{
   const changes=equipBest(selected);
   if(!changes.length)return;
   sfx('wear');
   const replaced=changes.find(x=>equipBases[x.base].slot===(slot||equipBases[item?.base]?.slot));
   refresh(replaced||item);
   auto.textContent=changes.length+'개 장착';
   for(const x of changes)rack.querySelector('[data-slot='+equipBases[x.base].slot+']').classList.add('justEquipped');
 });
 auto.id='autoEquip';
 auto.setAttribute('aria-live','polite');
 const inventory=ui(desk,'div','bagPage bookPage'),bar=ui(inventory,'div','bagTools');
 const count=press(bar,'','',()=>{slot='';refresh(item)});
 function menu(label,options){
   const select=ui(ui(bar,'label'),'select');
   select.setAttribute('aria-label',label);
   for(const [value,name] of Object.entries(options))ui(select,'option','',name).value=value;
   select.onchange=()=>refresh();
   return select;
 }
 const scope=menu('착용 상태',{all:'전체 보기',ready:'장착 가능',on:'착용 중',off:'미착용'});
 const order=menu('장비 정렬',{rank:'등급순',recent:'최신순',slot:'부위순'});
 const grid=ui(inventory,'div','gearGrid');
 grid.setAttribute('role','group');grid.setAttribute('aria-label','보유 장비');
 // Reuse the painted item tiles across filters and gear changes.
 const icons=new Map();
 const info=ui(desk,'div','inspection bookPage');
 info.setAttribute('role','status');
 const actions=ui(desk,'div','pair forgeActions');
 press(actions,'minorAction','공방으로',()=>workbench(item));
 const change=press(actions,'goldAction','',()=>{
   const hero=item.who||equipBases[item.base].owner;
   if(hero&&hero!==selected){party.querySelector('[data-witch='+hero+']').click();return}
   if(wear(item,selected)){
     sfx('wear');
     // An item can move out of the active filter when it changes hands.
     if(scope.value!=='all')scope.value='all';
     refresh(item);
   }
 });
 const slots=Object.keys(equipSlots);
 function refresh(preferred){
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   const equipped=update(slot);
   for(const b of rack.children)b.classList.remove('justEquipped');
   const upgrades=gearUpgrades(selected).length;
   auto.disabled=!upgrades;
   auto.textContent='자동 장착';
   auto.title=upgrades?friends[selected].name+'의 장비 '+upgrades+'개를 가장 좋은 장비로 교체합니다':'더 좋은 장비가 없습니다';
   if(!saved&&!desk.querySelector('.notice'))ui(desk,'p','notice','저장 불가 · 이 창에서만 유지');
   portrait.src=$('figure-'+selected).src;
   stats.replaceChildren();
   const current=Object.fromEntries(slots.map(key=>[key,worn(key)]));
   for(const key of slots){
     const x=current[key],stat=ui(stats,'span','',gearStats[key][0]);
     ui(stat,'b','',x?gearAmount(x):'—');
   }
   ui(ui(stats,'span','','착용'),'b','',equipped+' / '+rack.childElementCount);
   const list=bag.filter(x=>{
     if(slot&&equipBases[x.base].slot!==slot)return false;
     if(scope.value==='ready')return availableGear(x,selected);
     if(scope.value==='on')return !!x.who;
     return scope.value==='all'||!x.who;
   });
   list.sort((a,b)=>{
     if(order.value==='recent')return b.uid-a.uid;
     if(order.value==='slot'){
       const bySlot=slots.indexOf(equipBases[a.base].slot)-slots.indexOf(equipBases[b.base].slot);
       if(bySlot)return bySlot;
     }
     return b.rank-a.rank||b.lv-a.lv||b.uid-a.uid;
   });
   count.textContent=(slot?equipSlots[slot]:'보유')+' '+list.length+'개';
   count.disabled=!slot;
   count.setAttribute('aria-label',count.textContent+(slot?', 부위 필터 해제':''));
   const scroll=grid.scrollTop;
   grid.replaceChildren();
   for(const x of list){
     const base=equipBases[x.base],prev=current[base.slot];
     const b=press(grid,'','',()=>inspect(x));
     b.dataset.item=x.uid;b.setAttribute('aria-pressed','false');
     b.style.setProperty('--quality',rankColors[x.rank]);
     if(!icons.has(x))icons.set(x,stockIcon(b,x));
     else b.append(icons.get(x));
     if(x.who)b.append(badge(x.who));
     else if(!availableGear(x,selected))b.classList.add('reserved');
     else if(!prev||gearValue(x)>gearValue(prev))b.classList.add('upgrade');
     const owner=x.who?friends[x.who].name+' 착용':base.owner?friends[base.owner].name+' 전용':'공용';
     b.setAttribute('aria-label',[equipRanks[x.rank],base.name,x.lv+'레벨',gearLabel(x),owner].join(' ')+(b.classList.contains('upgrade')?', 능력치 상승':''));
   }
   if(!list.length){
     const filtered=bag.length>0;
     const empty=ui(grid,'div','emptyBag');
     ui(empty,'span','',filtered?'조건에 맞는 장비가 없습니다':'가방에 장비가 없습니다');
     press(empty,'minorAction',filtered?'전체 보기':'장비 뽑기  ›',()=>{
       if(!filtered){drawDesk('gear');return}
       slot='';scope.value='all';refresh();grid.querySelector('button').focus();
     });
   }
   const keep=list.includes(preferred);
   grid.scrollTop=keep?scroll:0;
   inspect(keep?preferred:list[0]);
   if(keep)grid.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 }
 function inspect(x){
   item=x;
   info.hidden=actions.hidden=!x;
   if(!x)return;
   grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed',false);
   grid.querySelector('[data-item="'+x.uid+'"]').setAttribute('aria-pressed',true);
   const base=equipBases[x.base],prev=worn(base.slot),hero=x.who||base.owner;
   const other=hero&&hero!==selected;
   info.replaceChildren();
   stockIcon(info,x,false);
   const words=ui(info,'div','lootInfo'),meta=ui(words,'div','forgeMeta');
   ui(meta,'em','',equipRanks[x.rank]+' Lv.'+x.lv).style.color=gradeInk[x.rank];
   ui(meta,'span','',equipSlots[base.slot]+' · '+(x.who?friends[x.who].name+' 착용':hero?friends[hero].name+' 전용':'공용'));
   ui(words,'b','',base.name);
   const compare=!other&&prev&&prev!==x;
   const stat=ui(words,'div','forgeStat',gearLabel(compare?prev:x));
   if(compare)ui(stat,'span',gearValue(x)<gearValue(prev)?'lower':'',' → '+gearAmount(x));
   change.textContent=other?friends[hero].name+' 선택':x.who?'장착 해제':compare?'교체':'장착';
 }
 refresh();
}
function workbench(item=null,slot='',feeding=false,mat=null){
 const bag=profile.campaign.bag,desk=openOffice('kalla','');
 const party=crew(desk,()=>{item=worn(slot);refresh()});
 party.setAttribute('role','group');party.setAttribute('aria-label','장비를 쓸 마녀');
 const {rack,worn,update}=equipmentRack(desk,key=>{slot=key;item=worn(key);refresh()});
 const pane=ui(desk,'div','inspection bookPage');
 pane.setAttribute('role','status');
 const inventory=ui(desk,'div','gearBag bookPage');
 const bar=ui(inventory,'div','bagBar'),count=ui(bar,'span'),outfit=ui(bar,'span');
 const all=press(bar,'textAction','전체 보기',()=>{slot='';item=null;refresh();rack.firstChild.focus({preventScroll:true})});
 const rows=ui(inventory,'div','lootList');
 let list=[];
 const fuel=ui(desk,'div','forgeFuel');
 fuel.setAttribute('role','status');
 const actions=ui(desk,'div','pair forgeActions');
 const wearButton=press(actions,'minorAction','',()=>{
   if(!desk.contains(actions))return;
   if(feeding){
     feeding=false;mat=null;refresh();temper.focus({preventScroll:true});
   }else if(wear(item,selected)){
     sfx('wear');refresh(item.who?'어디 한번 움직여 봐라, 꼬마 마녀! 몸에 착 감기지 않느냐?':
       '벗어 둔 장비는 가방에 챙겨 놨다. 또 손볼 놈이 있느냐?');
   }
 });
 const temper=press(actions,'goldAction','',()=>{
   if(!desk.contains(actions))return;
   if(!feeding&&item.lv<gearLimit){
     feeding=true;refresh();
     (rows.querySelector('[data-item]')||wearButton).focus({preventScroll:true});
     return;
   }
   if(!improve(item,mat))return;
   sfx(feeding?'forge':'promote');
   const line=feeding?(item.lv===gearLimit&&item.rank<equipRanks.length-1?
     '들리느냐, 이 맑은 소리! '+gearLimit+'레벨이다. 내친김에 승급까지 거저 해 주마!':
     '됐다! '+item.lv+'레벨이다. 쇠가 아주 맑게 우는구먼!'):
     '으하하! '+equipRanks[item.rank]+' 등급으로 올라갔다! 어때, 불꽃 빛깔부터 다르지?';
   feeding=false;mat=null;refresh(line);
 });
 function refresh(line){
   party.hidden=rack.hidden=feeding;
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   const equipped=update(slot);
   list=bag.filter(x=>feeding?canFeed(item,x):!x.who&&(!slot||equipBases[x.base].slot===slot));
   list.sort((a,b)=>feeding?a.lv-b.lv:b.rank-a.rank||b.lv-a.lv);
   count.textContent=(feeding?equipRanks[item.rank]+' 재료':slot?equipSlots[slot]:'장비 가방')+' '+list.length+'개';
   outfit.hidden=!!slot||feeding;all.hidden=!slot||feeding;
   outfit.textContent='착용 '+equipped+' / '+rack.childElementCount;
   rows.replaceChildren();rows.scrollTop=0;
   if(!list.length){
     const empty=ui(rows,'div','emptyBag');
     ui(empty,'span','',feeding?'같은 등급의 미착용 장비가 없습니다':slot?'가방에 '+equipSlots[slot]+' 없음':'가방에 장비가 없습니다');
     press(empty,'minorAction','장비 뽑기  ›',()=>drawDesk('gear'));
   }
   for(const x of list){
     const base=equipBases[x.base],current=worn(base.slot);
     const wrong=base.owner&&base.owner!==selected;
     const delta=current?gearValue(x)-gearValue(current):0;
     const compare=delta?(delta>0?'▲ ':'▼ ')+Math.abs(delta)+(gearAmount(x).endsWith('%')?'%':''):'동일';
     const hint=feeding?'선택 ›':wrong?friends[base.owner].name+' 전용':current?compare:'장착 가능';
     const row=lootRow(rows,x,()=>{
       if(feeding)mat=x;else item=x;
       inspect();
     },hint);
     row.dataset.item=x.uid;
     if(!feeding&&!wrong&&delta)row.classList.add(delta>0?'better':'lower');
   }
   inspect(line);
 }
 // Keep the bag and its scroll position intact when inspecting another item.
 function inspect(line){
   const active=feeding?mat:item;
   for(const row of rows.querySelectorAll('[data-item]')){
     const picked=Number(row.dataset.item)===active?.uid;
     row.setAttribute('aria-pressed',picked);
     if(feeding)row.querySelector('strong').textContent=picked?'선택됨':'선택 ›';
   }
   $('speech').textContent=line||kallaLine(item,slot,feeding,mat,list.length);
   pane.hidden=actions.hidden=!item;
   fuel.hidden=!feeding||!list.length;
   if(!item)return;
   const base=equipBases[item.base],prev=worn(base.slot),max=item.lv===gearLimit;
   const final=max&&item.rank===equipRanks.length-1;
   const other=item.who&&item.who!==selected,wrong=base.owner&&base.owner!==selected;
   const compare=prev&&prev!==item&&!other&&!wrong;
   const next=feeding?{...item,lv:item.lv+1}:max&&!final?{...item,rank:item.rank+1,lv:1}:null;
   pane.replaceChildren();
   stockIcon(pane,item,false);
   const info=ui(pane,'div','lootInfo');
   const meta=ui(info,'div','forgeMeta');
   ui(meta,'em','',equipRanks[item.rank]+' Lv.'+item.lv).style.color=gradeInk[item.rank];
   if(next)ui(meta,'span','','→ '+(max?equipRanks[next.rank]+' ':'')+'Lv.'+next.lv);
   else ui(meta,'span','',item.who?friends[item.who].name+' 착용':base.owner?friends[base.owner].name+' 전용':'공용');
   ui(info,'b','',base.name);
   const stat=ui(info,'div','forgeStat');
   stat.textContent=gearLabel(!next&&compare?prev:item);
   if(next||compare){
     const to=next||item;
     ui(stat,'span',!next&&gearValue(to)<gearValue(prev)?'lower':'',' → '+gearAmount(to));
   }
   wearButton.id=feeding?'cancelFeed':'wear';
   wearButton.textContent=feeding?'취소':item.who===selected?'장착 해제':other?'착용 중':wrong?'전용 장비':compare?'교체':'장착';
   if(compare&&!feeding&&next)wearButton.textContent+=' ('+gearAmount(prev)+' → '+gearAmount(item)+')';
   wearButton.disabled=!feeding&&!!(wrong||other);
   temper.id=feeding?'feed':'temper';
   temper.textContent=feeding?'재료 소모 · 강화':final?'최대 강화':max?'무료 승급':'장비 강화';
   temper.disabled=feeding?!mat:final;
   fuel.replaceChildren();
   if(feeding){
     if(mat){
       stockIcon(fuel,mat);ui(fuel,'span','',equipBases[mat.base].name);ui(fuel,'strong','','소모 예정');
     }else fuel.textContent='녹일 장비 1개를 선택하세요';
   }
   rows.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 }
 refresh();
}
function ellaLine(skill,focus){
 const {sockets,stock}=profile.campaign,old=sockets[skill];
 if(focus){
   if(!fitsSkill(skill,focus))return '어라, 이 소리는 조금 어긋나네요. 「맞는 기술」에서 함께 울릴 기술을 골라 보세요.';
   if(old===focus)return '귀를 기울여 보세요. 같은 글자가 벌써 이 기술 안에서 울리고 있답니다.';
   return '이제 이 기술과 소리를 맞춰 볼까요? '+namePieces[focus].name+'에서 참 맑은 소리가 나네요.';
 }
 if(old)return '들리세요? '+namePieces[old].name+'이 가만히 울리고 있어요. 다른 조각으로 바꿔도 괜찮아요.';
 if(!Object.values(stock).some(Boolean))return '어서 오세요, 작은 마녀님. 포르타에게서 이름조각을 받아 오시면 제가 조율해 드릴게요.';
 if(pieceSupply(0)>=synthesisCount||pieceSupply(1)>=synthesisCount)
   return '조각 다섯 개를 모으셨네요. 같은 등급이면 글자가 달라도 합성할 수 있어요.';
 if(!weaponOwner[skill])return '이 기술은 네 분이 함께 쓰시죠? 한 번만 조율해 두면 누구에게나 같은 소리로 울려요.';
 return '작은 마녀님, 잠깐 숨 좀 고르세요. 가방 속에서 조각들이 저마다 다른 소리로 울리고 있네요.';
}
function resonance(skill=chosenWeapon(selected),focus=null){
 const {sockets,stock}=profile.campaign,desk=openOffice('ella','');
 const grid=ui(desk,'div','tuningGrid');
 const party=crew(grid,id=>choose(chosenWeapon(id)));
 party.setAttribute('role','group');party.setAttribute('aria-label','마녀 선택');
 const rail=ui(grid,'div','skillRail');
 rail.setAttribute('role','group');rail.setAttribute('aria-label','조율할 기술');
 const list=ui(rail,'label','skillIndex','목록');
 const select=ui(list,'select');select.id='pieceSkill';
 select.setAttribute('aria-label','이름조각을 끼울 기술 목록');
 select.onchange=()=>choose(select.value);
 const panel=ui(desk,'div','resonanceCard bookPage');
 const label=ui(panel,'div','tuneSkill');
 const seal=ui(label,'span','tuneIcon'),title=ui(label,'span');
 const owner=ui(title,'small'),name=ui(title,'b');
 const socket=ui(panel,'div','tunedPiece');
 socket.setAttribute('role','status');
 const remove=press(panel,'','빼기',()=>changePiece(null));
 remove.id='unsocket';
 const bag=ui(desk,'div','pieceBag gearBag bookPage');
 const bar=ui(bag,'div','bagBar'),count=ui(bar,'span'),used=ui(bar,'span');
 const combine=press(bar,'','합성',()=>openSynthesis(id=>{
   focus=id;
   render(namePieces[id].name+'의 울림이 들리세요? 가방 맨 위에 넣어 두었어요.');
   rows.scrollTop=0;
 }));
 combine.id='openSynthesis';
 combine.setAttribute('aria-haspopup','dialog');combine.setAttribute('aria-controls','synthesis');
 const rows=ui(bag,'div','lootList');
 const common=Object.keys(weaponBook).filter(id=>!weaponOwner[id]);

 function choose(id,piece=null){
   if(weaponOwner[id])selected=weaponOwner[id];
   skill=id;focus=piece;
   render();
 }
 function changePiece(id){
   const old=sockets[skill];
   if(!desk.contains(bag)||!slotPiece(skill,id))return;
   sfx(id?'socket':'unsocket');
   focus=null;
   const line=!id?namePieces[old].name+'은 가방에 살며시 넣어 두었어요. 다시 듣고 싶으시면 말씀해 주세요.':
     old?'이제 '+namePieces[id].name+'의 소리가 들리네요. '+namePieces[old].name+'은 가방에 돌려놓았어요.':
     '아, 이제 소리가 꼭 맞네요. 기술이 진화해도 '+namePieces[id].name+'의 울림은 그대로 남아요.';
   render(line);
   rail.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 function render(line){
   const old=sockets[skill],skills=[...starterPair(selected),...common];
   $('speech').textContent=line||ellaLine(skill,focus);
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   // The icons and the native name picker address the same sockets.
   if(rail.dataset.witch!==selected){
     rail.dataset.witch=selected;
     rail.replaceChildren();select.replaceChildren();
     for(const id of skills){
       const b=press(rail,'slot','',()=>choose(id));
       b.dataset.skill=id;b.append(skillIcon(id));
       ui(select,'option').value=id;
     }
     rail.append(list);
   }
   skills.forEach((id,i)=>{
     const b=rail.children[i],piece=sockets[id],title=weaponBook[id][0];
     b.setAttribute('aria-pressed',id===skill);
     const group=weaponOwner[id]?friends[selected].name+' 전용':'공용';
     b.title=group+' · '+title+' · '+(piece?pieceText(piece):'빈 홈');
     b.setAttribute('aria-label',b.title);
     if(piece)b.dataset.piece=namePieces[piece].rank;else delete b.dataset.piece;
     select.options[i].textContent=group+' · '+title+(piece?'　'+namePieces[piece].name:'');
   });
   select.value=skill;
   if(seal.dataset.skill!==skill){
     seal.dataset.skill=skill;seal.replaceChildren(skillIcon(skill));
   }
   owner.textContent=weaponOwner[skill]?friends[weaponOwner[skill]].name+' 전용':'공용 기술';
   name.textContent=weaponBook[skill][0];
   socket.replaceChildren();remove.hidden=!old;
   if(old){
     stockIcon(socket,old);
     const details=ui(socket,'span');
     ui(details,'b','',namePieces[old].name).style.color=pieceInk[namePieces[old].rank];
     ui(details,'small','',pieceEffect(old).label);
   }else{
     ui(socket,'span','emptySocket').setAttribute('aria-hidden','true');
     ui(socket,'b','','빈 홈');
   }
   const supply=Object.keys(stock).filter(id=>stock[id]);
   supply.sort((a,b)=>(b===focus)-(a===focus)||+fitsSkill(skill,b)-+fitsSkill(skill,a)||namePieces[b].rank-namePieces[a].rank);
   count.textContent='이름조각 '+supply.reduce((n,id)=>n+stock[id],0)+'개';
   used.textContent='장착 '+skills.filter(id=>sockets[id]).length+' / '+skills.length;
   const scroll=line?rows.scrollTop:0;
   rows.replaceChildren();
   if(!supply.length){
     const empty=ui(rows,'div','emptyBag');
     ui(empty,'span','','가방에 이름조각이 없습니다');
     press(empty,'minorAction','이름조각 뽑기  ›',()=>drawDesk('piece'));
   }
   for(const id of supply){
     const fit=fitsSkill(skill,id),entry=ui(rows,'div','pieceEntry');
     const action=!fit?'':old===id?'장착 중':old?'교체':'끼우기';
     const row=lootRow(entry,id,()=>changePiece(id),action);
     row.dataset.crystal=id;row.disabled=!fit||old===id;
     row.querySelector('b').append(' ×'+stock[id]);
     row.setAttribute('aria-label',pieceRanks[namePieces[id].rank]+' '+pieceText(id)+', '+stock[id]+'개, '+(action||'적용 불가'));
     if(id===focus)entry.classList.add('fromDraw');
     if(!fit){
       // Changing the target never spends or equips a piece.
       const picker=ui(entry,'select','matchingSkill');
       picker.setAttribute('aria-label',namePieces[id].name+'에 맞는 기술 선택');
       ui(picker,'option','','맞는 기술 ▾').disabled=true;
       for(const key of pieceEffect(id).allowed){
         ui(picker,'option','',(weaponOwner[key]?friends[weaponOwner[key]].name+' · ':'')+weaponBook[key][0]).value=key;
       }
       picker.selectedIndex=0;
       picker.onchange=()=>{
         choose(picker.value,id);
         const target=rows.querySelector('[data-crystal]');
         (target.disabled?select:target).focus({preventScroll:true});
       };
     }
   }
   rows.scrollTop=scroll;
 }
 render();
}

// Draft counts stay in the dialog. Only the explicit synthesis action changes the bag.
function openSynthesis(onMade){
 const dialog=$('synthesis'),tabs=$('synthesisRanks'),list=$('synthesisList'),result=$('synthesisResult');
 const fill=$('synthesisFill'),combine=$('combinePieces'),{stock}=profile.campaign;
 const recipes=pieceRanks.slice(0,-1);
 const syllable=id=>namePieces[id].name.replace(' 조각','');
 let rank,chosen,rows;
 tabs.replaceChildren();
 recipes.forEach((name,i)=>{
   const b=press(tabs,'',name+' → '+pieceRanks[i+1],()=>{if(rank!==i)chooseRank(i)});
   b.dataset.rank=i;
 });
 function chooseRank(i){
   rank=i;chosen={};
   for(const b of tabs.children)b.setAttribute('aria-pressed',Number(b.dataset.rank)===i);
   list.replaceChildren();
   rows=piecesAtRank(i).map(id=>{
     const row=ui(list,'div','synthesisRow'),name=namePieces[id].name;
     row.dataset.material=id;
     stockIcon(row,id);
     const info=ui(row,'div'),label=ui(info,'b');
     ui(info,'small','',pieceEffect(id).label);
     const minus=press(row,'','−',()=>{
       if(--chosen[id]===0)delete chosen[id];
       refresh();
     });
     const amount=ui(row,'b');
     const plus=press(row,'','+',()=>{chosen[id]=(chosen[id]||0)+1;refresh()});
     minus.setAttribute('aria-label',name+' 빼기');
     plus.setAttribute('aria-label',name+' 추가');
     return {row,id,minus,plus,label,amount};
   });
   refresh();
 }
 function refresh(made){
   const total=Object.values(chosen).reduce((sum,n)=>sum+n,0);
   const full=total===synthesisCount,missing=synthesisCount-pieceSupply(rank);
   $('synthesisCount').textContent='선택 '+total+' / '+synthesisCount;
   fill.textContent=total?'선택 해제':'자동 선택';
   fill.disabled=!total&&missing>0;
   combine.disabled=!full;
   combine.textContent=missing>0?pieceRanks[rank]+' '+missing+'개 부족':full?synthesisCount+'개 합성하기':'합성하기';
   for(const {row,id,minus,plus,label,amount} of rows){
     const n=chosen[id]||0;
     label.textContent=syllable(id)+' ×'+stock[id];
     amount.textContent=n;
     row.classList.toggle('picked',n>0);
     minus.disabled=!n;plus.disabled=full||n>=stock[id];
   }
   // Keep the preview and its canvases in place while editing quantities.
   if(!made&&result.dataset.preview===String(rank))return;
   result.dataset.preview=made?'':String(rank);
   result.replaceChildren();
   const next=pieceRanks[rank+1];
   if(made){
     stockIcon(result,made);
     const info=ui(result,'div');
     ui(info,'b','',next+' '+namePieces[made].name+' 획득');
     ui(info,'small','',pieceEffect(made).label);
   }else{
     const info=ui(result,'div'),pool=piecesAtRank(rank+1);
     ui(info,'b','',next+' 1개');
     ui(info,'small','','각 '+100/pool.length+'%');
     for(const id of pool){
       const item=ui(result,'span','possiblePiece');
       stockIcon(item,id);
       ui(item,'small','',syllable(id));
       item.title=pieceText(id);
     }
   }
 }
 fill.onclick=()=>{
   if(Object.keys(chosen).length)chosen={};
   else{
     // Spend surplus copies first so rare syllables can be kept for equipment.
     const ids=piecesAtRank(rank),left=id=>stock[id]-(chosen[id]||0);
     for(let i=0;i<synthesisCount;i++){
       const id=ids.reduce((a,b)=>left(a)>=left(b)?a:b);
       chosen[id]=(chosen[id]||0)+1;
     }
   }
   refresh();
 };
 combine.onclick=()=>{
   if(!dialog.open)return;
   const made=synthesizePieces(rank,chosen);
   chosen={};refresh(made);
   if(!made)return;
   sfx('promote');onMade(made);
   $('closeSynthesis').focus({preventScroll:true});
 };
 $('closeSynthesis').onclick=()=>dialog.close();
 const ready=recipes.findIndex((_,i)=>pieceSupply(i)>=synthesisCount);
 chooseRank(ready<0?0:ready);
 dialog.showModal();dialog.scrollTop=0;
 tabs.children[rank].focus({preventScroll:true});
}
