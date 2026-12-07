import {ESTATE_SPAWN,ESTATE_EXITS} from '../config/estate.js';
import {CONFIG} from '../config/game.js';
import {HOME_DOOR,HOME_ENTRANCE,BARN_ENTRANCE,WELL_ACCESS} from '../config/locations.js';
import {farmPathAt} from '../config/paths.js';
import {calendarAt} from './CalendarSystem.js';
import {weatherAt,weatherHash} from './WeatherSystem.js';
import {tileAt} from './WorldSystem.js';
import {hasEnergy,spendEnergy,energyCost} from './EnergySystem.js';
// Owner approved simplified six-stage artwork on 2026-12-04; native PNG locked for PREVIEW.
export const SNOWDRIFTS_ENABLED=true;
export const SNOWDRIFT_SIZES=Object.freeze([[1,1],[1,1],[2,1],[2,2],[3,2],[3,3]].map(a=>Object.freeze(a)));
export const MAX_SNOWDRIFTS=8;
export function snowdriftHits(d){return d.stage;}
export function snowdriftAt(s,x,y){return (s.snowdrifts||[]).find(d=>{const [w,h]=SNOWDRIFT_SIZES[d.stage-1];return x>=d.x&&x<d.x+w&&y>=d.y&&y<d.y+h;})||null;}
export function snowdriftFits(s,d,others=s.snowdrifts||[],player=s.activeLocation==='farm'?s.player:null){
 const [w,h]=SNOWDRIFT_SIZES[d.stage-1],protectedSpots=[HOME_DOOR,HOME_ENTRANCE,BARN_ENTRANCE,WELL_ACCESS,ESTATE_SPAWN,...ESTATE_EXITS];
 for(let y=d.y;y<d.y+h;y++)for(let x=d.x;x<d.x+w;x++){
  const q=tileAt(s,x,y,true,true,true,false);
  if(!q?.open||q.terrain!=='grass'||q.object||q.landmark||q.pond||q.crop||q.soil==='tilled'||farmPathAt(x,y)||protectedSpots.some(p=>Math.max(Math.abs(x-p.x),Math.abs(y-p.y))<=1)||s.drops?.some(p=>p.x===x&&p.y===y))return false;
  if(player){const dx=Math.max(0,Math.abs(player.x-x)-.5),dy=Math.max(0,Math.abs(player.y-y)-.5);if(dx*dx+dy*dy<.18*.18-1e-10)return false;}
  if(snowdriftAt({snowdrifts:others.filter(a=>a!==d)},x,y))return false;
 }return true;
}
export function advanceSnowdrifts(s,nextDay){
 if(calendarAt(nextDay).season!=='winter'){s.snowdrifts=[];return;}
 if(calendarAt(s.day).season!=='winter')return;
 const count={flurries:1,snowfall:2,blizzard:3}[weatherAt(s)]||0;if(!count)return;
 for(const d of s.snowdrifts){if(d.stage===6)continue;const candidate={...d,stage:d.stage+1,hits:0};if(snowdriftFits(s,candidate,s.snowdrifts.filter(a=>a!==d)))Object.assign(d,candidate);}
 const candidates=[];for(let y=1;y<CONFIG.farmHeight-3;y++)for(let x=1;x<CONFIG.farmWidth-3;x++)candidates.push({x,y,rank:weatherHash(s.day*997+x*193+y*7919)});
 candidates.sort((a,b)=>a.rank-b.rank);
 let added=0;for(const {x,y} of candidates){if(added>=count||s.snowdrifts.length>=MAX_SNOWDRIFTS)break;const d={x,y,stage:1,hits:0};if(snowdriftFits(s,{...d,stage:6},s.snowdrifts.map(a=>({...a,stage:6})))){s.snowdrifts.push(d);added++;}}
}
export function validateSnowdrifts(s,raw,player=null){
 if(!Array.isArray(raw)||raw.length>MAX_SNOWDRIFTS||(raw.length&&calendarAt(s.day).season!=='winter'))throw Error('Неверные сугробы');
 const result=[];for(const d of raw){if(!d||![d.x,d.y,d.stage,d.hits].every(Number.isInteger)||d.x<0||d.y<0||d.stage<1||d.stage>6||d.hits<0||d.hits>=d.stage||!snowdriftFits(s,d,result,player))throw Error('Неверный сугроб');result.push({x:d.x,y:d.y,stage:d.stage,hits:d.hits});}return result;
}
export function hitSnowdrift(s,d,checkOnly=false){
 if(!d||!s.snowdrifts.includes(d)||!hasEnergy(s,1))return {ok:false,message:'Не хватает энергии или сугроб уже убран.'};
 if(checkOnly)return {ok:true,message:'Разбиваем сугроб…'};
 const cost=energyCost(s,1);spendEnergy(s,1);d.hits++;
 if(d.hits>=snowdriftHits(d)){s.snowdrifts.splice(s.snowdrifts.indexOf(d),1);return {ok:true,message:'Сугроб разбит · −'+cost+' ⚡',destroyed:{type:'snowdrift'}};}
 return {ok:true,message:'Сугроб · '+d.hits+'/'+snowdriftHits(d),hits:d.hits,remaining:snowdriftHits(d)-d.hits};
}
