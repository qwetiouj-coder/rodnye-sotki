import test from 'node:test';
import assert from 'node:assert/strict';
import {drawConnectedBuiltFence} from '../src/rendering/BuiltFenceRenderer.js';
function calls(x,y,points){const result=[],img={};drawConnectedBuiltFence({drawImage:(image,...args)=>{assert.equal(image,img);result.push(args);}}, {images:new Map([['fence_atlas_01',img]])},x,y,(xx,yy)=>points.includes(`${xx},${yy}`));return result;}
test('straight horizontal arms meet at the same world boundary and elevation',()=>{let left=calls(0,0,['1,0']),right=calls(1,0,['0,0']);assert.deepEqual(left[0].slice(4),[32,12,32,40]);assert.deepEqual(right[0].slice(4),[64,12,32,40]);assert.equal(left[0][4]+left[0][6],right[0][4]);});
test('all four corners share the same horizontal elevation and vertical center',()=>{for(const n of [-1,1])for(const e of [-1,1]){const r=calls(0,0,[`0,${n}`,`${e},0`]);assert.equal(r.length,3);assert.equal(r[0][4]+r[0][6]/2,32);assert.equal(r[1][5],12);assert.equal(r[2][4]+r[2][6]/2,32);}});
test('vertical half spans align on the grid; no neighbor means original isolated tile',()=>{const a=calls(0,0,['0,1']),b=calls(0,1,['0,0']);assert.equal(a[0][4],b[0][4]);assert.equal(b[0][5]-a[0][5],32);assert.deepEqual(calls(0,0,[]),[[40,40,40,40,-8,-20,80,80]]);});
