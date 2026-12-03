import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {HOME_DOOR} from '../src/config/locations.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {findPath,walkable} from '../src/systems/PlayerSystem.js';
import {canSleep,sleepAtHome} from '../src/systems/HomeSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {transferShipping} from '../src/systems/ShippingSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
test('house footprint blocks walking and tools, has a reachable entrance',()=>{const s=createState();for(const x of [8,9,10,11])for(const y of [3,4]){assert.equal(tileAt(s,x,y).landmark.id,'home');assert.equal(walkable(s,x,y),false);assert.equal(applyTool(s,'hoe',x,y).ok,false);}assert.ok(walkable(s,HOME_DOOR.x,HOME_DOOR.y));assert.ok(findPath(s,s.player,HOME_DOOR));});
test('sleep only near house; advances crops and payout once, restores energy',()=>{const s=createState();assert.equal(canSleep(s),false);assert.equal(sleepAtHome(s),null);assert.equal(s.day,1);applyTool(s,'hoe',7,7);applyTool(s,'seed:wheat',7,7);applyTool(s,'wateringCan',7,7);s.inventory.wood=3;transferShipping(s,'wood',3);s.player={...HOME_DOOR};assert.equal(canSleep(s),true);assert.equal(sleepAtHome(s).payout,6);assert.equal(s.day,2);assert.equal(s.coins,106);assert.equal(s.energy,100);assert.equal(tileAt(s,7,7).crop.growthDays,1);assert.deepEqual(s.player,HOME_DOOR);assert.equal(sleepAtHome(s).payout,0);});
test('v4 house migration preserves displaced crops and relocates old player',()=>{const v=createState();v.version=4;v.player={x:8,y:4};v.tileOverrides['8,4']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};v.tileOverrides['8,3']={soil:'tilled',watered:false};const s=deserializeState(serializeState(v));assert.equal(s.version,5);assert.deepEqual(s.player,HOME_DOOR);assert.equal(Object.keys(s.tileOverrides).length,2);assert.ok(Object.values(s.tileOverrides).some(p=>p.crop?.growthDays===2&&p.watered));assert.ok(Object.keys(s.tileOverrides).every(k=>!tileAt(s,...k.split(',').map(Number)).landmark));assert.deepEqual(deserializeState(serializeState(s)),s);});

test('expanded house preserves v5 crops and player from added footprint',()=>{const v=createState();v.player={x:11,y:4};v.tileOverrides['10,3']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};v.tileOverrides['11,4']={soil:'tilled',watered:false};const s=deserializeState(serializeState(v));assert.deepEqual(s.player,HOME_DOOR);assert.equal(Object.keys(s.tileOverrides).length,2);assert.ok(Object.values(s.tileOverrides).some(p=>p.crop?.growthDays===2&&p.watered));assert.ok(Object.keys(s.tileOverrides).every(k=>!tileAt(s,...k.split(',').map(Number)).landmark));assert.deepEqual(deserializeState(serializeState(s)),s);});
