import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {walkable,canOccupy} from '../src/systems/PlayerSystem.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {advanceCalendarDay} from '../src/systems/DaySystem.js';
import {placeIrrigation,removeIrrigation,toggleIrrigationPump,poweredIrrigation,irrigationMask,waterIrrigation,drawIrrigation,drawSprinklerSpray} from '../src/systems/IrrigationSystem.js';
function irrigationFixture(){const s=createState(7391);Object.assign(s.inventory,{hose:40,splitter:6,pump:2,sprinkler:6});return s;}
function installNetwork(){const s=irrigationFixture();for(const [kind,x,y,dir] of [['pump',20,11,1],['hose',21,11,0],['hose',21,12,0],['hose',21,13,0],['hose',21,14,0],['hose',22,14,0],['hose',23,14,0],['sprinkler',23,13,2]])assert.ok(placeIrrigation(s,kind,x,y,dir).ok,kind+' '+x+','+y);return s;}
test('real estate water network, ports, sprinkler and crop growth',()=>{const s=installNetwork();assert.equal(poweredIrrigation(s).size,0);assert.ok(walkable(s,21,11));assert.ok(walkable(s,21,14));assert.ok(canOccupy(s,21,14));assert.equal(walkable(s,20,11),false);assert.equal(walkable(s,23,13),false);assert.equal(s.inventory.hose,34);assert.equal(irrigationMask(s,21,11),12);assert.ok(applyTool(s,'hoe',24,13).ok);assert.ok(applyTool(s,'seed:wheat',24,13).ok);assert.ok(toggleIrrigationPump(s,20,11).ok);assert.equal(poweredIrrigation(s).size,8);assert.equal(waterIrrigation(s),1);assert.equal(tileAt(s,24,13).watered,true);advanceCalendarDay(s);assert.equal(tileAt(s,24,13).crop.growthDays,1);assert.equal(tileAt(s,24,13).watered,true);assert.ok(removeIrrigation(s,21,12).ok);assert.equal(s.inventory.hose,35);assert.equal(poweredIrrigation(s).size,2);advanceCalendarDay(s);assert.equal(tileAt(s,24,13).watered,false);});
test('network persists, cannot overwrite crops or landmarks, winter is dry',()=>{const s=installNetwork();toggleIrrigationPump(s,20,11);assert.deepEqual(deserializeState(serializeState(s)).irrigation,s.irrigation);assert.equal(placeIrrigation(s,'pump',24,18,0).ok,false);assert.equal(placeIrrigation(s,'hose',19,12,0).ok,false);assert.equal(placeIrrigation(s,'hose',21,12,0).ok,false);assert.equal(applyTool(s,'hoe',23,14).ok,false);s.day=85;assert.equal(poweredIrrigation(s).size,0);const old=JSON.parse(serializeState(s));delete old.irrigation;assert.deepEqual(deserializeState(JSON.stringify(old)).irrigation,{});});
test('splitter branches, ordinary hose rejects third connection',()=>{const s=irrigationFixture();for(const [kind,x,y] of [['hose',26,21],['hose',25,21],['hose',27,21]])assert.ok(placeIrrigation(s,kind,x,y).ok);assert.equal(placeIrrigation(s,'hose',26,22).ok,false);assert.ok(removeIrrigation(s,26,21).ok);assert.ok(placeIrrigation(s,'splitter',26,21).ok);assert.ok(placeIrrigation(s,'hose',26,22).ok);assert.equal(irrigationMask(s,26,21),14);assert.ok(canOccupy(s,26,21));assert.deepEqual(deserializeState(serializeState(s)).inventory,s.inventory);});

