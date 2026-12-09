import {drawNewCrop,drawFarmItem,hasFarmItemArt} from './NewCropArt.js';
import {renderShopRoom} from './ShopRenderer.js';
import {VILLAGE_AREA,VILLAGE_GATE_Y,VILLAGE_OBJECTS,VILLAGE_OBJECT_MAP,VILLAGE_LAYOUT,villageTerrain,villageTileAt} from '../config/village.js';
import {ESTATE_HILL_SLOTS} from '../config/estate.js';
import {farmPathSlot,farmPathMask} from '../config/paths.js';
import {drawIrrigation,drawSprinklerSpray,poweredIrrigation} from '../systems/IrrigationSystem.js';
import {drawEstateHill} from '../config/estate.js';
import {FOREST_AREA} from '../config/locations.js';
import {forestTileAt} from '../systems/ForestSystem.js';
import {checkFencePlacement} from '../systems/BuildSystem.js';
import {builtFenceAt} from '../config/fence.js';
import {drawConnectedBuiltFence} from './BuiltFenceRenderer.js';
import {drawPlayer} from './PlayerRenderer.js';
import {drawSoilTile} from './SoilRenderer.js';
import {CROPS,cropFrame} from '../config/crops.js';
import {calendarAt} from '../systems/CalendarSystem.js';
import {CONFIG} from '../config/game.js';
import {SNOWDRIFT_SIZES,snowdriftHits} from '../systems/SnowdriftSystem.js';
import {drawSnowAir} from './SnowRenderer.js';
import {drawRainSplashes,drawRainAir} from './RainRenderer.js';
import {renderHomeRoom} from './HomeRenderer.js';
import {renderBarnRoom} from './BarnRenderer.js';
import {LANDMARKS} from '../config/locations.js';
import {tileAt} from '../systems/WorldSystem.js';
import {treeArt,treeHits} from '../systems/TreeSystem.js';
import {dropPose} from '../systems/DropSystem.js';
import {drawFarmPath} from '../config/paths.js';
import {winterGroundVariant} from '../config/winter-ground.js';
const TREE_DRAW_SCALE=3; // 64×96 source, 192×288 world; fixed anchor (32,86).
const palettes={spring:'#8eaf58',summer:'#829f4b',autumn:'#858474',winter:'#a3adb5'};
function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}

