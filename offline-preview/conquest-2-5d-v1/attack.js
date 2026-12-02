import { PREVIEW_ARMIES } from './territory-model.js';
import { setActionLabel } from './game-buttons.js';

export function enemyTargets(turn, sourceId) {
  if (!sourceId || turn.phase !== 'attack' || turn.troops(sourceId) < 2) return [];
  return turn.attackTargets(sourceId).filter(id => turn.owner(id) !== turn.owner(sourceId));
}

// The same flowing light ribbon is used for every projected route.
export function lightArrowPath(x1, y1, x2, y2, bend = 1, selected = false, route = null) {
  if (route?.length > 2) {
    // Keep a single continuous ribbon around bends, bridges and coastal routes.
    // Trimming happens only at the two counters, never at intermediate waypoints.
    const points = route.filter((p, i) => !i || Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1]) > .01);
    if (points.some(p => !p.every(Number.isFinite))) return null;
    const lengths = points.slice(1).map((p,i) => Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
    const length = lengths.reduce((a,b) => a+b,0);
    if (length < 12) return null;
    const trim = Math.min(20,length*.24), span = length-2*trim;
    const head = Math.min(selected?20:14,span*.44), wing = Math.min(selected?10:6,span*.21);
    function at(distance) {
      for (let i=0;i<lengths.length;i++) {
        if (distance<=lengths[i] || i===lengths.length-1) {
          const t=Math.min(1,distance/lengths[i]);
          return points[i].map((v,j)=>v+(points[i+1][j]-v)*t);
        }
        distance-=lengths[i];
      }
    }
    const start=at(trim),tip=at(length-trim),base=at(length-trim-head);
    const shaft=[start];let walked=0;
    for(let i=1;i<points.length;i++) {
      walked+=lengths[i-1];
      if(walked>trim && walked<length-trim-head)shaft.push(points[i]);
    }
    shaft.push(base);
    const size=Math.hypot(tip[0]-base[0],tip[1]-base[1]);
    if(size<.01)return null;
    const dx=(tip[0]-base[0])/size,dy=(tip[1]-base[1])/size;
    return {line:shaft.map((p,i)=>(i?'L ':'M ')+p.map(v=>v.toFixed(2)).join(' ')).join(' '),
      head:lightArrowHead(base[0],base[1],tip[0],tip[1],dx,dy,size,wing)};
  }
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!Number.isFinite(length) || length < 12) return null;
  const dx = (x2 - x1) / length, dy = (y2 - y1) / length, nx = -dy, ny = dx;
  const trim = Math.min(20, length * .24), span = length - 2 * trim;
  // Close counters need an arc beside their rims rather than a hidden arrow under both faces.
  const offset = Math.max(0, Math.min(14, (70 - length) * .4)) * bend;
  const sx = x1 + dx * trim + nx * offset, sy = y1 + dy * trim + ny * offset;
  const ex = x2 - dx * trim + nx * offset, ey = y2 - dy * trim + ny * offset;
  const head = Math.min(selected?20:14, span * .44), wing = Math.min(selected?10:6, span*.21);
  const bx = ex - dx * head, by = ey - dy * head;
  const curve = Math.min(7, span * .08) * bend;
  const mx = (sx + bx) / 2 + nx * curve, my = (sy + by) / 2 + ny * curve;
  const p = (x, y) => x.toFixed(2) + ' ' + y.toFixed(2);
  return {
    line: 'M ' + p(sx,sy) + ' Q ' + p(mx,my) + ' ' + p(bx,by),
    head: lightArrowHead(bx,by,ex,ey,dx,dy,head,wing),
  };
}

function lightArrowHead(bx,by,ex,ey,dx,dy,head,wing) {
  const nx=-dy,ny=dx,p=(x,y)=>x.toFixed(2)+' '+y.toFixed(2);
  return 'M '+p(bx+nx*wing,by+ny*wing)+' Q '+p(bx+dx*head*.45,by+dy*head*.45)+' '+p(ex,ey)
    +' Q '+p(bx+dx*head*.45,by+dy*head*.45)+' '+p(bx-nx*wing,by-ny*wing)
    +' Q '+p(bx+dx*2,by+dy*2)+' '+p(bx+nx*wing,by+ny*wing)+' Z';
}

