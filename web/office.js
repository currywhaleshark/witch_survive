'use strict';
const offices={
 kang:['강미경 주무관','스테이지 선택','브리핑','#b6bfd9'],
 porta:['포르타','습득물 창구','뽑기','#74e4db'],
 kalla:['칼라','장비 공방','장비 강화','#ffab6b'],
 ella:['엘라','이름조각 공명','이름조각','#bda7ff']
};
const rankColors=['#d7e5df','#8bbdff','#ffe180','#ff9c58'];
const crystalColors=['#e5c599','#ff9055','#69dbff'];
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
 if(!piece)ui(icon,'small','','Lv.'+value.lv);
 icon.setAttribute('aria-hidden','true');
 return icon;
}
function lootRow(parent,value,act,right=''){
 const piece=typeof value==='string',entry=piece?namePieces[value]:equipBases[value.base];
 const row=act?press(parent,'lootRow','',act):ui(parent,'div','lootRow');
 const icon=stockIcon(row,value);
 const info=ui(row,'span','lootInfo');
 const tag=piece?pieceRanks[entry.rank]:equipRanks[value.rank];
 const sub=piece?pieceEffect(value).label:equipSlots[entry.slot]+' · '+gearLabel(value);
 const grade=ui(info,'em','',tag);
 grade.style.color=icon.style.getPropertyValue('--quality');
 ui(info,'b','',entry.name);
 ui(info,'small','',sub);
 if(right)ui(row,'strong','',right);
 row.setAttribute('aria-label',tag+' '+entry.name+' '+sub+' '+right);
 return row;
}
function initOffice(){
 $('leaveOffice').onclick=home;
 const links={kang:()=>briefing(),porta:()=>drawDesk(),kalla:()=>workbench(),ella:()=>resonance()};
 for(const [id,open] of Object.entries(links)){
   const b=press($('counters'),'',offices[id][2],open);
   b.dataset.staff=id;
 }
 for(const [buttonId,id] of [['drawShop','porta'],['workshop','kalla'],['inscribe','ella'],['forge','mare']]){
   const b=$(buttonId),portrait=document.createElement('span');
   portrait.append(img[id].cloneNode());b.prepend(portrait);
   b.onclick=links[id]||shop;b.disabled=false;
 }
}
function openOffice(id,line){
 const entering=state!=='office'||$('office').dataset.staff!==id;
 if(state!=='office'){game=null;switchTo('office')}
 $('office').dataset.staff=id;
 if(entering)soundtrack.greet(id);
 const [name,title,,color]=offices[id];
 $('office').style.setProperty('--accent',color);
 $('officeTitle').textContent=title;
 $('balance').textContent=profile.coins;
 $('staff').querySelector('img')?.remove();
 const face=img[id].cloneNode();face.alt=name;
 $('staff').prepend(face);$('staffName').textContent=name;
 $('speech').textContent=line;
 for(const b of $('counters').children)b.setAttribute('aria-pressed',b.dataset.staff===id);
 $('officeScroll').scrollTop=0;
 const desk=$('desk');desk.replaceChildren();
 if(!saved)ui(desk,'p','notice','저장 불가 · 이 창에서만 유지돼요.');
 return desk;
}
function crew(desk,change){
 const row=ui(desk,'div','crew');
 for(const [id,f] of Object.entries(friends)){
   const b=press(row,'',f.name,()=>{
     selected=id;change(id);soundtrack.greet(id);
   });
   b.prepend(badge(id));b.setAttribute('aria-pressed',id===selected);
 }
}
function briefing(i=profile.campaign.route){
 const d=districts[i],c=profile.campaign,open=unlocked(),locked=i>open;
 const desk=openOffice('kang',d.brief);
 desk.style.setProperty('--zone',d.tint);
 const stages=ui(desk,'div','stageRail');
 districts.forEach((route,k)=>{
   const b=press(stages,'','0'+(k+1),()=>briefing(k));
   b.dataset.route=k;b.setAttribute('aria-pressed',i===k);
   b.setAttribute('aria-label',(k+1)+'단계 '+route.name);
   ui(b,'small','',c.clears[k]?'완료':k>open?'잠김':'출동 가능');
 });
 const area=ui(desk,'div','route');
 ui(area,'small','',c.clears[i]?'클리어 '+c.clears[i]+'회':'제 '+(i+1)+' 구역');
 ui(area,'h3','',d.name);
 ui(area,'p','','제한 시간 20분　·　보스 4명');
 const stats=ui(area,'div','threat');
 for(const [label,value] of [['적 체력',d.hp],['적 피해',d.damage],['출현 빈도',d.rate]]){
   const cell=ui(stats,'span','',label);
   ui(cell,'b','',Math.round(value*100)+'%');
 }
 const reward=ui(desk,'div','reward');
 stockIcon(reward,{base:['glass_orb','smoke_quartz','mist_pearl','dawnstar_crystal','dawn_wreath'][i],rank:d.min,lv:1});
 const words=ui(reward,'div');
 ui(words,'small','','매회 클리어 보상');
 ui(words,'b','',equipRanks[d.min]+' 이상 장비 1개'+(d.coins?' · 각인전 +'+d.coins:''));
 crew(desk,()=>briefing(i));
 const go=press(desk,'goldAction',locked?districts[i-1].name+' 클리어 필요':friends[selected].name+' 출동',()=>{
   if(i>unlocked()||state!=='office')return;
   c.route=i;saveProfile();selectRosterHero();start();
 },locked);
 go.id='dispatch';
}
function selectRosterHero(){
 // Keep the battle portrait in sync even after changing witches at a counter.
 $('playerName').textContent=friends[selected].name;
 $('playerFace').replaceChildren(badge(selected));
}
function showPrize(g){
 const claim=lootRow($('summary'),g.prize,()=>workbench(g.prize),'장착하기 ›');
 claim.classList.add('wonItem');
 if(g.route+1<districts.length){
   button('다음 구역 브리핑',()=>briefing(g.route+1));
 }
}
function drawDesk(kind='gear',results=[]){
 const isGear=kind==='gear',price=isGear?gearCost:pieceCost;
 const desk=openOffice('porta',results.length?'찾았다! 물건은 가방에 넣어 뒀어.':isGear?'어떤 장비가 나올까? 전용 매개체는 지금 고른 마녀에게 맞춰 줄게.':'조각마다 다른 힘이 깃들어 있어. 스킬에 끼울 때는 엘라를 찾아가.');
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
   sample.forEach((id,j)=>stockIcon(tray,isGear?{base:id,rank:[1,3,2][j],lv:1}:id));
   ui(tray,'small','',isGear?'7부위　·　무작위 장비':'15음절　·　무작위 이름조각');
 }
 const odds=ui(desk,'div','odds');
 const ranks=isGear?equipRanks:pieceRanks;
 (isGear?gearOdds:pieceOdds).forEach((p,i)=>{
   const el=ui(odds,'span','',ranks[i]+' '+p+'%');
   el.style.color=(isGear?rankColors:crystalColors)[i];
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
 if(profile.coins<price)ui(desk,'p','notice','각인전 '+(price-profile.coins)+'개가 더 필요해. 야시장에서 모아 와!');
}

function workbench(item=null,slot='',feeding=false,mat=null,notice=''){
 const c=profile.campaign,bag=c.bag;
 const desk=openOffice('kalla',notice||(feeding?'같은 등급의 장비 하나가 필요해. 재료로 쓴 장비는 사라져.':'마녀마다 장비는 따로 챙겨 둬. 5레벨을 채워 오면 다음 등급으로 벼려 주지.'));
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
     else ui(b,'span','vacant','+');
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
   ui(desk,'p','empty',feeding?equipRanks[item.rank]+' 등급의 미착용 장비가 필요해요.':'보관 중인 장비가 없어요.');
   press(desk,'minorAction','포르타에게 장비 뽑기',()=>drawDesk());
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
 const desk=openOffice('ella',notice||'스킬마다 한 조각씩 끼울 수 있어. 공용 스킬은 네 명이 함께 써. 빼거나 바꿔도 조각은 돌려줄게.');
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
   ui(desk,'p','empty','끼울 조각이 없어요. 포르타의 창구에서 뽑을 수 있어요.');
   press(desk,'minorAction','포르타에게 이름조각 뽑기',()=>drawDesk('piece'));
 }
 const rows=ui(desk,'div','lootList');
 for(const id of supply){
   const fit=fitsSkill(skill,id);
   const row=lootRow(rows,id,()=>{
     if(slotPiece(skill,id)){
       sfx('socket');resonance(skill,null,book[0]+'에 '+namePieces[id].name+'을 끼웠어. 진화해도 효과는 그대로야.');
     }
   },!fit?'적용 불가':id===old?'장착 중':old?'교체':'끼우기');
   row.dataset.crystal=id;row.disabled=!fit||id===old;
   row.querySelector('b').append(' ×'+c.stock[id]);
   if(!fit)ui(row.querySelector('.lootInfo'),'small','','사용 가능 · '+pieceEffect(id).allowed.map(k=>weaponBook[k][0]).join(', '));
 }
}
