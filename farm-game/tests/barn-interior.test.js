import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {BARN_ENTRANCE,BARN_INSIDE_DOOR,BARN_ROOM,BARN_SHELVES} from '../src/config/locations.js';
import {barnAction,enterBarn,exitBarn} from '../src/systems/BarnSystem.js';
import {walkable,findPath,canOccupy,activeTileAt} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
test('four shelves, central passage, action-only barn entrance and exit',()=>{
 const s=createState();assert.ok(findPath(s,s.player,BARN_ENTRANCE));s.player={...BARN_ENTRANCE};assert.equal(enterBarn(s,'down'),false);assert.equal(barnAction(s,'up'),'enterBarn');assert.ok(enterBarn(s,'up'));assert.deepEqual(s.player,BARN_INSIDE_DOOR);assert.equal(BARN_ROOM.w,5);assert.equal(BARN_ROOM.h,4);
 assert.deepEqual(BARN_SHELVES.map(({x,y})=>[x,y]),[[0,0],[0,3],[3,0],[3,3]]);
 let blocked=0;for(let y=0;y<4;y++)for(let x=0;x<5;x++){const occupied=(y===0||y===3)&&x!==2;assert.equal(walkable(s,x,y),!occupied);if(occupied){blocked++;assert.equal(activeTileAt(s,x,y).object.type,'shelf');}}
 assert.equal(blocked,8);assert.ok(findPath(s,s.player,{x:2,y:0}));assert.equal(applyTool(s,'hoe',2,1).ok,false);assert.equal(exitBarn(s,'up'),false);assert.ok(exitBarn(s,'down'));assert.deepEqual(s.player,BARN_ENTRANCE);
});
test('reload inside barn preserves player, inventory and rejects shelf positions',()=>{
 const s=createState();s.player={...BARN_ENTRANCE};assert.ok(enterBarn(s,'up'));s.player={x:2,y:1};s.coins=777;
 const n=deserializeState(serializeState(s));assert.equal(n.activeLocation,'barn');assert.deepEqual(n.player,s.player);assert.equal(n.coins,777);assert.ok(canOccupy(n,2,1));n.player={x:0,y:0};assert.throws(()=>deserializeState(serializeState(n)));
});
