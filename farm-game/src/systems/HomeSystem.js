import {HOME_ENTRANCE,HOME_ROOM,HOME_INSIDE_DOOR,HOME_BED,HOME_STOVE} from '../config/locations.js';
import {tileAt} from './WorldSystem.js';
import {sleepSevenHours} from './DaySystem.js';
import {canFuelStove,fuelStove,toggleStove} from './StoveSystem.js';
import {facingTile} from './PlayerSystem.js';
export function homeTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=HOME_ROOM.w||y>=HOME_ROOM.h)return null;
 return {x,y,location:'home',open:true,terrain:'woodFloor',soil:'none',watered:false,crop:null,object:x>=HOME_BED.x&&x<HOME_BED.x+HOME_BED.w&&y>=HOME_BED.y&&y<HOME_BED.y+HOME_BED.h?{type:'bed'}:x>=HOME_STOVE.x&&x<HOME_STOVE.x+HOME_STOVE.w&&y>=HOME_STOVE.y&&y<HOME_STOVE.y+HOME_STOVE.h?{type:'stove'}:null,landmark:null,pond:null};
}
function atHomeSpot(state,spot){return Math.round(state.player.x)===spot.x&&Math.round(state.player.y)===spot.y;}
const towardNorth=d=>['up','upLeft','upRight'].includes(d);
const towardSouth=d=>['down','downLeft','downRight'].includes(d);
export function canEnterHome(state,direction){return state.activeLocation==='farm'&&atHomeSpot(state,HOME_ENTRANCE)&&towardNorth(direction)&&!!tileAt(state,HOME_ENTRANCE.x,HOME_ENTRANCE.y)?.open&&!tileAt(state,HOME_ENTRANCE.x,HOME_ENTRANCE.y).object;}
export function canExitHome(state,direction){return state.activeLocation==='home'&&atHomeSpot(state,HOME_INSIDE_DOOR)&&towardSouth(direction);}
export function canSleep(state){if(state.activeLocation!=='home')return false;const x=Math.round(state.player.x),y=Math.round(state.player.y);return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>homeTileAt(x+dx,y+dy)?.object?.type==='bed')&&!homeTileAt(x,y)?.object;}
export function enterHome(state,direction){if(!canEnterHome(state,direction))return false;state.activeLocation='home';state.player={...HOME_INSIDE_DOOR};state.selectedTile=null;state.selectedTool=null;return true;}
export function exitHome(state,direction){if(!canExitHome(state,direction))return false;state.activeLocation='farm';state.player={...HOME_ENTRANCE};state.selectedTile=null;state.selectedTool=null;return true;}
export function sleepAtHome(state){if(!canSleep(state))return null;const report=sleepSevenHours(state);state.selectedTile=null;return report;}
export function homeAction(state,direction){if(canEnterHome(state,direction))return 'enter';if(canExitHome(state,direction))return 'exit';if(canSleep(state)&&facingTile(state,direction)?.object?.type==='bed')return 'sleep';if(state.activeLocation==='home'&&facingTile(state,direction)?.object?.type==='stove')return state.selectedTool==='wood'?'stoveFuel':state.stoveOpen?'stoveClose':'stoveOpen';return null;}

export function interactStove(state,direction){const a=homeAction(state,direction);if(a==='stoveFuel')return canFuelStove(state)&&fuelStove(state);if(a==='stoveOpen'||a==='stoveClose')return toggleStove(state);return false;}
