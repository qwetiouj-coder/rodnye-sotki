import {BARN_RACKS} from '../config/locations.js';
import {SLOT_COUNT,SLOT_ITEMS,syncSlots,moveSlot,toolStored} from './InventoryLayout.js';
export const RACK_SLOTS=12;
const RACK_STACK_LIMIT=100000000;
export function createRackStorage(){return Object.fromEntries(BARN_RACKS.map(r=>[r.id,Array(RACK_SLOTS).fill(null)]));}
export function validateRackStorage(raw,state){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==BARN_RACKS.length)throw Error('Неверное хранилище');
 const result=createRackStorage(),tools=new Set();
 for(const r of BARN_RACKS){const a=raw[r.id];if(!Array.isArray(a)||a.length!==RACK_SLOTS)throw Error('Неверный стеллаж');const seen=new Set();
  for(let i=0;i<a.length;i++){const e=a[i];if(e===null)continue;if(!e||!Object.hasOwn(SLOT_ITEMS,e.id)||seen.has(e.id)||!Number.isSafeInteger(e.count)||e.count<1||e.count>RACK_STACK_LIMIT)throw Error('Неверная стопка');seen.add(e.id);
   if(state.tools.includes(e.id)){if(e.count!==1||tools.has(e.id))throw Error('Дубликат инструмента');tools.add(e.id);}else if(!Object.hasOwn(state.inventory,e.id))throw Error('Неизвестный предмет');
   result[r.id][i]={id:e.id,count:e.count};
  }
 }return result;
}
export function storageSlot(state,rackId,i){
 if(i<SLOT_COUNT){const id=syncSlots(state)[i];return id?{id,count:state.tools.includes(id)?1:state.inventory[id]}:null;}
 return state.rackStorage?.[rackId]?.[i-SLOT_COUNT]??null;
}
// Indices 0..29: player; 30..41: opened rack. Partial transfers cross the boundary.
export function moveStorageSlot(state,rackId,from,to,amount=null){
 const rack=state.rackStorage?.[rackId];if(!rack||state.activeLocation!=='barn'||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=SLOT_COUNT+RACK_SLOTS||to>=SLOT_COUNT+RACK_SLOTS||from===to)return false;
 const slots=syncSlots(state),fr=from>=SLOT_COUNT,tr=to>=SLOT_COUNT;
 const source=storageSlot(state,rackId,from);if(!source)return false;
 const n=amount===null?source.count:amount;if(!Number.isSafeInteger(n)||n<1||n>source.count)return false;
 if(fr===tr&&n!==source.count)return false;
 if(!fr&&!tr)return moveSlot(state,from,to);
 if(fr&&tr){const a=from-SLOT_COUNT,b=to-SLOT_COUNT;if(!rack[a])return false;[rack[a],rack[b]]=[rack[b],rack[a]];return true;}
 if(!fr){
  const id=slots[from];if(!id)return false;const tool=state.tools.includes(id),count=n,b=to-SLOT_COUNT,target=rack[b];if(target&&target.id!==id)return false;
  const existing=rack.findIndex(e=>e?.id===id),dest=existing>=0?existing:b;
  if((rack[dest]?.count||0)+count>RACK_STACK_LIMIT||tool&&existing>=0)return false;
  rack[dest]={id,count:(rack[dest]?.count||0)+count};if(!tool)state.inventory[id]-=count;if(tool||state.inventory[id]===0)state.inventorySlots[from]=null;syncSlots(state);return true;
 }
 const a=from-SLOT_COUNT,e=rack[a];if(!e)return false;
 const id=e.id,tool=state.tools.includes(id),target=slots[to];if(target&&target!==id)return false;
 if(tool){if(!toolStored(state,id)||slots.includes(id))return false;}else if(state.inventory[id]+n>RACK_STACK_LIMIT)return false;
 const existing=slots.indexOf(id);rack[a]=n===e.count?null:{id,count:e.count-n};if(!tool)state.inventory[id]+=n;
 if(existing<0)state.inventorySlots[to]=id;syncSlots(state);return true;
}
