import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {collectDrops,dropResource,dropPose,DROP_FLIGHT_MS} from '../src/systems/DropSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {syncSlots,activeToolAvailable,moveSlot} from '../src/systems/InventoryLayout.js';
import {finishDay} from '../src/systems/DaySystem.js';
const x=9,y=11;
test('dropped resources survive sleep and reload, pickup only within range, once, outside home',()=>{
 const s=createState();dropResource(s,'wood',3,x,y);dropResource(s,'stone',3,x,y);finishDay(s);const v=deserializeState(serializeState(s));
 v.player={x:x+1,y};assert.deepEqual(collectDrops(v),[]);v.player={x:x+.5,y};v.activeLocation='home';assert.deepEqual(collectDrops(v),[]);v.activeLocation='farm';
 assert.deepEqual(collectDrops(v),[{id:'wood',count:3},{id:'stone',count:3}]);assert.equal(v.inventory.wood,3);assert.equal(v.inventory.stone,3);assert.deepEqual(collectDrops(v),[]);assert.deepEqual(v.drops,[]);
});
test('harvested potato can be replanted from the exact selected stack; yield bounds and no credit before pickup',()=>{
 const oldRandom=Math.random;try{for(const r of [0,.5,.999]){Math.random=()=>r;const s=createState();s.inventory.potato=1;s.inventory.potatoSeed=2;assert.ok(applyTool(s,'hoe',x,y).ok);assert.ok(applyTool(s,'seed:potatoProduce',x,y,true).ok);assert.equal(s.inventory.potato,1);assert.ok(applyTool(s,'seed:potatoProduce',x,y).ok);assert.equal(s.inventory.potato,0);assert.equal(s.inventory.potatoSeed,2);for(let i=0;i<4;i++){assert.ok(applyTool(s,'wateringCan',x,y).ok);finishDay(s);}assert.ok(applyTool(s,'harvest',x,y).ok);assert.equal(s.inventory.potato,0);assert.equal(s.drops[0].count,1+Math.floor(r*3));s.player={x,y};collectDrops(s);assert.equal(s.inventory.potato,1+Math.floor(r*3));assert.ok(applyTool(s,'seed:potatoProduce',x,y).ok);}}finally{Math.random=oldRandom;}
});
test('legacy harvest pseudo-item removed, potato stack can be assigned to empty active slot',()=>{const s=createState();s.inventorySlots=['axe','pickaxe','hoe','wateringCan','wheatSeed','harvest'];s.inventory.potato=3;assert.equal(syncSlots(s)[5],null);assert.equal(syncSlots(s).includes('harvest'),false);assert.ok(moveSlot(s,6,5));assert.ok(activeToolAvailable(s,'seed:potatoProduce'));assert.equal(activeToolAvailable(s,'harvest'),false);});
test('drop validation rejects duplicate, out-of-bounds, blocked and invalid counts; legacy saves load empty',()=>{const s=createState(),v=JSON.parse(serializeState(s));delete v.drops;assert.deepEqual(deserializeState(JSON.stringify(v)).drops,[]);const d={id:'wood',count:3,x,y};for(const drops of [[d,d],[{...d,x:-1}],[{...d,count:-1}],[{...d,id:'axe'}],[{...d,x:11,y:10}]])assert.throws(()=>deserializeState(JSON.stringify({...v,drops})));});

test('loot visually scatters and lands without changing saved coordinates or pickup',()=>{
 const s=createState();dropResource(s,'wood',3,x,y);const d=s.drops[0],now=performance.now(),saved=serializeState(s);
 const start=[0,1,2].map(i=>dropPose(d,i,now-DROP_FLIGHT_MS));assert.deepEqual(start.map(p=>[p.x+0,p.y+0,p.lift]),[[0,0,0],[0,0,0],[0,0,0]]);
 const mid=[0,1,2].map(i=>dropPose(d,i,now+DROP_FLIGHT_MS/2));assert.ok(mid.every(p=>p.lift>15));assert.ok(mid[0].x<0&&mid[1].x>0);
 const end=[0,1,2].map(i=>dropPose(d,i,now+DROP_FLIGHT_MS));assert.deepEqual(end,[{x:-14,y:3,lift:0},{x:14,y:6,lift:0},{x:0,y:-9,lift:0}]);assert.equal(serializeState(s),saved);
 const loaded=deserializeState(saved);assert.deepEqual(dropPose(loaded.drops[0],0,now),end[0]);s.player={x,y};assert.deepEqual(collectDrops(s),[{id:'wood',count:3}]);
 dropResource(s,'potato',1,x,y);const single=s.drops[0];assert.ok(dropPose(single,0,performance.now()+DROP_FLIGHT_MS/2).lift>15);assert.deepEqual(dropPose(single,0,performance.now()+DROP_FLIGHT_MS),{x:7,y:3,lift:0});
});
