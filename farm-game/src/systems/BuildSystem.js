import {canBuildOnTile,tileAt} from './WorldSystem.js';
import {builtFenceAt,fenceSprite} from '../config/fence.js';
import {HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {PLAYER_RADIUS} from './PlayerSystem.js';
export const FENCE_WOOD_COST=1;
const buildNeighbors=[[1,0],[-1,0],[0,1],[0,-1]];
const buildReserved=[HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE,{x:10,y:12}];
const buildFailure=message=>({ok:false,message});
function overlapsBuilder(player,x,y){if(!player)return false;const dx=Math.max(0,Math.abs(player.x-x)-.5),dy=Math.max(0,Math.abs(player.y-y)-.5);return dx*dx+dy*dy<PLAYER_RADIUS*PLAYER_RADIUS-1e-10;}
function validFenceGround(s,x,y){return canBuildOnTile(s,x,y)&&!buildReserved.some(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<=1)&&!(s.drops||[]).some(p=>p.x===x&&p.y===y);}
function fenceDegree(has,x,y){return buildNeighbors.filter(([dx,dy])=>has(x+dx,y+dy)).length;}
function validFenceLinks(has,x,y){return fenceDegree(has,x,y)<=2&&buildNeighbors.every(([dx,dy])=>!has(x+dx,y+dy)||fenceDegree(has,x+dx,y+dy)<=2);}
export function builtFencePreviewSprite(s,x,y){return fenceSprite(x,y,(xx,yy)=>builtFenceAt(s,xx,yy));}
export function checkFencePlacement(s,x,y){
 if(s.activeLocation!=='farm'||!Number.isInteger(x)||!Number.isInteger(y)||!validFenceGround(s,x,y)||overlapsBuilder(s.player,x,y))return buildFailure('Здесь нельзя поставить забор');
 const has=(xx,yy)=>(xx===x&&yy===y)||builtFenceAt(s,xx,yy);
 if(!validFenceLinks(has,x,y))return buildFailure('Забор поддерживает прямые секции и углы, без развилок');
 if(s.inventory.wood<FENCE_WOOD_COST)return buildFailure('Нужна древесина');
 return {ok:true,message:'Поставить забор'};
}
export function placeBuiltFence(s,x,y,checkOnly=false){const checked=checkFencePlacement(s,x,y);if(!checked.ok||checkOnly)return checked;s.builtFences[x+','+y]=true;s.inventory.wood-=FENCE_WOOD_COST;return {ok:true,message:'Забор установлен · −1 древесина'};}
export function removeBuiltFence(s,x,y,checkOnly=false){if(s.activeLocation!=='farm'||tileAt(s,x,y)?.object?.type!=='builtFence')return buildFailure('Этот забор нельзя разобрать');if(s.inventory.wood>100000000-FENCE_WOOD_COST)return buildFailure('Нет места для древесины');if(checkOnly)return {ok:true,message:'Разобрать забор'};delete s.builtFences[x+','+y];s.inventory.wood+=FENCE_WOOD_COST;return {ok:true,message:'Забор разобран · +1 древесина',gained:{id:'wood',count:1}};}
export function validateBuiltFences(s,raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>CONFIG.farmWidth*CONFIG.farmHeight)throw Error('Неверные постройки');const out={};for(const [k,v] of Object.entries(raw)){const [x,y]=k.split(',').map(Number);if(v!==true||k!==x+','+y||!Number.isInteger(x)||!Number.isInteger(y)||!validFenceGround(s,x,y))throw Error('Неверный строительный забор');out[k]=true;}const has=(x,y)=>out[x+','+y]===true;for(const k of Object.keys(out)){const [x,y]=k.split(',').map(Number);if(!validFenceLinks(has,x,y))throw Error('Неверное соединение забора');}return out;}
