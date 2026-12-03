import {HOME_ROOM,HOME_INSIDE_DOOR,HOME_BED,HOME_STOVE} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {drawPlayer} from './PlayerRenderer.js';
import {homeAction} from '../systems/HomeSystem.js';
// Stage 2: bed and stove, depth-sorted with the farmer.
export function renderHomeRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=CONFIG.tile,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#24201d';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const floor=assets.images?.get('wood_floor_01');
 // Repeat the full 3x3 authored texture, not the same 32px cell.
 for(let y=0;y<HOME_ROOM.h;y++)for(let x=0;x<HOME_ROOM.w;x++){
  if(floor)ctx.drawImage(floor,(x%3)*32,(y%3)*32,32,32,x*t,y*t,t,t);
  if(grid){ctx.strokeStyle='#30251f55';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}
 }
 const furniture=[HOME_BED,HOME_STOVE].map(p=>({depth:(p.y+p.h)*t,draw:()=>assets.draw(ctx,p.sprite,p.x*t,p.y*t,p.w*t,p.h*t)}));
 if(player)furniture.push({depth:player.y*t+40,draw:()=>drawPlayer(ctx,player,assets)});
 furniture.sort((a,b)=>a.depth-b.depth);for(const item of furniture)item.draw();
 const a=player&&homeAction(state,player.aim||player.direction);
 if(a==='exit'||a==='sleep'){const p=a==='exit'?HOME_INSIDE_DOOR:HOME_BED;ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;ctx.strokeRect(p.x*t+2,p.y*t+2,(p.w||1)*t-4,(p.h||1)*t-4);}
 ctx.restore();return HOME_ROOM.w*HOME_ROOM.h;
}
