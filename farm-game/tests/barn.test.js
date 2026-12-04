import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../src/core/GameState.js';
import {tileAt} from '../src/systems/WorldSystem.js';
import {walkable,canOccupy} from '../src/systems/PlayerSystem.js';
import {serializeState,deserializeState} from '../src/systems/SaveSystem.js';
import {LANDMARKS} from '../src/config/locations.js';
import {applyTool} from '../src/systems/ToolSystem.js';
test('barn same footprint as home, one intervening column, protected from tools',()=>{
 const s=createState(),home=LANDMARKS.find(l=>l.id==='home'),barn=LANDMARKS.find(l=>l.id==='barn');
 assert.equal(barn.x,home.x+home.w+1);assert.equal(barn.y,home.y);assert.equal(barn.w,home.w);assert.equal(barn.h,home.h);
 for(let y=7;y<=9;y++){assert.equal(tileAt(s,17,y).landmark,null);for(let x=18;x<=22;x++){assert.equal(tileAt(s,x,y).landmark.id,'barn');assert.equal(walkable(s,x,y),false);assert.equal(applyTool(s,'hoe',x,y).ok,false);}}
});
test('legacy save moves crops, dropped resources and farmer out of barn; no progress lost',()=>{
 const s=createState();delete s.barnRevision;
 const pos=[];for(let y=7;y<=9;y++)for(let x=18;x<=22;x++)if(!tileAt(s,x,y,false).object)pos.push({x,y});
 assert.ok(pos.length>=2);const a=pos[0],b=pos[1];s.player=a;s.tileOverrides[a.x+','+a.y]={soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}};s.drops=[{...b,id:'wood',count:3}];s.coins=777;
 const n=deserializeState(serializeState(s));assert.equal(n.barnRevision,1);assert.equal(n.coins,777);assert.ok(canOccupy(n,n.player.x,n.player.y));assert.equal(n.drops[0].count,3);assert.ok(!tileAt(n,n.drops[0].x,n.drops[0].y).landmark);assert.ok(Object.values(n.tileOverrides).some(q=>q.crop?.growthDays===2&&q.watered));assert.deepEqual(deserializeState(serializeState(n)),n);
});
