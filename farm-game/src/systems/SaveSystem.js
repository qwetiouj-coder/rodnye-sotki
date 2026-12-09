import {irrigationKinds,validateIrrigation,validateIrrigationStock} from './IrrigationSystem.js';
import {forestTileAt} from './ForestSystem.js';
import {westForestPathAt} from '../config/paths.js';
import {validateBuiltFences} from './BuildSystem.js';
import {SNOWDRIFTS_ENABLED,validateSnowdrifts,SNOWDRIFT_SIZES} from './SnowdriftSystem.js';
import {WEATHER_TYPES} from './WeatherSystem.js';
import {DAY_MS,WATER_CAPACITY} from '../config/time-water.js';
import {treeHits,TREE_DAYS} from './TreeSystem.js';
import {farmPathAt} from '../config/paths.js';
import {DROP_ITEMS} from './DropSystem.js';
import {validateCrateStorage} from './CrateSystem.js';
import {validateRackStorage} from './StorageSystem.js';
import {syncSlots} from './InventoryLayout.js';
import {CONFIG} from '../config/game.js';
import {HOME_DOOR,WELL_ACCESS,HOME_ROOM,HOME_SLEEP_SPOT,HOME_INSIDE_DOOR,BARN_ENTRANCE,BARN_SHELVES,BARN_INSIDE_DOOR} from '../config/locations.js';
import {CROPS,SELL_PRICES,RIPE_GRACE_DAYS,NEW_FARM_ITEMS} from '../config/crops.js';
import {createState} from '../core/GameState.js';
import {pondCell} from '../config/pond.js';
import {tileAt,hash} from './WorldSystem.js';
import {skillThreshold} from './SkillSystem.js';
import {canOccupy,PLAYER_RADIUS} from './PlayerSystem.js';
import {TOOL_RULES,MAX_SKILL_LEVEL} from '../config/tools.js';
// Keep the verified PREVIEW namespace, but isolate incompatible estate geometry.
export const SAVE_KEY='farm-game-art02-preview-v053'+':estate-v1';
export const GROUND_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-path-soil-rules';
export const STABLE_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-map-revision-4';
export const MOVEMENT_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-free-movement';
export const HOME_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-home-room';
export const BED_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-home-bed';
export const STOVE_MIGRATION_BACKUP_KEY=SAVE_KEY+':before-home-stove';
export const BARN_BACKUP_KEY=SAVE_KEY+':before-barn';
export const BARN_REMOVAL_BACKUP_KEY=SAVE_KEY+':before-barn-removal';
export const BARN_PLACEMENT_BACKUP_KEY=SAVE_KEY+':before-barn-4x2';
export const BARN_EXPANSION_BACKUP_KEY=SAVE_KEY+':before-barn-4x3';
export const COMPACT_HOME_BACKUP_KEY=SAVE_KEY+':before-home-5x3';
const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function serializeState(state){const {selectedTool,selectedTile,...data}=state;syncSlots(state);data.inventorySlots=state.inventorySlots;return JSON.stringify(data);}
// Validate schemas 3–5; migrate v0.3 farm progress to F0.
export function deserializeState(raw){
 if(typeof raw!=='string'||raw.length>1000000)throw Error('Размер сохранения недопустим');
 const v=JSON.parse(raw),s=createState();
 if(v?.estateRevision!==1||!integer(v.estateSeed,0,4294967295))throw Error('Нужны сохранения новой усадьбы');s.estateSeed=v.estateSeed;
 if(!v||![3,4,5].includes(v.version)||!integer(v.day,1,10000000)||v.maxEnergy!==100||!integer(v.energy,0,100)||!integer(v.coins,0)||v.unlockedExpansion!==0||JSON.stringify(v.openLocations)!=='["farm"]')throw Error('Несовместимое сохранение');
 if(v.cellarRevision!==undefined&&![1,2,3].includes(v.cellarRevision))throw Error('Неизвестная версия кладовки');
 if(v.constructionRevision!==undefined&&![1,2].includes(v.constructionRevision))throw Error('Неизвестная версия строительства');
 if(v.groundRevision!==undefined&&v.groundRevision!==1)throw Error('Неизвестная версия почвы');
 if(v.clockDayMs!==undefined&&v.clockDayMs!==DAY_MS&&v.clockDayMs!==1200000)throw Error('Неверная длительность суток');
 if(v.dayClockMs!==undefined){const oldPeriod=v.clockDayMs??1200000;if(!Number.isFinite(v.dayClockMs)||v.dayClockMs<0||v.dayClockMs>=oldPeriod)throw Error('Неверное время');s.dayClockMs=oldPeriod===DAY_MS?v.dayClockMs:v.dayClockMs*DAY_MS/oldPeriod;}
 if(v.awakeMs!==undefined){if(!Number.isFinite(v.awakeMs)||v.awakeMs<0||v.awakeMs>DAY_MS)throw Error('Неверное время бодрствования');s.awakeMs=v.awakeMs;}
 if(v.weatherOverride!==undefined&&v.weatherOverride!==null){const o=v.weatherOverride;if(!o||!integer(o.day,1,10000000)||!Object.hasOwn(WEATHER_TYPES,o.type))throw Error('Неверная погода');s.weatherOverride={day:o.day,type:o.type};}
 if(v.stoveOpen!==undefined){if(typeof v.stoveOpen!=='boolean')throw Error('Неверная заслонка');s.stoveOpen=v.stoveOpen;}
 if(v.stoveFuelMs!==undefined){if(!Number.isFinite(v.stoveFuelMs)||v.stoveFuelMs<0||v.stoveFuelMs>DAY_MS)throw Error('Неверное топливо печи');s.stoveFuelMs=v.stoveFuelMs;}
 if(v.wateringWater!==undefined){if(!integer(v.wateringWater,0,WATER_CAPACITY))throw Error('Неверный запас воды');s.wateringWater=v.wateringWater;}
 if(v.hp!==undefined||v.maxHp!==undefined){if(v.maxHp!==100||!integer(v.hp,0,100))throw Error('Неверное здоровье');s.hp=v.hp;}
 if(v.treeRevision!==undefined&&v.treeRevision!==1)throw Error('Неизвестная версия роста деревьев');
 if(v.irrigationInventoryRevision!==undefined&&v.irrigationInventoryRevision!==1)throw Error('Неизвестная версия оборудования');
 if(v.irrigationInventoryRevision===1&&v.irrigationStock!==undefined)throw Error('Дублирующий запас оборудования');
 if(v.cropInventoryRevision!==undefined&&v.cropInventoryRevision!==1)throw Error('Неизвестная версия культур');
 for(const k of Object.keys(s.inventory)){if(v.cropInventoryRevision===undefined&&NEW_FARM_ITEMS.includes(k)&&!Object.hasOwn(v.inventory||{},k))continue;if(irrigationKinds.includes(k)&&v.irrigationInventoryRevision===undefined){if(Object.hasOwn(v.inventory||{},k))throw Error('Неизвестный формат оборудования');continue;}if(k==='pine_cone'&&![2,3].includes(v.forestRevision)&&!Object.hasOwn(v.inventory||{},k))continue;if(k==='fence_section'&&v.constructionRevision!==2&&!Object.hasOwn(v.inventory||{},k))continue;if(v.treeRevision===undefined&&!Object.hasOwn(v.inventory||{},k)&&['birch_catkin','spruce_cone'].includes(k))continue;if(v.version===3&&!Object.hasOwn(v.inventory||{},k)&&['potatoSeed','wheat','potato'].includes(k))continue;if(!integer(v.inventory?.[k],0,100000000))throw Error('Неверный инвентарь');s.inventory[k]=v.inventory[k];}
 for(const k of Object.keys(s.skills)){const a=v.skills?.[k];if(!a||!integer(a.level,1,MAX_SKILL_LEVEL)||!integer(a.xp,0,a.level===MAX_SKILL_LEVEL?0:skillThreshold(a.level)-1))throw Error('Неверный навык');s.skills[k]={level:a.level,xp:a.xp};}
 if(!v.tileOverrides||typeof v.tileOverrides!=='object'||Array.isArray(v.tileOverrides))throw Error('Неверная карта');
 if(v.barnRevision!==undefined&&v.barnRevision!==1)throw Error('Неизвестная версия сарая');
 if(v.barnPlacementRevision!==undefined&&![1,2].includes(v.barnPlacementRevision))throw Error('Неизвестная версия размещения сарая');
 if(v.barnInteriorRevision!==undefined&&![1,2].includes(v.barnInteriorRevision))throw Error('Неизвестная версия интерьера сарая');
 const oldBarn=v.barnRevision===undefined||v.barnPlacementRevision!==2;
 const clean=createState(),displaced=[];clean.estateSeed=s.estateSeed;
 if(v.forestRevision!==undefined&&![1,2,3].includes(v.forestRevision))throw Error("Неизвестная версия леса");
 const migrateWest=v.forestRevision===undefined;
 if(v.mapRevision!==undefined&&![2,3,4].includes(v.mapRevision))throw Error('Неизвестная версия карты');
 if(v.movementRevision!==undefined&&v.movementRevision!==1)throw Error('Неизвестная версия движения');
 const legacy=v.mapRevision===undefined,oldFence=legacy||v.mapRevision===2,shift=v.mapRevision!==4;
 const dx=shift?2:0,dy=shift?4:0;
 // Validate removed southern cells against the exact former dev.24 natural terrain.
 const oldSouth=(x,y)=>{if(!legacy||v.version!==5||!integer(x,0,23)||!integer(y,24,35)||pondCell(x+2,y-8))return null;const n=hash(x+2,y+4),r=n%1000,clear=x>=5&&x<=18&&y<=34;return {open:true,landmark:null,object:clear?null:r<115?{type:'tree'}:r<210?{type:'rock'}:null};};
 for(const [key,p] of Object.entries(v.tileOverrides)){
  if(!/^\d+,\d+$/.test(key)||!p||typeof p!=='object'||Array.isArray(p))throw Error('Неверный тайл');
  const [ox,oy]=key.split(',').map(Number),x=ox+dx,y=oy+dy,now=tileAt(clean,x,y),buildingFootprint=['home','well'].includes(now?.landmark?.id)||(oldBarn&&now?.landmark?.id==='barn'),newPond=legacy&&!!now?.pond,newFence=oldFence&&now?.object?.type==='fence',path=farmPathAt(x,y),south=oldSouth(ox,oy);
  if(shift&&(!integer(ox,0,23)||(!integer(oy,0,23)&&!south)))throw Error('Недоступный тайл прежней карты');
  const q=south||tileAt(clean,x,y,v.version>=5&&!buildingFootprint,!newPond,!newFence,false,!path);
  if(!q?.open||q.landmark||q.pond||q.terrain==='hill'||q.object?.type==='fence'||key!==`${ox},${oy}`)throw Error('Недоступный тайл');
  const out={};
  if('object' in p){if(p.object===null){if(!['tree','rock'].includes(q.object?.type))throw Error('Неверный объект');out.object=null;}else{const o=p.object;if(v.treeRevision!==1||!o||o.type!=='tree'||![1,2,4].includes(o.variant)||!integer(o.age,0,TREE_DAYS)||q.terrain!=='grass'||(farmPathAt(x,y)&&!(migrateWest&&westForestPathAt(x,y)))||buildingFootprint||newPond||newFence||south||'soil' in p||'crop' in p)throw Error('Неверное посаженное дерево');out.object={type:'tree',variant:o.variant,age:o.age};}}
  if('hits' in p){const obj='object' in out?out.object:q.object;const max=obj?.type==='tree'?treeHits(obj):obj?.type==='rock'?TOOL_RULES.pickaxe.hits:0;if('soil' in p||!integer(p.hits,1,max-1))throw Error('Неверные повреждения');out.hits=p.hits;}
  if('soil' in p){if(p.soil!=='tilled'||(q.object&&out.object!==null))throw Error('Неверная почва');out.soil='tilled';out.decoration=null;}
  if('lastSoilActionDay' in p){if(out.soil!=='tilled'||!integer(p.lastSoilActionDay,1,v.day))throw Error('Неверный день обработки почвы');out.lastSoilActionDay=p.lastSoilActionDay;}else if(out.soil==='tilled')out.lastSoilActionDay=v.day;
  if('watered' in p){if(typeof p.watered!=='boolean'||out.soil!=='tilled')throw Error('Неверный полив');out.watered=p.watered;}
  if('crop' in p&&v.version>=4){const c=p.crop;if(out.soil!=='tilled')throw Error('Неверная грядка');if(c===null)out.crop=null;else {if(!c||!Object.hasOwn(CROPS,c.type)||!integer(c.growthDays,0,CROPS[c.type].days)||typeof c.rotten!=='boolean')throw Error('Неверное растение');out.crop={type:c.type,growthDays:c.growthDays,rotten:c.rotten};if(c.fertilized!==undefined){if(typeof c.fertilized!=='boolean')throw Error('Неверное удобрение');out.crop.fertilized=c.fertilized;}if(c.ripeDays!==undefined){if(!integer(c.ripeDays,0,RIPE_GRACE_DAYS)||(c.ripeDays>0&&c.growthDays!==CROPS[c.type].days)||(!c.rotten&&c.ripeDays>=RIPE_GRACE_DAYS))throw Error('Неверный срок урожая');out.crop.ripeDays=c.ripeDays;}}}if(buildingFootprint||newPond||newFence||south||path){if(out.soil==='tilled'){delete out.object;displaced.push({x,y,out});}else if(migrateWest&&westForestPathAt(x,y)&&out.object?.type==='tree')displaced.push({x,y,out});}else s.tileOverrides[`${x},${y}`]=out;
 }
 // Displaced gardens retain crops and water; removed trees/rocks on lost land stay credited in inventory.
 for(const a of displaced){const candidates=[];for(let y=0;y<CONFIG.farmHeight;y++)for(let x=0;x<CONFIG.farmWidth;x++){const k=`${x},${y}`,q=tileAt(clean,x,y);if(q?.open&&q.terrain==='grass'&&!q.object&&!q.landmark&&!q.pond&&!farmPathAt(x,y)&&!Object.hasOwn(s.tileOverrides,k)&&!Object.hasOwn(v.builtFences||{},k)&&!(v.drops||[]).some(d=>d.x===x&&d.y===y)&&!((v.activeLocation===undefined||v.activeLocation==='farm')&&v.player&&Math.abs(v.player.x+dx-x)<1&&Math.abs(v.player.y+dy-y)<1)&&!(Array.isArray(v.snowdrifts)&&v.snowdrifts.some(d=>{const size=SNOWDRIFT_SIZES[d?.stage-1];return size&&x>=d.x&&x<d.x+size[0]&&y>=d.y&&y<d.y+size[1];})))candidates.push({k,d:Math.abs(x-a.x)+Math.abs(y-a.y)});}candidates.sort((a,b)=>a.d-b.d);if(!candidates.length)throw Error('Нет свободного места для переноса грядки');s.tileOverrides[candidates[0].k]=a.out;}
 if(v.version>=4){if(!v.shipping?.items||typeof v.shipping.items!=='object'||Array.isArray(v.shipping.items)||!integer(v.shipping.lastPayout,0,10000000000))throw Error('Неверная отгрузка');for(const [id,n] of Object.entries(v.shipping.items)){if(!Object.hasOwn(SELL_PRICES,id)||!integer(n,1,100000000))throw Error('Неверный предмет');s.shipping.items[id]=n;}s.shipping.lastPayout=v.shipping.lastPayout;}s.day=v.day;s.energy=v.energy;s.coins=v.coins;if(v.roadRepaired!==undefined){if(typeof v.roadRepaired!=='boolean')throw Error('Неверное состояние дороги');s.roadRepaired=v.roadRepaired;}if(v.rackStorage!==undefined)s.rackStorage=validateRackStorage(v.rackStorage,s);if([2,3].includes(v.cellarRevision))s.crateStorage=validateCrateStorage(v.crateStorage,s,v.cellarRevision===2);else if(v.crateStorage!==undefined)throw Error('Неизвестная версия ящиков');if(Array.isArray(v.inventorySlots))s.inventorySlots=v.inventorySlots;syncSlots(s);
 if(v.drops!==undefined){
  if(!Array.isArray(v.drops)||v.drops.length>CONFIG.farmWidth*CONFIG.farmHeight*DROP_ITEMS.length||(shift&&v.drops.length))throw Error('Неверные выпавшие ресурсы');
  const keys=new Set();for(const d of v.drops){if(!d||!DROP_ITEMS.includes(d.id)||!integer(d.count,1,100000000)||!integer(d.x,0,CONFIG.farmWidth-1)||!integer(d.y,0,CONFIG.farmHeight-1))throw Error('Неверный ресурс');let x=d.x,y=d.y;const originalKey=`${x},${y},${d.id}`;if(keys.has(originalKey))throw Error('Неверная позиция ресурса');keys.add(originalKey);
  let q=tileAt(s,x,y);
  if(oldBarn&&q?.landmark?.id==='barn'){
   const available=[];for(let yy=0;yy<CONFIG.farmHeight;yy++)for(let xx=0;xx<CONFIG.farmWidth;xx++){const t=tileAt(s,xx,yy);if(t?.open&&!t.object&&!t.landmark&&!t.pond&&!s.drops.some(a=>a.x===xx&&a.y===yy&&a.id===d.id)&&!v.drops.some(a=>a.x===xx&&a.y===yy&&a.id===d.id))available.push({x:xx,y:yy,d:Math.abs(xx-x)+Math.abs(yy-y)});}
   available.sort((a,b)=>a.d-b.d);if(!available.length)throw Error('Нет места для переноса ресурсов');({x,y}=available[0]);q=tileAt(s,x,y);
  }
  if(!q?.open||q.object||q.landmark||q.pond)throw Error('Неверная позиция ресурса');s.drops.push({id:d.id,count:d.count,x,y});}
 }
 if(v.builtFences!==undefined){if(![1,2].includes(v.constructionRevision)||(shift&&Object.keys(v.builtFences||{}).length))throw Error('Неверная версия построек');if(v.constructionRevision===1&&Object.values(v.builtFences||{}).some(a=>a!==true))throw Error('Неверные старые постройки');let fences=v.builtFences;
  if(migrateWest&&fences&&typeof fences==='object'&&!Array.isArray(fences)){fences={...fences};for(const [k,value] of Object.entries(fences)){const [x,y]=k.split(',').map(Number);if(k!==x+','+y||!Number.isInteger(x)||!Number.isInteger(y)||!westForestPathAt(x,y))continue;if(![true,'section'].includes(value))throw Error('Неверный строительный забор');const item=value==='section'?'fence_section':'wood';if(s.inventory[item]>=100000000)throw Error('Нет места для возврата секции');s.inventory[item]++;delete fences[k];}}
  s.builtFences=validateBuiltFences(s,fences);syncSlots(s);}
 if(v.snowdrifts!==undefined){const rawDrifts=migrateWest&&Array.isArray(v.snowdrifts)?v.snowdrifts.filter(d=>{const size=SNOWDRIFT_SIZES[d?.stage-1];return !(size&&Number.isInteger(d.x)&&Number.isInteger(d.y)&&d.y<=10&&d.y+size[1]>10&&d.x<7&&d.x+size[0]>0);}):v.snowdrifts;const drifts=validateSnowdrifts(s,rawDrifts,(v.activeLocation===undefined||v.activeLocation==='farm')?v.player:null);if(SNOWDRIFTS_ENABLED)s.snowdrifts=drifts;else if(drifts.length)throw Error('Сугробы ещё не активированы');}
 if(v.irrigation!==undefined)s.irrigation=validateIrrigation(s,v.irrigation);
 if(v.irrigationInventoryRevision===undefined&&(v.irrigationStock!==undefined||v.irrigation!==undefined)){Object.assign(s.inventory,validateIrrigationStock(s,v.irrigationStock));syncSlots(s);}
 if(v.homeRevision!==undefined&&![1,2,3,4,5,6].includes(v.homeRevision))throw Error('Неизвестная версия дома');
 if(v.activeLocation!==undefined&&!['farm','home','barn','cellar','forest_01','village_01','shop_interior'].includes(v.activeLocation))throw Error('Неизвестная локация');
 if([2,3].includes(v.forestRevision)){
  if(!v.forestChanges||typeof v.forestChanges!=='object'||Array.isArray(v.forestChanges)||Object.keys(v.forestChanges).length>24||!Array.isArray(v.forestDrops)||v.forestDrops.length>(v.forestRevision===2?48:4480))throw Error('Неверное состояние леса');
  for(const [k,h] of Object.entries(v.forestChanges)){const [x,y]=k.split(',').map(Number);if(k!==x+','+y||forestTileAt(x,y)?.object?.type!=='tree'||!(h===null||integer(h,1,7)))throw Error('Неверное дерево леса');s.forestChanges[k]=h;}
  if(v.forestRevision===3){
   if(!v.forestPlantings||typeof v.forestPlantings!=='object'||Array.isArray(v.forestPlantings)||Object.keys(v.forestPlantings).length>1120)throw Error('Неверные посадки леса');
   for(const [k,p] of Object.entries(v.forestPlantings)){const [x,y]=k.split(',').map(Number),q=forestTileAt(x,y,s),o=p?.object;if(k!==x+','+y||!q||q.terrain!=='grass'||q.object||!o||o.type!=='tree'||![1,2,4].includes(o.variant)||!integer(o.age,0,TREE_DAYS)||('hits' in p&&!integer(p.hits,1,treeHits(o)-1)))throw Error('Неверная посадка леса');s.forestPlantings[k]={object:{type:'tree',variant:o.variant,age:o.age}};if('hits' in p)s.forestPlantings[k].hits=p.hits;}
  }
  const seen=new Set();for(const d of v.forestDrops){const k=d?.x+','+d?.y,dk=k+','+d?.id;if(!d||!['wood','birch_catkin','spruce_cone','pine_cone'].includes(d.id)||!integer(d.count,1,100000000)|| (v.forestRevision===2?s.forestChanges[k]!==null:(!forestTileAt(d.x,d.y,s)||forestTileAt(d.x,d.y,s).terrain!=='grass'||forestTileAt(d.x,d.y,s).object))||seen.has(dk))throw Error('Неверный ресурс леса');seen.add(dk);s.forestDrops.push({id:d.id,count:d.count,x:d.x,y:d.y});}
 }
 if(v.activeLocation==='shop_interior'){
  if(v.version!==5||v.mapRevision!==4||!v.player)throw Error('Неверное сохранение магазина');
  s.activeLocation='shop_interior';const p=v.player;
  if(!canOccupy(s,p.x,p.y))throw Error('Фермер вне магазина');s.player={x:p.x,y:p.y};return s;
 }
 if(v.activeLocation==='village_01'){
  if(v.version!==5||v.mapRevision!==4||!v.player)throw Error('Неверное сохранение деревни');
  s.activeLocation='village_01';const p=v.player;
  if(!canOccupy(s,p.x,p.y)){
   // Preserve positions from previous versions in the expanded north/east shop strips.
   if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&((p.x>=17.68-1e-8&&p.x<=19.68+1e-8&&p.y>=10.32-1e-8&&p.y<=13.68+1e-8)||(p.x>=13.32-1e-8&&p.x<=19.68+1e-8&&p.y>=9.32-1e-8&&p.y<=10.68+1e-8))){s.player={x:16,y:14};return s;}
   throw Error('Фермер вне деревни');
  }s.player={x:p.x,y:p.y};return s;
 }
 if(v.activeLocation==='forest_01'){
  if(v.version!==5||v.mapRevision!==4||![1,2,3].includes(v.forestRevision)||!v.player)throw Error('Неверное сохранение леса');
  s.activeLocation='forest_01';const p=v.player;
  if(canOccupy(s,p.x,p.y)){s.player={x:p.x,y:p.y};return s;}
  if(v.forestRevision!==1||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.32||p.y<-.32||p.x>39.32||p.y>27.32)throw Error('Фермер вне леса');
  const free=[];for(let y=0;y<28;y++)for(let x=0;x<40;x++)if(canOccupy(s,x,y))free.push({x,y,d:(x-p.x)**2+(y-p.y)**2});free.sort((a,b)=>a.d-b.d);s.player={x:free[0].x,y:free[0].y};return s;
 }
 if(v.activeLocation==='cellar'){
  if(v.version!==5||v.mapRevision!==4||![1,2,3].includes(v.cellarRevision)||!v.player)throw Error('Неверное сохранение кладовки');
  s.activeLocation='cellar';const p=v.player;
  if(canOccupy(s,p.x,p.y)){s.player={x:p.x,y:p.y};return s;}
  const r=PLAYER_RADIUS,e=1e-8;if(v.cellarRevision!==1||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.5+r-e||p.x>4.5-r+e||p.y<-.5+r-e||p.y>2.5-r+e)throw Error('Фермер вне кладовки');
  const free=[];for(let y=0;y<3;y++)for(let x=0;x<5;x++)if(canOccupy(s,x,y))free.push({x,y,d:(x-p.x)**2+(y-p.y)**2});free.sort((a,b)=>a.d-b.d);s.player={x:free[0].x,y:free[0].y};return s;
 }
 if(v.activeLocation==='barn'){
  if(v.version!==5||v.mapRevision!==4||v.barnRevision!==1||!v.player)throw Error('Неверное сохранение сарая');
  const p=v.player;
  if(v.barnInteriorRevision===2){s.activeLocation='barn';if(!canOccupy(s,p.x,p.y))throw Error('Фермер вне сарая');s.player={x:p.x,y:p.y};return s;}
  if(v.barnInteriorRevision===1){const r=PLAYER_RADIUS,e=1e-8;if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.5+r-e||p.y<-.5+r-e||p.x>3.5-r+e||p.y>1.5-r+e)throw Error('Фермер вне прежнего сарая');s.activeLocation='barn';s.player={...BARN_INSIDE_DOOR};return s;}
  // Validate older 5x4 room and shelves without depending on the new room geometry.
  const r=PLAYER_RADIUS,e=1e-8;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.5+r-e||p.y<-.5+r-e||p.x>4.5-r+e||p.y>3.5-r+e)throw Error('Фермер вне прежнего сарая');
  for(const shelf of BARN_SHELVES)for(let y=shelf.y;y<shelf.y+shelf.h;y++)for(let x=shelf.x;x<shelf.x+shelf.w;x++){const dx=Math.max(0,Math.abs(p.x-x)-.5),dy=Math.max(0,Math.abs(p.y-y)-.5);if(dx*dx+dy*dy<r*r-1e-10)throw Error('Фермер внутри прежней мебели');}
  s.activeLocation='farm';
  const free=[];for(let yy=0;yy<CONFIG.farmHeight;yy++)for(let xx=0;xx<CONFIG.farmWidth;xx++)if(canOccupy(s,xx,yy))free.push({x:xx,y:yy,d:(xx-BARN_ENTRANCE.x)**2+(yy-BARN_ENTRANCE.y)**2});
  free.sort((a,b)=>a.d-b.d);if(!free.length)throw Error('Нет безопасной позиции после удаления сарая');s.player={x:free[0].x,y:free[0].y};return s;
 }
 if(v.activeLocation==='home'){
  if(v.version!==5||v.mapRevision!==4||![1,2,3,4,5,6].includes(v.homeRevision)||!v.player)throw Error('Неверное сохранение дома');
  s.activeLocation='home';const p=v.player;
  // The tile behind the moved stove and bed is isolated from the doorway.
  const safeHome=(x,y)=>canOccupy(s,x,y)&&!(Math.round(x)===4&&Math.round(y)===0);
  if(v.homeRevision===6){if(!safeHome(p.x,p.y))throw Error('Фермер вне комнаты или внутри мебели');s.player={x:p.x,y:p.y};return s;}
  if([4,5].includes(v.homeRevision)){
   const r=PLAYER_RADIUS,e=1e-8;
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.5+r-e||p.y<-.5+r-e||p.x>4.5-r+e||p.y>2.5-r+e)throw Error('Фермер вне прежней комнаты');
   const overlaps=(x,y)=>{const dx=Math.max(0,Math.abs(p.x-x)-.5),dy=Math.max(0,Math.abs(p.y-y)-.5);return dx*dx+dy*dy<r*r-1e-10;};
   if((v.homeRevision===4?[[0,0],[0,1],[3,0],[4,0]]:[[4,1],[4,2],[3,0],[4,0]]).some(([x,y])=>overlaps(x,y)))throw Error('Фермер внутри прежней мебели');
   if(safeHome(p.x,p.y)){s.player={x:p.x,y:p.y};return s;}
   const free=[];for(let y=0;y<HOME_ROOM.h;y++)for(let x=0;x<HOME_ROOM.w;x++)if(safeHome(x,y))free.push({x,y,d:(x-p.x)**2+(y-p.y)**2});free.sort((a,b)=>a.d-b.d);s.player={x:free[0].x,y:free[0].y};return s;
  }
  // Validate against the historical 9x6 room and furniture for the recorded revision.
  const r=PLAYER_RADIUS,e=1e-8;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.5+r-e||p.y<-.5+r-e||p.x>8.5-r+e||p.y>5.5-r+e)throw Error('Фермер вне прежней комнаты');
  const overlaps=(x,y)=>{const dx=Math.max(0,Math.abs(p.x-x)-.5),dy=Math.max(0,Math.abs(p.y-y)-.5);return dx*dx+dy*dy<r*r-1e-10;};
  if(v.homeRevision>=2&&[0,1].some(y=>overlaps(0,y)))throw Error('Фермер внутри прежней кровати');
  if(v.homeRevision>=3&&[6,7,8].some(x=>overlaps(x,0)))throw Error('Фермер внутри прежней печи');
  if(safeHome(p.x,p.y)){s.player={x:p.x,y:p.y};return s;}
  if(Math.round(p.x)===4&&Math.round(p.y)===5){s.player={...HOME_INSIDE_DOOR};return s;}
  if(v.homeRevision===1&&[0,1].some(y=>overlaps(0,y))){s.player={...HOME_SLEEP_SPOT};return s;}
  // Choose the closest safe tile center without changing location, items or day.
  const candidates=[];for(let y=0;y<HOME_ROOM.h;y++)for(let x=0;x<HOME_ROOM.w;x++)if(safeHome(x,y))candidates.push({x,y,d:(x-p.x)**2+(y-p.y)**2});
  candidates.sort((a,b)=>a.d-b.d);if(!candidates.length)throw Error('Нет места в комнате');
  s.player={x:candidates[0].x,y:candidates[0].y};return s;
 }
 if(v.player!==undefined){const original=v.player;if(!original||(shift?(!integer(original.x,0,23)||!integer(original.y,0,legacy&&v.version===5?35:23)):(!Number.isFinite(original.x)||!Number.isFinite(original.y)||original.x<-.5||original.y<-.5||original.x>=CONFIG.farmWidth-.5||original.y>=CONFIG.farmHeight-.5)))throw Error('Неверная позиция фермера');const p={x:original.x+dx,y:original.y+dy},q=tileAt(s,Math.round(p.x),Math.round(p.y));if(legacy&&original.y>=24){const old=pondCell(p.x,p.y-12),next=tileAt(s,p.x,p.y-12);s.player=old&&(old.kind==='='||old.kind==='b')&&next?.open&&!next.object?{x:p.x,y:p.y-12}:{...HOME_DOOR};}else if((legacy&&q?.pond&&q.object)||(oldFence&&q?.object?.type==='fence'))s.player={...HOME_DOOR};else if(q?.landmark?.id==='home')s.player={...HOME_DOOR};else if(q?.landmark?.id==='well')s.player={...WELL_ACCESS};else if(!canOccupy(s,p.x,p.y)&&p.x>=17&&p.x<=23&&p.y>=6&&p.y<=10){const free=[];for(let yy=0;yy<CONFIG.farmHeight;yy++)for(let xx=0;xx<CONFIG.farmWidth;xx++)if(canOccupy(s,xx,yy))free.push({x:xx,y:yy,d:(xx-p.x)**2+(yy-p.y)**2});free.sort((a,b)=>a.d-b.d);if(!free.length)throw Error('Нет безопасной позиции');s.player={x:free[0].x,y:free[0].y};}else{if(!q?.open||q.object||!canOccupy(s,p.x,p.y))throw Error('Фермер внутри препятствия');s.player={x:p.x,y:p.y};}}return s;
}
export function loadLocal(storage){try{const raw=storage.getItem(SAVE_KEY);return {state:raw?deserializeState(raw):createState(),message:raw?'Прогресс загружен':'Новая игра',ok:true};}catch{return {state:createState(),message:'Сохранение недоступно или повреждено. Можно импортировать копию.',ok:false};}}
export function saveLocal(storage,state){try{
 // Keep the exact original stable save before the first map migration or replacement.
 // If a backup cannot be stored, do not overwrite the old save.
 const raw=storage.getItem(SAVE_KEY);
 if(raw&&!storage.getItem(SAVE_KEY+':before-irrigation-inventory')){let previous=false;try{previous=JSON.parse(raw)?.irrigationInventoryRevision===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-irrigation-inventory',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-forest-planting')){let previous=true;try{previous=JSON.parse(raw)?.forestRevision!==3;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-forest-planting',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-forest-trees')){let previous=true;try{previous=![2,3].includes(JSON.parse(raw)?.forestRevision);}catch{}if(previous)storage.setItem(SAVE_KEY+':before-forest-trees',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-forest')){let previous=true;try{previous=JSON.parse(raw)?.forestRevision!==1;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-forest',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-home-layout-6')){let previous=true;try{previous=JSON.parse(raw)?.homeRevision!==6;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-home-layout-6',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-home-layout-5')){let previous=true;try{previous=(JSON.parse(raw)?.homeRevision??0)<5;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-home-layout-5',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-crate-stacks')){let previous=false;try{previous=JSON.parse(raw)?.cellarRevision===2;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-crate-stacks',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-cellar-crates')){let previous=true;try{previous=![2,3].includes(JSON.parse(raw)?.cellarRevision);}catch{}if(previous)storage.setItem(SAVE_KEY+':before-cellar-crates',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-cellar')){let previous=true;try{previous=![1,2,3].includes(JSON.parse(raw)?.cellarRevision);}catch{}if(previous)storage.setItem(SAVE_KEY+':before-cellar',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-construction')){let previous=true;try{previous=![1,2].includes(JSON.parse(raw)?.constructionRevision);}catch{}if(previous)storage.setItem(SAVE_KEY+':before-construction',raw);}
 if(raw&&!storage.getItem(GROUND_MIGRATION_BACKUP_KEY)){let previous=true;try{previous=JSON.parse(raw)?.groundRevision!==1;}catch{}if(previous)storage.setItem(GROUND_MIGRATION_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(STABLE_MIGRATION_BACKUP_KEY)){
  let current=false;try{current=JSON.parse(raw)?.mapRevision===4;}catch{}
  if(!current)storage.setItem(STABLE_MIGRATION_BACKUP_KEY,raw);
 }
 // Preserve the last stable integer-coordinate save separately from the map migration.
 if(raw&&!storage.getItem(MOVEMENT_MIGRATION_BACKUP_KEY)){
  let previous=false;try{const old=JSON.parse(raw);previous=old?.mapRevision===4&&old?.movementRevision!==1;}catch{}
  if(previous)storage.setItem(MOVEMENT_MIGRATION_BACKUP_KEY,raw);
 }
 if(raw&&!storage.getItem(HOME_MIGRATION_BACKUP_KEY)){
  let previous=false;try{const old=JSON.parse(raw);previous=old?.mapRevision===4&&old?.homeRevision===undefined;}catch{}
  if(previous)storage.setItem(HOME_MIGRATION_BACKUP_KEY,raw);
 }
 if(raw&&!storage.getItem(BED_MIGRATION_BACKUP_KEY)){let previous=false;try{previous=JSON.parse(raw)?.homeRevision===1;}catch{}if(previous)storage.setItem(BED_MIGRATION_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(STOVE_MIGRATION_BACKUP_KEY)){let previous=false;try{previous=JSON.parse(raw)?.homeRevision===2;}catch{}if(previous)storage.setItem(STOVE_MIGRATION_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(COMPACT_HOME_BACKUP_KEY)){let previous=false;try{previous=[1,2,3].includes(JSON.parse(raw)?.homeRevision);}catch{}if(previous)storage.setItem(COMPACT_HOME_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(BARN_BACKUP_KEY)){let previous=false;try{previous=JSON.parse(raw)?.barnRevision===undefined;}catch{}if(previous)storage.setItem(BARN_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(BARN_REMOVAL_BACKUP_KEY)){let previous=false;try{const prev=JSON.parse(raw);previous=prev?.activeLocation==='barn'&&prev.barnInteriorRevision!==1;}catch{}if(previous)storage.setItem(BARN_REMOVAL_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(BARN_PLACEMENT_BACKUP_KEY)){let previous=false;try{previous=JSON.parse(raw)?.barnPlacementRevision===undefined;}catch{}if(previous)storage.setItem(BARN_PLACEMENT_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(BARN_EXPANSION_BACKUP_KEY)){let previous=false;try{previous=JSON.parse(raw)?.barnPlacementRevision!==2;}catch{}if(previous)storage.setItem(BARN_EXPANSION_BACKUP_KEY,raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-time-water')){let previous=false;try{const old=JSON.parse(raw);previous=old.dayClockMs===undefined||old.wateringWater===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-time-water',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-14-minute-day')){let previous=false;try{const old=JSON.parse(raw);previous=old.dayClockMs!==undefined&&old.clockDayMs!==DAY_MS;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-14-minute-day',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-fatigue')){let previous=false;try{previous=JSON.parse(raw).awakeMs===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-fatigue',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-barn-racks')){let previous=false;try{previous=JSON.parse(raw).barnInteriorRevision===1;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-barn-racks',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-rack-storage')){let previous=false;try{previous=JSON.parse(raw).rackStorage===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-rack-storage',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-tree-growth')){let previous=false;try{previous=JSON.parse(raw).treeRevision===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-tree-growth',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-stove-fire')){let previous=false;try{previous=JSON.parse(raw).stoveFuelMs===undefined;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-stove-fire',raw);}
 if(raw&&!storage.getItem(SAVE_KEY+':before-fence-sections')){let previous=true;try{previous=JSON.parse(raw)?.constructionRevision!==2;}catch{}if(previous)storage.setItem(SAVE_KEY+':before-fence-sections',raw);}
 storage.setItem(SAVE_KEY,serializeState(state));return true;
}catch{return false;}}
