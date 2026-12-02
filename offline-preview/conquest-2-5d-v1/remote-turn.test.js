import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemoteTurn } from './remote-turn.js';

function session(status = 'completed', options = {}) {
  const saved = Object.fromEntries(['fetch', 'window', 'document', 'setTimeout', 'clearTimeout'].map(key => [key, globalThis[key]]));
  const timers = [];
  const destinations = [];
  const requests = [];
  const replies = [];
  globalThis.window = { location: { assign: url => destinations.push(url) }, addEventListener() {} };
  globalThis.document = { querySelector: () => ({ textContent: '' }) };
  globalThis.setTimeout = callback => { timers.push(callback); return callback; };
  globalThis.clearTimeout = id => { const i=timers.indexOf(id); if(i>=0)timers.splice(i,1); };
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    const result = replies.shift();
    assert.ok(result, 'An unexpected request was sent');
    return { ok: result.ok !== false, json: async () => result };
  };
  const game = {
    winner: status === 'completed' ? { name: 'Gewinner' } : null,
    lobby: { is_host: true, leave_url: '/leave', rematch_url: '/again' },
  };
  const turn = createRemoteTurn({ game, revision: 10, statusUrl: '/status', csrfToken: 'csrf', backUrl: '/room', overviewUrl: '/overview', ...options }, { territories: [] });
  return { turn, timers, destinations, requests, replies, dispose() {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  } };
}

test('A completed table keeps watching and follows the host back into the same room', async () => {
  const f = session();
  try {
    assert.equal(f.timers.length, 1);
    f.replies.push({ status: 'waiting', revision: 11 });
    await f.timers.shift()();
    assert.deepEqual(f.destinations, ['/room']);
    assert.equal(f.timers.length, 0);
  } finally { f.dispose(); }
});

test('Closing the lobby redirects another playing viewer to the overview', async () => {
  const f = session('playing');
  try {
    f.replies.push({ status: 'closed', revision: 11 });
    await f.timers.shift()();
    assert.deepEqual(f.destinations, ['/overview']);
    assert.equal(f.timers.length, 0);
  } finally { f.dispose(); }
});

test('A local computer turn posts one revision-checked bot step and accepts the reply', async () => {
  const f = session('playing', { botUrl: '/bot' });
  try {
    f.replies.push({ status: 'playing', revision: 10, game: { bot_turn: true, armies: [] } });
    f.replies.push({ status: 'playing', revision: 11, game: { bot_turn: false, can_act: true, armies: [] } });
    await f.timers.shift()();
    assert.deepEqual(f.requests.map(r => r.url), ['/status', '/bot']);
    assert.equal(f.requests[1].options.method, 'POST');
    assert.equal(f.requests[1].options.body.get('revision'), '10');
    assert.equal(f.requests[1].options.body.get('csrf_token'), 'csrf');
    assert.equal(f.turn.canAct, true);
  } finally { f.dispose(); }
});

test('The local computer controller leaves a human turn untouched', async () => {
  const f = session('playing', { botUrl: '/bot' });
  try {
    f.replies.push({ status: 'playing', revision: 10, game: { bot_turn: false, can_act: true, armies: [] } });
    await f.timers.shift()();
    assert.deepEqual(f.requests.map(r => r.url), ['/status']);
  } finally { f.dispose(); }
});

test('Bots wait for the exact attacker and defender presentation, including a restored pending throw', async () => {
  const pending={bot_turn:true,dice_mode:'manual',armies:[],battle_request:{sequence:7,defender:'bot-1'}};
  const f=session('playing',{botUrl:'/bot',game:pending});
  const poll=async(game,revision=10)=>{f.replies.push({status:'playing',revision,game});await f.timers.shift()();};
  try{
    await poll(pending);
    f.turn.acknowledgeDice('complete:6');
    await poll(pending);
    assert.ok(f.requests.every(r=>r.url==='/status'),'No bot defense while the attacker dice are moving');
    f.turn.acknowledgeDice('attack:7');
    const complete={...pending,battle_request:null,last_battle:{sequence:7}};
    f.replies.push({status:'playing',revision:10,game:pending},{status:'playing',revision:11,game:complete});
    await f.timers.shift()();
    assert.equal(f.requests.filter(r=>r.url==='/bot').length,1);
    await poll(complete,11);
    f.turn.acknowledgeDice('attack:7');
    await poll(complete,11);
    assert.equal(f.requests.filter(r=>r.url==='/bot').length,1,'Next attack waits for defender dice too');
    f.turn.acknowledgeDice('complete:7');
    f.replies.push({status:'playing',revision:11,game:complete},{status:'playing',revision:12,game:{...complete,bot_turn:false}});
    await f.timers.shift()();
    assert.equal(f.requests.filter(r=>r.url==='/bot').length,2);
    assert.equal(f.requests.at(-1).options.body.get('revision'),'11');
  }finally{f.dispose();}
});

