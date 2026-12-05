import {HOME_ROOM,HOME_INSIDE_DOOR,HOME_BED,HOME_STOVE,HOME_HATCH,CELLAR_LADDER,CELLAR_CRATES} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {drawPlayer} from './PlayerRenderer.js';
import {drawHomeWindow} from './WindowRenderer.js';
import {shadeInterior} from './InteriorLight.js';
import {stoveBurning,stoveFrame} from '../systems/StoveSystem.js';
import {cellarAction} from '../systems/CellarSystem.js';
import {homeAction} from '../systems/HomeSystem.js';
// Independent 32px wall and trim cells; furniture visual height is independent of collision.
const HOME_RUG={x:1,y:1,w:2,h:2};
const HOME_ART='home_interior_atlas';
const HOME_WALL=[[0,1,3,2],[4,5,7,6],[8,9,11,10]];
function homeArtCell(ctx,atlas,id,x,y,t){
 if(atlas)ctx.drawImage(atlas,(id%6)*32,Math.floor(id/6)*32,32,32,x*t,y*t,t,t);
}
function homeWalls(ctx,atlas,t){
 for(let r=0;r<3;r++)for(let x=0;x<HOME_ROOM.w;x++){
  const part=x===0?0:x===HOME_ROOM.w-1?3:(x+r)%2?1:2;
  homeArtCell(ctx,atlas,HOME_WALL[r][part],x,r-3,t);
 }
}
function homeTrim(ctx,atlas,t,cellar=false){
 if(!atlas)return;const w=HOME_ROOM.w,h=HOME_ROOM.h,door=HOME_INSIDE_DOOR.x,k=t/32;
 const strip=(id,sx,sy,sw,sh,x,y)=>ctx.drawImage(atlas,(id%6)*32+sx,Math.floor(id/6)*32+sy,sw,sh,x*k,y*k,sw*k,sh*k);
 for(let y=-3;y<h;y++){strip(y===-3?15:12,0,0,9,32,-9,y*32);strip(y===-3?16:13,23,0,9,32,w*32,y*32);}
 for(let x=0;x<w;x++){const id=cellar?14:x===door?22:x===door-1?20:x===door+1?19:14;strip(id,0,23,32,9,x*32,h*32);}
 strip(14,0,23,9,9,-9,h*32);strip(14,23,23,9,9,w*32,h*32);
}
export function renderHomeRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=CONFIG.tile,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#24201d';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const cellar=state.activeLocation==='cellar';
 const floor=assets.images?.get('wood_floor_01'),atlas=assets.images?.get(HOME_ART);
 for(let y=0;y<HOME_ROOM.h;y++)for(let x=0;x<HOME_ROOM.w;x++){
  if(floor)ctx.drawImage(floor,(x%3)*32,(y%3)*32,32,32,x*t,y*t,t,t);
  if(grid){ctx.strokeStyle='#30251f55';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}
 }
 homeWalls(ctx,atlas,t);
 if(!cellar)drawHomeWindow(ctx,assets,state,t);
 else {const ladder=assets.images?.get(CELLAR_LADDER.sprite);if(ladder)ctx.drawImage(ladder,CELLAR_LADDER.x*t,CELLAR_LADDER.y*t,CELLAR_LADDER.w*t,CELLAR_LADDER.h*t);}
 if(!cellar&&atlas)ctx.drawImage(atlas,64,128,64,64,HOME_RUG.x*t,HOME_RUG.y*t,HOME_RUG.w*t,HOME_RUG.h*t);
 const hatch=assets.images?.get(HOME_HATCH.sprite);if(!cellar&&hatch)ctx.drawImage(hatch,HOME_HATCH.x*t,HOME_HATCH.y*t,t,t);
 const ms=performance.now();
 const furniture=cellar?CELLAR_CRATES.map(c=>({depth:(c.y+1)*t,draw:()=>{const img=assets.images?.get('cellar_crates_4x32');if(img)ctx.drawImage(img,c.frame*32,0,32,32,c.x*t,c.y*t,t,t);}})):[
  {depth:(HOME_BED.y+HOME_BED.h)*t,draw:()=>assets.draw(ctx,HOME_BED.sprite,HOME_BED.x*t,HOME_BED.y*t,HOME_BED.w*t,HOME_BED.h*t)},
  {depth:(HOME_STOVE.y+HOME_STOVE.h)*t,draw:()=>{const x=HOME_STOVE.x*t,y=(HOME_STOVE.y+HOME_STOVE.h-4)*t,w=HOME_STOVE.w*t,h=4*t,open=assets.images?.get('stove_open_01'),fire=assets.images?.get('stove_fire_6x64x128');if(state.stoveOpen&&open){ctx.drawImage(open,x,y,w,h);if(stoveBurning(state)&&fire)ctx.drawImage(fire,64*stoveFrame(ms),0,64,128,x,y,w,h);}else if(atlas)ctx.drawImage(atlas,0,128,64,128,x,y,w,h);else assets.draw(ctx,HOME_STOVE.sprite,HOME_STOVE.x*t,HOME_STOVE.y*t,HOME_STOVE.w*t,HOME_STOVE.h*t);}}
 ];
 if(player)furniture.push({depth:player.y*t+40,draw:()=>drawPlayer(ctx,player,assets)});
 furniture.sort((a,b)=>a.depth-b.depth);for(const item of furniture)item.draw();
 homeTrim(ctx,atlas,t,cellar);
 shadeInterior(ctx,state,cellar?'cellar':'home',t,HOME_ROOM.w,HOME_ROOM.h,ms);
 const a=player&&(cellarAction(state,player.aim||player.direction)||homeAction(state,player.aim||player.direction));
 if(a==='enterCellar'||a==='exitCellar'){ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;const p=cellar?{x:CELLAR_LADDER.x,y:-1}:HOME_HATCH;ctx.strokeRect(p.x*t+2,p.y*t+2,t-4,t-4);}
 if(a==='exit'||a==='sleep'){const p=a==='exit'?HOME_INSIDE_DOOR:HOME_BED;ctx.strokeStyle='#fff0ad';ctx.lineWidth=2/zoom;ctx.strokeRect(p.x*t+2,p.y*t+2,(p.w||1)*t-4,(p.h||1)*t-4);}
 ctx.restore();return HOME_ROOM.w*HOME_ROOM.h;
}
