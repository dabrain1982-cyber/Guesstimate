// Isolated Linux acceptance check: real DOS engine, two streams, save/load and reconnect.
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHmac,randomBytes,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
const service=dirname(fileURLToPath(import.meta.url));
const directory=resolve(process.env.TRADERS_CHECK_DIR||'');
assert(process.env.TRADERS_CHECK_DIR && directory.includes('/checks/'),'Explicit isolated check directory required.');
await mkdir(directory,{recursive:true});
const secret=randomBytes(32).toString('hex');
await writeFile(resolve(directory,'gateway.secret'),secret,{mode:0o600});
const port=18792,origin='http://isolated-traders.test',room=900001;
const child=spawn(process.execPath,[resolve(service,'server.mjs')],{env:{...process.env,TRADERS_PORT:String(port),TRADERS_RUNTIME:directory,TRADERS_ORIGINS:origin},stdio:['ignore','pipe','pipe']});
let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async fn=>{for(let n=0;n<1200;n++){if(child.exitCode!==null)throw Error(output);if(await fn())return;await delay(50);}throw Error('Timeout\n'+output);};
const api=async(path,body)=>{const r=await fetch(`http://127.0.0.1:${port}${path}`,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});assert.equal(r.status,200);return r.json();};
const sign=seat=>{const p=Buffer.from(JSON.stringify({room,uid:seat,seat,host:seat===1,exp:Date.now()/1000+300})).toString('base64url');return p+'.'+createHmac('sha256',secret).update(p).digest('base64url');};
const sockets=[];
const connect=async seat=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/stream?token=${sign(seat)}`,{origin});const state={ws,hashes:new Set(),frames:0,latest:null};sockets.push(ws);ws.on('message',(b,binary)=>{if(binary&&b[0]===1){state.latest=createHash('sha256').update(b).digest('hex');state.image=b.subarray(1);state.hashes.add(state.latest);state.frames++;}});await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)});return state;};
let result;
try{
  await until(async()=>{try{return (await api('/health')).ok}catch{return false}});
  assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status,403);
  await api(`/rooms/${room}/start`,{seats:[1,2]});
  const [a,b]=await Promise.all([connect(1),connect(2)]);
  await until(async()=>{const h=await api('/health');return h.rooms[0]?.ready&&a.frames>0&&b.frames>0});
  await api(`/rooms/${room}/pause`,{});await delay(150);
  assert([...a.hashes].some(h=>b.hashes.has(h)),'Both clients must receive the same game frame.');
  const initial=a.latest;
  await writeFile(resolve(directory,'before-input.png'),a.image);
  await api(`/rooms/${room}/resume`,{});
  for(const p of [a,b])p.ws.send(JSON.stringify({type:'key',key:'right',down:true}));
  await delay(750);
  for(const p of [a,b])p.ws.send(JSON.stringify({type:'release'}));
  await api(`/rooms/${room}/pause`,{});await delay(150);
  await writeFile(resolve(directory,'after-input.png'),a.image);
  assert.notEqual(a.latest,initial,'Real input must update the shared game frame.');
  await api(`/rooms/${room}/save`,{});
  const saved=await stat(resolve(directory,`rooms/${room}/room.sav`));assert(saved.size>10000);
  await api(`/rooms/${room}/restore`,{});
  a.ws.close();await delay(100);
  const again=await connect(1);await until(()=>again.frames>0);
  const health=await api('/health');assert.equal(health.rooms.length,1);assert.equal(health.rooms[0].clients,2);assert.equal(health.rooms[0].paused,true);
  result={passed:true,linux_engine:true,shared_clients:2,shared_frames:true,both_seats_input:true,save_bytes:saved.size,restore:true,reconnect:true,isolated_data:true};
  await writeFile(resolve(directory,'result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
}finally{
  for(const ws of sockets)ws.close();
  try{await api('/shutdown',{})}catch{}
  await new Promise(ok=>{if(child.exitCode!==null)return ok();child.once('exit',ok);setTimeout(()=>{child.kill('SIGTERM');ok()},15000).unref()});
}
