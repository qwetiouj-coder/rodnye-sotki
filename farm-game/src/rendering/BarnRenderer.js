import {BARN_ROOM,BARN_INSIDE_DOOR,BARN_SHELVES} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {drawPlayer} from './PlayerRenderer.js';
import {barnAction} from '../systems/BarnSystem.js';
// Compose all adjacent tiles once at native pixel resolution. Never scale individual floor cells.
let barnRoomLayers=null;
function getBarnRoomLayers(floor,atlas){
 if(barnRoomLayers?.floor===floor&&barnRoomLayers?.atlas===atlas)return barnRoomLayers;
 const w=BARN_ROOM.w*32,h=BARN_ROOM.h*32,m=9,wall=64;
 const makeLayer=()=>{const c=document.createElement('canvas');c.width=w+2*m;c.height=h+wall+m;return c;};
 const back=makeLayer(),front=makeLayer(),b=back.getContext('2d'),f=front.getContext('2d');
 b.imageSmoothingEnabled=false;f.imageSmoothingEnabled=false;
 for(let y=0;y<BARN_ROOM.h;y++)for(let x=0;x<BARN_ROOM.w;x++)b.drawImage(floor,(x%3)*32,(y%3)*32,32,32,m+x*32,wall+y*32,32,32);
 for(let y=0;y<2;y++)for(let x=0;x<BARN_ROOM.w;x++)b.drawImage(atlas,32,y*32,32,32,m+x*32,y*32,32,32);
 for(let y=0;y<BARN_ROOM.h+2;y++){b.drawImage(atlas,32,64,9,32,0,y*32,9,32);b.drawImage(atlas,87,64,9,32,m+w,y*32,9,32);}
 for(let x=0;x<BARN_ROOM.w;x++)if(x!==BARN_INSIDE_DOOR.x)f.drawImage(atlas,0,64,32,9,m+x*32,wall+h,32,9);
 for(const x of [0,m+w])f.drawImage(atlas,0,64,9,9,x,wall+h,9,9);
 barnRoomLayers={floor,atlas,back,front};return barnRoomLayers;
}
export function renderBarnRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=CONFIG.tile,k=t/32,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#24201d';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const floor=assets.images?.get('barn_floor_01'),atlas=assets.images?.get('barn_interior_atlas');
 const layers=floor&&atlas?getBarnRoomLayers(floor,atlas):null;
 if(layers)ctx.drawImage(layers.back,-9*k,-64*k,layers.back.width*k,layers.back.height*k);
 if(grid)for(let y=0;y<BARN_ROOM.h;y++)for(let x=0;x<BARN_ROOM.w;x++){ctx.strokeStyle='#30251f55';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}
 const items=BARN_SHELVES.map(p=>({depth:(p.y+1)*t,draw:()=>assets.draw(ctx,p.sprite,p.x*t,(p.y-1)*t,2*t,2*t)}));
 if(player)items.push({depth:player.y*t+40,draw:()=>drawPlayer(ctx,player,assets)});
 items.sort((a,b)=>a.depth-b.depth);for(const item of items)item.draw();
 if(layers)ctx.drawImage(layers.front,-9*k,-64*k,layers.front.width*k,layers.front.height*k);
 if(player&&barnAction(state,player.aim||player.direction)==='exitBarn'){ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;ctx.strokeRect(BARN_INSIDE_DOOR.x*t+2,BARN_INSIDE_DOOR.y*t+2,t-4,t-4);}
 ctx.restore();return BARN_ROOM.w*BARN_ROOM.h;
}