test('legacy separate stock migrates exactly once; preserves placed network and slot layout',()=>{const s=installNetwork();const old=JSON.parse(serializeState(s));old.irrigationStock={hose:73,splitter:9,pump:4,sprinkler:12};delete old.irrigationInventoryRevision;for(const k of Object.keys(old.irrigationStock))delete old.inventory[k];const next=deserializeState(JSON.stringify(old));for(const [k,n] of Object.entries(old.irrigationStock)){assert.equal(next.inventory[k],n);assert.ok(next.inventorySlots.includes(k));}assert.equal(next.irrigationStock,undefined);assert.deepEqual(next.irrigation,s.irrigation);assert.deepEqual(deserializeState(serializeState(next)),next);assert.ok(removeIrrigation(next,21,12).ok);assert.equal(next.inventory.hose,74);});

test('sprinkler waters all 24 neighbors of a 5x5 square independently of inlet direction; no water beyond radius',()=>{const s=irrigationFixture();s.irrigation={'20,11':{kind:'pump',dir:1,on:true},'21,11':{kind:'sprinkler',dir:3,on:false}};for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)s.tileOverrides[(21+dx)+','+(11+dy)]={soil:'tilled',watered:false};assert.equal(waterIrrigation(s),24);for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)assert.equal(s.tileOverrides[(21+dx)+','+(11+dy)].watered,Math.max(Math.abs(dx),Math.abs(dy))<=2&&!!(dx||dy));s.irrigation['20,11'].on=false;assert.equal(waterIrrigation(s),0);s.irrigation['20,11'].on=true;s.day=85;assert.equal(poweredIrrigation(s).size,0);});

test('visual spray is confined to one tile and pump pulse is centered scale only',()=>{const s=installNetwork();toggleIrrigationPump(s,20,11);const power=poweredIrrigation(s),calls=[],atlas={},spray={},assets={images:new Map([['irrigation_atlas',atlas],['sprinkler_spray_6x160',spray]])},ctx={drawImage:(...a)=>calls.push(a),save(){},restore(){}};for(let i=0;i<6;i++)drawSprinklerSpray(ctx,assets,s,23,13,64,power,i*130);assert.equal(calls.length,6);for(const c of calls){assert.equal(c[0],spray);assert.deepEqual(c.slice(5),[23*64,13*64,64,64]);}calls.length=0;drawSprinklerSpray(ctx,assets,s,23,13,64,new Set(),0);assert.equal(calls.length,0);for(const now of [0,200,600])drawIrrigation(ctx,assets,s,20,11,64,power,now);assert.equal(calls.length,3);for(const [i,scale] of [1,1.03,.97].entries()){const [x,y,w,h]=calls[i].slice(5);assert.equal(w,64*scale);assert.equal(h,w);assert.equal(x+w/2,20.5*64);assert.equal(y+h/2,11.5*64);}calls.length=0;drawIrrigation(ctx,assets,s,20,11,64,new Set(),200);assert.deepEqual(calls[0].slice(5),[20*64,11*64,64,64]);});

test('two real sprinklers share a pump; overlap, isolation and save round trip',()=>{
 const s=installNetwork();
 assert.ok(removeIrrigation(s,23,14).ok);
 assert.ok(placeIrrigation(s,'splitter',23,14).ok);
 assert.ok(placeIrrigation(s,'sprinkler',24,14,3).ok);
 assert.ok(toggleIrrigationPump(s,20,11).ok);
 assert.equal(poweredIrrigation(s).size,9);
 // Choose actual free grass inside the first, shared and second coverage zones.
 const zones=[(a,b)=>a&&!b,(a,b)=>a&&b,(a,b)=>!a&&b];
 const beds=zones.map(zone=>{
  for(let y=11;y<=16;y++)for(let x=21;x<=26;x++){
   const a=Math.max(Math.abs(x-23),Math.abs(y-13))<=2;
   const b=Math.max(Math.abs(x-24),Math.abs(y-14))<=2;
   const q=tileAt(s,x,y);
   if(zone(a,b)&&q?.terrain==='grass'&&!q.object&&!q.landmark&&!q.pond&&applyTool(s,'hoe',x,y).ok)return {x,y};
  }
  assert.fail('No free bed in a coverage zone');
 });
 assert.equal(waterIrrigation(s),3);
 assert.equal(waterIrrigation(s),0,'overlap must not double count');
 const copy=deserializeState(serializeState(s));
 assert.deepEqual(copy.irrigation,s.irrigation);
 assert.deepEqual(copy.inventory,s.inventory);
 assert.ok(removeIrrigation(copy,23,13).ok);
 for(const {x,y} of beds)copy.tileOverrides[x+','+y].watered=false;
 assert.equal(waterIrrigation(copy),2);
 assert.equal(tileAt(copy,beds[0].x,beds[0].y).watered,false);
 assert.equal(tileAt(copy,beds[1].x,beds[1].y).watered,true);
 assert.equal(tileAt(copy,beds[2].x,beds[2].y).watered,true);
 assert.equal(copy.inventory.sprinkler,s.inventory.sprinkler+1);
});

