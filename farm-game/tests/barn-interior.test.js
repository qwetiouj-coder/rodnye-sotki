import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {BARN_ENTRANCE} from '../src/config/locations.js';
import {barnAction,enterBarn} from '../src/systems/BarnSystem.js';
import {canOccupy} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
test('removed barn cannot be entered',()=>{const s=createState();s.player={...BARN_ENTRANCE};assert.equal(barnAction(s,'up'),null);assert.equal(enterBarn(s,'up'),false);});
test('old barn saves migrate to farm without losing progress',()=>{const s=createState();s.activeLocation='barn';s.player={x:2,y:1};s.coins=777;s.inventory.wood=12;const n=deserializeState(serializeState(s));assert.equal(n.activeLocation,'farm');assert.equal(n.coins,777);assert.equal(n.inventory.wood,12);assert.ok(canOccupy(n,n.player.x,n.player.y));s.player={x:0,y:0};assert.throws(()=>deserializeState(serializeState(s)));});
