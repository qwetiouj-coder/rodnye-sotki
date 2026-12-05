import {weatherCloud} from '../systems/WeatherSystem.js';
import {daylight} from '../systems/DaySystem.js';
import {stoveBurning} from '../systems/StoveSystem.js';
export function interiorLight(state,room,ms=0){
 if(room==='cellar')return {ambient:.56,fire:false,open:false,strength:0,radius:0};
 const sun=daylight(state)*weatherCloud(state),ambient=.28+.38*sun;
 const fire=room==='home'&&stoveBurning(state),open=fire&&state.stoveOpen;
 return {ambient,fire,open,strength:fire?(open?.68:.22)*(1+.045*Math.sin(ms/110)+.025*Math.sin(ms/59)):0,radius:open?4.7:2.6};
}
// Shade the world-space room after furniture and the player. Warm glow is bounded to the room.
export function shadeInterior(ctx,state,room,t,w,h,ms=0){
 const l=interiorLight(state,room,ms),wall=['home','cellar'].includes(room)?3:1,x=-.30*t,y=-wall*t,ww=(w+.60)*t,hh=(h+wall+.30)*t;
 const darkness=1-l.ambient;
 if(!l.fire||typeof ctx.createRadialGradient!=='function'){ctx.fillStyle=`rgba(14,17,29,${darkness})`;ctx.fillRect(x,y,ww,hh);return;}
 const cx=4*t,cy=.35*t,rad=l.radius*t;
 const shade=ctx.createRadialGradient(cx,cy,0,cx,cy,rad);
 shade.addColorStop(0,`rgba(14,17,29,${Math.max(.03,darkness-l.strength)})`);shade.addColorStop(.42,`rgba(14,17,29,${Math.max(.03,darkness-l.strength*.60)})`);shade.addColorStop(1,`rgba(14,17,29,${darkness})`);
 ctx.fillStyle=shade;ctx.fillRect(x,y,ww,hh);
 const warm=ctx.createRadialGradient(cx,cy,0,cx,cy,rad);
 warm.addColorStop(0,`rgba(255,154,65,${l.open?.22:.08})`);warm.addColorStop(.45,`rgba(255,126,40,${l.open?.10:.03})`);warm.addColorStop(1,'rgba(255,126,40,0)');ctx.fillStyle=warm;ctx.fillRect(x,y,ww,hh);
}
