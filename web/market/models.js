import * as T from 'three';
import shotgun from './models/shotgun.mesh';
import gatling from './models/gatling.mesh';
import doll from './models/doll.mesh';
import barrel from './models/barrel.mesh';
import { cacheBitmap,glow,glint,muzzle,shadow } from './magic.js';

const TAU=Math.PI*2, tilt=.63, span=1.6, center=.56;
const models={shotgun,gatling,doll,barrel};

// See tools/import-mechanics.cjs. All parts of one model share one vertex buffer
// per attribute and one index buffer, including the moving parts.
function geometry(bytes){
  const [n,count]=new Uint32Array(bytes.buffer,bytes.byteOffset,2);
  let at=bytes.byteOffset+8;
  function take(type,count,components=1,normalized=false){
    const array=new type(bytes.buffer,at,count*components);
    at+=array.byteLength;
    return new T.BufferAttribute(array,components,normalized);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(take(Uint16Array,count));
  geo.setAttribute('position',take(Int16Array,n,3));
  geo.setAttribute('normal',take(Int8Array,n,3,true));
  geo.setAttribute('color',take(Uint8Array,n,3,true));
  geo.setAttribute('joint',take(Uint8Array,n));
  return geo;
}

function yaw(angle){
  // Undo camera foreshortening so local -Z projects along the shot.
  return Math.atan2(-Math.cos(angle),-Math.sin(angle)/tilt);
}
// Revolve the herb flask profile. Shade the glass and the suspended liquid in
// one pass so a spinning transparent bottle never sorts against its contents.
function makeFlask(){
  const group=new T.Group();
  const profile=[];
  for(let i=0;i<=16;i++){
    const a=-Math.PI/2+i*2.78/16;
    profile.push(new T.Vector2(.36*Math.cos(a),.36*Math.sin(a)));
  }
  for(const [r,y] of [[.108,.38],[.108,.51],[.14,.52],[.14,.57],[.084,.57]])
    profile.push(new T.Vector2(r,y));
  const glass=new T.ShaderMaterial({
    transparent:true,
    vertexShader:`
      varying vec3 n;
      varying vec3 p;
      void main(){
        n=normalMatrix*normal;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 p;
      void main(){
        vec3 N=normalize(n);
        float rim=1.-max(0.,N.z);
        float gloss=pow(max(0.,dot(N,normalize(vec3(-.45,.56,.75)))),24.);
        float h=p.y+.11*p.x-.09;
        float liquid=(1.-smoothstep(-.02,.02,h))*smoothstep(.33,.57,N.z);
        vec3 acid=mix(vec3(.16,.64,.09),vec3(.91,1.,.19),smoothstep(-.32,.1,h));
        vec3 col=mix(vec3(.12,.48,.47),acid,liquid);
        col+=vec3(.9,1.,.87)*(rim*rim*1.5+1.4*gloss+.4*(1.-smoothstep(.0,.04,abs(h))));
        gl_FragColor=vec4(col,min(1.,.65+rim+liquid+gloss));
      }`
  });
  group.add(new T.Mesh(new T.LatheGeometry(profile,24),glass));
  for(const [r,y,h,color] of [[.15,.49,.068,0xffbb3a],[.103,.622,.12,0xb05d32],[.11,.68,.02,0xffc471]]){
    const part=new T.Mesh(new T.CylinderGeometry(r,r*.92,h,16),new T.MeshBasicMaterial({color}));
    part.position.y=y;group.add(part);
  }
  return group;
}
// Composite just the small moving model in the same layer as the witch.
// A single transparent tile is reused across all models.
export function createModelTile(){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})||
    canvas.getContext('webgl2',{alpha:true,antialias:false});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setSize(160,160,false);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,10);
  camera.position.set(0,tilt*3,Math.sqrt(1-tilt*tilt)*3);
  camera.lookAt(0,0,0);
  const uniforms={pivot:{value:new T.Vector3()},phase:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,vertexColors:true,
    vertexShader:`
      uniform vec3 pivot;
      uniform float phase;
      attribute float joint;
      varying vec3 rgb;
      varying vec3 surface;
      void main(){
        vec3 p=position/16384.-pivot,n=normal;
        if(joint==1.){
          float s=sin(phase),c=cos(phase);
          mat2 spin=mat2(c,s,-s,c);
          p.xy=spin*p.xy;
          n.xy=spin*n.xy;
        }else if(joint>1.){
          bool leg=joint<4.;
          float stride=sin(phase)*(mod(joint,2.)==0.?1.:-1.);
          float a=stride*(leg?.62:-.53);
          mat2 swing=mat2(cos(a),sin(a),-sin(a),cos(a));
          vec2 anchor=vec2((leg?.27:.45)-pivot.y,-.02);
          p.yz=anchor+swing*(p.yz-anchor);
          n.yz=swing*n.yz;
        }
        rgb=color;
        surface=normalMatrix*n;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 rgb;
      varying vec3 surface;
      void main(){
        vec3 n=normalize(surface);
        vec3 key=normalize(vec3(-.35,.78,.57));
        float light=max(0.,dot(n,key));
        float glint=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),12.);
        float rim=pow(1.-abs(n.z),3.);
        vec3 brass=vec3(1.,.84,.55),blue=vec3(.38,.83,1.);
        vec3 col=rgb*(.82+.76*light)+glint*brass*.76;
        col+=rim*mix(brass,blue,smoothstep(-.6,.6,n.x))*.76;
        gl_FragColor=vec4(col,1.);
      }`
  });
  const shapes={};
  const mesh=new T.Mesh(geometry(shotgun),material);
  shapes.shotgun=mesh.geometry;
  mesh.frustumCulled=false;scene.add(mesh);
  let flask;
  const render=(id,angle,phase)=>{
    if(context.isContextLost())return null;
    if(id==='flask'){
      if(!flask){flask=makeFlask();scene.add(flask)}
      flask.quaternion.copy(camera.quaternion);
      flask.rotateZ(-angle);flask.rotateX(phase);
      mesh.visible=false;flask.visible=true;
      renderer.render(scene,camera);
      mesh.visible=true;flask.visible=false;
      return canvas;
    }
    mesh.geometry=shapes[id]??=geometry(models[id]);
    mesh.rotation.y=yaw(angle);
    if(id==='doll')uniforms.pivot.value.set(0,.44,0);
    else if(id==='barrel')uniforms.pivot.value.set(0,.248,0);
    else uniforms.pivot.value.set(0,0,center);
    uniforms.phase.value=phase;
    renderer.render(scene,camera);
    return canvas;
  };
  render.dispose=()=>{
    renderer.dispose();
    if(!context.isContextLost())renderer.forceContextLoss();
  };
  return render;
}

