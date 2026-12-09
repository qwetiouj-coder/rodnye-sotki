import {shopAction,transitionShop} from './systems/ShopSystem.js';
import {villageTransition} from './systems/VillageSystem.js';
import {placeIrrigation,removeIrrigation,toggleIrrigationPump,waterIrrigation} from './systems/IrrigationSystem.js';
import {transitionForest} from './systems/ForestSystem.js';
import {sleepDialFrame,renderSleepDial} from './ui/SleepDial.js';
import {placeBuiltFence} from './systems/BuildSystem.js';
import {SLOT_ITEMS,ACTIVE_SLOTS,syncSlots,moveSlot,activeToolAvailable} from './systems/InventoryLayout.js';
import {InventoryUI,itemIcon,renderItemIcon,installStaticIcons} from './ui/InventoryUI.js';
import {hideInteriorHotbar} from './systems/InteriorHUD.js';
import {nearestCrate,heldCrateItem,putCrateItem,takeCrateItem} from './systems/CrateSystem.js';
import {CratePopup} from './ui/CratePopup.js';
import {cellarAction,transitionCellar} from './systems/CellarSystem.js';
import {canSleep,sleepAtHome,enterHome,exitHome,homeAction,interactStove} from './systems/HomeSystem.js';
import {moveStorageSlot} from './systems/StorageSystem.js';
import {barnAction,enterBarn,exitBarn,facingRack} from './systems/BarnSystem.js';
import {PlayerSystem,facingTile,activeTileAt} from './systems/PlayerSystem.js';
import {ControlSystem} from './systems/ControlSystem.js';
import {CROPS,SELL_PRICES} from './config/crops.js';
import {shippingTotal,transferShipping,nextShippingDay} from './systems/ShippingSystem.js';
import {TRADE_CATALOG,isShopOpen,salePrice,tradeLimit,trade} from './systems/TradeSystem.js';
import {isRipe} from './systems/FarmingSystem.js';
import {collectDrops} from './systems/DropSystem.js';
import {CONFIG} from './config/game.js';
import {LOCATIONS} from './config/locations.js';
import {createState} from './core/GameState.js';
import {applyTool} from './systems/ToolSystem.js';
import {treeAge,treeStage,treeSpecies} from './systems/TreeSystem.js';
import {skillThreshold} from './systems/SkillSystem.js';
import {TOOL_RULES,SKILL_NAMES,MAX_SKILL_LEVEL} from './config/tools.js';
import {loadLocal,saveLocal,serializeState,deserializeState} from './systems/SaveSystem.js';
import {tileAt} from './systems/WorldSystem.js';
import {locationAt,isLocationOpen} from './systems/LocationSystem.js';
import {isFatigued} from './systems/EnergySystem.js';
import {weatherCloud} from './systems/WeatherSystem.js';
import {tickClock,clockLabel,daylight} from './systems/DaySystem.js';
import {canRefillWater,refillWater} from './systems/WaterSystem.js';
import {DAY_MS,SLEEP_MS} from './config/time-water.js';
import {calendarAt} from './systems/CalendarSystem.js';
import {CameraSystem} from './systems/CameraSystem.js';
import {AssetManager} from './rendering/AssetManager.js';
import {render} from './rendering/TileRenderer.js';
import {devStorage,installDevPanel,isDedicatedDevPath} from './systems/DevSystem.js';
const devEnabled=document.querySelector('meta[name="farm-dev-enabled"]')?.content==='true'&&(isDedicatedDevPath(location.pathname)||new URLSearchParams(location.search).get('dev')==='1');
let devClockSpeed=1,sleepAnimation=null;
let storage;try{storage=devStorage(window.localStorage,devEnabled,true);}catch{}
const loaded=loadLocal(storage);let state=loaded.state,saveOK=loaded.ok;
const player=new PlayerSystem(state);
const camera=new CameraSystem(),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),assets=new AssetManager();let grid=false,debug=false,frames=0,last=performance.now(),fps=0;const $=id=>document.getElementById(id);
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const w=r.width>=r.height?CONFIG.width:CONFIG.height;camera.resize(w,w*r.height/r.width);centerPlayer();const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(canvas.width/camera.w,0,0,canvas.height/camera.h,0,0);}
new ResizeObserver(resize).observe(canvas);resize();
let statusUntil=0;
function status(msg=''){if(!msg){$('status').textContent='';$('status').hidden=true;statusUntil=0;}}
function showItemName(name){const el=$('status');el.textContent=name;el.hidden=!name;statusUntil=name?performance.now()+3000:0;}
function resourcePopup(gained){if(gained)player.lootPopups.push({...gained,age:0});}
const seasonNames={spring:'Весна',summer:'Лето',autumn:'Осень',winter:'Зима'};
const itemNames=Object.fromEntries(Object.entries(SLOT_ITEMS).map(([id,m])=>[id,m[0]]));
function updateClockHUD(){const tired=isFatigued(state);if($('fatigueIcon').hidden===tired){$('fatigueIcon').hidden=!tired;$('normalEnergyIcon').hidden=tired;$('energyTrack').setAttribute('aria-label',tired?'Энергия — переутомление, расход ×3':'Энергия');}const label=clockLabel(state);if($('clock').textContent!==label)$('clock').textContent=label;const light=['farm','forest_01','village_01'].includes(state.activeLocation)?daylight(state)*weatherCloud(state):1;const filter=light>=1?'none':`brightness(${(.24+.76*light).toFixed(3)}) saturate(${(.62+.38*light).toFixed(3)})`;if(canvas.style.filter!==filter)canvas.style.filter=filter;}
function updateHUD(){
 updateClockHUD();
 $('energy').textContent=`${state.energy}/${state.maxEnergy}`;$('coins').textContent=state.coins;syncSlots(state);if(state.selectedTool&&!activeToolAvailable(state,state.selectedTool)){state.selectedTool=null;updateActionButton();}inventoryUI.render();
 $('energyFill').style.width=`${100*state.energy/state.maxEnergy}%`;$('energyTrack').setAttribute('aria-valuenow',String(state.energy));
 $('hp').textContent=`${state.hp}/${state.maxHp}`;$('hpFill').style.width=`${100*state.hp/state.maxHp}%`;$('hpTrack').setAttribute('aria-valuenow',String(state.hp));
 const cal=calendarAt(state.day);$('season').textContent=seasonNames[cal.season];$('day').textContent=`День ${cal.seasonDay}/${CONFIG.seasonDays}`;$('day').title=`Год ${cal.year}, день ${state.day}`;
 $('saveStatus').textContent=saveOK?'✓ Локально':'⚠ Нет автосохранения';
 $('saveDetails').textContent=saveOK?'Автосохранение при движении, после действий и смены дня. Оно привязано к браузеру и адресу файла. Сделай резервную копию перед обновлением сборки.':'Автосохранение недоступно. Скопируй код резервной копии и сохрани его в заметках.';
}
let irrigationDir=0;
const irrigationArrows=['↑','→','↓','←'];
function commit(){waterIrrigation(state);saveOK=saveLocal(storage,state);updateHUD();}
const actionLabels={buildFence:'Поставить',buildFenceSection:'Поставить',axe:'Рубить',pickaxe:'Добыть',hoe:'Вспахать',wateringCan:'Полить',harvest:'Собрать',fertilizer:'Удобрить','seed:carrot':'Посадить','seed:beet':'Посадить','seed:onion':'Посадить','seed:wheat':'Посадить','seed:potato':'Посадить','seed:potatoProduce':'Посадить','seed:birch_catkin':'Посадить','seed:spruce_cone':'Посадить','seed:pine_cone':'Посадить'};
let lastActionKey=null;
function updateActionButton(){
 const tool=state.selectedTool,action=shopAction(state,player.aim||player.direction)||cellarAction(state,player.aim||player.direction)||barnAction(state,player.aim||player.direction)||homeAction(state,player.aim||player.direction),inside=!['farm','forest_01','village_01'].includes(state.activeLocation);
 const irrigationBuilding=state.activeLocation==='farm'&&!!tool?.startsWith('irrigation:'),rotating=irrigationBuilding&&['irrigation:pump','irrigation:sprinkler'].includes(tool);
 $('rotateIrrigation').hidden=!rotating;if(rotating){$('rotateIrrigation').textContent='Порт '+irrigationArrows[irrigationDir];$('rotateIrrigation').setAttribute('aria-label','Повернуть порт '+irrigationArrows[irrigationDir]);}
 const building=irrigationBuilding||['buildFence','buildFenceSection'].includes(tool)&&state.activeLocation==='farm';const special=building?null:canRefillWater(state,player.aim||player.direction)?['💧','Набрать']: (action==='enter'||action==='enterBarn'||action==='enterShop')?['↗','Войти']:(action==='exit'||action==='exitBarn'||action==='exitShop')?['↙','Выйти']:action==='talkZina'?['✦','Торговать']:action==='enterCellar'?['↓','Спуститься']:action==='exitCellar'?['↑','Подняться']:inside&&nearestCrate(state)&&heldCrateItem(state)?['↓','Положить']:action==='sleep'?['☾','Спать']:action==='openRack'?['▤','Открыть']:action==='stoveOpen'?['▤','Открыть']:action==='stoveClose'?['▣','Закрыть']:action==='stoveFuel'?['♨','Подложить дрова']:inside?['✦','Действие']:null;
 $('cancelBuild').hidden=!building;const q=facingTile(state,player.aim||player.direction),equipment=state.activeLocation==='farm'&&q?state.irrigation?.[q.x+','+q.y]:null;
 const label=(irrigationBuilding?'Установить':equipment&&tool==='axe'?'Убрать':equipment?.kind==='pump'&&!tool?'Насос':null)||special?.[1]||(tool==='axe'&&q?.object?.type==='builtFence'?'Разобрать':actionLabels[tool])||(!tool&&q?.crop?'Собрать':'Действие'),id=irrigationBuilding||!special?Object.keys(SLOT_ITEMS).find(k=>SLOT_ITEMS[k][2]===tool):null,key=label+'|'+id;
 if(key!==lastActionKey){lastActionKey=key;if(id)renderItemIcon($('actionIcon'),id);else $('actionIcon').textContent=special?.[0]||'✦';$('actionLabel').textContent=label;$('actionButton').setAttribute('aria-label',label);}
}
function selectTool(tool){
 irrigationDir=0;
 if(!['farm','forest_01','cellar'].includes(state.activeLocation)&&!(state.activeLocation==='home'&&tool==='wood'))tool=null;
 if(player.actionTime>0)player.cancel();
 actionQueued=false;state.selectedTool=tool&&activeToolAvailable(state,tool)?tool:null;
 inventoryUI.render();updateActionButton();
}
let actionQueued=false;
const modalOpen=()=>!!document.querySelector('dialog[open]');
function queueAction(){if(!modalOpen()&&!document.hidden&&player.actionTime<=0)actionQueued=true;}
function performAction(){
 if(player.actionTime>0||modalOpen())return;
 const shop=shopAction(state,player.aim||player.direction);
 if(shop==='enterShop'||shop==='exitShop'){if(transitionShop(state,player.aim||player.direction)){controls.clear();player.reset(state);player.direction=shop==='enterShop'?'up':'down';selectTool(null);centerPlayer();commit();showItemName(shop==='enterShop'?'Продукты':'Деревушка');}return;}
 if(state.activeLocation==='shop_interior'){if(shop==='talkZina')openShop();else status();return;}
 if(state.activeLocation==='village_01'){status();return;}
 const direction=player.aim||player.direction,home=homeAction(state,direction),barn=barnAction(state,direction);
 if(state.activeLocation==='farm'&&state.selectedTool?.startsWith('irrigation:')){const q=facingTile(state,direction);if(!q)return;const r=placeIrrigation(state,state.selectedTool.slice(11),q.x,q.y,irrigationDir);if(r.ok)commit();showItemName(r.message);return;}
 if(state.activeLocation==='farm'&&state.selectedTool==='axe'){const q=facingTile(state,direction);if(q&&state.irrigation?.[q.x+','+q.y]){const r=removeIrrigation(state,q.x,q.y);if(r.ok)commit();showItemName(r.message);updateActionButton();return;}}
 if(state.activeLocation==='farm'&&['buildFence','buildFenceSection'].includes(state.selectedTool)){const q=facingTile(state,direction);const result=q?placeBuiltFence(state,q.x,q.y):{ok:false,message:'За пределами карты'};if(result.ok)commit();showItemName(result.message);return;}
 const cellar=cellarAction(state,direction);if(cellar){if(transitionCellar(state,direction)){controls.clear();player.reset(state);player.direction='left';selectTool(null);centerPlayer();commit();showItemName(state.activeLocation==='cellar'?'Кладовка':'Дом');}return;}
 if(state.activeLocation==='cellar'){if(nearestCrate(state)&&heldCrateItem(state)){if(putCrateItem(state)){commit();showItemName('Стопка в ящике');}else showItemName('Ящик заполнен');}else status();return;}
 if(barn==='openRack'){openRack(facingRack(state,direction));return;}
 if(barn){const entered=barn==='enterBarn',changed=entered?enterBarn(state,direction):exitBarn(state,direction);if(changed){controls.clear();player.reset(state);player.direction=entered?'up':'down';selectTool(null);centerPlayer();commit();status();}return;}
 if(state.activeLocation==='barn'){status();return;}
 if(home==='enter'||home==='exit'){
  const changed=home==='enter'?enterHome(state,direction):exitHome(state,direction);
  if(changed){controls.clear();player.reset(state);player.direction=home==='enter'?'up':'down';selectTool(null);centerPlayer();commit();status();}
  return;
 }
 if(state.activeLocation==='home'){if(home==='sleep')openHome();else if(home?.startsWith('stove')){if(interactStove(state,direction)){commit();showItemName(home==='stoveFuel'?'Дрова в печи':home==='stoveOpen'?'Печь открыта':'Печь закрыта');updateActionButton();}else showItemName('Печь заполнена или нет дров');}else status();return;}
 const s=facingTile(state,direction),tool=state.selectedTool|| (s?.crop?'harvest':null);
 state.selectedTile=s;
 if(!s||!s.open){status('За пределами карты');return;}
 if(state.activeLocation==='farm'&&!tool&&state.irrigation?.[s.x+','+s.y]?.kind==='pump'){const r=toggleIrrigationPump(state,s.x,s.y);if(r.ok)commit();showItemName(r.message);return;}
 if(s.object?.type==='protectedTree'){showItemName(tool?.startsWith('seed:')?'Для посадки нужна свободная трава':'Старая сосна — рубить нельзя');return;}
 if(s.object?.type==='fence'){showItemName('Забор окружения — нельзя разобрать');return;}
 if(s.pond){if(refillWater(state,direction)){commit();showItemName('Лейка наполнена');}else status(s.object?'В воду и заросли нельзя зайти.':s.terrain==='pier'?'Пирс.':'Берег пруда.');return;}
 if(s.landmark){
  if(s.landmark.id==='home')status('Вход в дом — у крыльца справа.');
  else if(s.landmark.id==='shipping')openShipping();
  else if(s.landmark.id==='well'){if(refillWater(state,direction)){commit();showItemName('Лейка наполнена');}else status();}
  else if(s.landmark.id==='barn')status('Сарай. Вход через ворота.');
  return;
 }
 if(tool){
  const checked=applyTool(state,tool,s.x,s.y,true);if(!checked.ok){if(tool==='wateringCan'&&state.wateringWater===0)showItemName('Лейка пуста — набери воду в колодце или пруду');else if(isFatigued(state)&&checked.message.includes('энергии'))showItemName('Переутомление — отдохни в кровати');else showItemName(checked.message);return;}
  status(checked.message);
  player.animate(tool,()=>{const result=applyTool(state,tool,s.x,s.y);if(result.ok){player.effects.hit(tool,s.x,s.y,player.x,player.y,!result.destroyed);if(result.destroyed?.type==='tree')player.fallTree(s.x,s.y,result.destroyed.variant,calendarAt(state.day).season,result.destroyed.age);state.selectedTile=activeTileAt(state,s.x,s.y);resourcePopup(result.gained);commit();}if(s.object?.type==='builtFence')showItemName(result.message);else if(tool==='fertilizer')showItemName(result.message);else status(result.message);});return;
 }
 if(s.crop){status(`${CROPS[s.crop.type].name} · ${s.crop.rotten?'засохло':isRipe(s.crop)?'созрело':s.crop.growthDays+'/'+CROPS[s.crop.type].days+' дней'} · ${s.watered?'полито':'сухо'}`);return;}
 if(s.object?.type==='tree'){const age=treeAge(s.object);status((treeSpecies(s.object)==='pine'?'Сосна':treeSpecies(s.object)==='spruce'?'Ель':'Берёза')+' · '+['Семечко','Росток','Саженец','Молодое дерево','Подросшее дерево','Взрослое дерево'][treeStage(s.object)]+' · '+age+'/28 дней роста'+(age<28&&calendarAt(state.day).season==='winter'?' · рост приостановлен':''));return;}
 status(s.object?'Осмотр: камень':'Выбери инструмент для действия.');
}
const controls=new ControlSystem($('moveStick'),$('stickKnob'),$('actionButton'),queueAction,modalOpen);
// Map input is intentionally disabled: the camera follows the farmer only.
function selectActiveSlot(i){
 const id=syncSlots(state)[i];if(state.activeLocation==='cellar'){const tool=id?'crate:'+id:null;selectTool(state.selectedTool===tool?null:tool);showItemName(id?SLOT_ITEMS[id][0]:'');return;}if(!['farm','forest_01'].includes(state.activeLocation)&&!(state.activeLocation==='home'&&id==='wood'))return;
 const tool=state.activeLocation==='home'&&id==='wood'?'wood':SLOT_ITEMS[id]?.[2];
 if(!tool){selectTool(null);showItemName(id?SLOT_ITEMS[id][0]:'');return;}
 if(state.selectedTool===tool){selectTool(null);status();return;}
 selectTool(tool);showItemName(state.activeLocation==='forest_01'?SLOT_ITEMS[id][0]:tool==='buildFence'?'Строительство: 1 древесина за секцию':tool==='buildFenceSection'?'Строительство: готовая секция забора':SLOT_ITEMS[id][0]);
}
const inventoryUI=new InventoryUI({state:()=>state,select:selectActiveSlot,move:(from,to,amount=null)=>{if(inventoryUI.rackId?moveStorageSlot(state,inventoryUI.rackId,from,to,amount):moveSlot(state,from,to)){if(state.selectedTool&&!activeToolAvailable(state,state.selectedTool))selectTool(null);commit();}},dialog:$('inventoryDialog'),hotbar:$('hotbar'),active:$('activeSlots'),bag:$('inventoryList'),hint:$('slotHint'),capacity:$('capacity'),rack:$('rackSlots'),rackCapacity:$('rackCapacity')});
const cratePopup=new CratePopup($('viewport'),(id,i)=>{if(!modalOpen()&&takeCrateItem(state,id,i)){commit();showItemName('Стопка получена');}});
installStaticIcons();
$('rotateIrrigation').onclick=()=>{irrigationDir=(irrigationDir+1)%4;updateActionButton();};
$('cancelBuild').onclick=()=>{selectTool(null);showItemName('Строительство отменено');};
function quantity(max){const el=document.createElement('input');el.type='number';el.min='1';el.max=String(max);el.step='1';el.value='1';el.inputMode='numeric';el.setAttribute('aria-label','Количество');return el;}
let shopMode='buy';
 function openShop(){if(!isShopOpen(state)){showItemName('Зина: магазин открыт с 08:00 до 18:00');return;}player.cancel();controls.clear();actionQueued=false;shopMode='buy';$('shopMessage').textContent='';renderShop();$('shopDialog').showModal();}
 function renderShop(){
  const list=$('shopList');list.replaceChildren();$('shopCoins').textContent=state.coins;
  $('shopBuy').setAttribute('aria-pressed',String(shopMode==='buy'));$('shopSell').setAttribute('aria-pressed',String(shopMode==='sell'));
  for(const [id,entry] of Object.entries(TRADE_CATALOG)){
   const price=shopMode==='buy'?entry.buy:salePrice(state,id),max=tradeLimit(state,id,shopMode);
   if(!price||(shopMode==='sell'&&!state.inventory[id]))continue;
   const row=document.createElement('div');row.className='tradeRow';const label=document.createElement('div');
   if(SLOT_ITEMS[id]?.[1])label.append(itemIcon(SLOT_ITEMS[id][1]));
   label.append(document.createTextNode(' '+itemNames[id]+' · '+price+' '),itemIcon('coin'),document.createTextNode('/шт.'));
   const hint=document.createElement('small');hint.textContent='У вас: '+state.inventory[id]+' · доступно: '+max;if(id==='fertilizer')hint.textContent+=' · +1 к урожаю, один раз на растение';else if(shopMode==='buy'){const crop=Object.values(CROPS).find(c=>c.seed===id);if(crop)hint.textContent+=' · '+crop.days+' дн. · '+crop.seasons.map(season=>seasonNames[season]).join(', ');}label.append(hint);
   const controls=document.createElement('div');controls.className='tradeControls';const input=quantity(Math.max(1,max)),all=document.createElement('button'),b=document.createElement('button');
   all.textContent='Макс.';all.disabled=!max;b.disabled=!max;input.disabled=!max;
   const update=()=>{const n=Number(input.value),valid=Number.isSafeInteger(n)&&n>=1&&n<=max;b.disabled=!valid;b.textContent=(shopMode==='buy'?'Купить':'Продать')+(valid?' · '+price*n:'');};
   input.addEventListener('input',update);all.onclick=()=>{input.value=String(max);update();};
   b.onclick=()=>{if(!row.isConnected)return;if(trade(state,id,shopMode,Number(input.value))){commit();renderShop();$('shopMessage').textContent='Сделка завершена.';}else $('shopMessage').textContent='Сделка недоступна: проверь количество, место, монеты и время.';};
   update();controls.append(input,all,b);row.append(label,controls);list.append(row);
  }
  if(!list.children.length)list.textContent='Нет товаров для продажи.';
 }
 $('shopBuy').onclick=()=>{shopMode='buy';$('shopMessage').textContent='';renderShop();};
 $('shopSell').onclick=()=>{shopMode='sell';$('shopMessage').textContent='';renderShop();};
 $('closeShop').onclick=()=>$('shopDialog').close();
 function moveItem(id,n,toBox){if(transferShipping(state,id,n,toBox)){commit();renderShipping();$('shipMessage').textContent=toBox?'Добавлено в ларь.':'Возвращено в инвентарь.';}else $('shipMessage').textContent='Проверь количество.';}
