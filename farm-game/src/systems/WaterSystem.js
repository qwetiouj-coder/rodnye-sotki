import {WATER_CAPACITY} from '../config/time-water.js';
import {facingTile} from './PlayerSystem.js';
import {activeToolAvailable} from './InventoryLayout.js';
export function canRefillWater(state,direction){return state.activeLocation==='farm'&&state.selectedTool==='wateringCan'&&activeToolAvailable(state,'wateringCan')&&facingTile(state,direction)?.landmark?.id==='well';}
export function refillWater(state,direction){if(!canRefillWater(state,direction))return false;state.wateringWater=WATER_CAPACITY;return true;}
