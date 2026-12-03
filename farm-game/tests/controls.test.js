import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {PlayerSystem,facingTile,walkable} from '../src/systems/PlayerSystem.js';
import {stickDirection} from '../src/systems/ControlSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
test('stick dead zone and cardinal directions',()=>{
 for(const [x,y,d] of [[0,0,null],[7,7,null],[20,5,'right'],[-20,5,'left'],[5,-20,'up'],[5,20,'down'],[20,20,'right']])assert.equal(stickDirection(x,y),d);
});
test('direct step interpolates one tile, finishes once and does not spend energy',()=>{
 const s=createState(),p=new PlayerSystem(s);s.tileOverrides['9,12']={object:null};
 assert.ok(p.step('left'));p.update(.10);assert.ok(p.moving);assert.equal(s.player.x,10);assert.ok(!p.step('right'));
 p.update(1);assert.deepEqual(s.player,{x:9,y:12});assert.ok(!p.moving);assert.equal(s.energy,100);
 p.update(1);assert.equal(s.player.x,9);
});
test('blocked direction faces obstacle, never routes around it or applies tool automatically',()=>{
 const s=createState(),p=new PlayerSystem(s);s.tileOverrides['9,12']={object:{type:'tree',variant:1}};
 assert.ok(!p.step('left'));assert.equal(p.direction,'left');assert.equal(facingTile(s,p.direction).object.type,'tree');
 p.update(1);assert.deepEqual(s.player,{x:10,y:12});assert.equal(s.energy,100);
 assert.ok(applyTool(s,'axe',9,12,true).ok);p.animate('axe',()=>applyTool(s,'axe',9,12));
 assert.ok(!p.step('down'));p.update(.31);assert.equal(s.energy,100);p.update(.01);assert.equal(s.energy,95);p.update(1);assert.equal(s.inventory.wood,3);
});
test('map edge, house, fence, and pond use existing collision rules',()=>{
 const s=createState(),p=new PlayerSystem(s);
 for(const [x,y,dir,tx,ty] of [[0,0,'left',-1,0],[12,10,'up',12,9],[10,5,'up',10,4],[13,19,'right',14,19]]){
  s.player={x,y};p.reset(s);assert.ok(!walkable(s,tx,ty));assert.ok(!p.step(dir));assert.equal(p.direction,dir);assert.deepEqual(s.player,{x,y});
 }
});
