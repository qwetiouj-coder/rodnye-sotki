import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from './estate-fixture.js';
import {DAY_MS,DAY_START_MS,WATER_CAPACITY} from '../src/config/time-water.js';
import {tickClock,clockLabel,daylight,sleepSevenHours} from '../src/systems/DaySystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {refillWater} from '../src/systems/WaterSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {tileAt} from '../src/systems/WorldSystem.js';
test('fourteen-minute day advances crops and payout once without restoring energy',()=>{assert.equal(DAY_MS,14*60*1000);const s=createState();s.energy=60;s.shipping.items.wood=2;s.tileOverrides['9,11']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:0,rotten:false}};assert.equal(clockLabel(s),'06:00');assert.equal(tickClock(s,DAY_MS),true);assert.equal(s.day,2);assert.equal(s.dayClockMs,DAY_START_MS);assert.equal(s.energy,60);assert.equal(s.coins,104);assert.equal(s.tileOverrides['9,11'].crop.growthDays,1);assert.equal(sleepSevenHours(s).payout,0);assert.equal(s.day,2);assert.equal(clockLabel(s),'13:00');assert.equal(s.energy,100);s.dayClockMs=0;s.energy=20;sleepSevenHours(s);assert.equal(s.day,2);assert.equal(clockLabel(s),'07:00');assert.equal(s.energy,100);});
test('daylight is seasonal and smoothly falls at dusk',()=>{const s=createState();s.dayClockMs=DAY_MS*12/24;assert.equal(daylight(s),1);s.dayClockMs=0;assert.equal(daylight(s),0);s.dayClockMs=DAY_MS*18/24;s.day=29;assert.equal(daylight(s),1);s.day=85;assert.equal(daylight(s),0);});
test('12 successful waterings, empty guard, and selected can refill facing well',()=>{const s=createState();const cells=[];for(let y=0;y<28&&cells.length<13;y++)for(let x=0;x<28&&cells.length<13;x++){const q=tileAt(s,x,y);if(q.open&&!q.object&&!q.landmark&&!q.pond&&q.terrain==='grass')cells.push([x,y]);}assert.equal(cells.length,13);for(const cell of cells)assert.ok(applyTool(s,'hoe',...cell).ok);for(const cell of cells.slice(0,12)){const before=s.wateringWater;assert.ok(applyTool(s,'wateringCan',...cell,true).ok);assert.equal(s.wateringWater,before);assert.ok(applyTool(s,'wateringCan',...cell).ok);assert.equal(s.wateringWater,before-1);assert.ok(!applyTool(s,'wateringCan',...cell).ok);}assert.equal(s.wateringWater,0);const before=serializeState(s);assert.ok(!applyTool(s,'wateringCan',...cells[12]).ok);assert.equal(serializeState(s),before);s.player={x:20,y:14};s.selectedTool='wateringCan';assert.equal(refillWater(s,'down'),false);assert.equal(refillWater(s,'up'),true);assert.equal(s.wateringWater,WATER_CAPACITY);assert.ok(applyTool(s,'wateringCan',...cells[12]).ok);});
test('clock and water round trip; legacy defaults and invalid values',()=>{const s=createState();s.dayClockMs=123456.75;s.wateringWater=3;let raw=JSON.parse(serializeState(s));let v=deserializeState(JSON.stringify(raw));assert.equal(v.dayClockMs,s.dayClockMs);assert.equal(v.wateringWater,3);delete raw.dayClockMs;delete raw.wateringWater;v=deserializeState(JSON.stringify(raw));assert.equal(v.dayClockMs,DAY_START_MS);assert.equal(v.wateringWater,12);raw.wateringWater=13;assert.throws(()=>deserializeState(JSON.stringify(raw)));delete raw.wateringWater;raw.dayClockMs=DAY_MS;assert.throws(()=>deserializeState(JSON.stringify(raw)));});

test('20-minute legacy clock converts without shifting the calendar or displayed time',()=>{const s=createState();s.day=28;s.wateringWater=7;const raw=JSON.parse(serializeState(s));delete raw.clockDayMs;raw.dayClockMs=1150000;const next=deserializeState(JSON.stringify(raw));assert.equal(next.day,28);assert.equal(next.wateringWater,7);assert.equal(next.dayClockMs,805000);assert.equal(next.clockDayMs,DAY_MS);assert.equal(clockLabel(next),'23:00');assert.equal(deserializeState(serializeState(next)).dayClockMs,805000);});

test('seven-hour sleep works at any time and crosses midnight only when due',()=>{for(const [hour,wake,days] of [[0,'07:00',0],[6,'13:00',0],[15,'22:00',0],[17,'00:00',1],[23,'06:00',1]]){const s=createState();s.day=28;s.dayClockMs=DAY_MS*hour/24;s.energy=20;s.awakeMs=DAY_MS;s.shipping.items.wood=1;const report=sleepSevenHours(s);assert.equal(clockLabel(s),wake);assert.equal(s.day,28+days);assert.equal(report.payout,0);assert.equal(s.energy,100);assert.equal(s.awakeMs,0);assert.equal(s.coins,100);assert.equal(s.shipping.items.wood,1);}});

 test('pond refills from bank or pier facing water, all seasons, no energy or XP cost',()=>{
 const s=createState();s.selectedTool='wateringCan';s.energy=17;s.awakeMs=DAY_MS;const xp=JSON.stringify(s.skills);
 for(const day of [1,29,57,85])for(const [x,y,direction] of [[9,17,'down'],[11,20,'right'],[11,20,'down']]){
  s.day=day;s.player={x,y};s.wateringWater=0;assert.ok(refillWater(s,direction));assert.equal(s.wateringWater,WATER_CAPACITY);assert.equal(s.energy,17);assert.equal(JSON.stringify(s.skills),xp);assert.equal(deserializeState(serializeState(s)).wateringWater,12);
 }
 s.player={x:8,y:17};s.wateringWater=2;assert.equal(refillWater(s,'down'),false); // blocked shoreline vegetation
 s.player={x:11,y:17};assert.equal(refillWater(s,'down'),false); // pier, not water
 s.player={x:9,y:17};assert.equal(refillWater(s,'left'),false); // bank
 s.selectedTool=null;assert.equal(refillWater(s,'down'),false);
 s.selectedTool='axe';assert.equal(refillWater(s,'down'),false);
 s.selectedTool='wateringCan';s.rackStorage.rack1[0]={id:'wateringCan',count:1};assert.equal(refillWater(s,'down'),false);
 s.rackStorage.rack1[0]=null;s.inventorySlots[3]=null;s.inventorySlots[6]='wateringCan';assert.equal(refillWater(s,'down'),false);assert.equal(s.wateringWater,2);
 });
