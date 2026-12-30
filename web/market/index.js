import { createStreet } from './street.js';
import * as magic from './magic.js';
import * as layout from './layout.mjs';
import * as effects from './effects.js';
import * as alchemy from './alchemy.js';
import * as hostile from './hostile.js';
import {spellFloor} from './ground.js';
import { flatStalls } from './stalls.js';
import { chestArt } from './treasure.js';
import { drawFirearm,drawDoll,drawBarrels } from './models.js';

const view=window.nightMarket={
  ...magic,...layout,...effects,...alchemy,...hostile,spellFloor,flatStalls,chestArt,drawFirearm,drawDoll,drawBarrels,active:false,ready,
  reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
  render(...args){
    try{street.render(...args)}
    catch(error){
      console.warn('3D 야시장 그리기 실패',error);
      setActive(false);
    }
  }
};
let street,surface;
function setActive(active,reason='3D 배경을 불러오지 못했습니다'){
  view.active=active;
  surface.hidden=!active;
  const notice=document.getElementById('graphicsNotice');
  notice.hidden=active;
  notice.textContent=active?'':'2D 배경 사용 중 · '+reason;
}
function ready(){
  surface=document.createElement('canvas');
  surface.id='market';surface.setAttribute('aria-hidden','true');
  document.getElementById('frame').prepend(surface);
  try{
    const gl=surface.getContext('webgl2',{alpha:false,antialias:true})||
      surface.getContext('webgl2',{alpha:false,antialias:false});
    if(!gl)return setActive(false,'WebGL 2를 사용할 수 없습니다');
    street=createStreet(surface,gl);
    // Three.js installs its own restore handler first. Redraw only after the
    // renderer has rebuilt its GL state, including while the game is paused.
    surface.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      setActive(false,'3D 연결이 끊겼습니다');
      draw();
    });
    surface.addEventListener('webglcontextrestored',()=>{
      try{
        street.restore();
        setActive(true);
      }catch(error){
        console.warn('3D 야시장 복구 실패',error);
        setActive(false);
      }
      draw();
    });
    setActive(true);
  }catch(error){
    console.warn('3D 야시장 초기화 실패',error);
    setActive(false);
  }
}
