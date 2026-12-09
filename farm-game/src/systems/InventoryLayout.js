// Counts remain canonical in state.inventory. Slots store unique item IDs only.
export const ACTIVE_SLOTS=6;
export const BACKPACK_SLOTS=24;
export const SLOT_COUNT=ACTIVE_SLOTS+BACKPACK_SLOTS;
export const DEFAULT_ACTIVE=['axe','pickaxe','hoe','wateringCan','wheatSeed',null];
export const SLOT_ITEMS=Object.freeze({axe:['Топор','iron_axe','axe'],pickaxe:['Кирка','iron_pickaxe','pickaxe'],hoe:['Мотыга','iron_hoe','hoe'],wateringCan:['Лейка','watering_can','wateringCan'],wheatSeed:['Семена пшеницы','wheat_seed','seed:wheat'],potatoSeed:['Семенной картофель','potato','seed:potato'],carrotSeed:['Семена моркови','carrot_seed','seed:carrot'],beetSeed:['Семена свёклы','beet_seed','seed:beet'],onionSeed:['Семена лука','onion_seed','seed:onion'],fertilizer:['Удобрение','fertilizer','fertilizer'],carrot:['Морковь','carrot'],beet:['Свёкла','beet'],onion:['Лук','onion'],wheat:['Пшеница','wheat'],potato:['Картофель','potato','seed:potatoProduce'],wood:['Древесина','wood','buildFence'],fence_section:['Секция забора','fence_section','buildFenceSection'],stone:['Камень','stone'],coal:['Уголь',null],birch_catkin:['Берёзовая серёжка','birch_catkin','seed:birch_catkin'],spruce_cone:['Еловая шишка','spruce_cone','seed:spruce_cone'],pine_cone:['Сосновая шишка','pine_cone','seed:pine_cone'],hose:['Шланг','irrigation_hose','irrigation:hose'],splitter:['Разветвитель','irrigation_splitter','irrigation:splitter'],pump:['Насос','irrigation_pump','irrigation:pump'],sprinkler:['Дождеватель','irrigation_sprinkler','irrigation:sprinkler']});
export function slotCount(state,id){return Object.hasOwn(state.inventory,id)?state.inventory[id]:null;}
export function toolStored(state,id){return Object.values(state.rackStorage||{}).some(r=>r.some(e=>e?.id===id))||Object.values(state.crateStorage||{}).some(r=>r.some(e=>e?.id===id));}
export function syncSlots(state){
 const eligible=id=>Object.hasOwn(SLOT_ITEMS,id)&&((state.tools.includes(id)&&!toolStored(state,id))||slotCount(state,id)>0);
 const source=Array.isArray(state.inventorySlots)?state.inventorySlots:DEFAULT_ACTIVE;
 const seen=new Set();const slots=Array.from({length:SLOT_COUNT},(_,i)=>{const id=source[i];if(!eligible(id)||seen.has(id))return null;seen.add(id);return id;});
 // New resources go to the backpack first; active slots are never displaced.
 for(const id of Object.keys(SLOT_ITEMS)){if(!eligible(id)||seen.has(id))continue;let i=slots.indexOf(null,ACTIVE_SLOTS);if(i<0)i=slots.indexOf(null);if(i>=0){slots[i]=id;seen.add(id);}}
 state.inventorySlots=slots;return slots;
}
export function moveSlot(state,from,to){
 const slots=syncSlots(state);
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=SLOT_COUNT||to>=SLOT_COUNT||from===to||!slots[from])return false;
 [slots[from],slots[to]]=[slots[to],slots[from]];return true;
}
export function activeToolAvailable(state,tool){const slots=syncSlots(state).slice(0,ACTIVE_SLOTS);if(tool?.startsWith('crate:'))return state.activeLocation==='cellar'&&slots.includes(tool.slice(6));if(tool?.startsWith('irrigation:'))return state.activeLocation==='farm'&&slots.includes(tool.slice(11));if(tool==='wood')return state.activeLocation==='home'&&slots.includes('wood');if(tool==='buildFence')return ['farm','forest_01'].includes(state.activeLocation)&&slots.includes('wood');if(tool==='buildFenceSection')return ['farm','forest_01'].includes(state.activeLocation)&&slots.includes('fence_section');return slots.some(id=>id&&SLOT_ITEMS[id][2]===tool);}
