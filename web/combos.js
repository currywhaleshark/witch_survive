'use strict';
// The two partners cast the original basic combo. Only combat time advances it.
const COMBO_INTERVAL=3.5;
const pairSkills=[
 {ids:['glass','spore'],key:'lens',icon:'combo_glass_herb.png',name:'돋보기 덩굴 화형',desc:'덩굴로 묶은 적을 불태우고 화염 지대를 남긴다.',cue:'vine',delay:.6,count:1,step:0,r:112},
 {ids:['gear','thread'],key:'kegs',icon:'combo_machinery_sewing.png',name:'화약통 꿰매붙이기',desc:'적에게 화약통 5개를 꿰매 연쇄 폭발로 밀어낸다.',cue:'stitch',delay:.82,count:5,step:.18,r:68},
 {ids:['gear','spore'],key:'dust',icon:'combo_herb_machinery.png',name:'분진 점화',desc:'포자 구름을 폭발시키고 4초간 적을 늦춘다.',cue:'mist',delay:.54,count:1,step:0,r:130},
 {ids:['glass','thread'],key:'mirrors',icon:'combo_glass_sewing.png',name:'반사 시침',desc:'거울 사이를 튕기는 바늘로 적을 묶고 출혈을 일으킨다.',cue:'reflect',delay:.46,count:6,step:.18,r:26},
 {ids:['gear','glass'],key:'panes',icon:'combo_glass_machinery.png',name:'판유리 연쇄 파쇄',desc:'판유리 3장을 차례로 깨뜨려 파편으로 출혈을 일으킨다.',cue:'scatter',delay:.64,count:3,step:.3,r:76},
 {ids:['spore','thread'],key:'seam',icon:'combo_herb_sewing.png',name:'씨앗 달린 홈질',desc:'실로 묶고 네 곳에서 덩굴을 휘둘러 출혈과 둔화를 건다.',cue:'stitch',delay:.6,count:4,step:.16,r:76}
];
function pairSkill(team){
 return team.length===2?pairSkills.find(s=>s.ids.every(id=>team.some(p=>p.id===id))):null;
}
function comboInterval(){return COMBO_INTERVAL*weaponIntervalScale()}
function comboIcon(skill){
 const icon=img[skill.icon.split('.')[0]].cloneNode();
 icon.alt='';icon.className='comboIcon';
 return icon;
}
function showComboGuide(list){
 const g=game,compatible=skill=>g.team.every(p=>skill.ids.includes(p.id));
 const skills=pairSkills.filter(skill=>!skill.ids.includes(g.hero));
 skills.sort((a,b)=>Number(compatible(b))-Number(compatible(a)));
 list.classList.add('pairGuide');
 for(const skill of skills){
   const pair=ui(list,'article','guideCard');
   const locked=!compatible(skill),active=g.comboSkill===skill;
   if(locked)pair.classList.add('unavailable');
   else if(active)pair.classList.add('linked');
   else if(g.team.length)pair.classList.add('forming');
   const heading=ui(pair,'h3','',skill.name);
   heading.prepend(comboIcon(skill));
   if(active)ui(heading,'small','','연계 중');
   else if(locked)ui(heading,'small','','편성 불가');
   else if(g.team.length===2){
     const remaining=g.team.reduce((sum,p)=>sum+ALLY_MAX-p.lv,0);
     ui(heading,'small','',remaining+'단계 남음');
   }
   const team=ui(pair,'div','guideTeam');
   for(const id of skill.ids){
     const member=g.team.find(p=>p.id===id);
     const who=ui(team,'span','guideMember');
     who.append(badge(id));
     const info=ui(who,'span','',friends[id].name);
     if(member){
       ui(info,'small','','Lv.'+member.lv);
       rankMarks(info,member.lv,ALLY_MAX);
     }
   }
   ui(pair,'p','',skill.desc);
 }
}
function comboSlow(m,seconds){
 if(m.kind==='boss')m.comboSlowUntil=game.t+seconds;
 else m.slow=Math.max(m.slow,seconds);
}
function comboBind(m,seconds){
 if(m.kind==='boss'){comboSlow(m,seconds);return}
 m.boundUntil=Math.max(m.boundUntil||0,game.t+seconds*(m.kind==='elite'?.5:1));
}
const mirrorPath=[0,2,1,3,2,0,1];
function beginCombo(g,target){
 const skill=g.comboSkill,{key,r,delay,step,count}=skill;
 const c={skill,x:target.x,y:target.y,start:g.t,points:[],beat:0,wounds:new Set(),ticks:0,
   power:60,last:delay+step*(count-1)};
 g.comboCasts.push(c);
 if(!g.comboNext)announce('연계기 · '+skill.name);
 g.comboPeriod=comboInterval();
 g.comboNext=g.t+g.comboPeriod;
 sfx(skill.cue);
 const aim=angle(g,target);
 const point=(a,d)=>({x:c.x+Math.cos(a)*d,y:c.y+Math.sin(a)*d});
 const nearby=g.mobs.filter(m=>canHit(m)&&distance(m,c)<r+m.r);
 if(key==='kegs'){
   const foes=g.mobs.filter(m=>canHit(m)&&distance(m,c)<125).sort((a,b)=>distance(a,c)-distance(b,c));
   for(let i=0;i<count;i++){
     const p=point(aim+i*TAU/count,58);
     if(foes[i])Object.assign(p,{x:foes[i].x,y:foes[i].y,foe:foes[i]});
     c.points.push(p);
   }
 }else if(key==='mirrors'){
   for(let i=0;i<4;i++)c.points.push(point(aim+i*PI/2,102));
 }else if(key==='panes'||key==='seam'){
   for(let i=0;i<count;i++)c.points.push(point(aim,(i-(count-1)/2)*58));
   if(key==='seam')for(const m of g.mobs){
     if(canHit(m)&&onAttackLine(m,c.points[0],c.points[3],30)){comboBind(m,1.8);hit(m,c.power*.3,'thread','combo')}
   }
 }else if(key==='lens'){
   for(const m of nearby){comboBind(m,2);hit(m,c.power*.3,'spore','combo')}
 }else if(key==='dust')for(const m of nearby)comboSlow(m,1);
}
function comboImpact(c,i){
 const {key,r}=c.skill,points=c.points,p=points[i]||c;
 const from=points[mirrorPath[i]],to=points[mirrorPath[i+1]];
 const cue={lens:'sun',dust:'powder',panes:'shatter',mirrors:'needle',seam:'vine',kegs:'detonate'};
 sfx(cue[key]);
 if(i===0&&(key==='lens'||key==='dust'||key==='kegs'))heavyImpact(p);
 // The ground stays at the focus point even if the original targets leave or die.
 if(key==='lens')zone('fire',{x:p.x,y:p.y,source:'combo'},r,c.power*.2,3,.48);
 if(!market?.reduceMotion)burst(key==='mirrors'?to:p,key==='panes'?'#aff7ff':'#ffda91',12);
 for(const m of game.mobs){
   if(!canHit(m))continue;
   if(key==='mirrors'?!onAttackLine(m,from,to,r):distance(m,p)>=r+m.r)continue;
   switch(key){
   case 'lens':hit(m,c.power,'glass','combo');c.wounds.add(m);break;
   case 'kegs':
     hit(m,c.power*.8,'gear','combo');
     displace(m,distance(m,p)<1?angle(game,m):angle(p,m),m.kind==='elite'?24:48);
     break;
   case 'dust':hit(m,c.power*1.2,'gear','combo');break;
   case 'mirrors':
     if(!c.wounds.has(m))comboBind(m,.8);
     hit(m,c.power*.32,'thread','combo');c.wounds.add(m);break;
   case 'panes':hit(m,c.power*.75,'glass','combo');c.wounds.add(m);break;
   case 'seam':hit(m,c.power*.7,'spore','combo');comboSlow(m,1.5);c.wounds.add(m);break;
   }
 }
}
function updateCombo(g){
 if(!g.comboSkill)return;
 if(g.t>=g.comboNext){
   const target=[g.boss,g.elite].find(m=>m?.hp>0&&distance(m,g)<265)||cluster(245);
   if(target)beginCombo(g,target);
 }
 // Lingering clouds and wounds finish independently of the next attack.
 for(let i=g.comboCasts.length-1;i>=0;i--){
   if(!advanceCombo(g,g.comboCasts[i]))g.comboCasts.splice(i,1);
 }
}
function advanceCombo(g,c){
 const t=g.t-c.start,{key,count,delay,step,r}=c.skill;
 if(key==='kegs')for(let i=c.beat;i<count;i++){
   const p=c.points[i];
   if(canHit(p.foe)){p.x=p.foe.x;p.y=p.foe.y}
 }
 while(c.beat<count&&t>=delay+c.beat*step)comboImpact(c,c.beat++);
 if(key==='dust'&&t>=delay&&t<delay+4){
   for(const m of g.mobs)if(canHit(m)&&distance(m,c)<r+m.r)comboSlow(m,.15);
 }
 // Burns and bleeds follow struck enemies and do not overwrite poison.
 while(c.ticks<3&&t>=c.last+c.ticks+1){
   c.ticks++;
   for(const m of c.wounds)if(canHit(m)&&g.mobs.includes(m)){
     const burn=key==='lens';
     hit(m,c.power*(burn?.3:.1),burn?'spore':'thread','combo');
     if(!market?.reduceMotion)burst(m,burn?'#ffb849':'#ff7386',4);
   }
 }
 return t<c.last+(key==='dust'?4:c.wounds.size?3:.55);
}

