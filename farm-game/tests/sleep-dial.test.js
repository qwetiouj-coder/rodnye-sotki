import test from 'node:test';
import assert from 'node:assert/strict';
import {DAY_MS} from '../src/config/time-water.js';
import {sleepDialFrame} from '../src/ui/SleepDial.js';
const at=(day,h,p=0)=>sleepDialFrame(day,DAY_MS*h/24,p);
test('seven-hour dial tracks actual clock and seasonal phases',()=>{
 assert.equal(at(1,6).phase,'morning');assert.equal(at(1,12).phase,'day');assert.equal(at(1,19).phase,'evening');assert.equal(at(1,23).phase,'night');
 assert.equal(at(29,6).phase,'day');assert.equal(at(85,6).phase,'night');assert.equal(at(1,12,1).clock,'19:00');assert.equal(at(1,12,1).phase,'evening');
});
test('rollover changes calendar and uses next season without changing sleep duration',()=>{
 const f=at(28,23,1);assert.equal(f.day,29);assert.equal(f.clock,'06:00');assert.equal(f.phase,'day');assert.equal(at(28,23,-1).clock,'23:00');assert.equal(at(28,23,2).clock,'06:00');
});
test('icons remain on dial radius and fade at opening, positions continuous across ordinary midnight',()=>{
 const a=at(2,23.999),b=at(3,0);for(let i=0;i<4;i++){const p=a.points[i],q=b.points[i];assert.ok(Math.abs(Math.hypot(p.x-160,p.y-146)-112)<1e-8);assert.ok(p.opacity>=0&&p.opacity<=1);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<.1);}assert.equal(a.points.filter(p=>p.active).length,1);
});
