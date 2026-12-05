import {CELLAR_CRATES} from '../config/locations.js';
import {SLOT_ITEMS,ACTIVE_SLOTS,syncSlots,toolStored} from './InventoryLayout.js';
export const CRATE_SLOTS=9;
export const createCrateStorage=()=>Object.fromEntries(CELLAR_CRATES.map(c=>[c.id,Array(CRATE_SLOTS).fill(null)]));
export function nearestCrate(state){if(state.activeLocation!=='cellar')return null;let best=null,d=1.25**2;for(const c of CELLAR_CRATES){const n=(state.player.x-c.x)**2+(state.player.y-c.y)**2;if(n<d){best=c;d=n;}}return best;}
export function heldCrateItem(state){const id=state.selectedTool?.startsWith('crate:')?state.selectedTool.slice(6):null;return id&&syncSlots(state).slice(0,ACTIVE_SLOTS).includes(id)?id:null;}
const CRATE_STACK_LIMIT=100000000;
// One item type per slot, same stack limit as racks. Action transfers the whole held stack.
export function putCrateItem(state){
 const c=nearestCrate(state),id=heldCrateItem(state);if(!c||!id)return false;
 const slots=state.crateStorage[c.id],tool=state.tools.includes(id),count=tool?1:state.inventory[id];
 if(tool?toolStored(state,id):!(count>0))return false;
 const existing=slots.findIndex(e=>e?.id===id),i=existing>=0?existing:slots.indexOf(null);
 if(i<0||tool&&existing>=0||(slots[i]?.count||0)+count>CRATE_STACK_LIMIT)return false;
 slots[i]={id,count:(slots[i]?.count||0)+count};if(!tool)state.inventory[id]-=count;syncSlots(state);if(!heldCrateItem(state))state.selectedTool=null;return true;
}
export function takeCrateItem(state,crateId,index){
 const c=nearestCrate(state);if(c?.id!==crateId||!Number.isInteger(index)||index<0||index>=CRATE_SLOTS)return false;
 const a=state.crateStorage[c.id],entry=a[index];if(!entry)return false;const {id,count}=entry,tool=state.tools.includes(id);
 if(!tool&&state.inventory[id]+count>CRATE_STACK_LIMIT)return false;
 const slots=syncSlots(state);if(!slots.includes(id)&&!slots.includes(null))return false;
 a[index]=null;if(!tool)state.inventory[id]+=count;syncSlots(state);return true;
}
export function validateCrateStorage(raw,state,legacy=false){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==CELLAR_CRATES.length)throw Error('Неверные ящики');
 const out=createCrateStorage(),tools=new Set(Object.values(state.rackStorage).flat().filter(e=>e&&state.tools.includes(e.id)).map(e=>e.id));
 for(const c of CELLAR_CRATES){const a=raw[c.id];if(!Array.isArray(a)||a.length!==CRATE_SLOTS)throw Error('Неверный ящик');
  for(let i=0;i<CRATE_SLOTS;i++){const value=a[i];if(value===null)continue;
   const entry=legacy&&typeof value==='string'?{id:value,count:1}:value;
   if(!entry||typeof entry!=='object'||Array.isArray(entry)||typeof entry.id!=='string'||!Object.hasOwn(SLOT_ITEMS,entry.id)||!Number.isSafeInteger(entry.count)||entry.count<1||entry.count>CRATE_STACK_LIMIT)throw Error('Неверная стопка ящика');
   if(legacy&&typeof value!=='string')throw Error('Неверный старый предмет ящика');
   const {id,count}=entry,tool=state.tools.includes(id);if(tool){if(count!==1||tools.has(id))throw Error('Дубликат инструмента');tools.add(id);}else if(!Object.hasOwn(state.inventory,id))throw Error('Неизвестный предмет');
   const existing=out[c.id].findIndex(e=>e?.id===id);if(existing>=0){if(!legacy||out[c.id][existing].count+count>CRATE_STACK_LIMIT)throw Error('Дубликат стопки');out[c.id][existing].count+=count;}else out[c.id][i]={id,count};
  }
 }return out;
}
