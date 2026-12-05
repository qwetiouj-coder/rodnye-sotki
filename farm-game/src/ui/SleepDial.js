import {DAY_MS,SLEEP_MS} from '../config/time-water.js';
import {calendarAt} from '../systems/CalendarSystem.js';
import {clockLabel,sunlight} from '../systems/DaySystem.js';
// A rolling 24-hour dial with a 90-degree opening below. The present is fixed at the top.
export const SLEEP_PHASES=Object.freeze([{id:'night',name:'Ночь'},{id:'morning',name:'Утро'},{id:'day',name:'День'},{id:'evening',name:'Вечер'}]);
export function sleepDialFrame(startDay,startMs,progress){
 const elapsed=startMs+SLEEP_MS*Math.max(0,Math.min(1,progress));
 const day=startDay+Math.floor(elapsed/DAY_MS),ms=elapsed%DAY_MS,hour=ms/DAY_MS*24;
 const [rise,set]=sunlight[calendarAt(day).season];
 const phase=hour<rise-.5||hour>set+.5?'night':hour<rise+1?'morning':hour>set-1?'evening':'day';
 const hours=[(set+.5+(24+rise-.5))/2%24,rise+.25,(rise+set)/2,set-.25];
 const points=SLEEP_PHASES.map((p,i)=>{
  const angle=((hours[i]-hour+36)%24-12)*Math.PI/12;
  const opacity=Math.max(0,Math.min(1,(135-Math.abs(angle*180/Math.PI))/12));
  return {...p,x:160+112*Math.sin(angle),y:146-112*Math.cos(angle),opacity,active:p.id===phase};
 });
 return {day,ms,clock:clockLabel({dayClockMs:ms}),phase,name:SLEEP_PHASES.find(p=>p.id===phase).name,points};
}
export function renderSleepDial(root,frame){
 root.querySelector('#sleepClock').textContent=frame.clock;
 root.querySelector('#sleepPhase').textContent=frame.name;
 for(const p of frame.points){const e=root.querySelector('[data-sleep-phase="'+p.id+'"]');e.style.left=p.x/320*100+'%';e.style.top=p.y/270*100+'%';e.style.opacity=p.opacity;e.classList.toggle('current',p.active);}
}
