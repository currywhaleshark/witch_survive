'use strict';
// Reinforcements keep ordinary mob loot and targeting. Rags use horde slots.
const reinforcementTimes={
 brute:{at:48,interval:20,cap:3},
 wraith:{at:72,interval:14,cap:4},
 mimic:{at:105,interval:24,cap:2}
};
// Spend one normal spawn slot so the difficulty curve and the reserved
// space for a warned horde stay unchanged even at high spawn rates.
function spawnStreetMob(g){
 if(g.boss||g.bossWarning)return edgeSpawn('mob');
 for(const slot of g.reinforcements){
   if(g.t<slot.next)continue;
   const {id}=slot,{interval,cap}=reinforcementTimes[id];
   const foe=localFoes[id];
   slot.next=g.t+interval*(1-.42*ramp(g.t,180,1080));
   if(g.mobs.filter(m=>m.foe===foe&&m.hp>0).length>=cap)continue;
   const a=rand()*TAU;
   if(id==='mimic'){
     // A stationary ambush must be reachable, outside its wake radius and
     // clear of stalls. Don't stack another container on the same spot.
     for(let i=0;i<8;i++){
       const dir=a+i*TAU/8;
       const spot={x:g.x+Math.cos(dir)*160,y:g.y+Math.sin(dir)*160,r:foe.stats[1]};
       if(market?.resolve(g.shops,spot)||g.mobs.some(m=>m.foe===foe&&distance(spot,m)<125))continue;
       return spawn(dir,160,'mob',id);
     }
   }else return edgeSpawn('mob',a,id);
 }
 return edgeSpawn('mob');
}

// Exclude a ghost before target selection, piercing, on-hit effects and damage.
function canHit(m){return m?.hp>0&&!m.phased}
const WRAITH={solid:3,phase:1.35,grace:.35};
function stepWraith(m,dt){
 m.shiftIn-=dt;
 if(m.shiftIn<=0){
   m.phased=!m.phased;
   m.shiftIn+=m.phased?WRAITH.phase:WRAITH.solid;
   if(!m.phased)m.touchDelay=WRAITH.grace;
 }
 if(m.touchDelay>0)m.touchDelay-=dt;
}

const MIMIC={wake:120,sleep:156,opening:.42,wind:.8,cool:2.1};
function mimicArmored(m){return m.foe===localFoes.mimic&&m.lid<.5}
function stepMimic(g,m,dt,d,a){
 // Commit to the telegraphed direction even if the witch retreats.
 if(m.wind>0){
   m.wind-=dt;
   if(m.wind<=0){firePattern(m);m.recover=.24;m.cool=MIMIC.cool}
   return;
 }
 if(m.recover>0)return;
 if(d<=MIMIC.wake)m.awake=true;
 else if(d>MIMIC.sleep)m.awake=false;
 m.lid=Math.max(0,Math.min(1,m.lid+(m.awake?dt:-dt)/MIMIC.opening));
 if(!m.awake)return;
 m.lock=a;m.cool-=dt;
 if(m.lid<1||m.cool>0)return;
 m.attack='scrap';m.wind=m.total=MIMIC.wind;
 aimAtPlayer(m,g,a,d);
 preparePattern(m);
}

const CART_BLAST={delay:.9,radius:46,damage:14};
function stepCartBlasts(g){
 for(const p of g.cartBlasts){
   if(g.t<p.at)continue;
   if(distance(g,p)<CART_BLAST.radius)hurt(CART_BLAST.damage,p);
   if(distance(g,p)<260){
     burst(p,'#ff9c47',14,true);sfx('mineBurst');
     market?.cue(g,'clash',p,'blast');
   }
 }
 g.cartBlasts=g.cartBlasts.filter(p=>p.at>g.t);
}
function drawCartBlasts(g){
 const {radius,delay}=CART_BLAST;
 for(const p of g.cartBlasts){
   const f=Math.max(0,1-(p.at-g.t)/delay);
   circle(p.x,p.y,radius,'#ed251c31','#ff6850',2);
   circle(p.x,p.y,radius*f,null,'#ffbf6899',1.5);
   circle(p.x,p.y,9,'#9d2020','#ffd17a',1.5);
   ctx.fillStyle='#fff5d4';ctx.fillRect(p.x-1.5,p.y-5,3,6);ctx.fillRect(p.x-1.5,p.y+3,3,2);
 }
}
