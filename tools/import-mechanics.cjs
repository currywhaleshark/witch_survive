// Bake the original rigid GLBs for the small on-screen models. No network or
// source project is needed when building or running the standalone game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../web/market/models');
const assets=path.resolve(process.argv[2]||'../witch/game/assets');
fs.mkdirSync(root,{recursive:true});
const sources={
  shotgun:'../models/bell_shotgun_v5/shotgun',
  gatling:'../models/camellia_gatling_v5/gatling',
  barrel:'weapons/firearm_material_v4/powder_barrel',
  doll:'actors/summons_v3/automaton_a_parts'
};
// The v5 cannon still uses the v4 assembly manifest. Its glTF has no group tags.
const rotor=new Set(JSON.parse(fs.readFileSync(path.join(assets,'weapons/firearm_material_v4/gatling.json'),'utf8'))
  .parts.filter(p=>p.group==='rotor').map(p=>p.name));
assert.equal(rotor.size,16);
// The original game's emberbird and brass_carousel shaders use UV2.x for
// small metal/wood inlays that otherwise disappear at battle scale.
const finishes={
  shotgun:{0:[.18,.185,.23],1:[.125,.176,.26],5:[.064,.043,.04],6:[.54,.235,.11],
    7:[.96,.84,.64],8:[.69,.145,.076],9:[.85,.56,.235],10:[.97,.77,.36],
    11:[.76,.39,.17],12:[.39,.225,.11],13:[.102,.595,.62],14:[1,.46,.046]},
  gatling:{0:[.16,.15,.18],1:[.23,.232,.273],4:[.60,.56,.506],5:[.039,.028,.038],
    9:[.827,.504,.155],10:[.98,.72,.32],12:[.26,.138,.071]}
};
// Rigid groups share one draw call. The gun turns around its -Z muzzle axis.
const limbs={part_005:2,part_008_L:2,part_003:3,part_008_R:3,
  part_001:4,part_009:4,part_004:5,part_010:5};
function readGlb(source){
  const file=path.resolve(assets,source+'.glb');
  const glb=fs.readFileSync(file),end=20+glb.readUInt32LE(12);
  const doc=JSON.parse(glb.subarray(20,end)),bin=glb.subarray(end+8);
  const view=i=>{
    const v=doc.bufferViews[i],start=v.byteOffset||0;
    assert.ok(!v.byteStride);
    return bin.subarray(start,start+v.byteLength);
  };
  function data(i){
    const a=doc.accessors[i],buf=view(a.bufferView);
    const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    return new Type(buf.buffer,buf.byteOffset+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]));
  }
  return {doc,data,view,file};
}
// Match skill_props.gd: take the two painted end caps from the art library
// but keep the original drum's assembly sockets, not the display positions.
const art=readGlb('../models/skill_art_v2');
const caps={end_cap_0:'CapLeft',end_cap_1:'CapRight'};

