import {ASSETS,SOUND_SETS,MASTERED_ASSETS,cueLayers} from './cues.js';
import {MUSIC_TRACKS,MUSIC_ASSETS} from './music.js';

const SETTINGS_KEY='conquest:audio:settings:v1';
const defaults={enabled:true,effects:.40,music:.32,musicSet:'klassisch'};
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
export const volumeGain=value=>clamp(value)**2;
export function createConquestSound({contextFactory,fetcher,storage,visible=()=>true,onState=()=>{},clock=()=>Date.now()}={}){
  let settings={...defaults};
  try{
    const saved=JSON.parse(storage?.getItem(SETTINGS_KEY)||'null');
    if(saved){
      settings.enabled=saved.enabled!==false;
      for(const k of ['effects','music'])if(k in saved)settings[k]=clamp(saved[k]);
      if(saved.musicSet==='aus'||MUSIC_TRACKS[saved.musicSet])settings.musicSet=saved.musicSet;
      if(saved.curveVersion!==2){
        // Existing loud preferences are lowered once by 12 dB; muted stays muted.
        if('effects' in saved)settings.effects=Math.sqrt(clamp(saved.effects))*.5;
        storage?.setItem(SETTINGS_KEY,JSON.stringify({...settings,curveVersion:2}));
      }
    }
  }catch{}
  let soundSet='fantasy';
  let ctx,bus,fx,amb,musicBus,musicDuck,ducked=false,epoch=0,lastError='';
  let musicWanted=false,musicHandle=null,musicPending=null,musicVersion=0;
  const buffers=new Map(),active=new Set(),rolling=new Map(),ready=new Set(),cooldowns=new Map(),variations=new Map();
  const report=()=>onState({settings:{...settings},state:!settings.enabled?'muted':ctx?.state==='running'?'running':'locked',active:active.size,error:lastError});
  function ensure(){
    if(ctx)return ctx;
    ctx=contextFactory();
    bus=ctx.createDynamicsCompressor();bus.threshold.value=-10;bus.knee.value=12;bus.ratio.value=5;bus.attack.value=.005;bus.release.value=.15;bus.connect(ctx.destination);
    fx=ctx.createGain();amb=ctx.createGain();musicBus=ctx.createGain();musicDuck=ctx.createGain();
    fx.connect(bus);amb.connect(fx);musicBus.connect(musicDuck);musicDuck.connect(bus);musicDuck.gain.value=1;
    // Keep the accepted quiet voice mix, now controlled by the effects slider.
    fx.gain.value=volumeGain(settings.effects);amb.gain.value=.36;musicBus.gain.value=volumeGain(settings.music);
    ctx.addEventListener?.('statechange',report);return ctx;
  }
  async function load(asset){
    if(!buffers.has(asset))buffers.set(asset,(async()=>{
      const response=await fetcher(new URL(ASSETS[asset]||MUSIC_ASSETS[asset],import.meta.url));if(!response.ok)throw Error(`Tondatei fehlt: ${asset}`);
      const buffer=await ensure().decodeAudioData(await response.arrayBuffer());lastError='';
      if(MASTERED_ASSETS.has(asset)||MUSIC_ASSETS[asset])return {buffer,offset:0,end:buffer.duration};
      let peak=0,power=0,first=buffer.length,last=0;
      for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++){const v=Math.abs(a[i]);peak=Math.max(peak,v);power+=v*v;}}
      const gain=Math.min(8,.8/Math.max(peak,.001),.14/Math.max(Math.sqrt(power/buffer.length/buffer.numberOfChannels),.001));
      for(let c=0;c<buffer.numberOfChannels;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++){if(Math.abs(a[i])>peak*.015){first=Math.min(first,i);last=Math.max(last,i);}a[i]*=gain;}}
      return {buffer,offset:asset==='tavern'?0:Math.max(0,first/buffer.sampleRate-.015),end:asset==='tavern'?buffer.duration:Math.min(buffer.duration,last/buffer.sampleRate+.08)};
    })().catch(error=>{buffers.delete(asset);lastError=error.message;report();throw error;}));
    return buffers.get(asset);
  }
  function syncDucking(){
    const next=[...active].some(handle=>handle.cue==='battle'&&!handle.stopped);
    if(!musicDuck||next===ducked)return;
    ducked=next;
    musicDuck.gain.cancelScheduledValues(ctx.currentTime);
    // Independent of the chosen volume: soften music by about 7 dB during a
    // battle, then ease back. Effects and persisted preferences stay untouched.
    musicDuck.gain.setTargetAtTime(next ? .45 : 1,ctx.currentTime,next ? .08 : .45);
  }
  function stop(handle){
    if(!handle||handle.stopped)return;handle.stopped=true;
    try{handle.gain.gain.cancelScheduledValues(ctx.currentTime);handle.gain.gain.setTargetAtTime(0,ctx.currentTime,.015);handle.source.stop(ctx.currentTime+.06);}catch{}
    active.delete(handle);syncDucking();report();
  }
  function stopMusic(){musicVersion++;musicPending=null;stop(musicHandle);musicHandle=null;}
  function stopEffects(){epoch++;for(const h of active)if(h.cue!=='music')stop(h);rolling.clear();}
  function stopSources(){stopMusic();stopEffects();}
  function stopAll(){musicWanted=false;stopSources();}
  async function syncMusic(){
    if(!musicWanted||!settings.enabled||!settings.music||!MUSIC_TRACKS[settings.musicSet]||!visible()||ctx?.state!=='running')return false;
    if(musicHandle)return true;
    if(musicPending)return musicPending.promise;
    const asset='music-'+settings.musicSet,ticket=musicVersion,pending={promise:null};musicPending=pending;
    pending.promise=(async()=>{try{
      const data=await load(asset);
      if(ticket!==musicVersion||!musicWanted||!settings.enabled||!settings.music||!visible()||ctx.state!=='running')return false;
      musicHandle=start({gain:1},data,ctx.currentTime+.015,'music','music');musicHandle.cue='music';
      onState({musicTrack:settings.musicSet});return true;
    }catch{return false;}finally{if(musicPending===pending)musicPending=null;}})();
    return pending.promise;
  }
  async function requestMusic(){musicWanted=true;await unlock();return Boolean(musicHandle);}
  function start(layer,data,when,group='effects',loop=false){
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter();
    source.buffer=data.buffer;source.playbackRate.value=layer.rate||1;source.loop=Boolean(loop);
    filter.type='lowpass';filter.frequency.value=layer.lowpass||16000;pan.pan.value=layer.pan||0;
    source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(group==='music'?musicBus:group==='ambience'?amb:fx);
    const offset=data.offset+(layer.offset||0),available=Math.max(.01,(data.end-offset)/source.playbackRate.value);
    const continuous=loop==='music',duration=loop?8:Math.min(layer.duration||available,available),fade=continuous?1.25:Math.min(.045,duration/3);
    gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(layer.gain,when+fade);
    if(!continuous){gain.gain.setValueAtTime(layer.gain,when+Math.max(fade,duration-fade));gain.gain.linearRampToValueAtTime(0,when+duration);}
    else{source.loopStart=0;source.loopEnd=data.buffer.duration;}
    const handle={source,gain,stopped:false};active.add(handle);
    source.onended=()=>{active.delete(handle);syncDucking();source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect();report();};
    source.start(when,offset);if(!continuous)source.stop(when+duration+.01);report();return handle;
  }
  async function play(id,options={}){
    if(!settings.enabled||!visible()||ctx?.state!=='running')return false;
    const now=clock(),delay=id==='place'?65:45;
    if(now-(cooldowns.get(id)??-Infinity)<delay)return false;cooldowns.set(id,now);
    const variationKey=`${soundSet}:${id}`;
    const variant=options.variant??variations.get(variationKey)??0;
    const plan=cueLayers(id,{...options,variant,soundSet}),ticket=epoch;if(!plan.length)return false;
    try{
      const data=await Promise.all(plan.map(p=>load(p.asset)));
      if(ticket!==epoch||!settings.enabled||!visible()||ctx.state!=='running')return false;
      // Rapid consecutive attacks/moves crossfade their scenes. UI/card sounds
      // and the independent dice trays continue; battles cannot pile up.
      if(['battle','move','start','ogre'].includes(id))for(const h of active)if(h.cue===id)stop(h);
      const at=ctx.currentTime+.015;
      plan.forEach((p,i)=>{start(p,data[i],at+(p.at||0),p.group||'effects').cue=id;});
      syncDucking();
      variations.set(variationKey,variant+1);
      onState({lastSound:id,variant,soundSet});return true;
    }catch{return false;}
  }
  async function dice(side,running){
    if(!running){const item=rolling.get(side);if(item){item.cancelled=true;stop(item.handle);rolling.delete(side);}return;}
    if(rolling.has(side)||!settings.enabled||!visible()||ctx?.state!=='running')return;
    const item={cancelled:false,ticket:epoch};rolling.set(side,item);
    try{const data=await load('dice');if(item.cancelled||item.ticket!==epoch||!visible())return;
      item.handle=start({gain:.27,pan:side==='attack'?-.25:.25,rate:side==='attack'?1:.94},data,ctx.currentTime+.01,'effects',true);
      onState({lastSound:'dice'});
    }catch{rolling.delete(side);}
  }
  async function unlock(){
    if(!settings.enabled||!visible())return false;
    try{ensure();await ctx.resume();if(ctx.state!=='running')return false;report();for(const fn of ready)fn();await syncMusic();return true;}catch(error){lastError=error.message;report();return false;}
  }
  function configure(change,{persist=true}={}){
    const previousMusic=settings.musicSet;
    for(const key of Object.keys(defaults))if(key in change)settings[key]=change[key];
    for(const key of ['effects','music'])settings[key]=clamp(settings[key]);
    if(settings.musicSet!=='aus'&&!MUSIC_TRACKS[settings.musicSet])settings.musicSet='klassisch';
    if(fx){fx.gain.setTargetAtTime(volumeGain(settings.effects),ctx.currentTime,.025);musicBus.gain.setTargetAtTime(volumeGain(settings.music),ctx.currentTime,.08);}
    if(!settings.enabled)stopSources();
    else if(previousMusic!==settings.musicSet||!settings.music)stopMusic();
    if(persist)try{storage?.setItem(SETTINGS_KEY,JSON.stringify({...settings,curveVersion:2}));}catch{}
    report();if(musicWanted)void syncMusic();
  }
  return {play,dice,unlock,configure,stopAll,requestMusic,
    setSoundSet(next){const value=SOUND_SETS[next]?next:'fantasy';if(value!==soundSet){stopEffects();cooldowns.clear();soundSet=value;}},
    get soundSet(){return soundSet;},
    get settings(){return {...settings};},get state(){return ctx?.state||'suspended';},
    preload(ids=[...new Set(['dice',...['door','tavern','start','battle','move','place','card-draw','card-slide','card-trade','button'].flatMap(id=>[0,1,2,3,4,5].flatMap(variant=>[1,5,10].flatMap(count=>cueLayers(id,{soundSet,variant,count}).map(p=>p.asset))))])]){try{ensure();return Promise.allSettled(ids.map(load));}catch{return Promise.resolve([]);}},
    onReady(fn){ready.add(fn);if(ctx?.state==='running')fn();return ()=>ready.delete(fn);},
    pause:stopSources,resume(){void unlock();},
  };
}

