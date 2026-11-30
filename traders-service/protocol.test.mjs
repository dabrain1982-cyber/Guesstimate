import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {InputLease,BANKS,verifyToken} from './protocol.mjs';
const sign=c=>{const text=Buffer.from(JSON.stringify(c)).toString('base64url');return text+'.'+createHmac('sha256','test-secret').update(text).digest('base64url');};
test('signed seat permissions reject alterations and expiration',()=>{
  const c={room:4,uid:2,seat:2,host:false,exp:1200},token=sign(c);
  assert.deepEqual(verifyToken(token,'test-secret',1000),c);
  assert.throws(()=>verifyToken(token,'wrong',1000));
  assert.throws(()=>verifyToken(token,'test-secret',1200));
  for(const extra of [{seat:5},{uid:0},{room:-1},{host:'true'},{exp:2000}])assert.throws(()=>verifyToken(sign({...c,...extra}),'test-secret',1000));
});
test('four seats use disjoint banks and cannot select another seat',()=>{
  const events=[],lease=new InputLease((...x)=>events.push(x));
  for(let seat=1;seat<=4;seat++){lease.attach('p'+seat,seat);lease.key('p'+seat,'right',true);}
  assert.deepEqual(events,BANKS.map(b=>[b.right,true]));
  assert.equal(new Set(BANKS.flatMap(b=>Object.values(b))).size,20);
  assert.equal(lease.key('p1','f10',true),false);
  assert.equal(lease.key('missing','right',true),false);
  lease.release('p2',true);assert.deepEqual(events.at(-1),[BANKS[1].right,false]);
  assert.equal(lease.clients.get('p1').keys.has('right'),true);
});
test('blur, reconnect, disconnect and expired heartbeat release held keys',()=>{
  let now=0;const events=[],lease=new InputLease((...x)=>events.push(x),()=>now);
  lease.attach('old',1);lease.key('old','fire',true);lease.attach('new',1);
  assert.deepEqual(events,[[320,true],[320,false]]);assert.equal(lease.clients.has('old'),false);
  lease.key('new','up',true);now=1000;lease.heartbeat('new');now=2900;lease.expire();assert.equal(events.at(-1)[1],true);
  now=3101;lease.expire();assert.deepEqual(events.at(-1),[265,false]);
  lease.key('new','down',true);lease.releaseAll();assert.deepEqual(events.at(-1),[264,false]);
});
