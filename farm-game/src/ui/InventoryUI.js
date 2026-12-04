import {ART_DATA} from '../config/art-data.js';
import {ACTIVE_SLOTS,SLOT_COUNT,SLOT_ITEMS,slotCount,syncSlots} from '../systems/InventoryLayout.js';
import {RACK_SLOTS,storageSlot} from '../systems/StorageSystem.js';
import {DOUBLE_TAP_MS,heldStack,halfStack} from '../systems/StackGestures.js';
import {WATER_CAPACITY} from '../config/time-water.js';
export function itemIcon(name,alt=''){
 const img=document.createElement('img');img.className='pixelIcon';img.src=ART_DATA['icon_'+name];img.alt=alt;img.draggable=false;return img;
}
export function renderItemIcon(node,id){const meta=SLOT_ITEMS[id];node.replaceChildren();if(meta?.[1])node.append(itemIcon(meta[1]));else if(id==='coal'){const label=document.createElement('span');label.className='coalFallback';label.textContent='Уг';node.append(label);}}
export function installStaticIcons(){document.querySelectorAll('[data-icon]').forEach(n=>n.replaceChildren(itemIcon(n.dataset.icon)));}
export class InventoryUI{
 constructor({state,select,move,dialog,hotbar,active,bag,hint,capacity,rack,rackCapacity}){
  Object.assign(this,{state,select,move,dialog,hotbar,active,bag,hint,capacity,rack,rackCapacity});this.rackId=null;this.pending=null;this.pendingAmount=null;this.lastTap=null;this.drag=null;
  this.build(hotbar,0,ACTIVE_SLOTS,false);this.build(active,0,ACTIVE_SLOTS,true);this.build(bag,ACTIVE_SLOTS,SLOT_COUNT,true);
  dialog.addEventListener('close',()=>{if(!dialog.open){this.cancel();this.setRack(null);}});dialog.addEventListener('cancel',()=>this.cancel());window.addEventListener('blur',()=>this.cancel());
 }
 build(parent,start,end,edit){for(let i=start;i<end;i++){const b=document.createElement('button');b.type='button';b.className='inventorySlot';b.dataset.slot=i;b.innerHTML='<span class="slotArt"></span><span class="slotCount"></span><span class="slotName"></span><span class="slotPickCount" hidden></span><span class="waterTrack" hidden><span class="waterFill"></span></span>';parent.append(b);if(edit){b.addEventListener('pointerdown',e=>this.down(e,b,i));b.addEventListener('pointermove',e=>this.motion(e));b.addEventListener('pointerup',e=>this.up(e,i));b.addEventListener('pointercancel',()=>this.cancel());b.addEventListener('lostpointercapture',()=>this.cancelDrag());b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents)this.tap(i);});}else b.addEventListener('click',()=>this.select(i));}}
 setRack(id){this.cancelDrag();this.clearSelection();this.rackId=id;this.dialog.classList.toggle('rackMode',!!id);document.getElementById('rackSection').hidden=!id;document.getElementById('rackDivider').hidden=!id;this.dialog.setAttribute('aria-label',id?'Стеллаж '+id.slice(4):'Рюкзак');document.getElementById('inventoryTitle').textContent=id?'Стеллаж '+id.slice(4):'Рюкзак';if(id&&!this.rack.childElementCount)this.build(this.rack,SLOT_COUNT,SLOT_COUNT+RACK_SLOTS,true);else if(!id)this.rack.replaceChildren();this.render();}
 clearSelection(){this.pending=null;this.pendingAmount=null;this.lastTap=null;}
 itemAt(i){return i<SLOT_COUNT?syncSlots(this.state())[i]:storageSlot(this.state(),this.rackId,i)?.id;}
 entryAt(i){return storageSlot(this.state(),this.rackId,i);}
 selectAmount(i,amount){this.pending=i;this.pendingAmount=amount;this.lastTap=null;this.render();}
 render(){const s=this.state(),slots=syncSlots(s);for(const parent of [this.hotbar,this.active,this.bag,this.rack])for(const b of parent.children){const i=Number(b.dataset.slot),entry=i>=SLOT_COUNT?storageSlot(s,this.rackId,i):null,id=i>=SLOT_COUNT?entry?.id:slots[i],meta=SLOT_ITEMS[id],n=i>=SLOT_COUNT?(s.tools.includes(id)?null:entry?.count??null):slotCount(s,id);if(b.dataset.item!==(id||'')){b.dataset.item=id||'';renderItemIcon(b.querySelector('.slotArt'),id);b.querySelector('.slotName').textContent=id==='potatoSeed'?'Сем.':'';}
  b.querySelector('.slotCount').textContent=n??'';const pick=b.querySelector('.slotPickCount'),chosen=parent!==this.hotbar&&this.pending===i&&this.pendingAmount!==null;pick.hidden=!chosen;pick.textContent=chosen?String(this.pendingAmount):'';b.setAttribute('aria-label',`${i>=SLOT_COUNT?'Стеллаж':i<ACTIVE_SLOTS?'Активная':'Рюкзак'} ${i>=SLOT_COUNT?i-SLOT_COUNT+1:i<ACTIVE_SLOTS?i+1:i-ACTIVE_SLOTS+1}: ${meta?.[0]||'пусто'}${n===null?'':', '+n+' шт.'}`);const water=b.querySelector('.waterTrack');water.hidden=id!=='wateringCan';if(id==='wateringCan'){water.firstElementChild.style.width=(100*s.wateringWater/WATER_CAPACITY)+'%';water.setAttribute('role','meter');water.setAttribute('aria-label','Вода');water.setAttribute('aria-valuemin','0');water.setAttribute('aria-valuemax',String(WATER_CAPACITY));water.setAttribute('aria-valuenow',String(s.wateringWater));}b.title=meta?.[0]||'Пустая ячейка';b.setAttribute('aria-pressed',String(parent===this.hotbar?!!meta?.[2]&&s.selectedTool===meta[2]:this.pending===i));if(parent===this.hotbar){b.disabled=s.activeLocation==='home';if(meta?.[2])b.dataset.tool=meta[2].startsWith('seed:')?meta[2]:id;else delete b.dataset.tool;} }
 this.capacity.textContent=`${slots.slice(ACTIVE_SLOTS).filter(Boolean).length}/24`;this.rackCapacity.textContent=this.rackId?`${s.rackStorage[this.rackId].filter(Boolean).length}/12`:'';
 }
 tap(i){
  const entry=this.entryAt(i),now=performance.now();
  if(this.pending===i&&this.rackId&&entry?.count>1&&this.lastTap?.i===i&&now-this.lastTap.time<=DOUBLE_TAP_MS){this.selectAmount(i,halfStack(entry.count));return;}
  if(this.pending===null){if(entry){this.pending=i;this.pendingAmount=null;this.lastTap={i,time:now};this.hint.textContent=SLOT_ITEMS[entry.id][0]+': выбери ячейку назначения.';}}
  else{const from=this.pending,amount=this.pendingAmount;this.clearSelection();if(from!==i)this.move(from,i,amount);this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';}
  this.render();
 }
 down(e,b,i){
  if(e.button!==0||this.drag)return;e.preventDefault();b.setPointerCapture(e.pointerId);
  const entry=this.entryAt(i),d={pointer:e.pointerId,startX:e.clientX,startY:e.clientY,from:i,button:b,ghost:null,started:performance.now(),timer:null,amount:this.pending===i?this.pendingAmount:null,held:false};
  this.drag=d;
  if(this.rackId&&entry?.count>1){d.timer=setInterval(()=>{if(this.drag!==d||d.ghost)return;const n=heldStack(entry.count,performance.now()-d.started);if(!n)return;d.held=true;d.amount=n;this.selectAmount(i,n);},50);}
 }
 motion(e){
  const d=this.drag;if(!d||d.pointer!==e.pointerId)return;const id=this.itemAt(d.from);if(!id)return;
  if(!d.ghost&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>6){
   clearInterval(d.timer);d.timer=null;this.clearSelection();d.ghost=document.createElement('div');d.ghost.className='slotGhost';renderItemIcon(d.ghost,id);
   if(d.amount!==null){const n=document.createElement('span');n.className='ghostAmount';n.textContent=d.amount;d.ghost.append(n);}
   this.dialog.append(d.ghost);d.button.classList.add('dragSource');this.render();
  }
  if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';}
 }
 up(e,i){
  const d=this.drag;if(!d||d.pointer!==e.pointerId)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]'),moved=!!d.ghost,close=Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<=6;
  this.cancelDrag();
  if(moved){this.clearSelection();if(target&&this.dialog.contains(target))this.move(i,Number(target.dataset.slot),d.amount);this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}
  else if(close){const rect=d.button.getBoundingClientRect();if(e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom){if(d.held)this.selectAmount(i,d.amount);else this.tap(i);}}
 }
 cancelDrag(){const d=this.drag;this.drag=null;if(!d)return;clearInterval(d.timer);d.ghost?.remove();d.button.classList.remove('dragSource');if(d.button.hasPointerCapture(d.pointer))d.button.releasePointerCapture(d.pointer);}
 cancel(){this.cancelDrag();this.clearSelection();this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}
}