let singleton;
export function getConquestSound(){
  if(singleton)return singleton;
  let store;try{store=localStorage;}catch{}
  singleton=createConquestSound({contextFactory:()=>new (window.AudioContext||window.webkitAudioContext)(),fetcher:fetch,storage:store,visible:()=>!document.hidden,onState:state=>{
    const root=document.documentElement;
    if(state.state)root.dataset.conquestSound=state.state;
    if(state.lastSound)root.dataset.lastConquestSound=state.lastSound;
    if(state.active!=null)root.dataset.conquestSoundsActive=String(state.active);
    if(state.error)root.dataset.conquestSoundError=state.error;
    document.dispatchEvent(new CustomEvent('conquest:audio-state',{detail:state}));
  }});
  const unlock=()=>void singleton.unlock();
  document.addEventListener('pointerdown',unlock,{passive:true,capture:true});
  document.addEventListener('keydown',unlock,{capture:true});
  document.addEventListener('visibilitychange',()=>document.hidden?singleton.pause():singleton.resume());
  window.addEventListener('pagehide',()=>singleton.pause());window.addEventListener('pageshow',unlock);
  window.addEventListener('storage',e=>{if(e.key===SETTINGS_KEY&&e.newValue)try{singleton.configure(JSON.parse(e.newValue),{persist:false});}catch{}});
  return singleton;
}

