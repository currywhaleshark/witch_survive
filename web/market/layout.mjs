// World units are the same as the combat plane, including in the 2D fallback.
export const BLOCK=364, ROW=258, HALF_W=52, HALF_H=36, PLAYER_R=10;
const BAND=4*ROW;
const clamp=(v,r)=>Math.max(-r,Math.min(r,v));

function plot(col,band,route){
  // Independent of combat RNG and camera. Stagger the rows and occasionally
  // give one stall a neighbour. Even a boss fits in the gap between counters.
  let seed=Math.imul(col,73856093)^Math.imul(band,19349663)^Math.imul(route,83492791)^0x29746ab;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const opening=band===0&&(col===-1||col===0);
  const side=col%2===0?1:-1;
  const x=(col+.5)*BLOCK+(opening?-side*39:roll()*80-40);
  const y=band*BAND+(opening?(side>0?210:-181):roll()*480-240);
  const id=opening?((side>0?0:3)+route)%4:Math.floor(roll()*4);
  function shop(x,y,id,angle){
    return {x,y,id,angle,c:Math.cos(angle),s:Math.sin(angle)};
  }
  const list=[shop(x,y,id,-side*(.1+.1*roll()))];
  if(!opening&&roll()<.23)list.push(shop(x+roll()*40-20,y+220,(id+1)%4,side*.12));
  return list;
}

// Cover the enemy despawn distance plus a margin, not just visible scenery.
export function updateLayout(g,w,h){
  const col=Math.round(g.x/BLOCK),row=Math.round(g.y/ROW);
  const range=Math.max(680,h*.9+120,w/2+220);
  if(g.layoutCol===col&&g.layoutRow===row&&g.layoutRange===range)return;
  g.layoutCol=col;g.layoutRow=row;g.layoutRange=range;
  const shops=g.shops=[],x=col*BLOCK,y=row*ROW;
  const reachX=range+BLOCK/2+100,reachY=range+ROW/2+100;
  if(g.district?.bounds){
    shops.bounds=g.district.bounds;
    // Fixed deck has no counters. In the conduit the gaps between pools
    // are bridges, wide enough even for a pursuing boss to cross.
    if(!Number.isFinite(shops.bounds.x)){
      for(let i=Math.floor((x-reachX)/218);i<=(x+reachX)/218;i++)
        shops.push({x:(i+.5)*218,y:0,id:i&3,c:1,s:0,angle:0});
    }
    return;
  }
  for(let i=Math.floor((x-reachX)/BLOCK);i<=Math.floor((x+reachX)/BLOCK);i++){
    for(let j=Math.floor((y-reachY)/BAND);j<=Math.ceil((y+reachY)/BAND);j++){
      for(const s of plot(i,j,g.district?.art??g.route??0))if(Math.abs(s.y-y)<=reachY)shops.push(s);
    }
  }
}

// Rotate each circle into the stall's local frame. Only remove penetration
// along the contact normal, preserving tangential movement at walls and corners.
export function resolve(shops,o,r=o.r){
  let hit=false;
  if(shops.bounds){
    const x=clamp(o.x,shops.bounds.x-r),y=clamp(o.y,shops.bounds.y-r);
    hit=x!==o.x||y!==o.y;
    o.x=x;o.y=y;
  }
  for(const b of shops){
    const dx=o.x-b.x,dy=o.y-b.y;
    if(Math.abs(dx)>64+r||Math.abs(dy)>64+r)continue;
    const x=b.c*dx-b.s*dy,y=b.s*dx+b.c*dy;
    let u=x-clamp(x,HALF_W),v=y-clamp(y,HALF_H);
    const d2=u*u+v*v;
    if(d2>=r*r)continue;
    if(d2>0){
      const push=r/Math.sqrt(d2)-1;
      u*=push;v*=push;
    }else if(HALF_W-Math.abs(x)<HALF_H-Math.abs(y)){
      u=(x<0?-1:1)*(HALF_W+r)-x;
    }else{
      v=(y<0?-1:1)*(HALF_H+r)-y;
    }
    o.x+=b.c*u+b.s*v;o.y+=b.c*v-b.s*u;
    hit=true;
  }
  return hit;
}

