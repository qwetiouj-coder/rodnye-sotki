export const CROPS=Object.freeze({wheat:{name:'Пшеница',seed:'wheatSeed',days:3,seasons:['spring','summer'],buy:5,sell:15},potato:{name:'Картофель',seed:'potatoSeed',days:4,seasons:['spring','autumn'],buy:8,sell:25},carrot:{name:'Морковь',seed:'carrotSeed',days:4,seasons:['spring','summer'],buy:6,sell:20},beet:{name:'Свёкла',seed:'beetSeed',days:5,seasons:['spring','autumn'],buy:7,sell:24},onion:{name:'Лук',seed:'onionSeed',days:4,seasons:['spring','summer','autumn'],buy:6,sell:19}});
export const SELL_PRICES=Object.freeze({wood:2,stone:2,coal:3,wheat:15,potato:25,carrot:20,beet:24,onion:19});
export const NEW_FARM_ITEMS=Object.freeze(['carrotSeed','beetSeed','onionSeed','carrot','beet','onion','fertilizer']);
export const FERTILIZER_PRICE=7;

// Harvest window in completed game days; seasonal loss still takes precedence.
export const RIPE_GRACE_DAYS=3;
export function cropFrame(crop,watered=false){
 if(crop.rotten)return 5;
 const days=CROPS[crop.type].days;
 if(crop.growthDays>=days)return 4;
 if(crop.type==='wheat'&&crop.growthDays===days-1&&watered)return 3;
 return Math.min(3,crop.growthDays);
}
