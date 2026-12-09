import {CROPS,SELL_PRICES} from '../config/crops.js';
import {DAY_MS} from '../config/time-water.js';
import {syncSlots} from './InventoryLayout.js';

// Catalogue uses canonical inventory IDs; no duplicate stacks or free stock.
export const TRADE_CATALOG=Object.freeze(Object.fromEntries([
 ...Object.values(CROPS).map(c=>[c.seed,Object.freeze({buy:c.buy})]),
 ...Object.entries({hose:15,splitter:45,sprinkler:120,pump:250}).map(([id,buy])=>[id,Object.freeze({buy})]),
 ...Object.entries(SELL_PRICES).map(([id,baseSell])=>[id,Object.freeze({baseSell})])
]));
const MAX_ITEM=100000000;
export function isShopOpen(s){const hour=s.dayClockMs/DAY_MS*24;return hour>=8&&hour<18;}
export function salePrice(s,id){const base=Object.hasOwn(TRADE_CATALOG,id)?TRADE_CATALOG[id].baseSell:0;return base?Math.max(1,Math.floor(base*(s.roadRepaired===true?1:.7))):0;}
export function tradeLimit(s,id,mode){
 const entry=Object.hasOwn(TRADE_CATALOG,id)?TRADE_CATALOG[id]:null;
 if(!entry||s.activeLocation!=='shop_interior'||!isShopOpen(s)||!Object.hasOwn(s.inventory,id))return 0;
 const count=s.inventory[id];
 if(!Number.isSafeInteger(count)||count<0)return 0;
 if(mode==='sell'){const price=salePrice(s,id);return price?Math.max(0,Math.min(count,Math.floor((Number.MAX_SAFE_INTEGER-s.coins)/price))):0;}
 if(mode!=='buy'||!entry.buy)return 0;
 // Preview slot allocation on a shallow copy; rejection never mutates the actual inventory.
 if(!count&&!syncSlots({...s}).includes(null))return 0;
 return Math.max(0,Math.min(MAX_ITEM-count,Math.floor(s.coins/entry.buy)));
}
export function trade(s,id,mode,n){
 if(!Number.isSafeInteger(n)||n<=0||n>tradeLimit(s,id,mode))return false;
 const price=mode==='buy'?TRADE_CATALOG[id].buy:salePrice(s,id),sign=mode==='buy'?1:-1;
 s.inventory[id]+=sign*n;s.coins-=sign*n*price;syncSlots(s);return true;
}