export function createAttackControls({ turn, territories, onChange, onOccupy, armies = PREVIEW_ARMIES }) {
  const byId = new Map(territories.map(territory => [territory.id, territory]));
  const node = selector => document.querySelector(selector);
  const roll = node('#roll-attack'), defend = node('#roll-defense'), status = node('#turn-status');
  const diceButtons = [...document.querySelectorAll('[data-dice-count]')];
  let sourceId = null, targetId = null, count = 0, lastMaximum = 0, busy = false, restoring = true;
  let hint = '', feedback = '', result = null, seenBattle = 0;
  let inlayHeight=0,inlayWidth=0;
  const canAct = () => !turn.isRemote || turn.canAct;
  const maximum = () => sourceId ? Math.max(0, Math.min(3, turn.troops(sourceId) - 1)) : 0;
  const targets = () => !canAct() && turn.attackIntent !== undefined
    ? turn.attackIntent?.targets || [] : enemyTargets(turn, sourceId);
  const publish = () => { if (canAct()) turn.previewAttack?.(sourceId, targetId); };
  const resetDice = () => { count = lastMaximum = maximum(); };
  const hasPair = () => turn.phase === 'attack' && Boolean(sourceId && targetId);
  const ownDefense = () => Boolean(result?.defenderId && String(result.defenderId) === String(turn.inventoryOwnerId));

  function stabilizeInlay() {
    const active = turn.phase === 'attack';
    const inlay=node('.command-inlay');
    if(inlay?.getBoundingClientRect){
      const rect=inlay.getBoundingClientRect();
      if(!active||Math.abs(rect.width-inlayWidth)>.5){inlay.style.removeProperty('--command-min-height');inlayHeight=0;inlayWidth=rect.width;}
      if(active){inlayHeight=Math.max(inlayHeight,inlay.getBoundingClientRect().height);inlay.style.setProperty('--command-min-height',inlayHeight+'px');}
    }
  }
  globalThis.window?.addEventListener?.('resize',stabilizeInlay);
  function paint() {
    const active = turn.phase === 'attack', max = maximum();
    node('#combat-intent').hidden = !active || !sourceId;
    node('#attack-source-name').textContent = byId.get(sourceId)?.name || 'Eigenes Land wählen';
    node('#attack-source-strength').textContent = sourceId ? String(turn.troops(sourceId)) : '';
    node('#attack-target-name').textContent = byId.get(targetId)?.name || 'Feindland wählen';
    node('#attack-target-strength').textContent = targetId ? String(turn.troops(targetId)) : '';
    for (const [side,id] of [['source',sourceId],['target',targetId]]) {
      const army = id && (turn.armies || armies).find(row => row.id === turn.owner(id));
      node('#attack-' + side + '-strength').style.setProperty('--country-color', army?.color || '#b75c42');
    }
    node('#attack-clear').disabled = busy || !canAct() || Boolean(turn.battleRequest || turn.pendingConquest);
    node('#attack-clear').hidden = !canAct();
    node('#attack-dice-choice').hidden = !active || !sourceId || !max || !canAct() || Boolean(turn.pendingConquest || turn.battleRequest);
    node('#attack-dice-caption').textContent = count + ' Angriffswürfel';
    for (const button of diceButtons) {
      const value = Number(button.dataset.diceCount);
      button.hidden = value > max;
      button.disabled = busy || !canAct() || Boolean(turn.battleRequest || turn.pendingConquest);
      button.setAttribute('aria-checked', String(value === count));
      button.dataset.active = String(value <= count);
      button.tabIndex = value === count ? 0 : -1;
    }
    const defending = Boolean(turn.diceMode === 'manual' && turn.canDefend && turn.battleRequest);
    node('#turn-bar').dataset.pendingDefense = String(Boolean(turn.battleRequest));
    roll.hidden = !hasPair() || !canAct() || defending;
    roll.disabled = busy || !canAct() || Boolean(turn.battleRequest) || (!turn.pendingConquest && !targets().includes(targetId));
    setActionLabel(roll, busy ? 'Wird gewürfelt …' : turn.battleRequest ? 'Verteidigung abwarten' : turn.pendingConquest ? 'Truppen einrücken' : turn.diceMode === 'manual' ? 'Angreifen · würfeln' : 'Angreifen');
    defend.hidden = !defending;
    defend.disabled = busy;
    node('#battle-result').hidden = false;
    node('#battle-result').dataset.hasResult = String(Boolean(result || turn.lastBattle));
    node('#attack-roll-row').hidden = node('#defense-roll-row').hidden = false;
    if (!result && !turn.lastBattle && !turn.battleRequest) {
      showRolls('#attacker-rolls',[]);showRolls('#defender-rolls',[]);
      node('#battle-result').dataset.rollKey = 'ready:' + turn.turnNumber;
    }
    node('#battle-summary').textContent = result ? 'Verluste: Angriff ' + result.attackerLoss + ' · Verteidigung ' + result.defenderLoss : '';
    node('#battle-outcome').textContent = feedback;
  }
  function notify() { publish(); paint(); onChange(); }
  function showRolls(selector, values) {
    const host=node(selector),canvas=host.querySelector?.('canvas.dice-presentation');
    const children=values.map(value => {
      const die = document.createElement('span'); die.className = 'battle-die'; die.textContent = String(value); return die;
    });
    if(canvas)children.push(canvas);
    host.replaceChildren(...children);
  }
  function record(battle) {
    result = battle; seenBattle = battle.sequence || seenBattle;
    node('#battle-result').dataset.rollKey = 'battle:' + battle.sequence;
    delete node('#battle-result').dataset.pendingSequence;
    showRolls('#attacker-rolls', battle.attackRolls);
    showRolls('#defender-rolls', battle.defenseRolls);
    const land = byId.get(battle.to)?.name || 'Dein Land';
    feedback = ownDefense()
      ? battle.conquered ? land + ' verloren.' : battle.defenderLoss ? land + ' verteidigt · ' + battle.defenderLoss + (battle.defenderLoss === 1 ? ' Truppe verloren.' : ' Truppen verloren.') : land + ': Angriff abgewehrt.'
      : battle.conquered ? canAct() ? turn.pendingConquest ? 'Land erobert. Jetzt Truppen einrücken.' : 'Land besetzt. Du kannst weiter angreifen oder zum Festigen weitergehen.' : land + ' wurde erobert.' : turn.troops(sourceId) < 2 ? canAct() ? 'Eine Truppe bleibt zurück. Wähle ein anderes eigenes Land zum Angreifen oder gehe weiter zum Festigen.' : 'Eine Truppe bleibt zurück. Hier ist kein weiterer Angriff möglich.' : canAct() ? 'Du kannst erneut angreifen oder ein anderes Ziel wählen.' : 'Angriff abgeschlossen.';
    resetDice();
    status.textContent = 'Angriff ' + battle.attackRolls.join(', ') + ' · Verteidigung ' + battle.defenseRolls.join(', ') + '. ' + feedback;
  }
  function sync() {
    const battle = turn.lastBattle;
    if (battle && battle.sequence !== seenBattle && byId.has(battle.from) && byId.has(battle.to)) {
      sourceId = battle.from; targetId = battle.to; record(battle);
    }
    if (turn.phase !== 'attack') { sourceId = targetId = null; if (!battle && !ownDefense()) { result = null; feedback = ''; } restoring = false; paint(); return; }
    const request = turn.battleRequest || turn.pendingConquest;
    if (turn.attackIntent !== undefined && (!canAct() || restoring)) {
      sourceId = turn.attackIntent?.from || null;
      targetId = turn.attackIntent?.to || null;
      resetDice();
      if (result && sourceId && result.from !== sourceId && !ownDefense()) { result = null; feedback = ''; }
    }
    if (request && byId.has(request.from) && byId.has(request.to)) {
      sourceId = request.from; targetId = request.to; resetDice();
      if (turn.battleRequest) {
        count = turn.battleRequest.dice || count;
        const defender = (turn.armies || armies).find(army => army.id === String(turn.battleRequest.defender));
        feedback = turn.diceMode === 'manual' ? (turn.canDefend ? 'Du verteidigst. Würfle deine Verteidigungswürfel.' : (defender?.name || 'Die Gegenseite') + ' würfelt jetzt selbst.') : 'Die Verteidigung von ' + (defender?.name || 'der Gegenseite') + ' wird automatisch aufgelöst.';
        if (turn.battleRequest.attackRolls) {
          showRolls('#attacker-rolls', turn.battleRequest.attackRolls);showRolls('#defender-rolls',[]);
          node('#battle-result').dataset.rollKey = 'battle:' + turn.battleRequest.sequence;
          node('#battle-result').dataset.pendingSequence = String(turn.battleRequest.sequence);
        }
      }
    }
    restoring = false;
    if (battle && battle.sequence !== seenBattle && battle.from === sourceId && battle.to === targetId) record(battle);
    if (sourceId && !request && !busy) {
      if (turn.owner(sourceId) !== turn.ownerId) sourceId = targetId = null;
      else if (canAct() && targetId && !targets().includes(targetId)) targetId = null;
    }
    if (maximum() !== lastMaximum) resetDice();
    publish();
    paint();
  }
  function chooseDice(value) {
    if (busy || !canAct() || turn.phase !== 'attack' || turn.battleRequest || turn.pendingConquest) return;
    if (!Number.isInteger(value) || value < 1 || value > maximum()) return;
    count = value; paint();
  }
  function clear({ keepDefense = false } = {}) {
    sourceId = targetId = null; count = lastMaximum = 0; hint = '';
    if (!keepDefense || !ownDefense()) { feedback = ''; result = null; }
    seenBattle = turn.lastBattle?.sequence || result?.sequence || 0; restoring = false; paint();
  }
  for (const button of diceButtons) button.addEventListener('click', () => chooseDice(Number(button.dataset.diceCount)));
  node('#attack-dice-choice').addEventListener('wheel', event => {
    event.preventDefault(); event.stopPropagation();
    if (event.deltaY) chooseDice(count + (event.deltaY > 0 ? -1 : 1));
  }, { passive: false });
  node('#attack-dice-choice').addEventListener('keydown', event => {
    const directions = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
    if (event.key in directions) { event.preventDefault(); chooseDice(count + directions[event.key]); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); chooseDice(event.key === 'Home' ? 1 : maximum()); }
    else return;
    diceButtons.find(button => Number(button.dataset.diceCount) === count)?.focus();
  });
  node('#attack-clear').addEventListener('click', () => {
    if (busy || turn.battleRequest || turn.pendingConquest) return;
    targetId = null; result = null; feedback = ''; hint = ''; resetDice(); notify();
  });
  async function perform() {
    if (busy || !canAct() || !hasPair() || turn.battleRequest) return;
    if (turn.pendingConquest) { onOccupy(); return; }
    if (!targets().includes(targetId) || count < 1 || count > maximum()) return;
    busy = true; result = null; feedback = ''; notify();
    try {
      const battle = await turn.attack(sourceId, targetId, count);
      if (battle.pendingDefense) sync(); else record(battle);
    } catch (error) { feedback = error.message; }
    finally { busy = false; sync(); notify(); }
  }
  roll.addEventListener('click', perform);
  defend.addEventListener('click', async () => {
    if (busy || turn.diceMode !== 'manual' || !turn.canDefend || !turn.battleRequest) return;
    busy=true;paint();
    try { record(await turn.defend()); }
    catch(error) { feedback=error.message; }
    finally { busy=false;sync();onChange(); }
  });
  return {
    sync, clear, perform, chooseDice, stabilizeInlay,
    get sourceId() { return sourceId; }, get targetId() { return targetId; },
    get diceCount() { return count; }, get maxDice() { return maximum(); },
    get targets() { return targets(); }, get hasAction() { return hasPair(); },
    get hint() {
      if (sourceId && canAct() && !turn.pendingConquest && !turn.battleRequest && !targets().length) {
        return 'Von ' + byId.get(sourceId).name + ' ist kein Angriff möglich. Wähle ein anderes eigenes Land mit mindestens zwei Truppen und einem feindlichen Nachbarn – oder gehe weiter zum Festigen.';
      }
      return hint || 'Wähle ein eigenes Land mit mindestens zwei Truppen und einem feindlichen Nachbarland – oder gehe weiter zum Festigen.';
    },
    selected(territory) {
      if (busy || !canAct() || turn.battleRequest || turn.pendingConquest) return;
      result = null; feedback = ''; restoring = false;
      if (!territory) { clear(); notify(); return; }
      if (turn.owner(territory.id) === turn.ownerId) {
        sourceId = territory.id; targetId = null; resetDice();
        hint = targets().length ? territory.name + ': Wähle ein Land am Ende eines Angriffspfeils.' :
          'Von ' + territory.name + ' ist kein Angriff möglich. Wähle ein anderes eigenes Land mit mindestens zwei Truppen und einem feindlichen Nachbarn – oder gehe weiter zum Festigen.';
      } else if (sourceId && targets().includes(territory.id)) {
        targetId = targetId === territory.id ? null : territory.id; resetDice();
        hint = targetId ? byId.get(sourceId).name + ' → ' + territory.name + ': Angriff bereit.' : 'Zielwahl aufgehoben. Du kannst zum Festigen weitergehen.';
      } else { targetId = null; hint = sourceId ? 'Dieses Land ist kein angreifbarer feindlicher Nachbar.' : 'Wähle zuerst ein eigenes Ausgangsland.'; }
      notify(); status.textContent = hint;
    },
    occupied() { targetId = null; result = null; feedback = ''; resetDice(); hint = 'Land besetzt. Du kannst weiter angreifen oder zum Festigen weitergehen.'; },
  };
}
