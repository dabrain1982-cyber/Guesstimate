import test from 'node:test';
import assert from 'node:assert/strict';
import {ControlLease} from '../lease.mjs';

test('Nur der aktive Spieler mit aktueller Freigabe kann Eingaben senden',()=>{
  const commands=[],lease=new ControlLease(m=>commands.push(m));lease.assign('anna');
  assert.equal(lease.input('bert',{type:'key',key:'Enter',down:true,epoch:lease.epoch}),false);
  assert.equal(lease.input('anna',{type:'key',key:'Enter',down:true,epoch:lease.epoch-1}),false);
  assert.equal(lease.input('anna',{type:'key',key:'Enter',down:true,epoch:lease.epoch}),true);
  assert.deepEqual(commands,[{command:'key',code:257,down:true}]);
});
test('Übergabe löst gehaltene Tasten und Maustasten; verspätete Pakete bleiben gesperrt',()=>{
  const commands=[],lease=new ControlLease(m=>commands.push(m));lease.assign('anna');const old=lease.epoch;
  lease.input('anna',{type:'key',key:'ArrowUp',down:true,epoch:old});
  lease.input('anna',{type:'button',button:0,down:true,epoch:old});
  lease.assign('bert');
  assert.deepEqual(commands.slice(-2),[{command:'key',code:265,down:false},{command:'button',button:0,down:false}]);
  assert.equal(lease.input('anna',{type:'key',key:'Enter',down:true,epoch:old}),false);
  assert.equal(lease.input('bert',{type:'move',x:.5,y:.3,epoch:lease.epoch}),true);
});
test('Ungültige Eingaben werden abgewiesen und verlorene Verbindungen lösen Tasten',()=>{
  let now=0;const commands=[],lease=new ControlLease(m=>commands.push(m),()=>now);lease.assign('anna');
  for(const m of [{type:'move',x:NaN,y:.5},{type:'move',x:2,y:0},{type:'button',button:5,down:true},{type:'key',key:'__proto__',down:true}])assert.equal(lease.input('anna',{...m,epoch:lease.epoch}),false);
  lease.input('anna',{type:'key',key:'ControlLeft',down:true,epoch:lease.epoch});now=2600;lease.expire();
  assert.deepEqual(commands.at(-1),{command:'key',code:341,down:false});
});
