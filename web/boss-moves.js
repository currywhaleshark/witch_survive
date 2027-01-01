'use strict';
// Each non-charge attack queues one follow-up. Keep this counter separate
// from the primary rotation so a charge never skips a move.
const bossFollowups={
 'boss.webp':['scatter','bounce'],
 'sluice.webp':['seek','summon','scatter'],
 'boiler.webp':['split','sweep','scatter'],
 'vault.webp':['bounce','summon','barrage'],
 'crossing.webp':['bounce','scatter'],
 'turnstile.webp':['sweep','summon','bounce'],
 'shutter.webp':['split','bounce','seek'],
 'threshold.webp':['barrage','seek','summon','bounce'],
 'angler.webp':['seek','sweep'],
 'anchor.webp':['sweep','split','seek'],
 'gantry.webp':['summon','scatter','split'],
 'harpoon.webp':['split','seek','sweep','barrage'],
 'forklift.webp':['scatter','bounce'],
 'saw.webp':['sweep','bounce','split'],
 'furnace.webp':['split','summon','scatter'],
 'anvil.webp':['scatter','sweep','split','summon'],
 'dialguard.webp':['seek','sweep','bounce'],
 'orrery.webp':['barrage','seek','split'],
 'executor.webp':['sweep','summon','seek'],
 'bench.webp':['scatter','bounce'],
 'chart.webp':['scatter','seek'],
 'fan.webp':['bounce','scatter'],
 'chorus.webp':['summon','scatter','seek'],
 'drowned.webp':['seek','scatter'],
 'pipejet.webp':['bounce','split'],
 'backflow.webp':['scatter','seek'],
 'warden.webp':['seek','split','scatter'],
 'fogcrow.webp':['scatter','split'],
 'sniper.webp':['bounce','seek'],
 'radio.webp':['summon','split','scatter'],
 'radar.webp':['split','summon','seek'],
 'bulkhead.webp':['scatter','bounce'],
 'gas.webp':['bounce','scatter'],
 'press.webp':['seek','scatter','split'],
 'engine.webp':['scatter','seek'],
 'clockcrow.webp':['scatter','split'],
 'gargoyle.webp':['seek','bounce'],
 'lamp.webp':['split','seek','scatter'],
 'gate.webp':['sweep','scatter','split'],
 'pendulum.webp':['barrage','sweep','bounce','split','seek']
};
const bossShotStyles={
 scatter:{tint:'#ffb454',speed:152,cue:'can'},
 bounce:{tint:'#87faff',speed:185,cue:'counter'},
 seek:{tint:'#ffa2e2',speed:125,cue:'flood'},
 barrage:{tint:'#e1baff',speed:120,cue:'gold'},
 split:{tint:'#ffdc6a',speed:141,cue:'fuse'},
 shard:{tint:'#ffdc6a',speed:176}
};
const BOSS_SHOT_LIMIT=36, BOSS_SUMMON_LIMIT=5;

