import { createStreet } from './street.js';
import * as magic from './magic.js';
import * as layout from './layout.mjs';
import * as effects from './effects.js';
import * as alchemy from './alchemy.js';
import * as hostile from './hostile.js';
import {setVFX,fx,fxBurst} from './vfx.js';
import {spellFloor} from './ground.js';
import { paintRoad,flatStreet } from './flat.js';
import { chestArt } from './treasure.js';
import { drawFirearm,drawDoll,drawBarrels,releaseModelTile } from './models.js';

const view=window.nightMarket={
  setVFX,fx,fxBurst,
  ...magic,...layout,...effects,...alchemy,...hostile,spellFloor,paintRoad,flatStreet,chestArt,drawFirearm,drawDoll,drawBarrels,active:false,ready,set3D,
  reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
  render(...args){
    try{street.render(...args)}
    catch(error){
      console.warn('3D 야시장 그리기 실패',error);
      fallback('3D 배경을 그리지 못했습니다',true);
    }
  }
};

// Give the browser a chance to restore the existing context first. If it
// never responds, try a fresh, lighter street twice, only in a visible tab.
const retryDelays=[4000,12000];
let street,surface,retryButton,retryTimer,enabled=false,waiting=false,attempts=0,activeSince=0;
function scheduleRetry(){
  clearTimeout(retryTimer);
  if(!enabled||!waiting||document.hidden||attempts>=retryDelays.length)return;
  retryTimer=setTimeout(()=>{
    attempts++;
    reconnect();
  },retryDelays[attempts]);
}
function fallback(reason,retry){
  view.active=false;
  surface.hidden=true;
  const notice=document.getElementById('graphicsNotice');
  document.getElementById('graphicsReason').textContent='2D 배경 · '+reason;
  if(!retryButton.isConnected)notice.append(retryButton);
  notice.hidden=false;
  waiting=retry;
  scheduleRetry();
}
function activate(){
  waiting=false;
  clearTimeout(retryTimer);
  activeSince=performance.now();
  view.active=true;
  surface.hidden=false;
  document.getElementById('graphicsNotice').hidden=true;
  retryButton.remove();
}
function lost(event){
  event.preventDefault();
  if(!enabled||event.currentTarget!==surface)return;
  if(performance.now()-activeSince>60000)attempts=0;
  fallback('3D 연결이 끊겼습니다',true);
  draw();
}
function restored(event){
  if(!enabled||event.currentTarget!==surface)return;
  try{
    street.restore();
    activate();
  }catch(error){
    console.warn('3D 야시장 복구 실패',error);
    fallback('3D 복구에 실패했습니다',true);
  }
  draw();
}
function releaseStreet(){
  surface.removeEventListener('webglcontextlost',lost);
  surface.removeEventListener('webglcontextrestored',restored);
  street?.dispose();
  street=null;
}
function connect(canvas,light){
  const gl=(!light&&canvas.getContext('webgl2',{alpha:false,antialias:true}))||
    canvas.getContext('webgl2',{alpha:false,antialias:false});
  if(!gl||gl.isContextLost())return false;
  const next=createStreet(canvas,gl,light);
  // Register after Three.js so its GL state is ready before our redraw.
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  if(canvas!==surface){
    releaseStreet();
    surface.replaceWith(canvas);
    surface=canvas;
  }
  street=next;
  activate();
  return true;
}
function reconnect(){
  if(!enabled||view.active)return;
  try{
    // Retain the old surface and its restore listener if allocation fails.
    const canvas=surface.cloneNode(false);
    canvas.width=canvas.height=1;
    if(!connect(canvas,true)){
      fallback('3D 재연결에 실패했습니다',waiting);
      return;
    }
  }catch(error){
    console.warn('3D 야시장 재연결 실패',error);
    fallback('3D 재연결에 실패했습니다',waiting);
    return;
  }
  draw();
}
function ready(use3D=true){
  surface=document.createElement('canvas');
  surface.id='market';surface.setAttribute('aria-hidden','true');
  document.getElementById('frame').prepend(surface);
  retryButton=document.createElement('button');
  retryButton.type='button';retryButton.id='retry3D';retryButton.textContent='3D 다시 연결';
  retryButton.onclick=reconnect;
  document.addEventListener('visibilitychange',scheduleRetry);
  set3D(use3D);
}
function set3D(use3D){
  enabled=use3D;
  waiting=false;attempts=0;
  clearTimeout(retryTimer);
  if(!enabled){
    view.active=false;
    surface.hidden=true;
    document.getElementById('graphicsNotice').hidden=true;
    retryButton.remove();
    if(street){
      releaseStreet();
      // A disposed WebGL context cannot be reused by a later opt-in.
      const blank=surface.cloneNode(false);
      blank.width=blank.height=1;
      surface.replaceWith(blank);surface=blank;
    }
    releaseModelTile();
    return;
  }
  if(view.active)return;
  try{
    if(!connect(surface,false))fallback('WebGL 2를 사용할 수 없습니다',false);
  }catch(error){
    console.warn('3D 야시장 초기화 실패',error);
    fallback('3D 배경을 불러오지 못했습니다',false);
  }
}
