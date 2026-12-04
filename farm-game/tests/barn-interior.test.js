import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {BARN_ENTRANCE,BARN_ROOM,BARN_INSIDE_DOOR} from '../src/config/locations.js';
import {barnAction,enterBarn,exitBarn} from '../src/systems/BarnSystem.js';
import {canOccupy,walkable,findPath} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
test('compact empty barn entrance, exit, collision and persistence',()=>{
 const s=createState();assert.ok(findPath(s,s.player,BARN_ENTRANCE));s.player={...BARN_ENTRANCE};
 assert.equal(enterBarn(s,'down'),false);assert.equal(barnAction(s,'up'),'enterBarn');assert.ok(enterBarn(s,'up'));assert.deepEqual(s.player,BARN_INSIDE_DOOR);
 assert.deepEqual([BARN_ROOM.w,BARN_ROOM.h],[4,2]);for(let y=0;y<2;y++)for(let x=0;x<4;x++)assert.ok(walkable(s,x,y));
 assert.equal(walkable(s,-1,0),false);assert.equal(walkable(s,4,0),false);
 s.coins=777;const n=deserializeState(serializeState(s));assert.equal(n.activeLocation,'barn');assert.equal(n.coins,777);assert.deepEqual(n.player,BARN_INSIDE_DOOR);
 assert.equal(exitBarn(n,'up'),false);assert.ok(exitBarn(n,'down'));assert.equal(n.activeLocation,'farm');assert.deepEqual(n.player,BARN_ENTRANCE);assert.ok(canOccupy(n,n.player.x,n.player.y));
});
test('old barn saves migrate to farm without losing progress',()=>{const s=createState();delete s.barnInteriorRevision;s.activeLocation='barn';s.player={x:2,y:1};s.coins=777;s.inventory.wood=12;const n=deserializeState(serializeState(s));assert.equal(n.activeLocation,'farm');assert.equal(n.coins,777);assert.equal(n.inventory.wood,12);assert.ok(canOccupy(n,n.player.x,n.player.y));s.player={x:0,y:0};assert.throws(()=>deserializeState(serializeState(s)));});
