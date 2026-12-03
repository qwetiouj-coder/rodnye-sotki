import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {soilNeighborMask,soilContainsPixel,soilAtlasRole} from '../src/rendering/SoilRenderer.js';
test('isolated soil has irregular exposed edges and solid center in all variants',()=>{
 const shapes=new Set();
 for(let v=0;v<4;v++){
  let bits='',count=0;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const visible=soilContainsPixel(0,v,x,y);bits+=visible?'1':'0';count+=Number(visible);if(x===0||x===31||y===0||y===31)assert.equal(visible,false);}
  assert.ok(count>550&&count<900);assert.ok(soilContainsPixel(0,v,16,16));shapes.add(bits);
 }
 assert.equal(shapes.size,4);
});
test('all 256 neighborhood patterns preserve center and correctly open cardinal edges',()=>{
 for(let m=0;m<256;m++)for(let v=0;v<4;v++){
  assert.ok(soilContainsPixel(m,v,16,16));
  for(const [x,y,bit] of [[16,0,1],[31,16,2],[16,31,4],[0,16,8]])assert.equal(soilContainsPixel(m,v,x,y),!!(m&bit));
 }
 for(let y=0;y<32;y++)for(let v=0;v<4;v++)for(let w=0;w<4;w++)assert.equal(soilContainsPixel(2,v,31,y),soilContainsPixel(8,w,0,y));
 for(let x=0;x<32;x++)for(let v=0;v<4;v++)for(let w=0;w<4;w++)assert.equal(soilContainsPixel(4,v,x,31),soilContainsPixel(1,w,x,0));
 assert.equal(soilContainsPixel(6,0,31,31),false);
 assert.equal(soilContainsPixel(6|32,0,31,31),true);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)assert.ok(soilContainsPixel(255,0,x,y));
});
test('soil neighborhoods react to hoe and keep same contour when watered or reloaded',()=>{
 const s=createState();assert.ok(applyTool(s,'hoe',10,12).ok);assert.equal(soilNeighborMask(s,10,12),0);
 assert.ok(applyTool(s,'hoe',11,12).ok);assert.equal(soilNeighborMask(s,10,12),2);assert.equal(soilNeighborMask(s,11,12),8);
 assert.ok(applyTool(s,'hoe',10,13).ok);assert.equal(soilNeighborMask(s,10,12),6);
 assert.ok(applyTool(s,'hoe',11,13).ok);assert.equal(soilNeighborMask(s,10,12),38);
 assert.ok(applyTool(s,'wateringCan',10,12).ok);const saved=serializeState(s);
 assert.equal(soilNeighborMask(s,10,12),38);assert.equal(serializeState(s),saved);
 assert.equal(soilNeighborMask(deserializeState(saved),10,12),38);
});

test('nine painted soil positions selected correctly; strips and singleton use center on missing axis',()=>{assert.deepEqual([6,14,12,7,15,13,3,11,9].map(soilAtlasRole),[0,1,2,3,4,5,6,7,8]);assert.equal(soilAtlasRole(0),4);assert.equal(soilAtlasRole(10),4);assert.equal(soilAtlasRole(5),4);for(let m=0;m<256;m++)assert.equal(soilAtlasRole(m),soilAtlasRole(m&15));});
