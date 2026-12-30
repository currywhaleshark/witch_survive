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
  render(...args){street.render(...args)}
};
let street;
function ready(){
  const surface=document.createElement('canvas');
  surface.id='market';surface.setAttribute('aria-hidden','true');
  document.getElementById('frame').prepend(surface);
  function fallback(){
    view.active=false;
    surface.hidden=true;
    if(game)draw();
  }
  surface.addEventListener('webglcontextlost',fallback);
  try{
    const gl=surface.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
    if(!gl)return fallback();
    street=createStreet(surface,gl);
    view.active=true;
  }catch(error){
    console.warn('3D 야시장 초기화 실패',error);
    fallback();
  }
}
