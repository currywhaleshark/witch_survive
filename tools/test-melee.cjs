// Exercise the real attack and walking clocks in the offline build.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  fs.mkdirSync('check',{recursive:true});
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL('night-shift.html').href);
  await p.waitForSelector('#start:enabled');
  const report=await p.evaluate(()=>{
   sound=false;profile.dispatched=true;
   const ok=(value,label)=>{if(!value)throw Error(label)};
   let poses=0;
   const tile=document.createElement('canvas'),c=tile.getContext('2d',{willReadFrequently:true});
   tile.width=tile.height=360;
   for(const [name,frames] of Object.entries(meleeFrames)){
     for(const frame of frames){
       ok(frame.length===8,name+' directions');
       for(const [x,y,w,h,l,t] of frame){
         const im=img[name];
         ok(x>=0&&y>=0&&x+w<=im.width&&y+h<=im.height&&w<=360&&h<=360,name+' bounds');
         ok(Number.isFinite(l+t),name+' pivot');
         c.clearRect(0,0,w,h);c.drawImage(im,x,y,w,h,0,0,w,h);
         const data=c.getImageData(0,0,w,h).data;
         let solid=0;
         for(let j=0;j<w*h;j++)if(data[j*4+3]>100){
           ok(j>=w&&j<w*(h-1)&&j%w!==0&&j%w!==w-1,name+' cut off');
           solid++;
         }
         ok(solid>40,name+' empty');poses++;
       }
     }
   }
   window.beginMelee=(id,path)=>{
     home();const who=weaponOwner[id];selectWitch(who);
     profile.campaign.starters[who]=id;start();
     const g=game;
     g.spawn=1e4;g.need=1e5;g.mobs=[];g.immune=99;g.evolved[id]=path;
     if(path)g.upgrade[id]=7;
     return g;
   };
   const cases=[['cutter',null],['cutter','haste'],['cutter','power'],['thread',null],
     ['thread','haste'],['thread','power'],['rend',null]];
   const parts=[],emit=market.playerPart;
   market.playerPart=(...args)=>{parts.push([args[1],args[3]]);return emit(...args)};
   for(const [id,path] of cases){
     const tool=id==='cutter',g=beginMelee(id,path),mark=spawn(0,50);
     Object.assign(mark,{hp:100000,max:100000,speed:0});
     const steps=new Set(),swings=new Set(),art=tool?'toolmove':'snipmove';
     let chainStart;
     keys.add('d');
     for(let i=0;i<280;i++){
       mark.x=g.x+52;mark.y=g.y;
       tick(1/60);
       const active=tool?g.toolSwing?.until>g.t:g.sewing?.swing||g.rendSwing&&g.t-g.rendSwing.start<g.rendSwing.duration;
       if(!active)continue;
       parts.length=0;const step=Math.floor(g.walk)%8;
       drawWitch(g,step+1);
       ok(parts.length===2&&parts[0][0]===img.strides&&parts[1][0]===img[art],id+' split');
       ok(parts[0][1]===meleeFrames.strides[(tool?0:8)+step][0],id+' foot phase');
       steps.add(step);swings.add(parts[1][1]);
       if(tool&&path){
         chainStart??=g.toolSwing.start;
         ok(chainStart===g.toolSwing.start,'restarted fast loop');
       }
     }
     keys.clear();
     ok(steps.size===8&&swings.size>=6&&mark.hp<100000,id+' movement '+[steps.size,swings.size]);
     g.t+=1;g.walk=0;g.fire=0;mark.x=g.x+45;mark.y=g.y;
     witchFire(mark);parts.length=0;drawWitch(g,0);
     ok(tool?parts[0][0]===img.toolhit:parts.length===0,id+' stationary');
     g.walk=2.2;g.face=PI;parts.length=0;drawWitch(g,3);
     ok(parts[0][1]===meleeFrames.strides[(tool?0:8)+6][0],id+' reverse');
     if(tool){
       g.t+=2;parts.length=0;drawWitch(g,3);
       ok(parts[0][0]===img.toolwalk,'equipped after recovery');
     }
   }
   market.playerPart=emit;state='capture';
   return {poses,loadouts:cases.length};
  });
  assert.equal(report.poses,976);
  const proof=await p.evaluate(()=>{
   const out=document.createElement('canvas'),c=out.getContext('2d');
   out.width=8*178;out.height=6*162;
   const cases=[['cutter',null],['cutter','haste'],['cutter','power'],['thread',null],['thread','haste'],['rend',null]];
   for(const [row,[id,path]] of cases.entries()){
     const g=beginMelee(id,path);
     for(let j=0;j<8;j++){
       const a=j*PI/4;
       g.t=j;g.walk=j+.3;g.face=0;
       witchFire({x:50*Math.cos(a),y:50*Math.sin(a),hp:100,r:15});
       g.t+=id==='cutter'?.13:.15;
       ctx.save();ctx.setTransform(1.64,0,0,1.64,178,221);ctx.fillStyle='#183044';
       ctx.fillRect(-120,-160,240,280);shadow(g,20);drawWitch(g,j+1);ctx.restore();
       c.drawImage(field,0,0,356,324,j*178,row*162,178,162);
     }
   }
   state='capture';
   return out.toDataURL();
  });
  fs.writeFileSync('check/melee-run.png',Buffer.from(proof.split(',')[1],'base64'));
  for(const use3D of [true,false]){
   const visible=await p.evaluate(use3D=>{
     market.set3D(use3D);battleFX.transparency=100;
     const g=beginMelee('cutter','power');g.walk=4.1;g.face=PI/2;
     witchFire(spawn(0,65));g.t+=.1;draw();state='capture';
     return market.active===use3D;
   },use3D);
   assert.ok(visible,'renderer');
   await p.screenshot({path:'check/melee-'+(use3D?'3d':'2d')+'.png',scale:'css'});
  }
  assert.deepEqual(errors,[]);
  console.log('Melee atlases, held tools, movement, rapid attacks, recovery and backpedal OK',report);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