function dragItem(handle,id,input,toBox){let ghost=null,active=null;const clear=()=>{ghost?.remove();ghost=null;active=null;};handle.addEventListener('pointerdown',e=>{if(e.button!==0||active!==null)return;active=e.pointerId;handle.setPointerCapture(e.pointerId);ghost=document.createElement('div');ghost.className='dragGhost';ghost.textContent=`${itemNames[id]} × ${input.value}`;$('shippingDialog').append(ghost);ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';});handle.addEventListener('pointermove',e=>{if(active!==e.pointerId||!ghost)return;ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';});handle.addEventListener('pointerup',e=>{if(active!==e.pointerId)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.shipZone');clear();if(target?.id===(toBox?'shipBox':'shipInventory'))moveItem(id,Number(input.value),toBox);});handle.addEventListener('pointercancel',clear);handle.addEventListener('lostpointercapture',clear);}
function renderShipping(){for(const [node,items,toBox] of [[$('shipFrom'),state.inventory,true],[$('shipTo'),state.shipping.items,false]]){node.replaceChildren();let count=0;for(const [id,n] of Object.entries(items)){if(!n||!Object.hasOwn(SELL_PRICES,id))continue;count++;const row=document.createElement('div');row.className='tradeRow';const label=document.createElement('div');if(SLOT_ITEMS[id]?.[1])label.append(itemIcon(SLOT_ITEMS[id][1]));label.append(document.createTextNode(` ${itemNames[id]} × ${n}`));const small=document.createElement('small');small.append(document.createTextNode(`${SELL_PRICES[id]} `),itemIcon('coin'),document.createTextNode('/шт.'));label.append(small);const handle=document.createElement('button');handle.className='dragHandle';handle.textContent='⋮⋮';handle.setAttribute('aria-label','Перетащить '+itemNames[id]);const controls=document.createElement('div');controls.className='tradeControls';const input=quantity(n);const all=document.createElement('button');all.textContent='Все';all.onclick=()=>{input.value=n;};const b=document.createElement('button');b.textContent=toBox?'В ларь':'Вернуть';b.onclick=()=>moveItem(id,Number(input.value),toBox);controls.append(input,all,b);row.append(label,handle,controls);node.append(row);dragItem(handle,id,input,toBox);}if(!count){const empty=document.createElement('small');empty.textContent='Пусто';node.append(empty);}}$('shipTotal').textContent=shippingTotal(state);const days=nextShippingDay(state.day)-state.day;$('shipSchedule').textContent='Следующий вывоз: через '+days+' дн. (Вт / Пт)';$('shipLast').textContent=state.shipping.lastPayout;}
function openShipping(){$('shipMessage').textContent='';renderShipping();$('shippingDialog').showModal();}
$('closeShipping').onclick=()=>$('shippingDialog').close();
function openRack(id){if(!id||!state.rackStorage[id])return;player.cancel();controls.clear();actionQueued=false;inventoryUI.cancel();inventoryUI.setRack(id);$('inventoryDialog').showModal();inventoryUI.render();}
$('inventoryToggle').onclick=()=>{player.cancel();controls.clear();actionQueued=false;inventoryUI.setRack(null);inventoryUI.cancel();$('inventoryDialog').showModal();inventoryUI.render();};
function closeInventory(){const dialog=$('inventoryDialog');if(!dialog.open)return;inventoryUI.cancel();dialog.close();inventoryUI.setRack(null);}
const closeInventoryButton=$('closeInventory');
let inventoryClosePointer=null, inventoryCloseClick=null;
// A touch release can close the modal before Chromium dispatches its compatibility click.
// Consume only that gesture's click, never a new deliberate press or keyboard activation.
document.addEventListener('pointerdown',()=>{inventoryCloseClick=null;},true);
document.addEventListener('click',e=>{const token=inventoryCloseClick;if(!token||performance.now()-token.time>800)return;const samePointer=e.pointerId===token.id&&e.pointerType===token.type;const compatibility=e.sourceCapabilities?.firesTouchEvents||e.pointerType==='touch'||e.pointerType==='pen';if((samePointer||compatibility)&&Math.hypot(e.clientX-token.x,e.clientY-token.y)<=12){inventoryCloseClick=null;e.preventDefault();e.stopImmediatePropagation();}},true);
closeInventoryButton.addEventListener('pointerdown',e=>{if(e.button!==0||inventoryClosePointer!==null)return;e.preventDefault();inventoryClosePointer=e.pointerId;closeInventoryButton.setPointerCapture(e.pointerId);});
closeInventoryButton.addEventListener('pointerup',e=>{if(e.pointerId!==inventoryClosePointer)return;e.preventDefault();inventoryClosePointer=null;const r=closeInventoryButton.getBoundingClientRect();if(closeInventoryButton.hasPointerCapture(e.pointerId))closeInventoryButton.releasePointerCapture(e.pointerId);if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){if(e.pointerType==='touch'||e.pointerType==='pen')inventoryCloseClick={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,time:performance.now()};closeInventory();}});
for(const event of ['pointercancel','lostpointercapture'])closeInventoryButton.addEventListener(event,e=>{if(e.pointerId===inventoryClosePointer)inventoryClosePointer=null;});
closeInventoryButton.onclick=()=>closeInventory();
$('skillsToggle').onclick=()=>{const list=$('skillsList');list.replaceChildren();for(const [id,s] of Object.entries(state.skills)){const row=document.createElement('div');row.className='skillRow';const title=document.createElement('strong');title.textContent=`${SKILL_NAMES[id]} · ур. ${s.level}`;const info=document.createElement('small');const max=s.level===MAX_SKILL_LEVEL;info.textContent=max?'Максимальный уровень':`${s.xp} / ${skillThreshold(s.level)} XP`;const bar=document.createElement('div'),fill=document.createElement('div');bar.className='skillTrack';fill.style.width=`${max?100:s.xp/skillThreshold(s.level)*100}%`;bar.append(fill);row.append(title,info,bar);list.append(row);}$('inventoryDialog').close();$('skillsDialog').showModal();};
$('closeSkills').onclick=()=>$('skillsDialog').close();
function openHome(){if(!canSleep(state))return;player.cancel();$('daySummary').textContent=`Сон 7 часов. ${clockLabel(state)} → ${clockLabel({dayClockMs:(state.dayClockMs+SLEEP_MS)%DAY_MS})}. Осталось ${state.energy} энергии.`;$('dayDialog').showModal();}
$('closeDay').onclick=()=>$('dayDialog').close();
$('confirmDay').onclick=()=>{if(!$('dayDialog').open||sleepAnimation)return;const start=state.dayClockMs,startDay=state.day,report=sleepAtHome(state);if(!report){$('dayDialog').close();return;}const wakeDirection=player.direction;player.reset(state);player.direction=wakeDirection;selectTool(null);controls.clear();actionQueued=false;centerPlayer();$('dayDialog').close();sleepAnimation={start,startDay,elapsed:0};renderSleepDial($('sleepScreen'),sleepDialFrame(startDay,start,0));$('wakeButton').hidden=true;$('sleepScreen').showModal();commit();status();};
$('sleepScreen').addEventListener('cancel',e=>e.preventDefault());
$('wakeButton').onclick=()=>{if(!sleepAnimation||$('wakeButton').hidden)return;sleepAnimation=null;$('sleepScreen').close();controls.clear();actionQueued=false;clockWasPaused=true;};
function updateSleepAnimation(elapsed){if(!sleepAnimation||document.hidden||!$('wakeButton').hidden)return;sleepAnimation.elapsed=Math.min(2400,sleepAnimation.elapsed+elapsed);const progress=sleepAnimation.elapsed/2400;renderSleepDial($('sleepScreen'),sleepDialFrame(sleepAnimation.startDay,sleepAnimation.start,progress));if(progress===1){$('wakeButton').hidden=false;$('wakeButton').focus();}}
$('viewToggle').onclick=()=>{$('inventoryDialog').close();$('viewDialog').showModal();};$('closeView').onclick=()=>$('viewDialog').close();
$('saveToggle').onclick=()=>{$('inventoryDialog').close();$('saveText').value='';$('backupStatus').textContent='';$('saveDialog').showModal();};
$('closeSave').onclick=()=>$('saveDialog').close();
$('exportSave').onclick=()=>{$('saveText').value=serializeState(state);$('saveText').focus();$('saveText').select();$('backupStatus').textContent='Скопируй выделенный код в заметки.';};
$('importSave').onclick=()=>{try{const next=deserializeState($('saveText').value.trim());state=next;player.reset(state);selectTool(null);camera.reset();centerPlayer();commit();$('backupStatus').textContent=saveOK?'Прогресс восстановлен и сохранён.':'Прогресс восстановлен в памяти, автосохранение недоступно.';status('Прогресс восстановлен');}catch{$('backupStatus').textContent='Неверный или несовместимый код. Текущий прогресс не изменён.';}};
$('resetGame').onclick=()=>$('resetDialog').showModal();$('cancelReset').onclick=()=>$('resetDialog').close();
$('confirmReset').onclick=()=>{state=createState();player.reset(state);camera.reset();centerPlayer();selectTool(null);$('resetDialog').close();$('saveDialog').close();commit();status('Новая игра');};
function centerPlayer(){camera.follow(player,state.activeLocation);const bar=$('hotbar'),hide=hideInteriorHotbar(state.activeLocation,player.y,bar.classList.contains('interior-hidden'));if(hide!==bar.classList.contains('interior-hidden')){bar.classList.toggle('interior-hidden',hide);bar.inert=hide;bar.setAttribute('aria-hidden',String(hide));}}
$('grid').onclick=()=>{grid=!grid;$('grid').setAttribute('aria-pressed',String(grid));};$('debugToggle').onclick=()=>{debug=!debug;$('debug').hidden=!debug;$('debugToggle').setAttribute('aria-pressed',String(debug));};
window.addEventListener('pagehide',()=>{controls.clear();actionQueued=false;saveLocal(storage,state);});window.addEventListener('blur',()=>{actionQueued=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden){actionQueued=false;saveLocal(storage,state);}clockWasPaused=true;});
if(devEnabled)installDevPanel({state:()=>state,diagnostics:()=>({fps,zoom:camera.zoom,loaded:assets.images.size,selected:state.selectedTile?{x:state.selectedTile.x,y:state.selectedTile.y}:null}),cancel:()=>player.cancel(),commit,reset:next=>{state=next;player.reset(state);selectTool(null);camera.reset();centerPlayer();commit();},clockSpeed:()=>devClockSpeed,setClockSpeed:n=>{devClockSpeed=devEnabled&&n===60?60:1;},toggleFPS:()=>$('debugToggle').click(),toggleGrid:()=>$('grid').click()});
centerPlayer();if(saveOK)saveOK=saveLocal(storage,state);updateHUD();updateActionButton();status();
let prevFrame=performance.now(),positionDirty=false,lastPositionSave=0,lastClockSave=prevFrame,clockWasPaused=true;
function frame(now){
 const elapsed=Math.max(0,now-prevFrame),dt=Math.min(.05,elapsed/1000);prevFrame=now;
 if(statusUntil&&now>=statusUntil)status();
 updateSleepAnimation(elapsed);
 const blocked=modalOpen()||document.hidden;
 if(!blocked&&!clockWasPaused){const wasTired=isFatigued(state),changed=tickClock(state,elapsed*devClockSpeed);if(changed||wasTired!==isFatigued(state)){commit();lastClockSave=now;}else if(now-lastClockSave>=5000){saveOK=saveLocal(storage,state);lastClockSave=now;}updateClockHUD();}clockWasPaused=blocked;
 if(blocked){controls.clear();actionQueued=false;}
 const wasMoving=player.moving;player.stop();
 if(!blocked&&player.actionTime<=0){
  if(actionQueued){actionQueued=false;performAction();}
  else if(controls.direction){
   const oldX=Math.round(state.player.x),oldY=Math.round(state.player.y);
   if(player.move(controls.direction,dt)){
    positionDirty=true;
    const x=Math.round(state.player.x),y=Math.round(state.player.y);
    if(x!==oldX||y!==oldY){const q=activeTileAt(state,x,y);if(q?.pond)status(q.terrain==='pier'?'Пирс.':'Берег пруда.');}
   }
   else {const q=facingTile(state,player.aim||player.direction);if(q?.pond&&q.object)status('В воду и заросли нельзя зайти.');}
   if(villageTransition(state,controls.direction)){const dir=state.activeLocation==='village_01'?'right':'left';controls.clear();player.reset(state);player.direction=dir;selectTool(null);centerPlayer();commit();positionDirty=false;showItemName(state.activeLocation==='village_01'?'Деревушка':'Усадьба');}
   else if(transitionForest(state,controls.direction)){const dir=state.activeLocation==='forest_01'?'left':'right';controls.clear();player.reset(state);player.direction=dir;selectTool(null);centerPlayer();commit();positionDirty=false;showItemName(state.activeLocation==='forest_01'?'Лес':'Усадьба');}
  }
 }
 player.update(dt);
 for(const n of player.lootPopups)n.age+=dt;player.lootPopups=player.lootPopups.filter(n=>n.age<1.8);
 if(!blocked&&player.actionTime<=0&&player.moving){const gained=collectDrops(state);if(gained.length){for(const item of gained)resourcePopup(item);commit();}}

 if(positionDirty&&((wasMoving&&!player.moving)||now-lastPositionSave>=1000)){commit();positionDirty=false;lastPositionSave=now;}
 centerPlayer();if(player.actionTime<=0)state.selectedTile=!['farm','forest_01'].includes(state.activeLocation)?null:facingTile(state,player.aim||player.direction);updateActionButton();
 const count=render(ctx,camera,state,grid,assets,player);cratePopup.update(state,camera,canvas,blocked);frames++;if(now-last>=500){fps=Math.round(frames*1000/(now-last));frames=0;last=now;if(debug){const s=state.selectedTile;$('debug').textContent=`FPS ${fps} | Z ${camera.zoom.toFixed(2)} | X ${Math.floor(camera.x/64)} Y ${Math.floor(camera.y/64)} | Тайлов ${count} | Выбор ${s?`${s.x},${s.y}`:'—'}`;}}
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
