import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DefenseStore,captureLayout,planLayout,validateLayout,counts} from './defense-layout.mjs';
const layout=placements=>({schema:1,coordinates:'inward-quarter',placements});
const shape=layout([{x:0,y:0,kind:'laser'},{x:1,y:1,kind:'mine'},{x:3,y:2,kind:'wall',layers:6}]);
const blank=()=>({grid:Buffer.alloc(144),stock:{laser:7,wall:100,mine:20}});
test('all seats preserve their inward orientation and capture the same personal template',()=>{
 for(let seat=1;seat<=4;seat++){
  const before=blank(),next=planLayout(before,shape,seat);
  assert.deepEqual(captureLayout(next.grid,seat),shape);assert.deepEqual(next.stock,{laser:6,wall:94,mine:19});
  assert.deepEqual(before,blank());assert.equal(next.commandCount,3);
  for(let i=0;i<3;i++){assert.equal(next.commands.readUInt16LE(i*28+26),7);assert.equal(next.commands.readUInt16LE(i*28+14),8);}
 }
});
test('replacement conserves total material, including every wall layer; repeated load has no drift',()=>{
 const first=planLayout(blank(),shape,1);
 const second=planLayout(first,layout([{x:5,y:5,kind:'wall',layers:4}]),1);
 assert.deepEqual(second.stock,{laser:7,wall:96,mine:20});assert.equal(counts(second.grid).wall,4);
 const repeated=planLayout(first,shape,1);assert.deepEqual(repeated.grid,first.grid);assert.deepEqual(repeated.stock,first.stock);assert.equal(repeated.commandCount,0);
 const cleared=planLayout(second,layout([]),1);assert.deepEqual(cleared.stock,blank().stock);assert.equal(counts(cleared.grid).wall,0);
});
test('parks, water, rocks and bases reject the entire operation; forest is buildable',()=>{
 for(const type of [1,5,6,13,31]){const b=blank();b.grid[0]=type<<3;const copy={grid:Buffer.from(b.grid),stock:{...b.stock}};assert.throws(()=>planLayout(b,shape,1),/blockiert/);assert.deepEqual(b,copy);}
 const b=blank();b.grid[0]=2<<3;assert.equal(planLayout(b,shape,1).grid[0],0x23);
});
test('insufficient material and malformed templates cannot mutate a snapshot',()=>{
 const b=blank();b.stock.wall=5;const copy={grid:Buffer.from(b.grid),stock:{...b.stock}};assert.throws(()=>planLayout(b,shape,1),/Mauerlagen/);assert.deepEqual(b,copy);
 for(const p of [[{x:12,y:0,kind:'mine'}],[{x:0,y:0,kind:'wall',layers:7}],[{x:0,y:0,kind:'laser'},{x:0,y:0,kind:'mine'}],Array.from({length:8},(_,x)=>({x,y:0,kind:'laser'}))])assert.throws(()=>validateLayout(layout(p)));
 assert.throws(()=>planLayout(blank(),shape,5));
});
test('existing flags and unrelated terrain survive a no-op layout',()=>{
 const b=blank();b.grid[0]=0x27;b.grid[13]=0x1f;b.grid[38]=0x67;b.grid[90]=0x58;
 const same=planLayout(b,captureLayout(b.grid,1),1);assert.deepEqual(same.grid,b.grid);assert.equal(same.commandCount,0);assert.deepEqual(same.stock,b.stock);
});
test('atomic personal slots persist separately, reject path injection and handle damaged or missing files',async()=>{
 const root=await mkdtemp(join(tmpdir(),'traders-store-test-'));
 try{const store=new DefenseStore(root);await store.save(1,shape);await store.save(2,layout([]));assert.deepEqual(await new DefenseStore(root).load(1),shape);assert.deepEqual(await store.load(2),layout([]));await store.save(1,layout([{x:4,y:4,kind:'mine'}]));assert.equal((await store.load(1)).placements[0].kind,'mine');assert.equal((await store.load(2)).placements.length,0);assert.equal((await readdir(root)).length,2);
 for(const id of ['../2',0,-1,1.5,NaN])assert.throws(()=>store.path(id));
 await assert.rejects(store.load(3),/noch kein/);await writeFile(store.path(2),'broken');await assert.rejects(store.load(2),/beschädigt/);
 }finally{await rm(root,{recursive:true,force:true});}
});
