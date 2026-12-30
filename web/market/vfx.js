// Source rectangles are in 1254px atlas space. The hot spot (last two
// numbers) is the projectile's contact point, independent of its tail.
const shots={
  brass:[0,38,311,260,245,173],ice:[316,34,311,265,526,171],
  needle:[631,39,302,254,879,173],seed:[939,37,315,261,1198,172],
  ember:[0,331,313,286,258,483],frost:[317,334,309,282,529,480],
  seeker:[630,329,301,277,873,482],soul:[936,328,318,289,1196,489],
  fork:[0,651,312,252,247,779],coin:[316,643,307,263,535,777],
  thorn:[626,643,308,267,867,781],volt:[941,641,313,277,1183,781],
  can:[0,956,306,281,229,1100],chalk:[315,952,308,284,542,1091],
  bomb:[626,951,305,286,864,1104],bolt:[939,948,315,304,1181,1099]
};
const spells=['fire','glass','vines','poison','summon','crater','surf','time',
  'blast','shatter','cut','bloom','flame','smoke','slash','crescent'];
const assets=new Map();

// Feather just the gutters to prevent neighbouring sparks from bleeding into
// a tile when the GPU downsamples it. Rebuild on a 2D context restore.
function texture(image,x,y,w,h,size,hostile){
  const tile=document.createElement('canvas');
  tile.width=tile.height=size;
  const paint=()=>{
    const c=tile.getContext('2d');
    c.save();c.imageSmoothingQuality='high';
    c.drawImage(image,x,y,w,h,0,0,size,size);
    c.globalCompositeOperation='destination-in';
    for(const horizontal of [true,false]){
      const fade=horizontal?c.createLinearGradient(0,0,size,0):c.createLinearGradient(0,0,0,size);
      const pad=hostile?.045:.074;
      for(const [at,opacity] of [[0,0],[pad,1],[1-pad,1],[1,0]])fade.addColorStop(at,'rgba(0,0,0,'+opacity+')');
      c.fillStyle=fade;c.fillRect(0,0,size,size);
    }
    c.restore();
    if(hostile){
      // Colour the alpha silhouette once. No per-frame shadowBlur in a barrage.
      const mask=document.createElement('canvas');mask.width=mask.height=size;
      const m=mask.getContext('2d');m.drawImage(tile,0,0);
      m.globalCompositeOperation='source-in';m.fillStyle='#ff351a';m.fillRect(0,0,size,size);
      c.save();c.globalCompositeOperation='destination-over';
      for(const d of [1,-1]){
        c.drawImage(mask,3*d,0);c.drawImage(mask,0,3*d);
      }
      c.restore();
    }
  };
  tile.addEventListener('contextrestored',paint);
  paint();return tile;
}
export function setVFX(projectiles,fields){
  for(const [key,[x,y,w,h,px,py]] of Object.entries(shots)){
    const hostile=!['brass','ice','needle','seed','bolt'].includes(key);
    assets.set(key,{tile:texture(projectiles,x,y,w,h,88,hostile),x:(px-x)/w,y:(py-y)/h});
  }
  const rows=[0,310,623,918,1254],cols=[0,315,626,943,1254];
  spells.forEach((key,i)=>{
    const row=i>>2,col=i%4,x=cols[col],y=rows[row];
    assets.set(key,{tile:texture(fields,x,y,cols[col+1]-x,rows[row+1]-y,256,false),
      x:.5,y:row===3?.49:.5});
  });
}

export function fx(c,key,x,y,w,h=w,a=0,opacity=1){
  const art=assets.get(key);
  if(!art||opacity<=0||w<=0||h<=0||!c.globalAlpha)return;
  c.save();c.translate(x,y);if(a)c.rotate(a);
  c.globalAlpha*=Math.min(1,opacity);
  c.drawImage(art.tile,-art.x*w,-art.y*h,w,h);c.restore();
}

// Different layers peak at different times. Dust rises after the hot flash,
// while the cold shards and leaves follow the expanding front.
export function fxBurst(c,key,x,y,r,u,reduced=false){
  if(u<0||u>=1)return;
  const size=r*(reduced?1.9:1.05+1.34*(1-(1-u)**4));
  const t=reduced?0:u;
  if(key==='blast'&&r>26&&!reduced){
    fx(c,'smoke',x-r*t*.18,y-r*t*.52,size*.88,size*.7,t*.7,.5*Math.sin(Math.PI*u));
    fx(c,'flame',x+r*.1,y-r*t*.45,r,r*1.65,.08,.87*(1-u));
  }
  fx(c,key,x,y,size,size,t*.24,Math.min(1,(1-u)*1.5));
}

// Emit short-lived tongues of fire from fixed points across the field.
// The local clock freezes during a pause and never consumes gameplay RNG.
export function firePlumes(c,r,t,reduced){
  for(let i=0;i<6;i++){
    const a=i*2.4,d=r*(.3+.28*Math.sin(17*i)**2);
    const u=reduced?.46:(t*1.48+i*.382)%1;
    const x=d*Math.cos(a),y=d*Math.sin(a);
    const fade=Math.sin(Math.PI*u);
    fx(c,'flame',x+r*.06*Math.sin(i+u*5),y-r*(.09+u*.16),
      r*(.32+fade*.15),r*(.39+u*.46),.2*Math.cos(i+u*4),fade*.87);
  }
}
