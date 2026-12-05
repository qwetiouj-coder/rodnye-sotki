import {BARN_ROOM,BARN_INSIDE_DOOR,BARN_RACKS} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {drawPlayer} from './PlayerRenderer.js';
import {shadeInterior} from './InteriorLight.js';
import {barnAction} from '../systems/BarnSystem.js';
// Compose all adjacent cells at native resolution before applying world scale.
let compactBarnLayers=null;
function getCompactBarnLayers(floor,atlas){
 if(compactBarnLayers?.floor===floor&&compactBarnLayers?.atlas===atlas)return compactBarnLayers;
 const w=BARN_ROOM.w*32,h=BARN_ROOM.h*32,m=8,wall=32;
 const layer=()=>{const c=document.createElement('canvas');c.width=w+2*m;c.height=h+wall+m;return c;};
 const back=layer(),front=layer(),b=back.getContext('2d'),f=front.getContext('2d');
 b.imageSmoothingEnabled=false;f.imageSmoothingEnabled=false;
 for(let y=0;y<BARN_ROOM.h;y++)for(let x=0;x<BARN_ROOM.w;x++)b.drawImage(floor,(x%3)*32,(y%3)*32,32,32,m+x*32,wall+y*32,32,32);
 for(let x=0;x<BARN_ROOM.w;x++)b.drawImage(atlas,(x%4)*32,0,32,32,m+x*32,0,32,32);
 for(let y=0;y<BARN_ROOM.h+1;y++){b.drawImage(atlas,128,0,8,32,0,y*32,8,32);b.drawImage(atlas,160,0,8,32,m+w,y*32,8,32);}
 for(let x=0;x<BARN_ROOM.w;x++)if(x!==BARN_INSIDE_DOOR.x)f.drawImage(atlas,0,32,32,8,m+x*32,wall+h,32,8);
 f.drawImage(atlas,32,32,8,8,0,wall+h,8,8);f.drawImage(atlas,64,32,8,8,m+w,wall+h,8,8);
 compactBarnLayers={floor,atlas,back,front};return compactBarnLayers;
}
export function renderBarnRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=CONFIG.tile,k=t/32,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#24201d';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const floor=assets.images?.get('barn_floor_01'),atlas=assets.images?.get('barn_interior_atlas'),layers=floor&&atlas?getCompactBarnLayers(floor,atlas):null;
 if(layers)ctx.drawImage(layers.back,-8*k,-32*k,layers.back.width*k,layers.back.height*k);
 if(grid)for(let y=0;y<BARN_ROOM.h;y++)for(let x=0;x<BARN_ROOM.w;x++){ctx.strokeStyle='#30251f55';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}
 for(const rack of BARN_RACKS){const img=assets.images?.get(rack.sprite);if(img)ctx.drawImage(img,rack.x*t,(rack.y-1)*t,2*t,2*t);}
 if(player)drawPlayer(ctx,player,assets);
 if(layers)ctx.drawImage(layers.front,-8*k,-32*k,layers.front.width*k,layers.front.height*k);
 shadeInterior(ctx,state,'barn',t,BARN_ROOM.w,BARN_ROOM.h);
 if(player&&barnAction(state,player.aim||player.direction)==='exitBarn'){ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;ctx.strokeRect(BARN_INSIDE_DOOR.x*t+2,BARN_INSIDE_DOOR.y*t+2,t-4,t-4);}
 ctx.restore();return BARN_ROOM.w*BARN_ROOM.h;
}
