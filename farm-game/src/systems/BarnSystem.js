import {BARN_ENTRANCE,BARN_ROOM,BARN_INSIDE_DOOR,BARN_RACKS} from '../config/locations.js';
import {facingTile} from './PlayerSystem.js';
import {tileAt} from './WorldSystem.js';
export function barnTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=BARN_ROOM.w||y>=BARN_ROOM.h)return null;
 const rack=BARN_RACKS.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
 return {x,y,location:'barn',open:true,terrain:'woodFloor',soil:'none',watered:false,crop:null,object:rack?{type:'shelf',id:rack.id}:null,landmark:null,pond:null};
}
function atBarnSpot(state,p){return Math.round(state.player.x)===p.x&&Math.round(state.player.y)===p.y;}
export function facingRack(state,direction){if(state.activeLocation!=='barn')return null;const q=facingTile(state,direction);return q?.object?.type==='shelf'?q.object.id:null;}
export function barnAction(state,direction){
 if(state.activeLocation==='farm'&&atBarnSpot(state,BARN_ENTRANCE)&&['up','upLeft','upRight'].includes(direction)){const q=tileAt(state,BARN_ENTRANCE.x,BARN_ENTRANCE.y);if(q?.open&&!q.object)return 'enterBarn';}
 if(state.activeLocation==='barn'&&atBarnSpot(state,BARN_INSIDE_DOOR)&&['down','downLeft','downRight'].includes(direction))return 'exitBarn';
 if(facingRack(state,direction))return 'openRack';
 return null;
}
export function enterBarn(state,direction){if(barnAction(state,direction)!=='enterBarn')return false;state.activeLocation='barn';state.player={...BARN_INSIDE_DOOR};state.selectedTile=null;state.selectedTool=null;return true;}
export function exitBarn(state,direction){if(barnAction(state,direction)!=='exitBarn')return false;state.activeLocation='farm';state.player={...BARN_ENTRANCE};state.selectedTile=null;state.selectedTool=null;return true;}
