import {CONFIG} from '../config/game.js';
import {VILLAGE_GATE_Y} from '../config/village.js';
import {canOccupy} from './PlayerSystem.js';
export function villageTransition(state,direction){const p=state.player;let target=null;
 if(state.activeLocation==='farm'&&p.x>=CONFIG.farmWidth-1-.05&&Math.abs(p.y-16)<=1.32&&['right','upRight','downRight'].includes(direction))target={id:'village_01',x:1,y:VILLAGE_GATE_Y};
 if(state.activeLocation==='village_01'&&p.x<=.05&&Math.abs(p.y-VILLAGE_GATE_Y)<=1.32&&['left','upLeft','downLeft'].includes(direction))target={id:'farm',x:CONFIG.farmWidth-2,y:16};
 if(!target)return false;const prev=state.activeLocation;state.activeLocation=target.id;if(!canOccupy(state,target.x,target.y)){state.activeLocation=prev;return false;}state.player={x:target.x,y:target.y};state.selectedTile=null;state.selectedTool=null;return true;
}
