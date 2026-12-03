import test from 'node:test';
import assert from 'node:assert/strict';
import {CONFIG} from '../src/config/game.js';
import {LOCATIONS,LANDMARKS,WORLD_BOUNDS} from '../src/config/locations.js';
import {createState} from '../src/core/GameState.js';
import {tileAt,chunkAt} from '../src/systems/WorldSystem.js';
import {isLocationOpen} from '../src/systems/LocationSystem.js';
import {calendarAt} from '../src/systems/CalendarSystem.js';
import {CameraSystem} from '../src/systems/CameraSystem.js';
test('initial state',()=>{const s=createState();assert.equal(s.energy,100);assert.equal(s.coins,100);assert.equal(s.inventory.wheatSeed,10);assert.equal(s.tools.length,4);assert.equal(s.day,1);assert.deepEqual(s.openLocations,['farm']);assert.equal(Object.keys(s.skills).length,4);});
test('all 784 farm tiles open',()=>{const s=createState();for(let y=0;y<28;y++)for(let x=0;x<28;x++)assert.equal(tileAt(s,x,y).open,true);assert.equal(tileAt(s,28,0),null);assert.equal(tileAt(s,0,28),null);});
test('generation repeatable and clean start',()=>{const s=createState();let counts={tree:0,rock:0,clear:0};for(let y=0;y<28;y++)for(let x=0;x<28;x++){const t=tileAt(s,x,y);assert.deepEqual(t,tileAt(createState(),x,y));if(t.object?.type==='tree')counts.tree++;else if(t.object?.type==='rock')counts.rock++;else if(!t.object)counts.clear++;}assert.ok(counts.tree>30&&counts.rock>30&&counts.clear>350);for(let y=7;y<=15;y++)for(let x=7;x<=14;x++)assert.ok(!['tree','rock'].includes(tileAt(s,x,y).object?.type));assert.deepEqual(chunkAt(23,23),{x:1,y:1});});
test('calendar boundaries',()=>{assert.deepEqual(calendarAt(1),{year:1,season:'spring',seasonDay:1});assert.equal(calendarAt(28).seasonDay,28);assert.equal(calendarAt(29).season,'summer');assert.equal(calendarAt(57).season,'autumn');assert.equal(calendarAt(85).season,'winter');assert.equal(calendarAt(113).season,'spring');assert.equal(calendarAt(113).seasonDay,1);assert.equal(calendarAt(113).year,2);});
test('camera zoom preserves anchor',()=>{const c=new CameraSystem(),p=c.screenToWorld(300,200);c.zoomAt(1.5,300,200);const q=c.screenToWorld(300,200);assert.ok(Math.abs(q.x-p.x)<1e-8&&Math.abs(q.y-p.y)<1e-8);});
test('camera bounds and all destination focus',()=>{const c=new CameraSystem();c.zoomAt(100);assert.equal(c.zoom,2);c.pan(1e8,1e8);assert.ok(c.x>=WORLD_BOUNDS.minX*64+c.w/2/c.zoom);c.zoomAt(0);assert.equal(c.zoom,CONFIG.minZoom);for(const l of LOCATIONS){c.focus(l);assert.equal(c.zoom,CONFIG.defaultZoom);const q=c.screenToWorld(0,0),r=c.screenToWorld(c.w,c.h);assert.ok(l.focus[0]*64>=q.x&&l.focus[0]*64<=r.x);assert.ok(l.focus[1]*64>=q.y&&l.focus[1]*64<=r.y);}c.reset();assert.equal(c.x,Math.max(10.5*64,c.w/(2*c.zoom)));assert.equal(c.w,1280);assert.equal(c.h,720);});

test('prototype contains only farm, house, shipping and well landmarks',()=>{const s=createState();assert.equal(LOCATIONS.length,1);assert.deepEqual(LANDMARKS.map(l=>l.id).sort(),['home','shipping','well']);assert.equal(tileAt(s,11,10).object.type,'shipping');for(const [x,y] of [[-1,8],[8,-1],[0,28],[28,0]])assert.equal(tileAt(s,x,y),null);});
