import test from 'node:test';
import assert from 'node:assert/strict';
import {FARM_PATH,farmPathAt,farmPathMask,farmPathSlot,drawFarmPath} from '../src/config/paths.js';
import {createState} from '../src/core/GameState.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {HOME_ENTRANCE,WELL_ACCESS} from '../src/config/locations.js';
import {pondCell} from '../src/config/pond.js';
import {readFileSync} from 'node:fs';
test('connected unobstructed route from porch around well and near east edge to pond',()=>{
 const s=createState(),keys=new Set(FARM_PATH.map(p=>p.x+','+p.y));
 assert.equal(keys.size,FARM_PATH.length);
 for(const p of FARM_PATH){assert.ok(walkable(s,p.x,p.y),JSON.stringify(p));assert.ok(farmPathMask(p.x,p.y));assert.equal(pondCell(p.x,p.y),null);}
 const seen=new Set(),pending=[HOME_ENTRANCE];while(pending.length){const p=pending.pop(),k=p.x+','+p.y;if(seen.has(k)||!farmPathAt(p.x,p.y))continue;seen.add(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])pending.push({x:p.x+dx,y:p.y+dy});}
 assert.equal(seen.size,FARM_PATH.length);
 assert.ok(farmPathAt(WELL_ACCESS.x,WELL_ACCESS.y));
 for(let x=7;x<=10;x++){assert.ok(farmPathAt(x,7));assert.ok(farmPathAt(x,10));}
 for(let y=8;y<=9;y++){assert.ok(farmPathAt(7,y));assert.ok(farmPathAt(10,y));}
 assert.ok(farmPathAt(26,14));assert.ok(farmPathAt(20,18));assert.equal(pondCell(19,18).kind,'b');assert.equal(farmPathMask(20,18),2);
});
test('all fifteen narrow shapes and four season atlases; 32px crops and round cap',()=>{
 for(let m=1;m<=15;m++){const p=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]];assert.equal(farmPathMask(0,0,(x,y)=>p.some(([bit,dx,dy])=>(m&bit)&&x===dx&&y===dy)),m);assert.equal(farmPathSlot(m),m+8);}
 assert.equal(farmPathSlot(0),null);
 for(const season of ['spring','summer','autumn','winter']){
  const data=readFileSync(new URL('../public/assets/tiles/path_'+season+'_atlas.png',import.meta.url));assert.equal(data.readUInt32BE(16),256);assert.equal(data.readUInt32BE(20),96);
  const img={},calls=[],ctx={drawImage:(...a)=>calls.push(a)},assets={images:new Map([['path_'+season+'_atlas',img]])};
  const q=tileAt(createState(),20,18);assert.ok(drawFarmPath(ctx,assets,season,q,1280,1152,64));assert.deepEqual(calls,[[img,64,32,32,32,1280,1152,64,64]]);
 }
});
test('legacy garden on path is relocated with crop and water, and path is visible',()=>{
 const s=createState();delete s.groundRevision;s.tileOverrides['12,10']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};const next=deserializeState(serializeState(s));assert.equal(next.mapRevision,4);assert.equal(next.groundRevision,1);const crops=Object.entries(next.tileOverrides).filter(([,p])=>p.crop);assert.equal(crops.length,1);assert.deepEqual(crops[0][1].crop,s.tileOverrides['12,10'].crop);assert.equal(crops[0][1].watered,true);assert.ok(!farmPathAt(...crops[0][0].split(',').map(Number)));assert.equal(tileAt(next,12,10).soil,'none');
 assert.ok(drawFarmPath({drawImage:()=>{}},{images:new Map([['path_summer_atlas',{}]])},'summer',tileAt(next,12,10),0,0,64));assert.deepEqual(deserializeState(serializeState(next)),next);
});
