'use strict';
const witches={
 gear:{
   sheet:'hero',title:'기계장치',style:'전방 부채꼴 사격',
   alternate:'cutter',altStyle:'근접 타격과 둔화',health:100,art:'dutygear.webp'
 },
 glass:{
   sheet:'jieun',title:'유리',style:'적 사이로 튕기는 파편',
   alternate:'focus',altStyle:'단일 표적 집중 빔',health:90,speed:.10,art:'dutyglass.webp'
 },
 thread:{
   sheet:'minji',title:'재봉',style:'근접 부채꼴 베기',
   alternate:'rend',altStyle:'원거리 2연속 재단',health:120,guard:.1,
   art:'dutythread.webp'
 },
 spore:{
   sheet:'sujin',title:'약초',style:'씨눈 3개로 연쇄 폭발',
   alternate:'tea',altStyle:'전방에 찻물 끼얹기',health:110,pull:20,art:'dutyspore.webp'
 }
};
function starterPair(hero){return [hero,witches[hero].alternate]}
const weaponOwner=Object.fromEntries(Object.keys(witches).flatMap(hero=>starterPair(hero).map(id=>[id,hero])));
function chosenWeapon(hero){return profile.campaign.starters[hero]}
let selected='gear';
function initRoster(){
 for(const [id,w] of Object.entries(witches)){
   const figure=img[w.art.split('.')[0]];
   figure.id='figure-'+id;figure.alt=friends[id].name;
   $('art').append(figure);
   const b=document.createElement('button'),label=document.createElement('span');
   const photo=document.createElement('div'),portrait=figure.cloneNode();
   portrait.removeAttribute('id');portrait.alt='';
   photo.className='photo';photo.append(portrait);
   b.id='pick-'+id;label.textContent=friends[id].name;
   b.append(photo,label);
   b.onclick=()=>{selectWitch(id);soundtrack.greet(id)};$('roster').append(b);
 }
 $('inspectWitch').onclick=showWitchSheet;
 $('inspectWitch').disabled=false;
 selectWitch(selected);
}
// The roster compares innate traits. The sheet adds the same bonuses as a sortie.
const witchAttributes={
 health:{name:'체력',icon:()=>skillTile(img.engravings,1,7),format:n=>String(n)},
 speed:{name:'이동 속도',icon:()=>skillIcon('speed',null),format:n=>'+'+statValue(n*100)+'%'},
 guard:{name:'피해 감소',icon:()=>skillTile(img.engravings,2,7),format:n=>statValue(n*100)+'%'},
 pull:{name:'수집 반경',icon:()=>skillTile(img.engravings,4,7),format:n=>'+'+n}
};
function showWitchSheet(){
 const w=witches[selected],weapon=chosenWeapon(selected),skill=survivalBook[selected];
 const mods=runBonuses();
 const values={health:mods.maxHP,speed:(w.speed||0)+mods.gear.shoes/100,guard:mods.guard,pull:mods.pull};
 $('witchPortrait').replaceChildren(badge(selected));
 $('witchSheetName').textContent=friends[selected].name;
 ui($('witchSheetName'),'span','',w.title+'의 마녀');
 const body=$('witchValues');
 body.replaceChildren();
 for(const [key,{name,icon,format}] of Object.entries(witchAttributes)){
   const tr=ui(body,'tr'),label=ui(tr,'th');
   label.scope='row';label.append(icon(),key==='health'?'최대 체력':name);
   const base=format(w[key]||0),total=format(values[key]);
   ui(tr,'td','',base);
   ui(tr,'td',base===total?'':'boosted',total);
 }
 const abilities=$('witchAbilities');
 abilities.replaceChildren();
 function ability(icon,name,tag,desc){
   const row=ui(abilities,'div','witchAbility');
   row.append(icon);
   ui(row,'b','',name);
   ui(row,'small','',tag);
   ui(row,'span','',desc);
 }
 ability(skillIcon(weapon,null),weaponBook[weapon][0],'시작 무기',weaponBook[weapon][3]);
 ability(survivalIcon(selected),skill.name,'생존기 · 쿨타임 '+SURVIVAL_COOLDOWN+'초',skill.describe(skill.amount(1)).replace(' · ','\n'));
 $('witchSheet').showModal();
}
function selectWitch(id){
 if(state!=='title')return;
 selected=id;
 const w=witches[id],name=friends[id].name,weapon=chosenWeapon(id);
 for(const key in witches){
   $('pick-'+key).setAttribute('aria-pressed',key===id);
   $('figure-'+key).hidden=key!==id;
 }
 $('dutyName').textContent=name;
 $('className').textContent=w.title+'의 마녀';
 $('playStyle').replaceChildren();
 ui($('playStyle'),'strong','',weaponBook[weapon][0]);
 $('playStyle').append(' · '+(weapon===id?w.style:w.altStyle));
 const stats=$('baseStats');
 stats.replaceChildren();
 for(const [key,{name,icon,format}] of Object.entries(witchAttributes)){
   if(!w[key])continue;
   const stat=ui(stats,'span','witchStat');
   stat.append(icon());
   ui(stat,'span','',name+' ');
   ui(stat,'b','',format(w[key]));
 }
 $('survivalName').replaceChildren(survivalIcon(id),survivalBook[id].name);
 const labels=Array.from(stats.children,stat=>stat.textContent);
 $('inspectWitch').setAttribute('aria-label',[name+' 능력치 상세',$('playStyle').textContent,'기본 '+labels.join(', '),'생존기 '+survivalBook[id].name].join(', '));
 $('weaponRibbon').replaceChildren(skillIcon(weapon,null));
 selectRosterHero();
 const route=profile.campaign.route;
 $('assignment').textContent=routeNumber(route)+'　'+districts[route].name;
}
function witchState(){
 const primary=chosenWeapon(selected);
 return {hero:selected,kit:witches[selected],...loadout(primary),clocks:{},intervals:{},zones:[],mines:[],arcs:[],flasks:[],
   survival:{startedAt:0,readyAt:0,activeUntil:0,censer:null},
   firearm:primary==='gear'?{bearing:0,range:160,spin:0,speed:0}:null,
   sewing:primary==='thread'?{swing:null,side:1,stacks:0,lastHit:-Infinity}:null,
   casts:[],focusTarget:null,focusHits:0,
   specialShots:[],sweep:0,shear:null,tailor:null,tailorAngle:.38,machine:null,stormRadius:0,stormBlades:[]};
}
function weaponStats(id,n){
 switch(id){
   case 'cutter':return [75+4*n,9+4*(n-1)];
   case 'focus':return [232+8*n,5+2*(n-1)];
   case 'rend':return [49+4*n,4+2*(n-1)];
   case 'tea':return [122+6*n,6+3*(n-1)];
   case 'gear':return [n+2,2+Math.floor((n-1)/3)];
   case 'glass':case 'spore':return [2+Math.floor(n/2),2+Math.floor((n-1)/2)];
   case 'thread':return [61+4*n,5+3*(n-1)];
   case 'boomerang':return [1+Math.floor(n/2),3+Math.floor((n-1)/2)];
   case 'turret':return [Math.ceil(n/2),1+(n-1)*.25];
   case 'artillery':return [3+Math.floor(n/2),4+n];
   case 'needle':return [4+n,2+Math.floor(n/3)];
   case 'coil':return [2+n,3+n];
   case 'storm':return [61+4*n,1+n*.75];
   case 'lens':return [208+n*7,2+n];
   case 'shear':return [79+7*n,3+n*1.5];
   case 'snare':return [71+4*n,2+n];
   case 'flask':return [71+4*n,4+n*2];
   case 'mine':return [63+6*n,10+3*n];
 }
}
function weaponUpgradeText(id,n){
 const [size,power]=weaponStats(id,n),[prev,base]=weaponStats(id,n-1);
 const label=['thread','cutter','focus','tea'].includes(id)?'거리':id==='coil'?'감전':id==='needle'?'박음 횟수':id==='lens'?'길이':size>20?'반경':'발사 수';
 const changes=[];
 if(size>prev)changes.push(label+' +'+(size-prev));
 if(power>base)changes.push('피해 +'+(power-base));
 return changes.join(' · ');
}
function strongest(range){
 let best=null;
 for(const m of game.mobs)if(canHit(m)&&distance(game,m)<=range&&(!best||m.max>best.max))best=m;
 return best;
}
// Both the projected model and the pellet fan start at this muzzle. Keep
// the gun to the right of the aim line, retreating for point-blank shots.
function trackFirearm(g,target,dt,firing=false){
 const p=g.firearm,rapid=g.evolved.gear==='haste';
 if(target&&(firing||g.shot<=0)){
   const delta=angle(g,target)-p.bearing;
   const follow=firing?1:Math.min(1,dt*16);
   p.bearing+=Math.atan2(Math.sin(delta),Math.cos(delta))*follow;
   p.range+=(distance(g,target)-p.range)*follow;
 }
 const dx=Math.cos(p.bearing),dy=Math.sin(p.bearing);
 const right=Math.max(0,dx);
 const forward=Math.min((rapid?37:30)+20*right*right,p.range*.52);
 const side=(rapid?33:28)-5*right;
 p.x=g.x+dx*forward-dy*side;
 p.y=g.y+dy*forward+dx*side;
 p.aim=p.bearing-Math.atan2(side,p.range-forward);
 p.lift=26+Math.max(0,p.y-g.y)*.22+(market?.reduceMotion?0:Math.sin(g.t*4)*1.7);
 if(rapid){
   p.speed=Math.max(0,Math.min(1,p.speed+(target||g.shot>0?1:-1)*dt/.35));
   p.spin=(p.spin+dt*TAU*3*p.speed)%TAU;
 }
}
// Reuse the firing rules for paused readouts, even before a weapon finds a target.
function basicInterval(g){
 const tempo=weaponIntervalScale()*g.cooldown*g.mods[g.primary].haste;
 if(g.primary!==g.hero)return starterPeriod(g)*tempo;
 if(g.sewing){
   const interval=g.evolved.thread==='haste'?.32*(1-.05*g.sewing.stacks):.55;
   return Math.max(.12,interval*tempo);
 }
 return ({gear:.63,glass:.66,spore:.61})[g.hero]*tempo*(g.evolved[g.hero]==='haste'?.32:1);
}
function turretInterval(g,drone){return (drone?.29:.46)*g.mods.turret.haste*g.tempo}
function lensHitInterval(g){return (g.evolved.lens==='power'?.075:.4)*g.mods.lens.haste*g.tempo}
// Main hit only. Fragments, returning scissors and damage over time are separate hits.
const hitFactors={
 cutter:{haste:.34,power:.42},focus:{area:1.5,power:.4},rend:{area:1.45,haste:.75},tea:{pull:3.2,power:1.75},
 thread:{haste:.65,power:2},glass:{crit:2.4},spore:{power:2},
 artillery:{crit:2.2},needle:{crit:2.6},coil:{crit:3}};
