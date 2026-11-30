import test from 'node:test';
import assert from 'node:assert/strict';
import {TradersInput} from '../static/traders-input.js';

test('W, arrow and mouse keep one action held until its last source releases',()=>{
  const messages=[],visual=[];
  const input=new TradersInput(m=>messages.push(m),(...m)=>visual.push(m),()=>true);
  input.press('keyboard:KeyW','up');input.press('keyboard:ArrowUp','up');input.press('pointer:1','up');
  input.release('keyboard:KeyW');input.release('pointer:1');
  assert.deepEqual(messages,[{type:'key',key:'up',down:true}]);
  input.release('keyboard:ArrowUp');
  assert.deepEqual(messages.at(-1),{type:'key',key:'up',down:false});
  assert.deepEqual(visual,[['up',true],['up',false]]);
});
test('focus loss clears the keyboard lamps and sends a complete release',()=>{
  const messages=[],visual=[];
  const input=new TradersInput(m=>messages.push(m),(...m)=>visual.push(m),()=>true);
  input.press('a','left');input.press('space','fire');input.releaseAll();input.release('space');
  assert.equal(input.sources.size,0);
  assert.deepEqual(messages.at(-1),{type:'release'});
  assert.deepEqual(visual.slice(-2),[['left',false],['fire',false]]);
});
test('pause and menu block new presses and key repeat cannot double the action',()=>{
  let enabled=false;const messages=[];
  const input=new TradersInput(m=>messages.push(m),()=>{},()=>enabled);
  assert.equal(input.press('w','up'),false);assert.equal(messages.length,0);
  enabled=true;input.press('w','up');input.press('w','up');assert.equal(messages.length,1);
  enabled=false;input.releaseAll();assert.equal(input.press('w','up'),false);
  assert.equal(input.sources.size,0);
});
test('a pointer can change action without leaving its previous direction held',()=>{
  const messages=[];
  const input=new TradersInput(m=>messages.push(m),()=>{},()=>true);
  input.press('pointer:4','left');input.press('pointer:4','right');input.release('pointer:4');
  assert.deepEqual(messages.map(m=>[m.key,m.down]),[['left',true],['left',false],['right',true],['right',false]]);
});
