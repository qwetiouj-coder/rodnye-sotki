import {ESTATE_SPAWN,ESTATE_EXITS} from '../config/estate.js';
import {forestTileAt} from './ForestSystem.js';
import {CONFIG} from '../config/game.js';
import {farmPathAt} from '../config/paths.js';
import {HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE} from '../config/locations.js';
import {tileAt,hash} from './WorldSystem.js';
import {calendarAt} from './CalendarSystem.js';
import {hasEnergy,spendEnergy} from './EnergySystem.js';
import {gainSkill} from './SkillSystem.js';
export const TREE_DAYS=28;
export const TREE_STAGES=Object.freeze([0,5,10,15,21,28]);
export const TREE_HITS=Object.freeze([1,1,2,4,6,8]);
export const TREE_WOOD=Object.freeze([0,0,1,1,2,3]);
export const TREE_XP=Object.freeze([0,1,3,5,8,10]);
export const TREE_SEEDS=Object.freeze({birch_catkin:1,spruce_cone:2,pine_cone:4});
export const TREE_SEED_CHANCE=.25;
export const TREE_SELF_SEED_CHANCE=.001;
export const TREE_SELF_SEED_MAX=2;
export function treeAge(o){return o?.age??TREE_DAYS;}
export function treeStage(o){const age=treeAge(o);let i=0;while(i<5&&age>=TREE_STAGES[i+1])i++;return i;}
export function treeHits(o){return TREE_HITS[treeStage(o)];}
export function treeSpecies(o){return o.variant===4?'pine':o.variant===2?'spruce':'birch';}
export function seedFor(o){return o.variant===4?'pine_cone':o.variant===2?'spruce_cone':'birch_catkin';}
export function treeArt(o,season){const stage=treeStage(o);return stage===0?{id:'tree_seed_planting'}:stage===5?{id:'tree_'+season+'_0'+o.variant}:{id:'tree_growth_'+treeSpecies(o)+'_'+season,frame:stage-1};}
export function treeLoot(o,roll){return {wood:TREE_WOOD[treeStage(o)],seed:treeStage(o)===5&&roll<TREE_SEED_CHANCE?seedFor(o):null,xp:TREE_XP[treeStage(o)]};}
const reserved=[HOME_DOOR,HOME_ENTRANCE,WELL_ACCESS,BARN_ENTRANCE,ESTATE_SPAWN,...ESTATE_EXITS];
export function freeTreeTile(s,x,y){
 const q=tileAt(s,x,y);
 return !!q?.open&&q.location==='farm'&&q.terrain==='grass'&&!q.object&&!q.crop&&q.soil==='none'&&!q.landmark&&!q.pond&&!farmPathAt(x,y)&&!reserved.some(p=>p.x===x&&p.y===y)&&!(s.drops||[]).some(d=>d.x===x&&d.y===y)&&!(s.activeLocation==='farm'&&Math.abs(s.player.x-x)<.68&&Math.abs(s.player.y-y)<.68);
}
function insert(s,x,y,variant){s.tileOverrides[x+','+y]={object:{type:'tree',variant,age:0}};}
export function plantTree(s,id,x,y,checkOnly=false){
 const forest=s.activeLocation==='forest_01',q=forest?forestTileAt(x,y,s):null;
 const free=forest?!!q&&q.terrain==='grass'&&!q.object&&!s.forestDrops.some(d=>d.x===x&&d.y===y)&&!(Math.abs(s.player.x-x)<.68&&Math.abs(s.player.y-y)<.68):s.activeLocation==='farm'&&freeTreeTile(s,x,y);
 if(!Object.hasOwn(TREE_SEEDS,id)||!free)return {ok:false,message:'Для дерева нужна свободная трава вне дорожек и грядок.'};
 if(!s.inventory[id])return {ok:false,message:'Нет семян дерева.'};
 if(!hasEnergy(s,1))return {ok:false,message:'Не хватает энергии.'};
 if(checkOnly)return {ok:true,message:'Посадка дерева…'};
 s.inventory[id]--;spendEnergy(s,1);gainSkill(s,'farming',3);if(forest)s.forestPlantings[x+','+y]={object:{type:'tree',variant:TREE_SEEDS[id],age:0}};else insert(s,x,y,TREE_SEEDS[id]);
 return {ok:true,message:(id==='pine_cone'?'Сосна':id==='spruce_cone'?'Ель':'Берёза')+' посажена'};
}
export function advanceTrees(s,nextDay,roll=null){
 let grown=0,spawned=0;
 if(calendarAt(s.day).season!=='winter')for(const p of [...Object.values(s.tileOverrides),...Object.values(s.forestPlantings||{})]){if(p.object?.type==='tree'&&treeAge(p.object)<TREE_DAYS){p.object.age++;grown++;}}
 if(calendarAt(nextDay).season==='winter')return {treesGrown:grown,treesSpawned:0};
 const candidates=[];
 for(let y=0;y<CONFIG.farmHeight;y++)for(let x=0;x<CONFIG.farmWidth;x++)if(freeTreeTile(s,x,y)){
  const n=hash(x+Math.imul(nextDay,7919),y+Math.imul(nextDay,104729));
  if((roll?roll():n/4294967296)<TREE_SELF_SEED_CHANCE)candidates.push({x,y,n});
 }
 candidates.sort((a,b)=>a.n-b.n);
 for(const p of candidates.slice(0,TREE_SELF_SEED_MAX)){insert(s,p.x,p.y,1+((p.n>>>20)&1));spawned++;}
 return {treesGrown:grown,treesSpawned:spawned};
}
export function removeTree(s,x,y){const key=x+','+y;const base=tileAt({...s,tileOverrides:{}},x,y);if(base?.object)s.tileOverrides[key]={object:null};else delete s.tileOverrides[key];}