test('Only the current host drives bots and settled attacker dice never trigger a human defense',async()=>{
  const f=session('playing',{botUrl:'/bot'});
  try{
    const otherHost={bot_turn:true,armies:[],lobby:{is_host:false}};
    f.replies.push({status:'playing',revision:10,game:otherHost});await f.timers.shift()();
    assert.deepEqual(f.requests.map(r=>r.url),['/status']);
    const humanDefense={...otherHost,bot_turn:false,can_defend:true,battle_request:{sequence:1},lobby:{is_host:true}};
    f.replies.push({status:'playing',revision:11,game:humanDefense});await f.timers.shift()();
    f.turn.acknowledgeDice('attack:1');
    f.replies.push({status:'playing',revision:11,game:humanDefense});await f.timers.shift()();
    assert.ok(f.requests.every(r=>r.url==='/status'));
    assert.equal(f.turn.canDefend,true);
    const newHost={...otherHost,lobby:{is_host:true},last_battle:{sequence:1}};
    f.replies.push({status:'playing',revision:12,game:newHost});
    await f.timers.shift()();
    assert.ok(f.requests.every(r=>r.url==='/status'));
    f.turn.acknowledgeDice('complete:1');
    f.replies.push({status:'playing',revision:12,game:newHost},{status:'playing',revision:13,game:{...newHost,bot_turn:false}});
    await f.timers.shift()();
    assert.equal(f.requests.at(-1).url,'/bot');
  }finally{f.dispose();}
});

test('Rematch and leaving use the authenticated lifecycle routes with the current revision', async () => {
  const f = session();
  try {
    f.replies.push({ redirect: '/room' });
    await f.turn.rematch();
    const request = f.requests[0];
    assert.equal(request.url, '/again');
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.body.get('revision'), '10');
    assert.equal(request.options.body.get('csrf_token'), 'csrf');
    f.replies.push({ redirect: '/overview' });
    await f.turn.leaveLobby();
    assert.equal(f.requests[1].url, '/leave');
    assert.deepEqual(f.destinations, ['/room', '/overview']);
  } finally { f.dispose(); }
});

test('A changed profile updates the table at the same game revision without sending an action', async () => {
  const f = session('playing');
  try {
    let notifications = 0;
    f.turn.subscribe(() => notifications++);
    const armies = [{ id: '1', name: 'Aktueller Name', portrait: { url: '/static/avatars/stage/a05-waschbaer.webp' } }];
    f.replies.push({ status: 'playing', revision: 10, game: { armies } });
    await f.timers.shift()();
    assert.equal(notifications, 1);
    assert.deepEqual(f.turn.armies, armies);
    f.replies.push({ status: 'playing', revision: 10, game: { armies } });
    await f.timers.shift()();
    assert.equal(notifications, 1, 'Identical profiles should not redraw');
    f.replies.push({ status: 'playing', revision: 9, game: { armies: [] } });
    await f.timers.shift()();
    assert.deepEqual(f.turn.armies, armies, 'An older reply cannot replace the current portrait');
    assert.equal(notifications, 1);
    assert.ok(f.requests.every(request => request.options.method !== 'POST'));
  } finally { f.dispose(); }
});

test('Shared arrows notify waiting viewers at an unchanged game revision',async()=>{
  const f=session('playing');try{
    let calls=0;f.turn.subscribe(()=>calls++);
    const game={armies:[],attack_intent:{from:'alaska',to:'kamtschatka',targets:['kamtschatka']}};
    f.replies.push({status:'playing',revision:10,game});await f.timers.shift()();
    assert.equal(calls,1);assert.deepEqual(f.turn.attackIntent,game.attack_intent);
    f.replies.push({status:'playing',revision:10,game:{...game,attack_intent:null}});await f.timers.shift()();
    assert.equal(calls,2);assert.equal(f.turn.attackIntent,null);
  }finally{f.dispose();}
});

test('Rapid source and target selection is serialized with CSRF without advancing a game revision',async()=>{
  const f=session('playing',{selectionUrl:'/selection',game:{can_act:true,phase:'attack'}});try{
    f.replies.push({},{});
    f.turn.previewAttack('alaska',null);f.turn.previewAttack('alaska','kamtschatka');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.requests.length,2);
    assert.equal(f.requests[0].options.body.get('to'),'');
    assert.equal(f.requests[1].options.body.get('to'),'kamtschatka');
    assert.ok(f.requests.every(({url,options})=>url==='/selection'&&options.body.get('revision')==='10'&&options.body.get('csrf_token')==='csrf'));
    f.turn.previewAttack('alaska','kamtschatka');await Promise.resolve();assert.equal(f.requests.length,2);
  }finally{f.dispose();}
});

test('A missed arrow update is retried after reconnect without sending a game action',async()=>{
  const game={can_act:true,phase:'attack',attack_intent:null};
  const f=session('playing',{selectionUrl:'/selection',game});try{
    f.replies.push({ok:false});f.turn.previewAttack('alaska','kamtschatka');await new Promise(resolve=>setImmediate(resolve));
    f.replies.push({status:'playing',revision:10,game},{});await f.timers.shift()();await Promise.resolve();
    assert.deepEqual(f.requests.map(request=>request.url),['/selection','/status','/selection']);
    assert.equal(f.requests[2].options.body.get('to'),'kamtschatka');
  }finally{f.dispose();}
});
