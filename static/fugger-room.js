import {bindManagement} from './fugger-controls.js';
const root=document.querySelector('[data-fugger-game]');
const cfg=JSON.parse(root.dataset.connection),host=root.dataset.host==='true';
const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false}),badge=root.querySelector('[data-fugger-badge]');
const turn=root.querySelector('[data-fugger-turn]'),hint=root.querySelector('[data-fugger-input]'),message=root.querySelector('[data-fugger-message]');
const players=[...root.querySelectorAll('[data-fugger-seat]')];
let ws=null,state=null,retry=null,closed=false,audio=null,audioOn=false,nextAudio=0,lastMove=0,colors=localStorage.getItem('fugger-colors')!=='off';
const held=new Set();
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m));};
const controls=()=>state?.controller===cfg.seat&&state.ready&&!state.paused&&!state.busy&&!state.error&&ws?.readyState===1;
function release(){held.clear();send({type:'release'});}
function updateColors(){canvas.classList.toggle('is-color-corrected',colors&&canvas.width===640&&canvas.height===480);const b=root.querySelector('[data-fugger-colors]');b.textContent=colors?'Farben: korrigiert':'Farben: unverändert';b.setAttribute('aria-pressed',String(colors));}
function render(){
  if(!state)return;
  const controller=players.find(p=>Number(p.dataset.fuggerSeat)===state.controller);
  turn.textContent=state.error||(!state.ready?'Das Originalspiel startet …':controller?`${controller.dataset.fuggerName} hat die Steuerung`:'Der Host kann die Steuerung freigeben.');
  badge.hidden=state.ready&&!state.paused&&!state.busy&&!state.error;
  badge.textContent=state.error||(!state.ready?'Das Originalspiel startet …':state.busy?'Spielaktion läuft …':state.paused?'Partie pausiert':'');
  hint.textContent=state.paused?'Der Host kann die Partie fortsetzen.':controls()?'Du steuerst. Klicke zum Spielen ins Bild.':'Du schaust zu. Der aktive Spieler oder Host kann dir die Steuerung übergeben.';
  const online=new Set(state.online||[]),mine=state.controller===cfg.seat;
  for(const p of players){const seat=Number(p.dataset.fuggerSeat),active=state.controller===seat,connected=online.has(seat);
    p.classList.toggle('is-controller',active);p.classList.toggle('is-away',!connected);
    p.setAttribute('aria-pressed',String(active));p.setAttribute('aria-disabled',String(!connected||(!host&&!mine)||ws?.readyState!==1));
    p.querySelector('[data-fugger-player-status]').textContent=!connected?'Nicht verbunden · Platz reserviert':active?(state.paused?'Steuerung reserviert':'Maus und Tastatur aktiv'):'Schaut zu';
  }
  for(const b of root.querySelectorAll('[data-fugger-key]'))b.disabled=!controls();
  for(const b of root.querySelectorAll('[data-fugger-command]'))b.disabled=state.busy||(!state.ready&&b.dataset.fuggerCommand!=='close');
  const pause=root.querySelector('[data-fugger-pause]');if(pause){pause.textContent=state.paused?'Fortsetzen':'Pausieren';pause.dataset.fuggerCommand=state.paused?'resume':'pause';}
}
function draw(buffer){
  const view=new DataView(buffer),[width,height,x,y,w,h]=Array.from({length:6},(_,i)=>view.getUint16(1+i*2,true));
  if(!width||!height||x+w>width||y+h>height||buffer.byteLength!==21+w*h*4)return;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;updateColors();}
  ctx.putImageData(new ImageData(new Uint8ClampedArray(buffer,21),w,h),x,y);
}
function sound(buffer){
  if(!audioOn||audio?.state!=='running')return;
  const view=new DataView(buffer),rate=view.getUint32(1,true),channels=view.getUint8(5),length=(buffer.byteLength-6)/2/channels;
  if(!length||length%1)return;if(nextAudio-audio.currentTime>.25)nextAudio=audio.currentTime;
  const data=audio.createBuffer(channels,length,rate);
  for(let ch=0;ch<channels;ch++){const samples=data.getChannelData(ch);for(let i=0;i<length;i++)samples[i]=view.getInt16(6+(i*channels+ch)*2,true)/32768;}
  const source=audio.createBufferSource();source.buffer=data;source.connect(audio.destination);nextAudio=Math.max(nextAudio,audio.currentTime+.025);source.start(nextAudio);nextAudio+=data.duration;
}
async function connect(){
  clearTimeout(retry);closed=false;
  try{
    const response=await fetch(root.dataset.ticketUrl,{method:'POST',body:new URLSearchParams({csrf_token:root.dataset.csrf}),credentials:'same-origin'});
    if(!response.ok)throw Error('Bitte zur Lobby zurückkehren und erneut beitreten.');
    const ticket=await response.json(),old=ws,socket=new WebSocket(cfg.url);ws=socket;socket.binaryType='arraybuffer';old?.close();
    socket.onopen=()=>{if(ws===socket){send({type:'hello',token:ticket.token});send({type:'audio',enabled:audioOn});}};
    socket.onmessage=event=>{
      if(socket!==ws)return;
      if(typeof event.data!=='string'){const type=new Uint8Array(event.data)[0];if(type===3)draw(event.data);else if(type===2)sound(event.data);return;}
      const m=JSON.parse(event.data);
      if(m.type==='status'){if(state?.epoch!==m.epoch)held.clear();state=m;render();}
      else if(m.type==='error')message.textContent=m.message;
      else if(m.type==='blocked'){held.clear();message.textContent='Die Steuerung wurde inzwischen weitergegeben.';}
      else if(m.type==='closed'){closed=true;message.textContent='Die Partie wurde angehalten. Bitte zur Lobby zurückkehren.';}
    };
    socket.onclose=event=>{if(socket!==ws)return;held.clear();turn.textContent='Verbindung unterbrochen';if(state){state.online=[];state.ready=false;render();}
      if(event.code===4001){closed=true;message.textContent='Dein Spiel ist in einem anderen Tab geöffnet.';}
      else if([4002,4003,1008].includes(event.code)){closed=true;message.textContent='Bitte zur Lobby zurückkehren und erneut beitreten.';}
      if(!closed)retry=setTimeout(connect,2000);
    };socket.onerror=()=>{};
  }catch(error){message.textContent=error.message;}
}
function handoff(p){if(p.getAttribute('aria-disabled')==='true')return;release();send({type:'handoff',target:Number(p.dataset.fuggerSeat),epoch:state.epoch});}
for(const p of players){p.addEventListener('click',()=>handoff(p));p.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();handoff(p);}});}
canvas.addEventListener('keydown',e=>{if(!controls()||e.metaKey)return;e.preventDefault();if(held.has(e.code))return;held.add(e.code);send({type:'key',key:e.code,down:true,epoch:state.epoch});});
canvas.addEventListener('keyup',e=>{if(!held.has(e.code))return;e.preventDefault();held.delete(e.code);send({type:'key',key:e.code,down:false,epoch:state.epoch});});
function position(e){const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/canvas.width,r.height/canvas.height),w=canvas.width*scale,h=canvas.height*scale;return{x:Math.min(1,Math.max(0,(e.clientX-r.left-(r.width-w)/2)/w)),y:Math.min(1,Math.max(0,(e.clientY-r.top-(r.height-h)/2)/h))};}
canvas.addEventListener('pointermove',e=>{if(!controls()||Date.now()-lastMove<20)return;lastMove=Date.now();send({type:'move',...position(e),epoch:state.epoch});});
canvas.addEventListener('pointerdown',e=>{if(!controls())return;e.preventDefault();canvas.focus();canvas.setPointerCapture(e.pointerId);send({type:'move',...position(e),epoch:state.epoch});send({type:'button',button:e.button,down:true,epoch:state.epoch});});
canvas.addEventListener('pointerup',e=>{if(!controls())return;e.preventDefault();send({type:'button',button:e.button,down:false,epoch:state.epoch});});
canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointercancel',release);canvas.addEventListener('blur',release);window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
for(const b of root.querySelectorAll('[data-fugger-key]'))b.addEventListener('click',()=>{if(!controls())return;const epoch=state.epoch;send({type:'key',key:b.dataset.fuggerKey,down:true,epoch});setTimeout(()=>send({type:'key',key:b.dataset.fuggerKey,down:false,epoch}),160);});
root.querySelector('[data-fugger-colors]').onclick=()=>{colors=!colors;localStorage.setItem('fugger-colors',colors?'on':'off');updateColors();};
root.querySelector('[data-fugger-fullscreen]').onclick=()=>{const screen=root.querySelector('[data-fugger-screen]');if(document.fullscreenElement)document.exitFullscreen();else screen.requestFullscreen().then(()=>canvas.focus()).catch(()=>message.textContent='Vollbild ist in diesem Browser nicht verfügbar.');};
root.querySelector('[data-fugger-reconnect]').onclick=connect;
root.querySelector('[data-fugger-sound]').onclick=async()=>{audio??=new AudioContext();await audio.resume();audioOn=!audioOn;nextAudio=0;send({type:'audio',enabled:audioOn});root.querySelector('[data-fugger-sound]').textContent=audioOn?'Ton ausschalten':'Ton einschalten';};
bindManagement(root,()=>render());updateColors();connect();setInterval(()=>send({type:'heartbeat'}),800);
let membersSignature=null;
setInterval(async()=>{if(document.hidden||closed)return;try{const response=await fetch(root.dataset.statusUrl,{cache:'no-store'});if(!response.ok)return;const data=await response.json();if(data.status==='closed'){closed=true;location.assign(root.dataset.overviewUrl);return;}const signature=JSON.stringify(data.players);if(membersSignature&&membersSignature!==signature)location.reload();membersSignature=signature;}catch{}},3500);
