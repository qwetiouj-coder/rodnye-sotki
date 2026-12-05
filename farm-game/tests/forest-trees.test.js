import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {forestTileAt} from '../src/systems/ForestSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {collectDrops} from '../src/systems/DropSystem.js';
test('forest exact 25/75 and protected trunks immutable; cut, collect, save',()=>{const s=createState();s.activeLocation='forest_01';let cut=[],keep=[];for(let y=0;y<28;y++)for(let x=0;x<40;x++){const q=forestTileAt(x,y,s);if(q.object?.type==='tree')cut.push(q);if(q.object?.type==='protectedTree')keep.push(q);}assert.equal(cut.length,24);assert.equal(keep.length,72);const a=keep[0],b=cut[0];assert.equal(applyTool(s,'axe',a.x,a.y).ok,false);assert.equal(s.energy,100);for(let i=0;i<8;i++)assert.ok(applyTool(s,'axe',b.x,b.y).ok);assert.equal(forestTileAt(b.x,b.y,s).object,null);assert.equal(s.drops.length,0);assert.equal(s.forestDrops[0].count,3);s.player={x:b.x,y:b.y};const n=deserializeState(serializeState(s));assert.equal(forestTileAt(b.x,b.y,n).object,null);assert.equal(collectDrops(n)[0].count,3);assert.equal(n.inventory.wood,3);assert.equal(n.forestDrops.length,0);});