function treeSprite(ctx,assets,o,season,x,y){const a=treeArt(o,season),img=assets.images?.get(a.id);if(a.frame!==undefined&&img){ctx.drawImage(img,a.frame*64,0,64,96,x,y,64*TREE_DRAW_SCALE,96*TREE_DRAW_SCALE);}else if(a.frame===undefined)sprite(ctx,assets,a.id,x,y,64*TREE_DRAW_SCALE,96*TREE_DRAW_SCALE);}
function sprite(ctx,assets,id,x,y,w,h,fallback){if(!assets.draw(ctx,id,x,y,w,h)&&fallback)rect(ctx,x,y,w,h,fallback);}
export function render(ctx,camera,state,grid,assets,player){if(state.activeLocation==='shop_interior')return renderShopRoom(ctx,camera,state,grid,assets,player);if(state.activeLocation==='village_01')return renderVillage(ctx,camera,state,grid,assets,player);if(state.activeLocation==='barn')return renderBarnRoom(ctx,camera,state,grid,assets,player);if(['home','cellar'].includes(state.activeLocation))return renderHomeRoom(ctx,camera,state,grid,assets,player);const {w,h,zoom}=camera,t=CONFIG.tile,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom;const x0=Math.floor(left/t),y0=Math.floor(top/t),x1=Math.ceil((left+w/zoom)/t),y1=Math.ceil((top+h/zoom)/t),season=calendarAt(state.day).season;
 rect(ctx,0,0,w,h,'#35463a');ctx.save();ctx.imageSmoothingEnabled=false;
 // Align camera transform to physical pixels to avoid seams at noninteger zoom.
 const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);
 const forest=state.activeLocation==='forest_01',mapWidth=forest?FOREST_AREA.w:CONFIG.farmWidth,mapHeight=forest?FOREST_AREA.h:CONFIG.farmHeight;
 const tiles=[],depth=[],irrigationNow=performance.now(),irrigationPower=forest?new Set():poweredIrrigation(state);
 for(let y=Math.max(0,y0-1);y<Math.min(mapHeight,y1+(forest?8:5));y++)for(let x=Math.max(0,x0-2);x<Math.min(mapWidth,x1+4);x++){
  const q=forest?forestTileAt(x,y,state):tileAt(state,x,y);if(!q)continue;tiles.push(q);const px=x*t,py=y*t;rect(ctx,px,py,t+.5,t+.5,palettes[season]);
  sprite(ctx,assets,q.terrain==='dirt'?`dirt_0${q.variant%2+1}`:`grass_${season}_0${(season==='winter'?winterGroundVariant(x,y):q.variant)+1}`,px,py,t+.8,t+.8);
  if(!forest&&q.terrain==='hill')drawEstateHill(ctx,assets,season,x,y,px,py,t);
  if(q.pond){const img=assets.images?.get(season==='summer'?'pond_atlas_01':'pond_'+season+'_atlas')||assets.images?.get('pond_atlas_01');if(img)ctx.drawImage(img,q.pond.col*32,q.pond.row*32,32,32,px,py,t,t);}
  const pathDrawn=drawFarmPath(ctx,assets,season,q,px,py,t);
  if(q.soil==='tilled')drawSoilTile(ctx,assets,state,q,px,py,t);
  if(q.decoration&&!q.object&&!pathDrawn&&q.soil!=='tilled')sprite(ctx,assets,`decor_${season}_0${q.decoration}`,px,py,t,t);
  if(!forest&&state.irrigation?.[x+','+y])drawIrrigation(ctx,assets,state,x,y,t,irrigationPower,irrigationNow);
  if(grid){ctx.strokeStyle='#31432e55';ctx.lineWidth=1/zoom;ctx.strokeRect(px,py,t,t);}
  if(q.crop){const c=q.crop,d=CROPS[c.type],frame=cropFrame(c,q.watered);depth.push({y:py+52,x:px,draw:()=>{const img=assets.images?.get(`${c.type}_growth_6x32`);if(img)ctx.drawImage(img,frame*32,0,32,32,px,py,t,t);else drawNewCrop(ctx,c,px,py,t);if(!c.rotten&&c.growthDays>=d.days){rect(ctx,px+50,py+5,9,9,'#614a36');rect(ctx,px+52,py+7,5,5,'#ffdb75');}}});}
  const o=q.object;if(!o)continue;
  if(o.type==='tree')depth.push({y:py+38,x:px,draw:()=>{
   const angle=player?.effects?.shakeAngle(x,y)||0;
   if(!angle){treeSprite(ctx,assets,o,season,px+32-32*TREE_DRAW_SCALE,py+38-86*TREE_DRAW_SCALE);return;}
   ctx.save();ctx.translate(px+32,py+38);ctx.rotate(angle);treeSprite(ctx,assets,o,season,-32*TREE_DRAW_SCALE,-86*TREE_DRAW_SCALE);ctx.restore();
  }});
  else if(o.type==='protectedTree')depth.push({y:py+38,x:px,draw:()=>sprite(ctx,assets,'tree_protected_'+season+'_'+o.variant,px+32-48*3,py+38-134*3,96*3,144*3)});
  else if(o.type==='rock')depth.push({y:py+52,x:px,draw:()=>{const size=o.variant===1?88:t; sprite(ctx,assets,`rock_0${o.variant}`,px+(t-size)/2,py+54-size*27/32,size,size);}});
  else if(o.type==='fence')depth.push({y:py+52,x:px,draw:()=>{const img=assets.images?.get('environment_fence_2x40');if(img)ctx.drawImage(img,o.environmentFrame*48,0,48,48,px-16,py-36,96,96);}});
  else if(o.type==='builtFence')depth.push({y:py+52,x:px,draw:()=>drawConnectedBuiltFence(ctx,assets,x,y,(xx,yy)=>builtFenceAt(state,xx,yy))});
  else if(o.type==='shipping')depth.push({y:py+54,x:px,draw:()=>sprite(ctx,assets,'shipping_01',px,py,t,t)});
 }
 const rainNow=performance.now();drawRainSplashes(ctx,state,assets,tiles,t,rainNow);
 // Each drift is rendered once, including anchors just outside the viewport.
 const driftArt=assets.images?.get('snowdrift_growth_6x96');if(!forest&&driftArt)for(const d of state.snowdrifts||[]){const [dw,dh]=SNOWDRIFT_SIZES[d.stage-1];if(d.x+dw<x0-2||d.x>x1+2||d.y+dh<y0-2||d.y>y1+2)continue;depth.push({y:(d.y+dh)*t,x:d.x*t,draw:()=>ctx.drawImage(driftArt,(d.stage-1)*96,0,96,96,(d.x+(dw-3)/2)*t,(d.y+dh-3)*t,3*t,3*t)});}
 // Large buildings must render even when their bottom-right tile is outside the viewport.
 for(const l of LANDMARKS.filter(l=>!forest&&l.type==='house')){const bx=l.x*t,by=l.y*t,base=by+l.h*t-10;const winter=season==='winter',scale=winter?4:2,sw=winter?96:192,sh=winter?96:160,ax=sw/2,ay=winter?87:150;depth.push({y:base,x:bx,draw:()=>sprite(ctx,assets,`house_${season}`,bx+l.w*t/2-ax*scale,base-ay*scale,sw*scale,sh*scale)});}
 for(const l of LANDMARKS.filter(l=>!forest&&l.type==='barn')){const bx=l.x*t,by=l.y*t;depth.push({y:by+l.h*t,x:bx,draw:()=>sprite(ctx,assets,season==='winter'?'barn_winter_01':'barn_01',bx,by,l.w*t,l.h*t)});}
 for(const l of LANDMARKS.filter(l=>!forest&&l.type==='well')){const bx=l.x*t,by=l.y*t,base=by+l.h*t-10;depth.push({y:base,x:bx,draw:()=>sprite(ctx,assets,season==='winter'?'well_winter_01':'well_01',bx-8,base-148,144,160)});}
 // Falling trees reuse the approved seasonal sprite, pivoting at the trunk.
 for(const f of player?.falls||[]){const px=f.x*t+32,py=f.y*t+38;depth.push({y:py,x:px,draw:()=>{
  const progress=Math.min(1,f.time/.72),angle=f.side*Math.PI/2*progress*progress;
  ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.globalAlpha=f.time<=.72?1:Math.max(0,1-(f.time-.72)/.28);
  treeSprite(ctx,assets,f,f.season,-32*TREE_DRAW_SCALE,-86*TREE_DRAW_SCALE);ctx.restore();
 }});}
 const lootNow=performance.now();
 for(const d of (forest?state.forestDrops:state.drops)||[]){if(d.x<x0-1||d.x>x1+1||d.y<y0-1||d.y>y1+1)continue;const px=d.x*t,py=d.y*t;depth.push({y:py+50,x:px,draw:()=>{
  const poses=Array.from({length:Math.min(3,d.count)},(_,i)=>dropPose(d,i,lootNow)).sort((a,b)=>a.y-b.y);
  ctx.save();ctx.fillStyle='#25201966';for(const p of poses){ctx.beginPath();ctx.ellipse(px+32+p.x,py+44+p.y,8,3,0,0,Math.PI*2);ctx.fill();}ctx.restore();
  for(const p of poses)sprite(ctx,assets,'icon_'+d.id,Math.round(px+18+p.x),Math.round(py+16+p.y-p.lift),28,28);
 }});}
 if(player)depth.push({y:player.y*t+40,x:player.x*t,draw:()=>drawPlayer(ctx,player,assets)});
 depth.sort((a,b)=>a.y-b.y||a.x-b.x);for(const q of depth)q.draw();
 // Water is an overlay: render after terrain and crops, including centers just outside the viewport.
 if(!forest)for(const key of irrigationPower){const [x,y]=key.split(',').map(Number);if(x<x0-2||x>x1+2||y<y0-2||y>y1+2)continue;drawSprinklerSpray(ctx,assets,state,x,y,t,irrigationPower,irrigationNow);}

 if(player?.effects?.particles.length){ctx.save();for(const p of player.effects.particles){ctx.globalAlpha=Math.min(1,(1-p.age/p.life)*2);rect(ctx,Math.round(p.x/2)*2,Math.round(p.y/2)*2,p.size,p.size,p.color);}ctx.restore();}
 const s=state.selectedTile;if(s){if(s.object&&s.hits){const max=s.object.type==='tree'?treeHits(s.object):s.object.type==='snowdrift'?snowdriftHits(s.object):4;rect(ctx,s.x*t+12,s.y*t+5,40,5,'#433c32');rect(ctx,s.x*t+12,s.y*t+5,40*(max-s.hits)/max,5,'#e8d991');}const building=!forest&&['buildFence','buildFenceSection'].includes(state.selectedTool),allowed=building&&checkFencePlacement(state,s.x,s.y).ok;if(building&&!s.object){ctx.save();ctx.globalAlpha=.48;drawConnectedBuiltFence(ctx,assets,s.x,s.y,(xx,yy)=>builtFenceAt(state,xx,yy));ctx.restore();}ctx.strokeStyle=building?(allowed?'#8deb78':'#ff7970'):s.open?'#fff0ad':'#ffb0a0';ctx.lineWidth=2/zoom;const x=s.x*t+3,y=s.y*t+3,r=t-6,n=12;ctx.beginPath();for(const [a,b,dx,dy] of [[x,y,1,1],[x+r,y,-1,1],[x,y+r,1,-1],[x+r,y+r,-1,-1]]){ctx.moveTo(a+dx*n,b);ctx.lineTo(a,b);ctx.lineTo(a,b+dy*n);}ctx.stroke();}
 if(player?.lootPopups?.length){ctx.save();ctx.font='bold 16px system-ui';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#352519';ctx.fillStyle='#fff0c4';for(const [i,n] of player.lootPopups.entries()){const x=player.x*t+32,y=player.y*t-55-n.age*18-i*22;ctx.globalAlpha=Math.min(1,(1.8-n.age)*3);if(hasFarmItemArt(n.id))drawFarmItem(ctx,n.id,x-24,y-12,24);else sprite(ctx,assets,'icon_'+n.id,x-24,y-12,24,24);ctx.strokeText('+'+n.count,x+3,y);ctx.fillText('+'+n.count,x+3,y);}ctx.restore();}
 ctx.restore();drawRainAir(ctx,state,w,h,rainNow);drawSnowAir(ctx,state,w,h,rainNow);return tiles.length;}

