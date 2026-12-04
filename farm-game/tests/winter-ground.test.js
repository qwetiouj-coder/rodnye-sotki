import test from 'node:test';
import assert from 'node:assert/strict';
import {winterGroundVariant} from '../src/config/winter-ground.js';
import {readFileSync} from 'node:fs';
test('four independent deterministic winter variants across 28x28',()=>{
 const counts=[0,0,0,0];
 for(let y=0;y<28;y++)for(let x=0;x<28;x++){const i=winterGroundVariant(x,y);assert.equal(i,winterGroundVariant(x,y));counts[i]++;}
 assert.deepEqual(counts,[196,189,195,204]);
 const tiles=Array.from({length:4},(_,i)=>readFileSync(new URL('../public/assets/tiles/grass_winter_0'+(i+1)+'.png',import.meta.url)));
 for(const a of tiles){assert.equal(a.readUInt32BE(16),32);assert.equal(a.readUInt32BE(20),32);}
 assert.equal(new Set(tiles.map(a=>a.toString('base64'))).size,4);
});
