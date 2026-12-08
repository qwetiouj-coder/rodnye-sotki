import {WEATHER_TYPES,weatherAt,weatherHash} from '../systems/WeatherSystem.js';
// Screen-space pixel flakes; fixed population, deterministic motion and no particle allocations.
export function drawSnowAir(ctx,state,w,h,ms){
 if(!['farm','village_01'].includes(state.activeLocation)||w<=0||h<=0)return;
 const type=weatherAt(state),mode=WEATHER_TYPES[type];if(!mode.flakes)return;
 const sec=ms/1000,wrap=(v,n)=>(v%n+n)%n,storm=type==='blizzard';
 ctx.save();
 // Distant whiteout fades the background, not the HUD; the camera remains unchanged.
 if(mode.haze){ctx.fillStyle='#cedce8';ctx.globalAlpha=mode.haze*(storm?1+.13*Math.sin(sec*1.1):1);ctx.fillRect(0,0,w,h);}
 for(let layer=0;layer<2;layer++){
  const start=layer===0?0:Math.floor(mode.flakes*.66),end=layer===0?Math.floor(mode.flakes*.66):mode.flakes;
  ctx.fillStyle=layer===0?'#d7e5ef':'#f1f5f6';
  ctx.globalAlpha=layer===0?(storm?.47:.58):(storm?.79:.88);
  for(let i=start;i<end;i++){
   const k=layer===0?.73:1.16,r=weatherHash(i+7601),speed=mode.speed*k*(.65+.70*r),wind=mode.wind*k*(.65+.70*weatherHash(i+161));
   const phase=weatherHash(i+991)*Math.PI*2,sway=storm?22:14;
   const x=wrap(weatherHash(i+5021)*(w+96)+sec*wind+Math.sin(sec*(storm?2.3:1.2)+phase)*sway+(storm?Math.sin(sec*.7)*42:0),w+96)-48;
   const y=wrap(weatherHash(i+6047)*(h+80)+sec*speed,h+80)-40;
   const px=Math.round(x/2)*2,py=Math.round(y/2)*2,size=layer===0?2:r>.72?4:3;
   ctx.fillRect(px,py,size,size);
   if(storm&&layer===1&&r>.42){ctx.fillRect(px-6,py-2,4,2);ctx.fillRect(px-10,py-4,2,2);}
  }
 }
 ctx.restore();
}