// Draw friendly patterns below hostile warnings, using the same locations as the hits.
function comboSeal(p,r,color){
 if(market)return market.spellFloor(ctx,p,p.skill.key==='lens'?'root':'spore',r,game.t,market.reduceMotion);
 ctx.save();
 circle(p.x,p.y,r,color+'20',color+'70',1.5);
 ctx.setLineDash([9,6]);circle(p.x,p.y,r-4,null,'#abffea',1.5);
 ctx.restore();
}
function comboPulse(p,r,age,color){
 if(age<0||age>.5)return;
 const t=age*2;
 const effect=color==='#a7ff74'?'bloom':color==='#81eaff'?'shatter':'blast';
 market?.fxBurst(ctx,effect,p.x,p.y,r,t,market.reduceMotion);
 ctx.save();ctx.globalAlpha*=1-t;
 const size=r*(market?.reduceMotion?1:.4+.6*(1-(1-t)**3));
 const light=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,size);
 light.addColorStop(0,'#fffacf');light.addColorStop(.45,color+'99');light.addColorStop(1,color+'15');
 circle(p.x,p.y,size,light,color,4);
 if(!market?.reduceMotion)for(let i=0;i<14;i++){
   const a=i*2.4,x=Math.cos(a),y=Math.sin(a),d=size*(.55+i%4*.13);
   segment(p.x+x*d,p.y+y*d,p.x+x*(d+12),p.y+y*(d+12),'#fff8d9',2);
 }
 ctx.restore();
}
function comboPane(p,mirror){
 ctx.save();ctx.translate(p.x,p.y-17);ctx.transform(1,-.18,0,1,0,0);
 const w=mirror?13:21;
 const shine=ctx.createLinearGradient(-w,-22,w,22);
 for(const [at,col] of [[0,'#4aa5db'],[.42,'#89eafe'],[.46,'#ffffff'],[.58,'#c1f8ff'],[1,'#285d98']])shine.addColorStop(at,col);
 ctx.fillStyle=shine;ctx.strokeStyle=mirror?'#ffdaa5':'#d0fcff';ctx.lineWidth=2;
 ctx.beginPath();ctx.roundRect(-w,-22,w*2,44,mirror?12:2);ctx.fill();ctx.stroke();
 segment(-w+4,-11,0,-18,'white',2);
 segment(0,12,w-4,5,'#b0eeff',2);ctx.restore();
}
function comboVines(p,r,t){
 ctx.save();ctx.translate(p.x,p.y);
 const d=r*2*Math.min(1,t*4);
 market?.fx(ctx,'vines',0,0,d,d,.21,.95);
 for(let i=0;i<7;i++){
   ctx.rotate(TAU/7);
   ctx.beginPath();ctx.moveTo(0,0);
   ctx.bezierCurveTo(r*.45,-r*.5,r*.7,r*.48,r*Math.min(1,t*4),0);
   ctx.strokeStyle='#17503c';ctx.lineWidth=6;ctx.stroke();
   ctx.strokeStyle='#c3ff91';ctx.lineWidth=2;ctx.stroke();
   ctx.beginPath();ctx.ellipse(r*.6,6,10,4,.66,0,TAU);ctx.fillStyle='#97ec74';ctx.fill();
 }
 ctx.restore();
}
function drawCombo(c){
 const t=game.t-c.start,{key,r,delay,step}=c.skill,age=t-delay,still=market?.reduceMotion;
 if(t>c.last+.5&&key!=='dust')return;
 ctx.save();ctx.lineCap='round';
 if(key==='lens'||key==='dust'){
   const lens=key==='lens';
   ctx.save();ctx.globalAlpha*=age<0?1:Math.max(0,1-age/(lens?.5:4));
   comboSeal(c,r,'#84f8b3');
   if(lens){
     comboVines(c,r,t);
     const y=c.y-105,focus=Math.max(.05,1-t/delay);
     for(let i=-3;i<=3;i++)segment(c.x+i*12,y,c.x+i*22*focus,c.y,'#ffe99acf',3);
     ctx.beginPath();ctx.ellipse(c.x,y,42,13,0,0,TAU);ctx.fillStyle='#91e6ffee';ctx.fill();
     ctx.strokeStyle='#ffe0a6';ctx.lineWidth=3;ctx.stroke();
   }else{
     for(let i=0;i<17;i++){
       const d=Math.sqrt((i+1)/17)*r*.84,a=2.4*i+(still?0:t*.15);
       const x=c.x+d*Math.cos(a),y=c.y+d*Math.sin(a);
       market?.fx(ctx,'smoke',x,y,63,50,a,.26);circle(x,y,1+i%3,'#f7ff96cc');
     }
     if(age>-.12&&age<.08)segment(game.x,game.y-14,c.x,c.y,'#ffcb76',4);
   }
   ctx.restore();
   comboPulse(c,r,age,'#ffba55');
 }else if(key==='mirrors'){
   for(const p of c.points)comboPane(p,true);
   for(let i=0;i<c.beat;i++){
     const from=c.points[mirrorPath[i]],to=c.points[mirrorPath[i+1]],a=angle(from,to),elapsed=age-i*step;
     if(elapsed>.4)continue;
     ctx.save();ctx.globalAlpha*=Math.max(0,1-elapsed/.4);
     segment(from.x,from.y-17,to.x,to.y-17,'#fe85d454',r*2);
     market?.fx(ctx,'needle',to.x,to.y-17,distance(from,to)*1.23,57,a,.82);
     for(let j=-2;j<=2;j++){
       const x=-Math.sin(a)*j*9,y=Math.cos(a)*j*9-17;
       segment(from.x+x,from.y+y,to.x+x,to.y+y,j?'#ffb3db':'#fff9e4',j?1.6:4);
     }
     ctx.restore();
   }
 }else{
   const barrels=[];
   for(const [i,p] of c.points.entries()){
     const elapsed=age-i*step;
     if(elapsed>.5)continue;
     if(elapsed<0){
       const prev=c.points[i-1]||game;
       segment(prev.x,prev.y,p.x,p.y,key==='panes'?'#98dcff':'#ffa8d0',2);
       if(key==='panes')comboPane(p,false);
       if(key==='kegs')barrels.push({x:p.x,y:p.y,aim:0,life:-elapsed});
       if(key==='seam')circle(p.x,p.y,8,'#98e473','#ffecc4',2);
     }
     if(key==='seam'&&elapsed>=0)comboVines(p,r,elapsed);
     comboPulse(p,r,elapsed,key==='seam'?'#a7ff74':key==='panes'?'#81eaff':'#ff9648');
   }
   if(barrels.length){
     if(market)market.drawBarrels(ctx,{mines:barrels},img.mechanics,market.active,still);
     else for(const p of barrels)circle(p.x,p.y,14,'#8c3d20','#ffe199',3);
   }
 }
 ctx.restore();
}
