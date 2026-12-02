import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createConquestSound,volumeGain,soundControlsMarkup} from '../../static/conquest/audio/sound.js';
import {MUSIC_TRACKS} from '../../static/conquest/audio/music.js';
import {ASSETS,BATTLE_VARIANTS,BATTLES_BY_SET,cueLayers,claimIntro} from '../../static/conquest/audio/cues.js';
import {createPieceMotion} from './piece-motion.js';

const memory=()=>{const values=new Map();return {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};};
function fixture({deferred=false,store=memory(),fetchOk=true}={}){
  const starts=[],stops=[],requests=[],states=[],gains=[];let visible=true,now=100;
  const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
  const node=()=>({connections:[],connect(target){this.connections.push(target);},disconnect(){},gain:param(),pan:param(),frequency:param()});
  let release;
  const gate=deferred?new Promise(r=>release=r):Promise.resolve();
  const context={state:'suspended',currentTime:0,destination:{},addEventListener(){},
    createGain(){const gain=node();gains.push(gain);return gain;},createStereoPanner:node,createBiquadFilter:node,
    createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};},
    createBufferSource(){return {...node(),playbackRate:param(),start(at,offset){starts.push({source:this,at,offset});},stop(at){stops.push({source:this,at});}};},
    async resume(){this.state='running';},
    async decodeAudioData(){const samples=new Float32Array(4000).fill(.1);return {duration:4,length:4000,sampleRate:1000,numberOfChannels:1,getChannelData:()=>samples};},
  };
  const sound=createConquestSound({contextFactory:()=>context,storage:store,visible:()=>visible,clock:()=>now,onState:s=>states.push(s),fetcher:async url=>{requests.push(String(url));await gate;return {ok:fetchOk,arrayBuffer:async()=>new ArrayBuffer(4)};}});
  return {sound,starts,stops,requests,states,gains,store,context,release:()=>release?.(),hide:()=>{visible=false;sound.pause();},show:()=>{visible=true;},tick:()=>now+=100};
}

test('Battle scenes soften only music, preserve chosen volume, and release after the latest scene or cancellation',async()=>{
  const f=fixture();await f.sound.requestMusic();
  const music=f.starts[0].source,duck=f.gains[3];
  assert.equal(duck.gain.value,1);
  const before=f.sound.settings;
  await f.sound.play('battle');
  const first=f.starts.at(-1).source;
  assert.equal(duck.gain.value,.45);
  assert.deepEqual(f.sound.settings,before);
  f.sound.configure({music:.12});
  assert.equal(f.gains[2].gain.value,.12**2);
  assert.equal(duck.gain.value,.45);
  f.tick();await f.sound.play('battle');
  const second=f.starts.at(-1).source;
  first.onended();
  assert.equal(duck.gain.value,.45,'The end of the replaced scene must not lift the current duck');
  second.onended();
  assert.equal(duck.gain.value,1);
  assert.equal(f.sound.settings.music,.12);
  assert.ok(!f.stops.some(s=>s.source===music),'The music loop continues without a restart');
  f.tick();await f.sound.play('battle');
  f.sound.setSoundSet('chips');
  assert.equal(duck.gain.value,1);
  f.tick();await f.sound.play('battle');f.hide();
  assert.equal(duck.gain.value,1);
});

test('Every audio layer resolves to a local, credited file with the recorded checksum',()=>{
  const base=new URL('../../static/conquest/audio/',import.meta.url),records=JSON.parse(readFileSync(new URL('sources.json',base)));
  for(const file of Object.values(ASSETS)){
    const record=records.find(r=>r.file===file);assert.ok(record,file);assert.match(record.license,/CC0/);
    assert.equal(createHash('sha256').update(readFileSync(new URL(file,base))).digest('hex'),record.sha256,file);
  }
  for(const id of ['door','tavern','lobby-entry','start','wheels','wolves','ogre','battle','move','place','card-draw','card-slide','card-open','card-select','card-trade','button']){
    assert.ok(cueLayers(id).length,id);
    for(const layer of cueLayers(id))assert.ok(ASSETS[layer.asset],id);
  }
  assert.ok(cueLayers('move',{count:7}).some(p=>p.asset==='advanceWolves'));
  assert.ok(cueLayers('move',{count:10}).some(p=>p.asset==='advanceCart'));
});
test('Opening an existing game never replays its start effect; each new game intro is claimed once, including rematches',()=>{
  const store=memory(),config={gameKey:'14:first',game:{phase:'setup'}};
  assert.equal(claimIntro({...config,game:{phase:'attack'}},store),false);
  assert.equal(claimIntro(config,store),true);assert.equal(claimIntro(config,store),false);
  assert.equal(claimIntro({...config,gameKey:'14:rematch'},store),true);
  assert.equal(claimIntro({...config,gameKey:'preview',designPreview:'fantasy-landscape-v1'},store),false);
});