// Fraction of a segment at which it enters the expanded counter. A parallel
// ray on an edge must stay free so actors can follow the edge to the next turn.
function entry(x,y,dx,dy,w,h){
  let lo=0,hi=1;
  if(Math.abs(dx)<1e-8){
    if(Math.abs(x)>=w)return 1;
  }else{
    const a=(-w-x)/dx,b=(w-x)/dx;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  if(Math.abs(dy)<1e-8){
    if(Math.abs(y)>=h)return 1;
  }else{
    const a=(-h-y)/dy,b=(h-y)/dy;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  return hi>lo?lo:1;
}
export function clearLength(shops,o,angle,length,r){
  if(length<=0)return 0;
  const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
  let end=1;
  if(shops.bounds){
    if(dx)end=Math.min(end,(Math.sign(dx)*(shops.bounds.x-r)-o.x)/dx);
    if(dy)end=Math.min(end,(Math.sign(dy)*(shops.bounds.y-r)-o.y)/dy);
    end=Math.max(0,end);
  }
  for(const b of shops){
    const ox=o.x-b.x,oy=o.y-b.y;
    const x=b.c*ox-b.s*oy,y=b.s*ox+b.c*oy,du=b.c*dx-b.s*dy,dv=b.s*dx+b.c*dy;
    let t=entry(x,y,du,dv,HALF_W+r,HALF_H+r);
    if(t>=end)continue;
    // In a corner the true contact lies on a quarter-circle. A grazing
    // charge may miss it altogether, even when it crosses the bounding box.
    const px=x+du*t,py=y+dv*t;
    const u=px-clamp(px,HALF_W),v=py-clamp(py,HALF_H);
    const approach=-(u*du+v*dv);
    if(approach<=1e-8)continue;
    if(u&&v){
      const d=approach*approach-length*length*(u*u+v*v-r*r);
      if(d<=0)continue;
      t+=Math.max(0,(approach-Math.sqrt(d))/(length*length));
    }
    end=Math.min(end,t);
  }
  return end*length;
}

// Clip both the telegraph and the real charge. Normal shots never use this.
export function limitRush(shops,m){
  m.length=clearLength(shops,m,m.lock,m.length,m.r);
  m.remaining=m.length;
  if(m.kind==='hound'){
    const d=Math.min(m.length,Math.hypot(m.aimX-m.x,m.aimY-m.y));
    m.aimX=m.x+d*Math.cos(m.lock);m.aimY=m.y+d*Math.sin(m.lock);
  }
}

export function roofOpacity(b,g){
  function overlap(o){
    const x=Math.abs(o.x-b.x),y=b.y-o.y;
    return Math.min(1,(86-x)/24,(y-13)/24,(120-y)/30);
  }
  let cover=Math.max(0,overlap(g)*.8);
  for(const m of g.mobs)cover=Math.max(cover,overlap(m)*.57);
  return 1-cover;
}

// The counters are isolated convex obstacles. Pick the shortest visible
// route around the first obstruction, via one corner or two adjacent ones.
const signs=[-1,1];
export function chase(shops,m,target,direct){
  const dx=target.x-m.x,dy=target.y-m.y;
  const w=HALF_W+m.r,h=HALF_H+m.r;
  let first=1,block,x,y,tx,ty;
  for(const b of shops){
    const ox=m.x-b.x,oy=m.y-b.y;
    if(Math.abs(ox)>Math.abs(dx)+w+h||Math.abs(oy)>Math.abs(dy)+w+h)continue;
    const u=b.c*ox-b.s*oy,v=b.s*ox+b.c*oy,du=b.c*dx-b.s*dy,dv=b.s*dx+b.c*dy;
    const t=entry(u,v,du,dv,w-.01,h-.01);
    if(t>=first)continue;
    first=t;block=b;x=u;y=v;tx=u+du;ty=v+dv;
  }
  if(!block)return direct;
  // Actors of different sizes can hug the same wall. Don't send the larger
  // one around the building just because the player is inside its clearance.
  if((Math.abs(tx)>=HALF_W&&tx*x>0&&Math.abs(x)>HALF_W+.5)||
     (Math.abs(ty)>=HALF_H&&ty*y>0&&Math.abs(y)>HALF_H+.5))return direct;
  let best=Infinity,heading=direct;
  for(const i of signs)for(const j of signs){
    if(x*i<w-.1&&y*j<h-.1&&!(x*i>=HALF_W&&y*j>=HALF_H))continue;
    const a=i*(w+3),b=j*(h+3);
    const step=Math.hypot(a-x,b-y);
    if(step<2)continue;
    let rest=Infinity;
    if(i*tx>=HALF_W||j*ty>=HALF_H)rest=Math.hypot(tx-a,ty-b);
    else{
      if(i*tx<=-HALF_W)rest=Math.min(rest,2*Math.abs(a)+Math.hypot(tx+a,ty-b));
      if(j*ty<=-HALF_H)rest=Math.min(rest,2*Math.abs(b)+Math.hypot(tx-a,ty+b));
    }
    if(step+rest<best){
      best=step+rest;
      heading=Math.atan2(b-y,a-x)-block.angle;
    }
  }
  return heading;
}
