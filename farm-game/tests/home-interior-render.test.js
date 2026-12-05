import test from 'node:test';
import assert from 'node:assert/strict';
import {renderHomeRoom} from '../src/rendering/HomeRenderer.js';
import {CameraSystem} from '../src/systems/CameraSystem.js';
import {HOME_INSIDE_DOOR,HOME_STOVE,HOME_SLEEP_SPOT} from '../src/config/locations.js';
import {createState} from '../src/core/GameState.js';
import {walkable,findPath} from '../src/systems/PlayerSystem.js';
test('cutaway wall, threshold, rug and tall stove draw independently; room stays walkable',()=>{
 const atlas={},floor={},calls=[];
 const ctx={fillRect(){},save(){},restore(){},translate(){},scale(){},getTransform(){return {a:1,d:1}},drawImage(...a){calls.push(a)},strokeRect(){}};
 const s=createState();s.activeLocation='home';s.player={...HOME_INSIDE_DOOR};
 const camera=new CameraSystem();camera.follow(s.player,'home');
 const assets={images:new Map([['wood_floor_01',floor],['home_interior_atlas',atlas]]),draw(){}};
 assert.equal(renderHomeRoom(ctx,camera,s,false,assets,null),15);
 const draws=calls.filter(a=>a[0]===atlas);
 assert.equal(draws.length,36);
 assert.equal(draws.filter(a=>a[3]===32&&a[4]===32&&a[6]<0).length,15);
 assert.ok(draws.some(a=>a.slice(1).join(',')==='0,128,64,128,192,-192,128,256'));
 assert.ok(draws.some(a=>a.slice(1).join(',')==='64,128,64,64,64,64,128,128'));
 assert.ok(draws.some(a=>a.slice(1).join(',')==='128,119,32,9,128,192,64,18'));
 assert.equal(camera.bounds.minY,-3);
 const trim=draws.filter(a=>a[3]===9||a[4]===9);assert.equal(trim.length,19);assert.ok(trim.every(a=>a[5]+a[7]<=0||a[5]>=320||a[6]>=192));
 for(let y=1;y<=2;y++)for(let x=1;x<=2;x++)assert.ok(walkable(s,x,y));
 for(let x=HOME_STOVE.x;x<HOME_STOVE.x+2;x++){assert.ok(!walkable(s,x,0));assert.equal(walkable(s,x,1),x===3);}
 assert.ok(findPath(s,s.player,HOME_SLEEP_SPOT));
});