test('Classical war and chips never play fantasy troops; common dice/cards/lobby remain shared',()=>{
  for(const soundSet of ['klassisch','chips']){
    for(const id of ['start','battle','move','place'])for(const count of [1,5,10,17])for(let variant=0;variant<8;variant++){
      const plan=cueLayers(id,{soundSet,count,variant});assert.ok(plan.length);
      for(const p of plan){
        assert.ok(ASSETS[p.asset]);
        assert.ok(!['ogre','ogreB','wolves','intro','advance','advanceWolves','advanceCart','battle','battleB','battleC','battleD','battleE','battleF'].includes(p.asset),`${soundSet}/${id}`);
        if(soundSet==='chips')assert.match(p.asset,/^chip/);
      }
    }
    for(const id of ['lobby-entry','card-draw','card-trade'])assert.deepEqual(cueLayers(id,{soundSet}),cueLayers(id));
  }
  assert.equal(cueLayers('move',{soundSet:'klassisch',count:1})[0].asset,'classicFoot');
  assert.equal(cueLayers('move',{soundSet:'klassisch',count:5})[0].asset,'classicHorse');
  assert.equal(cueLayers('move',{soundSet:'klassisch',count:10})[0].asset,'classicCart');
});

test('Changing the review sound set cancels an in-flight cue, without changing saved volume or another round',async()=>{
  const f=fixture({deferred:true});await f.sound.unlock();
  f.sound.configure({effects:.35});const pending=f.sound.play('move');
  f.sound.setSoundSet('chips');f.release();assert.equal(await pending,false);assert.equal(f.starts.length,0);
  assert.equal(await f.sound.play('move'),true);assert.ok(f.requests.at(-1).endsWith(ASSETS.chipMove));
  assert.equal(f.sound.settings.effects,.35);
  assert.equal(createConquestSound({storage:f.store}).soundSet,'fantasy');
  f.sound.setSoundSet('klassisch');f.tick();await f.sound.play('battle');
  assert.ok(f.requests.at(-1).endsWith(ASSETS[BATTLES_BY_SET.klassisch[0].asset]));
  assert.equal(f.states.at(-1).soundSet,'klassisch');f.sound.stopAll();
});