export function soundControlsMarkup(musicSelection=false){
  const choices=musicSelection?'<div class="conquest-music-choice" role="group" aria-label="Hintergrundmusik"><button type="button" data-music-choice="klassisch">Regulär</button><button type="button" data-music-choice="fantasy">Fantasy</button><button type="button" data-music-choice="aus">Aus</button></div>':'';
  return '<summary>'+(musicSelection?'Musik':'Ton & Musik')+'</summary><div class="conquest-audio-panel">'+choices+
    '<label><span>Geräusche <output data-audio-value="effects"></output></span><input type="range" min="0" max="100" step="1" data-audio-effects aria-label="Geräuschlautstärke"></label>'+
    '<label><span>Musik <output data-audio-value="music"></output></span><input type="range" min="0" max="100" step="1" data-audio-music aria-label="Musiklautstärke"></label>'+
    '<button type="button" data-audio-toggle>Ton einschalten</button></div>';
}

export function mountSoundControls(host,{musicSelection=false,inline=false,onMusicRequest=()=>{}}={}){
  if(!host||host.querySelector('.conquest-audio-controls'))return;
  if(!document.querySelector('[data-conquest-audio-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./sound.css',import.meta.url);link.dataset.conquestAudioCss='';document.head.append(link);}
  const sound=getConquestSound(),panel=document.createElement('details');panel.className='conquest-audio-controls';panel.open=inline;
  panel.innerHTML=soundControlsMarkup(musicSelection);
  const toggle=panel.querySelector('[data-audio-toggle]');
  const choices=[...panel.querySelectorAll('[data-music-choice]')];
  function sync(){
    const s=sound.settings;
    toggle.textContent=!s.enabled?'Ton einschalten':'Ton ausschalten';toggle.setAttribute('aria-pressed',String(s.enabled));
    panel.querySelector('summary').textContent=s.enabled?(musicSelection?'Musik':'Ton & Musik'):'Ton aus';
    for(const key of ['effects','music']){
      const percent=Math.round(s[key]*100);panel.querySelector(`[data-audio-${key}]`).value=percent;
      panel.querySelector(`[data-audio-value="${key}"]`).textContent=percent+' %';
    }
    for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.musicChoice===s.musicSet));
  }
  const requestMusic=()=>{onMusicRequest();void sound.requestMusic();};
  toggle.addEventListener('click',()=>{if(sound.settings.enabled)sound.configure({enabled:false});else{sound.configure({enabled:true});void sound.unlock();}});
  for(const key of ['effects','music'])panel.querySelector(`[data-audio-${key}]`).addEventListener('input',e=>{
    sound.configure({[key]:Number(e.target.value)/100});if(key==='music')requestMusic();
  });
  for(const button of choices)button.addEventListener('click',()=>{sound.configure({musicSet:button.dataset.musicChoice});requestMusic();});
  document.addEventListener('conquest:audio-state',sync);host.append(panel);sync();void sound.preload();void sound.unlock();
}
