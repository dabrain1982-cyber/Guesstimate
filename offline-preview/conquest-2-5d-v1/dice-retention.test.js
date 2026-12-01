import test from 'node:test';
import assert from 'node:assert/strict';
import {dicePresentationUpdate} from './table-dice-provider.js';

test('Waiting for a defender leaves its exact existing pose untouched',()=>{
  assert.equal(dicePresentationUpdate('defense',[],'battle:11','battle:10:defense:6,4',{sequence:10,defenseRolls:[6,4]}),null);
  assert.equal(dicePresentationUpdate('defense',[],'ready:2','battle:10:defense:6,4',null),null);
});
test('A fresh tray never fabricates ones; reconnect restores the real last result silently',()=>{
  assert.equal(dicePresentationUpdate('defense',[],'ready',null,null),null);
  assert.deepEqual(dicePresentationUpdate('defense',[],'battle:11',null,{sequence:10,defenseRolls:[5,2]}),
    {values:[5,2],key:'battle:10:defense:5,2',animate:false});
  assert.deepEqual(dicePresentationUpdate('defense',[1,1],'battle:11','battle:10:defense:5,2',null),
    {values:[1,1],key:'battle:11:defense:1,1',animate:true});
});