test('Preloading chips fetches no combat, creature or army recordings',async()=>{
  const f=fixture();f.sound.setSoundSet('chips');await f.sound.preload();
  assert.ok(f.requests.some(url=>url.endsWith('chip-move-v1.ogg')));
  assert.ok(!f.requests.some(url=>/ogre|wolf|battle-scene|troops-|classic-|army-departure/.test(url)));
});
test('Autoplay locking never queues old actions; decoded samples are cached and simultaneous card actions are bounded',async()=>{
  const f=fixture();assert.equal(await f.sound.play('card-draw'),false);assert.equal(f.requests.length,0);
  await f.sound.unlock();assert.equal(f.starts.length,0);
  await f.sound.play('card-draw');await f.sound.play('card-draw');assert.equal(f.starts.length,1);
  f.tick();await f.sound.play('card-draw');assert.equal(f.starts.length,2);assert.equal(f.requests.length,1);f.sound.stopAll();
});
test('Muting during loading cancels a whole sequence and stays muted across instances',async()=>{
  const f=fixture({deferred:true});await f.sound.unlock();const pending=f.sound.play('start');
  f.sound.configure({enabled:false});f.release();assert.equal(await pending,false);assert.equal(f.starts.length,0);
  assert.match(f.store.getItem('conquest:audio:settings:v1'),/"enabled":false/);
  f.sound.configure({enabled:true});assert.equal(f.starts.length,0);f.tick();await f.sound.play('start');assert.ok(f.starts.length>0);
  f.sound.configure({enabled:false});assert.equal(f.states.at(-1).state,'muted');assert.equal(f.states.at(-1).active,0);
});
test('Each dice tray sounds once while rolling and stops independently; a late decode cannot restart settled dice',async()=>{
  const f=fixture();await f.sound.unlock();await f.sound.dice('attack',true);await f.sound.dice('attack',true);await f.sound.dice('defense',true);
  assert.equal(f.starts.length,2);assert.ok(f.starts.every(x=>x.source.loop));
  await f.sound.dice('attack',false);assert.equal(f.states.at(-1).active,1);
  await f.sound.dice('defense',false);assert.equal(f.states.at(-1).active,0);
  const late=fixture({deferred:true});await late.sound.unlock();const pending=late.sound.dice('attack',true);await late.sound.dice('attack',false);late.release();await pending;assert.equal(late.starts.length,0);
});
test('Hidden pages stop their sources and discard incoming effects without replaying on return',async()=>{
  const f=fixture();await f.sound.unlock();await f.sound.play('battle');assert.ok(f.starts.length>0);const played=f.starts.length;f.hide();
  f.tick();assert.equal(await f.sound.play('battle'),false);assert.equal(f.states.at(-1).active,0);
  f.show();await f.sound.unlock();assert.equal(f.starts.length,played);f.tick();await f.sound.play('card-trade');assert.ok(f.starts.length>played);f.sound.stopAll();
});
test('Mastered scenes retain their level and timing; consecutive battles vary and replace only the previous battle',async()=>{
  const f=fixture();await f.sound.unlock();await f.sound.play('battle');
  const first=f.starts[0];assert.equal(first.offset,0);assert.ok(Math.abs(first.source.buffer.getChannelData(0)[0]-.1)<1e-6);
  await f.sound.dice('attack',true);f.tick();await f.sound.play('battle');
  assert.ok(f.requests.some(url=>url.endsWith(ASSETS.battle)));
  assert.ok(f.requests.some(url=>url.endsWith(ASSETS[BATTLE_VARIANTS[1].asset])));
  assert.ok(f.stops.filter(x=>x.source===first.source).length>1);
  assert.equal(f.states.filter(x=>x.active!=null).at(-1).active,2);
  f.sound.stopAll();
});
test('Six complete fight variants include four shorter scenes and cycle without accumulating sources',async()=>{
  const records=JSON.parse(readFileSync(new URL('../../static/conquest/audio/sources.json',import.meta.url)));
  assert.equal(new Set(BATTLE_VARIANTS.map(v=>v.asset)).size,6);
  const durations=BATTLE_VARIANTS.map(v=>{
    const record=records.find(r=>r.file===ASSETS[v.asset]);
    assert.equal(record.duration,v.duration);return record.duration;
  });
  assert.equal(durations.filter(t=>t<2).length,4);
  assert.equal(durations.filter(t=>t<=1.05).length,2);
  const f=fixture();await f.sound.unlock();
  for(let i=0;i<7;i++){
    f.tick();assert.equal(await f.sound.play('battle'),true);
    assert.equal(f.states.filter(s=>s.active!=null).at(-1).active,1);
    assert.equal(f.states.at(-1).variant,i);
  }
  assert.deepEqual(f.requests.map(url=>url.split('/').at(-1)),BATTLE_VARIANTS.map(v=>ASSETS[v.asset]));
  assert.equal(cueLayers('battle',{variant:6})[0].asset,BATTLE_VARIANTS[0].asset);
  assert.equal(f.starts.length,7);f.sound.stopAll();
});
test('Tavern is a two-second one-shot and is never restarted by unlocking, settings or tab return',async()=>{
  const f=fixture();await f.sound.unlock();await f.sound.play('tavern');
  const start=f.starts[0],end=f.stops.find(s=>s.source===start.source);
  assert.equal(start.source.loop,false);assert.equal(start.offset,0);
  assert.ok(Math.abs((end.at-start.at)-2.01)<.001);
  start.source.onended();assert.equal(f.states.at(-1).active,0);
  await f.sound.unlock();f.sound.configure({effects:.4});f.hide();f.show();await f.sound.unlock();
  assert.equal(f.starts.length,1);
  f.tick();await f.sound.play('lobby-entry');assert.equal(f.starts.length,3);
  const room=f.starts[2],roomEnd=f.stops.find(s=>s.source===room.source);
  assert.ok(Math.abs(room.at-f.starts[1].at-.4)<.001);
  assert.ok(Math.abs(roomEnd.at-room.at-2.01)<.001);
  f.sound.stopAll();
});
test('Only two volume levels are exposed and saved; track selection is confined to the lobby',()=>{
  const f=fixture();f.sound.configure({effects:4,music:-1,ambience:.9});
  assert.equal(f.sound.settings.effects,1);assert.equal(f.sound.settings.music,0);assert.equal(f.sound.settings.ambience,undefined);
  f.sound.configure({enabled:false,effects:.4,music:.15,musicSet:'fantasy'});
  const restored=createConquestSound({storage:f.store});assert.deepEqual(restored.settings,{enabled:false,effects:.4,music:.15,musicSet:'fantasy'});
  for(const lobby of [false,true]){
    const html=soundControlsMarkup(lobby);
    assert.equal((html.match(/type="range"/g)||[]).length,2);
    assert.ok(!html.includes('ambience'));
    assert.equal((html.match(/data-music-choice=/g)||[]).length,lobby?3:0);
  }
});

