import {ESTATE_SPAWN,ESTATE_EXITS} from '../config/estate.js';
import {canBuildOnTile,tileAt} from './WorldSystem.js';
import {builtFenceAt,fenceSprite} from '../config/fence.js';
import {HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE} from '../config/locations.js';
import {CONFIG} from '../config/game.js';
import {PLAYER_RADIUS} from './PlayerSystem.js';
export const FENCE_WOOD_COST=1;
const buildNeighbors=[[1,0],[-1,0],[0,1],[0,-1]];
const buildReserved=[HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE,ESTATE_SPAWN,...ESTATE_EXITS];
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
 const item=s.selectedTool==='buildFenceSection'?'fence_section':'wood';
 if(s.inventory[item]<FENCE_WOOD_COST)return buildFailure(item==='wood'?'Нужна древесина':'Нет секций забора');
 return {ok:true,message:'Поставить забор'};
}
export function placeBuiltFence(s,x,y,checkOnly=false){const checked=checkFencePlacement(s,x,y);if(!checked.ok||checkOnly)return checked;const section=s.selectedTool==='buildFenceSection',item=section?'fence_section':'wood';s.builtFences[x+','+y]=section?'section':true;s.inventory[item]-=FENCE_WOOD_COST;return {ok:true,message:'Забор установлен · −1 '+(section?'секция':'древесина')};}
export function removeBuiltFence(s,x,y,checkOnly=false){if(s.activeLocation!=='farm'||tileAt(s,x,y)?.object?.type!=='builtFence')return buildFailure('Этот забор нельзя разобрать');const item=s.builtFences[x+','+y]==='section'?'fence_section':'wood';if(s.inventory[item]>100000000-FENCE_WOOD_COST)return buildFailure('Нет места в инвентаре');if(checkOnly)return {ok:true,message:'Разобрать забор'};delete s.builtFences[x+','+y];s.inventory[item]+=FENCE_WOOD_COST;return {ok:true,message:'Забор разобран · +1 '+(item==='wood'?'древесина':'секция'),gained:{id:item,count:1}};}
export function validateBuiltFences(s,raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>CONFIG.farmWidth*CONFIG.farmHeight)throw Error('Неверные постройки');const out={};for(const [k,v] of Object.entries(raw)){const [x,y]=k.split(',').map(Number);if(![true,'section'].includes(v)||k!==x+','+y||!Number.isInteger(x)||!Number.isInteger(y)||!validFenceGround(s,x,y))throw Error('Неверный строительный забор');out[k]=v;}const has=(x,y)=>[true,'section'].includes(out[x+','+y]);for(const k of Object.keys(out)){const [x,y]=k.split(',').map(Number);if(!validFenceLinks(has,x,y))throw Error('Неверное соединение забора');}return out;}
