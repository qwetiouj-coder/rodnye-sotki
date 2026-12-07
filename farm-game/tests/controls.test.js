import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from './estate-fixture.js';
import {PlayerSystem,facingTile,walkable,canOccupy} from '../src/systems/PlayerSystem.js';
import {stickDirection} from '../src/systems/ControlSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
test('stick dead zone and eight sectors',()=>{for(const [x,y,d] of [[0,0,null],[7,7,null],[20,5,'right'],[-20,5,'left'],[5,-20,'up'],[5,20,'down'],[20,20,'downRight'],[-20,20,'downLeft'],[20,-20,'upRight'],[-20,-20,'upLeft']])assert.equal(stickDirection(x,y),d);});
test('continuous walking stops at fractional coordinates, diagonal speed normalized, saved exactly',()=>{const s=createState();s.player={x:26,y:21};const p=new PlayerSystem(s);assert.ok(p.move('downRight',.1));assert.ok(Math.abs(Math.hypot(p.x-26,p.y-21)-.3)<1e-8);assert.ok(p.x>26&&p.y>21);assert.equal(p.aim,'downRight');p.stop();p.update(.4);assert.deepEqual(s.player,{x:p.x,y:p.y});assert.ok(!p.moving);assert.deepEqual(deserializeState(serializeState(s)).player,s.player);assert.equal(s.energy,100);});
test('collision blocks penetration, facing and actions are independent of motion',()=>{const s=createState();s.player={x:26,y:21};const p=new PlayerSystem(s);s.tileOverrides['25,21']={object:{type:'tree',variant:1,age:28}};p.move('left',1);assert.ok(p.x>=25.68-1e-8&&p.x<26);assert.ok(canOccupy(s,p.x,p.y));assert.equal(facingTile(s,p.aim).object.type,'tree');p.stop();assert.ok(applyTool(s,'axe',25,21,true).ok);p.animate('axe',()=>applyTool(s,'axe',25,21));assert.ok(!p.move('down',.2));p.update(.31);assert.equal(s.tileOverrides['25,21'].hits,undefined);p.update(.01);assert.equal(s.tileOverrides['25,21'].hits,1);p.update(1);assert.equal(s.inventory.wood,0);});
test('map edge, house, fence, and pond retain collision footprint',()=>{const s=createState(),p=new PlayerSystem(s);for(const [x,y,dir,tx,ty] of [[0,13,'left',-1,13],[17,14,'up',17,13],[14,16,'up',14,15],[11,20,'right',12,20],[13,1,'up',13,0]]){s.player={x,y};p.reset(s);assert.ok(!walkable(s,tx,ty));p.move(dir,1);assert.ok(canOccupy(s,p.x,p.y));assert.ok(Math.round(p.x)===x);assert.ok(Math.round(p.y)===y);}});
test('diagonal cannot tunnel through blocked corner',()=>{const s=createState();s.player={x:26,y:21};const p=new PlayerSystem(s);s.tileOverrides['27,21']={object:{type:'rock'}};s.tileOverrides['26,22']={object:{type:'tree'}};p.move('downRight',1);assert.ok(canOccupy(s,p.x,p.y));assert.equal(Math.round(p.x),26);assert.equal(Math.round(p.y),21);});
test('fall effect starts once and expires without altering saved map',()=>{const s=createState(),p=new PlayerSystem(s);p.fallTree(9,12,1,'spring');assert.equal(p.falls.length,1);assert.equal(p.falls[0].side,-1);p.update(.5);assert.equal(p.falls[0].time,.5);p.update(.5);assert.equal(p.falls.length,0);});

test('fractional facing ray targets the first cell and cannot act through a blocked corner',()=>{
 const s=createState();s.player={x:10,y:12};s.tileOverrides['11,12']={object:{type:'rock'}};s.tileOverrides['10,13']={object:{type:'tree'}};
 assert.equal(facingTile(s,'downRight').object.type,'tree');
 s.player={x:10.28,y:12};assert.equal(facingTile(s,'downRight').object.type,'rock');
 s.tileOverrides['11,12']={object:null};s.tileOverrides['10,13']={object:null};s.player={x:10,y:12};
 assert.deepEqual([facingTile(s,'downRight').x,facingTile(s,'downRight').y],[11,13]);
 s.player={x:10.28,y:12};assert.deepEqual([facingTile(s,'downRight').x,facingTile(s,'downRight').y],[11,12]);
});
test('deterministic stress walk across farm: collisions, fractional save and direction changes',()=>{
 const s=createState(),p=new PlayerSystem(s),dirs=['up','down','left','right','upLeft','upRight','downLeft','downRight'];let seed=3492;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 let d='down';
 for(let i=0;i<6000;i++){
  if(i%11===0)d=dirs[Math.floor(rand()*dirs.length)];
  p.move(d,.01+rand()*.04);p.stop();assert.ok(canOccupy(s,p.x,p.y));
  if(i%37===0){const next=deserializeState(serializeState(s));assert.deepEqual(next.player,s.player);}
 }
 assert.equal(s.energy,100);assert.ok(!p.move('right',Infinity));assert.ok(!p.move('right',NaN));
});
