import {tileAt} from './WorldSystem.js';
import {CONFIG} from '../config/game.js';
import {ESTATE_SPAWN,ESTATE_EXITS} from '../config/estate.js';
import {HOME_ENTRANCE,BARN_ENTRANCE,WELL_ACCESS} from '../config/locations.js';
import {calendarAt} from './CalendarSystem.js';
const irrigationDirs=[[0,-1],[1,0],[0,1],[-1,0]];
const irrigationKey=(x,y)=>x+','+y;
export const irrigationKinds=['hose','splitter','pump','sprinkler'];
export const SPRINKLER_RADIUS=2;
export const SPRINKLER_FRAME_MS=130;
export function sprinklerSprayFrame(now,x,y){return Math.floor((now+(x*37+y*53)%780)/SPRINKLER_FRAME_MS)%6;}
const irrigationReserved=[ESTATE_SPAWN,...ESTATE_EXITS,HOME_ENTRANCE,BARN_ENTRANCE,WELL_ACCESS];
const irrigationFailure=message=>({ok:false,message});
function irrigationPorts(n){return n.kind==='pump'||n.kind==='sprinkler'?1<<n.dir:15;}
function irrigationMaskFor(s,x,y,n){if(!n)return 0;let m=0;for(let i=0;i<4;i++){const [dx,dy]=irrigationDirs[i],b=s.irrigation?.[irrigationKey(x+dx,y+dy)];if(b&&(irrigationPorts(n)&(1<<i))&&(irrigationPorts(b)&(1<<((i+2)%4))))m|=1<<i;}return m;}
export function irrigationMask(s,x,y){return irrigationMaskFor(s,x,y,s.irrigation?.[irrigationKey(x,y)]);}
function irrigationDegree(m){let n=0;for(let i=0;i<4;i++)if(m&(1<<i))n++;return n;}
function irrigationSource(s,x,y){return irrigationDirs.some(([dx,dy])=>{const q=tileAt(s,x+dx,y+dy);return q?.landmark?.id==='well'||q?.terrain==='water';});}
function irrigationGround(s,x,y,kind){const q=tileAt(s,x,y);return !!q?.open&&!s.irrigation?.[irrigationKey(x,y)]&&(q.terrain==='grass'||(['hose','splitter'].includes(kind)&&q.terrain==='path')||(kind==='pump'&&q.pond?.kind==='b'))&&!q.object&&!q.crop&&q.soil==='none'&&!q.landmark&&!irrigationReserved.some(p=>p.x===x&&p.y===y)&&!s.drops?.some(p=>p.x===x&&p.y===y);}
// A new node changes degrees only at itself and its directly connected neighbors.
function irrigationPlacementLinks(s,x,y,n){const mask=irrigationMaskFor(s,x,y,n);if(n.kind==='hose'&&irrigationDegree(mask)>2)return false;for(let i=0;i<4;i++){if(!(mask&(1<<i)))continue;const [dx,dy]=irrigationDirs[i],nx=x+dx,ny=y+dy,b=s.irrigation[irrigationKey(nx,ny)];if(b.kind==='hose'&&irrigationDegree(irrigationMask(s,nx,ny))>=2)return false;}return true;}
function irrigationValidLinks(s){return Object.entries(s.irrigation||{}).every(([k,n])=>n.kind!=='hose'||irrigationDegree(irrigationMask(s,...k.split(',').map(Number)))<=2);}
export function checkIrrigation(s,kind,x,y,dir=0){if(s.activeLocation!=='farm'||!irrigationKinds.includes(kind)||!Number.isInteger(dir)||dir<0||dir>3||!irrigationGround(s,x,y,kind))return irrigationFailure('Нужна свободная трава');if(kind==='pump'&&!irrigationSource(s,x,y))return irrigationFailure('Насос ставится рядом с водой или колодцем');if(!(s.inventory?.[kind]>0))return irrigationFailure('Нет оборудования в рюкзаке');if(['pump','sprinkler'].includes(kind)&&Math.hypot(Math.max(0,Math.abs(s.player.x-x)-.5),Math.max(0,Math.abs(s.player.y-y)-.5))<.18)return irrigationFailure('Нельзя поставить под игроком');const n={kind,dir,on:false};if(!irrigationPlacementLinks(s,x,y,n))return irrigationFailure('Для ответвления нужен разветвитель');return {ok:true,message:'Установить'};}
export function placeIrrigation(s,kind,x,y,dir=0){const result=checkIrrigation(s,kind,x,y,dir);if(!result.ok)return result;s.irrigation??={};s.irrigation[irrigationKey(x,y)]={kind,dir,on:false};s.inventory[kind]--;return {ok:true,message:'Оборудование установлено'};}
export function removeIrrigation(s,x,y){if(s.activeLocation!=='farm'||!s.irrigation?.[irrigationKey(x,y)])return irrigationFailure('Здесь нет оборудования');const kind=s.irrigation[irrigationKey(x,y)].kind;if(s.inventory[kind]>=IRRIGATION_STOCK_LIMIT)return irrigationFailure('Стопка в рюкзаке заполнена');s.inventory[kind]++;delete s.irrigation[irrigationKey(x,y)];return {ok:true,message:'Оборудование убрано'};}
export function toggleIrrigationPump(s,x,y){const n=s.irrigation?.[irrigationKey(x,y)];if(s.activeLocation!=='farm'||n?.kind!=='pump')return irrigationFailure('Это не насос');n.on=!n.on;return {ok:true,message:n.on?'Насос включён':'Насос выключен'};}
export function poweredIrrigation(s){const powered=new Set(),queue=[];if(calendarAt(s.day).season==='winter')return powered;for(const [k,n] of Object.entries(s.irrigation||{})){if(n.kind==='pump'&&n.on&&irrigationSource(s,...k.split(',').map(Number))){powered.add(k);queue.push(k);}}for(let j=0;j<queue.length;j++){const k=queue[j],[x,y]=k.split(',').map(Number),n=s.irrigation[k];if(n.kind==='sprinkler')continue;const mask=irrigationMask(s,x,y);for(let i=0;i<4;i++){if(!(mask&(1<<i)))continue;const [dx,dy]=irrigationDirs[i],nk=irrigationKey(x+dx,y+dy),next=s.irrigation[nk];if(powered.has(nk)||next.kind==='pump')continue;powered.add(nk);queue.push(nk);}}return powered;}
export function waterIrrigation(s){let count=0;for(const k of poweredIrrigation(s)){if(s.irrigation[k].kind!=='sprinkler')continue;const [x,y]=k.split(',').map(Number);for(let dy=-SPRINKLER_RADIUS;dy<=SPRINKLER_RADIUS;dy++)for(let dx=-SPRINKLER_RADIUS;dx<=SPRINKLER_RADIUS;dx++){const p=s.tileOverrides[irrigationKey(x+dx,y+dy)];if((dx||dy)&&p?.soil==='tilled'&&!p.watered){p.watered=true;p.lastSoilActionDay=s.day;count++;}}}return count;}
export function validateIrrigation(s,raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>CONFIG.farmWidth*CONFIG.farmHeight)throw Error('Неверная система полива');const out={};for(const [k,n] of Object.entries(raw)){const [x,y]=k.split(',').map(Number);if(k!==irrigationKey(x,y)||!Number.isInteger(x)||!Number.isInteger(y)||!n||!irrigationKinds.includes(n.kind)||!Number.isInteger(n.dir)||n.dir<0||n.dir>3||typeof n.on!=='boolean'||(n.on&&n.kind!=='pump')||!irrigationGround(s,x,y,n.kind)||(n.kind==='pump'&&!irrigationSource(s,x,y)))throw Error('Неверное оборудование полива');out[k]={kind:n.kind,dir:n.dir,on:n.on};}if(!irrigationValidLinks({...s,irrigation:out}))throw Error('Неверное соединение шлангов');return out;}
export const IRRIGATION_STOCK_LIMIT=100000000;
export function validateIrrigationStock(s,raw){const initial={hose:40,splitter:6,pump:2,sprinkler:6},out={};if(raw!==undefined&&(!raw||typeof raw!=='object'||Array.isArray(raw)))throw Error('Неверный запас оборудования');for(const kind of irrigationKinds){const used=Object.values(s.irrigation).filter(n=>n.kind===kind).length,n=raw===undefined?initial[kind]-used:raw?.[kind];if(!Number.isSafeInteger(n)||n<0||n+used>1000000)throw Error('Неверный запас оборудования');out[kind]=n;}return out;}
export function irrigationSpriteSlot(s,x,y,powered){const n=s.irrigation?.[irrigationKey(x,y)];if(!n)return null;if(n.kind==='pump')return 16+n.dir;if(n.kind==='sprinkler')return 20+n.dir;return irrigationMask(s,x,y);}
export function drawIrrigation(ctx,assets,s,x,y,t,powered,now=0){
 const slot=irrigationSpriteSlot(s,x,y,powered),img=assets.images?.get('irrigation_atlas');if(slot===null||!img)return;
 const sx=(slot%8)*32,sy=Math.floor(slot/8)*32;
 const scale=s.irrigation[irrigationKey(x,y)].kind==='pump'&&powered.has(irrigationKey(x,y))?1+.03*Math.sin(now*Math.PI*2/800):1;
 const size=t*scale,offset=(t-size)/2;
 ctx.drawImage(img,sx,sy,32,32,x*t+offset,y*t+offset,size,size);
}
export function drawSprinklerSpray(ctx,assets,s,x,y,t,powered,now){
 if(s.irrigation?.[irrigationKey(x,y)]?.kind!=='sprinkler'||!powered.has(irrigationKey(x,y)))return;
 const img=assets.images?.get('sprinkler_spray_6x160');if(!img)return;
 const frame=sprinklerSprayFrame(now,x,y);
 ctx.save();ctx.globalAlpha=.78;ctx.drawImage(img,(frame%3)*160,Math.floor(frame/3)*160,160,160,x*t,y*t,t,t);ctx.restore();
}

