import {WATER_CAPACITY} from '../config/time-water.js';
import {facingTile} from './PlayerSystem.js';
import {activeToolAvailable} from './InventoryLayout.js';
export function canRefillWater(state,direction){
 if(state.activeLocation!=='farm'||state.selectedTool!=='wateringCan'||!activeToolAvailable(state,'wateringCan'))return false;
 const target=facingTile(state,direction);
 return !!target?.open&&(target.landmark?.id==='well'||(target.pond?.kind==='~'&&target.terrain==='water'));
}
export function refillWater(state,direction){if(!canRefillWater(state,direction))return false;state.wateringWater=WATER_CAPACITY;return true;}