function villageHillMask(x,y){const h=(a,b)=>villageTerrain(a,b)==='hill',n=h(x,y-1),e=h(x+1,y),s=h(x,y+1),w=h(x-1,y);return (n?1:0)|(n&&e&&h(x+1,y-1)?2:0)|(e?4:0)|(e&&s&&h(x+1,y+1)?8:0)|(s?16:0)|(s&&w&&h(x-1,y+1)?32:0)|(w?64:0)|(w&&n&&h(x-1,y-1)?128:0);}
function villagePathAt(x,y){const q=villageTerrain(x,y);return q==='path'||q?.startsWith('road_')||(x===-1&&y===VILLAGE_GATE_Y);}
function drawVillageFence(ctx,assets,o){const im=assets.images.get(o.id==='fence_green'?'village_fence_green_atlas':'fence_atlas_01');if(!im)return;const x=o.x*64,y=o.y*64,has=(a,b)=>VILLAGE_OBJECT_MAP.get(a+','+b)?.id===o.id,n=has(o.x,o.y-1),e=has(o.x+1,o.y),s=has(o.x,o.y+1),w=has(o.x-1,o.y);const part=(sx,sy,sw,sh,dx,dy,dw,dh)=>ctx.drawImage(im,sx,sy,sw,sh,x+dx,y+dy,dw,dh);if(!n&&!e&&!s&&!w){part(40,40,40,40,-8,-20,80,80);return}if(n)part(13,42,14,34,18,-16,28,68);if(s)part(13,42,14,34,18,16,28,68);if(w)part(44,16,16,20,0,12,32,40);if(e)part(60,16,16,20,32,12,32,40);if(w||e)part(56,16,8,20,24,12,16,40);}
function drawVillageObject(ctx,assets,o,season){
 if(o.id==='fence'||o.id==='fence_green'){drawVillageFence(ctx,assets,o);return;}
 const t=CONFIG.tile,v=VILLAGE_LAYOUT.buildingVisuals[o.id];if(v){const f=t/32*(o.id.startsWith('house')?.8:1),key=o.id==='house'?'house_'+season:o.id==='barn'?(season==='winter'?'barn_winter_01':'barn_01'):o.id==='well'?(season==='winter'?'well_winter_01':'well_01'):'village_'+o.id;sprite(ctx,assets,key,Math.round((o.x+o.w/2)*t-v.anchorX*f),Math.round((o.y+o.h)*t-v.anchorY*f),Math.round(v.width*f),Math.round(v.height*f));return;}
 const k={tree:1,birch:1,spruce:2,pine:4}[o.id];if(k){treeSprite(ctx,assets,{type:'tree',variant:k,age:28},season,o.x*t+32-32*TREE_DRAW_SCALE,o.y*t+38-86*TREE_DRAW_SCALE);return;}
 if(o.id==='rock'||o.id==='decor')sprite(ctx,assets,o.id==='rock'?'rock_01':'decor_'+season+'_01',o.x*t,o.y*t,t,t);
}
function renderVillage(ctx,camera,state,grid,assets,player){const {w,h,zoom}=camera,t=CONFIG.tile,left=camera.x-w/2/zoom,top=camera.y-h/2/zoom,season=calendarAt(state.day).season,x0=Math.max(0,Math.floor(left/t)-1),y0=Math.max(0,Math.floor(top/t)-1),x1=Math.min(VILLAGE_AREA.w,Math.ceil((left+w/zoom)/t)+1),y1=Math.min(VILLAGE_AREA.h,Math.ceil((top+h/zoom)/t)+1);
 rect(ctx,0,0,w,h,'#35463a');ctx.save();ctx.imageSmoothingEnabled=false;const transform=ctx.getTransform();ctx.translate(Math.round(-left*zoom*transform.a)/transform.a,Math.round(-top*zoom*transform.d)/transform.d);ctx.scale(zoom,zoom);const tiles=[],depth=[];
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const q=villageTileAt(x,y),px=x*t,py=y*t;tiles.push(q);rect(ctx,px,py,t+.5,t+.5,palettes[season]);sprite(ctx,assets,q.terrain==='dirt'?'dirt_0'+(q.variant%2+1):'grass_'+season+'_0'+((season==='winter'?winterGroundVariant(x,y):q.variant)+1),px,py,t+.8,t+.8);
 if(q.terrain==='hill'){const slot=ESTATE_HILL_SLOTS[villageHillMask(x,y)],im=assets.images.get('estate_hill_'+season);if(im&&slot!==undefined)ctx.drawImage(im,(slot%8)*32,Math.floor(slot/8)*32,32,32,px,py,t,t);}
 else if(q.terrain?.startsWith('road_')){const [,r,c]=q.terrain.split('_').map(Number),im=assets.images.get('village_road_'+season);if(im)ctx.drawImage(im,(c%4)*32,r*32,32,32,px,py,t,t);}
 else if(q.terrain==='path'){const slot=farmPathSlot(farmPathMask(x,y,villagePathAt)),im=assets.images.get('path_'+season+'_atlas');if(im&&slot!==null)ctx.drawImage(im,(slot%8)*32,Math.floor(slot/8)*32,32,32,px,py,t,t);else if(im)ctx.drawImage(im,32,0,32,32,px,py,t,t);}
 if(grid){ctx.strokeStyle='#31432e55';ctx.lineWidth=1/zoom;ctx.strokeRect(px,py,t,t);}}
 const ms=performance.now();drawRainSplashes(ctx,state,assets,tiles,t,ms);
 for(const o of VILLAGE_OBJECTS){if(o.x+o.w<x0-4||o.x>x1+4||o.y+o.h<y0-2||o.y>y1+7)continue;const base=o.id.includes('fence')?o.y*t+52:(o.y+o.h)*t;depth.push({y:base,x:o.x*t,draw:()=>drawVillageObject(ctx,assets,o,season)});}
 if(player)depth.push({y:player.y*t+40,x:player.x*t,draw:()=>drawPlayer(ctx,player,assets)});depth.sort((a,b)=>a.y-b.y||a.x-b.x);for(const d of depth)d.draw();ctx.restore();drawRainAir(ctx,state,w,h,ms);drawSnowAir(ctx,state,w,h,ms);return tiles.length;}
