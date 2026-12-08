import {WEATHER_TYPES,weatherAt,weatherHash} from '../systems/WeatherSystem.js';
const splashFrameMs=75,splashCycle=1300;
export function rainSplashFrame(ms,seed){const phase=((ms+weatherHash(seed)*splashCycle)%splashCycle+splashCycle)%splashCycle;return phase<6*splashFrameMs?Math.floor(phase/splashFrameMs):-1;}
export function rainSplashAllowed(tile){return !!tile?.open&&!tile.object&&!tile.landmark&&tile.terrain!=='water';}
// World-space splashes drawn before buildings, trees and characters, anchored to the ground.
export function drawRainSplashes(ctx,state,assets,tiles,t,ms){
 const mode=WEATHER_TYPES[weatherAt(state)],img=assets.images?.get('rain_splash_6x16');
 if(!mode.splash||!img||!['farm','village_01'].includes(state.activeLocation))return;
 ctx.save();ctx.globalAlpha=.76;
 for(const q of tiles){if(!rainSplashAllowed(q))continue;for(let i=0;i<2;i++){
  const seed=(q.x+1)*73856093^(q.y+1)*19349663^i*83492791;
  if(weatherHash(seed+17)>=mode.splash)continue;
  const frame=rainSplashFrame(ms,seed);if(frame<0)continue;
  const x=q.x*t+12+weatherHash(seed+31)*(t-24),y=q.y*t+12+weatherHash(seed+73)*(t-24);
  ctx.drawImage(img,frame*16,0,16,16,Math.round(x-16),Math.round(y-23),32,32);
 }}
 ctx.restore();
}
// Screen-space falling drops; bounded count, no allocations or timers per particle.
export function drawRainAir(ctx,state,w,h,ms){
 if(!['farm','village_01'].includes(state.activeLocation))return;
 const type=weatherAt(state),mode=WEATHER_TYPES[type];if(!mode.drops)return;
 ctx.save();ctx.lineWidth=type==='drizzle'?1.25:1.75;ctx.strokeStyle=type==='drizzle'?'rgba(181,208,225,.46)':'rgba(181,208,225,.58)';ctx.beginPath();
 const sec=ms/1000,len=type==='drizzle'?11:type==='rain'?19:25,wrap=(v,n)=>(v%n+n)%n;
 for(let i=0;i<mode.drops;i++){const speed=mode.speed*(.75+.5*weatherHash(i+1009)),wind=mode.wind*(.8+.4*weatherHash(i+303));const x=wrap(weatherHash(i+59)*(w+80)+sec*wind,w+80)-40,y=wrap(weatherHash(i+67)*(h+70)+sec*speed,h+70)-35;
 ctx.moveTo(Math.round(x),Math.round(y));ctx.lineTo(Math.round(x+len*wind/speed),Math.round(y+len));}
 ctx.stroke();
 // One gentle lightning pulse at a time; no repeated strobing.
 if(type==='thunderstorm'){const phase=ms%14000;if(phase<320){ctx.fillStyle=`rgba(210,222,244,${.16*Math.sin(Math.PI*phase/320)})`;ctx.fillRect(0,0,w,h);}}
 ctx.restore();
}
