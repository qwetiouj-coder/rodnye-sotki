import {HOME_WINDOW} from '../config/locations.js';
import {DAY_MS} from '../config/time-water.js';
import {calendarAt} from '../systems/CalendarSystem.js';
import {sunlight} from '../systems/DaySystem.js';
import {weatherAt} from '../systems/WeatherSystem.js';
// Atlas: dawn, day, sunset, night / overcast, rain, thunder, snow.
export function windowFrame(state){
 const season=calendarAt(state.day).season,[rise,set]=sunlight[season],hour=state.dayClockMs/DAY_MS*24,weather=weatherAt(state);
 if(['flurries','snowfall','blizzard'].includes(weather))return 7;
 if(weather==='thunderstorm')return 6;
 if(weather==='rain')return 5;
 if(weather==='drizzle')return 4;
 if(hour<rise-.5||hour>set+.5)return 3;
 if(hour<rise+1)return 0;
 if(hour>set-1)return 2;
 return 1;
}
export function drawHomeWindow(ctx,assets,state,t){
 const img=assets.images?.get(HOME_WINDOW.sprite);if(!img)return;
 const frame=windowFrame(state);ctx.drawImage(img,frame%4*32,Math.floor(frame/4)*32,32,32,HOME_WINDOW.x*t,HOME_WINDOW.y*t,t,t);
}
