import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {loadLocal,saveLocal,serializeState,SAVE_KEY,STABLE_MIGRATION_BACKUP_KEY,MOVEMENT_MIGRATION_BACKUP_KEY,HOME_MIGRATION_BACKUP_KEY,BED_MIGRATION_BACKUP_KEY,STOVE_MIGRATION_BACKUP_KEY,COMPACT_HOME_BACKUP_KEY} from '../src/systems/SaveSystem.js';
import {tileAt} from '../src/systems/WorldSystem.js';
const oldSave=()=>{const s=createState();delete s.mapRevision;s.player={x:8,y:8};s.coins=777;s.energy=67;s.day=3;s.tileOverrides={'7,7':{soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}},'10,4':{soil:'tilled',watered:false,crop:{type:'potato',growthDays:1,rotten:false}}};return serializeState(s);};
const memory=data=>({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)});
test('stable key migrates old 24x24 progress once, preserves backup, never touches PREVIEW or DEV',()=>{
 const raw=oldSave(),data=new Map([[SAVE_KEY,raw],['farm-game-art02-preview-v053','preview'],['dev:'+SAVE_KEY,'dev']]),storage=memory(data);
 const result=loadLocal(storage);assert.ok(result.ok);const s=result.state;assert.equal(s.mapRevision,4);assert.deepEqual(s.player,{x:10,y:12});assert.equal(s.coins,777);assert.equal(s.energy,67);assert.equal(s.day,3);assert.equal(tileAt(s,9,11).crop.growthDays,2);assert.equal(tileAt(s,9,11).watered,true);
 assert.equal(Object.values(s.tileOverrides).filter(t=>t.crop?.type==='potato').length,1);
 assert.ok(saveLocal(storage,s));assert.equal(data.get(STABLE_MIGRATION_BACKUP_KEY),raw);assert.deepEqual(loadLocal(storage).state,s);s.coins++;assert.ok(saveLocal(storage,s));assert.equal(data.get(STABLE_MIGRATION_BACKUP_KEY),raw);assert.equal(data.get('farm-game-art02-preview-v053'),'preview');assert.equal(data.get('dev:'+SAVE_KEY),'dev');
});
test('stable reads the legacy key only when current stable is absent, never touches PREVIEW',()=>{const raw=oldSave(),data=new Map([['farm-game-v03',raw],['farm-game-art02-preview-v053','preview']]),storage=memory(data);const s=loadLocal(storage).state;assert.equal(s.coins,777);assert.ok(saveLocal(storage,s));assert.equal(data.get('farm-game-v03'),raw);assert.equal(data.get('farm-game-art02-preview-v053'),'preview');assert.equal(loadLocal(storage).state.coins,777);});
test('backup failure does not overwrite existing stable save',()=>{
 const raw=oldSave(),data=new Map([[SAVE_KEY,raw]]),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(k===STABLE_MIGRATION_BACKUP_KEY)throw Error('quota');data.set(k,v);}};
 assert.equal(saveLocal(storage,loadLocal(storage).state),false);assert.equal(data.get(SAVE_KEY),raw);
});

test('pre-free-movement save on current map is preserved exactly, and new saves retain fractional coordinates',()=>{
 const old=createState();delete old.movementRevision;old.coins=543;const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage=memory(data);
 const result=loadLocal(storage);assert.ok(result.ok);assert.equal(result.state.coins,543);assert.equal(result.state.movementRevision,1);assert.ok(saveLocal(storage,result.state));assert.equal(data.get(MOVEMENT_MIGRATION_BACKUP_KEY),raw);
 result.state.player={x:10.25,y:12.25};assert.ok(saveLocal(storage,result.state));assert.deepEqual(loadLocal(storage).state.player,result.state.player);assert.equal(data.get(MOVEMENT_MIGRATION_BACKUP_KEY),raw);
});
test('failed free-movement backup does not overwrite the old stable record',()=>{
 const old=createState();delete old.movementRevision;const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(k===MOVEMENT_MIGRATION_BACKUP_KEY)throw Error('quota');data.set(k,v);}};
 assert.equal(saveLocal(storage,loadLocal(storage).state),false);assert.equal(data.get(SAVE_KEY),raw);
});

test('v0.5.5 save is preserved exactly before first house-room save',()=>{
 const old=createState();delete old.homeRevision;old.coins=321;const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage=memory(data);
 const result=loadLocal(storage);assert.ok(result.ok);assert.equal(result.state.activeLocation,'farm');assert.equal(result.state.coins,321);assert.ok(saveLocal(storage,result.state));assert.equal(data.get(HOME_MIGRATION_BACKUP_KEY),raw);assert.equal(result.state.homeRevision,4);
});
test('home backup failure leaves prior farm save untouched',()=>{const old=createState();delete old.homeRevision;const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>{if(k===HOME_MIGRATION_BACKUP_KEY)throw Error('quota');data.set(k,v);}};assert.equal(saveLocal(storage,loadLocal(storage).state),false);assert.equal(data.get(SAVE_KEY),raw);});

