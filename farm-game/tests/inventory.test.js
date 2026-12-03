import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {enterHome,exitHome} from "../src/systems/HomeSystem.js";
import {syncSlots,moveSlot,activeToolAvailable,DEFAULT_ACTIVE,SLOT_COUNT} from '../src/systems/InventoryLayout.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {buySeeds,transferShipping} from '../src/systems/ShippingSystem.js';
test('legacy save migrates to 6 active and 24 storage slots without count changes',()=>{const s=createState();s.inventory.wood=12;const loaded=deserializeState(JSON.stringify(s));assert.equal(loaded.inventorySlots.length,SLOT_COUNT);assert.deepEqual(loaded.inventorySlots.slice(0,6),DEFAULT_ACTIVE);assert.equal(loaded.inventorySlots[6],'wood');assert.deepEqual(loaded.inventory,s.inventory);});
test('moves and swaps preserve counts and unique items, persist on reload',()=>{const s=createState();s.inventory.wood=12;syncSlots(s);assert.ok(moveSlot(s,0,6));assert.equal(s.inventorySlots[0],'wood');assert.equal(s.inventorySlots[6],'axe');assert.equal(activeToolAvailable(s,'axe'),false);assert.ok(moveSlot(s,6,9));const loaded=deserializeState(serializeState(s));assert.deepEqual(loaded.inventorySlots,s.inventorySlots);assert.deepEqual(loaded.inventory,s.inventory);assert.equal(new Set(loaded.inventorySlots.filter(Boolean)).size,loaded.inventorySlots.filter(Boolean).length);});
test('buy, ship, return and consume reconcile automatically',()=>{const s=createState();syncSlots(s);assert.ok(buySeeds(s,'potato',2));assert.equal(syncSlots(s)[6],'potatoSeed');s.inventory.wood=3;assert.equal(syncSlots(s)[7],'wood');assert.ok(transferShipping(s,'wood',3));assert.equal(syncSlots(s)[7],null);assert.ok(transferShipping(s,'wood',3,false));assert.equal(syncSlots(s)[7],'wood');s.inventory.wheatSeed=0;assert.equal(syncSlots(s)[4],null);assert.equal(activeToolAvailable(s,'seed:wheat'),false);});
test('malformed layout repaired, out of bounds moves are rejected',()=>{const s=createState();s.inventorySlots=['axe','axe','unknown','wood'];const slots=syncSlots(s);assert.equal(slots.filter(x=>x==='axe').length,1);assert.equal(slots.includes('unknown'),false);assert.equal(slots.includes('wood'),false);assert.equal(moveSlot(s,-1,0),false);assert.equal(moveSlot(s,0,30),false);assert.equal(moveSlot(s,1,1),false);});

test('house entry, indoor save, drag layout, exit and crop state are independent',()=>{
 const s=createState();s.inventory.wood=12;syncSlots(s);moveSlot(s,0,9);s.player={x:16,y:10};assert.ok(enterHome(s,'up'));s.player={x:4.25,y:3.75};moveSlot(s,9,10);
 const restored=deserializeState(serializeState(s));assert.equal(restored.activeLocation,'home');assert.deepEqual(restored.player,{x:4.25,y:3.75});assert.deepEqual(restored.inventorySlots,s.inventorySlots);assert.deepEqual(restored.inventory,s.inventory);
 restored.player={x:4,y:5};assert.ok(exitHome(restored,'down'));assert.equal(restored.inventorySlots[10],'axe');assert.equal(restored.inventory.wood,12);assert.equal(restored.day,1);assert.equal(restored.energy,100);
});

test('v0.5.7 old house saves preserve custom slots and migrate around new stove',()=>{const s=createState();syncSlots(s);assert.ok(moveSlot(s,0,9));s.homeRevision=1;s.activeLocation='home';s.player={x:7,y:0};s.coins=763;delete s.hp;delete s.maxHp;const next=deserializeState(serializeState(s));assert.equal(next.homeRevision,3);assert.equal(next.hp,100);assert.equal(next.inventorySlots[9],'axe');assert.equal(next.coins,763);assert.deepEqual(next.player,{x:7,y:1});});
