import {CROPS,RIPE_GRACE_DAYS} from '../config/crops.js';
import {farmPathAt} from '../config/paths.js';
import {tileAt} from './WorldSystem.js';
import {calendarAt} from './CalendarSystem.js';
import {hasEnergy,spendEnergy,energyCost} from './EnergySystem.js';
import {gainSkill} from './SkillSystem.js';
import {dropResource} from './DropSystem.js';
export function isRipe(crop){return !!crop&&!crop.rotten&&Object.hasOwn(CROPS,crop.type)&&crop.growthDays>=CROPS[crop.type].days;}
export function plantCrop(s,type,x,y,checkOnly=false,seedId=null){if(s.activeLocation!=='farm')return {ok:false,message:'В доме нельзя сажать.'};const q=tileAt(s,x,y),c=Object.hasOwn(CROPS,type)?CROPS[type]:null;if(!c||!q?.open||farmPathAt(x,y)||q.object||q.soil!=='tilled'||q.crop)return {ok:false,message:'Нужна свободная вспаханная грядка.'};const seed=seedId==='potato'&&type==='potato'?'potato':c.seed;if(!s.inventory[seed])return {ok:false,message:'Нет семян. Закажи их в меню «Семена».'};if(!hasEnergy(s,1))return {ok:false,message:'Не хватает энергии.'};if(checkOnly)return {ok:true,message:'Посадка…'};s.inventory[seed]--;spendEnergy(s,1);gainSkill(s,'farming',3);s.tileOverrides[`${x},${y}`]={...s.tileOverrides[`${x},${y}`],crop:{type,growthDays:0,rotten:false},lastSoilActionDay:s.day};return {ok:true,message:`${c.name}: посажено · −${energyCost(s,1)} ⚡${c.seasons.includes(calendarAt(s.day).season)?'':' · Вне сезона: сгниёт завтра!'}`};}
export function harvestCrop(s,x,y,checkOnly=false){if(s.activeLocation!=='farm')return {ok:false,message:'В доме нет урожая.'};const q=tileAt(s,x,y);if(!q?.open||farmPathAt(x,y)||!q.crop)return {ok:false,message:'Здесь нет растения.'};if(!q.crop.rotten&&!isRipe(q.crop))return {ok:false,message:'Растение ещё не созрело.'};if(!hasEnergy(s,1))return {ok:false,message:'Не хватает энергии.'};if(checkOnly)return {ok:true,message:'Сбор урожая…'};spendEnergy(s,1);let gained=null,dropped=0;if(!q.crop.rotten){if(q.crop.type==='potato'){dropped=1+Math.floor(Math.random()*3);dropResource(s,'potato',dropped,x,y);}else {s.inventory[q.crop.type]++;gained={id:q.crop.type,count:1};}gainSkill(s,'farming',10);}s.tileOverrides[`${x},${y}`]={...s.tileOverrides[`${x},${y}`],crop:null,lastSoilActionDay:s.day};return {ok:true,gained,message:q.crop.rotten?`Засохшее растение убрано · −${energyCost(s,1)} ⚡`:dropped?`На земле: картофель × ${dropped} · −${energyCost(s,1)} ⚡`:`+1 ${CROPS[q.crop.type].name} · −${energyCost(s,1)} ⚡`};}
export function advanceCrops(s,nextDay){let grown=0,ripe=0,rotten=0;const now=calendarAt(s.day).season,next=calendarAt(nextDay).season;for(const [key,p] of Object.entries(s.tileOverrides)){const c=p.crop;if(c&&!c.rotten){const d=CROPS[c.type];if(!d.seasons.includes(now)||!d.seasons.includes(next)){c.rotten=true;rotten++;}else if(isRipe(c)){c.ripeDays=(c.ripeDays||0)+1;if(c.ripeDays>=RIPE_GRACE_DAYS){c.rotten=true;rotten++;}}else if(p.watered){c.growthDays++;grown++;if(isRipe(c))ripe++;}}if(p.soil==='tilled'){
 // A watered or planted bed stays intact; the two-day timer is reset by successful actions.
 if(p.watered||p.lastSoilActionDay===undefined)p.lastSoilActionDay=s.day;
 if(p.watered)p.watered=false;
 if(!c&&nextDay-p.lastSoilActionDay>=2){
  // Keep the removal of a natural tree/rock; restoring grass must not resurrect it.
  if(p.object===null)s.tileOverrides[key]={object:null};else delete s.tileOverrides[key];
 }
 }}return {grown,ripe,rotten};}
