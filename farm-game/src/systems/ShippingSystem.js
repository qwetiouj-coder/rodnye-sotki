import {CROPS,SELL_PRICES} from '../config/crops.js';
export function shippingTotal(s){return Object.entries(s.shipping.items).reduce((sum,[id,n])=>sum+n*(SELL_PRICES[id]||0),0);}
export function transferShipping(s,id,n,toBox=true){if(!Object.hasOwn(SELL_PRICES,id)||!Number.isSafeInteger(n)||n<=0)return false;const a=toBox?s.inventory:s.shipping.items,b=toBox?s.shipping.items:s.inventory;if((a[id]||0)<n||!Number.isSafeInteger((b[id]||0)+n))return false;a[id]-=n;b[id]=(b[id]||0)+n;if(!s.shipping.items[id])delete s.shipping.items[id];return true;}
// Day 1 is Monday; collection takes place at midnight entering Tuesday and Friday.
export function isShippingDay(day){return (day-1)%7===1||(day-1)%7===4;}
export function nextShippingDay(day){let next=day+1;while(!isShippingDay(next))next++;return next;}
export function settleShipping(s){if(!isShippingDay(s.day+1))return 0;const amount=shippingTotal(s);s.coins+=amount;s.shipping.items={};if(amount>0)s.shipping.lastPayout=amount;return amount;}
export function buySeeds(s,type,n){const c=Object.hasOwn(CROPS,type)?CROPS[type]:null;if(!c||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(c.buy*n)||c.buy*n>s.coins||!Number.isSafeInteger(s.inventory[c.seed]+n))return false;s.coins-=c.buy*n;s.inventory[c.seed]+=n;return true;}
