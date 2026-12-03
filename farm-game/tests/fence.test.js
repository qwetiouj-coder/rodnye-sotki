import test from 'node:test';
import assert from 'node:assert/strict';
import {FENCE,fenceAt,fenceSprite,FENCE_ART} from '../src/config/fence.js';
import {createState} from '../src/core/GameState.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable,findPath} from '../src/systems/PlayerSystem.js';
import {applyTool} from '../src/systems/ToolSystem.js';
import {HOME_DOOR,LANDMARKS} from '../src/config/locations.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {devClear} from '../src/systems/DevSystem.js';
test('nine fixed fence tiles centered three rows north of house, protected from tools',()=>{
 const s=createState(),home=LANDMARKS.find(l=>l.id==='home');assert.equal(FENCE.length,9);assert.equal(home.y-FENCE[0].y,3);assert.equal((FENCE[0].x+FENCE[8].x)/2,home.x+(home.w-1)/2);
 let count=0;for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(tileAt(s,x,y).object?.type==='fence'){count++;assert.equal(walkable(s,x,y),false);assert.equal(applyTool(s,'axe',x,y).ok,false);assert.equal(applyTool(s,'hoe',x,y).ok,false);assert.equal(tileAt(s,x,y).object.sprite,FENCE_ART.horizontal);}
 assert.equal(count,9);assert.equal(s.energy,100);assert.ok(FENCE.some(p=>findPath(s,s.player,p,true)!==null));assert.equal(tileAt(s,12,1).object.type,'rock');assert.equal(findPath(s,s.player,FENCE[4],true),null);devClear(s);assert.ok(FENCE.every(p=>findPath(s,s.player,p,true)!==null));assert.equal(tileAt(s,12,0).object.type,'fence');
});
test('isolated, straight and four corner art selectors',()=>{
 const pick=(points)=>fenceSprite(0,0,(x,y)=>points.includes(x+','+y));
 assert.equal(pick([]),FENCE_ART.single);assert.equal(pick(['1,0','-1,0']),FENCE_ART.horizontal);assert.equal(pick(['0,1','0,-1']),FENCE_ART.verticalLeft);
 for(const [p,k] of [[['1,0','0,1'],'es'],[['-1,0','0,1'],'sw'],[['1,0','0,-1'],'ne'],[['-1,0','0,-1'],'nw']])assert.equal(pick(p),FENCE_ART[k]);
});
test('old garden under fence is relocated with player, crop and inventory intact; new fence overrides rejected',()=>{
 const s=createState();s.mapRevision=2;s.player={x:8,y:0};s.coins=777;s.tileOverrides['8,0']={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};
 const next=deserializeState(serializeState(s));assert.equal(next.mapRevision,3);assert.deepEqual(next.player,HOME_DOOR);assert.equal(next.coins,777);assert.equal(Object.keys(next.tileOverrides).length,1);const [key,p]=Object.entries(next.tileOverrides)[0];assert.ok(!fenceAt(...key.split(',').map(Number)));assert.equal(p.crop.growthDays,2);assert.equal(p.watered,true);assert.deepEqual(deserializeState(serializeState(next)),next);
 next.tileOverrides['8,0']={soil:'tilled'};assert.throws(()=>deserializeState(serializeState(next)));
});
