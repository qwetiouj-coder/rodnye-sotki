import {HOME_ENTRANCE,HOME_ROOM,HOME_INSIDE_DOOR,HOME_SLEEP_SPOT} from '../config/locations.js';
import {tileAt} from './WorldSystem.js';
import {finishDay} from './DaySystem.js';
export function homeTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=HOME_ROOM.w||y>=HOME_ROOM.h)return null;
 return {x,y,location:'home',open:true,terrain:'woodFloor',soil:'none',watered:false,crop:null,object:null,landmark:null,pond:null};
}
function atHomeSpot(state,spot){return Math.round(state.player.x)===spot.x&&Math.round(state.player.y)===spot.y;}
const towardNorth=d=>['up','upLeft','upRight'].includes(d);
const towardSouth=d=>['down','downLeft','downRight'].includes(d);
export function canEnterHome(state,direction){return state.activeLocation==='farm'&&atHomeSpot(state,HOME_ENTRANCE)&&towardNorth(direction)&&!!tileAt(state,HOME_ENTRANCE.x,HOME_ENTRANCE.y)?.open&&!tileAt(state,HOME_ENTRANCE.x,HOME_ENTRANCE.y).object;}
export function canExitHome(state,direction){return state.activeLocation==='home'&&atHomeSpot(state,HOME_INSIDE_DOOR)&&towardSouth(direction);}
export function canSleep(state){return state.activeLocation==='home'&&atHomeSpot(state,HOME_SLEEP_SPOT);}
export function enterHome(state,direction){if(!canEnterHome(state,direction))return false;state.activeLocation='home';state.player={...HOME_INSIDE_DOOR};state.selectedTile=null;state.selectedTool=null;return true;}
export function exitHome(state,direction){if(!canExitHome(state,direction))return false;state.activeLocation='farm';state.player={...HOME_ENTRANCE};state.selectedTile=null;state.selectedTool=null;return true;}
export function sleepAtHome(state){if(!canSleep(state))return null;const report=finishDay(state);state.player={...HOME_SLEEP_SPOT};state.selectedTile=null;return report;}
export function homeAction(state,direction){if(canEnterHome(state,direction))return 'enter';if(canExitHome(state,direction))return 'exit';if(canSleep(state)&&towardNorth(direction))return 'sleep';return null;}