test('Both original music arrangements are local, credited full-length loops',()=>{
  const base=new URL('../../static/conquest/audio/',import.meta.url),records=JSON.parse(readFileSync(new URL('music-sources.json',base)));
  assert.equal(Object.keys(MUSIC_TRACKS).length,2);
  for(const [id,track] of Object.entries(MUSIC_TRACKS)){
    const record=records.find(r=>r.id===id);assert.equal(record.file,track.file);
    const data=readFileSync(new URL(track.file,base));assert.equal(data.subarray(0,4).toString(),'OggS');
    assert.equal(createHash('sha256').update(data).digest('hex'),record.sha256);
    assert.ok(record.duration>=120&&record.duration<180);assert.ok(Math.abs(track.duration-record.duration)<.001);
    assert.match(record.license,/GeneralUser GS License/);assert.match(record.composition,/Original Conquest/);
    assert.ok(record.peak<.5&&record.rms<.1);
  }
});

test('Earlier peaceful music is preserved in the shared collection and is not selected by Conquest',()=>{
  const base=new URL('../../static/audio/musik/',import.meta.url),catalog=JSON.parse(readFileSync(new URL('catalog.json',base)));
  assert.equal(catalog.tracks.length,2);
  const originalHashes={klassisch:'bcda6a5b488c32ab2b907e709d0ff5561eea22d42bc51453188cdc350fd4db8e',fantasy:'e97922792b84f563ac800fff76cfc6ab5a6bf7f96c3d7dd79898c2efd5f477b1'};
  for(const record of catalog.tracks){
    const hash=createHash('sha256').update(readFileSync(new URL(record.file,base))).digest('hex');
    assert.equal(hash,originalHashes[record.id]);assert.equal(hash,record.sha256);
    assert.ok(!Object.values(MUSIC_TRACKS).some(track=>track.file===record.file));
  }
});

test('A remembered track stays silent in the lobby until music is explicitly requested',async()=>{
  const store=memory();store.setItem('conquest:audio:settings:v1',JSON.stringify({curveVersion:2,musicSet:'fantasy',music:.4}));
  const f=fixture({store});await f.sound.unlock();
  f.sound.configure({effects:.5});f.sound.setSoundSet('klassisch');
  f.hide();f.show();await f.sound.unlock();
  assert.equal(f.requests.length,0);assert.equal(f.starts.length,0);
  assert.equal(await f.sound.requestMusic(),true);assert.equal(f.starts.length,1);
  assert.ok(f.requests[0].endsWith(MUSIC_TRACKS.fantasy.file));
  const source=f.starts[0].source;assert.equal(source.loop,true);assert.equal(source.loopStart,0);assert.equal(source.loopEnd,4);
  assert.equal(f.stops.length,0,'A music loop must not use the eight-second dice limit');
  await f.sound.requestMusic();await f.sound.unlock();assert.equal(f.starts.length,1);
  f.sound.stopAll();
});

test('Changing effect themes preserves music; switching music leaves only the selected track running',async()=>{
  const f=fixture();await f.sound.requestMusic();const first=f.starts[0].source;
  f.sound.setSoundSet('chips');f.sound.configure({effects:.2});
  assert.equal(f.stops.length,0);assert.equal(f.starts.length,1);
  f.sound.configure({musicSet:'fantasy'});assert.equal(await f.sound.requestMusic(),true);
  assert.equal(f.starts.length,2);assert.equal(f.stops.length,1);assert.equal(f.stops[0].source,first);
  assert.ok(f.requests.at(-1).endsWith(MUSIC_TRACKS.fantasy.file));
  assert.equal(f.states.filter(s=>s.active!=null).at(-1).active,1);
  f.sound.configure({musicSet:'aus'});assert.equal(await f.sound.requestMusic(),false);
  assert.equal(f.states.filter(s=>s.active!=null).at(-1).active,0);
});

test('Track changes cancel stale loads and concurrent unlocks never duplicate a music source',async()=>{
  const f=fixture({deferred:true});await f.sound.unlock();const first=f.sound.requestMusic();
  await Promise.resolve();assert.equal(f.requests.length,1);
  f.sound.configure({musicSet:'fantasy'});const second=f.sound.requestMusic();const third=f.sound.unlock();
  f.release();await Promise.all([first,second,third]);
  assert.equal(f.starts.length,1);assert.equal(f.requests.length,2);
  assert.equal(f.states.filter(s=>s.musicTrack).at(-1).musicTrack,'fantasy');f.sound.stopAll();
});

