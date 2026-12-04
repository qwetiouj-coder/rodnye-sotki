import {calendarAt} from './CalendarSystem.js';
export const WEATHER_TYPES=Object.freeze({
 clear:{name:'Ясно',cloud:1,drops:0,splash:0,speed:0,wind:0},
 drizzle:{name:'Мелкий дождь',cloud:.87,drops:60,splash:.22,speed:310,wind:36},
 rain:{name:'Ливень',cloud:.71,drops:150,splash:.58,speed:510,wind:105},
 thunderstorm:{name:'Гроза',cloud:.52,drops:220,splash:.88,speed:670,wind:205},
 flurries:{name:'Лёгкий снег',cloud:.90,drops:0,splash:0,flakes:72,speed:42,wind:12,haze:0},
 snowfall:{name:'Снегопад',cloud:.76,drops:0,splash:0,flakes:180,speed:75,wind:36,haze:.035},
 blizzard:{name:'Метель',cloud:.56,drops:0,splash:0,flakes:300,speed:105,wind:280,haze:.18}
});
export function weatherHash(n){n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;}
export function weatherAt(state){
 const override=state.weatherOverride;
 if(override?.day===state.day&&Object.hasOwn(WEATHER_TYPES,override.type))return override.type;
 const season=calendarAt(state.day).season;
 if(state.day===1)return 'clear';
 const p=weatherHash(state.day+7919);
 if(season==='winter')return p<.35?'clear':p<.65?'flurries':p<.90?'snowfall':'blizzard';
 const limits=season==='autumn'?[.49,.77,.94]:season==='spring'?[.60,.84,.96]:[.73,.86,.94];
 return p<limits[0]?'clear':p<limits[1]?'drizzle':p<limits[2]?'rain':'thunderstorm';
}
export function forceWeather(state,type){if(type!==null&&!Object.hasOwn(WEATHER_TYPES,type))throw Error('Неизвестная погода');state.weatherOverride=type===null?null:{day:state.day,type};}
export function weatherCloud(state){return WEATHER_TYPES[weatherAt(state)].cloud;}
