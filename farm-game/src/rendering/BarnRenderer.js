import {BARN_ROOM,BARN_INSIDE_DOOR,BARN_SHELVES} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {drawPlayer} from './PlayerRenderer.js';
import {barnAction} from '../systems/BarnSystem.js';
export function renderBarnRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=CONFIG.tile,k=t/32,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#24201d';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const floor=assets.images?.get('barn_floor_01'),atlas=assets.images?.get('barn_interior_atlas');
 for(let y=0;y<BARN_ROOM.h;y++)for(let x=0;x<BARN_ROOM.w;x++){
  if(floor)ctx.drawImage(floor,(x%3)*32,(y%3)*32,32,32,x*t,y*t,t,t);
  if(grid){ctx.strokeStyle='#30251f55';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}
 }
 if(atlas)for(let r=0;r<2;r++)for(let x=0;x<BARN_ROOM.w;x++){const col=x===0?0:x===BARN_ROOM.w-1?2:1;ctx.drawImage(atlas,col*32,r*32,32,32,x*t,(r-2)*t,t,t);}
 const items=BARN_SHELVES.map(p=>({depth:(p.y+1)*t,draw:()=>assets.draw(ctx,p.sprite,p.x*t,(p.y-1)*t,2*t,2*t)}));
 if(player)items.push({depth:player.y*t+40,draw:()=>drawPlayer(ctx,player,assets)});
 items.sort((a,b)=>a.depth-b.depth);for(const item of items)item.draw();
 if(atlas){
  const hor=(x,y)=>ctx.drawImage(atlas,0,64,32,9,x*t,y*t,t,9*k);
  const ver=(x,y)=>ctx.drawImage(atlas,32,64,9,32,x*t,y*t,9*k,t);
  for(let y=0;y<BARN_ROOM.h;y++){ver(-9/32,y);ver(BARN_ROOM.w,y);}
  for(let x=0;x<BARN_ROOM.w;x++)if(x!==BARN_INSIDE_DOOR.x)hor(x,BARN_ROOM.h);
  for(const x of [-9/32,BARN_ROOM.w])ctx.drawImage(atlas,0,64,9,9,x*t,BARN_ROOM.h*t,9*k,9*k);
 }
 if(player&&barnAction(state,player.aim||player.direction)==='exitBarn'){ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;ctx.strokeRect(BARN_INSIDE_DOOR.x*t+2,BARN_INSIDE_DOOR.y*t+2,t-4,t-4);}
 ctx.restore();return BARN_ROOM.w*BARN_ROOM.h;
}
