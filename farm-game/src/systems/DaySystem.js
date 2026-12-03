import {restoreEnergy} from './EnergySystem.js';
import {advanceCrops} from './FarmingSystem.js';
import {settleShipping} from './ShippingSystem.js';
export function finishDay(state){const result=advanceCrops(state,state.day+1);const payout=settleShipping(state);state.day++;restoreEnergy(state);return {...result,payout,day:state.day};}
