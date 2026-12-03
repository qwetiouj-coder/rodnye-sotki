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
test('fixed camera follows fractional movement with immutable default zoom',()=>{const c=new CameraSystem();assert.equal(c.zoom,.95);assert.equal(c.zoom,CONFIG.cameraZoom);assert.equal(c.pan,undefined);assert.equal(c.zoomAt,undefined);assert.throws(()=>{c.zoom=2;},TypeError);c.follow({x:13.25,y:12.5});assert.equal(c.x,13.75*64);assert.equal(c.y,13*64);const q=c.screenToWorld(c.w/2,c.h/2);assert.deepEqual(q,{x:c.x,y:c.y});c.resize(1280,590);c.follow({x:13.25,y:12.5});assert.equal(c.zoom,.95);assert.equal(c.x,13.75*64);});
test('fixed camera stays within world bounds after follow, rotation, and reset',()=>{const c=new CameraSystem();for(const [w,h] of [[1280,720],[1280,592],[720,1280],[720,1700]]){c.resize(w,h);for(const p of [{x:0,y:0},{x:27,y:27},{x:13,y:14}]){c.follow(p);const q=c.screenToWorld(0,0),r=c.screenToWorld(w,h);if(w/c.zoom<=28*64){assert.ok(q.x>=-1e-8);assert.ok(r.x<=28*64+1e-8);}else assert.equal(c.x,14*64);if(h/c.zoom<=28*64){assert.ok(q.y>=-1e-8);assert.ok(r.y<=28*64+1e-8);}else assert.equal(c.y,14*64);assert.equal(c.zoom,.95);}}c.reset();assert.equal(c.zoom,.95);});

test('prototype contains only farm, house, shipping and well landmarks',()=>{const s=createState();assert.equal(LOCATIONS.length,1);assert.deepEqual(LANDMARKS.map(l=>l.id).sort(),['home','shipping','well']);assert.equal(tileAt(s,11,10).object.type,'shipping');for(const [x,y] of [[-1,8],[8,-1],[0,28],[28,0]])assert.equal(tileAt(s,x,y),null);});

test('camera centers smaller room without changing zoom, returns to outdoor bounds',()=>{const c=new CameraSystem();c.resize(1280,590);c.follow({x:4,y:5},'home');assert.equal(c.zoom,.95);assert.equal(c.x,288);assert.equal(c.y,192);c.follow({x:16,y:10},'farm');assert.equal(c.x,16.5*64);assert.ok(c.y>=590/2/.95);});
