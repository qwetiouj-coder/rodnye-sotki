import test from 'node:test';
import assert from 'node:assert/strict';
import {CONFIG} from '../src/config/game.js';
import {POND,POND_PIER,pondCell} from '../src/config/pond.js';
import {HOME_DOOR} from '../src/config/locations.js';
import {createState} from '../src/core/GameState.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {findPath,walkable,PlayerSystem} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {devClear} from '../src/systems/DevSystem.js';
test('original farm and relocated 12x10 irregular pond match layout',()=>{
 const s=createState();assert.equal(CONFIG.farmWidth,28);assert.equal(CONFIG.farmHeight,28);assert.equal(POND.y-HOME_DOOR.y,6);
 assert.equal(POND.rows.length,10);assert.ok(POND.rows.every(r=>r.length===12));assert.equal(tileAt(s,0,28),null);
 assert.ok(POND.rows.some(r=>r.includes('.')&&r.includes('b')));assert.equal(pondCell(8,16),null);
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
 assert.ok(p.go(POND_PIER[2],false));p.update(60);assert.deepEqual(s.player,POND_PIER[2]);assert.equal(findPath(s,s.player,{x:14,y:19}),null);
 assert.ok(p.go(HOME_DOOR,false));p.update(60);assert.deepEqual(s.player,HOME_DOOR);assert.equal(s.energy,100);
});
test('pier coordinates persist, pond protected from tools, DEV clearing and imported overrides',()=>{
 const s=createState();s.player={...POND_PIER[2]};s.coins=321;assert.deepEqual(deserializeState(serializeState(s)).player,s.player);
 devClear(s);assert.equal(tileAt(s,14,19).object.type,'water');assert.equal(tileAt(s,13,19).terrain,'pier');
 assert.equal(deserializeState(serializeState(s)).coins,321);
 s.tileOverrides['14,19']={soil:'tilled'};assert.throws(()=>deserializeState(serializeState(s)));
});

test('legacy gardens under moved pond and on removed southern land migrate without losing crop progress',()=>{
 const s=createState();delete s.mapRevision;s.player={x:11,y:27};s.coins=321;s.inventory.wood=8;
 let found;for(let y=12;y<22&&!found;y++)for(let x=6;x<18;x++)if(pondCell(x+2,y+4)&&!tileAt(s,x+2,y+4,true,false).object){found={x,y};break;}
 assert.ok(found);s.tileOverrides[found.x+','+found.y]={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};
 s.tileOverrides['6,34']={soil:'tilled',watered:false,crop:{type:'potato',growthDays:1,rotten:false}};
 const next=deserializeState(serializeState(s));assert.equal(next.mapRevision,4);assert.deepEqual(next.player,{x:13,y:19});assert.equal(next.coins,321);assert.equal(next.inventory.wood,8);
 assert.equal(Object.keys(next.tileOverrides).length,2);assert.ok(Object.values(next.tileOverrides).some(q=>q.crop?.type==='wheat'&&q.crop.growthDays===2&&q.watered));assert.ok(Object.values(next.tileOverrides).some(q=>q.crop?.type==='potato'&&q.crop.growthDays===1));
 assert.ok(Object.keys(next.tileOverrides).every(k=>{const [x,y]=k.split(',').map(Number),q=tileAt(next,x,y);return q&&!q.pond&&!q.object;}));assert.deepEqual(deserializeState(serializeState(next)),next);
});
test('legacy player submerged by new pond or outside removed south returns safely',()=>{
 const s=createState();delete s.mapRevision;s.player={x:12,y:15};assert.deepEqual(deserializeState(serializeState(s)).player,HOME_DOOR);
 s.player={x:2,y:35};assert.deepEqual(deserializeState(serializeState(s)).player,HOME_DOOR);
});
