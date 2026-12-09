import {advanceSnowdrifts} from './SnowdriftSystem.js';
import {calendarAt} from './CalendarSystem.js';
import {WEATHER_TYPES,forceWeather,weatherAt} from './WeatherSystem.js';
import {removeTree} from './TreeSystem.js';
import {CONFIG} from '../config/game.js';
import {CROPS} from '../config/crops.js';
import {tileAt} from '../systems/WorldSystem.js';
import {DAY_MS,WATER_CAPACITY} from '../config/time-water.js';
import {isFatigued} from './EnergySystem.js';
import {finishDay,clockLabel} from '../systems/DaySystem.js';
import {createState} from '../core/GameState.js';
import {ART_DATA} from '../config/art-data.js';
import {IRRIGATION_STOCK_LIMIT} from './IrrigationSystem.js';
export function isDedicatedDevPath(pathname){return typeof pathname==='string'&&/\/dev(?:\/index\.html|\/)?$/.test(pathname);}
export function devStorage(storage,enabled,inventoryChannel=false){if(!enabled||!storage)return storage;const prefix=inventoryChannel?'dev:inventory-v1:':'dev:';return {getItem:key=>storage.getItem(prefix+key)??(inventoryChannel?storage.getItem('dev:'+key):null),setItem:(key,value)=>storage.setItem(prefix+key,value)};}
export function devGrant(s,item,n){if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid quantity');if(item==='coins')s.coins=Math.min(Number.MAX_SAFE_INTEGER,s.coins+n);else if(Object.hasOwn(s.inventory,item))s.inventory[item]=Math.min(100000000,s.inventory[item]+n);else throw Error('Invalid item');}
export function devGrantIrrigation(s,kind,n){if(!['hose','splitter','pump','sprinkler'].includes(kind)||!Number.isSafeInteger(n)||n<1||n>1000)throw Error('Количество от 1 до 1000');const current=s.inventory[kind];if(current+n>IRRIGATION_STOCK_LIMIT)throw Error('Стопка слишком большая');s.inventory[kind]=current+n;return s.inventory[kind];}
export function devSetHour(s,hour){if(!Number.isFinite(hour)||hour<0||hour>=24)throw Error('Invalid hour');s.dayClockMs=DAY_MS*hour/24;}
export function devSetWater(s,water){if(!Number.isInteger(water)||water<0||water>WATER_CAPACITY)throw Error('Invalid water');s.wateringWater=water;}
export function devSeason(s,index){if(!Number.isInteger(index)||index<0||index>3)throw Error('Invalid season');const oldDay=s.day,year=Math.floor((s.day-1)/(4*CONFIG.seasonDays));s.day=year*4*CONFIG.seasonDays+index*CONFIG.seasonDays+1;for(const p of Object.values(s.tileOverrides))if(p.soil==='tilled'&&p.lastSoilActionDay!==undefined)p.lastSoilActionDay=Math.max(1,s.day-Math.max(0,oldDay-p.lastSoilActionDay));if(index!==3)s.snowdrifts=[];}
export function devClear(s){let count=0;for(let y=0;y<CONFIG.farmHeight;y++)for(let x=0;x<CONFIG.farmWidth;x++){const q=tileAt(s,x,y);if(q?.open&&!q.landmark&&['tree','rock'].includes(q.object?.type)){if(q.object.type==='tree')removeTree(s,x,y);else{s.tileOverrides[x+','+y]={...s.tileOverrides[x+','+y],object:null};delete s.tileOverrides[x+','+y].hits;}count++;}}return count;}
export function devRipen(s){let count=0;for(const p of Object.values(s.tileOverrides)){if(p.crop&&!p.crop.rotten){p.crop.growthDays=CROPS[p.crop.type].days;count++;}}return count;}
export function devSample(s){let count=0;for(const [row,[type,c]] of Object.entries(Object.entries(CROPS))){for(let stage=0;stage<6;stage++){const x=24+stage,y=18+Number(row),q=tileAt(s,x,y);if(!q?.open||q.terrain!=='grass'||q.landmark||q.object||q.crop)continue;s.tileOverrides[x+','+y]={...s.tileOverrides[x+','+y],soil:'tilled',decoration:null,lastSoilActionDay:s.day,watered:stage===3&&type==='wheat',crop:{type,growthDays:stage>=4?c.days:Math.min(stage,c.days-1),rotten:stage===5}};count++;}}return count;}
export function installDevPanel(api){
 const errors=[];const log=(kind,value)=>{errors.push({time:new Date().toISOString(),kind,message:String(value).slice(0,1000)});if(errors.length>50)errors.shift();};
 window.addEventListener('error',e=>log('error',e.message||'Resource error'));
 window.addEventListener('unhandledrejection',e=>log('rejection',e.reason));
 const make=(tag,text,parent)=>{const el=document.createElement(tag);if(text)el.textContent=text;parent?.append(el);return el;};
 const root=document.getElementById('game'),inv=document.getElementById('inventoryDialog');
 const marker=make('button','DEV',document.querySelector('.hud'));marker.id='devBadge';marker.setAttribute('aria-label','DEV — тестовый режим');
 const entry=make('button','DEV — панель тестирования',inv);entry.className='wide';entry.id='devToggle';
 const dialog=make('dialog','',root);dialog.id='devDialog';
 const head=make('div','',dialog);head.className='dialogHead';make('strong','DEV · тестовая ферма',head);
 const close=make('button','×',head);close.id='devClose';close.setAttribute('aria-label','Закрыть DEV');close.onclick=()=>dialog.close();
 const desc=make('p','Только тестовое сохранение',dialog);desc.className='hint devIsolation';
 const info=make('p','',dialog);info.id='devInfo';info.className='hint';
 const nav=make('nav','',dialog);nav.className='devTabs';nav.setAttribute('aria-label','Разделы DEV');
 const body=make('div','',dialog);body.className='devBody';
 const feedback=make('p','',dialog);feedback.id='devFeedback';feedback.setAttribute('role','status');
 const tabs=[['resources','Ресурсы'],['time','Время'],['weather','Погода'],['farm','Ферма'],['irrigation','Орошение'],['diagnostics','Диагностика']],panels={},tabButtons={},stockLabels={};let activeTab='resources';
 function switchTab(id){if(!panels[id])return;activeTab=id;for(const [key] of tabs){panels[key].hidden=key!==id;tabButtons[key].setAttribute('aria-pressed',String(key===id));}body.scrollTop=0;feedback.textContent='';}
 for(const [id,title] of tabs){const b=make('button',title,nav);b.type='button';b.id='devTab_'+id;b.setAttribute('aria-controls','devPanel_'+id);b.onclick=()=>switchTab(id);tabButtons[id]=b;const panel=make('section','',body);panel.id='devPanel_'+id;panel.setAttribute('aria-label',title);panels[id]=panel;}
 switchTab(activeTab);
 const refresh=()=>{const s=api.state();const d=api.diagnostics();info.textContent='День '+s.day+' · '+clockLabel(s)+' · '+s.coins+' монет · '+s.energy+' энергии · '+d.fps+' FPS · '+d.loaded+'/'+Object.keys(ART_DATA).length+' PNG · ошибок '+errors.length;for(const [kind,el] of Object.entries(stockLabels))el.textContent=String(s.inventory[kind]);};
 function section(title,tab){const panel=panels[tab];make('h3',title,panel);const group=make('div','',panel);group.className='devGrid';return group;}
 function button(group,id,label,fn){const b=make('button',label,group);b.id=id;b.onclick=()=>{try{const result=fn();if(result!==undefined)feedback.textContent=result;refresh();}catch(e){log('DEV',e);feedback.textContent='Ошибка: '+e.message;refresh();}};return b;}
 function mutate(fn){api.cancel();const result=fn(api.state());api.commit();return result;}
 const r=section('Ресурсы','resources');button(r,'devCoins','+1000 монет',()=>mutate(s=>{devGrant(s,'coins',1000);return 'Монеты добавлены';}));button(r,'devEnergy','100 энергии',()=>mutate(s=>{s.energy=s.maxEnergy;return 'Энергия восстановлена';}));button(r,'devSeeds','+50 семян каждого вида',()=>mutate(s=>{for(const c of Object.values(CROPS))devGrant(s,c.seed,50);devGrant(s,'birch_catkin',50);devGrant(s,'spruce_cone',50);return 'Семена добавлены';}));button(r,'devFertilizer','+50 удобрения',()=>mutate(s=>{devGrant(s,'fertilizer',50);return 'Удобрение добавлено';}));button(r,'devMaterials','+100 дерева и камня',()=>mutate(s=>{devGrant(s,'wood',100);devGrant(s,'stone',100);return 'Материалы добавлены';}));
 button(r,'devFenceSections','+20 секций забора',()=>mutate(s=>{devGrant(s,'fence_section',20);return 'Добавлено 20 секций забора';}));
 const t=section('Время и сезоны','time');for(const [i,name] of ['Весна','Лето','Осень','Зима'].entries())button(t,'devSeason'+i,name,()=>mutate(s=>{devSeason(s,i);return 'Сезон: '+name;}));button(t,'devNextDay','Следующий день',()=>mutate(s=>{finishDay(s);return 'День '+s.day;}));
 for(const [hour,label] of [[6,'Утро · 06:00'],[12,'День · 12:00'],[18,'Вечер · 18:00'],[0,'Ночь · 00:00']])button(t,'devHour'+hour,label,()=>mutate(s=>{devSetHour(s,hour);return 'Время: '+clockLabel(s);}));
 const speed=button(t,'devTimeSpeed','Прокрутка времени ×60',()=>{const fast=api.clockSpeed()===1;api.setClockSpeed(fast?60:1);speed.textContent=fast?'Остановить прокрутку':'Прокрутка времени ×60';marker.textContent=fast?'DEV ×60':'DEV';dialog.close();return fast?'Ускорение включено':'Обычная скорость';});
 const weather=section('Погода','weather');for(const [id,p] of Object.entries(WEATHER_TYPES))button(weather,'devWeather_'+id,p.name,()=>mutate(s=>{forceWeather(s,id);dialog.close();return p.name;}));button(weather,'devWeather_auto','Автоматически',()=>mutate(s=>{forceWeather(s,null);dialog.close();return 'Погода: '+WEATHER_TYPES[weatherAt(s)].name;}));
 const drifts=section('Сугробы','weather');button(drifts,'devSnowdriftsGrow','Нарастить сугробы',()=>mutate(s=>{if(calendarAt(s.day).season!=='winter')return 'Сначала выбери зиму';const old=s.weatherOverride;forceWeather(s,'blizzard');try{advanceSnowdrifts(s,s.day+1);}finally{s.weatherOverride=old;}dialog.close();return 'Сугробы: '+s.snowdrifts.length;}));button(drifts,'devSnowdriftsClear','Убрать сугробы',()=>mutate(s=>{s.snowdrifts=[];dialog.close();return 'Сугробы убраны';}));
 const fatigue=section('Усталость','time');button(fatigue,'devFatigueOn','24 ч без сна',()=>mutate(s=>{s.awakeMs=DAY_MS;return 'Переутомление включено';}));button(fatigue,'devFatigueOff','Снять усталость',()=>mutate(s=>{s.awakeMs=0;return 'Переутомление снято';}));
 const irrigationPanel=panels.irrigation;make('h3','Оборудование',irrigationPanel);
 const amountRow=make('label','Количество за выдачу',irrigationPanel);amountRow.className='devAmount';amountRow.htmlFor='devIrrigationAmount';const amount=make('input','',amountRow);amount.id='devIrrigationAmount';amount.type='number';amount.min='1';amount.max='1000';amount.step='1';amount.value='10';amount.inputMode='numeric';
 const stockList=make('div','',irrigationPanel);stockList.className='devStockList';
 for(const [kind,name] of [['hose','Шланги'],['splitter','Разветвители'],['pump','Насосы'],['sprinkler','Дождеватели']]){const row=make('div','',stockList);row.className='devStockRow';const label=make('div',name,row);const stock=make('small','',label);stock.id='devStock_'+kind;stock.setAttribute('aria-label','В запасе');stockLabels[kind]=stock;button(row,'devGrant_'+kind,'Выдать',()=>mutate(s=>{const n=Number(amount.value);if(!Number.isSafeInteger(n)||n<1||n>1000)return 'Введите целое число от 1 до 1000';devGrantIrrigation(s,kind,n);return name+': +'+n+' в рюкзак';}));}
 const water=section('Лейка','irrigation');button(water,'devWaterFull','Наполнить лейку',()=>mutate(s=>{devSetWater(s,WATER_CAPACITY);return 'Лейка наполнена';}));button(water,'devWaterHalf','Половина воды',()=>mutate(s=>{devSetWater(s,WATER_CAPACITY/2);return 'Лейка наполовину полная';}));button(water,'devWaterEmpty','Опустошить лейку',()=>mutate(s=>{devSetWater(s,0);return 'Лейка пуста';}));
 const w=section('Ферма','farm');button(w,'devRipen','Созреть всем растениям',()=>mutate(s=>'Созрело: '+devRipen(s)));button(w,'devSample','Грядки всех стадий',()=>mutate(s=>'Создано: '+devSample(s)+' · клетки 24–29, 18–19'));button(w,'devClear','Убрать деревья и камни',()=>{if(!window.confirm('Расчистить тестовую ферму? Дом, ларь и грядки останутся.'))return 'Отменено';return mutate(s=>'Удалено: '+devClear(s));});
 button(w,'devReset','Новая тестовая ферма',()=>{if(!window.confirm('Сбросить только тестовое сохранение?'))return 'Отменено';api.reset(createState());return 'Тестовая ферма сброшена';});
 const d=section('Диагностика','diagnostics');button(d,'devFPS','FPS и координаты',()=>{api.toggleFPS();return 'Диагностика переключена';});button(d,'devGrid','Сетка тайлов',()=>{api.toggleGrid();return 'Сетка переключена';});
 const gallery=make('details','',panels.diagnostics);gallery.id='devGallery';make('summary','Галерея всех спрайтов',gallery);const images=make('div','',gallery);images.className='devGallery';gallery.addEventListener('toggle',()=>{if(!gallery.open||images.childElementCount)return;for(const [id,url] of Object.entries(ART_DATA)){const cell=make('div','',images),img=make('img','',cell);img.src=url;img.alt=id;img.loading='lazy';make('small',id,cell);}});
 const report=make('textarea','',panels.diagnostics);report.id='devReport';report.rows=5;report.readOnly=true;report.placeholder='Отчёт диагностики';report.setAttribute('aria-label','Отчёт диагностики');
 function reportText(){const s=api.state(),d=api.diagnostics();return JSON.stringify({version:document.title,mode:'DEV',time:new Date().toISOString(),day:s.day,clock:clockLabel(s),awakeMs:s.awakeMs,fatigued:isFatigued(s),wateringWater:s.wateringWater,player:s.player,energy:s.energy,coins:s.coins,inventory:s.inventory,diagnostics:d,errors:[...errors],viewport:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio}},null,2);}
 button(d,'devExport','Показать отчёт',()=>{report.value=reportText();report.focus();report.select();return 'Отчёт готов — можно скопировать';});
 button(d,'devDownload','Скачать JSON',()=>{report.value=reportText();const url=URL.createObjectURL(new Blob([report.value],{type:'application/json'}));const a=make('a','',dialog);a.href=url;a.download='rodnye-sotki-dev-report.json';a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);return 'Отчёт подготовлен';});
 const exit=make('button','Выйти в обычную игру',dialog);exit.id='devExit';exit.className='wide';exit.onclick=()=>{api.commit();const url=new URL(location.href);url.searchParams.delete('dev');if(isDedicatedDevPath(url.pathname))url.pathname=url.pathname.replace(/\/dev(?:\/index\.html|\/)?$/,'/preview/');location.assign(url.href);};
 const open=()=>{api.cancel();if(inv.open)inv.close();refresh();dialog.showModal();};marker.onclick=open;entry.onclick=open;
}
