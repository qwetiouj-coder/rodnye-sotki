// Eight-direction virtual stick; a single pointer owns movement.
export function stickDirection(dx,dy,deadZone=10){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<=deadZone)return null;
 const angle=Math.atan2(dy,dx);
 return ['right','downRight','down','downLeft','left','upLeft','up','upRight'][(Math.round(angle/(Math.PI/4))+8)%8];
}
const CONTROL_KEYS=Object.freeze({ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'});
export class ControlSystem{
 constructor(stick,knob,action,onAction,blocked){
  this.stick=stick;this.knob=knob;this.pointer=null;this.touchDirection=null;this.keys=new Map();
  const update=e=>{
   const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
   const max=Math.min(r.width,r.height)*.30,d=Math.hypot(dx,dy),scale=d>max?max/d:1;
   this.touchDirection=stickDirection(dx,dy,Math.min(12,r.width*.12));
   knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
  };
  stick.addEventListener('pointerdown',e=>{
   if(e.button!==0||this.pointer!==null||blocked())return;
   e.preventDefault();this.pointer=e.pointerId;stick.setPointerCapture(e.pointerId);update(e);
  });
  stick.addEventListener('pointermove',e=>{if(e.pointerId===this.pointer){e.preventDefault();update(e);}});
  const stop=e=>{if(e.pointerId===this.pointer)this.resetStick();};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,stop);
  stick.addEventListener('contextmenu',e=>e.preventDefault());
  // Ordinary taps act on release; the independent second finger can act immediately while the stick is held.
  this.actionPointer=null;this.actionButton=action;this.actionFired=false;
  action.addEventListener('pointerdown',e=>{
   if(e.button!==0||this.actionPointer!==null||blocked())return;
   e.preventDefault();this.actionPointer=e.pointerId;action.setPointerCapture(e.pointerId);
   this.actionFired=this.pointer!==null&&this.touchDirection!==null;
   if(this.actionFired)onAction();
  });
  action.addEventListener('pointerup',e=>{
   if(e.pointerId!==this.actionPointer)return;
   e.preventDefault();const fired=this.actionFired;this.resetAction();const r=action.getBoundingClientRect();
   if(!fired&&!blocked()&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)onAction();
  });
  for(const name of ['pointercancel','lostpointercapture'])action.addEventListener(name,e=>{if(e.pointerId===this.actionPointer)this.resetAction();});
  // Native keyboard/assistive activation only; touch/mouse click is already handled.
  action.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents&&!blocked())onAction();});
  window.addEventListener('keydown',e=>{
   if(blocked()||e.target?.closest?.('input,textarea,select,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey)return;
   if(CONTROL_KEYS[e.code]){e.preventDefault();if(!this.keys.has(e.code))this.keys.set(e.code,CONTROL_KEYS[e.code]);}
   else if(e.code==='KeyE'||(e.code==='Space'&&!e.target?.closest?.('button'))){e.preventDefault();if(!e.repeat)onAction();}
  });
  window.addEventListener('keyup',e=>this.keys.delete(e.code));
  window.addEventListener('blur',()=>this.clear());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear();});
 }
 resetStick(){
  const id=this.pointer;this.pointer=null;this.touchDirection=null;this.knob.style.transform='translate(0px,0px)';
  if(id!==null&&this.stick.hasPointerCapture(id))this.stick.releasePointerCapture(id);
 }
 resetAction(){const id=this.actionPointer;this.actionPointer=null;this.actionFired=false;if(id!==null&&this.actionButton.hasPointerCapture(id))this.actionButton.releasePointerCapture(id);}
 clear(){this.resetStick();this.resetAction();this.keys.clear();}
 get direction(){if(this.pointer!==null)return this.touchDirection;const keys=new Set(this.keys.values()),dx=Number(keys.has('right'))-Number(keys.has('left')),dy=Number(keys.has('down'))-Number(keys.has('up'));return stickDirection(dx,dy,0);}
}