test('Mute, zero, off, hiding and stop all cancel music that is still loading',async()=>{
  for(const cancel of [f=>f.sound.configure({enabled:false}),f=>f.sound.configure({music:0}),f=>f.sound.configure({musicSet:'aus'}),f=>f.hide(),f=>f.sound.stopAll()]){
    const f=fixture({deferred:true});await f.sound.unlock();const pending=f.sound.requestMusic();await Promise.resolve();
    cancel(f);f.release();assert.equal(await pending,false);assert.equal(f.starts.length,0);
  }
});

test('Only requested music resumes after mute or tab return; stop all clears that request',async()=>{
  const f=fixture();await f.sound.requestMusic();f.hide();assert.equal(f.stops.length,1);
  f.show();await f.sound.unlock();assert.equal(f.starts.length,2);
  f.sound.configure({enabled:false});await f.sound.unlock();assert.equal(f.starts.length,2);
  f.sound.configure({enabled:true});await f.sound.unlock();assert.equal(f.starts.length,3);
  f.sound.stopAll();f.hide();f.show();await f.sound.unlock();assert.equal(f.starts.length,3);
});

test('Failed music fetch reports failure instead of claiming playback',async()=>{
  const f=fixture({fetchOk:false});assert.equal(await f.sound.requestMusic(),false);
  assert.equal(f.starts.length,0);assert.ok(f.states.some(s=>s.error?.includes('music-klassisch')));
});

test('Quiet volume steps control all effects including voices, independently of music',async()=>{
  const f=fixture();await f.sound.unlock();
  assert.ok(f.gains[0].gain.value<.17);assert.ok(f.gains[0].gain.value*f.gains[1].gain.value<.06);assert.ok(f.gains[2].gain.value<.11);
  f.sound.configure({effects:.01,music:.03});
  assert.deepEqual(f.gains.slice(0,3).map(g=>g.gain.value),[.0001,.36,.0009]);
  assert.ok(f.gains[1].connections.includes(f.gains[0]),'Room voices pass through the effects gain');
  f.sound.configure({effects:0});assert.equal(f.gains[0].gain.value,0);
  assert.equal(volumeGain(0),0);assert.equal(volumeGain(1),1);
  for(let i=1;i<=20;i++)assert.ok(volumeGain(i/100)>volumeGain((i-1)/100));
});

test('Legacy volume is reduced once by twelve dB without unmuting or resetting a zero level',()=>{
  const store=memory();store.setItem('conquest:audio:settings:v1',JSON.stringify({enabled:false,effects:.8,ambience:0}));
  const first=createConquestSound({storage:store});assert.equal(first.settings.enabled,false);
  assert.ok(Math.abs(volumeGain(first.settings.effects)-.8/4)<1e-10);assert.equal(first.settings.ambience,undefined);
  const second=createConquestSound({storage:store});assert.deepEqual(second.settings,first.settings);
  assert.equal(JSON.parse(store.getItem('conquest:audio:settings:v1')).curveVersion,2);
});
test('Battle sound waits for settled dice; snapshots and repeated settlement never replay it',()=>{
  const saved={document:globalThis.document,window:globalThis.window,matchMedia:globalThis.matchMedia};
  const events=new EventTarget(),heard=[];
  globalThis.document=events;globalThis.window=new EventTarget();globalThis.matchMedia=()=>({matches:true});
  events.addEventListener('conquest:piece-sound',e=>heard.push(e.detail.type));
  try{
    const motion=createPieceMotion({dataset:{}},new Map(),{miniatures:{battle(){},transfer(){},reinforce(){}}});
    const initial={board:{a:{owner:'1',armies:4},b:{owner:'2',armies:2}},phase:'attack',sequence:0,battles:[]};
    motion.update(initial);motion.update(initial);assert.deepEqual(heard,[]);
    const battle={sequence:1,from:'a',to:'b',attackerLoss:0,defenderLoss:1};
    const next={...initial,sequence:1,battle,battles:[battle]};motion.update(next);assert.deepEqual(heard,[]);
    events.dispatchEvent(new CustomEvent('conquest:dice-settled',{detail:{sequence:1}}));assert.deepEqual(heard,['battle']);
    motion.update(next);events.dispatchEvent(new CustomEvent('conquest:dice-settled',{detail:{sequence:1}}));assert.deepEqual(heard,['battle']);
    motion.update({...next,board:{a:{owner:'1',armies:3},b:{owner:'2',armies:2},c:{owner:'1',armies:2}}});
  }finally{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
