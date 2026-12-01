import test from 'node:test';
import assert from 'node:assert/strict';
import {planPieceMotions} from './piece-motion.js';
import {rollPayload} from './table-dice-provider.js';
const board={a:{owner:'1',armies:8},b:{owner:'1',armies:2},c:{owner:'2',armies:4}};
const state=(extra={})=>({board:structuredClone(board),sequence:4,phase:'attack',...extra});
test('Initial and unchanged snapshots never replay old figure events',()=>{
  const current=state({battles:[{sequence:4}]});
  assert.deepEqual(planPieceMotions(null,current),[]);
  assert.deepEqual(planPieceMotions(current,current),[]);
  assert.deepEqual(planPieceMotions(current,state({phase:'reinforce',battle:null,battles:[{sequence:4}]})),[]);
});
test('Every unseen battle keeps order and repeated polling is quiet',()=>{
  const before=state(),after=state({sequence:6,battles:[{sequence:4},{sequence:5},{sequence:6}]});
  assert.deepEqual(planPieceMotions(before,after).map(m=>m.battle.sequence),[5,6]);
  assert.deepEqual(planPieceMotions(after,after),[]);
});
test('Equal friendly troop transfer has one motion and reinforcement only pulses its destination',()=>{
  const after=state();after.board.a.armies-=3;after.board.b.armies+=3;
  assert.deepEqual(planPieceMotions(state({phase:'fortify'}),after),[{type:'move',from:'a',to:'b',count:3}]);
  const placed=state();placed.board.b.armies+=2;
  assert.deepEqual(planPieceMotions(state({phase:'reinforce'}),placed),[{type:'reinforce',to:'b',count:2}]);
  assert.deepEqual(planPieceMotions(state(),placed),[]);
});
test('The original provider receives authoritative values and stable unique die identifiers',()=>{
  const payload=rollPayload([6,2,1],'conquest-reference-attack','battle:5');
  assert.deepEqual(payload.values.map(d=>d.value_to_display),[6,2,1]);
  assert.equal(new Set(payload.values.map(d=>d.uuid)).size,3);
  assert.deepEqual(rollPayload([6,2,1],'conquest-reference-attack','battle:5'),payload);
  for(const values of [[],[0],[7],[1.2]])assert.throws(()=>rollPayload(values,'theme','key'));
});