test('powered network persists through winter and automatically resumes in spring',()=>{
 const s=installNetwork();
 assert.ok(toggleIrrigationPump(s,20,11).ok);
 s.day=84;
 assert.ok(applyTool(s,'hoe',24,13).ok);
 assert.equal(waterIrrigation(s),1);
 advanceCalendarDay(s);
 assert.equal(s.day,85);
 assert.equal(tileAt(s,24,13).watered,false);
 assert.equal(poweredIrrigation(s).size,0);
 const winter=deserializeState(serializeState(s));
 assert.deepEqual(winter.irrigation,s.irrigation);
 assert.equal(winter.irrigation['20,11'].on,true);
 for(let i=0;i<28;i++)advanceCalendarDay(winter);
 assert.equal(winter.day,113);
 assert.equal(poweredIrrigation(winter).size,8);
 assert.deepEqual(winter.irrigation,s.irrigation);
 assert.deepEqual(deserializeState(serializeState(winter)).irrigation,s.irrigation);
});

test('large cyclic graph terminates, reaches each connected node once and respects pump direction',()=>{
 // Synthetic topology stress test, not a valid placement/save fixture.
 const s=irrigationFixture();
 s.irrigation={'20,11':{kind:'pump',dir:1,on:true}};
 for(let y=0;y<30;y++)for(let x=21;x<=36;x++)s.irrigation[x+','+y]={kind:'splitter',dir:0,on:false};
 s.irrigation['37,11']={kind:'sprinkler',dir:3,on:false};
 s.irrigation['37,12']={kind:'sprinkler',dir:1,on:false};
 for(let i=0;i<25;i++){
  const powered=poweredIrrigation(s);
  assert.equal(powered.size,482);
  assert.ok(powered.has('37,11'));
  assert.ok(!powered.has('37,12'));
 }
 s.irrigation['20,11'].on=false;
 assert.equal(poweredIrrigation(s).size,0);
 s.irrigation['20,11'].on=true;s.irrigation['20,11'].dir=0;
 assert.deepEqual([...poweredIrrigation(s)],['20,11']);
});

test('rejected placement and full-stack demolition do not consume or duplicate equipment',()=>{
 const s=installNetwork();
 const before=serializeState(s);
 assert.equal(placeIrrigation(s,'hose',21,12).ok,false);
 assert.equal(placeIrrigation(s,'pump',24,18,0).ok,false);
 assert.equal(serializeState(s),before);
 s.inventory.hose=100000000;
 const full=serializeState(s);
 assert.equal(removeIrrigation(s,21,12).ok,false);
 assert.equal(serializeState(s),full);
 s.inventory.hose--;
 assert.ok(removeIrrigation(s,21,12).ok);
 assert.equal(s.inventory.hose,100000000);
 assert.equal(removeIrrigation(s,21,12).ok,false);
 assert.equal(s.inventory.hose,100000000);
});
