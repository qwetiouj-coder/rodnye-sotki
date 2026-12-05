import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {HOME_HATCH,HOME_ROOM,CELLAR_ROOM,CELLAR_LANDING} from '../src/config/locations.js';
import {cellarAction,transitionCellar} from '../src/systems/CellarSystem.js';
import {walkable,canOccupy,findPath} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {CameraSystem} from '../src/systems/CameraSystem.js';
import {interiorLight} from '../src/rendering/InteriorLight.js';
import {applyTool} from '../src/systems/ToolSystem.js';
test('cellar entry and exit require proximity, preserve progress, same size as home',()=>{const s=createState();assert.equal(cellarAction(s,'left'),null);s.activeLocation='home';s.player={x:2,y:2};assert.equal(transitionCellar(s,'left'),false);s.player={...CELLAR_LANDING};assert.equal(cellarAction(s,'left'),'enterCellar');assert.ok(transitionCellar(s,'left'));assert.equal(s.activeLocation,'cellar');assert.equal(CELLAR_ROOM.w,HOME_ROOM.w);assert.equal(CELLAR_ROOM.h,HOME_ROOM.h);for(let y=0;y<3;y++)for(let x=0;x<5;x++)assert.equal(walkable(s,x,y),!([0,4].includes(x)&&y>=1));assert.ok(!walkable(s,5,2));assert.ok(!applyTool(s,'hoe',4,2).ok);assert.equal(s.day,1);assert.equal(s.energy,100);assert.ok(findPath(s,s.player,HOME_HATCH));assert.equal(cellarAction(s,'left'),'exitCellar');assert.ok(transitionCellar(s,'left'));assert.equal(s.activeLocation,'home');assert.deepEqual(s.player,CELLAR_LANDING);});
test('cellar save round trip, bounds, old home hatch position remains valid',()=>{const s=createState();s.activeLocation='cellar';s.player={x:1.2,y:.8};const next=deserializeState(serializeState(s));assert.deepEqual(next,s);s.player={x:5,y:2};assert.throws(()=>deserializeState(serializeState(s)));s.activeLocation='home';s.player={x:4,y:2};s.homeRevision=4;delete s.cellarRevision;delete s.crateStorage;const migrated=deserializeState(serializeState(s));assert.deepEqual(migrated.player,{x:3,y:2});assert.ok(canOccupy(migrated,3,2));assert.ok(!canOccupy(migrated,4,2));});
test('cellar camera and underground ambient light independent of stove and day',()=>{const s=createState();s.activeLocation='cellar';s.player={...CELLAR_LANDING};const c=new CameraSystem();c.follow(s.player,'cellar');assert.equal(c.bounds.maxX,5.3);assert.equal(c.bounds.minY,-3);s.stoveOpen=true;s.stoveFuelMs=10000;assert.deepEqual(interiorLight(s,'cellar'),{ambient:.56,fire:false,open:false,strength:0,radius:0});});

test('ladder spans back wall above existing exit; hatch only drawn in home',async()=>{
 const {renderHomeRoom}=await import('../src/rendering/HomeRenderer.js');
 const {CELLAR_LADDER}=await import('../src/config/locations.js');
 const s=createState(), ladder={}, hatch={}, calls=[];
 const ctx={fillRect(){},save(){},restore(){},translate(){},scale(){},getTransform(){return {a:1,d:1}},drawImage(...p){calls.push(p)},strokeRect(){}};
 const assets={images:new Map([[CELLAR_LADDER.sprite,ladder],[HOME_HATCH.sprite,hatch]]),draw(){}};
 const camera={w:1280,h:720,x:160,y:96,zoom:1.1};
 s.activeLocation='cellar';renderHomeRoom(ctx,camera,s,false,assets,null);
 assert.deepEqual(calls,[[ladder,0,-192,64,192]]);assert.equal(CELLAR_LADDER.x,HOME_HATCH.x);assert.ok(walkable(s,0,0));
 s.activeLocation='home';calls.length=0;renderHomeRoom(ctx,camera,s,false,assets,null);assert.deepEqual(calls,[[hatch,0,0,64,64]]);
});
