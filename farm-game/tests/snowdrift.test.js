import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {advanceSnowdrifts,snowdriftFits,snowdriftAt,validateSnowdrifts,SNOWDRIFT_SIZES,SNOWDRIFTS_ENABLED} from '../src/systems/SnowdriftSystem.js';
import {forceWeather} from '../src/systems/WeatherSystem.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
function winter(){const s=createState();s.day=85;s.player={x:10,y:12};forceWeather(s,'blizzard');return s;}
test('candidate grows one stage per snowy day, bounded footprints, thaw',()=>{const s=winter();advanceSnowdrifts(s,86);assert.ok(s.snowdrifts.length>0&&s.snowdrifts.length<=3);const d=s.snowdrifts[0];assert.equal(d.stage,1);for(let i=0;i<5;i++){forceWeather(s,'snowfall');advanceSnowdrifts(s,s.day+1);s.day++;}assert.equal(d.stage,6);assert.deepEqual(SNOWDRIFT_SIZES[5],[3,3]);for(let y=d.y;y<d.y+3;y++)for(let x=d.x;x<d.x+3;x++){assert.equal(snowdriftAt(s,x,y),d);assert.equal(tileAt(s,x,y).object.type,'snowdrift');assert.ok(!walkable(s,x,y));}assert.ok(s.snowdrifts.length<=8);s.day=112;advanceSnowdrifts(s,113);assert.deepEqual(s.snowdrifts,[]);});
test('all four owned tools clear a drift from any footprint cell, no water or loot',()=>{for(const tool of ['axe','pickaxe','hoe','wateringCan']){const s=winter();advanceSnowdrifts(s,86);const d=s.snowdrifts[0];const count=s.snowdrifts.length;s.wateringWater=0;assert.ok(applyTool(s,tool,d.x,d.y,true).ok);assert.equal(s.energy,100);assert.ok(applyTool(s,tool,d.x,d.y).ok);assert.equal(s.snowdrifts.length,count-1);assert.equal(s.energy,99);assert.equal(s.wateringWater,0);assert.deepEqual(s.drops,[]);assert.ok(walkable(s,d.x,d.y));}});
test('save validator excludes overlaps, paths, player and nonwinter; approved feature round-trips',()=>{const s=winter();advanceSnowdrifts(s,86);const d=s.snowdrifts[0];assert.deepEqual(validateSnowdrifts(s,s.snowdrifts,s.player),s.snowdrifts);assert.throws(()=>validateSnowdrifts(s,[d,d]));assert.ok(!snowdriftFits(s,{x:16,y:10,stage:1,hits:0},[]));assert.ok(!snowdriftFits(s,{x:10,y:12,stage:1,hits:0},[]));assert.equal(SNOWDRIFTS_ENABLED,true);assert.deepEqual(deserializeState(serializeState(s)).snowdrifts,s.snowdrifts);s.snowdrifts=[];assert.deepEqual(deserializeState(serializeState(s)).snowdrifts,[]);});

test('enabled calendar growth spawns after snow and melts in spring',async()=>{const {advanceCalendarDay}=await import('../src/systems/DaySystem.js');const s=winter();advanceCalendarDay(s);assert.equal(s.day,86);assert.ok(s.snowdrifts.length>0);const d=s.snowdrifts[0];forceWeather(s,'clear');advanceCalendarDay(s);assert.equal(d.stage,1);forceWeather(s,'snowfall');advanceCalendarDay(s);assert.equal(d.stage,2);s.day=112;advanceCalendarDay(s);assert.equal(s.day,113);assert.deepEqual(s.snowdrifts,[]);});
