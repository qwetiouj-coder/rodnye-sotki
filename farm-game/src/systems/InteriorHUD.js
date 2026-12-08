import {SHOP_ROOM} from '../config/shop.js';
import {HOME_ROOM,CELLAR_ROOM,BARN_ROOM} from '../config/locations.js';
// Hysteresis prevents flicker at the boundary. Keep camera and controls stationary.
export function hideInteriorHotbar(location,y,hidden=false){
 const room=location==='shop_interior'?SHOP_ROOM:location==='home'?HOME_ROOM:location==='cellar'?CELLAR_ROOM:location==='barn'?BARN_ROOM:null;
 return !!room&&Number.isFinite(y)&&y>=room.h-(hidden?1.40:1.05);
}
