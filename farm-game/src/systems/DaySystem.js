import {waterIrrigation} from './IrrigationSystem.js';
import {SNOWDRIFTS_ENABLED,advanceSnowdrifts} from './SnowdriftSystem.js';
import {consumeStoveTime} from './StoveSystem.js';
import {advanceTrees} from './TreeSystem.js';
import {restPlayer} from './EnergySystem.js';
import {advanceCrops} from './FarmingSystem.js';
import {settleShipping} from './ShippingSystem.js';
import {DAY_MS,DAY_START_MS,SLEEP_MS} from '../config/time-water.js';
import {calendarAt} from './CalendarSystem.js';
export function advanceCalendarDay(state){waterIrrigation(state);const result=advanceCrops(state,state.day+1);const trees=advanceTrees(state,state.day+1);const payout=settleShipping(state);if(SNOWDRIFTS_ENABLED)advanceSnowdrifts(state,state.day+1);state.day++;waterIrrigation(state);return {...result,...trees,payout,day:state.day};}
// Explicit legacy/DEV advance: next morning, with rest. Midnight never restores energy.
export function finishDay(state){consumeStoveTime(state,DAY_MS-state.dayClockMs+DAY_START_MS);const report=advanceCalendarDay(state);state.dayClockMs=DAY_START_MS;restPlayer(state);return report;}
export function sleepSevenHours(state){consumeStoveTime(state,SLEEP_MS);state.dayClockMs+=SLEEP_MS;let report={grown:0,ripe:0,rotten:0,payout:0,day:state.day};if(state.dayClockMs>=DAY_MS){state.dayClockMs-=DAY_MS;report=advanceCalendarDay(state);}restPlayer(state);return report;}
export function tickClock(state,elapsedMs){if(!Number.isFinite(elapsedMs)||elapsedMs<0)return false;consumeStoveTime(state,elapsedMs);state.awakeMs=Math.min(DAY_MS,state.awakeMs+elapsedMs);state.dayClockMs+=elapsedMs;let changed=false;while(state.dayClockMs>=DAY_MS){state.dayClockMs-=DAY_MS;advanceCalendarDay(state);changed=true;}return changed;}
export function clockLabel(state){const m=Math.min(1439,Math.floor(state.dayClockMs/DAY_MS*1440+1e-8));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
export const sunlight={spring:[6,19],summer:[4,22],autumn:[7,18],winter:[9,16]};
export function daylight(state){const [rise,set]=sunlight[calendarAt(state.day).season],hour=state.dayClockMs/DAY_MS*24;return Math.max(0,Math.min(1,hour-rise+0.5,set-hour+0.5));}
