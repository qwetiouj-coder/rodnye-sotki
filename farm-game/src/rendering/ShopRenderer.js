import {SHOP_LAYOUT,SHOP_ROOM,SHOP_ZINA} from '../config/shop.js';
import {drawPlayer} from './PlayerRenderer.js';
export function renderShopRoom(ctx,camera,state,grid,assets,player){
 const {w,h,zoom}=camera,t=64,k=2,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;
 ctx.fillStyle='#1b1917';ctx.fillRect(0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=false;
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const draw=(id,x,y,ww,hh)=>assets.draw(ctx,id,x,y,ww,hh);
 for(let y=0;y<6;y++)for(let x=0;x<12;x++){draw('shop_floor',x*t,y*t,t,t);if(grid){ctx.strokeStyle='#e8dfcd42';ctx.lineWidth=1/zoom;ctx.strokeRect(x*t,y*t,t,t);}}
 for(let x=0;x<12;x++)draw('shop_wall',x*t,-128,t,128);
 ctx.fillStyle='#3c3029';ctx.fillRect(-24,-128,24,128);ctx.fillRect(12*t,-128,24,128);
 for(let y=0;y<6;y++){draw('shop_left',-24,y*t,24,t);draw('shop_right',12*t,y*t,24,t);}
 const depth=[];
 for(const o of SHOP_LAYOUT.objects){const v=o.visual,px=(o.x+o.w/2)*t-v.anchorX*k,py=o.h?(o.y+o.h)*t-v.anchorY*k:-128+(128-v.height*k)/2;
  const fn=()=>{ctx.save();if(o.flipX){ctx.translate(px+v.width*k,py);ctx.scale(-1,1);draw('shop_'+o.id,0,0,v.width*k,v.height*k);}else draw('shop_'+o.id,px,py,v.width*k,v.height*k);ctx.restore();};
  if(o.h)depth.push({y:(o.y+o.h)*t,x:o.x,fn});else fn();
 }
 depth.push({y:SHOP_ZINA.y*t+40,x:SHOP_ZINA.x,fn:()=>draw('zina_down',SHOP_ZINA.x*t,SHOP_ZINA.y*t+40-84,64,96)});
 if(player)depth.push({y:player.y*t+40,x:player.x,fn:()=>drawPlayer(ctx,player,assets)});
 depth.sort((a,b)=>a.y-b.y||a.x-b.x);for(const d of depth)d.fn();
 for(let x=0;x<12;x++)draw(x===5||x===6?'shop_door':'shop_bottom',x*t,6*t,t,32);
 ctx.fillStyle='#3c3029';ctx.fillRect(-24,6*t,24,32);ctx.fillRect(12*t,6*t,24,32);
 ctx.restore();return SHOP_ROOM.w*SHOP_ROOM.h;
}
