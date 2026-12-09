import {drawFarmItem,hasFarmItemArt} from '../rendering/NewCropArt.js';
import {ART_DATA} from '../config/art-data.js';
import {ACTIVE_SLOTS,SLOT_COUNT,SLOT_ITEMS,slotCount,syncSlots} from '../systems/InventoryLayout.js';
import {RACK_SLOTS,storageSlot} from '../systems/StorageSystem.js';
import {DOUBLE_TAP_MS,heldStack,halfStack} from '../systems/StackGestures.js';
import {WATER_CAPACITY} from '../config/time-water.js';
export function itemIcon(name,alt=''){
 if(hasFarmItemArt(name)){const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;canvas.className='pixelIcon';canvas.style.imageRendering='pixelated';canvas.setAttribute('aria-label',alt||name);drawFarmItem(canvas.getContext('2d'),name,0,0,32);return canvas;}
 const img=document.createElement('img');img.className='pixelIcon';img.src=ART_DATA['icon_'+name];img.alt=alt;img.draggable=false;return img;
}
export function renderItemIcon(node,id){const meta=SLOT_ITEMS[id];node.replaceChildren();if(meta?.[1])node.append(itemIcon(meta[1]));else if(id==='coal'){const label=document.createElement('span');label.className='coalFallback';label.textContent='Уг';node.append(label);}}
export function installStaticIcons(){document.querySelectorAll('[data-icon]').forEach(n=>n.replaceChildren(itemIcon(n.dataset.icon)));}
export class InventoryUI{
 constructor({state,select,move,dialog,hotbar,active,bag,hint,capacity,rack,rackCapacity}){
  Object.assign(this,{state,select,move,dialog,hotbar,active,bag,hint,capacity,rack,rackCapacity});this.rackId=null;this.pending=null;this.pendingAmount=null;this.lastTap=null;this.drag=null;this.preview=document.createElement('div');this.preview.id='slotPreview';this.preview.className='slotPreview';this.preview.hidden=true;this.preview.setAttribute('aria-hidden','true');this.preview.innerHTML='<div class="previewArt"></div><span class="previewAmount"></span><span class="previewWater" hidden><span></span></span><span class="previewProgress" hidden><span></span></span>';dialog.append(this.preview);
  this.build(hotbar,0,ACTIVE_SLOTS,false);this.build(active,0,ACTIVE_SLOTS,true);this.build(bag,ACTIVE_SLOTS,SLOT_COUNT,true);
  dialog.addEventListener('close',()=>{if(!dialog.open){this.cancel();this.setRack(null);}});dialog.addEventListener('cancel',()=>this.cancel());window.addEventListener('blur',()=>this.cancel());window.addEventListener('resize',()=>this.refreshPreview());dialog.addEventListener('scroll',()=>this.refreshPreview(),{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)this.cancel();});
 }
 build(parent,start,end,edit){for(let i=start;i<end;i++){const b=document.createElement('button');b.type='button';b.className='inventorySlot';b.dataset.slot=i;b.innerHTML='<span class="slotArt"></span><span class="slotCount"></span><span class="slotName"></span><span class="slotPickCount" hidden></span><span class="waterTrack" hidden><span class="waterFill"></span></span>';parent.append(b);if(edit){b.addEventListener('pointerdown',e=>this.down(e,b,i));b.addEventListener('pointermove',e=>this.motion(e));b.addEventListener('pointerup',e=>this.up(e,i));b.addEventListener('pointercancel',()=>this.cancel());b.addEventListener('lostpointercapture',e=>{if(this.drag?.pointer===e.pointerId)this.cancel();});b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents)this.tap(i);});}else this.bindHotbar(b,i);}}
 bindHotbar(b,i){
  let pointer=null;
  const clear=()=>{const id=pointer;pointer=null;if(id!==null&&b.hasPointerCapture(id))b.releasePointerCapture(id);};
  b.addEventListener('pointerdown',e=>{if(e.button!==0||pointer!==null||b.disabled||this.hotbar.inert||this.dialog.open)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(pointer);});
  b.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;e.preventDefault();clear();const r=b.getBoundingClientRect();if(!b.disabled&&!this.hotbar.inert&&!this.dialog.open&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.select(i);});
  for(const name of ['pointercancel','lostpointercapture'])b.addEventListener(name,e=>{if(e.pointerId===pointer)clear();});
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  b.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents&&!b.disabled&&!this.hotbar.inert&&!this.dialog.open)this.select(i);});
 }
 setRack(id){this.cancelDrag();this.clearSelection();this.rackId=id;this.dialog.classList.toggle('rackMode',!!id);document.getElementById('rackSection').hidden=!id;document.getElementById('rackDivider').hidden=!id;this.dialog.setAttribute('aria-label',id?'Стеллаж '+id.slice(4):'Рюкзак');document.getElementById('inventoryTitle').textContent=id?'Стеллаж '+id.slice(4):'Рюкзак';if(id&&!this.rack.childElementCount)this.build(this.rack,SLOT_COUNT,SLOT_COUNT+RACK_SLOTS,true);else if(!id)this.rack.replaceChildren();this.render();}
 clearSelection(){this.pending=null;this.pendingAmount=null;this.lastTap=null;this.hidePreview();}
 itemAt(i){return i<SLOT_COUNT?syncSlots(this.state())[i]:storageSlot(this.state(),this.rackId,i)?.id;}
 entryAt(i){return storageSlot(this.state(),this.rackId,i);}
 selectAmount(i,amount){this.pending=i;this.pendingAmount=amount;this.lastTap=null;this.render();}
 hidePreview(){this.preview.hidden=true;delete this.preview.dataset.source;delete this.preview.dataset.amount;}
 refreshPreview(){
  const d=this.drag,source=d?.ghost||d?.held?d.from:this.pending??d?.from;
  if(!this.dialog.open||source==null){this.hidePreview();return;}
  const entry=this.entryAt(source),b=this.dialog.querySelector(`button[data-slot="${source}"]`);if(!entry||!b){this.hidePreview();return;}
  const chosen=d?.from===source&&d.amount!==null?d.amount:this.pending===source?this.pendingAmount:null;
  const amount=chosen??entry.count,p=this.preview;const rect=b.getBoundingClientRect(),grid=this.dialog.querySelector('.slotSection').getBoundingClientRect();
  const size=Math.round(Math.max(66,Math.min(96,rect.width*1.85))),gap=8;
  // Prefer empty space beside the complete grid. Narrow portrait screens may need an overlay; it never intercepts touches.
  const left=grid.left-size-gap,right=grid.right+gap;
  let x=rect.left+rect.width/2<innerWidth/2?(left>=4?left:right):(right+size<=innerWidth-4?right:left);
  if(x<4||x+size>innerWidth-4){const a=rect.right+gap,c=rect.left-size-gap;x=a+size<=innerWidth-4?a:c>=4?c:Math.max(4,Math.min(innerWidth-size-4,a));}
  let y=Math.max(4,Math.min(innerHeight-size-4,rect.top+(rect.height-size)/2));
  if(x<rect.right&&x+size>rect.left){y=rect.top-size-gap>=4?rect.top-size-gap:Math.min(innerHeight-size-4,rect.bottom+gap);}
  p.style.width=size+'px';p.style.height=size+'px';p.style.left=x+'px';p.style.top=y+'px';
  if(p.dataset.item!==entry.id){p.dataset.item=entry.id;renderItemIcon(p.querySelector('.previewArt'),entry.id);}
  p.dataset.source=String(source);p.dataset.amount=String(amount);p.dataset.mode=chosen!==null?'partial':d?.ghost?'drag':'all';
  p.querySelector('.previewAmount').textContent=chosen!==null?`${amount}/${entry.count}`:String(entry.count);
  const water=p.querySelector('.previewWater');water.hidden=entry.id!=='wateringCan';if(!water.hidden)water.firstElementChild.style.width=(100*this.state().wateringWater/WATER_CAPACITY)+'%';
  const progress=p.querySelector('.previewProgress'),waiting=!!(this.rackId&&d&&!d.ghost&&d.from===source&&entry.count>1&&!d.held);progress.hidden=!waiting;if(waiting)progress.firstElementChild.style.width=(100*Math.min(1,(performance.now()-d.started)/2000))+'%';
  p.hidden=false;
 }
 render(){const s=this.state(),slots=syncSlots(s);for(const parent of [this.hotbar,this.active,this.bag,this.rack])for(const b of parent.children){const i=Number(b.dataset.slot),entry=i>=SLOT_COUNT?storageSlot(s,this.rackId,i):null,id=i>=SLOT_COUNT?entry?.id:slots[i],meta=SLOT_ITEMS[id],n=i>=SLOT_COUNT?(s.tools.includes(id)?null:entry?.count??null):slotCount(s,id);if(b.dataset.item!==(id||'')){b.dataset.item=id||'';renderItemIcon(b.querySelector('.slotArt'),id);b.querySelector('.slotName').textContent=id==='potatoSeed'?'Сем.':'';}
  b.querySelector('.slotCount').textContent=n??'';const pick=b.querySelector('.slotPickCount'),chosen=parent!==this.hotbar&&this.pending===i&&this.pendingAmount!==null;pick.hidden=!chosen;pick.textContent=chosen?String(this.pendingAmount):'';b.setAttribute('aria-label',`${i>=SLOT_COUNT?'Стеллаж':i<ACTIVE_SLOTS?'Активная':'Рюкзак'} ${i>=SLOT_COUNT?i-SLOT_COUNT+1:i<ACTIVE_SLOTS?i+1:i-ACTIVE_SLOTS+1}: ${meta?.[0]||'пусто'}${n===null?'':', '+n+' шт.'}`);const water=b.querySelector('.waterTrack');water.hidden=id!=='wateringCan';if(id==='wateringCan'){water.firstElementChild.style.width=(100*s.wateringWater/WATER_CAPACITY)+'%';water.setAttribute('role','meter');water.setAttribute('aria-label','Вода');water.setAttribute('aria-valuemin','0');water.setAttribute('aria-valuemax',String(WATER_CAPACITY));water.setAttribute('aria-valuenow',String(s.wateringWater));}b.title=meta?.[0]||'Пустая ячейка';b.setAttribute('aria-pressed',String(parent===this.hotbar?(s.activeLocation==='cellar'?!!id&&s.selectedTool==='crate:'+id:id==='wood'&&s.activeLocation==='home'?s.selectedTool==='wood':!!meta?.[2]&&s.selectedTool===meta[2]):this.pending===i));if(parent===this.hotbar){b.disabled=s.activeLocation==='home'&&id!=='wood';if(id==='wood'&&s.activeLocation==='home')b.dataset.tool='wood';else if(meta?.[2])b.dataset.tool=meta[2].startsWith('seed:')?meta[2]:id;else delete b.dataset.tool;} }
 this.capacity.textContent=`${slots.slice(ACTIVE_SLOTS).filter(Boolean).length}/24`;this.rackCapacity.textContent=this.rackId?`${s.rackStorage[this.rackId].filter(Boolean).length}/12`:'';this.refreshPreview();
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
  if(this.rackId&&entry?.count>1){d.timer=setInterval(()=>{if(this.drag!==d||d.ghost)return;const n=heldStack(entry.count,performance.now()-d.started);if(n&&(!d.held||d.amount!==n)){d.held=true;d.amount=n;this.selectAmount(i,n);}else this.refreshPreview();},50);}this.refreshPreview();
 }
 motion(e){
  const d=this.drag;if(!d||d.pointer!==e.pointerId)return;const id=this.itemAt(d.from);if(!id)return;
  if(!d.ghost&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>6){
   clearInterval(d.timer);d.timer=null;this.clearSelection();d.ghost=document.createElement('div');d.ghost.className='slotGhost';renderItemIcon(d.ghost,id);
   if(d.amount!==null){const n=document.createElement('span');n.className='ghostAmount';n.textContent=d.amount;d.ghost.append(n);}
   this.dialog.append(d.ghost);d.button.classList.add('dragSource');this.render();
  }
  if(d.ghost){d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';this.refreshPreview();}
 }
 up(e,i){
  const d=this.drag;if(!d||d.pointer!==e.pointerId)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]'),moved=!!d.ghost,close=Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<=6;
  this.cancelDrag();
  if(moved){this.clearSelection();if(target&&this.dialog.contains(target))this.move(i,Number(target.dataset.slot),d.amount);this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}
  else if(close){const rect=d.button.getBoundingClientRect();if(e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom){if(d.held)this.selectAmount(i,d.amount);else this.tap(i);}}
 }
 cancelDrag(){const d=this.drag;this.drag=null;if(!d)return;clearInterval(d.timer);d.ghost?.remove();d.button.classList.remove('dragSource');if(d.button.hasPointerCapture(d.pointer))d.button.releasePointerCapture(d.pointer);this.refreshPreview();}
 cancel(){this.cancelDrag();this.clearSelection();this.hint.textContent='Перетащи предмет или нажми на него, затем на другую ячейку.';this.render();}
}
