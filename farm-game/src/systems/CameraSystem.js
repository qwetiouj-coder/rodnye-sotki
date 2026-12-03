import {CONFIG} from '../config/game.js';
import {WORLD_BOUNDS,LOCATIONS} from '../config/locations.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export class CameraSystem{
 constructor(){this.w=CONFIG.width;this.h=CONFIG.height;this.reset();}
 reset(){this.focus(LOCATIONS[0]);}
 focus(location){this.x=location.focus[0]*CONFIG.tile;this.y=location.focus[1]*CONFIG.tile;this.zoom=CONFIG.defaultZoom;this.bound();}
 resize(w,h){this.w=w;this.h=h;this.bound();}
 bound(){const t=CONFIG.tile,b=WORLD_BOUNDS,hx=this.w/2/this.zoom,hy=this.h/2/this.zoom;const l=b.minX*t,r=b.maxX*t,top=b.minY*t,bot=b.maxY*t;this.x=hx*2>=r-l?(l+r)/2:clamp(this.x,l+hx,r-hx);this.y=hy*2>=bot-top?(top+bot)/2:clamp(this.y,top+hy,bot-hy);}
 screenToWorld(x,y){return {x:this.x+(x-this.w/2)/this.zoom,y:this.y+(y-this.h/2)/this.zoom};}
 pan(dx,dy){this.x-=dx/this.zoom;this.y-=dy/this.zoom;this.bound();}
 zoomAt(z,x=this.w/2,y=this.h/2){const p=this.screenToWorld(x,y);this.zoom=clamp(z,CONFIG.minZoom,CONFIG.maxZoom);this.x=p.x-(x-this.w/2)/this.zoom;this.y=p.y-(y-this.h/2)/this.zoom;this.bound();}
}
