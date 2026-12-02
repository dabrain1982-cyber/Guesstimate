import test from 'node:test';
import assert from 'node:assert/strict';
import {figureForTroops,setPieceCount} from './piece-figure.js';
import {rollPlaybackRate,MIN_ROLL_SECONDS} from './table-dice-provider.js';

test('Every displayed strength uses its requested figure, including threshold crossings in either direction',()=>{
  const image={},flag={},label={};
  const button={dataset:{},querySelector:s=>s==='.piece-figure'?image:s==='.piece-flag'?flag:label};
  for(const [count,expected] of [[1,'infantry'],[4,'infantry'],[5,'cavalry'],[9,'cavalry'],[10,'artillery'],[25,'artillery'],[9,'cavalry'],[4,'infantry'],[0,null],[1,'infantry']]){
    setPieceCount(button,count);
    assert.equal(figureForTroops(count),expected);
    assert.equal(button.dataset.figure,expected||'');assert.equal(label.textContent,String(count));
    assert.equal(image.hidden,!expected);assert.equal(flag.hidden,!expected);
  }
  for(const bad of [-1,.5,NaN])assert.throws(()=>figureForTroops(bad));
});

test('A visible SDK trajectory keeps all frames and enough time to roll in both modes',()=>{
  for(const frames of [24,60,120,200,350,500])for(const fast of [false,true]){
    const rate=rollPlaybackRate(frames,fast),seconds=(frames-1)/60/rate;
    assert.ok(seconds>=MIN_ROLL_SECONDS[fast?'fast':'manual']-1e-8);
    assert.ok(Number.isFinite(rate)&&rate>0);
    assert.ok(Math.abs(seconds-MIN_ROLL_SECONDS[fast?'fast':'manual'])<1e-8);
  }
  assert.equal(rollPlaybackRate(1),1);
});
