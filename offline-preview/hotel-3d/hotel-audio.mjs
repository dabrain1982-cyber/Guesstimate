export const createHotelAudio = (()=>{
// Original offline sound design and a small original travel-lounge composition.
// No network, media download, voice recording or game-state mutation is required.
const AUDIO_PREF_KEY='hotel3d.audio.v1';
const AUDIO_RATE=22050;
const bounded=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const frequency=n=>440*2**((n-69)/12);
function random(seed=371){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296*2-1;};}
function fade(t,d,attack=.006,release=.035){return bounded(t/attack)*bounded((d-t)/release);}
function pcm(seconds,rate=AUDIO_RATE){return new Float32Array(Math.ceil(seconds*rate));}
function addNote(out,rate,start,duration,note,level,kind='piano') {
  const f=frequency(note),begin=Math.max(0,Math.round(start*rate)),count=Math.min(out.length-begin,Math.ceil(duration*rate)),noise=random(note*613+begin);
  for(let i=0;i<count;i++){
    const t=i/rate,w=2*Math.PI*f*t;let s;
    if(kind==='bass')s=(Math.sin(w)+.23*Math.sin(w*2)+.08*Math.sin(w*3))*Math.exp(-t*5.5);
    else if(kind==='vibes')s=(Math.sin(w+Math.sin(t*29)*.004)+.07*Math.sin(w*2.01)*Math.exp(-t*4))*Math.exp(-t*2.0);
    else s=(Math.sin(w)*Math.exp(-t*1.8)+.18*Math.sin(w*2.002)*Math.exp(-t*3.6)+.025*Math.sin(w*3.997)*Math.exp(-t*6)+noise()*.006*Math.exp(-t*65));
    out[begin+i]+=s*level*fade(t,duration,.005,.045);
  }
}
function addNoise(out,rate,start,duration,level,seed=12,tone='brush') {
  const r=random(seed),begin=Math.round(start*rate),count=Math.min(out.length-begin,Math.ceil(duration*rate));let low=0,previous=0;
  for(let i=0;i<count;i++){
    const t=i/rate,n=r();low+=.11*(n-low);const high=n-previous;previous=n;
    const s=tone==='paper'?low*.70+high*.12:tone==='low'?low:high*.4;
    out[begin+i]+=s*level*Math.exp(-t*(tone==='paper'?5:22))*fade(t,duration,.003,.025);
  }
}
function finishPCM(data,ceiling=.50,rate=AUDIO_RATE){
  // Four gentle low-pass stages are baked into every source, including previews.
  // The output graph adds two further low-pass filters before the speakers.
  const alpha=1-Math.exp(-2*Math.PI*1000/rate);let a=0,b=0,c=0,d=0,peak=0;
  for(let i=0;i<data.length;i++){a+=alpha*(data[i]-a);b+=alpha*(a-b);c+=alpha*(b-c);d+=alpha*(c-d);data[i]=d;peak=Math.max(peak,Math.abs(d));}
  if(peak>ceiling)for(let i=0;i<data.length;i++)data[i]*=ceiling/peak;
  const tail=Math.min(Math.round(rate*.012),data.length);for(let i=0;i<tail;i++)data[data.length-1-i]*=i/tail;
  return data;
}

function createEffect(name,rate=AUDIO_RATE) {
  const durations={dice:.66,paper:.65,bell:1.1,purchase:.72,bank:.65,build:.78,denied:.48,arrival:.33,click:.08,save:.32,winner:1.85};
  const d=durations[name];if(!d)throw new Error('Unknown sound '+name);const out=pcm(d,rate);
  if(name==='dice')for(let k=0;k<10;k++){
    const t=.014+k*.045+(k%3)*.005;addNoise(out,rate,t,.095,.40-k*.022,41+k,'paper');
    addNote(out,rate,t,.09,55+(k*7)%12,.095-k*.005,'piano');
  }
  if(name==='paper')for(let k=0;k<5;k++)addNoise(out,rate,k*.10,.22,.50,200+k,'paper');
  if(name==='bell'){addNote(out,rate,.01,1.05,64,.22,'vibes');addNote(out,rate,.16,.90,67,.13,'vibes');}
  if(name==='purchase'||name==='bank')for(const [i,n] of (name==='purchase'?[60,64,67]:[57,64]).entries())addNote(out,rate,.025+i*.115,.40,n,.16,'vibes');
  if(name==='build'){addNoise(out,rate,.01,.15,.70,90,'low');for(const n of [60,64,67])addNote(out,rate,.12,.60,n,.13,'piano');}
  if(name==='denied'){addNoise(out,rate,.01,.17,.32,89,'paper');addNote(out,rate,.025,.21,55,.20,'bass');addNote(out,rate,.18,.24,52,.16,'bass');}
  if(name==='arrival')addNoise(out,rate,.02,.28,.34,99,'paper');
  if(name==='click')addNoise(out,rate,.004,.060,.17,92,'paper');
  if(name==='save'){addNoise(out,rate,.01,.14,.20,24,'paper');addNote(out,rate,.04,.24,60,.09,'vibes');}
  if(name==='winner')for(const [i,n] of [60,64,67,72,71,67,72].entries())addNote(out,rate,.03+i*.16,Math.min(.88,d-i*.16-.03),n,.19,'vibes');
  return finishPCM(out,.50,rate);
}

// 16 bars, 88 BPM, original melody over a relaxed major-seventh progression.
// The generator yields after each bar so preparing music does not freeze the game.
function* composeTravelMusic(rate=AUDIO_RATE) {
  const beat=60/88,bars=16,duration=bars*4*beat,out=pcm(duration,rate);
  const chords=[[48,55,59,64],[45,52,55,60],[50,57,60,65],[43,53,57,62],[48,55,59,64],[41,52,57,60],[50,57,60,64],[43,53,57,59]];
  const melody=[[[.5,76,1],[2,79,.75],[3.25,83,.6]],[[0,81,.85],[1.5,79,.65],[2.75,76,.8]],[[.5,77,.9],[2,81,.7],[3.25,84,.6]],[[0,83,.8],[1.5,81,.55],[2.5,79,1]],[[.5,76,.8],[1.75,74,.65],[3,72,.85]],[[0,76,.8],[1.5,79,.9],[3,81,.7]],[[.5,77,.8],[2,76,.7],[3.25,74,.5]],[[0,71,.8],[1.5,74,.6],[2.5,72,1.2]]];
  for(let bar=0;bar<bars;bar++){
    const c=chords[bar%8],start=bar*4*beat,human=(bar%3-1)*.005;
    for(const [k,n] of c.entries())for(const [b,g] of [[0,.105],[1.5,.065],[3,.074]])addNote(out,rate,start+b*beat+k*.006+human,.88*beat,n,g,'piano');
    addNote(out,rate,start,.72*beat,c[0]-12,.27,'bass');addNote(out,rate,start+2*beat,.68*beat,c[0]-5,.21,'bass');
    if(bar%4!==3||bar>=8)for(const [b,n,len] of melody[bar%8])addNote(out,rate,start+b*beat,len*beat,n-12,bar>=8?.080:.095,'vibes');
    for(let b=0;b<4;b++){
      addNoise(out,rate,start+(b+.01)*beat,.13,.048,bar*17+b,'brush');
      if(b%2)addNoise(out,rate,start+(b+.02)*beat,.21,.090,bar*31+b,'paper');
      addNoise(out,rate,start+(b+.55)*beat,.07,.025,bar*11+b,'brush');
    }
    yield {bar:bar+1,total:bars,progress:(bar+1)/bars};
  }
  finishPCM(out,.50,rate);
  for(let i=0;i<Math.min(rate*.03,out.length/2);i++){const a=i/(rate*.03);out[i]*=a;out[out.length-1-i]*=a;}
  return {samples:out,duration,rate,bars,bpm:88,title:'Postkarte vom Grandhotel'};
}

function createLoop(name,rate=AUDIO_RATE) {
  const data=pcm(name==='engine'?1:4,rate),rnd=random(name==='sea'?907:112);let low=0,high=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    if(name==='engine'){
      const w=2*Math.PI*44*t+.07*Math.sin(2*Math.PI*3*t);
      data[i]=.54*Math.sin(w)+.22*Math.sin(w*2)+.11*Math.sin(w*3)+.045*Math.sin(w*5);
    }else{
      const n=rnd();low+=.035*(n-low);high+=.22*(n-high);
      const swell=name==='sea'?.6+.4*Math.sin(2*Math.PI*t/4)**2:1;
      data[i]=(name==='sea'?low*3:high-low)*swell*fade(t,4,.10,.10);
    }
  }
  return finishPCM(data,.50,rate);
}