function queueBossFollowup(g,b){
 const moves=bossFollowups[b.spec.sheet];
 if(!moves||b.follow||b.hp<=0)return;
 const type=moves[b.followIndex++%moves.length],rage=b.hp<b.max/2;
 const a=angle(b,g),f={type,x:b.x,y:b.y,start:g.t,at:g.t+.68,rage};
 if(type==='summon'){
   // Draw portals at their final, obstacle-free positions. Keep one lane open.
   const slots=BOSS_SUMMON_LIMIT-g.mobs.filter(m=>m.summoned&&m.hp>0).length;
   f.at=g.t+.96;f.portals=[];
   const turn=rand()*TAU;
   for(let i=0;i<8&&f.portals.length<Math.min(slots,rage?3:2);i++){
     const dir=turn+i*2.4;
     const p={x:g.x+Math.cos(dir)*146,y:g.y+Math.sin(dir)*146};
     market?.resolve(g.shops,p,18);
     if(distance(p,g)<104||distance(p,b)<68||f.portals.some(o=>distance(p,o)<88))continue;
     f.portals.push(p);
   }
   if(!f.portals.length)return;
   sfx('hiss');
 }else if(type==='sweep'){
   // A rotating arm, not a simultaneous hit across the whole sector.
   const arc=(rage?1.44:1.22)*PI*(rand()<.5?-1:1);
   Object.assign(f,{at:g.t+.82,arc,angle:a-arc/2,from:a-arc/2,
     length:rage?161:143,width:15,duration:1.02,active:false,hit:false});
   sfx('windup');
 }else{
   f.waves=type==='barrage'?(rage?4:3):1;
   // Budget entire volleys before drawing the warning, including the two
   // children that replace each split shot. Leave a gap between spokes.
   const capacity=Math.floor((BOSS_SHOT_LIMIT-g.cans.length)/(type==='split'?2:f.waves));
   const count=Math.min(capacity,{scatter:7,bounce:3,seek:2,barrage:7,split:3}[type]+(rage?1:0));
   if(count<1)return;
   const gap={scatter:TAU/count,bounce:1.04,seek:.92,barrage:TAU/count,split:.72}[type];
   const turn=type==='scatter'?rand()*TAU:a;
   f.rays=Array.from({length:count},(_,i)=>turn+(i-(count-1)/2)*gap+
      (type==='scatter'?(rand()-.5)*gap*.65:0));
   f.tint=bossShotStyles[type].tint;
 }
 b.follow=f;
}
function bossShot(g,origin,mode,a,damage,rage=false){
 if(g.cans.length>=BOSS_SHOT_LIMIT)return;
 const style=bossShotStyles[mode];
 const speed=style.speed*(mode==='scatter'?.82+.4*rand():1);
 g.cans.push({x:origin.x,y:origin.y,a,mode,damage,speed,attack:mode,tint:style.tint,
   age:0,life:mode==='bounce'?3.8:3,bounces:rage?2:1});
}
function advanceBossFollowup(g,b){
 const f=b.follow;
 if(g.t+1e-7<f.at)return;
 const damage=enemyAttack(b).ranged;
 if(f.type==='sweep'){
   if(!f.active){f.active=true;sfx('slam')}
   const progress=Math.min(1,(g.t-f.at)/f.duration);
   f.angle=f.from+progress*f.arc;
   const tip={x:f.x+Math.cos(f.angle)*f.length,y:f.y+Math.sin(f.angle)*f.length};
   if(!f.hit&&onAttackLine(g,f,tip,f.width)){hurt(damage,f);f.hit=true}
   if(progress<1)return;
 }else if(f.type==='summon'){
   for(const p of f.portals){
     if(g.mobs.length>=CROWD_LIMIT)break;
     // Walking through a portal during its warning must not cause instant damage.
     if(distance(g,p)<55)continue;
     const m=spawn(angle(g,p),distance(g,p),'mob');
     const hp=Math.round((12+g.cleared*6)*g.district.hp);
     Object.assign(m,{summoned:true,foe:localFoes[g.district.local],big:false,fast:false,
       variant:null,hp,max:hp,r:16,speed:f.rage?93:78});
     market?.resolve(g.shops,m);
     burst(m,b.spec.glow,6);
   }
   sfx('vent');
 }else{
   for(const a of f.rays)bossShot(g,f,f.type,a,damage,f.rage);
   sfx(bossShotStyles[f.type].cue);
   if(--f.waves){
     f.start=f.at;f.at+=.34;
     f.rays=f.rays.map(a=>a+.23);
     return;
   }
 }
 b.follow=null;
}
function advanceBossShot(g,p,dt){
 p.age+=dt;
 if(p.mode==='seek'&&p.age<1.45){
   const delta=angle(p,g)-p.a,turn=.72*dt;
   p.a+=Math.max(-turn,Math.min(turn,Math.atan2(Math.sin(delta),Math.cos(delta))));
 }
 p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt;
 if(p.mode==='split'&&p.age>=.62){
   for(const side of [-1,1])bossShot(g,p,'shard',p.a+side*.46,p.damage);
   p.life=0;
 }else if(p.mode==='bounce'&&p.bounces>0){
   const left=g.x-W/2+12,right=g.x+W/2-12,top=g.y-H*HERO_Y+104,bottom=g.y+H*(1-HERO_Y)-86;
   const x=p.x<left?left:p.x>right?right:null,y=p.y<top?top:p.y>bottom?bottom:null;
   if(x===null&&y===null)return;
   // A resize or offscreen cast must never teleport a shot through the player.
   if((x!==null&&Math.abs(p.x-x)>12)||(y!==null&&Math.abs(p.y-y)>12)){p.life=0;return}
   if(x!==null){
     p.x=2*x-p.x;
     if((x===left)===(Math.cos(p.a)<0))p.a=PI-p.a;
   }
   if(y!==null){
     p.y=2*y-p.y;
     if((y===top)===(Math.sin(p.a)<0))p.a=-p.a;
   }
   p.bounces--;p.bounced=p.age;
 }
}
