// Bake the original rigid GLBs for the small on-screen models. No network or
// source project is needed when building or running the standalone game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'../web/market/models');
fs.mkdirSync(root,{recursive:true});
const sources={
  shotgun:'weapons/firearm_material_v3/shotgun',
  gatling:'weapons/firearm_material_v4/gatling',
  barrel:'weapons/firearm_material_v4/powder_barrel',
  doll:'actors/automaton_nodes_v1/automaton_a_parts'
};
// Rigid groups share one draw call. The gun turns around its -Z muzzle axis.
const limbs={part_005:2,part_008_L:2,part_003:3,part_008_R:3,
  part_001:4,part_009:4,part_004:5,part_010:5};
for(const [id,source] of Object.entries(sources)){
  const file=path.resolve(process.argv[2]||'../witch/game/assets',source+'.glb');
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
    return new Type(buf.buffer,buf.byteOffset+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]));
  }
  const image=doc.images.find(m=>m.name.endsWith('color'));
  const tex=PNG.sync.read(image.uri?fs.readFileSync(path.resolve(path.dirname(file),image.uri)):view(image.bufferView));
  const pos=[],normal=[],color=[],motion=[],indices=[];
  for(const node of doc.nodes){
    if(node.mesh===undefined)continue;
    assert.ok(!node.children&&!node.matrix&&!node.rotation&&!node.scale);
    const group=node.extras?.motion_group==='rotor'?1:limbs[node.name]||0;
    for(const p of doc.meshes[node.mesh].primitives){
      const {POSITION,NORMAL,TEXCOORD_0}=p.attributes;
      const xyz=data(POSITION),norm=data(NORMAL),uv=data(TEXCOORD_0);
      const mat=doc.materials[p.material],base=mat.pbrMetallicRoughness.baseColorFactor;
      const offset=motion.length;
      for(const idx of data(p.indices))indices.push(offset+idx);
      for(let i=0;i<xyz.length/3;i++){
        const x=Math.max(0,Math.min(tex.width-1,Math.floor(uv[2*i]*tex.width)));
        const y=Math.max(0,Math.min(tex.height-1,Math.floor(uv[2*i+1]*tex.height)));
        for(let j=0;j<3;j++){
          const v=xyz[i*3+j]+node.translation[j];
          assert.ok(Math.abs(v)<2);
          pos.push(Math.round(v*16384));
          normal.push(Math.round(norm[i*3+j]*127));
          color.push(base?Math.round(Math.pow(base[j],1/2.2)*255):tex.data[4*(x+y*tex.width)+j]);
        }
        motion.push(group);
      }
    }
  }
  const n=motion.length;
  assert.ok(n<65536);
  if(id==='gatling')assert.equal(doc.nodes.filter(o=>o.extras?.motion_group==='rotor').length,16);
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
fallback().catch(e=>{console.error(e);process.exitCode=1});
