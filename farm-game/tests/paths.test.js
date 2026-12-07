import test from 'node:test';
import assert from 'node:assert/strict';
import {FARM_PATH,farmPathAt,farmPathMask,farmPathSlot,drawFarmPath} from '../src/config/paths.js';
import {createState} from './estate-fixture.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {HOME_ENTRANCE,WELL_ACCESS} from '../src/config/locations.js';
import {pondCell} from '../src/config/pond.js';
import {readFileSync} from 'node:fs';
test('all exported path tiles are walkable, connected and free of buildings and pond',()=>{const s=createState(),keys=new Set(FARM_PATH.map(p=>p.x+','+p.y));assert.equal(keys.size,FARM_PATH.length);for(const p of FARM_PATH){assert.ok(walkable(s,p.x,p.y),JSON.stringify(p));assert.ok(farmPathMask(p.x,p.y));assert.equal(pondCell(p.x,p.y),null);}const seen=new Set(),pending=[HOME_ENTRANCE];while(pending.length){const p=pending.pop(),k=p.x+','+p.y;if(seen.has(k)||!farmPathAt(p.x,p.y))continue;seen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])pending.push({x:p.x+dx,y:p.y+dy});}assert.equal(seen.size,FARM_PATH.length);assert.ok(farmPathAt(WELL_ACCESS.x,WELL_ACCESS.y));for(const [x,y] of [[0,13],[37,16],[20,29]])assert.ok(farmPathAt(x,y));});
test('all fifteen narrow shapes and four season atlases; 32px crops and round cap',()=>{
 for(let m=1;m<=15;m++){const p=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]];assert.equal(farmPathMask(0,0,(x,y)=>p.some(([bit,dx,dy])=>(m&bit)&&x===dx&&y===dy)),m);assert.equal(farmPathSlot(m),m+8);}
 assert.equal(farmPathSlot(0),null);
 for(const season of ['spring','summer','autumn','winter']){
  const data=readFileSync(new URL('../public/assets/tiles/path_'+season+'_atlas.png',import.meta.url));assert.equal(data.readUInt32BE(16),256);assert.equal(data.readUInt32BE(20),96);
  const img={},calls=[],ctx={drawImage:(...a)=>calls.push(a)},assets={images:new Map([['path_'+season+'_atlas',img]])};
  const q=tileAt(createState(),20,20);assert.ok(drawFarmPath(ctx,assets,season,q,1280,1280,64));const slot=farmPathSlot(farmPathMask(20,20));assert.deepEqual(calls,[[img,(slot%8)*32,Math.floor(slot/8)*32,32,32,1280,1280,64,64]]);
 }
});
test('path stays protected and visible when an imported current-map override targets it',()=>{const s=createState();s.tileOverrides['20,20']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};assert.equal(tileAt(s,20,20).soil,'none');const next=deserializeState(serializeState(s));const crops=Object.entries(next.tileOverrides).filter(([,p])=>p.crop);assert.equal(crops.length,1);assert.deepEqual(crops[0][1].crop,s.tileOverrides['20,20'].crop);assert.equal(crops[0][1].watered,true);assert.ok(!farmPathAt(...crops[0][0].split(',').map(Number)));assert.ok(drawFarmPath({drawImage:()=>{}},{images:new Map([['path_summer_atlas',{}]])},'summer',tileAt(next,20,20),0,0,64));assert.deepEqual(deserializeState(serializeState(next)),next);});
