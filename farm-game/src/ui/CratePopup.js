import {nearestCrate} from '../systems/CrateSystem.js';
import {SLOT_ITEMS} from '../systems/InventoryLayout.js';
import {renderItemIcon} from './InventoryUI.js';
import {CONFIG} from '../config/game.js';
export class CratePopup{
 constructor(parent,take){this.parent=parent;this.el=document.createElement('div');this.el.id='cratePopup';this.el.hidden=true;this.el.setAttribute('aria-label','Ящик: 9 ячеек');this.buttons=[];for(let i=0;i<9;i++){const b=document.createElement('button');b.type='button';b.addEventListener('click',()=>{if(this.id)take(this.id,i);});this.el.append(b);this.buttons.push(b);}parent.append(this.el);}
 update(state,camera,canvas,blocked=false){const c=blocked?null:nearestCrate(state);if(!c){this.id=null;this.el.hidden=true;return;}this.id=c.id;this.el.hidden=false;const a=state.crateStorage[c.id];for(let i=0;i<9;i++){const b=this.buttons[i],entry=a[i],id=entry?.id,count=entry?.count??0,key=(id||'')+':'+count;if(b.dataset.entry!==key){b.dataset.entry=key;b.dataset.item=id||'';renderItemIcon(b,id);if(id&&!state.tools.includes(id)){const n=document.createElement('span');n.className='crateCount';n.textContent=count;b.append(n);}b.setAttribute('aria-label',id?SLOT_ITEMS[id][0]+', '+count+' шт.':'Пустая ячейка');b.disabled=!id;}}
 const r=canvas.getBoundingClientRect(),p=this.parent.getBoundingClientRect(),t=CONFIG.tile,z=camera.zoom;const x=r.left-p.left+((c.x+.5)*t-camera.x)*z*r.width/camera.w+r.width/2;const y=r.top-p.top+(c.y*t-camera.y)*z*r.height/camera.h+r.height/2;const w=this.el.offsetWidth,h=this.el.offsetHeight;this.el.style.left=Math.max(2,Math.min(p.width-w-2,x-w/2))+'px';this.el.style.top=Math.max(2,Math.min(p.height-h-2,y-h-5))+'px';}
}