test('pre-bed indoor save is backed up exactly',()=>{const old=createState();old.homeRevision=1;old.activeLocation='home';old.player={x:0,y:0};const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage=memory(data);const s=loadLocal(storage).state;assert.ok(saveLocal(storage,s));assert.equal(data.get(BED_MIGRATION_BACKUP_KEY),raw);assert.deepEqual(s.player,{x:1,y:1});});

test('pre-stove indoor save is backed up and preserved on backup failure',()=>{const old=createState();old.homeRevision=2;old.activeLocation='home';old.player={x:8,y:0};const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage=memory(data);const s=loadLocal(storage).state;assert.deepEqual(s.player,{x:4,y:1});assert.equal(saveLocal({getItem:storage.getItem,setItem:(k,v)=>{if(k===STOVE_MIGRATION_BACKUP_KEY)throw Error('quota');storage.setItem(k,v);}},s),false);assert.equal(data.get(SAVE_KEY),raw);assert.ok(saveLocal(storage,s));assert.equal(data.get(STOVE_MIGRATION_BACKUP_KEY),raw);});

test('compact house migration backs up exact revision 3 save and does not overwrite on quota failure',()=>{const old=createState();old.homeRevision=3;old.activeLocation='home';old.player={x:8,y:5};old.coins=311;const raw=serializeState(old),data=new Map([[SAVE_KEY,raw]]),storage=memory(data);const s=loadLocal(storage).state;assert.deepEqual(s.player,{x:4,y:2});assert.equal(s.coins,311);assert.equal(saveLocal({getItem:storage.getItem,setItem:(k,v)=>{if(k===COMPACT_HOME_BACKUP_KEY)throw Error('quota');storage.setItem(k,v);}},s),false);assert.equal(data.get(SAVE_KEY),raw);assert.ok(saveLocal(storage,s));assert.equal(data.get(COMPACT_HOME_BACKUP_KEY),raw);});

test('v0.5.7 real schema: stable progress and indoor position migrate, exact original is backed up; preview and dev isolated',()=>{
 const old={version:5,mapRevision:4,movementRevision:1,homeRevision:1,player:{x:8,y:5},day:17,energy:63,maxEnergy:100,coins:789,inventory:{wheatSeed:12,potatoSeed:3,wheat:4,potato:5,wood:18,stone:9,coal:2},tools:['axe','pickaxe','hoe','wateringCan'],skills:Object.fromEntries(['woodcutting','mining','farming','watering'].map(k=>[k,{level:1,xp:0}])),openLocations:['farm'],unlockedExpansion:0,activeLocation:'home',shipping:{items:{wheat:2},lastPayout:15},tileOverrides:{'8,13':{soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}}},inventorySlots:['axe','pickaxe','hoe','wateringCan','wheatSeed','wood']};
 const raw=JSON.stringify(old),backup=SAVE_KEY+':before-v0.5.8',data=new Map([[SAVE_KEY,raw],['farm-game-art02-preview-v053','preview'],['dev:'+SAVE_KEY,'dev']]),storage=memory(data);
 const result=loadLocal(storage);assert.ok(result.ok);const s=result.state;assert.equal(s.homeRevision,4);assert.equal(s.activeLocation,'home');assert.equal(s.coins,789);assert.equal(s.energy,63);assert.equal(s.day,17);assert.equal(s.inventory.wood,18);assert.equal(s.inventory.wheat,4);assert.equal(s.inventory.birch_catkin,0);assert.equal(s.shipping.items.wheat,2);assert.equal(tileAt(s,8,13).crop.growthDays,2);assert.equal(s.inventorySlots[5],'wood');
 assert.equal(saveLocal({getItem:storage.getItem,setItem:(k,v)=>{if(k===backup)throw Error('quota');storage.setItem(k,v);}},s),false);assert.equal(data.get(SAVE_KEY),raw);assert.ok(saveLocal(storage,s));assert.equal(data.get(backup),raw);assert.deepEqual(loadLocal(storage).state,s);s.coins++;assert.ok(saveLocal(storage,s));assert.equal(data.get(backup),raw);assert.equal(data.get('farm-game-art02-preview-v053'),'preview');assert.equal(data.get('dev:'+SAVE_KEY),'dev');
});
