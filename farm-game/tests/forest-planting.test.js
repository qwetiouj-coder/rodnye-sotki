import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {forestTileAt,FOREST_TREES} from '../src/systems/ForestSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {advanceTrees} from '../src/systems/TreeSystem.js';
import {serializeState,deserializeState,saveLocal,SAVE_KEY} from '../src/systems/SaveSystem.js';
test('forest planting three species, separate growth, winter pause, axe and loot persistence',()=>{
 const s=createState();s.activeLocation='forest_01';s.player={x:38,y:10};
 for(const [id,x,variant] of [['pine_cone',38,4],['spruce_cone',37,2],['birch_catkin',36,1]]){
  s.inventory[id]=2;assert.ok(applyTool(s,'seed:'+id,x,9,true).ok);assert.equal(s.inventory[id],2);
  assert.ok(applyTool(s,'seed:'+id,x,9).ok);assert.equal(s.inventory[id],1);assert.deepEqual(forestTileAt(x,9,s).object,{type:'tree',variant,age:0});
 }
 assert.equal(s.energy,97);assert.equal(Object.keys(s.tileOverrides).length,0);
 const [px,py]=Object.entries(FOREST_TREES).find(([k,o])=>o.type==='protectedTree')[0].split(',').map(Number);
 for(const [x,y] of [[38,10],[38,9],[-1,9],[px,py]])assert.equal(applyTool(s,'seed:pine_cone',x,y).ok,false);
 assert.equal(s.inventory.pine_cone,1);
 s.day=85;advanceTrees(s,86,()=>1);assert.equal(forestTileAt(38,9,s).object.age,0);
 s.day=1;for(let i=0;i<28;i++){advanceTrees(s,s.day+1,()=>1);s.day++;}
 assert.equal(forestTileAt(38,9,s).object.age,28);assert.equal(forestTileAt(37,9,s).object.age,28);
 let n=deserializeState(serializeState(s));for(let i=0;i<8;i++)assert.ok(applyTool(n,'axe',38,9).ok);
 assert.equal(forestTileAt(38,9,n).object,null);assert.equal(n.forestDrops.find(d=>d.id==='wood').count,3);
 n=deserializeState(serializeState(n));assert.equal(Object.keys(n.forestPlantings).length,2);assert.equal(n.forestDrops.find(d=>d.id==='wood').count,3);
 assert.equal(applyTool(n,'seed:pine_cone',38,9).ok,false);
});
test('rev2 migrates without losing old tree state; rejects planted protected cell',()=>{
 const s=createState();s.forestRevision=2;delete s.forestPlantings;const [k]=Object.entries(FOREST_TREES).find(([k,o])=>o.type==='tree');s.forestChanges[k]=null;const raw=serializeState(s),n=deserializeState(raw);
 assert.equal(n.forestRevision,3);assert.equal(n.forestChanges[k],null);assert.deepEqual(n.forestPlantings,{});
 const data=new Map([[SAVE_KEY,raw]]);assert.ok(saveLocal({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},n));assert.equal(data.get(SAVE_KEY+':before-forest-planting'),raw);
 const [protectedKey]=Object.entries(FOREST_TREES).find(([k,o])=>o.type==='protectedTree');n.forestPlantings[protectedKey]={object:{type:'tree',variant:4,age:0}};assert.throws(()=>deserializeState(serializeState(n)));
});
