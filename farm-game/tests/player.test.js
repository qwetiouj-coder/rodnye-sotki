import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {findPath,walkable,PlayerSystem} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {tileAt} from '../src/systems/WorldSystem.js';
test('player spawn and path to ground',()=>{const s=createState();assert.ok(walkable(s,8,8));const path=findPath(s,s.player,{x:6,y:6});assert.equal(path.length,4);assert.deepEqual(path.at(-1),{x:6,y:6});});
test('route goes around shipping box and stops beside it',()=>{const s=createState();const path=findPath(s,{x:9,y:5},{x:9,y:7});assert.equal(path.length,4);assert.ok(path.every(p=>walkable(s,p.x,p.y)));const adjacent=findPath(s,s.player,{x:9,y:6},true).at(-1);assert.equal(Math.abs(adjacent.x-9)+Math.abs(adjacent.y-6),1);assert.equal(findPath(s,s.player,{x:9,y:6}),null);});
test('tool applies only on arrival; walking is free',()=>{const s=createState(),p=new PlayerSystem(s);let n=0;p.go({x:6,y:6},true,()=>{n++;assert.ok(applyTool(s,'hoe',6,6).ok);});p.update(.05);assert.equal(s.energy,100);for(let i=0;i<100;i++)p.update(.05);assert.equal(n,1);assert.equal(s.energy,98);assert.equal(Math.abs(s.player.x-6)+Math.abs(s.player.y-6),1);assert.equal(tileAt(s,6,6).soil,'tilled');});
test('cancelled action does not execute, and replacement executes once',()=>{const s=createState(),p=new PlayerSystem(s);let n=0;p.go({x:5,y:5},false,()=>n+=100);p.update(.1);p.go({x:7,y:8},false,()=>n++);p.update(2);assert.equal(n,1);assert.deepEqual(s.player,{x:7,y:8});});
test('old saves spawn player and new saves retain position',()=>{const s=createState();const old=JSON.parse(serializeState(s));delete old.player;assert.deepEqual(deserializeState(JSON.stringify(old)).player,{x:8,y:8});s.player={x:7,y:8};assert.deepEqual(deserializeState(serializeState(s)).player,s.player);s.player={x:9,y:6};assert.throws(()=>deserializeState(serializeState(s)));});
test('out of map rejected',()=>{const s=createState();assert.equal(findPath(s,s.player,{x:24,y:4},true),null);});

test('calm walking speed: three tiles per second and phase tied to distance',()=>{const s=createState(),p=new PlayerSystem(s);let arrivals=0;assert.ok(p.go({x:7,y:8},false,()=>arrivals++));p.update(.25);assert.equal(p.x,7.25);assert.equal(p.y,8);assert.equal(p.moving,true);assert.equal(arrivals,0);assert.ok(Math.abs(p.phase-1.5*Math.PI)<1e-9);p.update(1/12);assert.equal(p.x,7);assert.equal(p.moving,false);assert.equal(arrivals,1);assert.ok(Math.abs(p.phase-2*Math.PI)<1e-9);assert.equal(s.energy,100);});

test('axe windup delays impact; cancelling before impact is free',()=>{const s=createState(),p=new PlayerSystem(s);let hits=0;p.animate('axe',()=>hits++);p.update(.20);assert.equal(hits,0);p.cancel();p.update(1);assert.equal(hits,0);p.animate('axe',()=>hits++);p.update(.31);assert.equal(hits,0);p.update(.01);assert.equal(hits,1);p.update(1);assert.equal(hits,1);assert.equal(p.actionTime,0);});

test('pickaxe uses three-phase timing and applies impact exactly once; cancellation is free',()=>{const s=createState(),p=new PlayerSystem(s);let hits=0;p.animate('pickaxe',()=>hits++);assert.equal(p.actionTime,.72);p.update(.20);assert.equal(hits,0);p.cancel();p.update(1);assert.equal(hits,0);p.animate('pickaxe',()=>hits++);p.update(.31);assert.equal(hits,0);p.update(.01);assert.equal(hits,1);p.update(1);assert.equal(hits,1);assert.equal(p.actionTime,0);});
