import {SHOP_ROOM} from '../config/shop.js';
import {VILLAGE_AREA} from '../config/village.js';
import {FOREST_AREA} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {WORLD_BOUNDS,LOCATIONS,HOME_ROOM,BARN_ROOM} from '../config/locations.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const HOME_VIEW_BOUNDS=Object.freeze({...HOME_ROOM,minX:-.3,maxX:HOME_ROOM.w+.3,minY:-3,maxY:HOME_ROOM.h+.3});
const BARN_VIEW_BOUNDS=Object.freeze({...BARN_ROOM,minX:-.3,maxX:BARN_ROOM.w+.3,minY:-1,maxY:BARN_ROOM.h+.3});
export class CameraSystem{
 constructor(){this.w=CONFIG.width;this.h=CONFIG.height;this.reset();}
 get zoom(){return CONFIG.cameraZoom;}
 reset(){this.bounds=WORLD_BOUNDS;this.focus(LOCATIONS[0]);}
 focus(location){this.x=location.focus[0]*CONFIG.tile;this.y=location.focus[1]*CONFIG.tile;this.bound();}
 follow(player,locationId='farm'){this.bounds=locationId==='shop_interior'?SHOP_ROOM:['home','cellar'].includes(locationId)?HOME_VIEW_BOUNDS:locationId==='barn'?BARN_VIEW_BOUNDS:locationId==='forest_01'?FOREST_AREA:locationId==='village_01'?VILLAGE_AREA:WORLD_BOUNDS;this.x=(player.x+.5)*CONFIG.tile;this.y=(player.y+.5)*CONFIG.tile;this.bound();}
 resize(w,h){this.w=w;this.h=h;this.bound();}
 bound(){const t=CONFIG.tile,b=this.bounds||WORLD_BOUNDS,hx=this.w/2/this.zoom,hy=this.h/2/this.zoom;const l=b.minX*t,r=b.maxX*t,top=b.minY*t,bot=b.maxY*t;this.x=hx*2>=r-l?(l+r)/2:clamp(this.x,l+hx,r-hx);this.y=hy*2>=bot-top?(top+bot)/2:clamp(this.y,top+hy,bot-hy);}
 screenToWorld(x,y){return {x:this.x+(x-this.w/2)/this.zoom,y:this.y+(y-this.h/2)/this.zoom};}
}
