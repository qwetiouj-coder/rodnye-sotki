// ART-PATH: fixed, walkable decorative routes; no save or terrain mutation.
// N=1, E=2, S=4, W=8. Atlas slots 0..8: wide area; 9..23: masks 1..15.
const farmPathRoute=[];
const addFarmPathCell=(x,y)=>farmPathRoute.push(Object.freeze({x,y}));
for(let x=7;x<=10;x++){addFarmPathCell(x,7);addFarmPathCell(x,10);}
for(let y=8;y<=9;y++){addFarmPathCell(7,y);addFarmPathCell(10,y);}
for(const [x,y] of [[10,11],[11,11],[12,11]])addFarmPathCell(x,y);
for(let x=12;x<=16;x++)addFarmPathCell(x,10);
for(let x=16;x<=21;x++)addFarmPathCell(x,11);
for(let x=21;x<=25;x++)addFarmPathCell(x,12);
addFarmPathCell(25,13);addFarmPathCell(26,13);
for(let y=14;y<=18;y++)addFarmPathCell(26,y);
for(let x=20;x<=25;x++)addFarmPathCell(x,18);
export const FARM_PATH=Object.freeze(farmPathRoute);
const farmPathKeys=new Set(FARM_PATH.map(({x,y})=>x+','+y));
export function farmPathAt(x,y){return farmPathKeys.has(x+','+y);}
export function farmPathMask(x,y,has=farmPathAt){return (has(x,y-1)?1:0)|(has(x+1,y)?2:0)|(has(x,y+1)?4:0)|(has(x-1,y)?8:0);}
export function farmPathSlot(mask){return mask>=1&&mask<=15&&Number.isInteger(mask)?mask+8:null;}
export function drawFarmPath(ctx,assets,season,q,px,py,t){
 if(q.pond||q.object||q.soil==='tilled'||!farmPathAt(q.x,q.y))return false;
 const slot=farmPathSlot(farmPathMask(q.x,q.y)),img=assets.images?.get('path_'+season+'_atlas');
 if(slot===null||!img)return false;
 ctx.drawImage(img,(slot%8)*32,Math.floor(slot/8)*32,32,32,px,py,t,t);
 return true;
}
