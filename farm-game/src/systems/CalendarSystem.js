import {CONFIG} from '../config/game.js';
export function calendarAt(day){const n=Math.max(0,day-1),yearDays=4*CONFIG.seasonDays;return {year:Math.floor(n/yearDays)+1,season:['spring','summer','autumn','winter'][Math.floor(n%yearDays/CONFIG.seasonDays)],seasonDay:n%CONFIG.seasonDays+1};}
