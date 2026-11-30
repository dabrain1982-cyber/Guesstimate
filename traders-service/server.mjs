import http from 'node:http';
import {readFile,mkdir,stat,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {verifyToken,InputLease,MENU} from './protocol.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const runtime=process.env.TRADERS_RUNTIME||resolve(root,'runtime/pc-games-offline');
await mkdir(runtime,{recursive:true});
const secret=(await readFile(resolve(runtime,'gateway.secret'),'utf8')).trim();
const origins=new Set((process.env.TRADERS_ORIGINS||'http://127.0.0.1:8784,http://localhost:8784').split(','));
const rooms=new Map();
const send=(ws,obj)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));};
function sendDefenseStatus(ws,room){send(ws,{type:'defense-status',available:room.defense?.available===true,active:room.defense?.activeSeats?.includes(ws.claims.seat)===true,reason:room.defense?.reason});}
function sendConfirmationStatus(ws,room){send(ws,{type:'confirmation-status',available:room.confirmation?.available===true,pendingSeats:room.confirmation?.pendingSeats||[],phase:room.confirmation?.phase||null,kind:room.confirmation?.kind||'none',label:room.confirmation?.label||'',hint:room.confirmation?.hint||'',seats:room.confirmation?.seats||[],reason:room.confirmation?.reason});}
function broadcast(room,obj){for(const ws of room.clients)send(ws,obj);}
function rpc(room,command,extra={}){
  return new Promise((resolve,reject)=>{if(room.error)return reject(Error(room.error));if(!room.ready&&command!=='frame')return reject(Error('Traders startet noch. Bitte kurz warten.'));const id=randomUUID();const timeout=setTimeout(()=>{room.pending.delete(id);reject(Error('Die Spielaktion hat zu lange gedauert.'));},10000);room.pending.set(id,{resolve,reject,timeout});room.worker.postMessage({id,command,...extra});});
}
async function start(id,seats){
  if(rooms.has(id))return rooms.get(id);
  if(rooms.size>=4)throw Error('Maximal vier Spielinstanzen sind möglich.');
  const directory=resolve(runtime,'rooms',String(id));
  let restore=false;try{restore=(await stat(resolve(directory,'room.sav'))).size>10000;}catch{}
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{bundle:resolve(root,'runtime/traders-base.jsdos'),directory,seats,restore,templates:resolve(runtime,'defense-templates')}});
  const room={id,worker,seats,clients:new Set(),disabled:new Set(),pending:new Map(),ready:false,paused:false,menu:false,setup:false,frame:null};
  room.inputs=new InputLease((code,down)=>worker.postMessage({command:'key',code,down}));
  rooms.set(id,room);
  worker.on('message',m=>{
    if(m.type==='frame'){room.frame=Buffer.concat([Buffer.from([1]),m.data]);for(const ws of room.clients)if(ws.readyState===1&&ws.bufferedAmount<500000)ws.send(room.frame);}
    else if(m.type==='audio'){for(const ws of room.clients)if(ws.audio&&ws.readyState===1&&ws.bufferedAmount<250000)ws.send(m.data);}
    else if(m.type==='status'){const wasSetup=room.setup;Object.assign(room,{ready:m.ready,paused:m.paused,setup:m.setup===true});if(room.setup)room.menu=true;else if(wasSetup)room.menu=false;broadcast(room,{type:'status',ready:room.ready,paused:room.paused,menu:room.menu,setup:room.setup,message:m.message});}
    else if(m.type==='confirmation-status'){room.confirmation=m;for(const ws of room.clients)sendConfirmationStatus(ws,room);}
    else if(m.type==='defense-status'){room.defense=m;for(const ws of room.clients)sendDefenseStatus(ws,room);}
    else if(m.type==='result'){const p=room.pending.get(m.id);if(p){clearTimeout(p.timeout);room.pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve({ok:true,paused:m.paused,message:m.message,placements:m.placements});}}
    else if(m.type==='fatal'){room.error=m.error;room.inputs.releaseAll();broadcast(room,{type:'error',message:'Die Spielumgebung wurde angehalten. Bitte die lokale Umgebung neu starten.'});console.error('Room',id,m.error);}
  });
  worker.on('error',e=>{room.error=e.message;console.error('Worker',id,e);});
  worker.on('exit',()=>{for(const p of room.pending.values()){clearTimeout(p.timeout);p.reject(Error('Die Spielumgebung wurde beendet.'));}for(const ws of room.clients)ws.close(1012);rooms.delete(id);});
  return room;
}
const server=http.createServer(async(req,res)=>{
  const reply=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
  try{
    const supplied=Buffer.from(req.headers.authorization||'');const expected=Buffer.from('Bearer '+secret);
    if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return reply(403,{error:'Zugriff verweigert'});
    if(req.url==='/health'&&req.method==='GET')return reply(200,{ok:true,workspace:root,rooms:[...rooms.values()].map(r=>({id:r.id,ready:r.ready,paused:r.paused,clients:r.clients.size}))});
    if(req.url==='/shutdown'&&req.method==='POST'){reply(200,{ok:true});setTimeout(stop,30);return;}
    const match=/^\/rooms\/([1-9]\d*)\/(start|pause|resume|save|restore|release|allow|close|reset)$/.exec(req.url);
    if(!match||req.method!=='POST')return reply(404,{error:'Nicht gefunden'});
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>8192)return reply(413,{error:'Anfrage zu groß'});}
    const body=JSON.parse(raw||'{}'),id=Number(match[1]),action=match[2];
    if(action==='start'){
      if(!Array.isArray(body.seats)||!body.seats.length||body.seats.length>4||new Set(body.seats).size!==body.seats.length||body.seats.some(s=>!Number.isInteger(s)||s<1||s>4))return reply(400,{error:'Ungültige Spielerplätze'});
      const room=await start(id,body.seats);return reply(200,{ok:true,ready:room.ready});
    }
    const room=rooms.get(id);
    if(action==='close'||action==='reset'){
      if(room?.retiring)return reply(409,{error:'Die Partie wird bereits beendet.'});
      if(room){
        room.retiring=true;clearTimeout(room.emptyTimer);room.inputs.releaseAll();
        try{if(room.ready&&!room.error)await rpc(room,'save');}
        catch(error){if(action==='reset'){room.retiring=false;throw error;}console.error('Close save',id,error.message);}
      }
      if(action==='reset'){
        const save=resolve(runtime,'rooms',String(id),'room.sav');
        const archive=resolve(runtime,'rooms',String(id),`before-restart-${Date.now()}-${randomUUID()}.sav`);
        try{await rename(save,archive);}catch(error){if(error.code!=='ENOENT'){if(room)room.retiring=false;throw error;}}
      }
      if(room){broadcast(room,{type:action==='reset'?'restarted':'closed'});await room.worker.terminate();}
      return reply(200,{ok:true});
    }
    if(room?.retiring)return reply(409,{error:'Die Partie wird bereits beendet.'});
    if(!room)return reply(409,{error:'Diese Spielinstanz ist nicht gestartet.'});
    room.inputs.releaseAll();
    if(action==='allow'){if(!room.seats.includes(body.seat))return reply(409,{error:'Dieser Spielerplatz gehört nicht zur Partie.'});room.disabled.delete(body.seat);return reply(200,{ok:true});}
    if(action==='release'){room.disabled.add(body.seat);room.inputs.releaseSeat(body.seat);for(const ws of room.clients)if(ws.claims.seat===body.seat)ws.close(4003,'Spielraum verlassen');return reply(200,{ok:true});}
    return reply(200,await rpc(room,action));
  }catch(e){reply(409,{error:e.message});}
});
const wss=new WebSocketServer({noServer:true,maxPayload:2048});
server.on('upgrade',(req,socket,head)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname!=='/stream'||!origins.has(req.headers.origin))throw Error();
    const claims=verifyToken(url.searchParams.get('token'),secret),room=rooms.get(claims.room);
    if(!room||!room.seats.includes(claims.seat)||room.disabled.has(claims.seat)||room.error||room.retiring)throw Error();
    wss.handleUpgrade(req,socket,head,ws=>{ws.claims=claims;wss.emit('connection',ws,room);});
  }catch{socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();}
});
wss.on('connection',(ws,room)=>{
  clearTimeout(room.emptyTimer);
  const id=randomUUID();ws.audio=false;
  for(const other of room.clients)if(other.claims.seat===ws.claims.seat)other.close(4001,'In einem anderen Tab geöffnet');
  room.inputs.attach(id,ws.claims.seat);room.clients.add(ws);
  send(ws,{type:'status',ready:room.ready,paused:room.paused,menu:room.menu,setup:room.setup,message:room.ready?'Verbunden':'Traders startet …'});
  sendDefenseStatus(ws,room);sendConfirmationStatus(ws,room);
  if(room.frame)ws.send(room.frame);
  let defensePending=false,lastDefense=0;
  let count=0,window=Date.now();
  ws.on('message',async(raw,isBinary)=>{
    if(isBinary)return;
    if(Date.now()-window>1000){window=Date.now();count=0;}if(++count>80)return ws.close(1008,'Zu viele Eingaben');
    try{
      const m=JSON.parse(raw);
      if(m.type==='key'){if(room.ready&&!room.paused&&!room.menu&&!room.retiring)room.inputs.key(id,m.key,m.down);}
      else if(m.type==='confirm'){
        if(!room.inputs.clients.has(id)||room.disabled.has(ws.claims.seat)||ws.readyState!==WebSocket.OPEN)throw Error('Dieser Spielerplatz ist nicht mehr verbunden.');
        if(!room.ready||room.paused||room.menu||room.setup||room.retiring)throw Error('Die Partie ist gerade nicht zur Bestätigung bereit.');
        if(defensePending)throw Error('Bitte warte kurz auf die laufende Aktion.');
        defensePending=true;room.inputs.release(id);
        try{await rpc(room,'confirm',{seat:ws.claims.seat,phase:m.phase});send(ws,{type:'confirmation-result'});}finally{defensePending=false;}
      }
      else if(m.type==='defense-save'||m.type==='defense-load'){
        if(!room.inputs.clients.has(id)||room.disabled.has(ws.claims.seat)||ws.readyState!==WebSocket.OPEN)throw Error('Dieser Spielerplatz ist nicht mehr verbunden.');
        if(!room.ready||room.paused||room.menu||room.setup||room.retiring)throw Error('Die Partie ist noch nicht für den Verteidigungsaufbau bereit.');
        if(defensePending||Date.now()-lastDefense<500)throw Error('Bitte warte kurz auf die laufende Aufbauaktion.');
        defensePending=true;lastDefense=Date.now();room.inputs.release(id);
        try{const result=await rpc(room,m.type,{seat:ws.claims.seat,uid:ws.claims.uid});send(ws,{type:'defense-result',action:m.type,message:result.message});}
        finally{defensePending=false;}
      }
      else if(m.type==='release')room.inputs.release(id);
      else if(m.type==='heartbeat')room.inputs.heartbeat(id);
      else if(m.type==='audio')ws.audio=m.enabled===true;
      else if(m.type==='menu-mode'&&ws.claims.host){room.inputs.releaseAll();room.menu=room.setup||m.enabled===true;broadcast(room,{type:'status',ready:room.ready,paused:room.paused,menu:room.menu,setup:room.setup});}
      else if(m.type==='menu-key'&&ws.claims.host&&room.menu&&(m.key==='begin'||Object.hasOwn(MENU,m.key))){room.inputs.releaseAll();await rpc(room,m.key==='begin'?'begin':'menu',{code:MENU[m.key]});}
    }catch(e){send(ws,{type:'error',message:e.message||'Ungültige Eingabe'});}
  });
  ws.on('close',()=>{room.inputs.release(id,true);room.clients.delete(ws);if(ws.claims.host&&room.menu){room.menu=room.setup;broadcast(room,{type:'status',ready:room.ready,paused:room.paused,menu:room.menu,setup:room.setup});}if(!room.clients.size&&!room.retiring)room.emptyTimer=setTimeout(async()=>{if(!room.clients.size&&room.ready)try{await rpc(room,'save');}catch(e){console.error('Autosave',room.id,e.message);}},3000);});
  ws.on('error',()=>room.inputs.release(id));
});
setInterval(()=>{for(const r of rooms.values())r.inputs.expire();},250).unref();
server.listen(Number(process.env.TRADERS_PORT||8792),'127.0.0.1',()=>console.log('Traders local service: http://127.0.0.1:8792'));
let stopping=false;
async function stop(){
  if(stopping)return;stopping=true;
  for(const r of [...rooms.values()]){
    clearTimeout(r.emptyTimer);r.inputs.releaseAll();
    if(r.ready&&!r.error)try{await rpc(r,'save');}catch(e){console.error('Shutdown save',r.id,e.message);}
    await r.worker.terminate();
  }
  wss.close();server.close(()=>process.exit(0));
}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
