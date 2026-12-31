'use strict';
// Opt in before the game reads a save. The standalone practice build sets
// data-lab, while both the web and offline game also accept ?lab.
const labWeapon=new URLSearchParams(location.search).get('lab')??document.documentElement.dataset.lab;
const skillLab=labWeapon==null?null:createSkillLab(labWeapon);

function createSkillLab(weapon){
 document.documentElement.setAttribute('data-lab','');
 document.title='스킬 연습장 · 마녀분소';
 const heroes=Object.keys(witches);
 const shelves={
   innate:['고유 무기',heroes.flatMap(starterPair),WEAPON_MAX],
   common:['공용 무기',Object.keys(weaponBook).filter(id=>!weaponOwner[id]),WEAPON_MAX],
   survival:['생존기',heroes,SURVIVAL_MAX],
   ally:['짝꿍',heroes,ALLY_MAX],
   pair:['연계기',pairSkills.map(p=>p.key),0]
 };
 const patterns={single:'고정 표적',group:'추격 무리',crowd:'대량 출몰'};
 const narrow=matchMedia('(max-width: 799px)');
 let shelf='innate',id='gear',level=WEAPON_MAX,form=0,pattern='group',speed=1;
 if(shelves.common[1].includes(weapon)){shelf='common';id=weapon}
 else if(shelves.innate[1].includes(weapon))id=weapon;
 let paused=false,editing=false,serial=0,measuredAt=0;
 const isWeapon=()=>shelf==='innate'||shelf==='common';
 const pair=key=>pairSkills.find(s=>s.key===key);
 const paths=()=>isWeapon()?[null,...Object.keys(weaponBook[id][4])]:shelf==='ally'?[null,'link']:[null];
 const rank=()=>form&&isWeapon()?WEAPON_MAX:level;
 function hero(){
   if(shelf==='innate')return weaponOwner[id];
   if(shelf==='survival')return id;
   if(shelf==='pair')return heroes.find(h=>!pair(id).ids.includes(h));
   if(shelf==='ally')return heroes.find(h=>h!==id);
   return 'gear';
 }
 function entry(key,path){
   if(isWeapon()){
     const [name,,,desc,evolutions]=weaponBook[key];
     const [label,effect]=evolutions[path]||[name,desc];
     return {icon:skillIcon(key,path),name:label,effect};
   }
   if(shelf==='pair'){
     const skill=pair(key);
     return {icon:comboIcon(skill),name:skill.name,effect:skill.desc};
   }
   if(shelf==='ally'){
     const ally=friends[key];
     return {icon:badge(key),name:ally.skill,effect:path?ally.link:'짝꿍 기본 공격'};
   }
   const s=survivalBook[key];
   return {icon:survivalIcon(key),name:s.name,effect:s.describe(s.amount(level))};
 }
 function choose(kind,key){
   if(kind!==shelf)level=shelves[kind][2];
   shelf=kind;id=key;form=0;restart();
 }
 function changeForm(i){
   if(i>=paths().length)return;
   form=i;restart();
 }
 function restart(){
   const held=[...keys];
   selected=hero();
   profile.campaign.starters[selected]=shelf==='innate'?id:selected;
   start();
   render();
   syncPause();
   if(state==='play')for(const key of held)keys.add(key);
 }
 function prepare(g){
   serial=measuredAt=0;
   g.endless=true;g.need=Infinity;g.speedFactor=speed;g.guard=1;g.moveHint=false;
   // A common weapon, partner or combo runs alone. Its normal cooldown,
   // targeting, hit accounting and rendering are still driven by combatStep.
   if(shelf!=='innate'){
     g.fire=Infinity;g.firearm=g.sewing=null;
     g.upgrade[g.primary]=0;
     g.weapons=shelf==='common'?[id]:[];
   }
   if(isWeapon()){
     g.upgrade[id]=rank();
     if(form)g.evolved[id]=paths()[form];
   }else if(shelf==='ally'){
     g.team=[{id,lv:level,link:!!form,cool:0,volleys:0}];
   }else if(shelf==='pair'){
     g.comboSkill=pair(id);
   }else{
     g.upgrade.survival=level;
   }
   const passive=$('labPassive').value;
   if(passive)for(let i=0;i<Number($('labRank').value);i++)upgradeSkill(passive);
   g.nextPracticeStars=passive==='pull'?0:Infinity;
   g.banner=0;
   const initial={single:1,group:12,crowd:40}[pattern];
   for(let i=0;i<initial;i++)target(g,true);
   g.spawn=.25;
 }
 function target(g,initial){
   const i=serial++,fixed=pattern==='single';
   const a=-PI/2+i*2.39996;
   const r=fixed?56:initial?60+Math.sqrt(i)*27:185+i%5*12;
   const m=spawn(a,r),hp=fixed?100000:pattern==='crowd'?14:28;
   Object.assign(m,{big:fixed,fast:false,foe:null,variant:null,hp,max:hp,
     speed:fixed?0:40+i%4*6,r:fixed?23:15});
   if(fixed)m.anchor={x:m.x,y:m.y};
 }
 function wave(g){
   // Give the pickup-radius passive a visible effect without granting a level.
   if(g.t>=g.nextPracticeStars){
     g.nextPracticeStars=g.t+4;
     g.stars=[];
     for(let i=0;i<9;i++){
       const a=i*TAU/9,r=85+15*i;
       g.stars.push({x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r,age:0,value:1});
     }
   }
   if(shelf==='survival'&&survivalReady(g)&&g.t-g.survival.readyAt>=.35){
     // Exercise even the lethal-hit passive through the real damage check.
     g.hp=g.maxHP;g.guard=0;
     takeDamage(g,g.maxHP*(id==='glass'?1:.65));
     g.guard=1;
   }
   if(pattern==='single'){
     const m=g.mobs[0];
     if(!m)target(g,true);
     else Object.assign(m,m.anchor);
   }else if(g.spawn<=0){
     const crowd=pattern==='crowd';
     if(g.mobs.length<(crowd?64:18))target(g,false);
     g.spawn+=crowd?.06:.2;
   }
 }
 function refresh(g){
   if(g.t<measuredAt&&state==='play')return;
   measuredAt=g.t+.1;
   const set=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value};
   set('labTime',timeText(Math.floor(g.t)));
   if(shelf==='survival'){
     set('labTotal',Math.ceil(g.hp)+' / '+g.maxHP);
     set('labDps',survivalEffectText(g)||'—');
     set('labKills',Math.max(0,Math.ceil(g.survival.readyAt-g.t))+'초');
   }else{
     let total=0;
     for(const value of g.damageBySkill.values())total+=value;
     set('labTotal',Math.round(total).toLocaleString('ko-KR'));
     set('labDps',(g.t?total/g.t:0).toFixed(1));
     set('labKills',String(g.kills));
   }
   $('hp').style.width=g.hp/g.maxHP*100+'%';
   $('playerHealth').setAttribute('aria-valuenow',Math.ceil(g.hp));
   $('playerHealth').setAttribute('aria-valuemax',g.maxHP);
 }
 function choice(host,key,label,active,fn){
   const b=press($(host),'',label,fn);
   b.id=host+'-'+key;
   b.setAttribute('aria-pressed',active);
   return b;
 }
 function render(){
   const focus=document.activeElement.id;
   const portrait=$('figure-'+hero());
   if($('labArt').firstChild?.src!==portrait.src){
     const art=portrait.cloneNode();art.removeAttribute('id');art.hidden=false;art.alt='';
     $('labArt').replaceChildren(art);
   }
   const [name,items,max]=shelves[shelf];
   const current=entry(id,paths()[form]);
   $('labCurrent').replaceChildren(current.icon);
   const text=ui($('labCurrent'),'div');
   const who=shelf==='pair'?pair(id).ids.map(h=>friends[h].name).join(' × '):
      shelf==='ally'?friends[id].name:friends[hero()].name;
   ui(text,'small','',who+'  ·  '+(max?'Lv.'+rank():name)+(form&&isWeapon()?'  ·  진화':''));
   ui(text,'b','',current.name);
   for(const host of ['labTabs','labLibrary','labLevels','labForms','labQuick','labTargets'])$(host).replaceChildren();
   for(const [key,[label,ids]] of Object.entries(shelves)){
     choice('labTabs',key,label,shelf===key,()=>{if(shelf!==key)choose(key,ids[0])});
   }
   $('labLibrary').dataset.category=shelf;
   for(const key of items){
     const item=entry(key,null);
     const b=choice('labLibrary',key,'',key===id,()=>choose(shelf,key));
     b.append(item.icon);
     ui(b,'span','',item.name);
     const owner=shelf==='innate'?weaponOwner[key]:shelf==='survival'||shelf==='ally'?key:null;
     if(owner)b.title=friends[owner].name+' · '+item.name;
   }
   $('labLevels').hidden=!max;
   if(max)ui($('labLevels'),'b','','레벨');
   for(let n=1;n<=max;n++){
     const b=choice('labLevels',n,String(n),rank()===n,()=>{
       level=n;if(isWeapon())form=0;restart();
     });
     b.setAttribute('aria-label','레벨 '+n+(isWeapon()?' 기본형':''));
   }
   const forms=paths();
   for(const [i,path] of forms.entries()){
     const item=entry(id,path);
     const row=forms.length>1?choice('labForms',i,'',form===i,()=>changeForm(i)):ui($('labForms'),'div');
     row.append(item.icon);
     const info=ui(row,'span');
     const line=ui(info,'b','',item.name);
     if(isWeapon()&&path)ui(line,'small','',passiveBook[path][0]);
     if(shelf==='ally')ui(line,'small','',path?'연계 효과':'기본');
     if(shelf==='pair')ui(line,'small','',who);
     ui(info,'span','',item.effect);
     if(forms.length>1){
       ui(row,'kbd','',String(i+1));
       const quick=choice('labQuick',i,!i?'기본':isWeapon()?'진화 '+i:'연계',i===form,()=>changeForm(i));
       quick.title=item.name;
     }
   }
   if(forms.length===1)press($('labQuick'),'','다시 발동',restart);
   $('labMeters').classList.toggle('survival',shelf==='survival');
   const labels=shelf==='survival'?['연습 시간','체력','효과','재사용']:['연습 시간','총 피해','초당 피해','처치'];
   for(const [i,label] of labels.entries())$('labMeters').children[i].firstChild.nodeValue=label;
   ui($('labTargets'),'b','','대상');
   for(const [p,label] of Object.entries(patterns)){
     choice('labTargets',p,label,p===pattern,()=>{pattern=p;restart()});
   }
   const buff=$('labPassive').value;
   $('labRank').disabled=!buff;
   $('labNote').textContent=shelf==='survival'?'자동으로 피해를 받아 발동합니다. 다시 시작하면 즉시 재시험합니다.':
     buff?passiveBook[buff][0]+' · '+passiveBook[buff][3]+' '+passiveAmount(buff,game.upgrade[buff]):
     '무적 연습 · 설정을 바꾸면 같은 배치로 다시 시작합니다.';
   if(focus&&$(focus))$(focus).focus({preventScroll:true});
 }
 function syncPause(){
   const stop=paused||editing;
   if(stop!==(state==='labPaused')){
     state=stop?'labPaused':'play';
     resetInput();last=performance.now();bank=0;soundtrack.sync();
   }
   $('labResume').hidden=!paused||editing;
   $('labPause').setAttribute('aria-label',paused?'계속하기':'일시 정지');
   $('labPause').classList.toggle('stopped',paused);
   $('labPause').title=(paused?'계속하기':'일시 정지')+' (Space)';
 }
 function pause(){if(!editing){paused=true;syncPause()}}
 function toggle(){paused=!paused;syncPause()}
 function editor(open){
   editing=narrow.matches&&open;
   $('labPanel').classList.toggle('open',editing);
   $('frame').inert=editing;
   syncPause();
   if(editing)$('labTabs-'+shelf).focus({preventScroll:true});
   else if(narrow.matches)$('labOpen').focus({preventScroll:true});
 }
 function keydown(e){
   if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return;
   const key=e.key.toLowerCase();
   if(!['escape',' ','r','1','2','3'].includes(key))return;
   e.stopImmediatePropagation();
   if(editing&&key==='escape'){editor(false);return}
   if(editing&&key===' ')return;
   e.preventDefault();
   if(e.repeat)return;
   if(key==='escape'||key===' ')toggle();
   else if(key==='r')restart();
   else changeForm(Number(key)-1);
 }
 function mount(){
   const content=$('labTemplate').content.cloneNode(true);
   document.body.append(content.querySelector('#labPanel'));
   $('frame').append(content);
   for(const [p,[name]] of Object.entries(passiveBook))$('labPassive').add(new Option(name,p));
   for(let n=1;n<=PASSIVE_MAX;n++)$('labRank').add(new Option('Lv.'+n,n));
   $('labRank').value=String(REQUIRED_RANK);
   $('labPassive').onchange=$('labRank').onchange=restart;
   $('labPause').onclick=$('labResume').onclick=toggle;
   $('labRetry').onclick=restart;
   $('labOpen').onclick=()=>editor(true);
   $('labClose').onclick=()=>editor(false);
   $('labSpeed').onclick=()=>{
     speed=speed===1?2:speed===2?.5:1;
     game.speedFactor=speed;$('labSpeed').textContent=speed+'×';
   };
   $('labSound').onclick=()=>{
     sound=!sound;$('labSound').setAttribute('aria-pressed',sound);
     if(sound)wakeAudio();else soundtrack.sync();
   };
   narrow.addEventListener('change',()=>editor(false));
   window.addEventListener('keydown',keydown,true);
   battleFX.transparency=0;profile.dispatched=true;
   resize();restart();
 }
 return {mount,prepare,refresh,wave,pause};
}
