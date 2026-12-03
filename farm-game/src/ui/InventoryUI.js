import {ART_DATA} from '../config/art-data.js';
import {ACTIVE_SLOTS,SLOT_COUNT,SLOT_ITEMS,slotCount,syncSlots} from '../systems/InventoryLayout.js';
export function itemIcon(name,alt=''){
 const img=document.createElement('img');img.className='pixelIcon';img.src=ART_DATA['icon_'+name];img.alt=alt;img.draggable=false;return img;
}
export function renderItemIcon(node,id){const meta=SLOT_ITEMS[id];node.replaceChildren();if(meta?.[1])node.append(itemIcon(meta[1]));else if(id==='coal'){const label=document.createElement('span');label.className='coalFallback';label.textContent='Уг';node.append(label);}}
export function installStaticIcons(){document.querySelectorAll('[data-icon]').forEach(n=>n.replaceChildren(itemIcon(n.dataset.icon)));}
export class InventoryUI{
 constructor({state,select,move,dialog,hotbar,active,bag,hint,capacity}){
  Object.assign(this,{state,select,move,dialog,hotbar,active,bag,hint,capacity});this.pending=null;this.drag=null;
  this.build(hotbar,0,ACTIVE_SLOTS,false);this.build(active,0,ACTIVE_SLOTS,true);this.build(bag,ACTIVE_SLOTS,SLOT_COUNT,true);
  dialog.addEventListener('close',()=>this.cancel());dialog.addEventListener('cancel',()=>this.cancel());window.addEventListener('blur',()=>this.cancel());
 }
 build(parent,start,end,edit){for(let i=start;i<end;i++){const b=document.createElement('button');b.type='button';b.className='inventorySlot';b.dataset.slot=i;b.innerHTML='<span class="slotArt"></span><span class="slotCount"></span><span class="slotName"></span>';parent.append(b);if(edit){b.addEventListener('pointerdown',e=>this.down(e,b,i));b.addEventListener('pointermove',e=>this.motion(e));b.addEventListener('pointerup',e=>this.up(e,i));b.addEventListener('pointercancel',()=>this.cancelDrag());b.addEventListener('lostpointercapture',()=>this.cancelDrag());b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',e=>{if(e.detail===0)this.tap(i);});}else b.addEventListener('click',()=>this.select(i));}}
 render(){const s=this.state(),slots=syncSlots(s);for(const parent of [this.hotbar,this.active,this.bag])for(const b of parent.children){const i=Number(b.dataset.slot),id=slots[i],meta=SLOT_ITEMS[id],n=slotCount(s,id);if(b.dataset.item!==(id||'')){b.dataset.item=id||'';renderItemIcon(b.querySelector('.slotArt'),id);b.querySelector('.slotName').textContent=id==='harvest'?'Сбор':id==='potatoSeed'?'Сем.':'';}
  b.querySelector('.slotCount').textContent=n??'';b.setAttribute('aria-label',`${i<ACTIVE_SLOTS?'Активная':'Рюкзак'} ${i<ACTIVE_SLOTS?i+1:i-ACTIVE_SLOTS+1}: ${meta?.[0]||'пусто'}${n===null?'':', '+n+' шт.'}`);b.title=meta?.[0]||'Пустая ячейка';b.setAttribute('aria-pressed',String(parent===this.hotbar?!!meta?.[2]&&s.selectedTool===meta[2]:this.pending===i));if(parent===this.hotbar){b.disabled=s.activeLocation==='home';if(meta?.[2])b.dataset.tool=id==='wheatSeed'||id==='potatoSeed'?meta[2]:id;else delete b.dataset.tool;} }
 this.capacity.textContent=`${slots.slice(ACTIVE_SLOTS).filter(Boolean).length}/24`;
 }
 tap(i){const id=syncSlots(this.state())[i];if(this.pending===null){if(id){this.pending=i;this.hint.textContent=SLOT_ITEMS[id][0]+': выбери ячейку назначения.';}}else{const from=this.pending;this.pending=null;if(from!==i)this.move(from,i);this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';}this.render();}
 down(e,b,i){if(e.button!==0||this.drag)return;e.preventDefault();b.setPointerCapture(e.pointerId);this.drag={pointer:e.pointerId,startX:e.clientX,startY:e.clientY,from:i,button:b,ghost:null};}
 motion(e){const d=this.drag;if(!d||d.pointer!==e.pointerId)return;const id=syncSlots(this.state())[d.from];if(!id)return;if(!d.ghost&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>6){this.pending=null;d.ghost=document.createElement('div');d.ghost.className='slotGhost';renderItemIcon(d.ghost,id);this.dialog.append(d.ghost);d.button.classList.add('dragSource');}if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';}}
 up(e,i){const d=this.drag;if(!d||d.pointer!==e.pointerId)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');const moved=!!d.ghost;const close=Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<=6;this.cancelDrag();if(moved){this.pending=null;if(target&&this.dialog.contains(target))this.move(i,Number(target.dataset.slot));this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}else if(close&&target===d.button)this.tap(i);}
 cancelDrag(){const d=this.drag;this.drag=null;if(!d)return;d.ghost?.remove();d.button.classList.remove('dragSource');if(d.button.hasPointerCapture(d.pointer))d.button.releasePointerCapture(d.pointer);}
 cancel(){this.cancelDrag();this.pending=null;this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}
}