function readAudioPreferences(storage) {
  const defaults={enabled:false,music:true,effects:.30,musicVolume:.12};
  try{
    const p=JSON.parse(storage?.getItem(AUDIO_PREF_KEY)??'null');if(!p||typeof p!=='object')return defaults;
    return {enabled:p.enabled===true,music:p.music!==false,effects:Number.isFinite(p.effects)?bounded(p.effects):defaults.effects,musicVolume:Number.isFinite(p.musicVolume)?bounded(p.musicVolume):defaults.musicVolume};
  }catch{return defaults;}
}

function createHotelAudio({document:doc,canvas,disabled=false}) {
  const el=id=>doc.getElementById(id),win=doc.defaultView;
  let storage;try{storage=win.localStorage;}catch{}
  const preferences=readAudioPreferences(storage),state={revision:51,profile:'warm-soft',trebleLimitHz:1200,context:null,enabled:preferences.enabled,building:false,musicReady:false,voices:0,effectsPlayed:0,lastEffect:'',engine:0,rms:0,unavailable:false};
  let context,master,fx,music,drive,ambience,analyser,musicBuffer,musicSource,engineSource,engineGain,windGain,seaGain,previous=null,lastTick=-1,musicTask=null,version=0,suspendTimer;
  const buffers=new Map(),active=new Set();
  function store(){try{storage?.setItem(AUDIO_PREF_KEY,JSON.stringify(preferences));}catch{}}
  function publish(){
    const running=context?.state==='running'&&preferences.enabled&&!doc.hidden;
    if(!running){state.rms=0;state.engine=0;}
    if(el('sound-toggle')){
      el('sound-toggle').setAttribute('aria-pressed',String(preferences.enabled));
      el('sound-toggle').setAttribute('aria-label',state.unavailable?'Ton nicht verfügbar':running?'Ton ausschalten':preferences.enabled?'Ton fortsetzen':'Ton einschalten');
      const label=state.unavailable?'Kein Ton':running?'Ton an':preferences.enabled?'Ton starten':'Ton aus';if(el('sound-toggle-label').textContent!==label)el('sound-toggle-label').textContent=label;
    }
    const status=state.unavailable?'Ton ist in diesem Browser nicht verfügbar.':!preferences.enabled?'Musik und Geräusche sind ausgeschaltet.':state.building?'Reisemusik wird vorbereitet …':running?(preferences.music?'Geräusche und Reisemusik sind an.':'Geräusche an · Musik ausgeschaltet.'):'Ton ist bereit. Klicke im Spiel, um ihn fortzusetzen.';
    if(el('sound-status')&&el('sound-status').textContent!==status)el('sound-status').textContent=status;
    state.context=context?.state??'not-started';state.enabled=preferences.enabled;
    if(canvas){canvas.dataset.audioRevision='51';canvas.dataset.audioState=state.context;canvas.dataset.audioEnabled=String(preferences.enabled);canvas.dataset.audioMetrics=JSON.stringify(state);}
  }
  function fail(){state.unavailable=true;preferences.enabled=false;try{context?.suspend();}catch{}publish();}
  function buffer(key,make){
    if(!buffers.has(key)){const samples=make(),b=context.createBuffer(1,samples.length,AUDIO_RATE);b.copyToChannel(samples,0);buffers.set(key,b);}return buffers.get(key);
  }
  function startLoop(name,node,gain){
    const source=context.createBufferSource();source.buffer=buffer('loop:'+name,()=>createLoop(name));source.loop=true;
    const volume=context.createGain();volume.gain.value=gain;source.connect(volume).connect(node);source.start();return {source,volume};
  }
  function initialize(){
    if(context)return;
    const Constructor=win.AudioContext??win.webkitAudioContext;if(!Constructor)throw new Error('audio unavailable');
    context=new Constructor({latencyHint:'interactive'});state.context=context.state;
    master=context.createGain();master.gain.value=.55;
    const compressor=context.createDynamicsCompressor();compressor.threshold.value=-10;compressor.knee.value=5;compressor.ratio.value=12;compressor.attack.value=.004;compressor.release.value=.18;
    const softTop=context.createBiquadFilter(),softTop2=context.createBiquadFilter();
    // Web Audio lowpass Q is in dB: -6.02 dB gives Q=0.5, without a resonant peak.
    for(const filter of [softTop,softTop2]){filter.type='lowpass';filter.frequency.value=1200;filter.Q.value=-6.0206;}
    analyser=context.createAnalyser();analyser.fftSize=256;master.connect(softTop).connect(softTop2).connect(compressor).connect(analyser).connect(context.destination);
    fx=context.createGain();music=context.createGain();drive=context.createGain();ambience=context.createGain();
    fx.connect(master);drive.connect(fx);ambience.connect(fx);music.connect(master);
    const delay=context.createDelay(.15),wet=context.createGain(),feedback=context.createGain();delay.delayTime.value=.091;wet.gain.value=.14;feedback.gain.value=.17;
    music.connect(delay);delay.connect(wet).connect(master);delay.connect(feedback).connect(delay);
    const engine=startLoop('engine',drive,0);engineSource=engine.source;engineGain=engine.volume;
    windGain=startLoop('wind',drive,0).volume;seaGain=startLoop('sea',ambience,0).volume;
    context.addEventListener('statechange',publish);volumes();
  }
  function volumes(){if(!context)return;const t=context.currentTime;fx.gain.setTargetAtTime(preferences.effects*.38,t,.04);music.gain.setTargetAtTime(preferences.music?preferences.musicVolume*.28:0,t,.08);}
  async function prepareMusic(){
    if(musicBuffer||musicTask||!preferences.music)return musicTask;
    state.building=true;publish();
    musicTask=(async()=>{
      const composer=composeTravelMusic();let next=composer.next();
      while(!next.done){await new Promise(resolve=>win.requestAnimationFrame(resolve));next=composer.next();}
      const piece=next.value;musicBuffer=context.createBuffer(1,piece.samples.length,AUDIO_RATE);musicBuffer.copyToChannel(piece.samples,0);
      state.musicReady=true;state.building=false;state.musicTitle=piece.title;state.musicSeconds=piece.duration;
      if(preferences.enabled&&!doc.hidden)startMusic();publish();
    })().catch(()=>{state.building=false;preferences.music=false;publish();}).finally(()=>{musicTask=null;});
    return musicTask;
  }
  function startMusic(){if(musicSource||!musicBuffer||!preferences.music)return;musicSource=context.createBufferSource();musicSource.buffer=musicBuffer;musicSource.loop=true;musicSource.connect(music);musicSource.start();}
  async function prime(){
    if(disabled||!preferences.enabled||doc.hidden||state.unavailable)return;
    try{clearTimeout(suspendTimer);initialize();await context.resume();master.gain.setTargetAtTime(.55,context.currentTime,.035);volumes();startMusic();void prepareMusic();publish();}catch{fail();}
  }
  function play(name,gain=.42,delay=0){
    if(!context||context.state!=='running'||!preferences.enabled||doc.hidden||state.unavailable)return;
    try{
      const source=context.createBufferSource(),volume=context.createGain();source.buffer=buffer('fx:'+name,()=>createEffect(name));volume.gain.value=gain;source.connect(volume).connect(fx);
      active.add(source);source.onended=()=>{active.delete(source);source.disconnect();volume.disconnect();};source.start(context.currentTime+delay);
      state.effectsPlayed++;state.lastEffect=name;state.voices=active.size;publish();
    }catch{fail();}
  }
  function reset(){previous=null;}
  function update(input){
    if(disabled)return;
    const events=previous&&input.entered&&!input.silent;
    if(events){
      if(input.rolling&&!previous.rolling)play('dice',.44);
      if(input.phase==='reception'&&previous.phase!=='reception')play('bell',.38);
      if(input.phase==='gameover'&&previous.phase!=='gameover')play('winner',.44);
      if(previous.moving&&!input.moving&&!input.paused)play('arrival',.20);
      if(input.buildKey&&input.buildKey!==previous.buildKey)play(input.buildSuccess?'build':'denied',.36);
      if(input.ledgerLength>previous.ledgerLength&&input.ledgerLength-previous.ledgerLength<6){
        const eventSounds={purchase:'purchase',takeover:'purchase',bank:'bank',build:'build',facilities:'build',bay:'build',stay:'purchase',auction:'purchase'};
        const name=eventSounds[input.ledgerKind];if(name&&!(input.ledgerKind==='build'&&input.buildKey))play(name,.34);
      }
    }
    previous={...input};
    if(!context||context.state!=='running'||!preferences.enabled)return;
    if(input.now-lastTick<50)return;lastTick=input.now;
    try{
      const t=context.currentTime,driving=input.entered&&input.moving&&!input.paused&&!doc.hidden,speed=bounded(input.speed,0,100),remote=input.active===1?.72:1;
      const level=driving?(.045+speed*.00075)*remote:0;engineGain.gain.setTargetAtTime(level,t,.12);engineSource.playbackRate.setTargetAtTime(.66+speed/77,t,.15);
      windGain.gain.setTargetAtTime(driving?speed*.00125:0,t,.18);
      seaGain.gain.setTargetAtTime(input.entered&&!input.paused&&input.coast&&!doc.hidden?.065:0,t,.28);
      music.gain.setTargetAtTime(preferences.music?preferences.musicVolume*.28*(input.paused?.38:input.phase==='reception'?.55:1):0,t,.20);
      state.engine=level;state.musicGain=preferences.music?preferences.musicVolume:0;state.voices=active.size;
      const wave=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(wave);state.rms=Math.sqrt(wave.reduce((a,v)=>a+v*v,0)/wave.length);publish();
    }catch{fail();}
  }
  if(disabled){el('sound-toggle')?.setAttribute('hidden','');el('sound-options')?.setAttribute('hidden','');return {prime:()=>{},play:()=>{},reset,update:()=>{}};}
  el('sound-toggle')?.addEventListener('click',async()=>{
    if(preferences.enabled&&context?.state!=='running'){await prime();return;}
    preferences.enabled=!preferences.enabled;store();
    if(preferences.enabled){await prime();}else if(context){const token=++version;master.gain.setTargetAtTime(0,context.currentTime,.025);suspendTimer=win.setTimeout(()=>{if(token===version&&!preferences.enabled)void context.suspend();},100);}
    publish();
  });
  if(el('sound-music'))el('sound-music').checked=preferences.music;
  for(const [id,key] of [['sound-effects','effects'],['sound-volume','musicVolume']])if(el(id)){
    el(id).value=String(Math.round(preferences[key]*100));el(id+'-value').textContent=el(id).value+' %';
    el(id).addEventListener('input',()=>{preferences[key]=bounded(Number(el(id).value)/100);el(id+'-value').textContent=el(id).value+' %';store();volumes();publish();});
  }
  el('sound-music')?.addEventListener('change',()=>{preferences.music=el('sound-music').checked;store();volumes();if(preferences.music&&preferences.enabled){void prime();void prepareMusic();}publish();});
  el('sound-test')?.addEventListener('click',async()=>{
    preferences.enabled=true;store();await prime();play('dice',.40);play('paper',.34,.8);play('bell',.30,1.6);play('purchase',.30,2.6);play('build',.30,3.5);
  });
  el('sound-options')?.addEventListener('keydown',event=>event.stopPropagation());
  el('sound-toggle')?.addEventListener('keydown',event=>event.stopPropagation());
  for(const type of ['pointerdown','keydown'])doc.addEventListener(type,event=>{if(event.target.closest?.('#sound-toggle'))return;if(preferences.enabled&&context?.state!=='running')void prime();},{capture:true,passive:true});
  doc.addEventListener('visibilitychange',()=>{if(context&&doc.hidden){engineGain.gain.value=0;windGain.gain.value=0;seaGain.gain.value=0;void context.suspend().catch(()=>{});}else if(context&&preferences.enabled)void prime();publish();});
  doc.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled||button.id.startsWith('sound-'))return;
    if(button.id==='roll-nights')play('dice',.35);
    else if(!['roll','declare-build','save-now'].includes(button.id))play('click',.22);
  },true);
  publish();return {prime,play,reset,update};
}

return createHotelAudio;
})();

