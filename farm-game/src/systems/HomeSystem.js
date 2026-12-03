import {HOME_DOOR} from '../config/locations.js';
import {tileAt} from './WorldSystem.js';
import {finishDay} from './DaySystem.js';
export function canSleep(state){const {x,y}=state.player;return [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].some(([dx,dy])=>tileAt(state,Math.round(x)+dx,Math.round(y)+dy)?.landmark?.id==='home');}
export function sleepAtHome(state){if(!canSleep(state))return null;const report=finishDay(state);state.player={...HOME_DOOR};state.selectedTile=null;return report;}
