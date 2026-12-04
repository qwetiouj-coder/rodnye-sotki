import {addItem} from './InventorySystem.js';
export const DROP_ITEMS=Object.freeze(['wood','stone','potato','birch_catkin','spruce_cone']);
// Visual-only launch time; saved and reloaded loot is already settled.
const dropLaunches=new WeakMap();
export const DROP_FLIGHT_MS=560;
export function dropPose(d,i,now=performance.now()){
 const start=dropLaunches.get(d),p=start===undefined?1:Math.max(0,Math.min(1,(now-start)/DROP_FLIGHT_MS));
 const spread=1-(1-p)*(1-p),offsets=d.count===1?[[7,3]]:d.count===2?[[-11,3],[11,-3]]:[[-14,3],[14,6],[0,-9]];
 const [x,y]=offsets[i];
 return {x:x*spread,y:y*spread,lift:4*p*(1-p)*(18+i*3)};
}
export function dropResource(s,id,count,x,y){
 if(!DROP_ITEMS.includes(id)||!Number.isSafeInteger(count)||count<=0)return;
 const old=s.drops.find(d=>d.id===id&&d.x===x&&d.y===y);
 const d=old||{id,count:0,x,y};if(!old)s.drops.push(d);d.count+=count;dropLaunches.set(d,performance.now());
}
export function collectDrops(s){
 const gained=[];if(s.activeLocation!=='farm')return gained;
 s.drops=s.drops.filter(d=>{if(Math.hypot(s.player.x-d.x,s.player.y-d.y)>.60||s.inventory[d.id]+d.count>100000000)return true;
 addItem(s,d.id,d.count);gained.push({id:d.id,count:d.count});return false;});return gained;
}
