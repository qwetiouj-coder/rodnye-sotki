import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {VILLAGE_LAYOUT,VILLAGE_AREA,VILLAGE_GATE_Y,villageTileAt} from '../src/config/village.js';
import {villageTransition} from '../src/systems/VillageSystem.js';
import {canOccupy} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
test('exact village layout, boundaries and collisions',()=>{assert.equal(VILLAGE_AREA.w,64);assert.equal(VILLAGE_AREA.h,28);assert.equal(VILLAGE_LAYOUT.objects.length,64);assert.equal(villageTileAt(-1,3),null);assert.ok(villageTileAt(0,0).object);assert.equal(villageTileAt(1,VILLAGE_GATE_Y).object,null);});
test('east gate round trip and village save',()=>{const s=createState();s.player={x:37,y:16};assert.equal(villageTransition(s,'right'),true);assert.equal(s.activeLocation,'village_01');assert.ok(canOccupy(s,1,VILLAGE_GATE_Y));const copy=deserializeState(serializeState(s));assert.equal(copy.activeLocation,'village_01');assert.deepEqual(copy.player,s.player);copy.player={x:0,y:VILLAGE_GATE_Y};assert.equal(villageTransition(copy,'left'),true);assert.equal(copy.activeLocation,'farm');assert.deepEqual(copy.player,{x:36,y:16});});
