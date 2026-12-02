const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const audioPath=path.join(__dirname,'../static/conquest/audio');
const script=file=>readFileSync(path.join(audioPath,file),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/export /g,'');

function audio(){
  return {settings:{enabled:true,effects:.4,music:.32,musicSet:'klassisch'},requests:0,
    configure(change){Object.assign(this.settings,change);},requestMusic(){this.requests++;},
    unlock(){},preload(){},setSoundSet(){},onReady(){},stopAll(){}};
}
function lobby({navigation='navigate',store=new Map()}={}){
  const sound=audio(),mounts=[];
  const room={dataset:{statusUrl:'/room/1/status',lobbyState:'waiting'},querySelector:()=>({})};
  const scope={getConquestSound:()=>sound,mountSoundControls:(host,options)=>mounts.push({host,options}),
    claimIntro:()=>false,performance:{getEntriesByType:()=>[{type:navigation}]},
    sessionStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)},
    document:{addEventListener(){},querySelector:()=>({})}};
  vm.createContext(scope);vm.runInContext(script('scene-sound.js'),scope);
  return {sound,store,mounts,start:()=>scope.bindLobbySound(room),table:()=>scope.bindTableSound({})};
}

test('Lobby entry and untouched reload never start music, even with an old selection',()=>{
  const saved=new Map([['conquest:lobby-music:/room/1/status','1']]);
  const f=lobby({store:saved});f.start();
  assert.equal(f.sound.requests,0);
  assert.equal(f.mounts[0].options.musicSelection,true);
  assert.equal(f.mounts[0].options.inline,true);
  const reload=lobby({navigation:'reload',store:saved});reload.start();
  assert.equal(reload.sound.requests,0);
});

test('An explicit lobby preview survives bot reloads; a fresh lobby visit remains silent',()=>{
  const f=lobby();f.start();f.mounts[0].options.onMusicRequest();
  const reload=lobby({navigation:'reload',store:f.store});reload.start();
  assert.equal(reload.sound.requests,1);
  const fresh=lobby({store:f.store});fresh.start();assert.equal(fresh.sound.requests,0);
  const table=lobby();table.table();
  assert.equal(table.sound.requests,1,'The game requests its preset music');
  assert.equal(table.mounts[0].options,undefined,'The table uses volume controls without track selection');
});

test('Actual music controls start on a track click or music adjustment, never on effects or mount',()=>{
  const sound=audio(),panels=[];
  const node=dataset=>({dataset,listeners:{},attributes:{},addEventListener(type,fn){this.listeners[type]=fn;},setAttribute(key,value){this.attributes[key]=value;}});
  const document={querySelector:()=>({}),addEventListener(){},createElement(){
    const nodes=new Map(['summary','[data-audio-toggle]','[data-audio-effects]','[data-audio-music]',
      '[data-audio-value="effects"]','[data-audio-value="music"]'].map(key=>[key,node({})]));
    const choices=['klassisch','fantasy','aus'].map(musicChoice=>node({musicChoice}));
    const panel={nodes,choices,innerHTML:'',querySelector:key=>nodes.get(key),querySelectorAll(){return this.innerHTML.includes('data-music-choice')?choices:[];}};
    panels.push(panel);return panel;
  }};
  const scope={document,providedSound:sound};vm.createContext(scope);
  vm.runInContext(script('sound.js').replace('let singleton;','let singleton=providedSound;').replaceAll('import.meta.url',"'file:///test/audio/sound.js'"),scope);
  let previews=0;
  const host={querySelector:()=>null,append(){}};
  scope.mountSoundControls(host,{musicSelection:true,inline:true,onMusicRequest:()=>previews++});
  const panel=panels[0];
  assert.equal(sound.requests,0);
  panel.nodes.get('[data-audio-effects]').listeners.input({target:{value:'12'}});
  assert.equal(sound.requests,0);assert.equal(sound.settings.effects,.12);
  panel.choices[0].listeners.click();
  assert.equal(sound.requests,1,'Clicking the already preset track also previews it');
  panel.choices[1].listeners.click();
  assert.equal(sound.settings.musicSet,'fantasy');assert.equal(sound.requests,2);
  panel.nodes.get('[data-audio-music]').listeners.input({target:{value:'8'}});
  assert.equal(sound.settings.music,.08);assert.equal(sound.requests,3);assert.equal(previews,3);
  scope.mountSoundControls(host);
  assert.equal(panels[1].querySelectorAll().length,0);
  assert.equal((panels[1].innerHTML.match(/type="range"/g)||[]).length,2);
});
