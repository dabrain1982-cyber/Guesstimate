// Real DOS engine acceptance; no HTTP server, user account or personal save is used.
import {Worker} from 'node:worker_threads';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {PNG} from 'pngjs';
const root=resolve(process.env.TRADERS_OPTIONS_ROOT);
const out=resolve(process.env.TRADERS_OPTIONS_CHECK);
await mkdir(out,{recursive:true});
const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{bundle:resolve(root,'runtime/traders-base.jsdos'),directory:out,seats:[1,2],restore:false}});
let state={},frame,error,next=1;const pending=new Map();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
worker.on('message',m=>{
  if(m.type==='status')state={...state,...m};
  else if(m.type==='frame')frame=Buffer.from(m.data);
  else if(m.type==='fatal')error=m.error;
  else if(m.type==='result'){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m);}}
});
worker.on('error',e=>error=String(e));
async function rpc(command,extra={}){
  const id=String(next++);
  const promise=new Promise((resolve,reject)=>pending.set(id,{resolve,reject}));
  worker.postMessage({id,command,...extra});
  return Promise.race([promise,delay(12000).then(()=>{throw Error('Command timeout: '+command)})]);
}
async function capture(name){worker.postMessage({command:'frame'});await delay(150);assert(frame);await writeFile(resolve(out,name+'.png'),frame);return PNG.sync.read(frame);}
function difference(a,b,x1=340,y1=170,x2=530,y2=365){let changed=0;for(let y=y1;y<Math.min(y2,a.height);y++)for(let x=x1;x<x2;x++){const i=(y*a.width+x)*4;if(a.data[i]!==b.data[i]||a.data[i+1]!==b.data[i+1]||a.data[i+2]!==b.data[i+2])changed++;}return changed;}
let result;
try{
  for(let i=0;i<1200&&!state.ready;i++){if(error)throw Error(error);await delay(50);}
  assert.equal(state.ready,true);assert.equal(state.setup,true);assert.equal(state.paused,false);
  await capture('01-original-main-menu');
  await assert.rejects(rpc('menu',{code:290}),/Lobby/);
  await rpc('menu',{code:296}); // F7 preferences
  const before=await capture('02-preferences-default');
  await rpc('menu',{code:290}); // F1 initial cash
  const cash=await capture('03-initial-cash-changed');
  assert(difference(before,cash,405,145,510,165)>20,'Changing initial cash must visibly change its original option.');
  await rpc('menu',{code:294}); // F5 land type
  const land=await capture('04-land-type-changed');
  assert(difference(cash,land,405,200,510,220)>20,'F5 must change land generation.');
  await rpc('menu',{code:262}); // Right: playfield width
  const size=await capture('05-field-size-changed');
  assert(difference(land,size,405,235,510,255)>5,'The host arrow must change playfield size.');
  await rpc('save');
  assert.equal(JSON.parse(await readFile(resolve(out,'room.json'),'utf8')).setup,true);
  await rpc('begin');
  assert.equal(state.setup,false);assert.equal(state.paused,false);
  await capture('06-explicit-start');
  await rpc('restore');
  assert.equal(state.setup,true);assert.equal(state.paused,true);
  await capture('07-restored-preferences');
  await rpc('menu',{code:257}); // Return to main, preserving setup
  assert.equal(state.setup,true);
  await rpc('menu',{code:295}); // F6 difficulty
  const difficulty=await capture('08-difficulty');
  await rpc('menu',{code:290}); // F1 level
  const harder=await capture('09-difficulty-changed');
  assert(difference(difficulty,harder)>20,'Difficulty selection must change the original values.');
  await rpc('begin');
  assert.equal(state.setup,false);
  await capture('10-start-after-options');
  result={passed:true,real_original_engine:true,initial_menu_not_skipped:true,cash_changed:true,land_type_changed:true,
    field_size_changed:true,difficulty_changed:true,explicit_start:true,setup_snapshot_restored:true,
    lobby_player_types_protected:true,personal_data_modified:false};
  await writeFile(resolve(out,'result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
}catch(error){await capture('failure');console.error('STATE',JSON.stringify(state));throw error;}
finally{await worker.terminate();}
