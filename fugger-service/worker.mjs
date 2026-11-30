import {parentPort, workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {readFile, writeFile, mkdir, rename, readdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {delta,packet} from './frame.mjs';

const require = createRequire(import.meta.url);
require('emulators');
const emu = globalThis.emulators;
emu.pathPrefix = dirname(require.resolve('emulators')).replaceAll('\\', '/') + '/';
const tell = (type, rest = {}) => parentPort.postMessage({type, ...rest});
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let ci, latest, width, height, paused = false, busy = false, lastFrame = 0;
let lastWidth=0,lastHeight=0;
const menuSamples=JSON.parse(await readFile(new URL('./fixtures/main-menu.json',import.meta.url),'utf8'));
let menuSeen=false;
function isMainMenu(pixels,w,h) {
  if(w!==640||h!==480)return false;
  let hits=0;for(const [x,y,r,g,b] of menuSamples){const i=(y*w+x)*4;if(pixels[i]===r&&pixels[i+1]===g&&pixels[i+2]===b)hits++;}
  return hits/menuSamples.length>.97;
}
async function waitForGame() {
  const deadline=Date.now()+60000;ci.resume();paused=false;
  while(!menuSeen&&Date.now()<deadline){
    await delay(450);if(menuSeen)break;
    ci.sendKeyEvent(256,true);await delay(120);ci.sendKeyEvent(256,false);
  }
  if(!menuSeen)throw Error('Das Originalmenü wurde zum Laden der Sicherung noch nicht erreicht. Bitte erneut versuchen.');
  await delay(150);
}
async function restoreGameFiles() {
  const directory=resolve(workerData.directory,'game-files');
  let names;try{names=await readdir(directory);}catch(e){if(e.code==='ENOENT')return;throw e;}
  for(const name of names)if(/^[A-Z0-9_.-]+\.DAT$/i.test(name))await ci.fsWriteFile('CONFIG/'+name,new Uint8Array(await readFile(resolve(directory,name))));
}

async function atomic(path, data) {
  await mkdir(dirname(path), {recursive: true});
  await writeFile(path + '.tmp', data);
  await rename(path + '.tmp', path);
}
function frame() {
  if (latest) tell('frame', {data:packet(width,height,0,0,width,height,latest),width,height});
}
async function gameFiles() {
  // DOS game saves stay in the runtime folder, never in the original game.
  const tree = await ci.fsTree();
  async function visit(node, prefix = '') {
    const path = prefix ? `${prefix}/${node.name}` : node.name;
    if (node.nodes) { for (const child of node.nodes) await visit(child, path); }
    else {
      const match = /(?:^|\/)CONFIG\/([A-Z0-9_.-]+\.DAT)$/i.exec(path);
      if (match) await atomic(resolve(workerData.directory, 'game-files', match[1].toUpperCase()), await ci.fsReadFile(path));
    }
  }
  for (const child of tree.nodes || []) await visit(child);
}
async function action(m) {
  if (m.command === 'key') { if (!paused) ci.sendKeyEvent(m.code, m.down); return; }
  if (m.command === 'move') { if (!paused) ci.sendMouseMotion(m.x, m.y); return; }
  if (m.command === 'relative') { if (!paused) ci.sendMouseRelativeMotion(m.x, m.y); return; }
  if (m.command === 'button') { if (!paused) ci.sendMouseButton(m.button, m.down); return; }
  if (m.command === 'frame') { frame(); return; }
  if (busy) return tell('result', {id: m.id, error: 'Eine Spielaktion läuft bereits.'});
  busy = true;
  try {
    if (m.command === 'pause') { ci.pause(); paused = true; }
    else if (m.command === 'resume') { ci.resume(); paused = false; }
    else if (m.command === 'save') {
      const wasPaused = paused;
      ci.resume(); paused = false;
      try {
        await ci.fsWriteFile('.jsdos/room.sav', new Uint8Array());
        ci.sendBackendEvent({type: 'wc-trigger-event', event: 'hand_savestate'});
        await delay(700);
        const state = await ci.fsReadFile('.jsdos/room.sav');
        if (state.length < 10000) throw Error('DOSBox hat keine vollständige Sicherung erstellt.');
        await atomic(resolve(workerData.directory, 'room.sav'), state);
        await gameFiles();
        tell('saved', {bytes: state.length, at: new Date().toISOString()});
      } finally { if (wasPaused) { ci.pause(); paused = true; } }
    } else if (m.command === 'restore') {
      const state = await readFile(resolve(workerData.directory, 'room.sav'));
      // DOSBox-X must finish booting the same DOS program before a CPU state
      // can be loaded. Loading during AUTOEXEC can wedge the native backend.
      await waitForGame();
      await restoreGameFiles();
      ci.resume(); paused = false;
      await ci.fsWriteFile('.jsdos/room.sav', new Uint8Array(state));
      ci.sendBackendEvent({type: 'wc-trigger-event', event: 'hand_loadstate'});
      await delay(700);
      ci.pause(); paused = true; frame();
    } else throw Error('Unbekannte Spielaktion.');
    tell('status', {ready: true, paused});
    tell('result', {id: m.id, ok: true});
  } catch (error) { tell('result', {id: m.id, error: error.message}); }
  finally { busy = false; }
}

try {
  ci = await emu.dosboxXNode(new Uint8Array(await readFile(workerData.bundle)));
  ci.events().onStdout(line => tell('log', {line}));
  ci.events().onMessage((kind, ...args) => { if (kind === 'error') tell('log', {line: args.join(' ')}); });
  ci.events().onFrame((rgb, rgba) => {
    const at=Date.now();if(at-lastFrame<32)return;lastFrame=at;
    width = ci.width(); height = ci.height();
    let current;
    if (rgba) current=Buffer.from(rgba);
    else if (rgb) {
      current=Buffer.allocUnsafe(width*height*4);
      for(let i=0,j=0;i<rgb.length;i+=3,j+=4){current[j]=rgb[i];current[j+1]=rgb[i+1];current[j+2]=rgb[i+2];current[j+3]=255;}
    }
    if(!current)return;
    if(rgba)for(let i=3;i<current.length;i+=4)current[i]=255;
    if(!menuSeen&&isMainMenu(current,width,height))menuSeen=true;
    const data=delta(width===lastWidth&&height===lastHeight?latest:null,current,width,height,at);
    latest=current;lastWidth=width;lastHeight=height;
    if(data)tell('frame',{data,width,height});
  });
  ci.events().onSoundPush(samples => {
    if (paused) return;
    const data = Buffer.alloc(6 + samples.length * 2);
    data[0] = 2; data.writeUInt32LE(ci.soundFrequency(), 1); data[5] = 2;
    for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 6 + i * 2);
    tell('audio', {data});
  });
  ci.events().onExit(() => tell('fatal', {error: 'Das DOS-Spiel wurde beendet. Den lokalen Dienst neu starten, um es erneut zu öffnen.'}));
  parentPort.on('message', action);
  tell('status', {ready: true, paused, message: 'DOSBox läuft – das Originalspiel startet.'});
} catch (error) { tell('fatal', {error: error.stack || String(error)}); }
