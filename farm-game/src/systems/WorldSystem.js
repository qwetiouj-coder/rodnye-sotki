import {snowdriftAt} from './SnowdriftSystem.js';
import {farmPathAt} from '../config/paths.js';
import {CONFIG} from '../config/game.js';
import {fenceAt,fenceSprite,builtFenceAt,environmentFenceFrame} from '../config/fence.js';
import {pondCell} from '../config/pond.js';
import {locationAt,isLocationOpen,landmarkAt} from './LocationSystem.js';
export function hash(x,y){x-=2;y-=4;let n=Math.imul(x+CONFIG.seed,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
// Generated lazily: 16x16 chunks are data coordinates, not player-visible lots.
export function tileAt(state,x,y,includeBuildings=true,includePond=true,includeFence=true,includeSnowdrifts=true,includePaths=true){if(!Number.isInteger(x)||!Number.isInteger(y))return null;const loc=locationAt(x,y);if(!loc)return null;const landmark=landmarkAt(x,y,includeBuildings),n=hash(x,y),open=isLocationOpen(state,loc.id);let terrain='grass',object=null,decoration=null;
 const pond=includePond?pondCell(x,y):null;if(pond){const k=pond.kind;return {x,y,location:loc.id,open,terrain:k==='~'?'water':k==='='?'pier':'pondBank',soil:'none',watered:false,crop:null,object:k==='~'?{type:'water'}:k==='#'?{type:'pondEdge'}:null,decoration:null,variant:n%4,landmark:null,pond};}
 if(includeFence&&fenceAt(x,y))return {x,y,location:loc.id,open,terrain:'grass',soil:'none',watered:false,crop:null,object:{type:'fence',sprite:fenceSprite(x,y),environmentFrame:environmentFenceFrame(x,y)},decoration:null,variant:n%4,landmark:null};
 // Paths are immutable walkable terrain. The legacy switch is only for save migration.
 if(includePaths&&farmPathAt(x,y)&&!landmark)return {x,y,location:loc.id,open,terrain:'path',soil:'none',watered:false,crop:null,object:null,decoration:null,variant:n%4,landmark:null};
 if(loc.type==='mine')terrain='stone';else if(loc.type==='village')terrain='dirt';else if(!landmark){const clear=loc.id==='farm'&&(x>=7&&x<=14&&y>=7&&y<=15);const r=n%1000;if(!clear){if(r<115)object={type:'tree',variant:1+(n>>>12)%3};else if(r<210)object={type:'rock',variant:1+(n>>>12)%3};else if(r<305)decoration=1+(n>>>12)%4;}else if(r<55)decoration=1+(n>>>12)%4;}
 if(landmark)object={type:landmark.type,landmarkId:landmark.id};
 const base={x,y,location:loc.id,open,terrain,soil:'none',watered:false,crop:null,object,decoration,variant:n%4,landmark};const q={...base,...state.tileOverrides[`${x},${y}`],x,y,location:loc.id,open,landmark};if(!q.object&&builtFenceAt(state,x,y)){q.object={type:'builtFence',sprite:fenceSprite(x,y,(xx,yy)=>builtFenceAt(state,xx,yy))};q.decoration=null;}const d=includeSnowdrifts&&!q.object?snowdriftAt(state,x,y):null;if(d){q.object={type:'snowdrift',stage:d.stage,anchorX:d.x,anchorY:d.y};q.hits=d.hits;}return q;}
// Shared placement guard for construction systems.
export function canBuildOnTile(state,x,y){const q=tileAt(state,x,y);return !!q?.open&&q.location==='farm'&&q.terrain==='grass'&&!farmPathAt(x,y)&&!q.landmark&&!q.pond&&!q.object&&!q.crop&&q.soil==='none';}
export function chunkAt(x,y){return {x:Math.floor(x/CONFIG.chunk),y:Math.floor(y/CONFIG.chunk)};}
