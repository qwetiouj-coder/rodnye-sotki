import test from 'node:test';
import assert from 'node:assert/strict';
import {halfStack,heldStack} from '../src/systems/StackGestures.js';
test('half rounds down, holding starts at 2 seconds then accelerates at 3 seconds',()=>{assert.equal(halfStack(9),4);assert.equal(halfStack(1),1);for(const [ms,n] of [[0,0],[1999,0],[2000,1],[2999,1],[3000,2],[3100,3],[3500,7],[4000,12]])assert.equal(heldStack(100,ms),n);assert.equal(heldStack(3,4000),3);});
