import {DAY_MS} from '../config/time-water.js';
export function isFatigued(state){return state.awakeMs>=DAY_MS;}
export function energyCost(state,baseCost){return baseCost*(isFatigued(state)?3:1);}
export function hasEnergy(state,cost){return state.energy>=energyCost(state,cost);}
export function spendEnergy(state,cost){if(!hasEnergy(state,cost))return false;state.energy-=energyCost(state,cost);return true;}
export function restoreEnergy(state){state.energy=state.maxEnergy;}
export function restPlayer(state){restoreEnergy(state);state.awakeMs=0;}
