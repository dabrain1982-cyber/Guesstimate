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
  globalThis.setTimeout = callback => { timers.push(callback); return timers.length; };
  globalThis.clearTimeout = () => {};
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
    await Promise.resolve();await Promise.resolve();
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
    f.replies.push({ok:false});f.turn.previewAttack('alaska','kamtschatka');await Promise.resolve();await Promise.resolve();
    f.replies.push({status:'playing',revision:10,game},{});await f.timers.shift()();await Promise.resolve();
    assert.deepEqual(f.requests.map(request=>request.url),['/selection','/status','/selection']);
    assert.equal(f.requests[2].options.body.get('to'),'kamtschatka');
  }finally{f.dispose();}
});
