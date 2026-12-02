const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require('node:path').join(__dirname, '../static/lobby.js'), 'utf8');

function roomFixture({host = true, fail = false, gone = false, colors = false} = {}) {
  const listeners = {},colorListeners={};
  const timers = new Map(),requests = [],navigation=[],submitted=[];
  const palette = ['#ffe05a', '#ad3935', '#326fa5', '#57934b', '#8a5ba2', '#c65b18'];
  const colorNames = ['Gold', 'Rot', 'Blau', 'Grün', 'Violett', 'Orange'];
  const radios = [],seats = new Map(),mine=host?'1':'2';
  const server = {status:'waiting',revision:1,host_user_id:1,
    members:colors?palette.map((color,i)=>({id:i<2?i+1:'bot-'+(i-1),name:`Spieler ${i+1}`,seat:i+1,color,army_name:colorNames[i]})):[{id:1}],name:'Runde'};
  for(const member of colors?server.members:[]){
    const label={textContent:`${member.seat} · ${member.name}`},properties=new Map();
    seats.set(String(member.id),{style:{setProperty:(key,value)=>properties.set(key,value)},properties,
      hasAttribute:key=>key==='data-lobby-colored-name',querySelector:()=>label,label});
  }
  if(colors)for(let color=0;color<6;color++){
    const wrapper={title:''},input={name:'own_color',value:String(color),_checked:color===Number(mine)-1,
      dataset:{colorName:colorNames[color],color:palette[color],colorInk:color?'#fff8e1':'#24190b'},
      setAttribute(key,value){this[key]=value;},closest:()=>wrapper};
    Object.defineProperty(input,'checked',{get(){return this._checked;},set(value){if(value)for(const other of radios)other._checked=false;this._checked=value;}});
    radios.push(input);
  }
  const hint={textContent:''},colorHint={textContent:''},title={textContent:'Runde'};
  const colorForm={dataset:{settingsUrl:'/color',colorMember:mine},querySelector:()=>colorHint,querySelectorAll:()=>radios,
    addEventListener:(name,callback)=>{colorListeners[name]=callback;}};
  const form={value:'alt',dataset:{settingsUrl:'/settings'},querySelector:()=>hint,
    addEventListener:(name,callback)=>{listeners[name]=callback;},requestSubmit:button=>submitted.push(button)};
  const room={dataset:{statusUrl:'/status',overviewUrl:'/overview',lobbyState:'waiting',lobbyHost:'1',
    memberCount:String(server.members.length),memberSignature:server.members.map(m=>m.id).join(','),revision:'1',lobbyName:'Runde'},
    querySelector:selector=>selector==='[data-lobby-settings]'?(host?form:null):selector==='[data-conquest-color]'?(colors?colorForm:null):
      selector==='[data-lobby-title]'?title:selector.includes('[data-lobby-member=')?seats.get(selector.match(/data-lobby-member="([^"]+)"/)[1]):{textContent:'conquest'}};
  let sequence=0;
  vm.runInNewContext(source,{document:{querySelector:()=>room},
    FormData:class{constructor(current){this.value=current===colorForm?{own_color:radios.find(r=>r.checked).value}:current.value;}set(key,value){this[key]=value;}},
    window:{location:{assign:url=>navigation.push(url),reload:()=>navigation.push('reload')}},
    setTimeout:callback=>{timers.set(++sequence,callback);return sequence;},clearTimeout:id=>timers.delete(id),
    fetch:async(url,options)=>{
      if(url==='/bot-add'||url==='/bot-remove'){requests.push({url,bot_id:options.body.bot_id});return {ok:true,json:async()=>({redirect:'/room'})};}
      if(url==='/settings'||url==='/color'){
        requests.push(options.body.value);if(fail)return {ok:false};
        if(url==='/color'){
          const chosen=Number(options.body.value.own_color),player=server.members.find(m=>String(m.id)===mine);
          const other=server.members.find(m=>m.color===palette[chosen]&&m!==player);
          if(other&&!String(other.id).startsWith('bot-'))return {ok:false,json:async()=>({error:'Farbe bereits belegt.'})};
          if(other)other.color=player.color;
          player.color=palette[chosen];
        }
        server.revision++;
      }
      return {ok:!gone,status:gone?410:200,json:async()=>({...server})};
    }});
  return {form,listeners,colorListeners,timers,requests,submitted,navigation,hint,colorHint,radios,seats,mine,server,
    allowSave:()=>{fail=false;}};
}

test('rapid edits and start drain snapshots in order and retain the developer submitter', async () => {
  const fixture = roomFixture();
  fixture.form.value = 'erste Einstellung';
  fixture.listeners.change();
  fixture.form.value = 'zweite Einstellung';
  fixture.listeners.change();
  fixture.form.value = 'letzte Eingabe vor Start';
  const button = {name: 'developer_test', value: '1'};
  const start = fixture.listeners.submit({preventDefault() {}, submitter: button});
  assert.equal(fixture.submitted.length, 0);
  await start;
  assert.deepEqual(fixture.requests, ['erste Einstellung', 'zweite Einstellung', 'letzte Eingabe vor Start']);
  assert.deepEqual(fixture.submitted, [button]);
  assert.equal(fixture.hint.textContent, 'Gespeichert.');
});

test('adding or removing a bot saves pending lobby choices first and reloads without starting the game',async()=>{
  for(const action of ['add','remove']){
    const f=roomFixture();f.form.value='Selber würfeln';
    f.listeners.change();
    const button={hasAttribute:key=>key==='data-lobby-seat-action',formAction:'/bot-'+action,
      name:action==='remove'?'bot_id':'',value:'bot-3'};
    await f.listeners.submit({preventDefault(){},submitter:button});
    assert.deepEqual(f.requests.slice(0,2),['Selber würfeln','Selber würfeln']);
    assert.equal(f.requests[2].url,'/bot-'+action);
    assert.equal(f.requests[2].bot_id,action==='remove'?'bot-3':undefined);
    assert.deepEqual(f.submitted,[]);
    assert.deepEqual(f.navigation,['reload']);
  }
});

test('one personal strip works for host and guests, queues rapid choices and updates automatic bot colors',async()=>{
  for(const host of [true,false]){
    const f=roomFixture({colors:true,host});
    const choose=color=>{const input=f.radios[color];input.checked=true;return f.colorListeners.change({target:input});};
    await Promise.all([choose(2),choose(4)]);
    assert.deepEqual(f.requests,[{own_color:'2'},{own_color:'4'}]);
    assert.equal(f.seats.get(f.mine).properties.get('--lobby-seat-color'),'#8a5ba2');
    assert.equal(f.radios.find(r=>r.checked).value,'4');
    assert.equal(f.colorHint.textContent,'Gespeichert.');
    const other=host?1:0;
    assert.equal(f.radios[other].disabled,true);
    assert.match(f.radios[other]['aria-label'],/belegt von/);
    assert.equal(new Set(f.server.members.map(m=>m.color)).size,6);
    assert.deepEqual(f.navigation,[]);
    await choose(other);
    assert.match(f.colorHint.textContent,/bereits belegt/);
    assert.equal(f.radios.find(r=>r.checked).value,'4','A rejected choice restores the actual own color');
  }
});

test('a failed save preserves the form, blocks start and can be retried', async () => {
  const fixture = roomFixture({fail: true});
  const event = {preventDefault() {}, submitter: {name: 'start'}};
  fixture.form.value = 'bleibt erhalten';
  await fixture.listeners.submit(event);
  assert.equal(fixture.submitted.length, 0);
  assert.match(fixture.hint.textContent, /fehlgeschlagen/);
  assert.equal(fixture.form.value, 'bleibt erhalten');
  fixture.allowSave();
  await fixture.listeners.submit(event);
  assert.equal(fixture.submitted.length, 1);
});

test('a guest leaves an unavailable lobby for the overview without a reload loop', async () => {
  const fixture = roomFixture({host: false, gone: true});
  await [...fixture.timers.values()][0]();
  assert.deepEqual(fixture.navigation, ['/overview']);
});