// Reject faces thinner than one step of the fixed-point position buffer.
// This removes collapsed edges from the reduced automaton without welding
// unrelated normals, paint seams or independently moving parts.
function drawable(pos,a,b,c,part){
  const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
  const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  const area2=nx*nx+ny*ny+nz*nz;
  // A's raised emblem overlaps the charge case on the inside. The stacked
  // boot soles face away from the overhead camera even at maximum stride.
  if(part==='node_charge'&&nz>0&&!nx&&!ny&&Math.abs(pos[a+2]/16384+.291)<.0001)return false;
  if((part==='part_003'||part==='part_005')&&ny<-.9999*Math.sqrt(area2))return false;
  return area2>Math.max(x*x+y*y+z*z,u*u+v*v+w*w,(x-u)**2+(y-v)**2+(z-w)**2);
}
async function bake(id,source){
  const model=readGlb(source),{doc,view,file}=model;
  const map=doc.materials[0].pbrMetallicRoughness.baseColorTexture.index;
  const image=doc.images[doc.textures[map].source];
  const bytesIn=image.uri?fs.readFileSync(path.resolve(path.dirname(file),image.uri)):view(image.bufferView);
  const {data:tex,info:{width,height}}=await sharp(bytesIn).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const pos=[],normal=[],color=[],motion=[],indices=[];
  let moving=0,swapped=0;
  for(const node of doc.nodes){
    if(node.mesh===undefined)continue;
    assert.ok(!node.children&&!node.matrix&&!node.rotation&&!node.scale);
    const group=rotor.has(node.name)?1:limbs[node.name]||0;
    if(group===1)moving++;
    const cap=id==='barrel'&&caps[node.name.split('__')[1]];
    const {data,doc:src}=cap?art:model;
    const mesh=cap?src.nodes.find(n=>n.name===cap).mesh:node.mesh;
    if(cap)swapped++;
    for(const p of src.meshes[mesh].primitives){
      const {POSITION,NORMAL,TEXCOORD_0,TEXCOORD_1,COLOR_0}=p.attributes;
      const xyz=data(POSITION),norm=data(NORMAL),uv=!cap&&data(TEXCOORD_0);
      const detail=finishes[id]&&data(TEXCOORD_1),paint=cap&&data(COLOR_0);
      if(cap)assert.ok(paint instanceof Uint16Array&&src.accessors[COLOR_0].normalized);
      const positions=[];
      for(let i=0;i<xyz.length/3;i++){
        let x=xyz[3*i]+node.translation[0];
        const y=xyz[3*i+1]+node.translation[1],z=xyz[3*i+2]+node.translation[2];
        // Bring the ankle rivets 2 mm clear of the shin plates.
        if((node.name==='part_008_L'||node.name==='part_008_R')&&
           Math.abs(Math.abs(x-.012)-.184)<.0001&&Math.hypot(y-.108,z+.022)<.014)x+=Math.sign(x)*.002;
        assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<2);
        positions.push(Math.round(x*16384),Math.round(y*16384),Math.round(z*16384));
      }
      const used=new Map();
      function vertex(i){
        if(used.has(i))return used.get(i);
        used.set(i,motion.length);
        const x=uv&&Math.max(0,Math.min(width-1,Math.floor(uv[2*i]*width)));
        const y=uv&&Math.max(0,Math.min(height-1,Math.floor(uv[2*i+1]*height)));
        const lining=node.name.includes('rotating_barrel')&&norm[i*3+2]<-.99;
        const tint=detail&&finishes[id][lining?5:Math.floor(detail[2*i]*16)];
        for(let j=0;j<3;j++){
          pos.push(positions[i*3+j]);
          normal.push(Math.round(norm[i*3+j]*127));
          const rgb=cap?255*(paint[4*i+j]/65535)**(1/2.2):tex[3*(x+y*width)+j];
          color.push(Math.round(tint?rgb*.28+tint[j]*255*.72:rgb));
        }
        motion.push(group);
        return motion.length-1;
      }
      const triangles=data(p.indices);
      for(let k=0;k<triangles.length;k+=3){
        const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
        if(drawable(positions,3*a,3*b,3*c,node.name))indices.push(vertex(a),vertex(b),vertex(c));
      }
    }
  }
  const n=motion.length;
  assert.ok(n<65536);
  if(id==='gatling')assert.equal(moving,16);
  if(id==='barrel')assert.equal(swapped,2);
  const bytes=Buffer.concat([new Uint32Array([n,indices.length]),new Uint16Array(indices),
    new Int16Array(pos),new Int8Array(normal),new Uint8Array(color),new Uint8Array(motion)
  ].map(a=>Buffer.from(a.buffer)));
  fs.writeFileSync(path.join(root,id+'.mesh'),bytes);
  console.log(id,n,'vertices',indices.length/3,'triangles',bytes.length,'bytes');
}

// Use exactly the same meshes, camera and lighting on phones without WebGL2.
async function fallback(){
  const {chromium}=require('playwright');
  const js=require('esbuild').buildSync({entryPoints:['web/market/models.js'],bundle:true,
    globalName:'models',loader:{'.mesh':'binary'},write:false}).outputFiles[0].text;
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    page.on('console',m=>{if(m.type()==='error')throw Error(m.text())});
    await page.addScriptTag({content:js});
    const sheet=await page.evaluate(()=>{
      const paint=models.createModelTile();
      const canvas=document.createElement('canvas');
      canvas.width=96*16;canvas.height=96*4;
      const ctx=canvas.getContext('2d');
      for(const [row,id] of ['shotgun','gatling','doll','barrel'].entries()){
        for(let i=0;i<16;i++){
          ctx.drawImage(paint(id,i*Math.PI/8,0),i*96,row*96,96,96);
        }
      }
      return canvas.toDataURL('image/webp',.95);
    });
    fs.writeFileSync(path.resolve(root,'../../mechanics.webp'),Buffer.from(sheet.split(',')[1],'base64'));
  }finally{await browser.close()}
}
async function main(){
  for(const [id,source] of Object.entries(sources))await bake(id,source);
  await fallback();
}
main().catch(e=>{console.error(e);process.exitCode=1});