function hitFactor(id,path){return hitFactors[id]?.[path]??1}
function scissorsReach(g){
 const [reach]=weaponStats('thread',g.upgrade.thread);
 return reach*g.area*g.mods.thread.area*(g.evolved.thread==='power'?1.35:1);
}
function startCut(g,damage){
 const s=g.sewing,dual=g.evolved.thread==='haste',heavy=g.evolved.thread==='power';
 const duration=Math.min(dual?.29:.39,g.fire);
 s.side=dual?-s.side:1;
 s.swing={start:g.t,aim:g.aim,dual,heavy,side:s.side,duration,half:1.22,reach:scissorsReach(g),source:weaponSource('thread'),
   damage:damage*hitFactor('thread',g.evolved.thread),contact:duration*(dual?.34:.43),struck:false};
}
// The two blades share one hit check. A full-circle cut has no angle limit.
function strikeCut(g,p){
 p.struck=true;
 const limit=Math.cos(p.half);
 let connected=false;
 for(const m of g.mobs){
   if(!canHit(m)||distance(g,m)>=p.reach+m.r)continue;
   const a=angle(g,m);
   if(!p.dual&&!p.circle&&Math.cos(a-p.aim)<limit)continue;
   hit(m,p.damage,'thread',p.source);
   if(p.push)displace(m,a,p.push);
   connected=true;
 }
 return connected;
}
function advanceCut(g){
 const s=g.sewing,p=s.swing;
 if(g.t-s.lastHit>2.5)s.stacks=0;
 if(!p)return;
 const age=g.t-p.start;
 if(!p.struck&&age>=p.contact){
   sfx('thread',p.dual?.76:1);
   g.shot=.12;
   const connected=strikeCut(g,p);
   // Charge once per connected swing, independent of crowd size.
   if(p.dual&&connected){
     s.stacks=Math.min(8,s.stacks+1);s.lastHit=g.t;
   }
 }
 if(age>=p.duration)s.swing=null;
}
function advanceShear(g){
 const p=g.shear,age=g.t-p.start;
 if(!p.struck&&age>=p.contact){
   sfx('shear');
   strikeCut(g,p);
 }
 if(age>=p.duration)g.shear=null;
}
function tailorRadius(r){return r*.2}
// Pick a new cutting line through a visible enemy each trip. Store its ends
// relative to the camera so the scissors stay in view while the witch runs.
function startTailor(g,r,damage,source){
 const width=tailorRadius(r),scale=Math.min(1.25,r/128),pad=70*scale;
 const side=W/2-pad,top=96+pad-H*HERO_Y,bottom=H*(1-HERO_Y)-90-pad;
 let aim=g.tailorAngle;
 const probe={x:g.x-78*Math.sin(aim),y:g.y+78*Math.cos(aim)};
 let x,y,best=Infinity;
 for(const m of g.mobs){
   if(!canHit(m))continue;
   const d=distance(m,probe);
   if(d>=best)continue;
   const dx=m.x-g.x,dy=m.y-g.y;
   const px=Math.max(-side,Math.min(side,dx)),py=Math.max(top,Math.min(bottom,dy));
   if(hypot(dx-px,dy-py)>=width+m.r)continue;
   best=d;x=px;y=py;
 }
 if(best===Infinity)return false;
 g.tailorAngle=(aim+2.4)%TAU;
 // A line grazing a corner would turn almost immediately. Cut inwards instead.
 function end(sign){
   const dx=sign*Math.cos(aim),dy=sign*Math.sin(aim);
   const t=Math.min(dx?((dx>0?side:-side)-x)/dx:Infinity,dy?((dy>0?bottom:top)-y)/dy:Infinity);
   return {x:x+dx*t,y:y+dy*t};
 }
 let from=end(-1),to=end(1);
 if(distance(from,to)<Math.min(side*1.5,(bottom-top)*.8)){
   aim=Math.atan2(-y,-x);from=end(-1);to=end(1);
 }
 g.tailor={from,to,x:g.x+from.x,y:g.y+from.y,aim,damage,source,width,scale,
   age:0,turn:0,duration:skillInterval('shear')*.94,hits:new Set(),returning:false};
 sfx('shear');
 return true;
}
function moveTailor(g,dt){
 const p=g.tailor;
 p.age+=dt;
 const t=Math.min(1,p.age/p.duration);
 // Pause at the far end to turn the blades. Each pass can cut each foe once.
 p.turn=Math.min(1,Math.max(0,(t-.45)/.1));
 if(t>=.55&&!p.returning){
   p.returning=true;p.hits.clear();sfx('shear');
 }
 const u=Math.min(1,(p.returning?1-t:t)/.45);
 const f=u-.055*Math.sin(TAU*u);
 const next={x:g.x+p.from.x+(p.to.x-p.from.x)*f,y:g.y+p.from.y+(p.to.y-p.from.y)*f};
 for(const m of g.mobs){
   if(!canHit(m)||p.hits.has(m)||!onAttackLine(m,p,next,p.width))continue;
   p.hits.add(m);
   hit(m,p.damage,'thread',p.source);
 }
 p.x=next.x;p.y=next.y;
 if(t>=1)g.tailor=null;
}
function witchFire(target){
 if(game.primary!==game.hero)return fireStarter(game,target);
 const g=game,u=g.upgrade,hero=g.hero,path=g.evolved[hero];
 const [count,base]=weaponStats(hero,u[hero]),mod=g.mods[hero],damage=base*mod.power;
 const focus=path==='crit'||path==='speed'||path==='power',rapid=hero==='gear'&&path==='haste';
 if(path==='crit')target=strongest(255*mod.area)||target;
 g.aim=angle(g,target);
 if(!g.walk)g.face=g.aim;
 g.fire=g.intervals[hero]=basicInterval(g);
 if(g.sewing)return startCut(g,damage);
 g.shot=.12;
 if(hero==='gear'){
   trackFirearm(g,target,0,true);
   const gun=g.firearm;
   spray(gun,gun.aim,(rapid?5:count)+mod.count,rapid?.32:.57+.073*u.gear,{damage,shatter:path==='pierce',lift:gun.lift,pierce:mod.pierce,source:weaponSource(hero)});
   return sfx(rapid?'gatling':'gear');
 }
 const n=count+mod.count;
 const spacing=focus?.058:.24;
 for(let i=0;i<n;i++){
   let a=g.aim+(i-Math.floor(n/2))*spacing;
   if(hero==='glass'&&!focus&&i){
     const next=g.mobs.find(m=>canHit(m)&&m!==target&&distance(m,g)<220*mod.area&&Math.abs(Math.sin(angle(g,m)-a))<.3);
     if(next)a=angle(g,next);
   }
   g.specialShots.push({type:hero,x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),damage,time:0,hits:[],returning:false,source:weaponSource(hero)});
 }
 sfx(hero);
}
function redirect(b,m){
 const a=angle(b,m);b.dx=Math.cos(a);b.dy=Math.sin(a);
}
function moveSpecials(dt){
 const g=game,e=g.evolved;
 for(const b of g.specialShots){
   const scissors=b.type==='boomerang',glass=b.type==='glass';
   market?.trace(b);
   b.time+=dt;
   if(scissors&&b.time>=.43*g.mods.boomerang.area){
     if(!b.returning){b.returning=true;b.hits=[]}
     if(distance(g,b)<10){b.dead=true;continue}
     redirect(b,g);
   }
   const advance=dt*(b.returning?625:490);
   b.x+=b.dx*advance;b.y+=b.dy*advance;
   for(const m of g.mobs){
     if(!canHit(m)||distance(m,b)>m.r+(scissors?11:5)||b.hits.includes(m))continue;
     b.hits.push(m);
     if(scissors){
       hit(m,b.damage*(b.returning&&e.boomerang==='speed'?3:1),'thread',b.source);
     }else if(glass){
       hit(m,b.damage*(b.hits.length===1?hitFactor('glass',e.glass):1),g.hero,b.source);
       if(!canPierce(b.hits.length-1-g.mods.glass.pierce-(e.glass==='pierce'?4:0))){b.dead=true;break}
       let close=null,range=(e.glass==='pierce'?245:150)*g.mods.glass.area;
       for(const other of g.mobs){
         if(!canHit(other)||b.hits.includes(other))continue;
         const d=distance(other,b);if(d<range){close=other;range=d}
       }
       if(!close)b.dead=true;else{redirect(b,close);sfx('reflect')}
       break;
     }else{
       const radius=(e.spore==='area'?64:35)*g.area*g.mods.spore.area;
       ring(b,'#b5ea7b',radius);
       for(const other of g.mobs)if(distance(b,other)<radius+other.r){
         seed(other,0,b.source);
         if(e.spore==='power')seed(other,0,b.source);
         hit(other,other===m?b.damage*hitFactor('spore',e.spore):g.mods.spore.power,g.hero,b.source);
       }
       if(b.hits.length>g.mods.spore.pierce){b.dead=true;break}
     }
   }
 }
 g.specialShots=g.specialShots.filter(b=>{
   if(!b.dead&&b.time<1.25*g.mods[b.type].area)return true;
   market?.finishTrace(g,b);
   return false;
 });
}
function displace(m,a,step){
 if(m.phased||m.anchored||m.wind>0||m.dash>0||m.kind==='boss'||stoppedByClock(game,m))return;
 if(m.foe===localFoes.brute)step*=.25;
 m.x+=step*Math.cos(a);m.y+=step*Math.sin(a);market?.resolve(game.shops,m);
}
function zone(type,pos,r,damage,life,tick=0){
 game.zones.push({type,x:pos.x,y:pos.y,r,damage,life:life*game.duration,tick,source:pos.source});
}
function groundMagic(dt){
 const g=game;
 for(const p of g.mines){
   p.life-=dt;
   if(p.life>0&&!g.mobs.some(m=>canHit(m)&&distance(p,m)<m.r+30))continue;
   p.life=0;
   for(const m of g.mobs){
     const d=distance(p,m);
     if(p.path==='pull'&&d<p.r*1.85)displace(m,angle(m,p),d*.8);
     if(distance(m,p)<p.r+m.r)hit(m,p.damage,'gear',p.source);
   }
   g.effects.push({x:p.x,y:p.y,life:.35,r:p.r});
   if(distance(p,g)<250)sfx('powder');
   if(p.path==='speed')zone('fire',p,p.r,p.damage*.24,2);
 }
 g.mines=g.mines.filter(p=>p.life>0);
 for(const p of g.zones){
   p.life-=dt;p.tick-=dt;
   if(p.tick>0)continue;
   p.tick=.48;
   for(const m of g.mobs)if(canHit(m)&&distance(p,m)<p.r+m.r){
     if(p.type==='root')m.boundUntil=Math.max(m.boundUntil||0,g.t+.68);
     hit(m,p.damage,p.source==='combo'?'glass':p.type==='fire'?'gear':'spore',p.source);
   }
 }
 g.zones=g.zones.filter(p=>p.life>0);
 g.arcs=g.arcs.filter(p=>(p.life-=dt)>0);
}
function castCoil(n,damage,path){
 const g=game,sky=path==='crit',seen=new Set();
 const mod=g.mods.coil,source=weaponSource('coil');
 let from=g,to=sky?strongest(270*mod.area):nearest(g,245*mod.area);
 if(!to)return false;
 sfx('coil');
 if(sky)heavyImpact(to);
 const steps=(sky?3:path==='speed'?n*2:n)+mod.count;
 for(let i=0;to&&i<steps;i++){
   const x=sky?to.x-53+53*i:from.x,y=sky?to.y-240:from.y;
   g.arcs.push({x,y,tx:to.x,ty:to.y,life:.24});
   if(path==='speed')to.slow=1.1;
   hit(to,damage*hitFactor('coil',path),'glass',source);
   if(sky){if(to.hp<=0)to=strongest(270*mod.area);continue}
   seen.add(to);from=to;to=null;let near=152*mod.area;
   for(const m of g.mobs)if(canHit(m)&&!seen.has(m)){
     const d=distance(from,m);if(d<near){to=m;near=d}
   }
 }
 return true;
}
// The flask keeps its original aim even if the witch or target moves.
function moveFlasks(dt){
 const g=game;
 if(!g.flasks.length)return;
 for(const p of g.flasks){
   const airborne=p.age<p.flight;
   p.age+=dt;
   if(!airborne||p.age<p.flight)continue;
   sfx('smash');
   for(const m of g.mobs)if(canHit(m)&&distance(p,m)<p.r+m.r){
     for(let i=0;i<(p.path==='power'?3:1);i++)seed(m,0,p.source);
     hit(m,p.damage,'spore',p.source);
   }
   if(p.path==='duration')zone('poison',p,p.r,p.damage*.42,3);
 }
 g.flasks=g.flasks.filter(p=>p.age<p.flight+.62);
}
function stormCount(lv){return Math.ceil(lv/2)+2}
function launchBlades(g,lv){
 const n=stormCount(lv),turn=rand()*TAU;
 for(let i=0;i<n;i++){
   const a=turn+(i+.55*(rand()-.5))*TAU/n;
   g.stormBlades.push({type:'glass',x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),
     speed:960+rand()*240,path:[],bounce:-1});
 }
 sfx('scatter');
}
function moveStormBlades(g,dt){
 const left=g.x-W/2+14,right=g.x+W/2-14;
 const top=g.y-H*HERO_Y+104,bottom=g.y+H*(1-HERO_Y)-(g.boss||g.bossWarning?86:14);
 const cooldown=skillInterval('storm');
 for(const b of g.stormBlades){
   // Reframe after a resize or camera movement without dealing a phantom line hit.
   if(b.x<left||b.x>right||b.y<top||b.y>bottom){
     b.x=Math.max(left,Math.min(right,b.x));b.y=Math.max(top,Math.min(bottom,b.y));
     b.path.length=0;
   }
   let travel=b.speed*dt;
   while(travel>0){
     const tx=b.dx?((b.dx>0?right:left)-b.x)/b.dx:Infinity;
     const ty=b.dy?((b.dy>0?bottom:top)-b.y)/b.dy:Infinity;
     const step=Math.max(0,Math.min(travel,tx,ty));
     if(step>0){
       const from={x:b.x,y:b.y};
       if(b.path.length>=6)b.path.shift();
       b.path.push(from);
       b.x+=b.dx*step;b.y+=b.dy*step;
       for(const m of g.mobs){
         if(canHit(m)&&!(m.bladeUntil>g.t)&&onAttackLine(m,from,b,b.r)){
           m.bladeUntil=g.t+cooldown;
           hit(m,b.damage,'glass',b.source);
         }
       }
       travel-=step;
     }
     if(step<tx&&step<ty)break;
     if(tx<=ty)b.x=b.dx>0?right:left;
     if(ty<=tx)b.y=b.dy>0?bottom:top;
     // Scatter back into the field. Keep both components away from grazing
     // angles so a shard cannot skate along an edge or stick in a corner.
     const a=.27+rand()*(PI/2-.54);
     const sx=b.x<=left?1:b.x>=right?-1:Math.sign(b.dx||1)*(rand()<.25?-1:1);
     const sy=b.y<=top?1:b.y>=bottom?-1:Math.sign(b.dy||1)*(rand()<.25?-1:1);
     b.dx=sx*Math.cos(a);b.dy=sy*Math.sin(a);
     b.bounce=g.t;b.bx=b.x;b.by=b.y;
   }
 }
}
// Waiting for a target is not a cooldown. Keep the existing polling cadence.
const targetRetry={needle:.1,artillery:.15,boomerang:.08,shear:.08,coil:.14,flask:.12,snare:.12};
const castPeriods={turret:6,artillery:5.2,storm:.39,lens:.06,boomerang:.74,shear:1.16,needle:2.75,coil:2.1,mine:1.82,flask:3.2,snare:3.7};
function castPeriod(id){
 if(id==='needle'&&game.evolved.needle==='pierce')return 0;
 if(id==='storm'&&game.evolved.storm==='haste')return .195;
 if(id==='mine'&&game.evolved.mine==='speed')return .62;
 return castPeriods[id];
}
function skillInterval(id,wait=castPeriod(id)){return wait*weaponIntervalScale()*game.mods[id].haste}
function castSkill(id,lv){
 const g=game,path=g.evolved[id],[size,base]=weaponStats(id,lv),mod=g.mods[id];
 const r=size*g.area*mod.area,damage=base*mod.power,source=weaponSource(id);
 switch(id){
   case 'turret':{
     if(path==='haste'){
       if(!g.guns.some(o=>o.drone))for(const side of [-1,1])deployGun(size+mod.count,damage,path,side);
     }else deployGun(size+mod.count,damage,path);
     break;
   }
   case 'artillery':
     if(!artillery(size,damage,path,mod.area,mod.count))return targetRetry[id];
     break;
   case 'storm':
     if(path==='haste'){
       g.stormRadius=0;
       if(!g.stormBlades.length)launchBlades(g,lv);
       for(const b of g.stormBlades){b.damage=damage;b.r=r*.14;b.source=source}
       break;
     }
     if(!g.stormRadius)sfx('scatter');
     g.stormRadius=r*(path==='pull'?1.52:1);
     for(const m of g.mobs)if(canHit(m)&&distance(m,g)<g.stormRadius+m.r){
       if(path==='pull')m.slow=.65;
       hit(m,damage,'glass',source);
     }
     break;
   case 'lens':{
     if(!g.beamLength)sfx('ray');
     g.beamLength=r;
     const hot=path==='power';
     for(const m of g.mobs){
       const ang=angle(g,m)-g.sweep,d=distance(g,m);
       if(canHit(m)&&d<r&&(path==='area'||Math.cos(ang)>0)&&Math.abs(Math.sin(ang))*d<m.r+(hot?24:13)&&!(m.laser>g.t)){
         hit(m,damage,'glass',source);m.laser=g.t+lensHitInterval(g);
       }
     }
     break;
   }
   case 'boomerang':{
     const mark=nearest(g,215*mod.area);if(!mark)return targetRetry[id];
     const n=size+mod.count+(path==='area'?3:0);
     const spread=path==='area'?.49:path==='speed'?.058:.24;
     const aim=angle(g,mark);
     for(let i=0;i<n;i++){
       const a=aim+(i-Math.floor(n/2))*spread;
       g.specialShots.push({type:id,x:g.x,y:g.y,dx:Math.cos(a),dy:Math.sin(a),damage,time:0,hits:[],returning:false,source});
     }
     sfx('boomerang');
     break;
   }
   case 'shear':{
     if(path==='haste'){
       if(!startTailor(g,r,damage,source))return targetRetry[id];
       break;
     }
     const target=nearest(g,r+15);
     if(!target)return targetRetry[id];
     const circle=path==='area';
     g.shear={start:g.t,aim:angle(g,target),circle,reach:r,half:Math.acos(-.3),damage,source,
       duration:circle?.27:.34,contact:circle?0:.15,push:circle?47:22,struck:false};
     if(circle)advanceShear(g);
     break;
   }
   case 'needle':
     if(!startMachine(g,path,size+mod.count,damage,source)&&path!=='pierce')return targetRetry[id];
     break;
   case 'coil':
     if(!castCoil(size,damage,path))return targetRetry[id];
     break;
   case 'mine':
     sfx('barrel');
     g.mines.push({x:g.x,y:g.y,r,damage,path,life:6*g.duration,source,aim:Math.cos(g.face)<0?-3*PI/4:-PI/4});
     break;
   case 'flask':{
     const mark=cluster(240);if(!mark)return targetRetry[id];
     const bearing=angle(g,mark);
     g.flasks.push({x:mark.x,y:mark.y,sx:g.x+10*Math.cos(bearing),sy:g.y+7*Math.sin(bearing),
       age:0,flight:.4+.0011*distance(g,mark),r,damage,path,source});
     sfx('toss');
     break;
   }
   case 'snare':{
     const mark=cluster(240);if(!mark)return targetRetry[id];
     const p={x:mark.x,y:mark.y,source};
     sfx('vine');
     ring(p,'#a6ef71',r);
     burst(p,'#a6ef71',15);
     for(const m of g.mobs)if(canHit(m)&&distance(p,m)<(path==='pull'?1.65*r:r)+m.r){
       if(path==='pull')displace(m,angle(m,p),distance(m,p)*.76);
       m.boundUntil=g.t+(1.5+.24*lv)*g.duration;
       seed(m,0,p.source);
       hit(m,damage,'spore',p.source);
     }
     if(path==='duration')zone('root',p,r,damage*.42,3);
     break;
   }
 }
 return castPeriod(id);
}
function witchSkills(dt){
 const g=game;
 moveFlasks(dt);
 g.sweep=g.t*3;
 if(g.shear)advanceShear(g);
 for(const id of g.weapons){
   if(id===g.primary)continue;
   if(id==='needle'&&g.machine?.path==='pierce'&&!g.machine.done)continue;
   g.clocks[id]=(g.clocks[id]||0)-dt;
   if(g.clocks[id]<=0){
     const wait=castSkill(id,g.upgrade[id]);
     g.clocks[id]=skillInterval(id,wait);
     g.intervals[id]=wait===targetRetry[id]?0:g.clocks[id];
   }
 }
 if(g.machine)advanceMachine(g,dt);
 if(g.tailor)moveTailor(g,dt);
 if(g.stormBlades.length)moveStormBlades(g,dt);
 groundMagic(dt);
 moveSpecials(dt);
}

