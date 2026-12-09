import {shopTileAt} from '../config/shop.js';
import {villageTileAt} from '../config/village.js';
import {forestTileAt} from './ForestSystem.js';
import {tileAt} from './WorldSystem.js';
import {CONFIG} from '../config/game.js';
import {ImpactEffects} from './ImpactEffects.js';
import {homeTileAt} from './HomeSystem.js';
import {cellarTileAt} from './CellarSystem.js';
import {barnTileAt} from './BarnSystem.js';
export function activeTileAt(state,x,y){return state.activeLocation==='shop_interior'?shopTileAt(x,y):state.activeLocation==='village_01'?villageTileAt(x,y):state.activeLocation==='forest_01'?forestTileAt(x,y,state):state.activeLocation==='home'?homeTileAt(x,y):state.activeLocation==='barn'?barnTileAt(x,y):state.activeLocation==='cellar'?cellarTileAt(x,y):tileAt(state,x,y);}
export function walkable(state,x,y){const q=activeTileAt(state,x,y);return !!q?.open&&!q.object;}
const STEP_DIRECTIONS=Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],upLeft:[-1,-1],upRight:[1,-1],downLeft:[-1,1],downRight:[1,1]});
export const PLAYER_RADIUS=.18;
export function canOccupy(state,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!activeTileAt(state,Math.round(x),Math.round(y)))return false;
 const r=PLAYER_RADIUS;
 for(let ty=Math.floor(y-r+.5);ty<=Math.floor(y+r+.5);ty++)for(let tx=Math.floor(x-r+.5);tx<=Math.floor(x+r+.5);tx++){
  if(walkable(state,tx,ty))continue;
  const dx=Math.max(0,Math.abs(x-tx)-.5),dy=Math.max(0,Math.abs(y-ty)-.5);
  if(dx*dx+dy*dy<r*r-1e-10)return false;
 }
 return true;
}
export function facingTile(state,direction){
 const d=STEP_DIRECTIONS[direction];if(!d)return null;
 const p=state.player,x=Math.round(p.x),y=Math.round(p.y),[dx,dy]=d;
 if(!dx||!dy)return activeTileAt(state,x+dx,y+dy);
 // Select the first cell intersected by the facing ray from the actual position,
 // rather than the diagonal of a rounded tile regardless of intervening objects.
 const tx=(x+dx*.5-p.x)/dx,ty=(y+dy*.5-p.y)/dy;
 if(tx<ty-1e-8)return activeTileAt(state,x+dx,y);
 if(ty<tx-1e-8)return activeTileAt(state,x,y+dy);
 // At an exact corner do not reach through the two adjacent blockers.
 if(!walkable(state,x,y+dy))return activeTileAt(state,x,y+dy);
 if(!walkable(state,x+dx,y))return activeTileAt(state,x+dx,y);
 return activeTileAt(state,x+dx,y+dy);
}
export function findPath(state,start,target,adjacent=false){
 const steps=[[0,1],[1,0],[0,-1],[-1,0]],key=(x,y)=>`${x},${y}`;
 if(!walkable(state,start.x,start.y)||!activeTileAt(state,target.x,target.y)?.open)return null;
 const goals=new Set((adjacent?steps.map(([dx,dy])=>({x:target.x+dx,y:target.y+dy})):[target]).filter(p=>walkable(state,p.x,p.y)).map(p=>key(p.x,p.y)));
 const queue=[{x:start.x,y:start.y}],prev=new Map([[key(start.x,start.y),null]]);
 for(let i=0;i<queue.length;i++){const p=queue[i],k=key(p.x,p.y);if(goals.has(k)){const path=[];let at=k;while(prev.get(at)!==null){const [x,y]=at.split(',').map(Number);path.unshift({x,y});at=prev.get(at);}return path;}for(const [dx,dy] of steps){const x=p.x+dx,y=p.y+dy,n=key(x,y);if(!prev.has(n)&&walkable(state,x,y)){prev.set(n,k);queue.push({x,y});}}}return null;
}
export class PlayerSystem{
 constructor(state){this.reset(state);}
 reset(state){this.state=state;this.path=[];this.pending=null;this.x=state.player.x;this.y=state.player.y;this.direction='down';this.aim=null;this.freeMoving=false;this.falls=[];this.lootPopups=[];this.effects=new ImpactEffects();this.phase=0;this.progress=0;this.actionTime=0;this.actionTool=null;this.actionImpact=null;}
 cancel(){this.freeMoving=false;this.path=[];this.pending=null;this.progress=0;this.x=this.state.player.x;this.y=this.state.player.y;this.actionTime=0;this.actionTool=null;this.actionImpact=null;}
 // Continuous motion uses a small circular collision footprint and substeps.
 move(direction,dt){
  this.freeMoving=false;
  const d=STEP_DIRECTIONS[direction];if(!d||!Number.isFinite(dt)||dt<=0||this.actionTime>0||this.path.length)return false;
  this.aim=direction;this.direction=d[1]?(d[1]<0?'up':'down'):(d[0]<0?'left':'right');
  const distance=Math.max(0,dt)*CONFIG.walkTilesPerSecond,n=Math.max(1,Math.ceil(distance/.08)),length=Math.hypot(...d),dx=d[0]*distance/n/length,dy=d[1]*distance/n/length;
  const ox=this.x,oy=this.y;
  for(let i=0;i<n;i++){
   if(canOccupy(this.state,this.x+dx,this.y+dy)){this.x+=dx;this.y+=dy;}
   else {if(dx&&canOccupy(this.state,this.x+dx,this.y))this.x+=dx;if(dy&&canOccupy(this.state,this.x,this.y+dy))this.y+=dy;}
  }
  const traveled=Math.hypot(this.x-ox,this.y-oy);this.freeMoving=traveled>1e-9;
  if(this.freeMoving){this.phase+=traveled*Math.PI*2;this.state.player={x:this.x,y:this.y};}
  return this.freeMoving;
 }
 stop(){this.freeMoving=false;}
 fallTree(x,y,variant,season,age){this.falls.push({x,y,variant,season,age,side:x>=this.x?1:-1,time:0});}
 // Legacy route API retained for existing model tests and route planning.
 step(direction){
  if(this.moving||this.actionTime>0||this.pending||!['up','down','left','right'].includes(direction))return false;
  this.aim=null;this.direction=direction;const q=facingTile(this.state,direction);
  if(!q||!walkable(this.state,q.x,q.y))return false;
  this.path=[{x:q.x,y:q.y}];this.progress=0;return true;
 }
 go(target,adjacent,onArrival){this.cancel();const path=findPath(this.state,this.state.player,target,adjacent);if(path===null)return false;this.path=path;this.pending={target,onArrival,adjacent};if(!path.length)this.arrive();return true;}
 arrive(){const pending=this.pending;this.pending=null;if(!pending)return;if(pending.adjacent){const dx=pending.target.x-this.x,dy=pending.target.y-this.y;this.direction=dx>0?'right':dx<0?'left':dy<0?'up':'down';}pending.onArrival?.();}
 animate(tool,onImpact=null){const visual=tool==='fertilizer'||tool==='seed'||tool?.startsWith('seed:')?'harvest':tool;this.actionTool=visual;this.actionTime=(visual==='axe'||visual==='pickaxe'||visual==='hoe'||visual==='wateringCan'||visual==='harvest')?.72:.28;this.actionImpact=onImpact;}
 update(dt){this.effects.update(dt);for(const f of this.falls)f.time+=Math.max(0,dt);this.falls=this.falls.filter(f=>f.time<1);this.actionTime=Math.max(0,this.actionTime-Math.max(0,dt));if(this.actionImpact&&this.actionTime<=.40+1e-9){const hit=this.actionImpact;this.actionImpact=null;hit();}let remaining=Math.max(0,dt)*CONFIG.walkTilesPerSecond;let changed=false;while(this.path.length&&remaining>0){const next=this.path[0],p=this.state.player;const dx=next.x-p.x,dy=next.y-p.y;this.direction=dx>0?'right':dx<0?'left':dy<0?'up':'down';const amount=Math.min(remaining,1-this.progress);this.progress+=amount;remaining-=amount;this.phase+=amount*Math.PI*2;this.x=p.x+dx*this.progress;this.y=p.y+dy*this.progress;if(this.progress>=1-1e-8){p.x=next.x;p.y=next.y;this.x=p.x;this.y=p.y;this.progress=0;this.path.shift();changed=true;}}if(!this.path.length&&this.pending)this.arrive();return changed;}
 get moving(){return this.freeMoving||this.path.length>0;}
}
