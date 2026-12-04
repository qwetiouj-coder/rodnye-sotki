import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {finishDay} from '../src/systems/DaySystem.js';
import {buySeeds,transferShipping,shippingTotal} from '../src/systems/ShippingSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
const p=[9,11];
function plant(s,type='wheat'){assert.ok(applyTool(s,'hoe',...p).ok);assert.ok(applyTool(s,'seed:'+type,...p).ok);}
test('complete wheat cycle to payout and reinvestment',()=>{const s=createState();plant(s);assert.equal(s.inventory.wheatSeed,9);assert.equal(s.energy,97);for(let i=0;i<3;i++){assert.ok(applyTool(s,'wateringCan',...p).ok);finishDay(s);assert.equal(tileAt(s,...p).crop.growthDays,i+1);}assert.ok(applyTool(s,'harvest',...p).ok);assert.equal(s.inventory.wheat,1);assert.equal(tileAt(s,...p).crop,null);assert.ok(transferShipping(s,'wheat',1));assert.equal(s.coins,100);assert.equal(shippingTotal(s),15);assert.equal(finishDay(s).payout,15);assert.equal(s.coins,115);assert.equal(finishDay(s).payout,0);assert.ok(buySeeds(s,'wheat',2));assert.equal(s.coins,105);assert.equal(s.inventory.wheatSeed,11);});
test('dry plants pause; duplicate seed and premature harvest fail',()=>{const s=createState();plant(s);const before=serializeState(s);assert.ok(!applyTool(s,'seed:wheat',...p).ok);assert.ok(!applyTool(s,'harvest',...p).ok);assert.equal(serializeState(s),before);finishDay(s);assert.equal(tileAt(s,...p).crop.growthDays,0);});
test('wrong season rots even without water; can remove',()=>{const s=createState();s.day=85;plant(s);finishDay(s);assert.equal(tileAt(s,...p).crop.rotten,true);assert.ok(applyTool(s,'harvest',...p).ok);assert.equal(s.inventory.wheat,0);});
test('season transition rots incompatible crop, preserves compatible wheat',()=>{const s=createState();s.day=28;plant(s);assert.ok(applyTool(s,'wateringCan',...p).ok);finishDay(s);assert.equal(tileAt(s,...p).crop.rotten,false);assert.equal(tileAt(s,...p).crop.growthDays,1);s.day=56;finishDay(s);assert.equal(tileAt(s,...p).crop.rotten,true);});
test('potato purchase, four wet days and harvest',()=>{const s=createState();assert.ok(buySeeds(s,'potato',1));plant(s,'potato');for(let i=0;i<4;i++){applyTool(s,'wateringCan',...p);finishDay(s);}assert.ok(applyTool(s,'harvest',...p).ok);assert.equal(s.inventory.potato,0);assert.ok(s.drops[0].count>=1&&s.drops[0].count<=3);});
test('shipping reversibility and quantity validation',()=>{const s=createState();s.inventory.wood=3;assert.ok(!transferShipping(s,'wood',4));assert.ok(!transferShipping(s,'wheatSeed',1));assert.ok(!transferShipping(s,'wood',-1));assert.ok(transferShipping(s,'wood',3));assert.ok(transferShipping(s,'wood',1,false));assert.equal(s.inventory.wood,1);assert.equal(shippingTotal(s),4);assert.ok(!buySeeds(s,'wheat',100));});
test('save preserves crop, shipment and balance',()=>{const s=createState();plant(s);applyTool(s,'wateringCan',...p);finishDay(s);s.inventory.wood=3;transferShipping(s,'wood',2);assert.deepEqual(JSON.parse(serializeState(deserializeState(serializeState(s)))),JSON.parse(serializeState(s)));});
test('v03 migration retains previous wheat seeds and tile progress',()=>{const s=createState();applyTool(s,'hoe',...p);const v=JSON.parse(serializeState(s));v.version=3;delete v.inventory.potato;delete v.inventory.wheat;delete v.inventory.potatoSeed;delete v.shipping.lastPayout;const migrated=deserializeState(JSON.stringify(v));assert.equal(migrated.version,5);assert.equal(migrated.inventory.wheatSeed,10);assert.equal(tileAt(migrated,...p).soil,'tilled');});

