import {getConquestSound,mountSoundControls} from './sound.js';
import {claimIntro} from './cues.js';

export function bindTableSound(config){
  const sound=getConquestSound();sound.setSoundSet(config?.soundStyle||'fantasy');mountSoundControls(document.querySelector('.table-links'));
  if(!config?.designPreview)void sound.requestMusic();
  let store;try{store=sessionStorage;}catch{}
  let intro=claimIntro(config,store);
  sound.onReady(()=>{if(intro&&!document.hidden){intro=false;void sound.play('start');}});
  document.addEventListener('conquest:dice-motion',e=>void sound.dice(e.detail.side,e.detail.rolling));
  document.addEventListener('conquest:piece-sound',e=>{const p=e.detail;void sound.play(p.type==='battle'?'battle':p.type==='move'?'move':'place',p);});
  return sound;
}

export function bindLobbySound(room){
  const sound=getConquestSound(),host=room.querySelector('[data-conquest-lobby-audio]');
  const reloading=performance.getEntriesByType('navigation')[0]?.type==='reload';
  const key='conquest:lobby-music:'+room.dataset.statusUrl;
  let preview=false;try{preview=reloading&&sessionStorage.getItem(key)==='1';if(!reloading)sessionStorage.removeItem(key);}catch{}
  mountSoundControls(host,{musicSelection:true,inline:true,onMusicRequest(){try{sessionStorage.setItem(key,'1');}catch{}}});
  if(preview)void sound.requestMusic();
  let enter=!reloading;
  sound.onReady(()=>{if(enter&&!document.hidden){enter=false;void sound.play('lobby-entry');}});
  document.addEventListener('conquest:lobby-state',e=>{if(['closed','abandoned'].includes(e.detail.status)||(e.detail.status==='playing'&&room.dataset.lobbyState==='waiting'))sound.stopAll();});
  return sound;
}
