import {forestTileAt} from './ForestSystem.js';
import {removeBuiltFence} from './BuildSystem.js';
import {snowdriftAt,hitSnowdrift} from './SnowdriftSystem.js';
import {toolStored} from './InventoryLayout.js';
import {plantCrop,harvestCrop,fertilizeCrop} from './FarmingSystem.js';
import {TOOL_RULES,SKILL_NAMES,MAX_SKILL_LEVEL} from '../config/tools.js';
import {tileAt,hash} from './WorldSystem.js';
import {TREE_SEEDS,treeHits,treeLoot,removeTree,plantTree} from './TreeSystem.js';
import {hasEnergy,spendEnergy,energyCost} from './EnergySystem.js';
import {dropResource} from './DropSystem.js';
import {gainSkill} from './SkillSystem.js';
export function applyTool(state,tool,x,y,checkOnly=false){
 const fail=message=>({ok:false,message});
 if(state.activeLocation==='forest_01'){
  if(typeof tool==='string'&&tool.startsWith('seed:')&&Object.hasOwn(TREE_SEEDS,tool.slice(5)))return plantTree(state,tool.slice(5),x,y,checkOnly);
  const q=forestTileAt(x,y,state);if(q?.object?.type==='protectedTree')return fail('Старая сосна — часть леса, рубить нельзя.');
  if(tool!=='axe'||!state.tools.includes('axe')||toolStored(state,'axe')||q?.object?.type!=='tree')return fail(tool==='axe'?'Топор нужен для обычного дерева.':'В лесу можно сажать и рубить деревья.');
  const hits=(q.hits||0)+1,max=treeHits(q.object),energy=Math.max(1,Math.ceil(5*max/8)),cost=Math.floor(energy*hits/max)-Math.floor(energy*(hits-1)/max);
  if(!hasEnergy(state,Math.max(1,cost)))return fail('Не хватает энергии. Отдохни в кровати.');
  if(checkOnly)return {ok:true,message:'Замах топором…'};
  spendEnergy(state,cost);const key=x+','+y;if(Object.hasOwn(state.forestPlantings,key)){if(hits>=max)delete state.forestPlantings[key];else state.forestPlantings[key].hits=hits;}else state.forestChanges[key]=hits>=max?null:hits;
  if(hits<max)return {ok:true,message:'Дерево · '+hits+'/'+max+' ударов',hits,remaining:max-hits};
  const loot=treeLoot(q.object,hash(x+Math.imul(state.day,4567)+1000,y+Math.imul(state.day,7919))/4294967296);
  if(loot.wood)dropResource(state,'wood',loot.wood,x,y);if(loot.seed)dropResource(state,loot.seed,1,x,y);gainSkill(state,'woodcutting',loot.xp);
  return {ok:true,message:loot.wood?'Древесина выпала на землю':'Молодое дерево убрано',destroyed:q.object};
 }
 if(state.activeLocation!=='farm')return fail('В доме инструменты не используются.');
 if(typeof tool!=='string')return fail('Выбери инструмент.');
 const q=tileAt(state,x,y);
 if(!q||!q.open)return fail('Территория закрыта или вне карты.');
 if(q.landmark)return fail('Это особый объект.');
 if(q.pond)return fail('Здесь пруд; инструменты недоступны.');
 if(q.terrain==='path')return fail('Тропинку нельзя обрабатывать.');
 if(tool==='seed:potatoProduce')return plantCrop(state,'potato',x,y,checkOnly,'potato');
 if(tool.startsWith('seed:')&&Object.hasOwn(TREE_SEEDS,tool.slice(5)))return plantTree(state,tool.slice(5),x,y,checkOnly);
 if(tool.startsWith('seed:'))return plantCrop(state,tool.slice(5),x,y,checkOnly);
 if(tool==='seed')return plantCrop(state,'wheat',x,y,checkOnly);
 if(tool==='harvest')return harvestCrop(state,x,y,checkOnly);
 if(tool==='fertilizer')return fertilizeCrop(state,x,y,checkOnly);
 let r=TOOL_RULES[tool];if(!r||!state.tools.includes(tool)||toolStored(state,tool))return fail('Выбери инструмент.');
 if(q.object?.type==='builtFence')return tool==='axe'?removeBuiltFence(state,x,y,checkOnly):fail('Построенный забор можно разобрать топором.');
 if(q.object?.type==='snowdrift')return hitSnowdrift(state,snowdriftAt(state,x,y),checkOnly);
 let patch,message;
 if(tool==='axe'){if(q.object?.type!=='tree')return fail('Топор нужен для дерева.');const loot=treeLoot(q.object,hash(x+Math.imul(state.day,4567),y+Math.imul(state.day,7919))/4294967296);const hits=treeHits(q.object);r={...r,hits,energy:Math.max(1,Math.ceil(5*hits/8)),amount:loot.wood,xp:loot.xp,seed:loot.seed};patch={object:null};message=loot.wood?'Древесина выпала на землю':'Молодое дерево убрано';if(loot.seed)message+=' · выпало семя';}
 if(tool==='pickaxe'){if(q.object?.type!=='rock')return fail('Кирка нужна для камня.');patch={object:null};message='Камень выпал на землю';}
 if(tool==='hoe'){if(q.object||q.terrain!=='grass'||q.crop||q.soil==='tilled')return fail('Мотыга нужна для свободной необработанной земли.');patch={soil:'tilled',watered:false,decoration:null,lastSoilActionDay:state.day};message='Земля вспахана';}
 if(tool==='wateringCan'){if(q.object||q.soil!=='tilled'||q.watered)return fail('Нужна сухая вспаханная земля.');if(state.wateringWater<=0)return fail('Лейка пуста. Набери воду в колодце.');patch={watered:true,lastSoilActionDay:state.day};message='Грядка полита';}
 if(!patch)return fail('Действие недоступно.');
 const hits=r.hits?(q.hits||0)+1:1,complete=!r.hits||hits>=r.hits;
 const cost=r.hits?Math.floor(r.energy*hits/r.hits)-Math.floor(r.energy*(hits-1)/r.hits):r.energy;
 if(!hasEnergy(state,r.hits?Math.max(1,cost):cost))return fail('Не хватает энергии. Отдохни в кровати.');
 if(checkOnly)return {ok:true,message:tool==='axe'?'Замах топором…':tool==='pickaxe'?'Замах киркой…':tool==='hoe'?'Замах мотыгой…':'Полив…'};
 const key=`${x},${y}`,actualCost=energyCost(state,cost);spendEnergy(state,cost);if(tool==='wateringCan')state.wateringWater--;
 if(!complete){state.tileOverrides[key]={...state.tileOverrides[key],hits};return {ok:true,message:`${tool==='axe'?'Дерево':'Камень'} · ${hits}/${r.hits} ударов${actualCost?' · −'+actualCost+' ⚡':''}`,hits,remaining:r.hits-hits};}
 if(tool==='axe')removeTree(state,x,y);else{state.tileOverrides[key]={...state.tileOverrides[key],...patch};delete state.tileOverrides[key].hits;}
 if(r.resource)dropResource(state,r.resource,r.amount,x,y);if(r.seed)dropResource(state,r.seed,1,x,y);
 const xp=state.skills[r.skill].level>=MAX_SKILL_LEVEL?0:r.xp;
 const leveled=gainSkill(state,r.skill,xp);
 return {ok:true,message:`${message}${actualCost?' · −'+actualCost+' ⚡':''} ${xp?`· +${xp} XP`:``}${leveled?` · ${SKILL_NAMES[r.skill]}: ур. ${state.skills[r.skill].level}!`:''}`,destroyed:r.hits?q.object:null};
}
