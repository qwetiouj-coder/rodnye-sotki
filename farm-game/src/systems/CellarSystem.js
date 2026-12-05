import {HOME_HATCH,CELLAR_ROOM,CELLAR_LANDING,CELLAR_CRATES} from '../config/locations.js';
import {facingTile} from './PlayerSystem.js';
export function cellarTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=CELLAR_ROOM.w||y>=CELLAR_ROOM.h)return null;
 return {x,y,location:'cellar',open:true,terrain:'woodFloor',soil:'none',watered:false,crop:null,object:CELLAR_CRATES.find(c=>c.x===x&&c.y===y)?{type:'crate'}:null,landmark:null,pond:null,hatch:x===HOME_HATCH.x&&y===HOME_HATCH.y};
}
export function cellarAction(state,direction){
 if(!['home','cellar'].includes(state.activeLocation))return null;
 const q=facingTile(state,direction),p=state.player;
 const atHatch=Math.round(p.x)===HOME_HATCH.x&&Math.round(p.y)===HOME_HATCH.y;
 if(!atHatch&&!(q?.x===HOME_HATCH.x&&q?.y===HOME_HATCH.y))return null;
 return state.activeLocation==='home'?'enterCellar':'exitCellar';
}
export function transitionCellar(state,direction){const action=cellarAction(state,direction);if(!action)return false;state.activeLocation=action==='enterCellar'?'cellar':'home';state.player={...CELLAR_LANDING};state.selectedTile=null;state.selectedTool=null;return true;}
