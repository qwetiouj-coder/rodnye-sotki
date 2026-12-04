import {DAY_MS} from '../config/time-water.js';
import {activeToolAvailable,syncSlots} from './InventoryLayout.js';
export const LOG_BURN_MS=DAY_MS/12;
export const MAX_STOVE_FUEL_MS=DAY_MS;
export function stoveBurning(s){return s.stoveFuelMs>0;}
export function consumeStoveTime(s,ms){if(Number.isFinite(ms)&&ms>0)s.stoveFuelMs=Math.max(0,(s.stoveFuelMs||0)-ms);}
export function canFuelStove(s){return s.activeLocation==='home'&&s.selectedTool==='wood'&&activeToolAvailable(s,'wood')&&s.inventory.wood>0&&s.stoveFuelMs<=MAX_STOVE_FUEL_MS-LOG_BURN_MS;}
export function fuelStove(s){if(!canFuelStove(s))return false;s.inventory.wood--;s.stoveOpen=true;s.stoveFuelMs+=LOG_BURN_MS;syncSlots(s);if(!s.inventory.wood)s.selectedTool=null;return true;}
export function toggleStove(s){if(s.activeLocation!=='home')return false;s.stoveOpen=!s.stoveOpen;return true;}
export function stoveFrame(ms){return Math.floor(Math.max(0,ms)/130)%6;}