let renderTile;
export function releaseModelTile(){
  renderTile?.dispose();
  renderTile=undefined;
}
function model(c,id,a,phase,x,y,unit,fallback,active){
  if(active&&renderTile===undefined)renderTile=createModelTile();
  const tile=active&&renderTile?.(id,a,phase);
  const size=span*unit;
  c.save();c.translate(x,y);
  if(tile)c.drawImage(tile,-size/2,-size/2,size,size);
  else if(id==='flask'){
    c.rotate(a);
    c.fillStyle='#de8241';c.fillRect(-3,-20,6,5);
    c.fillStyle='#95eee4';c.fillRect(-3,-16,6,9);
    c.fillStyle='#ffcf5d';c.fillRect(-4,-16,8,3);
    c.beginPath();c.arc(0,0,10,0,TAU);c.fillStyle='#247a65';c.fill();
    c.strokeStyle='#cbfff9';c.lineWidth=1.6;c.stroke();
    c.beginPath();c.arc(0,0,8,-.28,Math.PI+.28);c.fillStyle='#b7f23a';c.fill();
  }
  else{
    const frame=Math.round(a*16/TAU);
    const row=id==='shotgun'?0:id==='gatling'?1:id==='doll'?2:3;
    if(id!=='doll')c.rotate(a-frame*TAU/16);
    c.drawImage(fallback,((frame%16+16)%16)*96,row*96,96,96,-size/2,-size/2,size,size);
  }
  c.restore();
}