test('harvest preflight is read-only; ripe and rotten crops retain existing rewards',()=>{const s=createState();plant(s);const immature=serializeState(s);assert.equal(applyTool(s,'harvest',...p,true).ok,false);assert.equal(serializeState(s),immature);s.tileOverrides['9,11'].crop.growthDays=3;const ripe=serializeState(s);assert.ok(applyTool(s,'harvest',...p,true).ok);assert.equal(serializeState(s),ripe);s.energy=0;const exhausted=serializeState(s);assert.equal(applyTool(s,'harvest',...p,true).ok,false);assert.equal(applyTool(s,'harvest',...p).ok,false);assert.equal(serializeState(s),exhausted);s.energy=1;assert.ok(applyTool(s,'harvest',...p).ok);assert.equal(s.inventory.wheat,1);assert.equal(s.skills.farming.xp,15);assert.equal(s.energy,0);const done=serializeState(s);assert.equal(applyTool(s,'harvest',...p,true).ok,false);assert.equal(applyTool(s,'harvest',...p).ok,false);assert.equal(serializeState(s),done);s.tileOverrides['9,11'].crop={type:'wheat',growthDays:0,rotten:true};s.energy=1;const rotten=serializeState(s);assert.ok(applyTool(s,'harvest',...p,true).ok);assert.equal(serializeState(s),rotten);assert.ok(applyTool(s,'harvest',...p).ok);assert.equal(s.inventory.wheat,1);assert.equal(s.skills.farming.xp,15);assert.equal(s.energy,0);assert.equal(tileAt(s,...p).crop,null);});

test('planting preflight is read-only and validates seed type, soil, stock, energy and occupancy',()=>{
 const s=createState();assert.ok(!applyTool(s,'seed:wheat',...p,true).ok);assert.ok(applyTool(s,'hoe',...p).ok);
 const before=serializeState(s);assert.ok(applyTool(s,'seed:wheat',...p,true).ok);assert.ok(applyTool(s,'seed',...p,true).ok);assert.ok(!applyTool(s,'seed:unknown',...p,true).ok);assert.ok(!applyTool(s,'seed:potato',...p,true).ok);assert.equal(serializeState(s),before);
 s.energy=0;assert.ok(!applyTool(s,'seed:wheat',...p,true).ok);s.energy=98;assert.ok(applyTool(s,'seed:wheat',...p).ok);const planted=serializeState(s);assert.ok(!applyTool(s,'seed:wheat',...p,true).ok);assert.equal(serializeState(s),planted);
});

// ART-09: approved atlas frames, harvest window and old-save compatibility.
test('all six crop frames preserve the existing three/four watered-day balance',async()=>{
 const {cropFrame}=await import('../src/config/crops.js');
 for(const type of ['wheat','potato']){
  const s=createState();if(type==='potato')assert.ok(buySeeds(s,type,1));plant(s,type);
  const frames=[cropFrame(tileAt(s,...p).crop,false)];
  for(let i=0;i<(type==='wheat'?3:4);i++){
   assert.ok(applyTool(s,'wateringCan',...p).ok);let q=tileAt(s,...p);frames.push(cropFrame(q.crop,q.watered));
   finishDay(s);q=tileAt(s,...p);frames.push(cropFrame(q.crop,q.watered));
  }
  assert.deepEqual([...new Set(frames)],[0,1,2,3,4]);
  finishDay(s);finishDay(s);assert.equal(tileAt(s,...p).crop.rotten,false);
  const restored=deserializeState(serializeState(s));assert.equal(tileAt(restored,...p).crop.ripeDays,2);
  assert.equal(finishDay(restored).rotten,1);const q=tileAt(restored,...p);assert.equal(cropFrame(q.crop,q.watered),5);
  assert.ok(applyTool(restored,'harvest',...p).ok);assert.equal(restored.inventory[type],0);
 }
});
test('legacy ripe save gets full grace period, invalid age is rejected',()=>{
 const s=createState();plant(s);s.tileOverrides['9,11'].crop.growthDays=3;
 const restored=deserializeState(serializeState(s));assert.equal(finishDay(restored).rotten,0);assert.equal(tileAt(restored,...p).crop.ripeDays,1);
 const v=JSON.parse(serializeState(restored));v.tileOverrides['9,11'].crop.ripeDays=4;assert.throws(()=>deserializeState(JSON.stringify(v)));
});
