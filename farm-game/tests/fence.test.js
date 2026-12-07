import test from 'node:test';
import assert from 'node:assert/strict';
import {FENCE,fenceAt,fenceSprite,FENCE_ART} from '../src/config/fence.js';
import {createState} from './estate-fixture.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable,findPath} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {HOME_DOOR,LANDMARKS} from '../src/config/locations.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {devClear} from '../src/systems/DevSystem.js';
test('all 20 exported fence tiles have collision and survive tools and DEV clear',()=>{const s=createState();assert.equal(FENCE.length,20);const keys=new Set(FENCE.map(p=>p.x+','+p.y));assert.equal(keys.size,20);for(const {x,y} of FENCE){assert.equal(tileAt(s,x,y).object.type,'fence');assert.equal(walkable(s,x,y),false);assert.equal(applyTool(s,'axe',x,y).ok,false);assert.equal(applyTool(s,'hoe',x,y).ok,false);assert.equal(tileAt(s,x,y).object.sprite,fenceSprite(x,y));}assert.equal(s.energy,100);assert.ok(FENCE.some(p=>findPath(s,s.player,p,true)!==null));devClear(s);assert.ok(FENCE.every(({x,y})=>tileAt(s,x,y).object.type==='fence'));});
test('isolated, straight and four corner art selectors',()=>{
 const pick=(points)=>fenceSprite(0,0,(x,y)=>points.includes(x+','+y));
 assert.equal(pick([]),FENCE_ART.single);assert.equal(pick(['1,0','-1,0']),FENCE_ART.horizontal);assert.equal(pick(['0,1','0,-1']),FENCE_ART.verticalLeft);
 for(const [p,k] of [[['1,0','0,1'],'es'],[['-1,0','0,1'],'sw'],[['1,0','0,-1'],'ne'],[['-1,0','0,-1'],'nw']])assert.equal(pick(p),FENCE_ART[k]);
});
test('a saved override cannot turn the new fixed fence into a garden',()=>{const s=createState(),p=FENCE[0];s.tileOverrides[p.x+','+p.y]={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};assert.throws(()=>deserializeState(serializeState(s)));});
