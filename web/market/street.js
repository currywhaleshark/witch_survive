import * as T from 'three';
import { SIN,COS,lettering } from './stalls.js';
import { groundTile,places } from './districts.js';
import { fixtures } from './landmarks.js';
import { BLOCK,roofOpacity } from './layout.mjs';
import { palette } from './magic.js';
import { paving,wetStone } from './paving.js';

function lights(points){
  const pos=[],uv=[],color=[],index=[];
  for(const {x,y,h,r,tint,intensity} of points){
    const k=pos.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x+u*r,h,(y+v*r)/SIN);
      uv.push(u,v);
      color.push((tint>>16)*intensity/255,((tint>>8)&255)*intensity/255,(tint&255)*intensity/255);
    }
    index.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('canopy',new T.BufferAttribute(new Float32Array(pos.length/3),1));
  geo.setIndex(index);
  return geo;
}

export function createStreet(canvas,context,light=false){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:context.getContextAttributes().alpha});
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,3200);
  camera.position.set(0,1400*SIN,1400*COS);
  camera.lookAt(0,0,0);
  const scene=new T.Scene(), props=new T.Group();
  scene.add(props);
  const mirror=new T.WebGLRenderTarget(1,1);
  const {stone,grain}=paving();
  const uniforms={
    stone:{value:stone},grain:{value:grain},reflection:{value:mirror.texture},
    pavingTile:{value:new T.Vector4()},
    size:{value:new T.Vector2()},center:{value:new T.Vector2()},hero:{value:new T.Vector2()},
    beam:{value:new T.Vector2()},time:{value:0},power:{value:0},
    aura:{value:new T.Color()},
    lampTint:{value:new T.Color()},warm:{value:new T.Color()},cool:{value:new T.Color()},rain:{value:1},
    windows:{value:Array.from({length:6},()=>new T.Vector3())},
    flashes:{value:Array.from({length:4},()=>new T.Vector3())}
  };
  const road=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:wetStone
  }));
  road.renderOrder=-10;
  road.frustumCulled=false;
  scene.add(road);
  const labels=lettering();
  // One mesh for all solid details and one additive pass for the light halos.
  // Keep the deck and counter visible. Only the canopy covering the witch fades.
  const vertexShader=`
    varying vec3 rgb;
    varying vec3 local;
    varying vec2 st;
    varying float fade;
    attribute float canopy;
    uniform float roof;
    uniform bool cable;
    void main(){
      vec2 center=vec2(modelMatrix[3].x,modelMatrix[3].z*${SIN});
      fade=cable?smoothstep(46.,139.,abs(center.y-44.)):mix(1.,roof,canopy*step(0.,modelMatrix[1].y));
      rgb=color;st=uv;local=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  const materials=[false,true].map(cable=>[false,true].map(halo=>new T.ShaderMaterial({
    uniforms:{labels:{value:labels},grain:{value:grain},cable:{value:cable},roof:{value:1}},
    vertexShader,vertexColors:true,side:T.DoubleSide,transparent:true,
    forceSinglePass:true,depthWrite:!halo,depthTest:!halo,
    blending:halo?T.AdditiveBlending:T.NormalBlending,
    fragmentShader:`
      uniform sampler2D labels;
      uniform sampler2D grain;
      varying vec3 rgb;
      varying vec3 local;
      varying vec2 st;
      varying float fade;
      void main(){
        if(fade<.001)discard;
        ${halo?`
        float d=length(st);
        float a=pow(max(0.,1.-d),2.5);
        gl_FragColor=vec4(rgb,fade*a);`:`
        vec2 weave=local.xz+local.y*vec2(.31,.75);
        float thread=texture2D(grain,weave/204.).x;
        float shade=.96+.13*(thread-.5)-.26*smoothstep(42.,67.,abs(local.x));
        vec3 tex=st.x<0.?rgb*shade:texture2D(labels,st).rgb;
        gl_FragColor=vec4(tex,fade);`}
      }`
  })));
  // Reuse a pool of meshes as the camera moves from one block to the next.
  let pool=[],route;
  function releaseProps(){
    props.clear();
    for(const model of pool){model.geo.dispose();model.glow.dispose()}
  }
  function selectDistrict(next){
    if(next===route)return;
    releaseProps();
    if(route!==undefined||next)refreshMaps(next);
    route=next;
    const {width,height,top,lamps}=groundTile(route);
    uniforms.pavingTile.value.set(width,height,top,lamps);
    const {lamp,lights:[warm,cool]}=places[route];
    uniforms.lampTint.value.setHex(lamp,T.LinearSRGBColorSpace);
    uniforms.warm.value.setHex(warm,T.LinearSRGBColorSpace);
    uniforms.cool.value.setHex(cool,T.LinearSRGBColorSpace);
    uniforms.rain.value=route<3||route===9?1:0;
    pool=fixtures(route).map(({geo,halos},i)=>({geo,glow:lights(halos),objects:[],used:0,mats:materials[+(i===4)]}));
    reflectedX=undefined;
  }
  function place(id,x,y,c=1,s=0,opacity=1){
    const model=pool[id],k=model.used++;
    if(!model.objects[k]){
      const group=new T.Group();
      group.matrixAutoUpdate=false;
      const body=new T.Mesh(model.geo,model.mats[0]),lights=new T.Mesh(model.glow,model.mats[1]);
      body.onBeforeRender=()=>{
        body.material.uniforms.roof.value=group.userData.opacity;
        body.material.uniformsNeedUpdate=true;
      };
      lights.renderOrder=2;
      group.add(body,lights);model.objects.push(group);props.add(group);
    }
    const object=model.objects[k];
    object.userData.opacity=opacity;
    // Apply yaw in the combat plane before undoing camera foreshortening.
    object.visible=true;
    object.matrix.set(c,0,s*SIN,x, 0,1,0,0, -s/SIN,0,c,y/SIN, 0,0,0,1);
    object.matrixWorldNeedsUpdate=true;
  }
  let reflectedX,reflectedY,reflectedRoute;
  function render(g,w,h,ox,oy,scale,ally=1){
    selectDistrict(g.district?.art??g.route??0);
    const u=uniforms, cx=w/2-ox, cy=h/2-oy;
    const dpr=Math.min(light?1:1.6,scale),reflectionScale=light?.45:.64;
    if(u.size.value.x!==w||u.size.value.y!==h||canvas.width!==Math.round(w*dpr)){
      u.size.value.set(w,h);
      camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
      mirror.setSize(Math.ceil(w*reflectionScale),Math.ceil(h*reflectionScale));
      reflectedX=undefined;
    }
    u.center.value.set(cx,cy);u.hero.value.set(g.x,g.y);u.time.value=g.t;
    u.aura.value.set(palette[g.hero].light);
    u.power.value=g.upgrade.lens?ally:0;
    u.beam.value.set(Math.cos(g.sweep),Math.sin(g.sweep));
    const spots=u.flashes.value;
    let n=0;
    for(let i=Math.max(0,g.effects.length-4);i<g.effects.length;i++){
      const p=g.effects[i];
      spots[n++].set(p.x,p.y,-p.life*3);
    }
    if(g.evolved.storm==='haste'){
      for(const b of g.stormBlades){
        if(n===4)break;
        spots[n++].set(b.x,b.y,.62);
      }
    }else if(g.upgrade.storm){
      const count=Math.ceil(g.upgrade.storm/2)+2;
      for(let i=0;i<count&&n<4;i++){
        const a=i*Math.PI*2/count+g.t*3.6;
        spots[n++].set(g.x+Math.cos(a)*g.stormRadius,g.y+Math.sin(a)*g.stormRadius,.62);
      }
    }
    for(const p of g.specialShots){
      if(n===4)break;
      spots[n++].set(p.x,p.y,.7);
    }
    if(g.doll&&n<4)spots[n++].set(g.doll.x,g.doll.y,.82);
    if(g.shot>0&&n<4){
      if(g.firearm)spots[n++].set(g.firearm.x,g.firearm.y,g.shot*6);
      else spots[n++].set(g.x+Math.cos(g.aim)*39,g.y+Math.sin(g.aim)*39,g.shot*6);
    }
    for(let i=g.shots.length-1;i>=0&&n<4;i-=2){
      const p=g.shots[i];spots[n++].set(p.x,p.y,.42);
    }
    for(let i=g.rings.length-1;i>=0&&n<4;i--){
      const p=g.rings[i];spots[n++].set(p.x,p.y,p.life*2.4);
    }
    for(let i=0;i<n;i++)spots[i].z*=ally;
    while(n<4)spots[n++].z=0;
    for(const model of pool)model.used=0;
    let lit=0;
    for(const shop of g.shops){
      const x=shop.x-cx,y=shop.y-cy;
      if(Math.abs(x)>w/2+130||Math.abs(y)>h/2+155)continue;
      place(shop.id,x,y,shop.c,shop.s,roofOpacity(shop,g));
      if(lit<6)u.windows.value[lit++].set(shop.x,shop.y+35,shop.id===0?-1:1);
    }
    while(lit<6)u.windows.value[lit++].z=0;
    const {top,height,lamps}=groundTile(route);
    const y0=Math.floor((-oy-top)/height)*height+top;
    for(let y=y0+lamps;!g.district?.bounds&&y<h-oy+180;y+=height){
      for(let col=Math.floor((-ox-200)/BLOCK);col<=(w-ox+130)/BLOCK;col++){
        const x=(col+.5)*BLOCK-cx;
        place(4,x+BLOCK/2,y-cy);
      }
    }
    for(const model of pool)for(let i=model.used;i<model.objects.length;i++)model.objects[i].visible=false;
    // Reflect the real kiosks across the ground, then distort the low resolution
    // reflection in the paving shader. The street itself never samples its own pass.
    if(cx!==reflectedX||cy!==reflectedY||g.route!==reflectedRoute){
      props.scale.y=-1;road.visible=false;
      renderer.setRenderTarget(mirror);renderer.render(scene,camera);
      props.scale.y=1;road.visible=true;
      renderer.setRenderTarget(null);
      reflectedX=cx;reflectedY=cy;reflectedRoute=g.route;
    }
    renderer.render(scene,camera);
  }
  // The export tool uses the exact same projection and materials for 2D.
  function renderFixture(next,id,w,h){
    selectDistrict(next);
    for(const model of pool){
      model.used=0;
      for(const obj of model.objects)obj.visible=false;
    }
    const y=id===4?200:0; // Clear the camera's overhead fade zone.
    camera.left=-w/2;camera.right=w/2;camera.top=h-60-y;camera.bottom=-60-y;
    camera.updateProjectionMatrix();renderer.setSize(w*2,h*2,false);
    road.visible=false;place(id,0,y);renderer.render(scene,camera);
  }
  function refreshMaps(next){
    const fresh=paving(next);
    stone.image=fresh.stone.image;grain.image=fresh.grain.image;labels.image=lettering(next).image;
    stone.needsUpdate=grain.needsUpdate=labels.needsUpdate=true;
  }
  function restore(){
    // GPU resets can erase the source canvases too. Rebuild the tiles and the
    // reflection even if the player has not moved since the context was lost.
    light=true;
    uniforms.size.value.set(0,0);
    refreshMaps(route||0);
    reflectedX=undefined;
  }
  function dispose(){
    releaseProps();
    mirror.dispose();stone.dispose();grain.dispose();labels.dispose();
    road.material.dispose();road.geometry.dispose();
    for(const material of materials.flat())material.dispose();
    renderer.dispose();
    if(!context.isContextLost())renderer.forceContextLoss();
  }
  return {render,restore,dispose,renderFixture};
}
