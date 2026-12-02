import { cardCatalog } from './cards.js';

export const STATUS_TIMEOUT_MS = 5000;
export const ACTION_TIMEOUT_MS = 10000;
export const POLL_INTERVAL_MS = 600;

// Bound the complete response, including a stalled body. Never retry a POST:
// it may already have committed; the next status read reconciles its revision.
export async function gameRequest(url, options = {}, timeout = STATUS_TIMEOUT_MS) {
  const controller = new AbortController();
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Die Verbindung antwortet zu langsam. Der Spielstand wird erneut abgeglichen.'));
      controller.abort();
    }, timeout);
  });
  try {
    return await Promise.race([(async () => {
      const response = await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' });
      return { ok: response.ok, payload: await response.json() };
    })(), expired]);
  } finally { clearTimeout(timer); }
}

// Requests carry a revision. The server validates and commits every move.
export function createRemoteTurn(config, world) {
  let game = config.game;
  let revision = config.revision;
  let busy = false;
  let leaving = false;
  let reading = null, needsSync = false, syncGeneration = 0, paused = false;
  let previewPending = null, previewWanted = null, previewSending = false, previewKey = '';
  let presentedDice = '';
  const diceKey = () => game.battle_request ? `attack:${game.battle_request.sequence}`
    : game.last_battle ? `complete:${game.last_battle.sequence}` : '';
  const listeners = new Set();
  const byId = new Map(cardCatalog(world).map(card => [card.id, {
    ...card, neighbors: world.territories.find(row => row.id === card.id)?.neighbors || [],
  }]));
  function accept(payload) {
    if (payload.game && payload.revision >= revision) {
      game = payload.game;
      revision = payload.revision;
    }
  }
  function notify() {
    for (const listener of listeners) {
      try { listener(); } catch (error) { console.error('Conquest Aktualisierung:', error); }
    }
  }
  async function readState() {
    const generation = syncGeneration;
    const { ok, payload } = await gameRequest(config.statusUrl);
    if (!ok) throw new Error('Die Verbindung zum gespeicherten Spielstand fehlt. Der nächste Abgleich folgt automatisch.');
    if (['waiting', 'closed'].includes(payload.status)) {
      leaving = true;
      window.location.assign(payload.status === 'waiting' ? config.backUrl : config.overviewUrl);
      return false;
    }
    if (!['playing', 'completed'].includes(payload.status)) throw new Error('Dieser Feldzug ist nicht mehr geöffnet.');
    // Profile equipment can change without a move; it must not touch game revision.
    const changed = payload.revision >= revision && (needsSync || payload.revision > revision || (payload.game &&
      (JSON.stringify(payload.game.armies) !== JSON.stringify(game.armies) ||
       JSON.stringify(payload.game.attack_intent) !== JSON.stringify(game.attack_intent))));
    accept(payload);
    if (payload.game && payload.revision >= revision && generation === syncGeneration) needsSync = false;
    return changed;
  }
  function read() {
    if (!reading) reading = readState().finally(() => { reading = null; });
    return reading;
  }
  async function send(action, values = {}) {
    if (busy || needsSync) throw new Error('Der Spielstand wird noch abgeglichen. Bitte einen Moment warten.');
    busy = true;
    try {
      const body = new URLSearchParams({ csrf_token: config.csrfToken, revision: String(revision), action, ...values });
      const { ok, payload } = await gameRequest(config.actionUrl, { method: 'POST', body }, ACTION_TIMEOUT_MS);
      if (!ok) {
        throw new Error(payload.error || 'Die Aktion konnte nicht gespeichert werden.');
      }
      accept(payload);
      return payload.result;
    } catch (error) {
      needsSync = true; syncGeneration++;
      throw error;
    } finally {
      busy = false;
      if (!leaving && !paused) { clearTimeout(timer); timer = setTimeout(poll, 0); }
    }
  }
  async function lifecycle(url) {
    if (busy || needsSync) throw new Error('Der Spielstand wird noch abgeglichen. Bitte einen Moment warten.');
    busy = true;
    try {
      const body = new URLSearchParams({ csrf_token: config.csrfToken, revision: String(revision) });
      const { ok, payload } = await gameRequest(url, { method: 'POST', body, headers: { Accept: 'application/json' } }, ACTION_TIMEOUT_MS);
      if (!ok) {
        throw new Error(payload.error || 'Die Lobby konnte nicht aktualisiert werden. Bitte erneut versuchen.');
      }
      leaving = true;
      window.location.assign(payload.redirect);
    } catch (error) { needsSync = true; syncGeneration++; throw error; }
    finally { busy = false; if (!leaving && !paused) { clearTimeout(timer); timer = setTimeout(poll, 0); } }
  }
  // Selection is public presentation state. It never advances the game revision.
  // Serialize rapid clicks so an older source cannot arrive after the new target.
  async function flushPreview() {
    if (previewSending) return;
    previewSending = true;
    try {
      while (previewPending) {
        const pending = previewPending; previewPending = null;
        const response = await gameRequest(config.selectionUrl, {method: 'POST', body: new URLSearchParams({
          csrf_token: config.csrfToken, revision: String(pending.revision), from: pending.from || '', to: pending.to || '',
        })});
        if (!response.ok) previewKey = '';
      }
    } catch (_) {
      previewKey = '';
      const hint = document.querySelector('#turn-status');
      if (hint) hint.textContent = 'Die Angriffspfeile konnten noch nicht mit den Mitspielern geteilt werden.';
    } finally { previewSending = false; }
  }
  function targets(id, phase, ownTarget) {
    if (!game.can_act || busy || needsSync || game.phase !== phase || game.pending_conquest || game.battle_request
        || String(game.territories[id]?.owner) !== String(game.current_member_id)
        || game.territories[id]?.armies < 2 || (phase === 'fortify' && game.fortified)) return [];
    return (byId.get(id)?.neighbors || []).filter(key => (String(game.territories[key].owner) === String(game.current_member_id)) === ownTarget);
  }
  async function poll() {
    if (paused || leaving) return;
    try {
        if (await read()) notify();
        if (config.botUrl && game.lobby?.is_host !== false && game.bot_turn && presentedDice === diceKey() && !busy && !needsSync && !paused && !leaving) {
          const response = await gameRequest(config.botUrl, { method: 'POST', body: new URLSearchParams({
            csrf_token: config.csrfToken, revision: String(revision),
          }) }, ACTION_TIMEOUT_MS);
          if (response.ok) {
            const changed = response.payload.revision > revision;
            accept(response.payload);
            if (changed) notify();
          } else if (response.payload.error) {
            const hint = document.querySelector('#turn-hint');
            if (hint) hint.textContent = response.payload.error;
          }
        }
        if (!busy && !needsSync && !previewKey && !previewSending && previewWanted?.revision === revision && game.can_act &&
            game.phase === 'attack' && !game.pending_conquest && !game.battle_request) {
          previewPending = previewWanted;
          previewKey = JSON.stringify([revision, previewWanted.from, previewWanted.to]);
          void flushPreview();
        }
    }
    catch (error) {
      if (!needsSync) { needsSync = true; syncGeneration++; notify(); }
      const hint = document.querySelector('#turn-hint');
      if (hint) hint.textContent = error.message;
    }
    if (!leaving && !paused) { clearTimeout(timer); timer = setTimeout(poll, POLL_INTERVAL_MS); }
  }
  let timer = setTimeout(poll, POLL_INTERVAL_MS);
  const resume = () => { if (!leaving && !paused) { clearTimeout(timer); timer = setTimeout(poll, 0); } };
  window.addEventListener('online', resume);
  window.addEventListener('pageshow', () => { paused = false; resume(); });
  document.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'visible') resume(); });
  window.addEventListener('pagehide', () => { paused = true; clearTimeout(timer); });
  return {
    isRemote: true,
    get missionKey() { return `conquest:mission:${config.gameKey || config.statusUrl}:${game.inventory_owner_id}`; },
    get armies() { return game.armies; },
    get ownerId() { return String(game.current_member_id); },
    get inventoryOwnerId() { return game.inventory_owner_id; },
    get canAct() { return game.can_act && !needsSync; },
    get canDefend() { return game.can_defend && !needsSync; },
    get diceMode() { return game.dice_mode || 'fast'; },
    get battleEvents() { return game.battle_events || []; },
    get battleRequest() { return game.battle_request; },
    get dicePresentationKey() { return diceKey(); },
    acknowledgeDice(key) { if (key === diceKey()) presentedDice = key; },
    get attackIntent() { return game.attack_intent; },
    previewAttack(from, to) {
      if (!config.selectionUrl || !game.can_act || busy || needsSync || game.phase !== 'attack' || game.pending_conquest || game.battle_request) return;
      const key = JSON.stringify([revision, from, to]);
      if (key === previewKey) return;
      previewKey = key; previewPending = previewWanted = {revision, from, to};
      void flushPreview();
    },
    get lastBattle() { return game.last_battle; },
    get developer() { return game.developer; },
    get winner() { return game.winner; },
    get conclusion() { return game.conclusion; },
    get completed() { return game.phase === 'completed'; },
    get canSurrender() { return game.can_surrender; },
    surrender() { return send('surrender'); },
    get lobbyInfo() { return game.lobby; },
    get waitingForMember() { return game.waiting_for_member; },
    leaveLobby() { return lifecycle(game.lobby.leave_url); },
    rematch() { return lifecycle(game.lobby.rematch_url); },
    get setupInfo() { return game.setup; },
    get reinforcementDetail() {
      return `${game.reinforcement.free_remaining ?? (game.reinforcement.base + (game.reinforcement.cards || 0))} frei einsetzbar` + game.reinforcement.continents.filter(row => (row.remaining ?? row.bonus) > 0).map(row => ` · ${row.remaining ?? row.bonus} nur ${row.name}`).join('') + '. Kontinentboni werden auf ihrem Kontinent zuerst verwendet.';
    },
    get tradeInfo() { return game.trade || { can_trade: false, mandatory: false, next_value: 4, count: 0 }; },
    trade(cards) { return send('trade', { cards: JSON.stringify(cards) }); },
    get ownMission() { return game.inventory.mission; },
    get total() { return game.phase === 'setup' ? game.remaining : game.reinforcement.total; },
    get remaining() { return game.remaining; },
    get phase() { return game.phase; },
    get canAdvance() { return game.can_act && !busy && !needsSync && !game.trade?.mandatory && !game.pending_conquest && !game.battle_request &&
      ((game.phase === 'reinforce' && game.remaining === 0) || ['attack', 'fortify'].includes(game.phase)); },
    get pendingConquest() { return game.pending_conquest; },
    get conqueredCount() { return game.conquered_count; },
    get hasAttacked() { return Boolean(game.has_attacked); },
    get fortified() { return game.fortified; },
    get turnNumber() { return game.turn_number; },
    get nextOwnerId() { return game.next_owner_id; },
    get endResult() { return game.end_result ? { ...game.end_result, card: byId.get(game.end_result.card) || null } : null; },
    get lastTurnResult() { return game.last_turn_result ? { ...game.last_turn_result, card: byId.get(game.last_turn_result.card) || null } : null; },
    hand() { return game.inventory.territory_cards.map(card => byId.get(card.id)); },
    owner(id) { return String(game.territories[id]?.owner); },
    troops(id) { return game.territories[id]?.armies || 0; },
    reinforcementAvailable(id) { return game.phase === 'reinforce' ? (game.reinforcement_available?.[id] ?? game.remaining) : game.remaining; },
    canReinforce(id) { return this.reinforcementAvailable(id) > 0 && game.can_act && !busy && !needsSync && !game.trade?.mandatory && ['setup', 'reinforce'].includes(game.phase) && game.remaining > 0
      && String(game.territories[id]?.owner) === String(game.phase === 'setup' ? game.setup.target_owner : game.current_member_id); },
    attackTargets(id) { return targets(id, 'attack', false); },
    fortifyTargets(id) { return targets(id, 'fortify', true); },
    place(to, count) { return send('place', { to, count }); },
    advance() { return send('advance'); },
    attack(from, to, dice) { return send('attack', { from, to, dice }); },
    occupy(count) { return send('occupy', { count }); },
    fortify(from, to, count) { return send('fortify', { from, to, count }); },
    passTurn() { return send('pass'); },
    async endTurn() {
      const result = (await send('finish')).endResult;
      return {...result, card: byId.get(result.card) || null};
    },
    defend() { return send('defend'); },
    subscribe(listener) { listeners.add(listener); },
  };
}
