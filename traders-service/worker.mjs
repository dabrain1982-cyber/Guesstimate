import {parentPort,workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {PNG} from 'pngjs';
import {enableDefenseMemory} from './defense-wasm.mjs';
import {DefenseBridge} from './defense-bridge.mjs';
import {DefenseStore} from './defense-layout.mjs';
import {ConfirmationBridge} from './confirmation-bridge.mjs';
import {BANKS} from './protocol.mjs';
const require=createRequire(import.meta.url);
require('emulators');
const emu=globalThis.emulators;
emu.pathPrefix=dirname(require.resolve('emulators')).replaceAll('\\','/')+'/';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const tell=(type,data={})=>parentPort.postMessage({type,...data});
let confirmation,confirmationState="";
let defense,defenseState="",ci,latest,width=320,height=200,lastFrame=0,ready=false,paused=false,busy=false,setup=false;
const reference=PNG.sync.read(await readFile(new URL('./fixtures/main-menu.png',import.meta.url)));
const controlReference=PNG.sync.read(await readFile(new URL('./fixtures/control-menu.png',import.meta.url)));
function isControlMenu(data,w,h) {
  if(w!==controlReference.width||h!==controlReference.height)return false;
  for(let y=135;y<175;y+=3)for(let x=150;x<490;x+=3){const i=(y*w+x)*4;for(let c=0;c<3;c++)if(data[i+c]!==controlReference.data[i+c])return false;}
  return true;
}

function isMainMenu(data,w,h) {
  if(!data||w!==reference.width||h!==reference.height)return false;
  // Only the immutable heading; player type and other option values may differ.
  for(let y=190;y<225;y+=3)for(let x=180;x<465;x+=3){const i=(y*w+x)*4;for(let c=0;c<3;c++)if(data[i+c]!==reference.data[i+c])return false;}
  return true;
}
async function startConfiguredGame() {
  if(!setup)throw Error('Die Partie läuft bereits. Für einen neuen Anfang nutze „partie neu beginnen“.');
  if(!isMainMenu(latest,width,height)){
    await press(257,250);
    const deadline=Date.now()+5000;while(!isMainMenu(latest,width,height)&&Date.now()<deadline)await delay(100);
  }
  if(!isMainMenu(latest,width,height))throw Error('Bitte zuerst mit Enter zum Hauptmenü zurückkehren.');
  await press(257,250);
  const controllerDeadline=Date.now()+5000;while(!isControlMenu(latest,width,height)&&Date.now()<controllerDeadline)await delay(100);
  for(let attempt=0;latest&&isControlMenu(latest,width,height)&&attempt<4;attempt++){
    await press(257,350);await delay(1100);
  }
  if(isMainMenu(latest,width,height)||isControlMenu(latest,width,height))throw Error('Bitte den Start im Originalmenü erneut bestätigen.');
  setup=false;
}

function isMenu(data,w,h) {
  if(w!==reference.width||h!==reference.height)return false;
  // The unchanging central menu, excluding the animated/background edges.
  for(let y=100;y<345;y+=17)for(let x=140;x<500;x+=19){const i=(y*w+x)*4;for(let c=0;c<3;c++)if(data[i+c]!==reference.data[i+c])return false;}
  return true;
}
async function press(code,ms=170) {ci.sendKeyEvent(code,true);await delay(ms);ci.sendKeyEvent(code,false);await delay(170);}
function frameNow(){if(latest){const png=PNG.sync.write({width,height,data:latest},{deflateLevel:2});tell('frame',{data:png});}}
async function waitMenu(){const deadline=Date.now()+60000;while(Date.now()<deadline){if(latest&&isMenu(latest,width,height))return;await delay(150);}throw Error('Das Originalmenü wurde nicht erreicht. Bitte die Partie erneut starten.');}
async function loadSnapshot() {
  if(defense)defense.context=null;
  confirmation?.invalidate();
  const state=await readFile(resolve(workerData.directory,'room.sav'));
  ci.resume();paused=false;
  await ci.fsWriteFile('.jsdos/room.sav',new Uint8Array(state));
  ci.sendBackendEvent({type:'wc-trigger-event',event:'hand_loadstate'});
  await delay(650);ci.pause();paused=true;
  if(defense)defense.context=null;
  confirmation?.invalidate();
  try{setup=JSON.parse(await readFile(resolve(workerData.directory,'room.json'),'utf8')).setup===true;}catch{setup=isMainMenu(latest,width,height);}
  frameNow();
}
async function command(message) {
  const {id,command}=message;
  if(command==='key'){if(ready&&!paused&&!setup)ci.sendKeyEvent(message.code,message.down);return;}
  if(command==='frame'){frameNow();return;}
  if(busy){tell('result',{id,error:'Eine Aktion läuft bereits.'});return;}
  busy=true;let result={};
  try {
    if(command==='confirm'){
      if(!ready||paused||setup)throw Error('Die Partie wartet gerade nicht auf diese Bestätigung.');
      confirmation.require(message.seat,message.phase);
      const code=BANKS[message.seat-1].fire;
      try{ci.sendKeyEvent(code,true);await delay(90);}finally{ci.sendKeyEvent(code,false);}
      const deadline=Date.now()+1500;let state;
      do{state=confirmation.pulse();if(state.phase!==message.phase||!state.pendingSeats.includes(message.seat))break;await delay(25);}while(Date.now()<deadline);
      if(state.phase===message.phase&&state.pendingSeats.includes(message.seat))throw Error('Die Bestätigung wurde noch nicht angenommen. Bitte erneut klicken.');
      tell('confirmation-status',state);result={message:'Bestätigt.'};
    }
    else if(command==='defense-save'||command==='defense-load'){
      if(!ready||paused||setup)throw Error('Aufbau speichern und laden ist nur während des laufenden Verteidigungsaufbaus möglich.');
      if(!defense)throw Error('Die Aufbauhilfe ist nicht verfügbar.');
      const store=new DefenseStore(workerData.templates);
      result=await defense[command==='defense-save'?'save':'load'](message.seat,message.uid,store);
    }
    else if(command==='pause'){ci.pause();paused=true;}
    else if(command==='resume'){ci.resume();paused=false;}
    else if(command==='begin'){
      if(!ready)throw Error('Das Spiel startet noch.');ci.resume();paused=false;await startConfiguredGame();
    }
    else if(command==='menu'){
      if(!ready)throw Error('Das Spiel startet noch.');
      if(isMainMenu(latest,width,height)&&message.code>=290&&message.code<=293)throw Error('Mitspieler und Farben werden durch die Lobby festgelegt.');
      ci.resume();paused=false;
      if(setup&&message.code===257&&isMainMenu(latest,width,height))await startConfiguredGame();
      else {await press(message.code,250);await delay(1100);} // The original fades between menus; wait before accepting another option.
    }
    else if(command==='save'){
      if(!ready)throw Error('Das Spiel startet noch.');
      ci.resume();paused=false;
      await ci.fsWriteFile('.jsdos/room.sav',new Uint8Array());
      ci.sendBackendEvent({type:'wc-trigger-event',event:'hand_savestate'});
      await delay(450);ci.pause();paused=true;
      const state=await ci.fsReadFile('.jsdos/room.sav');
      if(state.length<10000)throw Error('Die Sicherung ist unvollständig.');
      await mkdir(workerData.directory,{recursive:true});
      const temporary=resolve(workerData.directory,'room.sav.tmp');
      await writeFile(temporary,state);
      const {rename}=await import('node:fs/promises');
      await rename(temporary,resolve(workerData.directory,'room.sav'));
      await writeFile(resolve(workerData.directory,'room.json'),JSON.stringify({setup}));
      tell('saved',{bytes:state.length});
    } else if(command==='restore')await loadSnapshot();
    else if(command==='close'){await ci.exit();tell('result',{id,ok:true});process.exit(0);}
    else throw Error('Unbekannte Aktion');
    tell('status',{ready,paused,setup});tell('result',{id,ok:true,paused,...result});
  } catch(error){tell('result',{id,error:error.message});}finally{busy=false;}
}
try {
  tell('status',{ready:false,paused:false,message:'Traders startet …'});
  await enableDefenseMemory(emu);
  ci=await emu.dosboxXNode(new Uint8Array(await readFile(workerData.bundle)));
  ci.events().onFrame((rgb,rgba)=>{
    width=ci.width();height=ci.height();
    if(rgba){latest=Buffer.from(rgba);for(let p=3;p<latest.length;p+=4)latest[p]=255;}
    else if(rgb){latest=Buffer.alloc(width*height*4,255);for(let p=0,q=0;p<rgb.length;p+=3,q+=4){latest[q]=rgb[p];latest[q+1]=rgb[p+1];latest[q+2]=rgb[p+2];}}
    if(Date.now()-lastFrame>=65){lastFrame=Date.now();frameNow();}
  });
  ci.events().onSoundPush(samples=>{
    if(paused)return;
    const data=Buffer.alloc(6+samples.length*2);data[0]=2;data.writeUInt32LE(ci.soundFrequency(),1);data[5]=2;
    for(let i=0;i<samples.length;i++)data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),6+i*2);
    tell('audio',{data});
  });
  defense=await DefenseBridge.create(ci);
  confirmation=await ConfirmationBridge.create(defense);
  setInterval(()=>{
    try{const state=defense.pulse();if(paused||setup)state.activeSeats=[];const signature=JSON.stringify(state);if(signature!==defenseState){defenseState=signature;tell('defense-status',state);}}
    catch(error){const state={available:false,activeSeats:[],reason:error.message};const signature=JSON.stringify(state);if(signature!==defenseState){defenseState=signature;tell('defense-status',state);}}
  },50).unref();
  setInterval(()=>{
    let state;try{state=confirmation.pulse();if(setup)state={available:true,pendingSeats:[],phase:null};}catch(error){state={available:false,pendingSeats:[],phase:null,reason:error.message};}
    const signature=JSON.stringify(state);if(signature!==confirmationState){confirmationState=signature;tell('confirmation-status',state);}
  },50).unref();
  await waitMenu();
  if(workerData.restore)await loadSnapshot();
  else {
    for(const seat of workerData.seats)await press(289+seat);
    // Stop here: the host configures the original game before explicitly starting it.
    setup=true;
  }
  ready=true;tell('status',{ready,paused,setup,message:setup?'Optionen vor dem Spielstart':paused?'Partie pausiert':'Verbunden – Pfeiltasten und Leertaste'});frameNow();
  let operations=Promise.resolve();
  parentPort.on('message',m=>{if(m.command==='key'||m.command==='frame')void command(m);else operations=operations.then(()=>command(m));});
}catch(error){tell('fatal',{error:error.stack||String(error)});process.exit(1);}
