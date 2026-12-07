import test from 'node:test';
import assert from 'node:assert/strict';
import {CONFIG} from '../src/config/game.js';
import {POND,POND_PIER,pondCell} from '../src/config/pond.js';
import {HOME_DOOR} from '../src/config/locations.js';
import {createState} from './estate-fixture.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {findPath,walkable,PlayerSystem} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {devClear} from '../src/systems/DevSystem.js';
test('estate and 12x10 irregular pond match the exported layout',()=>{
 const s=createState();assert.equal(CONFIG.farmWidth,38);assert.equal(CONFIG.farmHeight,30);assert.equal(POND.y-HOME_DOOR.y,3);
 assert.equal(POND.rows.length,10);assert.ok(POND.rows.every(r=>r.length===12));assert.equal(tileAt(s,0,30),null);
 assert.ok(POND.rows.some(r=>r.includes('.')&&r.includes('b')));assert.equal(pondCell(6,17),null);
 let water=0,pier=0;
 for(let y=POND.y;y<POND.y+10;y++)for(let x=POND.x;x<POND.x+12;x++){
 const q=tileAt(s,x,y);if(!q.pond)continue;const k=q.pond.kind;assert.equal(walkable(s,x,y),k==='b'||k==='=');
 assert.equal(applyTool(s,'hoe',x,y).ok,false);assert.equal(applyTool(s,'wateringCan',x,y).ok,false);
 if(k==='~')water++;if(k==='=')pier++;
 }
 assert.ok(water>60&&water<120);assert.equal(pier,3);assert.equal(s.energy,100);
});
test('all pier cells reachable and actual movement stays on walkable cells',()=>{
 const s=createState(),p=new PlayerSystem(s);
 for(const target of POND_PIER){const path=findPath(s,s.player,target);assert.ok(path);assert.ok(path.every(q=>walkable(s,q.x,q.y)));}
 assert.ok(p.go(POND_PIER[2],false));p.update(60);assert.deepEqual(s.player,POND_PIER[2]);assert.equal(findPath(s,s.player,{x:12,y:20}),null);
 assert.ok(p.go(HOME_DOOR,false));p.update(60);assert.deepEqual(s.player,HOME_DOOR);assert.equal(s.energy,100);
});
test('pier coordinates persist, pond protected from tools, DEV clearing and imported overrides',()=>{
 const s=createState();s.player={...POND_PIER[2]};s.coins=321;assert.deepEqual(deserializeState(serializeState(s)).player,s.player);
 devClear(s);assert.equal(tileAt(s,12,20).object.type,'water');assert.equal(tileAt(s,11,20).terrain,'pier');
 assert.equal(deserializeState(serializeState(s)).coins,321);
 s.tileOverrides['12,20']={soil:'tilled'};assert.throws(()=>deserializeState(serializeState(s)));
});

test('old pond geometry is incompatible; new pond cannot be modified by save overrides',()=>{const s=createState();delete s.estateRevision;delete s.estateSeed;delete s.mapRevision;s.player={x:11,y:27};s.coins=321;s.tileOverrides['6,34']={soil:'tilled',watered:false,crop:{type:'potato',growthDays:1,rotten:false}};assert.throws(()=>deserializeState(serializeState(s)));const next=createState();next.tileOverrides['12,20']={soil:'tilled'};assert.throws(()=>deserializeState(serializeState(next)));});
test('current-estate player position in water or outside the map is rejected',()=>{const s=createState();s.player={x:12,y:20};assert.throws(()=>deserializeState(serializeState(s)));s.player={x:2,y:35};assert.throws(()=>deserializeState(serializeState(s)));});
