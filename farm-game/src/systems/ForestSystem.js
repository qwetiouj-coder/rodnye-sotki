import {FOREST_AREA,FOREST_GATE_Y} from '../config/locations.js';
import {forestPathAt} from '../config/paths.js';
import {hash} from './WorldSystem.js';
// Separate outdoor scene, not an expansion of farm mutation coordinates.
export function forestTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=FOREST_AREA.w||y>=FOREST_AREA.h)return null;
 return {x,y,location:'forest_01',open:true,terrain:forestPathAt(x,y)?'path':'grass',soil:'none',watered:false,crop:null,object:null,decoration:null,landmark:null,pond:null,variant:hash(x+1000,y+1000)%4};
}
export function transitionForest(state,direction){
 const {x,y}=state.player;if(Math.abs(y-FOREST_GATE_Y)>.32)return false;
 let target=null;
 if(state.activeLocation==='farm'&&x<=.05&&['left','upLeft','downLeft'].includes(direction))target={id:'forest_01',x:FOREST_AREA.w-2};
 if(state.activeLocation==='forest_01'&&x>=FOREST_AREA.w-1-.05&&['right','upRight','downRight'].includes(direction))target={id:'farm',x:1};
 if(!target)return false;state.activeLocation=target.id;state.player={x:target.x,y:FOREST_GATE_Y};state.selectedTile=null;state.selectedTool=null;return true;
}
