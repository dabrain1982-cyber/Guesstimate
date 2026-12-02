import { createPreviewTurn } from './turn-model.js';
import { createAttackControls } from './attack.js';
import { createFortifyControls } from './fortify.js';
import { createCountryCard, isCardSet } from './cards.js';
import { PREVIEW_ARMIES } from './territory-model.js';
import { createPlayerPortrait } from './player-portrait.js';
import { setActionLabel } from './game-buttons.js';

export function createTurnControls({ territories, onChange, remote = null, armies = PREVIEW_ARMIES, cardArt = 'classic',playSound=()=>{} }) {
  const turn = remote || createPreviewTurn(territories);
  const byId = new Map(territories.map(territory => [territory.id, territory]));
  const bar = document.querySelector('#turn-bar');
  const next = document.querySelector('#next-phase');
  const hint = document.querySelector('#turn-hint');
  const status = document.querySelector('#turn-status');
  const deployment = document.querySelector('#deployment-controls');
  deployment.hidden = true;
  const amount = document.querySelector('#deployment-amount');
  const slider = document.querySelector('#deployment-slider');
  const confirm = document.querySelector('#confirm-deployment');
  const error = document.querySelector('#deployment-error');
  let targetId = null;
  let amountMode = 'reinforce';
  let transferSourceId = null;
  let attack;
  let fortify;
  let resolvingDefense = false;
  let editingAmount = false, submittingAmount = false;
  let autoAdvancing = false, autoAttempted = false, autoFailure = '';
  const turnReceipt = document.querySelector('#turn-receipt');
  turnReceipt.hidden = true;
  let endingTurn = false, legacyEndAttempted = false;
  let receiptKey = '', receiptTimer = null;
  const turnNotice = document.querySelector('#turn-notice');
  turnNotice.hidden = true;
  let noticeKey = '', noticeTimer = null, noticeMandatory = false;
  const victoryResult = document.querySelector('#victory-result');
  const winnerPortrait = createPlayerPortrait(document.querySelector('#winner-portrait'));
  let victoryShown = false;
  const cardHand = document.querySelector('#card-hand');
  const missionReveal = document.querySelector('#mission-reveal');
  let cardsExpanded = false, handSignature = '', missionPresented = false;
  const army = id => (remote?.armies || armies).find(item => item.id === String(id));
  const roster = new Map();
  function ensurePortrait(player) {
    if (roster.has(player.id)) return roster.get(player.id);
    const host = document.createElement('div'); host.className = 'roster-seat';
    host.setAttribute('role', 'listitem'); host.dataset.player = player.id;
    document.querySelector('#player-roster').append(host);
    roster.set(player.id, createPlayerPortrait(host));
    return roster.get(player.id);
  }
  for (const player of armies) ensurePortrait(player);
  function sizeRoster() {
    const count = (remote?.armies || armies).length;
    const element = document.querySelector('#player-roster');
    const columns = count > 6 && element.clientWidth >= 320 ? 4 : Math.min(3,count);
    element.style.setProperty('--roster-min', count > 3 ? '6px' : '8px');
    element.style.setProperty('--roster-controls-height', count > 3 ? '760px' : '610px');
    element.style.setProperty('--roster-cols', String(columns));
    element.style.setProperty('--roster-rows', String(Math.ceil(count / columns)));
  }
  const selectedCards = new Set();
  const tradeButton = document.querySelector('#trade-cards');
  const tradeFeedback = document.querySelector('#trade-feedback');
  let trading = false;
  let placingInitial = false;
  let surrendering = false;
  const skipAttackDialog = document.querySelector('#skip-attack-confirm');
  let skipAttackKey = '';
  const currentAttackKey = () => `${turn.ownerId}/${turn.turnNumber}/${turn.phase}`;
  document.querySelector('#cancel-skip-attack').addEventListener('click', () => skipAttackDialog.close());
  document.querySelector('#confirm-skip-attack').addEventListener('click', async () => {
    skipAttackDialog.close();
    if (skipAttackKey === currentAttackKey() && turn.phase === 'attack' && turn.canAdvance) await advancePhase();
  });
  const surrenderDialog = document.querySelector('#surrender-confirm');
  document.querySelector('#surrender').addEventListener('click', () => {
    document.querySelector('#surrender-error').textContent = '';
    if (!surrenderDialog.open) surrenderDialog.showModal();
  });
  document.querySelector('#cancel-surrender').addEventListener('click', () => surrenderDialog.close());
  document.querySelector('#confirm-surrender').addEventListener('click', async () => {
    if (surrendering || !remote?.canSurrender) return;
    surrendering = true;
    document.querySelector('#confirm-surrender').disabled = true;
    try {
      await remote.surrender(); surrenderDialog.close();
      attack.clear(); fortify.clear(); closeDeployment();
      refresh(); status.textContent = 'Du hast aufgegeben. Deine übrigen Truppen verteidigen jetzt als neutrale Armee.';
    } catch (failure) { document.querySelector('#surrender-error').textContent = failure.message; }
    finally { surrendering = false; document.querySelector('#confirm-surrender').disabled = false; }
  });

  function renderHand(focusId = null) {
    const cards = turn.hand();
    const info = remote?.tradeInfo;
    cardHand.style.setProperty('--hand-gaps', String(Math.max(1,cards.length-1)));
    const owned = new Set(cards.map(card => card.id));
    for (const key of selectedCards) if (!owned.has(key)) selectedCards.delete(key);
    const content = cards.map((card,index) => {
      const wrapper = document.createElement('button');
      wrapper.type = 'button'; wrapper.dataset.selectCard = card.id;
      // Hover and selection lift a card without changing the stack order.
      wrapper.style.setProperty('--card-order', String(index + 1));
      wrapper.style.setProperty('--card-angle', `${[-1.4,.7,-.8,1.1,-.3][index % 5]}deg`);
      wrapper.style.setProperty('--card-nudge', `${[1,-1,2,0,-1][index % 5]}px`);
      wrapper.className = 'hand-card' + (selectedCards.has(card.id) ? ' is-selected' : '');
      wrapper.append(countryCard(card));
      wrapper.setAttribute('aria-label', cardsExpanded ? `${card.name} ${selectedCards.has(card.id) ? 'abwählen' : 'auswählen'}` : `Länderkarten vergrößern · ${card.name}`);
      wrapper.setAttribute('aria-pressed', String(selectedCards.has(card.id)));
      wrapper.disabled = trading || (cardsExpanded && selectedCards.size === 3 && !selectedCards.has(card.id));
      wrapper.addEventListener('click', () => {
        if (!cardsExpanded) { showHand(); return; }
        if (selectedCards.has(card.id)) selectedCards.delete(card.id); else selectedCards.add(card.id);
        playSound('card-select');
        renderHand(card.id);
      });
      return wrapper;
    });
    document.querySelector('#hand-cards').replaceChildren(...content);
    document.querySelector('#cards-toggle').hidden = !cardsExpanded || !cards.length;
    document.querySelector('#trade-panel').hidden = true;
    if (remote) {
      const chosen = cards.filter(card => selectedCards.has(card.id));
      const valid = isCardSet(chosen);
      document.querySelector('#trade-panel').hidden = !cardsExpanded || !info.can_trade || !valid;
      tradeButton.disabled = trading || !info.can_trade || !valid;
      setActionLabel(tradeButton, trading ? 'Tausche …' : `Tauschen · +${info.next_value}`);
    }
    anchorCards();
    if (focusId) document.querySelector(`[data-select-card="${focusId}"]`)?.focus({ preventScroll: true });
  }

  function showHand() {
    hideTurnReceipt();
    setCardsExpanded(true);
  }
  function setCardsExpanded(expanded) {
    if(cardsExpanded!==expanded&&turn.hand().length)playSound('card-open');
    cardsExpanded = expanded;
    cardHand.dataset.expanded = String(expanded);
    document.querySelector('#cards-toggle').setAttribute('aria-expanded', String(expanded));
    renderHand();
    updateTurnNotice();
  }
  function updateCards() {
    const mission = remote?.ownMission;
    document.querySelector('#review-mission').hidden = !mission;
    document.querySelector('#review-mission').title = mission?.text || '';
    document.querySelector('#review-mission').setAttribute('aria-label', mission ? `Dein Auftrag: ${mission.text}` : 'Deine Auftragskarte ansehen');
    const signature = JSON.stringify([turn.hand(), turn.ownerId, turn.phase, turn.canAct, remote?.tradeInfo,
      turn.hand().map(card => turn.owner(card.id))]);
    if (signature !== handSignature) { handSignature = signature; renderHand(); }
    anchorCards();
    if (!missionPresented && mission && !remote.winner && (turn.phase === 'setup' || turn.turnNumber === 1)) {
      missionPresented = true;
      let seen = false;
      try { seen = localStorage.getItem(remote.missionKey) === 'seen'; } catch (_) { /* Session-only when storage is unavailable. */ }
      if (!seen) showMission();
    }
  }
  function anchorCards() {
    const owner = String(turn.inventoryOwnerId || turn.ownerId);
    cardHand.dataset.owner = owner;
    const source = roster.get(owner)?.anchor;
    const avatar = source?.getBoundingClientRect?.();
    const bounds = document.querySelector('.prototype').getBoundingClientRect?.();
    if (!avatar || !bounds) return;
    const rosterBounds = document.querySelector('#player-roster').getBoundingClientRect();
    const table = document.querySelector('.table-layout');
    const tableBounds = table?.getBoundingClientRect?.();
    const visibleTop = Math.max(rosterBounds.top, tableBounds ? tableBounds.top + table.clientTop : rosterBounds.top);
    const visibleBottom = Math.min(rosterBounds.bottom, tableBounds ? tableBounds.top + table.clientTop + table.clientHeight : rosterBounds.bottom);
    const leftSide = (avatar.left + avatar.right) / 2 > bounds.left + bounds.width / 2;
    const x = (leftSide ? avatar.left - 8 : avatar.right + 8) - bounds.left;
    const space = Math.max(90, leftSide ? x - 8 : bounds.width - x - 8);
    cardHand.dataset.side = leftSide ? 'left' : 'right';
    cardHand.style.setProperty('--hand-x', `${x}px`);
    cardHand.style.setProperty('--hand-y', `${avatar.top - bounds.top}px`);
    cardHand.style.setProperty('--hand-space', `${space}px`);
    cardHand.style.setProperty('--avatar-height', `${avatar.height}px`);
    cardHand.dataset.up = String(avatar.top - bounds.top > Math.max(260, bounds.height - 300));
    cardHand.hidden = (!turn.hand().length && !remote?.ownMission)
      || avatar.bottom <= visibleTop || avatar.top >= visibleBottom;
  }
  globalThis.window?.addEventListener?.('resize', anchorCards);
  document.querySelector('#player-roster').addEventListener('scroll', anchorCards);
  document.querySelector('.table-layout').addEventListener('scroll', anchorCards, {passive: true});
  const anchorObserver = globalThis.ResizeObserver ? new ResizeObserver(() => { sizeRoster(); anchorCards(); }) : null;
  anchorObserver?.observe(document.querySelector('#player-roster'));
  globalThis.window?.addEventListener?.('pagehide', () => anchorObserver?.disconnect(), { once: true });
  function showMission() {
    if (!remote?.ownMission) return;
    document.querySelector('#mission-text').textContent = remote.ownMission.text;
    if (!missionReveal.open) {missionReveal.showModal();playSound('card-draw');}
  }
  const rememberMission = () => {
    if (remote?.missionKey) try { localStorage.setItem(remote.missionKey, 'seen'); } catch (_) { /* Optional presentation preference. */ }
  };
  document.querySelector('#accept-mission').addEventListener('click', () => missionReveal.close());
  missionReveal.addEventListener('close', () => { rememberMission(); updateTurnNotice(); });
  document.querySelector('#review-mission').addEventListener('click', showMission);
  const collapseCards = () => { setCardsExpanded(false); roster.get(String(turn.inventoryOwnerId || turn.ownerId))?.focusCards(); };
  document.querySelector('#cards-toggle').addEventListener('click', collapseCards);
  cardHand.addEventListener('keydown', event => { if (event.key === 'Escape' && cardsExpanded) collapseCards(); });

  tradeButton.addEventListener('click', async () => {
    if (trading || !remote || tradeButton.disabled) return;
    trading = true; tradeFeedback.hidden = true; renderHand();
    try {
      const result = await turn.trade([...selectedCards]);
      playSound('card-trade');
      selectedCards.clear();
      collapseCards();
      document.querySelector('#hand-cards').scrollTop = 0;
      status.textContent = `Satz ${result.trade_number} getauscht: ${result.units} zusätzliche Truppen zum Verteilen.`
        + (result.bonus ? ` Je +2 direkt auf ${(result.bonus_territories || [result.bonus_territory]).map(id => byId.get(id)?.name || id).join(', ')}.` : '');
    } catch (failure) { tradeFeedback.textContent = failure.message; tradeFeedback.hidden = false; }
    finally { trading = false; renderHand(); if (editingAmount) updateAmount(); refresh(); }
  });

  const troopLabel = count => `${count} ${count === 1 ? 'Truppe' : 'Truppen'}`;

  function countryCard(card) {
    const owner = turn.owner(card.id);
    const viewer = String(turn.inventoryOwnerId || turn.ownerId);
    const owned = owner === viewer;
    return createCountryCard(card, { owned, ownerName: owner ? army(owner)?.name : null,
      ownerColor: owner ? army(owner)?.color : null, artSet: cardArt });
  }

  function mayAutoAdvance() {
    return turn.phase === 'reinforce' && turn.remaining === 0 && turn.canAdvance
      && !remote?.tradeInfo.can_trade && !remote?.tradeInfo.mandatory;
  }

  async function autoAdvance() {
    autoAttempted = autoAdvancing = true; autoFailure = '';
    try {
      await turn.advance();
      closeDeployment(); attack.clear(); fortify.clear();
      status.textContent = 'Alle Verstärkungen sind gesetzt. Du kannst jetzt angreifen.';
    } catch (failure) { autoFailure = failure.message; }
    finally { autoAdvancing = false; refresh(); }
  }

  function updateTurnNotice() {
    if (missionReveal.open) {
      turnNotice.hidden = true; clearTimeout(noticeTimer); noticeTimer = null;
      return;
    }
    if (cardsExpanded) { turnNotice.hidden = true; return; }
    const eligible = ['setup', 'reinforce', 'attack', 'fortify'].includes(turn.phase)
      && (!remote || turn.canAct) && !remote?.winner;
    if (!eligible) {
      turnNotice.hidden = true; clearTimeout(noticeTimer); noticeTimer = null; noticeMandatory = false;
      return;
    }
    const mandatory = Boolean(remote?.tradeInfo.mandatory);
    const key = `${turn.ownerId}/${turn.turnNumber}/${turn.phase === 'setup' ? 'setup' : 'turn'}`;
    if (key !== noticeKey || (mandatory !== noticeMandatory)) {
      noticeKey = key; turnNotice.hidden = false;
      clearTimeout(noticeTimer); noticeTimer = null;
    }
    document.querySelector('#turn-notice-armies').textContent = String(turn.remaining);
    document.querySelector('.turn-notice-count').hidden = !['setup', 'reinforce'].includes(turn.phase);
    document.querySelector('#turn-notice-detail').textContent = mandatory
      ? 'Tauschpflicht: Gib zuerst einen gültigen Kartensatz ab.'
      : turn.phase === 'attack' ? 'Wähle ein eigenes Land zum Angreifen – oder gehe weiter zum Festigen.'
      : turn.phase === 'fortify' ? 'Du kannst Truppen verlegen oder deinen Zug beenden.'
      : turn.phase === 'reinforce' && remote ? turn.reinforcementDetail : 'Wähle ein eigenes Land und verteile deine Armeen.';
    document.querySelector('#notice-open-cards').hidden = !mandatory;
    if (mandatory) {
      turnNotice.hidden = false; clearTimeout(noticeTimer); noticeTimer = null;
    } else if (!turnNotice.hidden && noticeTimer === null) {
      noticeTimer = setTimeout(() => { turnNotice.hidden = true; noticeTimer = null; }, 3000);
    }
    noticeMandatory = mandatory;
  }
  globalThis.window?.addEventListener?.('pagehide', () => {
    clearTimeout(noticeTimer); hideTurnReceipt();
  }, { once: true });

  function refresh() {
    if (skipAttackDialog.open && (skipAttackKey !== currentAttackKey() || !turn.canAdvance)) skipAttackDialog.close();
    attack.sync();
    if (editingAmount && !submittingAmount && ((remote && !turn.canAct)
        || (amountMode === 'occupy' && !turn.pendingConquest)
        || (amountMode === 'reinforce' && (turn.phase !== 'reinforce' || turn.remaining === 0))
        || (amountMode === 'fortify' && (turn.phase !== 'fortify' || turn.fortified)))) closeDeployment();
    const settingUp = turn.phase === 'setup';
    const reinforcing = settingUp || turn.phase === 'reinforce';
    bar.dataset.phase = turn.phase;
    bar.dataset.diceMode = turn.diceMode || 'fast';
    document.querySelector('.command-heading>span').textContent = turn.diceMode === 'manual' ? 'Selber würfeln' : 'Schnellspiel';
    const actor = army(remote?.winner?.member_id || turn.ownerId);
    document.querySelector('#surrender').hidden = !remote?.canSurrender;
    document.querySelector('#turn-phase').textContent = { setup: 'Startaufstellung', reinforce: 'Verstärken', attack: 'Angreifen', fortify: 'Festigen', ended: 'Zug beendet', completed: 'Spiel beendet' }[turn.phase];
    document.querySelector('#turn-actor-name').textContent = remote?.winner ? `${actor.name} hat gewonnen` : remote ? `${actor.name} ist am Zug` : `Beispielzug · Du bist ${actor.name}`;
    const inventoryOwner = String(turn.inventoryOwnerId || turn.ownerId);
    const visibleArmies = remote?.armies || armies;
    sizeRoster();
    for (const player of visibleArmies) {
      const lands = territories.filter(territory => turn.owner(territory.id) === player.id);
      const self = player.id === inventoryOwner;
      ensurePortrait(player).update({...player, layout: 'army', current: player.id === actor.id && !remote?.conclusion,
        status: [player.kind === 'test' ? 'Testarmee' : '', self ? 'du' : '', player.id === actor.id && !remote?.conclusion ? remote?.winner ? 'Sieger' : 'am Zug' : '', player.surrendered ? 'aufgegeben' : player.eliminated ? 'ausgeschieden' : ''].filter(Boolean).join(' · '),
        stats: {countries: lands.length, troops: lands.reduce((sum, territory) => sum + turn.troops(territory.id), 0)},
        cardCount: player.id === 'neutral' ? null : remote ? player.card_count : turn.hand(player.id).length,
        onCards: self ? () => setCardsExpanded(!cardsExpanded) : null,
      });
    }
    bar.style.setProperty('--active-army', actor.color);
    bar.style.setProperty('--active-ink', actor.ink);
    document.querySelector('.reinforcement-reserve').hidden = !reinforcing || editingAmount || Boolean(remote && !turn.canAct);
    document.querySelector('#reinforcements-left').textContent = String(turn.remaining);
    document.querySelector('#reserve-caption').textContent = settingUp ? (remote.setupInfo.target_owner === 'neutral' ? 'neutral übrig' : 'Starttruppen') : reinforcing ? (turn.remaining ? 'zu verteilen' : 'noch offen') : 'erobert';
    next.hidden = Boolean(remote && !turn.canAct && !remote.winner && !remote.conclusion) || (turn.phase === 'attack' && Boolean(turn.battleRequest || turn.pendingConquest))
      || autoAdvancing || (reinforcing && (turn.remaining > 0 || remote?.tradeInfo.mandatory || (mayAutoAdvance() && !autoFailure)));
    next.disabled = endingTurn || (!turn.canAdvance && !(turn.phase === 'ended' && (!remote || turn.canAct)) && !remote?.winner && !remote?.conclusion);
    bar.dataset.hasCombat = String(turn.phase === 'attack' && Boolean(attack.sourceId));
    setActionLabel(next, endingTurn ? 'Zug wird beendet …' : remote?.winner || remote?.conclusion ? 'Ergebnis ansehen' : remote && !turn.canAct ? army(turn.ownerId).name + ' ist am Zug' : settingUp ? 'Starttruppen setzen' : reinforcing ? 'Weiter zum Angriff' : turn.phase === 'attack' ? 'Weiter zum Festigen' : 'Zug beenden');
    hint.textContent = remote?.conclusion?.reason || (remote?.winner ? `${remote.winner.name} gewinnt. ${remote.winner.reason}` : remote?.waitingForMember
      ? `Warten auf ${remote.waitingForMember}. Platz und Armee bleiben für die Rückkehr erhalten.` : remote?.battleRequest
      ? turn.diceMode === 'manual' ? (turn.canDefend ? 'Du verteidigst. Würfle deine Seite.' : `Warte auf den Wurf von ${army(String(remote.battleRequest.defender)).name}.`) : `Die Verteidigung von ${army(String(remote.battleRequest.defender)).name} wird automatisch aufgelöst.`
      : remote?.tradeInfo.mandatory ? 'Tauschpflicht: Öffne deine Karten und tausche zuerst einen gültigen Satz.' : remote && !turn.canAct ? `Warte auf ${actor.name}. Du kannst die Länder und deine Karten ansehen.` : settingUp
      ? remote.setupInfo.target_owner === 'neutral' ? `Ein Klick auf ein neutrales Land setzt dort ${troopLabel(remote.setupInfo.placement_count || 1)}.`
        : remote.setupInfo.duel ? `Klicke auf ein eigenes Land: ${troopLabel(remote.setupInfo.placement_count || 1)} (${remote.setupInfo.own_in_turn + 1}/2), danach neutral setzen.`
        : `Ein Klick setzt ${troopLabel(remote.setupInfo.placement_count || 1)} auf ein eigenes Land. Danach ist die nächste Armee dran.` : !reinforcing
      ? turn.phase === 'attack' ? attack.hint : turn.phase === 'fortify' ? fortify.hint : 'Der Zug wird abgeschlossen und an den nächsten Spieler übergeben.'
      : turn.remaining
        ? (remote?.reinforcementDetail || 'Wähle ein eigenes Land und verteile deine Truppen.')
        : 'Alle Truppen verteilt. Du kannst jetzt zum Angriff weitergehen.');
    if (editingAmount) {
      document.querySelector('#combat-intent').hidden = true;
      document.querySelector('#battle-result').hidden = false;
      document.querySelector('#roll-attack').hidden = true;
    }
    bar.dataset.editingAmount = String(editingAmount);
    document.querySelector('.phase-action').hidden = editingAmount;
    hint.hidden = editingAmount;
    updateCards();
    updateTurnNotice();
    // Measure only the completed layout, after phase-specific controls hide.
    attack.stabilizeInlay();
    if (remote?.lastTurnResult) showTurnReceipt(remote.lastTurnResult);
    onChange();
    if (remote?.winner) setActionLabel(document.querySelector('#play-again'), remote.lobbyInfo?.is_host ? 'Nochmal spielen' : 'Zur Lobby · nochmal spielen');
    if ((remote?.winner || remote?.conclusion) && !victoryShown) showVictory();
    else if (turn.pendingConquest && (!remote || turn.canAct) && !editingAmount) {
      if (cardsExpanded) setCardsExpanded(false);
      openAmountControls(byId.get(turn.pendingConquest.to), 'occupy');
    }
    if (!mayAutoAdvance() && !autoAdvancing) { autoAttempted = false; autoFailure = ''; }
    if (mayAutoAdvance() && !autoAttempted && !autoAdvancing) void autoAdvance();
    if (autoFailure) hint.textContent = status.textContent = autoFailure;
    if (turn.phase !== 'ended') legacyEndAttempted = false;
    if (remote && turn.canAct && turn.phase === 'ended' && !legacyEndAttempted && !endingTurn) {
      legacyEndAttempted = true;
      void endCurrentTurn();
    }
  }

  function showVictory() {
    const result = remote?.winner;
    if (remote?.conclusion) {
      victoryShown = true;
      document.querySelector('#winner-portrait').hidden = true;
      document.querySelector('.victory-crown').hidden = true;
      document.querySelector('#victory-title').textContent = 'Feldzug beendet';
      document.querySelector('#victory-reason').textContent = remote.conclusion.reason;
      document.querySelector('#victory-mission').hidden = true;
      document.querySelector('#victory-stats').textContent = '';
      victoryResult.hidden = false;
      return;
    }
    if (!result) return;
    victoryShown = true;
    if (missionReveal.open) missionReveal.close();
    if (cardsExpanded) setCardsExpanded(false);
    const player = army(result.member_id);
    if (player) winnerPortrait.update({...player, layout: 'army', status: 'Sieger des Feldzugs', metrics: '', current: true});
    document.querySelector('#victory-mode').textContent = `${result.mission ? 'Mission erfüllt' : 'Welteroberung'} · Feldzug beendet`;
    document.querySelector('#victory-title').textContent = `${result.name} gewinnt!`;
    document.querySelector('#victory-reason').textContent = result.reason;
    document.querySelector('#victory-mission').textContent = result.mission ? 'Die siegreiche geheime Mission ist jetzt aufgedeckt.' : '';
    document.querySelector('#victory-mission').hidden = !result.mission;
    const lands = territories.filter(territory => turn.owner(territory.id) === String(result.member_id));
    document.querySelector('#victory-stats').textContent = `${lands.length} Länder · ${lands.reduce((sum, territory) => sum + turn.troops(territory.id), 0)} Truppen · Zug ${result.turn_number || turn.turnNumber}`;
    victoryResult.style.setProperty('--winner-color', player?.color || '#d8ed67');
    status.textContent = `${result.name} hat den Feldzug gewonnen. ${result.reason}`;
    victoryResult.hidden = false;
  }
  document.querySelector('#close-victory').addEventListener('click', () => { victoryResult.hidden = true; });
  document.querySelector('#play-again').addEventListener('click', async () => {
    if (!remote) return;
    try {
      if (remote.lobbyInfo.is_host) await remote.rematch();
      else window.location.assign(remote.lobbyInfo.room_url);
    } catch (failure) { status.textContent = document.querySelector('#victory-reason').textContent = failure.message; }
  });
  document.querySelector('#finish-game').addEventListener('click', async () => {
    if (!remote) return;
    try { await remote.leaveLobby(); }
    catch (failure) { status.textContent = document.querySelector('#victory-reason').textContent = failure.message; }
  });

  function updateAmount(value) {
    if (value !== undefined) amount.value = String(value);
    const count = amount.valueAsNumber;
    const minimum = Number(amount.min);
    if (amountMode === 'reinforce' && targetId) amount.max = slider.max = String(turn.reinforcementAvailable?.(targetId) ?? turn.remaining);
    const maximum = Number(amount.max);
    const valid = Number.isSafeInteger(count) && count >= minimum && count <= maximum;
    if (valid) slider.value = String(count);
    const allowed = amountMode === 'occupy' ? turn.pendingConquest?.to === targetId
      : amountMode === 'fortify' ? turn.fortifyTargets(transferSourceId).includes(targetId)
      : turn.canReinforce(targetId);
    confirm.disabled = submittingAmount || autoAdvancing || !valid || !allowed;
    document.querySelector('#deployment-less').disabled = valid && count <= minimum;
    document.querySelector('#deployment-more').disabled = valid && count >= maximum;
    document.querySelector('#deployment-max').disabled = submittingAmount || autoAdvancing || !allowed;
    error.textContent = valid ? '' : `Wähle eine ganze Zahl von ${minimum} bis ${maximum}.`;
    setActionLabel(confirm, submittingAmount ? 'Wird gespeichert …' : valid ? `${troopLabel(count)} ${{ occupy: 'einrücken', fortify: 'verschieben', reinforce: 'setzen' }[amountMode]}` : 'Truppen wählen');
    if (targetId) {
      const current = turn.troops(targetId);
      document.querySelector('#deployment-preview').textContent = amountMode === 'fortify' && valid
        ? `${turn.troops(transferSourceId) - count} bleiben zurück · ${current + count} im Zielland.`
        : amountMode === 'occupy' && valid && turn.pendingConquest
        ? `${troopLabel(turn.troops(turn.pendingConquest.from) - count)} ${turn.troops(turn.pendingConquest.from) - count === 1 ? 'bleibt' : 'bleiben'} im Ausgangsland zurück.`
        : valid
        ? `${current} + ${count} = ${current + count} Truppen auf diesem Land`
        : `${current} Truppen auf diesem Land`;
    }
  }

  function closeDeployment() {
    deployment.hidden = true;
    editingAmount = false;
    targetId = null;
    if (amountMode === 'fortify') fortify?.amountClosed();
  }

  async function placeInitial(territory) {
    if (placingInitial || turn.phase !== 'setup' || !turn.canReinforce(territory.id)) return;
    placingInitial = true;
    const count = remote?.setupInfo?.placement_count || 1;
    try {
      const saved = turn.place(territory.id, count);
      refresh();
      hint.textContent = status.textContent = `${troopLabel(count)} auf ${territory.name} werden gesetzt …`;
      await saved;
    } catch (failure) {
      refresh();
      hint.textContent = status.textContent = failure.message;
      return;
    } finally { placingInitial = false; }
    refresh();
    if (remote?.winner) return;
    status.textContent = `${troopLabel(count)} auf ${territory.name} gesetzt. ${army(turn.ownerId).name} ist am Zug.`;
  }

  function openAmountControls(territory, mode = 'reinforce', fromId = null) {
    amountMode = mode;
    transferSourceId = fromId;
    const occupy = mode === 'occupy';
    const moving = mode === 'fortify';
    targetId = territory.id;
    const pending = turn.pendingConquest;
    const minimum = occupy ? pending.min : 1;
    const maximum = occupy ? pending.max : moving ? turn.troops(fromId) - 1 : (turn.reinforcementAvailable?.(territory.id) ?? turn.remaining);
    document.querySelector('#deployment-purpose').textContent = occupy ? 'Erobertes Land besetzen' : moving ? 'Eigene Truppen verlegen' : 'Eigenes Land verstärken';
    document.querySelector('#deployment-land').textContent = moving || occupy ? `${byId.get(occupy ? pending.from : fromId).name} → ${territory.name}` : territory.name;
    document.querySelector('#deployment-available').textContent = occupy
      ? `${minimum} bis ${maximum} Truppen aus ${byId.get(pending.from).name}`
      : moving ? `Einmalig ${minimum} bis ${maximum} Truppen verschieben` : `${troopLabel(maximum)} hier verfügbar · ${remote?.reinforcementDetail || ''}`;
    document.querySelector('#cancel-deployment').hidden = occupy;
    document.querySelector('#deployment-amount-label').textContent = occupy ? 'Einrückende Truppen' : moving ? 'Truppen zum Verschieben' : 'Truppen zum Platzieren';
    document.querySelector('#deployment-slider-label').textContent = occupy ? 'Einrückende Truppen per Schieberegler' : moving ? 'Verschiebung per Schieberegler' : 'Anzahl der Verstärkungen';
    amount.min = slider.min = String(minimum);
    amount.max = slider.max = String(maximum);
    updateAmount(minimum);
    editingAmount = true;
    deployment.hidden = false;
    refresh();
  }

  const resultKey = result => result ? `${result.ownerId}/${result.turnNumber}/${result.card?.id || ''}` : '';
  function hideTurnReceipt() {
    clearTimeout(receiptTimer); receiptTimer = null;
    turnReceipt.hidden = true;
    turnReceipt.dataset.stage = 'hidden';
  }
  function showTurnReceipt(result) {
    const key = resultKey(result);
    if (key === receiptKey) return; // Polling must not restart an award or its timers.
    receiptKey = key;
    hideTurnReceipt();
    if (!result.card || (remote && String(result.ownerId) !== String(turn.inventoryOwnerId || result.ownerId))) return;
    document.querySelector('#awarded-card').replaceChildren(countryCard(result.card));
    document.querySelector('#turn-receipt-detail').textContent = `Zug ${result.turnNumber} · ${result.conqueredCount} ${result.conqueredCount === 1 ? 'Land erobert' : 'Länder erobert'}`;
    turnReceipt.dataset.stage = 'center';
    turnReceipt.hidden = false;
    playSound('card-draw');
    receiptTimer = setTimeout(() => {
      // Measure at departure, so resizing or scrolling during the two seconds
      // still sends the card to its actual owner's portrait, never the next actor.
      const avatar = roster.get(String(result.ownerId))?.anchor?.getBoundingClientRect?.();
      const card = turnReceipt.getBoundingClientRect?.();
      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (avatar && card && !reduced) {
        turnReceipt.style.setProperty('--receipt-x', `${avatar.left + avatar.width / 2 - card.left - card.width / 2}px`);
        turnReceipt.style.setProperty('--receipt-y', `${avatar.top + avatar.height / 2 - card.top - card.height / 2}px`);
        turnReceipt.dataset.stage = 'flying';
        playSound('card-slide');
        receiptTimer = setTimeout(hideTurnReceipt, 480);
      } else hideTurnReceipt();
    }, 2000);
  }

  async function endCurrentTurn() {
    if (endingTurn || !['fortify', 'ended'].includes(turn.phase) || (remote && !turn.canAct)) return;
    endingTurn = true; refresh();
    try {
      const result = await turn.endTurn();
      attack.clear(); fortify.clear(); closeDeployment();
      showTurnReceipt(result);
      status.textContent = `Zug beendet${result.card ? ' · Länderkarte erhalten' : ''}. ${army(turn.ownerId).name} ist jetzt am Zug.`;
    } catch (failure) { hint.textContent = status.textContent = failure.message; }
    finally { endingTurn = false; refresh(); }
  }

  amount.addEventListener('input', () => updateAmount());
  slider.addEventListener('input', () => updateAmount(Number(slider.value)));
  document.querySelector('#deployment-less').addEventListener('click', () => updateAmount(Math.max(Number(amount.min), (amount.valueAsNumber || Number(amount.min)) - 1)));
  document.querySelector('#deployment-more').addEventListener('click', () => updateAmount(Math.min(Number(amount.max), (amount.valueAsNumber || 0) + 1)));
  document.querySelector('#deployment-max').addEventListener('click', () => {
    if (!submittingAmount && !autoAdvancing) updateAmount(Number(amount.max));
  });
  document.querySelector('#cancel-deployment').addEventListener('click', () => { closeDeployment(); refresh(); });
  document.querySelector('#deployment-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!targetId || submittingAmount || confirm.disabled) return;
    const id = targetId;
    const count = amount.valueAsNumber;
    const mode = amountMode;
    submittingAmount = true; updateAmount();
    try {
      if (mode === 'occupy') await turn.occupy(count);
      else if (mode === 'fortify') await turn.fortify(transferSourceId, id, count);
      else await turn.place(id, count);
    } catch (failure) {
      submittingAmount = false;
      updateAmount();
      error.textContent = failure.message;
      return;
    } finally { submittingAmount = false; }
    closeDeployment();
    if (mode === 'occupy') attack.occupied();
    if (mode === 'fortify') fortify.clear();
    refresh();
    if (remote?.winner) return;
    status.textContent = mode === 'fortify' ? `${troopLabel(count)} nach ${byId.get(id).name} verschoben. Festigen ist für diesen Zug abgeschlossen.`
      : mode === 'occupy'
      ? `${byId.get(id).name} mit ${troopLabel(count)} besetzt. Du kannst weitere Angriffe wählen.`
      : `${troopLabel(count)} auf ${byId.get(id).name} gesetzt. ${troopLabel(turn.remaining)} noch zu verteilen.`;
    document.querySelector(`[data-territory="${id}"]`).focus({ preventScroll: true });
  });
  async function advancePhase() {
    if (remote?.winner || remote?.conclusion) { showVictory(); return; }
    if (endingTurn) return;
    if (['fortify', 'ended'].includes(turn.phase)) { await endCurrentTurn(); return; }
    if (!turn.canAdvance) return;
    try { next.disabled = true; await turn.advance(); }
    catch (failure) { refresh(); hint.textContent = status.textContent = failure.message; return; }
    attack.clear();
    fortify.clear();
    closeDeployment();
    refresh();
    if (remote?.winner) return;
    status.textContent = turn.phase === 'attack' ? 'Alle Verstärkungen sind verteilt. Die Angriffsphase wurde erreicht.' : turn.phase === 'fortify' ? 'Die Angriffe wurden beendet. Festigen wurde erreicht.' : 'Der Zug wurde beendet.';
  }
  next.addEventListener('click', async () => {
    const attacked = remote ? remote.hasAttacked : Boolean(turn.lastBattle || turn.conqueredCount);
    if (turn.phase === 'attack' && turn.canAdvance && !attacked) {
      skipAttackKey = currentAttackKey();
      if (!skipAttackDialog.open) skipAttackDialog.showModal();
      return;
    }
    await advancePhase();
  });
  document.querySelector('#dismiss-turn-receipt').addEventListener('click', () => {
    hideTurnReceipt();
  });
  document.querySelector('#awarded-card').addEventListener('click', showHand);
  document.querySelector('#notice-open-cards').addEventListener('click', showHand);
  document.querySelector('#reset-turn').addEventListener('click', () => {
    turn.reset();
    attack.clear();
    fortify.clear();
    closeDeployment();
    receiptKey = ''; hideTurnReceipt();
    noticeKey = ''; clearTimeout(noticeTimer); noticeTimer = null;
    if (cardsExpanded) setCardsExpanded(false);
    refresh();
    status.textContent = 'Das Offline-Beispiel beginnt erneut. Alle Beispielkarten und Truppen sind zurückgesetzt.';
  });

  attack = createAttackControls({ turn, territories, armies, onChange: refresh, onOccupy: () => openAmountControls(byId.get(turn.pendingConquest.to), 'occupy') });
  fortify = createFortifyControls({ turn, territories, onChange: refresh, onMove: (territory, fromId) => openAmountControls(territory, 'fortify', fromId) });

  return {
    turn,
    attack,
    fortify,
    start() {
      // A saved result is already in the hand. Reloading must not award it again
      // visually; only results received after this page opens are presented.
      receiptKey = resultKey(remote?.lastTurnResult);
      refresh();
      if (remote) {
        let previousActor = turn.ownerId;
        let previousPhase = turn.phase;
        const sync = () => {
          if (turn.winner) { refresh(); return; }
          const setupFinished = previousPhase === 'setup' && turn.phase === 'reinforce';
          previousPhase = turn.phase;
          if (previousActor !== turn.ownerId || setupFinished) {
            previousActor = turn.ownerId;
            attack.clear({ keepDefense: true }); fortify.clear(); closeDeployment();
            if (cardsExpanded) setCardsExpanded(false);
          }
          refresh();
          // Resume an old saved attack once, without restoring its retired dialog.
          if (turn.canDefend && turn.diceMode !== 'manual' && !resolvingDefense) {
            resolvingDefense = true;
            turn.defend().then(refresh).catch(failure => {
              hint.textContent = status.textContent = failure.message;
            }).finally(() => { resolvingDefense = false; });
          }
        };
        turn.subscribe(sync);
        sync();
      }
    },
    selected(territory) {
      if (placingInitial || submittingAmount || autoAdvancing) return;
      if (remote && !turn.canAct) return;
      hideTurnReceipt();
      if (remote?.tradeInfo.mandatory) { showHand(); return; }
      if (turn.pendingConquest) return;
      if (editingAmount) closeDeployment();
      if (turn.phase === 'attack') { attack.selected(territory); return; }
      if (turn.phase === 'fortify') { fortify.selected(territory); return; }
      if (!territory) { refresh(); return; }
      if (!turn.canReinforce(territory.id)) {
        if (['setup', 'reinforce'].includes(turn.phase) && turn.remaining > 0) {
          hint.textContent = remote?.setupInfo?.target_owner === 'neutral' ? 'Wähle ein neutrales Land für die neutrale Starteinheit.' : turn.owner(territory.id) === turn.ownerId && remote ? turn.reinforcementDetail : 'Dieses Land gehört einer anderen Armee. Wähle ein eigenes Land.';
          status.textContent = hint.textContent;
        }
        return;
      }
      if (turn.phase === 'setup') { void placeInitial(territory); return; }
      hint.textContent = `Wähle die Verstärkung für ${territory.name} und bestätige sie.`;
      openAmountControls(territory);
    },
  };
}
