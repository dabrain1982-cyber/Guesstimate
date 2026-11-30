import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {verifyToken} from '../protocol.mjs';
const secret='isolated-test-key';
const sign=c=>{const b=Buffer.from(JSON.stringify(c)).toString('base64url');return b+'.'+createHmac('sha256',secret).update(b).digest('base64url');};
test('Account, room and game tickets reject tampering, expiry and invalid claims',()=>{
 const c={game:'fugger-ii',room:1,uid:23,seat:2,host:false,exp:1300};
 assert.deepEqual(verifyToken(sign(c),secret,1000),c);
 for(const bad of [{...c,game:'traders'},{...c,exp:999},{...c,exp:9999},{...c,seat:7},{...c,uid:0},{...c,host:'true'}])assert.throws(()=>verifyToken(sign(bad),secret,1000));
 assert.throws(()=>verifyToken(sign(c)+'x',secret,1000));
 assert.throws(()=>verifyToken(sign(c),'other-key',1000));
});
