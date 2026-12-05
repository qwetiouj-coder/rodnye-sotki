import {LOCATIONS,LANDMARKS} from '../config/locations.js';
export function locationAt(x,y){return LOCATIONS.find(l=>x>=l.x&&y>=l.y&&x<l.x+l.w&&y<l.y+l.h)||null;}
export function locationById(id){return LOCATIONS.find(l=>l.id===id)||null;}
export function isLocationOpen(state,id){const l=locationById(id);return !!l&&(l.type==='expansion'?l.order<=state.unlockedExpansion:state.openLocations.includes(id));}
export function landmarkAt(x,y,includeBuildings=true){return LANDMARKS.find(l=>(includeBuildings||!['home','well','barn'].includes(l.id))&&x>=l.x&&y>=l.y&&x<l.x+(l.w||1)&&y<l.y+(l.h||1))||null;}
