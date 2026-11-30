import http from 'node:http';
import {readFile,mkdir,writeFile,rename,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {verifyToken} from './protocol.mjs';
import {ControlLease} from './lease.mjs';
import {applyFrame,fullFrame} from './frame.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const runtime=resolve(process.env.FUGGER_RUNTIME||resolve(root,'runtime/fugger'));
await mkdir(runtime,{recursive:true});
const secret=(await readFile(resolve(runtime,'gateway.secret'),'utf8')).trim();
if(secret.length<20)throw Error('Fugger gateway secret is missing');
const origins=new Set((process.env.FUGGER_ORIGINS||'http://127.0.0.1:8784,http://localhost:8784').split(','));
const rooms=new Map();let stopping=false;
const send=(ws,m)=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};
function status(r){return {type:'status',ready:r.ready,paused:r.paused,busy:r.busy,controller:r.inputs.controller,epoch:r.inputs.epoch,hasSave:r.hasSave,savedAt:r.savedAt,error:r.error,online:[...r.clients].filter(ws=>ws.readyState===1).map(ws=>ws.claims.seat)};}
function broadcast(r){for(const ws of r.clients)send(ws,status(r));}
async function atomic(path,data){await mkdir(dirname(path),{recursive:true});await writeFile(path+'.tmp',data);await rename(path+'.tmp',path);}
function metadata(r){
  const data=JSON.stringify({controller:r.inputs.controller,savedAt:r.savedAt});
  // Save notifications and host actions can arrive together. Persist each room's
  // snapshots in request order so two writers cannot rename the same temp file.
  const next=(r.metadataWrites||Promise.resolve()).catch(()=>{}).then(()=>atomic(resolve(r.directory,'control.json'),data));
  r.metadataWrites=next;return next;
}
function rpc(r,command){
  if(r.error||(!r.ready&&!(command==='restore'&&r.restoring)))return Promise.reject(Error(r.error||'Das Originalspiel startet noch.'));
  return new Promise((resolve,reject)=>{const id=randomUUID(),timer=setTimeout(()=>{r.pending.delete(id);reject(Error('Die Spielaktion hat zu lange gedauert.'));},command==='restore'?75000:20000);r.pending.set(id,{resolve,reject,timer});r.worker.postMessage({id,command});});
}
function member(r,claims){return r.members.some(m=>m.uid===claims.uid&&m.seat===claims.seat)&&!r.disabled.has(claims.seat)&&claims.host===(r.host===claims.uid);}
async function start(id,body){
  if(rooms.has(id))return rooms.get(id);
  if(rooms.size>=Number(process.env.FUGGER_MAX_ROOMS||2))throw Error('Es laufen bereits zwei Fugger-Partien. Bitte eine Partie sichern und schließen.');
  const members=body.members;
  if(!Array.isArray(members)||!members.length||members.length>6||members.some(m=>!Number.isSafeInteger(m.uid)||m.uid<1||!Number.isInteger(m.seat)||m.seat<1||m.seat>6||typeof m.active!=='boolean')||new Set(members.map(m=>m.uid)).size!==members.length||new Set(members.map(m=>m.seat)).size!==members.length||!members.some(m=>m.uid===body.host))throw Error('Ungültige Lobbybesetzung');
  const directory=resolve(runtime,'rooms',String(id));let restore=false,savedAt=null,controller=null;
  try{const file=await stat(resolve(directory,'room.sav'));restore=file.size>10000;savedAt=file.mtime.toISOString();}catch(e){if(e.code!=='ENOENT')throw e;}
  try{const meta=JSON.parse(await readFile(resolve(directory,'control.json'),'utf8'));controller=meta.controller;savedAt=meta.savedAt||savedAt;}catch{}
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{bundle:resolve(root,'runtime/fugger/fugger2.jsdos'),directory}});
  const r={id,directory,worker,host:body.host,members,disabled:new Set(members.filter(m=>!m.active).map(m=>m.seat)),clients:new Set(),pending:new Map(),ready:false,paused:false,busy:restore,restoring:false,error:null,frame:null,hasSave:restore,savedAt};
  r.inputs=new ControlLease(m=>worker.postMessage(m));
  r.inputs.assign(members.some(m=>m.seat===controller&&m.active)?controller:null);rooms.set(id,r);
  worker.on('message',m=>{
    if(m.type==='frame'){
      const data=Buffer.from(m.data);r.frame=applyFrame(r.frame,data);
      for(const ws of r.clients)if(ws.readyState===1){if(ws.bufferedAmount>128000){ws.needsFull=true;continue;}ws.send(ws.needsFull?fullFrame(r.frame):data);ws.needsFull=false;}
    }else if(m.type==='audio'){
      for(const ws of r.clients)if(ws.audio&&ws.readyState===1&&ws.bufferedAmount<250000)ws.send(m.data);
    }else if(m.type==='status'){
      if(restore&&!r.restoring){
        r.restoring=true;r.ready=false;
        rpc(r,'restore').catch(e=>{r.error=e.message;r.ready=false;}).finally(()=>{r.busy=false;broadcast(r);});
      }else{r.ready=m.ready;r.paused=m.paused;broadcast(r);}
    }else if(m.type==='result'){
      const p=r.pending.get(m.id);if(p){clearTimeout(p.timer);r.pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve();}
    }else if(m.type==='saved'){r.savedAt=m.at;r.hasSave=true;metadata(r).catch(console.error);broadcast(r);}
    else if(m.type==='fatal'){r.error='Die Fugger-Spielumgebung wurde angehalten. Bitte die Partie neu laden.';r.ready=false;r.inputs.assign(null);broadcast(r);console.error('Fugger',id,m.error);}
    else if(m.type==='log'&&process.env.FUGGER_DEBUG)console.log('DOS',id,m.line);
  });
  worker.on('error',e=>{r.error='Die Fugger-Spielumgebung wurde angehalten.';r.ready=false;r.inputs.assign(null);broadcast(r);console.error(e);});
  worker.on('exit',()=>{for(const p of r.pending.values()){clearTimeout(p.timer);p.reject(Error('Die Spielumgebung wurde beendet.'));}r.pending.clear();for(const ws of r.clients)ws.close(4002,'Partie angehalten');rooms.delete(id);});
  return r;
}
async function closeRoom(r,save=true){
  r.inputs.release();if(save&&r.ready&&!r.error)await rpc(r,'save');
  await metadata(r);for(const ws of r.clients)send(ws,{type:'closed'});await r.worker.terminate();
}
const server=http.createServer(async(req,res)=>{
  const reply=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
  try{
    const given=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+secret);
    if(given.length!==expected.length||!timingSafeEqual(given,expected))return reply(403,{error:'Zugriff verweigert'});
    if(req.url==='/health'&&req.method==='GET')return reply(200,{ok:true,workspace:root,game:'fugger-ii',rooms:[...rooms.values()].map(r=>({id:r.id,ready:r.ready,paused:r.paused,clients:r.clients.size}))});
    if(req.url==='/shutdown'&&req.method==='POST'){reply(200,{ok:true});setTimeout(stop,20);return;}
    const match=/^\/rooms\/([1-9]\d*)\/(start|pause|resume|save|restore|reset|close|release|allow)$/.exec(req.url||'');
    if(!match||req.method!=='POST')return reply(404,{error:'Nicht gefunden'});
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>8192)return reply(413,{error:'Anfrage zu groß'});}
    const body=JSON.parse(raw||'{}'),id=Number(match[1]),command=match[2];
    if(command==='start'){const r=await start(id,body);return reply(200,{ok:true,...status(r)});}
    const r=rooms.get(id);if(!r)return reply(409,{error:'Die Fugger-Partie wurde nicht gestartet.'});
    if(command==='release'){
      r.disabled.add(body.seat);if(r.inputs.controller===body.seat)r.inputs.assign(null);
      for(const ws of r.clients)if(ws.claims.seat===body.seat)ws.close(4003,'Lobby verlassen');broadcast(r);return reply(200,{ok:true});
    }
    if(command==='allow'){
      if(!r.members.some(m=>m.seat===body.seat&&m.uid===body.uid))throw Error('Dieser Platz gehört nicht zur Partie.');
      r.disabled.delete(body.seat);broadcast(r);return reply(200,{ok:true});
    }
    if(r.busy)throw Error('Eine Spielaktion läuft bereits.');r.busy=true;r.inputs.release();broadcast(r);
    try{
      if(command==='close'||command==='reset'){
        await closeRoom(r);
        if(command==='reset'){
          const archive=resolve(r.directory,'archives',new Date().toISOString().replaceAll(/[:.]/g,'-'));await mkdir(archive,{recursive:true});
          for(const name of ['room.sav','game-files','control.json'])try{await rename(resolve(r.directory,name),resolve(archive,name));}catch(e){if(e.code!=='ENOENT')throw e;}
        }
        return reply(200,{ok:true});
      }
      if(command==='save')await rpc(r,'pause');
      await rpc(r,command);await metadata(r);return reply(200,{ok:true,paused:r.paused});
    }finally{r.busy=false;broadcast(r);}
  }catch(e){reply(409,{error:e.message});}
});
const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:{threshold:1024,serverNoContextTakeover:true,clientNoContextTakeover:true,zlibDeflateOptions:{level:1},concurrencyLimit:4}});
server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/stream'||!origins.has(req.headers.origin)){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
});
wss.on('connection',ws=>{
  let r=null,count=0,window=Date.now();ws.audio=false;ws.alive=true;
  const timer=setTimeout(()=>{if(!r)ws.close(1008,'Anmeldung fehlt');},5000);ws.on('pong',()=>{ws.alive=true;});
  ws.on('message',(raw,binary)=>{
    try{
      if(binary)return;if(Date.now()-window>1000){window=Date.now();count=0;}if(++count>180)return ws.close(1008,'Zu viele Eingaben');
      const m=JSON.parse(raw);
      if(!r){
        if(m.type!=='hello')throw Error('Anmeldung fehlt');const claims=verifyToken(m.token,secret),candidate=rooms.get(claims.room);
        if(!candidate||!member(candidate,claims))return ws.close(1008,'Diese Lobby ist nicht freigegeben.');
        r=candidate;ws.claims=claims;clearTimeout(timer);
        for(const old of r.clients)if(old.claims.uid===claims.uid){r.clients.delete(old);old.close(4001,'Spiel in anderem Tab geöffnet');if(r.inputs.controller===claims.seat)r.inputs.release();}
        r.clients.add(ws);if(r.inputs.controller===null&&claims.host)r.inputs.assign(claims.seat);
        broadcast(r);if(r.frame)ws.send(fullFrame(r.frame));return;
      }
      if(!r.clients.has(ws)||!member(r,ws.claims))return;
      const seat=ws.claims.seat;
      if(m.type==='heartbeat')r.inputs.heartbeat(seat);
      else if(m.type==='release'&&r.inputs.controller===seat)r.inputs.release();
      else if(m.type==='audio')ws.audio=m.enabled===true;
      else if(m.type==='handoff'){
        if(!ws.claims.host&&r.inputs.controller!==seat)throw Error('Nur der aktive Spieler oder Host darf die Steuerung übergeben.');
        if(m.epoch!==r.inputs.epoch)throw Error('Die Steuerung wurde inzwischen weitergegeben.');
        if(![...r.clients].some(c=>c.readyState===1&&c.claims.seat===m.target&&!r.disabled.has(m.target)))throw Error('Dieser Spieler ist gerade nicht verbunden.');
        r.inputs.assign(m.target);metadata(r).catch(console.error);broadcast(r);
      }else if(['key','move','button'].includes(m.type)){
        if(r.ready&&!r.paused&&!r.busy&&!r.error&&!r.inputs.input(seat,m))send(ws,{type:'blocked'});
      }
    }catch(e){send(ws,{type:'error',message:e.message});}
  });
  ws.on('close',()=>{clearTimeout(timer);if(!r||!r.clients.has(ws))return;r.clients.delete(ws);if(r.inputs.controller===ws.claims.seat)r.inputs.assign(null);broadcast(r);if(!r.clients.size&&r.ready&&!r.paused&&!r.busy)rpc(r,'pause').catch(console.error);});
  ws.on('error',()=>{});
});
setInterval(()=>{for(const r of rooms.values())r.inputs.expire();},400).unref();
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping();}}},10000).unref();
async function stop(){
  if(stopping)return;stopping=true;
  for(const r of [...rooms.values()])try{await closeRoom(r);}catch(e){console.error(e.message);await r.worker.terminate();}
  for(const ws of wss.clients)ws.close(1001,'Spielumgebung beendet');wss.close();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2500).unref();
}
server.listen(Number(process.env.FUGGER_PORT||8797),'127.0.0.1',()=>console.log('Fugger service: http://127.0.0.1:'+server.address().port));
process.on('SIGINT',stop);process.on('SIGTERM',stop);
