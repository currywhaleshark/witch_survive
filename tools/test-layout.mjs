import assert from 'node:assert/strict';
import {updateLayout,resolve,clearLength,chase,roofOpacity,HALF_W,HALF_H,PLAYER_R} from '../web/market/layout.mjs';

const layout=(x,y)=>{
  const g={x,y};
  updateLayout(g,400,844);
  return g.shops;
};
const visible=(x,y)=>layout(x,y).filter(b=>Math.abs(b.x-x)<260&&b.y-y<844*.54+92&&b.y-y> -844*.46-48);
const first=visible(0,0);
assert.equal(first.length,2);
assert.deepEqual(visible(100,0).find(s=>s.x>0),first.find(s=>s.x>0));
assert.deepEqual(visible(-100,0).find(s=>s.x<0),first.find(s=>s.x<0));
let count=0,samples=0;
for(let y=-15000;y<=15000;y+=200)for(let x=-15000;x<=15000;x+=200){
  const group=visible(x,y);
  count+=group.length;samples++;
  for(const a of group)for(const b of group)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=219);
}
assert.ok(count/samples>=1&&count/samples<=2);
console.log('Shops per portrait viewport:',(count/samples).toFixed(2));

const b={x:0,y:0,c:1,s:0,angle:0},shops=[b];
const p={x:0,y:-100};
assert.equal(resolve(shops,p,PLAYER_R),false);
assert.ok(roofOpacity(b,{...p,mobs:[]})<1);
assert.equal(roofOpacity(b,{x:0,y:50,mobs:[]}),1);
for(let i=0;i<35;i++){
  p.x+=1;p.y+=2;
  resolve(shops,p,PLAYER_R);
}
assert.deepEqual(p,{x:35,y:-HALF_H-PLAYER_R});
assert.equal(clearLength(shops,{x:-150,y:0},0,300,16),150-HALF_W-16);
assert.equal(clearLength(shops,{x:-150,y:HALF_H+16},0,300,16),300);
assert.equal(clearLength(shops,{x:HALF_W+15,y:HALF_H+15},0,100,16),100);
assert.equal(clearLength(shops,{x:0,y:-HALF_H-16},Math.PI/2,100,16),0);

// Vary both approach and target, including a player hugging a wall and
// monsters with larger clearances who have to follow the rounded corners.
let paths=0;
for(const r of [11,15,24,39])for(let i=0;i<24;i++)for(let j=0;j<24;j++)for(const reach of [0,80,165]){
  const m={x:200*Math.cos(i*Math.PI/12),y:200*Math.sin(i*Math.PI/12),r};
  const g={x:(reach||HALF_W)*Math.cos(j*Math.PI/12),y:(reach||HALF_H)*Math.sin(j*Math.PI/12)};
  resolve(shops,g,PLAYER_R);
  let steps=0;
  while(Math.hypot(m.x-g.x,m.y-g.y)>r+7.8){
    assert.ok(steps++<650,JSON.stringify({m,g,i,j,reach}));
    const a=chase(shops,m,g,Math.atan2(g.y-m.y,g.x-m.x));
    m.x+=Math.cos(a);m.y+=Math.sin(a);
    resolve(shops,m);
    const dist=Math.hypot(Math.max(0,Math.abs(m.x)-HALF_W),Math.max(0,Math.abs(m.y)-HALF_H));
    assert.ok(dist>=r-1e-6);
  }
  paths++;
}
console.log(paths,'pursuit paths passed');
