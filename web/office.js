'use strict';
const offices={
 kang:['강미경 주무관','출동 준비','출동'],
 porta:['포르타','습득물 창구','뽑기'],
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
function section(parent,left,right){
 const header=ui(parent,'h3','sectionTitle',left);
 if(right)ui(header,'span','',right);
 return header;
}
function pieceText(id){return namePieces[id].name+' · '+pieceEffect(id).label}
function socketLine(skill){
 const id=profile.campaign.sockets[skill];
 return id?'<small class="inscription">'+pieceText(id)+'</small>':'';
}
function stockIcon(parent,value){
 const piece=typeof value==='string',entry=piece?namePieces[value]:equipBases[value.base];
 const tile=entry.tile,rank=piece?entry.rank:value.rank;
 const icon=ui(parent,'span','lootIcon');
 icon.style.setProperty('--quality',(piece?crystalColors:rankColors)[rank]);
 if(tile==null){
   ui(icon,'i','blueCrystal',entry.name[1]);
 }else{
   const c=ui(icon,'canvas');c.width=c.height=96;
   c.getContext('2d').drawImage(img.stock,tile%16*96,Math.floor(tile/16)*96,96,96,0,0,96,96);
 }
 if(!piece&&value.lv)ui(icon,'small','','Lv.'+value.lv);
 icon.setAttribute('aria-hidden','true');
 return icon;
}
function lootRow(parent,value,act,right=''){
 const piece=typeof value==='string',entry=piece?namePieces[value]:equipBases[value.base];
 const row=act?press(parent,'lootRow','',act):ui(parent,'div','lootRow');
 stockIcon(row,value);
 const info=ui(row,'span','lootInfo');
 const tag=piece?pieceRanks[entry.rank]:equipRanks[value.rank];
 const sub=piece?pieceEffect(value).label:equipSlots[entry.slot]+' · '+gearLabel(value);
 const grade=ui(info,'em','',tag);
 grade.style.color=(piece?pieceInk:gradeInk)[piece?entry.rank:value.rank];
 ui(info,'b','',entry.name);
 ui(info,'small','',sub);
 if(right)ui(row,'strong','',right);
 row.setAttribute('aria-label',tag+' '+entry.name+' '+sub+' '+right);
 return row;
}
function initOffice(){
 $('leaveOffice').onclick=home;
 const links={kang:()=>briefing(),porta:()=>drawDesk(),kalla:()=>workbench(),ella:()=>resonance(),mare:()=>shop()};
 for(const [id,open] of Object.entries(links)){
   const b=press($('counters'),'',offices[id][2],open);
   b.dataset.staff=id;
   if(id==='kang')b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"><path d="M3 8l9-4 9 4 8-4v20l-8 4-9-4-9 4zM12 4v7m0 9v4m9-16v3m0 10v7"/><path d="M23 10l-5 8-8 4 5-8z" fill="currentColor"/></svg>');
 }
 for(const [buttonId,id] of [['drawShop','porta'],['workshop','kalla'],['inscribe','ella'],['forge','mare']]){
   const b=$(buttonId);
   b.onclick=links[id];b.disabled=false;
 }
}
function openOffice(id,line,portrait=id){
 const entering=state!=='office'||$('office').dataset.staff!==id;
 if(state!=='office'){game=null;switchTo('office')}
 $('office').dataset.staff=id;
 if(entering)soundtrack.greet(id);
 const [name,title]=offices[id];
 $('officeTitle').textContent=title;
 $('balance').textContent=profile.coins;
 $('staff').querySelector('img')?.remove();
 const face=img[portrait].cloneNode();
 face.alt=id!=='mare'?name:portrait==='stamp'?'도장을 찍는 마레':'커피를 든 마레';
 $('staff').prepend(face);$('staffName').textContent=name;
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
function briefing(i=profile.campaign.route){
 const c=profile.campaign,open=unlocked(),desk=openOffice('kang','');
 const stages=ui(desk,'div','stageRail');
 stages.setAttribute('role','group');stages.setAttribute('aria-label','출동 구역');
 districts.forEach((route,k)=>{
   const status=k>open?'잠김':c.clears[k]?'완료':'출동 가능';
   const b=press(stages,k>open?'locked':c.clears[k]?'done':'available','0'+(k+1),()=>selectDistrict(k));
   b.dataset.route=k;
   b.setAttribute('aria-label','제'+(k+1)+'구역 '+route.name+', '+status);
   ui(b,'small','',status);
 });
 const page=ui(desk,'div','briefSheet bookPage');
 page.setAttribute('aria-live','polite');page.setAttribute('aria-atomic','true');
 const area=ui(page,'div','route');
 const record=ui(area,'small');
 const name=ui(area,'h3');
 ui(area,'p','','제한 시간 '+LIMIT/60+'분　·　보스 '+bosses.length+'명');
 const stats=ui(page,'div','threat');
 const values=['적 체력','적 피해','출현 빈도'].map(label=>ui(ui(stats,'span','',label),'b'));
 const reward=ui(page,'div','reward');
 if(market)reward.append(market.chestArt('chest'));
 const words=ui(reward,'div');
 ui(words,'small','','클리어 보상');
 const gear=ui(words,'b'),bonus=ui(reward,'span','money');
 const party=crew(desk,()=>{
   for(const b of party.children)b.setAttribute('aria-pressed',b.dataset.witch===selected);
   updateDispatch();
 });
 party.setAttribute('role','group');party.setAttribute('aria-label','출동 마녀');
 const go=press(desk,'goldAction','',()=>{
   if(i>unlocked()||state!=='office'||!desk.contains(go))return;
   c.route=i;saveProfile();selectRosterHero();start();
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
   const d=districts[i];
   for(const b of stages.children)b.setAttribute('aria-pressed',Number(b.dataset.route)===i);
   area.dataset.district=i;
   area.style.setProperty('--zone',d.tint);
   record.textContent='제'+(i+1)+'구역'+(c.clears[i]?'　·　클리어 '+c.clears[i]+'회':'');
   name.textContent=d.name;
   [d.hp,d.damage,d.rate].forEach((value,k)=>values[k].textContent=Math.round(value*100)+'%');
   gear.textContent=equipRanks[d.min]+' 이상 장비 1개';
   bonus.hidden=!d.coins;bonus.textContent='+'+d.coins;
   bonus.setAttribute('aria-label','각인전 +'+d.coins);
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
function drawDesk(kind='gear',results=[]){
 const isGear=kind==='gear',price=isGear?gearCost:pieceCost;
 const desk=openOffice('porta',results.length?'가방에 넣어 뒀어.':isGear?'매개체는 선택한 마녀에게 맞춰 줄게.':'이름조각은 엘라한테 맡겨 줘.');
 const tabs=ui(desk,'div','pair tabs');
 for(const [id,title] of [['gear','장비 뽑기'],['piece','이름조각 뽑기']]){
   const b=press(tabs,'',title,()=>drawDesk(id));
   b.dataset.kind=id;b.setAttribute('aria-pressed',kind===id);
 }
 if(isGear)crew(desk,()=>drawDesk(kind));
 if(results.length){
   section(desk,'획득 완료',results.length+'개');
   const rows=ui(desk,'div','lootList');
   for(const x of results)lootRow(rows,x,()=>isGear?workbench(x):resonance(selected,x),isGear?'공방 ›':'공명 ›');
 }else{
   const tray=ui(desk,'div','displayCase');
   const sample=isGear?['clockwork_gauntlets','dawn_wreath','starlight_ring']:['ro','kal','a'];
   sample.forEach((id,j)=>stockIcon(tray,isGear?{base:id,rank:[1,3,2][j]}:id));
   ui(tray,'small','',isGear?'7부위　·　무작위 장비':'15음절　·　무작위 이름조각');
 }
 const odds=ui(desk,'div','odds');
 const ranks=isGear?equipRanks:pieceRanks;
 (isGear?gearOdds:pieceOdds).forEach((p,i)=>{
   const el=ui(odds,'span','',ranks[i]+' '+p+'%');
   el.style.color=(isGear?gradeInk:pieceInk)[i];
 });
 const actions=ui(desk,'div','pair');
 for(const n of [1,5]){
   const b=press(actions,n===1?'minorAction':'goldAction',n+'회 뽑기',()=>{
     const rolls=recruit(kind,n);
     if(!rolls.length)return;
     wakeAudio();sfx(isGear?'drawGear':'drawPiece');drawDesk(kind,rolls);
   },profile.coins<n*price);
   b.dataset.roll=n;ui(b,'span','money',n*price);
 }
 if(profile.coins<price)ui(desk,'p','notice','각인전 '+(price-profile.coins)+'개 부족 · 야시장에서 획득');
}

function workbench(item=null,slot='',feeding=false,mat=null,notice=''){
 const c=profile.campaign,bag=c.bag;
 const desk=openOffice('kalla',notice||(feeding?'같은 등급 장비 1개를 골라. 재료는 사라져.':'장비를 5레벨까지 키우면 무료로 승급시켜 줄게.'));
 const equipped=bag.filter(x=>x.who===selected);
 if(!feeding){
   crew(desk,()=>workbench());
   section(desk,'착용 장비',equipped.length+' / 7');
   const row=ui(desk,'div','equipped');
   for(const [key,label] of Object.entries(equipSlots)){
     const worn=equipped.find(x=>equipBases[x.base].slot===key);
     const b=press(row,'','',()=>workbench(worn||null,key));
     b.dataset.slot=key;
     b.setAttribute('aria-pressed',key===slot);
     if(worn)stockIcon(b,worn);
     else{
       const base=Object.keys(equipBases).find(id=>equipBases[id].slot===key);
       stockIcon(b,{base,rank:0}).classList.add('vacant');
     }
     b.setAttribute('aria-label',label+' · '+(worn?equipBases[worn.base].name:'비어 있음'));
     ui(b,'small','',key==='medium'?'매개체':key==='head'?'머리':label);
   }
 }
 if(item){
   const base=equipBases[item.base],max=item.lv===gearLimit,final=max&&item.rank===3;
   const other=item.who&&item.who!==selected,wrong=base.owner&&base.owner!==selected;
   const pane=ui(desk,'div','inspection');
   lootRow(pane,item,null,item.who?friends[item.who].name+' 착용':base.owner?friends[base.owner].name+' 전용':'공용');
   const prev=equipped.find(x=>equipBases[x.base].slot===base.slot&&x!==item);
   if(feeding||max&&!final){
     const next=max?{...item,rank:item.rank+1,lv:1}:{...item,lv:item.lv+1};
     ui(pane,'p','upgradeLine','→ '+equipRanks[next.rank]+' Lv.'+next.lv+'　'+gearLabel(next));
   }else if(prev&&!wrong&&!other)ui(pane,'p','upgradeLine','착용 중　'+prev.lv+'레벨 · '+gearLabel(prev));
   if(feeding&&mat)lootRow(pane,mat,null,'소모 예정');
   const actions=ui(pane,'div','pair');
   if(feeding){
     press(actions,'minorAction','취소',()=>workbench(item,slot));
     const b=press(actions,'goldAction','재료 소모 · 강화',()=>{
       if(!improve(item,mat))return;
       sfx('forge');workbench(item,slot,false,null,'강화 완료! '+base.name+' · Lv.'+item.lv);
     },!mat);
     b.id='feed';
   }else{
     const b=press(actions,'minorAction',item.who===selected?'장착 해제':other?'착용 중':wrong?'전용 장비':prev?'교체':'장착',()=>{
       if(wear(item,selected)){sfx('wear');workbench(item,slot)}
     },!!other||!!wrong);
     b.id='wear';
     press(actions,'goldAction',final?'최대 강화':max?'무료 승급':'장비 강화',()=>{
       if(!max)return workbench(item,slot,true);
       if(improve(item)){sfx('promote');workbench(item,slot,false,null,equipRanks[item.rank]+' 등급으로 승급했어!')}
     },final).id='temper';
   }
 }
 const list=bag.filter(x=>feeding?canFeed(item,x):!x.who&&(!slot||equipBases[x.base].slot===slot));
 list.sort((a,b)=>feeding?a.lv-b.lv:b.rank-a.rank||b.lv-a.lv);
 const heading=section(desk,feeding?'강화 재료':slot?equipSlots[slot]:'장비 가방',list.length+'개');
 if(slot&&!feeding)press(heading,'textAction','전체 보기',()=>workbench());
 if(!list.length){
   ui(desk,'p','empty',feeding?equipRanks[item.rank]+' 등급 미착용 장비 없음':slot?'보관 중인 '+equipSlots[slot]+' 없음':'보관 중인 장비 없음');
   press(desk,'minorAction','장비 뽑기  ›',()=>drawDesk());
 }
 const rows=ui(desk,'div','lootList');
 for(const x of list){
   const b=equipBases[x.base],active=feeding?x===mat:x===item;
   const row=lootRow(rows,x,()=>feeding?workbench(item,slot,true,x):workbench(x,slot),
     active?'선택됨':feeding?'선택 ›':b.owner?friends[b.owner].name+' 전용':'공용');
   row.dataset.item=x.uid;row.setAttribute('aria-pressed',active);
 }
}
function resonance(skill=selected,focus=null,notice=''){
 const c=profile.campaign,old=c.sockets[skill],book=weaponBook[skill];
 const desk=openOffice('ella',notice||'스킬마다 한 조각씩. 빼거나 바꾼 조각은 가방에 돌려줄게.');
 crew(desk,id=>resonance(id));
 const panel=ui(desk,'div','inspection');
 const title=ui(panel,'div','chooseSkill');
 title.append(skillIcon(skill));
 const select=ui(title,'select');select.setAttribute('aria-label','강화할 스킬');select.id='pieceSkill';
 for(const id of [selected,...Object.keys(weaponBook).filter(k=>!witches[k])]){
   const o=ui(select,'option','',weaponBook[id][0]+(c.sockets[id]?'　'+namePieces[c.sockets[id]].name:''));
   o.value=id;
 }
 select.value=skill;select.onchange=()=>resonance(select.value);
 if(old){
   const row=lootRow(panel,old,null);
   press(row,'textAction','빼기',()=>{
     if(slotPiece(skill,null)){sfx('unsocket');resonance(skill,null,'조각을 가방에 돌려놨어.')}
   }).id='unsocket';
 }else ui(panel,'p','upgradeLine','◇　비어 있는 홈　·　'+(witches[skill]?friends[skill].name+' 전용':'공용 스킬'));
 const supply=Object.keys(c.stock).filter(k=>c.stock[k]);
 supply.sort((a,b)=>(b===focus)-(a===focus)||+fitsSkill(skill,b)-+fitsSkill(skill,a)||namePieces[b].rank-namePieces[a].rank);
 section(desk,'이름조각 가방',supply.reduce((n,k)=>n+c.stock[k],0)+'개');
 if(!supply.length){
   ui(desk,'p','empty','보유한 이름조각 없음');
   press(desk,'minorAction','이름조각 뽑기  ›',()=>drawDesk('piece'));
 }
 const rows=ui(desk,'div','lootList');
 for(const id of supply){
   const fit=fitsSkill(skill,id);
   const row=lootRow(rows,id,()=>{
     if(slotPiece(skill,id)){
       sfx('socket');resonance(skill,null,book[0]+' · '+namePieces[id].name+' 장착 완료. 진화 후에도 효과 유지.');
     }
   },!fit?'적용 불가':id===old?'장착 중':old?'교체':'끼우기');
   row.dataset.crystal=id;row.disabled=!fit||id===old;
   row.querySelector('b').append(' ×'+c.stock[id]);
   if(!fit)ui(row.querySelector('.lootInfo'),'small','','사용 가능 · '+pieceEffect(id).allowed.map(k=>weaponBook[k][0]).join(', '));
 }
}
