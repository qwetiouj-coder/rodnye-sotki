import {CROPS,SELL_PRICES} from '../config/crops.js';
export function shippingTotal(s){return Object.entries(s.shipping.items).reduce((sum,[id,n])=>sum+n*(SELL_PRICES[id]||0),0);}
export function transferShipping(s,id,n,toBox=true){if(!Object.hasOwn(SELL_PRICES,id)||!Number.isSafeInteger(n)||n<=0)return false;const a=toBox?s.inventory:s.shipping.items,b=toBox?s.shipping.items:s.inventory;if((a[id]||0)<n||!Number.isSafeInteger((b[id]||0)+n))return false;a[id]-=n;b[id]=(b[id]||0)+n;if(!s.shipping.items[id])delete s.shipping.items[id];return true;}
export function settleShipping(s){const amount=shippingTotal(s);s.coins+=amount;s.shipping.items={};s.shipping.lastPayout=amount;return amount;}
export function buySeeds(s,type,n){const c=Object.hasOwn(CROPS,type)?CROPS[type]:null;if(!c||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(c.buy*n)||c.buy*n>s.coins||!Number.isSafeInteger(s.inventory[c.seed]+n))return false;s.coins-=c.buy*n;s.inventory[c.seed]+=n;return true;}
