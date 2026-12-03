export function hasEnergy(state,cost){return state.energy>=cost;}
export function spendEnergy(state,cost){if(!hasEnergy(state,cost))return false;state.energy-=cost;return true;}
export function restoreEnergy(state){state.energy=state.maxEnergy;}
