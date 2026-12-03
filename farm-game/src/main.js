import {canSleep,sleepAtHome,enterHome,exitHome,homeAction} from './systems/HomeSystem.js';
import {PlayerSystem,facingTile,activeTileAt} from './systems/PlayerSystem.js';
import {ControlSystem} from './systems/ControlSystem.js';
import {CROPS,SELL_PRICES} from './config/crops.js';
import {shippingTotal,transferShipping,buySeeds} from './systems/ShippingSystem.js';
import {isRipe} from './systems/FarmingSystem.js';
import {CONFIG} from './config/game.js';
import {LOCATIONS} from './config/locations.js';
import {createState} from './core/GameState.js';
import {applyTool} from './systems/ToolSystem.js';
import {skillThreshold} from './systems/SkillSystem.js';
import {TOOL_RULES,SKILL_NAMES,MAX_SKILL_LEVEL} from './config/tools.js';
import {loadLocal,saveLocal,serializeState,deserializeState} from './systems/SaveSystem.js';
import {tileAt} from './systems/WorldSystem.js';
import {locationAt,isLocationOpen} from './systems/LocationSystem.js';
import {calendarAt} from './systems/CalendarSystem.js';
import {CameraSystem} from './systems/CameraSystem.js';
import {AssetManager} from './rendering/AssetManager.js';
import {render} from './rendering/TileRenderer.js';
import {devStorage,installDevPanel} from './systems/DevSystem.js';
const devEnabled=document.querySelector('meta[name="farm-dev-enabled"]')?.content==='true'&&new URLSearchParams(location.search).get('dev')==='1';
let storage;try{storage=devStorage(window.localStorage,devEnabled);}catch{}
const loaded=loadLocal(storage);let state=loaded.state,saveOK=loaded.ok;
const player=new PlayerSystem(state);
const camera=new CameraSystem(),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),assets=new AssetManager();let grid=false,debug=false,frames=0,last=performance.now(),fps=0;const $=id=>document.getElementById(id);
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const w=r.width>=r.height?CONFIG.width:CONFIG.height;camera.resize(w,w*r.height/r.width);centerPlayer();const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(canvas.width/camera.w,0,0,canvas.height/camera.h,0,0);}
new ResizeObserver(resize).observe(canvas);resize();
function status(msg){const el=$('status');if(el.textContent!==msg)el.textContent=msg;}
const seasonNames={spring:'Весна',summer:'Лето',autumn:'Осень',winter:'Зима'};
const itemNames={wheatSeed:'🌱 Семена пшеницы',potatoSeed:'🌱 Семена картофеля',wheat:'🌾 Пшеница',potato:'🥔 Картофель',wood:'🪵 Древесина',stone:'🪨 Камень',coal:'Уголь'};
function updateHUD(){
 $('energy').textContent=`${state.energy}/${state.maxEnergy}`;$('coins').textContent=state.coins;$('seeds').textContent=state.inventory.wheatSeed+state.inventory.potatoSeed;
 $('energyFill').style.width=`${100*state.energy/state.maxEnergy}%`;
 $('hp').textContent=`${state.hp}/${state.maxHp}`;$('hpFill').style.width=`${100*state.hp/state.maxHp}%`;$('hpTrack').setAttribute('aria-valuenow',String(state.hp));
 const cal=calendarAt(state.day);$('season').textContent=seasonNames[cal.season];$('day').textContent=`День ${cal.seasonDay}/${CONFIG.seasonDays}`;$('day').title=`Год ${cal.year}, день ${state.day}`;
 $('saveStatus').textContent=saveOK?'✓ Локально':'⚠ Нет автосохранения';
 $('saveDetails').textContent=saveOK?'Автосохранение при движении, после действий и смены дня. Оно привязано к браузеру и адресу файла. Сделай резервную копию перед обновлением сборки.':'Автосохранение недоступно. Скопируй код резервной копии и сохрани его в заметках.';
}
function commit(){saveOK=saveLocal(storage,state);updateHUD();}
let lastInsideControls=null;
const actionLabels={axe:['🪓','Рубить'],pickaxe:['⛏','Добыть'],hoe:['⚒','Вспахать'],wateringCan:['💧','Полить'],harvest:['🌾','Собрать']};
function updateActionButton(){
 const tool=state.selectedTool,action=homeAction(state,player.aim||player.direction),inside=state.activeLocation==='home';
 const label=action==='enter'?['🚪','Войти']:action==='exit'?['🚪','Выйти']:action==='sleep'?['🌙','Спать']:inside?['✋','Действие']:tool?.startsWith('seed:')?['🌱','Посадить']:actionLabels[tool]||['✋','Действие'];
 if($('actionLabel').textContent!==label[1]){$('actionIcon').textContent=label[0];$('actionLabel').textContent=label[1];$('actionButton').setAttribute('aria-label',label[1]);}
 if(lastInsideControls!==inside){lastInsideControls=inside;document.querySelectorAll('[data-tool]').forEach(t=>{t.disabled=inside;});}
}
function selectTool(tool){
 if(state.activeLocation==='home')tool=null;
 if(player.actionTime>0)player.cancel();
 actionQueued=false;state.selectedTool=tool;
 document.querySelectorAll('[data-tool]').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.tool===tool||(t.dataset.tool==='seed'&&tool?.startsWith('seed:')))));
 updateActionButton();
}
let actionQueued=false;
const modalOpen=()=>!!document.querySelector('dialog[open]');
function queueAction(){if(!modalOpen()&&!document.hidden&&player.actionTime<=0)actionQueued=true;}
function performAction(){
 if(player.actionTime>0||modalOpen())return;
 const direction=player.aim||player.direction,home=homeAction(state,direction);
 if(home==='enter'||home==='exit'){
  const changed=home==='enter'?enterHome(state,direction):exitHome(state,direction);
  if(changed){controls.clear();player.reset(state);player.direction=home==='enter'?'up':'down';selectTool(null);centerPlayer();commit();status(home==='enter'?'Дом · выход внизу по центру; сон у кровати в верхнем левом углу.':'Усадьба · у крыльца');}
  return;
 }
 if(state.activeLocation==='home'){if(home==='sleep')openHome();else status('Дом · выход внизу по центру; сон у кровати в верхнем левом углу.');return;}
 const s=facingTile(state,direction),tool=state.selectedTool;
 state.selectedTile=s;
 if(!s||!s.open){status('За пределами карты');return;}
 if(s.object?.type==='fence'){status('Деревянный забор.');return;}
 if(s.pond){status(s.object?'В воду и заросли нельзя зайти.':s.terrain==='pier'?'Фермер на пирсе.':'Берег пруда.');return;}
 if(s.landmark){
  if(s.landmark.id==='home')status('Вход в дом — у крыльца справа.');
  else if(s.landmark.id==='shipping')openShipping();
  else if(s.landmark.id==='well')status('Колодец.');
  return;
 }
 if(tool){
  const checked=applyTool(state,tool,s.x,s.y,true);if(!checked.ok){status(checked.message);return;}
  status(checked.message);
  player.animate(tool,()=>{const result=applyTool(state,tool,s.x,s.y);if(result.ok){player.effects.hit(tool,s.x,s.y,player.x,player.y,!result.destroyed);if(result.destroyed?.type==='tree')player.fallTree(s.x,s.y,result.destroyed.variant,calendarAt(state.day).season);state.selectedTile=tileAt(state,s.x,s.y);commit();}status(result.message);});return;
 }
 if(s.crop){status(`${CROPS[s.crop.type].name} · ${s.crop.rotten?'сгнило':isRipe(s.crop)?'созрело':s.crop.growthDays+'/'+CROPS[s.crop.type].days+' дней'} · ${s.watered?'полито':'сухо'}`);return;}
 status(s.object?'Осмотр: '+(s.object.type==='tree'?'дерево':'камень'):'Выбери инструмент для действия.');
}
const controls=new ControlSystem($('moveStick'),$('stickKnob'),$('actionButton'),queueAction,modalOpen);
// Map input is intentionally disabled: the camera follows the farmer only.
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{
 if(state.activeLocation==='home')return;const tool=b.dataset.tool;if(tool==='seed'){player.cancel();openSeeds();return;}if(state.selectedTool===tool){selectTool(null);status('Стик — движение. Кнопка справа — действие перед фермером.');return;}
 selectTool(tool);status(tool==='harvest'?'Сбор: повернись к растению и нажми кнопку справа.':`${b.textContent.trim()} · ${TOOL_RULES[tool].hits?TOOL_RULES[tool].hits+' ударов · '+TOOL_RULES[tool].energy+' ⚡ за объект':TOOL_RULES[tool].energy+' ⚡ за действие'}.`);
}));
function openSeeds(){const list=$('seedList');list.replaceChildren();for(const [id,c] of Object.entries(CROPS)){const b=document.createElement('button');b.className='wide';b.textContent=`${c.name} · ${state.inventory[c.seed]} шт. · ${c.days} дн. · ${c.seasons.map(k=>seasonNames[k]).join(', ')}`;b.onclick=()=>{selectTool('seed:'+id);$('seedDialog').close();status(`${c.name}: повернись к вспаханной грядке и нажми «Посадить»${c.seasons.includes(calendarAt(state.day).season)?'':' · Вне сезона!'}`);};list.append(b);}$('seedDialog').showModal();}
$('closeSeed').onclick=()=>$('seedDialog').close();
function quantity(max){const el=document.createElement('input');el.type='number';el.min='1';el.max=String(max);el.step='1';el.value='1';el.inputMode='numeric';el.setAttribute('aria-label','Количество');return el;}
function renderShop(){const list=$('shopList');list.replaceChildren();$('shopCoins').textContent=state.coins;for(const [id,c] of Object.entries(CROPS)){const row=document.createElement('div');row.className='tradeRow';const label=document.createElement('div');label.textContent=`${c.name} · ${c.buy} 🪙/шт.`;const hint=document.createElement('small');hint.textContent=`${c.days} дн. · ${c.seasons.map(k=>seasonNames[k]).join(', ')} · в наличии ${state.inventory[c.seed]}`;label.append(hint);const controls=document.createElement('div');controls.className='tradeControls';const input=quantity(Math.floor(state.coins/c.buy));const b=document.createElement('button');b.textContent='Купить';b.disabled=state.coins<c.buy;b.onclick=()=>{if(buySeeds(state,id,Number(input.value))){commit();renderShop();$('shopMessage').textContent='Семена получены.';}else $('shopMessage').textContent='Проверь количество и монеты.';};controls.append(input,b);row.append(label,controls);list.append(row);}}
$('shopToggle').onclick=()=>{$('inventoryDialog').close();player.cancel();$('shopMessage').textContent='';renderShop();$('shopDialog').showModal();};$('closeShop').onclick=()=>$('shopDialog').close();
function moveItem(id,n,toBox){if(transferShipping(state,id,n,toBox)){commit();renderShipping();$('shipMessage').textContent=toBox?'Добавлено в ларь.':'Возвращено в инвентарь.';}else $('shipMessage').textContent='Проверь количество.';}
function dragItem(handle,id,input,toBox){let ghost=null,active=null;const clear=()=>{ghost?.remove();ghost=null;active=null;};handle.addEventListener('pointerdown',e=>{if(e.button!==0||active!==null)return;active=e.pointerId;handle.setPointerCapture(e.pointerId);ghost=document.createElement('div');ghost.className='dragGhost';ghost.textContent=`${itemNames[id]} × ${input.value}`;$('shippingDialog').append(ghost);ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';});handle.addEventListener('pointermove',e=>{if(active!==e.pointerId||!ghost)return;ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';});handle.addEventListener('pointerup',e=>{if(active!==e.pointerId)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.shipZone');clear();if(target?.id===(toBox?'shipBox':'shipInventory'))moveItem(id,Number(input.value),toBox);});handle.addEventListener('pointercancel',clear);handle.addEventListener('lostpointercapture',clear);}
function renderShipping(){for(const [node,items,toBox] of [[$('shipFrom'),state.inventory,true],[$('shipTo'),state.shipping.items,false]]){node.replaceChildren();let count=0;for(const [id,n] of Object.entries(items)){if(!n||!Object.hasOwn(SELL_PRICES,id))continue;count++;const row=document.createElement('div');row.className='tradeRow';const label=document.createElement('div');label.textContent=`${itemNames[id]} × ${n}`;const small=document.createElement('small');small.textContent=`${SELL_PRICES[id]} 🪙/шт.`;label.append(small);const handle=document.createElement('button');handle.className='dragHandle';handle.textContent='⋮⋮';handle.setAttribute('aria-label','Перетащить '+itemNames[id]);const controls=document.createElement('div');controls.className='tradeControls';const input=quantity(n);const all=document.createElement('button');all.textContent='Все';all.onclick=()=>{input.value=n;};const b=document.createElement('button');b.textContent=toBox?'В ларь':'Вернуть';b.onclick=()=>moveItem(id,Number(input.value),toBox);controls.append(input,all,b);row.append(label,handle,controls);node.append(row);dragItem(handle,id,input,toBox);}if(!count){const empty=document.createElement('small');empty.textContent='Пусто';node.append(empty);}}$('shipTotal').textContent=shippingTotal(state);}
function openShipping(){$('shipMessage').textContent='';renderShipping();$('shippingDialog').showModal();}
$('closeShipping').onclick=()=>$('shippingDialog').close();
function itemRow(parent,label,value){const row=document.createElement('div');row.className='itemRow';const name=document.createElement('span'),count=document.createElement('strong');name.textContent=label;count.textContent=value;row.append(name,count);parent.append(row);}
$('inventoryToggle').onclick=()=>{player.cancel();const list=$('inventoryList');list.replaceChildren();for(const [id,n] of Object.entries(state.inventory))itemRow(list,itemNames[id],n);$('inventoryDialog').showModal();};
$('closeInventory').onclick=()=>$('inventoryDialog').close();
$('skillsToggle').onclick=()=>{const list=$('skillsList');list.replaceChildren();for(const [id,s] of Object.entries(state.skills)){const row=document.createElement('div');row.className='skillRow';const title=document.createElement('strong');title.textContent=`${SKILL_NAMES[id]} · ур. ${s.level}`;const info=document.createElement('small');const max=s.level===MAX_SKILL_LEVEL;info.textContent=max?'Максимальный уровень':`${s.xp} / ${skillThreshold(s.level)} XP`;const bar=document.createElement('div'),fill=document.createElement('div');bar.className='skillTrack';fill.style.width=`${max?100:s.xp/skillThreshold(s.level)*100}%`;bar.append(fill);row.append(title,info,bar);list.append(row);}$('inventoryDialog').close();$('skillsDialog').showModal();};
$('closeSkills').onclick=()=>$('skillsDialog').close();
function openHome(){if(!canSleep(state))return;player.cancel();$('daySummary').textContent=`День ${state.day} завершится. Осталось ${state.energy} энергии. К выплате ${shippingTotal(state)} монет.`;$('dayDialog').showModal();}
$('closeDay').onclick=()=>$('dayDialog').close();
$('confirmDay').onclick=()=>{if(!$('dayDialog').open)return;const report=sleepAtHome(state);if(!report){$('dayDialog').close();status('Подойди к кровати, чтобы спать.');return;}const wakeDirection=player.direction;player.reset(state);player.direction=wakeDirection;selectTool(null);centerPlayer();$('dayDialog').close();commit();status(`День ${state.day} · +${report.payout} 🪙 · созрело ${report.ripe} · сгнило ${report.rotten}`);};
$('viewToggle').onclick=()=>{$('inventoryDialog').close();$('viewDialog').showModal();};$('closeView').onclick=()=>$('viewDialog').close();
$('saveToggle').onclick=()=>{$('inventoryDialog').close();$('saveText').value='';$('backupStatus').textContent='';$('saveDialog').showModal();};
$('closeSave').onclick=()=>$('saveDialog').close();
$('exportSave').onclick=()=>{$('saveText').value=serializeState(state);$('saveText').focus();$('saveText').select();$('backupStatus').textContent='Скопируй выделенный код в заметки.';};
$('importSave').onclick=()=>{try{const next=deserializeState($('saveText').value.trim());state=next;player.reset(state);selectTool(null);camera.reset();centerPlayer();commit();$('backupStatus').textContent=saveOK?'Прогресс восстановлен и сохранён.':'Прогресс восстановлен в памяти, автосохранение недоступно.';status('Прогресс восстановлен');}catch{$('backupStatus').textContent='Неверный или несовместимый код. Текущий прогресс не изменён.';}};
$('resetGame').onclick=()=>$('resetDialog').showModal();$('cancelReset').onclick=()=>$('resetDialog').close();
$('confirmReset').onclick=()=>{state=createState();player.reset(state);camera.reset();centerPlayer();selectTool(null);$('resetDialog').close();$('saveDialog').close();commit();status('Новая игра');};
function centerPlayer(){camera.follow(player,state.activeLocation);}
$('grid').onclick=()=>{grid=!grid;$('grid').setAttribute('aria-pressed',String(grid));};$('debugToggle').onclick=()=>{debug=!debug;$('debug').hidden=!debug;$('debugToggle').setAttribute('aria-pressed',String(debug));};
window.addEventListener('pagehide',()=>{controls.clear();actionQueued=false;saveLocal(storage,state);});window.addEventListener('blur',()=>{actionQueued=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden){actionQueued=false;saveLocal(storage,state);}});
if(devEnabled)installDevPanel({state:()=>state,diagnostics:()=>({fps,zoom:camera.zoom,loaded:assets.images.size,selected:state.selectedTile?{x:state.selectedTile.x,y:state.selectedTile.y}:null}),cancel:()=>player.cancel(),commit,reset:next=>{state=next;player.reset(state);selectTool(null);camera.reset();centerPlayer();commit();},toggleFPS:()=>$('debugToggle').click(),toggleGrid:()=>$('grid').click()});
centerPlayer();if(saveOK)saveOK=saveLocal(storage,state);updateHUD();updateActionButton();status(state.activeLocation==='home'?'Дом · выход внизу по центру; сон у кровати в верхнем левом углу.':'Стик — движение. Кнопка справа — действие перед фермером.');
let prevFrame=performance.now(),positionDirty=false,lastPositionSave=0;
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-prevFrame)/1000));prevFrame=now;
 const blocked=modalOpen()||document.hidden;
 if(blocked){controls.clear();actionQueued=false;}
 const wasMoving=player.moving;player.stop();
 if(!blocked&&player.actionTime<=0){
  if(actionQueued){actionQueued=false;performAction();}
  else if(controls.direction){
   const oldX=Math.round(state.player.x),oldY=Math.round(state.player.y);
   if(player.move(controls.direction,dt)){
    positionDirty=true;
    const x=Math.round(state.player.x),y=Math.round(state.player.y);
    if(x!==oldX||y!==oldY){const q=activeTileAt(state,x,y);if(q?.pond)status(q.terrain==='pier'?'Фермер на пирсе.':'Берег пруда.');}
   }
   else {const q=facingTile(state,player.aim||player.direction);if(q?.pond&&q.object)status('В воду и заросли нельзя зайти.');}
  }
 }
 player.update(dt);
 if(positionDirty&&((wasMoving&&!player.moving)||now-lastPositionSave>=1000)){commit();positionDirty=false;lastPositionSave=now;}
 centerPlayer();if(player.actionTime<=0)state.selectedTile=state.activeLocation==='home'?null:facingTile(state,player.aim||player.direction);updateActionButton();
 const count=render(ctx,camera,state,grid,assets,player);frames++;if(now-last>=500){fps=Math.round(frames*1000/(now-last));frames=0;last=now;if(debug){const s=state.selectedTile;$('debug').textContent=`FPS ${fps} | Z ${camera.zoom.toFixed(2)} | X ${Math.floor(camera.x/64)} Y ${Math.floor(camera.y/64)} | Тайлов ${count} | Выбор ${s?`${s.x},${s.y}`:'—'}`;}}
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
