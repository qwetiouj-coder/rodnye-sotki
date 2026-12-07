// ART-PATH: fixed, walkable protected routes; no farming or building.
// N=1, E=2, S=4, W=8. Atlas slots 0..8: wide area; 9..23: masks 1..15.
import {CONFIG} from './game.js';
import {estateCells} from './estate.js';
export const FARM_PATH=Object.freeze(estateCells('p'));
const farmPathKeys=new Set(FARM_PATH.map(({x,y})=>x+','+y));
export function westForestPathAt(x,y){return y===10&&x>=0&&x<7;}
export function forestPathAt(x,y){return y===10&&x>=8&&x<40;}
export function farmPathAt(x,y){return farmPathKeys.has(x+','+y);}
export function farmPathMask(x,y,has=farmPathAt){return (has(x,y-1)?1:0)|(has(x+1,y)?2:0)|(has(x,y+1)?4:0)|(has(x-1,y)?8:0);}
export function farmPathSlot(mask){return mask>=1&&mask<=15&&Number.isInteger(mask)?mask+8:null;}
export function drawFarmPath(ctx,assets,season,q,px,py,t){
 const forest=q.location==='forest_01',has=forest?forestPathAt:farmPathAt;
 if(q.pond||q.object||q.soil==='tilled'||!has(q.x,q.y))return false;
 // Keep the road open-ended visually at the two matching map borders.
 const connected=(x,y)=>has(x,y)||(forest?y===10&&x===40:(x===-1&&y===13)||(x===CONFIG.farmWidth&&y===16)||(y===CONFIG.farmHeight&&x===20));
 const slot=farmPathSlot(farmPathMask(q.x,q.y,connected)),img=assets.images?.get('path_'+season+'_atlas');
 if(slot===null||!img)return false;
 ctx.drawImage(img,(slot%8)*32,Math.floor(slot/8)*32,32,32,px,py,t,t);
 return true;
}