export function drawFlask(c,x,y,roll,tumble,active){
  model(c,'flask',roll,tumble,x,y,30,null,active);
  glint(c,x-5,y-6,3.6,.98);
}
export function drawFirearm(c,g,fallback,active,reduced,ally=1){
  const gun=g.firearm,rapid=g.evolved.gear==='haste',a=gun.aim;
  const unit=rapid?45:41;
  const back=center*unit/Math.hypot(Math.cos(a),Math.sin(a)/tilt);
  const kick=reduced?0:Math.sin(Math.max(0,g.shot)/.12*Math.PI)*(rapid?2.6:5);
  const dx=Math.cos(a),dy=Math.sin(a);
  const x=gun.x-dx*kick,y=gun.y-gun.lift-dy*kick;
  const cx=x-dx*back,cy=y-dy*back;
  glow(c,cx,cy,30,'#ffb239',.27*ally,.74);
  model(c,rapid?'gatling':'shotgun',a,gun.spin,cx,cy,unit,fallback,active);
  if(ally&&g.shot>0){
    c.save();c.globalAlpha*=ally;c.translate(x,y);c.rotate(a);
    if(rapid)c.scale(.72,.72);
    muzzle(c,g.shot);c.restore();
  }
}
export function drawDoll(c,p,fallback,active,reduced){
  const cycle=reduced?0:p.age*24;
  const hop=Math.abs(Math.sin(cycle))*3;
  const pulse=.5+.5*Math.sin(p.age*29);
  shadow(c,p,12);
  glow(c,p.x,p.y-7,24,'#ff9f24',.48,.64);
  const unit=40;
  const cy=p.y-.44*unit*Math.sqrt(1-tilt*tilt)-hop;
  model(c,'doll',p.aim,cycle,p.x,cy,unit,fallback,active);
  // Spark at the last fuse segment, in local coordinates of automaton A.
  const a=yaw(p.aim),s=Math.sin(a),k=Math.cos(a);
  const x=p.x+unit*(.23*k-.11*s),y=cy-unit*(.51*Math.sqrt(1-tilt*tilt)+tilt*(.23*s+.11*k));
  glow(c,x,y,14,'#ff6c20',.8);
  glint(c,x,y,4+3*pulse,1);
}

// A stationary powder barrel needs only one render per placement direction.
const barrels=new Map();
export function drawBarrels(c,g,fallback,active,reduced){
  const unit=50,up=Math.sqrt(1-tilt*tilt);
  for(const p of g.mines){
    const a=p.aim,turn=yaw(a),cy=p.y-.248*unit*up;
    const key=active?'3d:'+a:'2d:'+a;
    if(!barrels.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=160;
      model(tile.getContext('2d'),'barrel',a,0,80,80,100,fallback,active);
      cacheBitmap(barrels,key,tile);
    }
    const heat=Math.max(0,1-p.life/.85);
    const tint=p.path==='pull'?'#69edff':p.path==='speed'?'#ff6020':'#ffb13c';
    shadow(c,p,14);
    glow(c,p.x,p.y,29,tint,.48+heat*.32,.52);
    c.drawImage(barrels.get(key),p.x-40,cy-40,80,80);
    // Original Socket_fuse_tip is (.52, .393, .01) in the model.
    const s=Math.sin(turn),k=Math.cos(turn);
    const x=p.x+unit*(.52*k+.01*s),y=cy-unit*(.145*up+tilt*(.52*s-.01*k));
    const flicker=reduced?0:Math.sin(p.life*25);
    glow(c,x,y,15+heat*10,'#ff691c',.83+flicker*.12);
    glint(c,x,y,4+heat*5+flicker,1);
    if(!reduced)for(let j=0;j<3;j++){
      const t=(p.life*2.4+j/3)%1;
      glint(c,x+Math.sin(j*4+p.life*4)*t*8,y-t*14,2.4*(1-t),1-t);
    }
  }
}
