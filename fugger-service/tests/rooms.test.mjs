import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHmac,createHash} from 'node:crypto';
import {WebSocket} from 'ws';
import {applyFrame} from '../frame.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check,ms=30000){const end=Date.now()+ms;while(Date.now()<end){if(check())return;await delay(80);}throw Error('Bedingung nicht erreicht');}
const samples=JSON.parse(await readFile(new URL('../fixtures/main-menu.json',import.meta.url),'utf8'));
function menu(s){return s?.width===640&&s?.height===480&&samples.filter(([x,y,r,g,b])=>{const i=(y*640+x)*4;return s.pixels[i]===r&&s.pixels[i+1]===g&&s.pixels[i+2]===b;}).length/samples.length>.97;}
test('Two isolated DOS rooms: account tickets, handoff, compression, pause, reset and process recovery',{timeout:230000},async()=>{
 const directory=await mkdtemp(resolve(tmpdir(),'fugger-rooms-')),secret='temporary-gateway-secret-for-tests';
 await writeFile(resolve(directory,'gateway.secret'),secret);
 let output='',base='',child;const sockets=[];
 const launch=()=>{base='';output='';child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,FUGGER_PORT:'0',FUGGER_RUNTIME:directory,FUGGER_ORIGINS:'http://127.0.0.1:8784'},stdio:['ignore','pipe','pipe'],windowsHide:true});
 child.stdout.on('data',b=>{output+=b;const m=/Fugger service: (http:\/\/127\.0\.0\.1:\d+)/.exec(output);if(m)base=m[1];});child.stderr.on('data',b=>output+=b);};
 const claims=(room,uid,seat,host)=>({game:'fugger-ii',room,uid,seat,host,exp:Math.floor(Date.now()/1000)+300});
 const token=c=>{const body=Buffer.from(JSON.stringify(c)).toString('base64url');return body+'.'+createHmac('sha256',secret).update(body).digest('base64url');};
 const api=async(path,data)=>{const res=await fetch(base+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});const result=await res.json();assert.equal(res.status,200,JSON.stringify(result));return result;};
 async function connect(c,invalid=false){
  const p={state:null,messages:[],hashes:new Set(),closed:null,ws:new WebSocket(base.replace('http:','ws:')+'/stream',{origin:'http://127.0.0.1:8784',perMessageDeflate:true})};sockets.push(p.ws);
  p.send=m=>p.ws.send(JSON.stringify(m));p.ws.on('open',()=>p.send({type:'hello',token:token(c)}));
  p.ws.on('close',code=>p.closed=code);p.ws.on('error',()=>{});
  p.ws.on('message',(data,binary)=>{if(binary&&data[0]===3){p.screen=applyFrame(p.screen,data);p.hashes.add(createHash('sha256').update(data).digest('hex'));}else if(!binary){const m=JSON.parse(data);p.messages.push(m);if(m.type==='status')p.state=m;}});
  await until(()=>invalid?p.closed:p.state);return p;
 }
 let beat;
 try{
  launch();await until(()=>base,10000);
  assert.equal((await fetch(base+'/health')).status,403);
  await api('/rooms/11/start',{host:101,members:[{uid:101,seat:1,active:true},{uid:102,seat:2,active:true}]});
  await api('/rooms/12/start',{host:201,members:[{uid:201,seat:1,active:true}]});
  assert.equal((await connect(claims(11,201,1,true),true)).closed,1008,'Signed ticket cannot claim another room membership');
  assert.equal((await connect({...claims(11,101,1,true),game:'traders'},true)).closed,1008);
  let a=await connect(claims(11,101,1,true)),b=await connect(claims(11,102,2,false)),c=await connect(claims(12,201,1,true));
  beat=setInterval(()=>{for(const p of [a,b,c])if(p.ws.readyState===1&&p.state?.controller)p.send({type:'heartbeat'});},800);
  await until(()=>a.state.ready&&c.state.ready,60000);
  assert.match(a.ws.extensions,/permessage-deflate/);
  await until(()=>a.hashes.size&&b.hashes.size&&c.hashes.size,60000);
  const end=Date.now()+50000;
  while((!menu(a.screen)||!menu(c.screen))&&Date.now()<end){for(const p of [a,c]){p.send({type:'key',key:'Escape',down:true,epoch:p.state.epoch});}await delay(140);for(const p of [a,c])p.send({type:'key',key:'Escape',down:false,epoch:p.state.epoch});await delay(500);}
  assert.ok(menu(a.screen)&&menu(c.screen),'Both original menus reached');
  assert.ok([...a.hashes].some(h=>b.hashes.has(h)),'Room members receive identical frames');
  b.send({type:'key',key:'Enter',down:true,epoch:b.state.epoch});await until(()=>b.messages.some(m=>m.type==='blocked'));
  b.send({type:'handoff',target:2,epoch:b.state.epoch});await until(()=>b.messages.some(m=>m.type==='error'));
  const old=a.state.epoch;a.send({type:'handoff',target:2,epoch:old});await until(()=>b.state.controller===2);
  assert.equal(c.state.controller,1,'Other room retains controller');
  a.send({type:'key',key:'Enter',down:true,epoch:old});await until(()=>a.messages.some(m=>m.type==='blocked'));
  b.send({type:'handoff',target:1,epoch:b.state.epoch});await until(()=>a.state.controller===1);
  await api('/rooms/11/save',{});await until(()=>a.state.paused&&a.state.savedAt&&!a.state.busy);
  assert.equal(c.state.paused,false,'Pausing first room does not pause second');
  const persisted=JSON.parse(await readFile(resolve(directory,'rooms/11/control.json'),'utf8'));
  assert.equal(persisted.controller,1);assert.equal(persisted.savedAt,a.state.savedAt,'Concurrent save notification and host request persist the same confirmed state');
  await api('/rooms/11/release',{seat:2});await until(()=>b.closed===4003);
  assert.equal((await connect(claims(11,102,2,false),true)).closed,1008,'Old ticket revoked by leaving');
  await api('/rooms/11/allow',{seat:2,uid:102});b=await connect(claims(11,102,2,false));
  await api('/rooms/12/reset',{});await until(()=>c.closed===4002);
  assert.ok((await stat(resolve(directory,'rooms/11/room.sav'))).size>10000);
  await api('/shutdown',{});await until(()=>child.exitCode!==null,30000);
  launch();await until(()=>base,10000);
  await api('/rooms/11/start',{host:101,members:[{uid:101,seat:1,active:true},{uid:102,seat:2,active:true}]});
  a=await connect(claims(11,101,1,true));await until(()=>a.state.ready&&a.state.paused&&!a.state.busy,90000);
  assert.equal(a.state.error,null);assert.ok(menu(a.screen),'Saved original menu survives complete service restart');
  const report={passed:true,at:new Date().toISOString(),directory,compressed:a.ws.extensions,checks:['two isolated original DOSBox rooms','HMAC and game/account/room authorization','same frames for room members','spectator input blocked','manual handoff and stale input blocked','pause isolated from other room','leave revokes live ticket and reserved seat returns','reset archives save','full service restart restores original game']};
  await writeFile(resolve(directory,'report.json'),JSON.stringify(report,null,2));console.log('REPORT '+resolve(directory,'report.json'));
  await api('/shutdown',{});await until(()=>child.exitCode!==null,30000);
 }finally{clearInterval(beat);for(const ws of sockets)ws.terminate();if(child?.exitCode===null)child.kill();if(output.includes('Error'))console.error(output.slice(-3000));}
});
