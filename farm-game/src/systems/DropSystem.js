import {addItem} from './InventorySystem.js';
export const DROP_ITEMS=Object.freeze(['wood','stone','potato']);
export function dropResource(s,id,count,x,y){
 if(!DROP_ITEMS.includes(id)||!Number.isSafeInteger(count)||count<=0)return;
 const old=s.drops.find(d=>d.id===id&&d.x===x&&d.y===y);
 if(old)old.count+=count;else s.drops.push({id,count,x,y});
}
export function collectDrops(s){
 const gained=[];if(s.activeLocation!=='farm')return gained;
 s.drops=s.drops.filter(d=>{if(Math.hypot(s.player.x-d.x,s.player.y-d.y)>.60||s.inventory[d.id]+d.count>100000000)return true;
 addItem(s,d.id,d.count);gained.push({id:d.id,count:d.count});return false;});return gained;
}
