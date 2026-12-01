import {mountConquestButtons} from './game-buttons.js';
const markup = `
    <div class="table-backdrop" aria-hidden="true"></div>
    <canvas id="scene" aria-label="Räumliche Conquest-Karte auf dem festen Holztisch"></canvas>
    <svg id="attack-arrows" class="attack-arrows" aria-hidden="true"><g id="attack-paths"></g></svg>
      <div id="territories" class="territory-layer" role="group" aria-label="42 Länder – eigenes Land oder Angriffsziel auswählen"></div>
    <a id="table-back" class="table-back" href="/karten/welteroberung" hidden>← Lobby</a>
    <button id="surrender" class="surrender-button" type="button" hidden>Aufgeben</button>
    <dialog id="surrender-confirm" class="confirmation-dialog" aria-labelledby="surrender-title">
      <h2 id="surrender-title">Diesen Feldzug aufgeben?</h2>
      <p>Deine vorhandenen Truppen werden neutral und verteidigen ihre Länder. Sie erhalten keine Verstärkungen und greifen nicht mehr an. Du kannst danach weiter zusehen. Das lässt sich in dieser Partie nicht rückgängig machen.</p>
      <p id="surrender-error" role="alert"></p>
      <div class="dialog-actions"><button id="cancel-surrender" type="button" autofocus>Weiterspielen</button><button id="confirm-surrender" type="button">Ja, aufgeben</button></div>
    </dialog>
    <dialog id="skip-attack-confirm" class="confirmation-dialog" aria-labelledby="skip-attack-title">
      <h2 id="skip-attack-title">Sicher nicht angreifen?</h2>
      <p>Du hast in diesem Zug noch nicht angegriffen. Möchtest du direkt zum Festigen weitergehen?</p>
      <div class="dialog-actions"><button id="cancel-skip-attack" type="button" autofocus>Zurück zum Angriff</button><button id="confirm-skip-attack" type="button">Ja, zum Festigen</button></div>
    </dialog>
    <button id="review-mission" type="button" aria-label="Deinen Auftrag erneut ansehen" hidden>✦ Auftrag ansehen</button>
    <aside id="player-roster" class="player-roster" aria-label="Armeen am Tisch" role="list"></aside>
    <div class="country-navigation" aria-label="Land mit Tastatur auswählen">
      <label class="sr-only" for="territory-picker">Land auswählen</label>
      <select id="territory-picker" disabled><option value="">Land auswählen …</option></select>
      <button id="clear-selection" type="button" aria-label="Auswahl aufheben" hidden>×</button>
    </div>
    <p id="selection-status" class="sr-only" role="status" aria-live="polite"></p>
    <section id="turn-bar" class="turn-bar" aria-label="Zugleiste" data-phase="reinforce">
      <span id="turn-actor-name" class="turn-actor"></span>
      <div id="combat-intent" class="combat-intent" hidden>
        <div id="attack-dice-choice" class="attack-dice-choice" role="radiogroup" aria-label="Angriffswürfel wählen · Mausrad zurück verringert die Anzahl">
          <span class="dice-choice-label">Würfelanzahl</span><div class="dice-options"><button type="button" class="dice-choice" role="radio" data-dice-count="1" aria-label="Mit 1 Angriffswürfel" aria-checked="false">1</button><button type="button" class="dice-choice" role="radio" data-dice-count="2" aria-label="Mit 2 Angriffswürfeln" aria-checked="false">2</button><button type="button" class="dice-choice" role="radio" data-dice-count="3" aria-label="Mit 3 Angriffswürfeln" aria-checked="true">3</button></div>
          <span id="attack-dice-caption">3 Angriffswürfel</span>
        </div>
        <div class="combat-route">
          <div class="combat-country" aria-label="Angreifendes Land"><span id="attack-source-name"></span><strong id="attack-source-strength"></strong></div>
          <span class="combat-direction" aria-hidden="true">➜</span>
          <div class="combat-country combat-target" aria-label="Angegriffenes Land"><span id="attack-target-name"></span><strong id="attack-target-strength"></strong></div>
          <button id="attack-clear" type="button" aria-label="Angriffsziel abwählen" title="Ziel abwählen · dann zum Festigen weitergehen">×</button>
        </div>
      </div>
      <section id="battle-result" class="battle-result" hidden aria-label="Kampfergebnis" role="status"><div id="attack-roll-row" class="dice-row"><span>Angriff</span><div id="attacker-rolls" class="dice-values"></div></div><div id="defense-roll-row" class="dice-row"><span>Verteidigung</span><div id="defender-rolls" class="dice-values defense-dice"></div></div><p id="battle-summary"></p><p id="battle-outcome"></p></section>
    <section id="deployment-controls" class="deployment-controls" hidden aria-labelledby="deployment-land">
      <form id="deployment-form">
        <span id="deployment-purpose" class="dialog-eyebrow sr-only">Eigenes Land verstärken</span><h2 id="deployment-land"></h2>
        <p id="deployment-available"></p>
        <div class="amount-control"><button id="deployment-less" type="button" aria-label="Eine Truppe weniger">−</button><label><span id="deployment-amount-label" class="sr-only">Truppen zum Platzieren</span><input id="deployment-amount" type="number" min="1" max="6" step="1" value="1" inputmode="numeric" required autofocus></label><button id="deployment-more" type="button" aria-label="Eine Truppe mehr">+</button><button id="deployment-max" type="button" aria-label="Maximal mögliche Truppen wählen">Max</button></div>
        <label id="deployment-slider-label" class="sr-only" for="deployment-slider">Anzahl der Verstärkungen</label><input id="deployment-slider" type="range" min="1" max="6" step="1" value="1">
        <p id="deployment-preview"></p><p id="deployment-error" role="alert"></p>
        <div class="dialog-actions"><button id="cancel-deployment" type="button">Abbrechen</button><button id="confirm-deployment" type="submit" class="primary-action">1 Truppe setzen</button></div>
      </form>
    </section>
      <div class="phase-action"><div class="phase-heading"><strong id="turn-phase">Verstärken</strong></div><button id="next-phase" type="button" aria-describedby="turn-hint" disabled>Weiter zum Angriff</button><button id="roll-attack" type="button" aria-describedby="battle-outcome" hidden>Angreifen</button><button id="roll-defense" type="button" aria-describedby="battle-outcome" hidden>Verteidigen · würfeln</button></div>
      <div class="reinforcement-reserve"><strong id="reinforcements-left">6</strong><span id="reserve-caption">zu verteilen</span></div>
      <button id="reset-turn" class="reset-turn" type="button" aria-label="Offline-Beispiel neu starten" title="Offline-Beispiel neu starten">↻</button>
      <p id="turn-hint" class="turn-hint">Wähle ein eigenes Land und verteile deine Truppen.</p>
    </section>
    <p id="turn-status" class="sr-only" role="status" aria-live="polite"></p>
    <aside class="prototype-note">Offline-Vorschau <span>·</span> Beispielbelegung</aside>
    <aside id="turn-notice" class="turn-notice" aria-label="Du bist dran" role="status" aria-live="polite" hidden>
      <span class="turn-notice-eyebrow">Deine Armee ist bereit</span><h2>Du bist dran</h2>
      <div class="turn-notice-count"><strong id="turn-notice-armies">3</strong><span>Armeen zum Verteilen</span></div>
      <p id="turn-notice-detail"></p><button id="notice-open-cards" type="button" hidden>Zu den Karten</button>
    </aside>
    <aside id="turn-receipt" class="turn-receipt" aria-label="Erhaltene Länderkarte" aria-live="polite" hidden>
      <div class="turn-receipt-heading"><span>Neue Länderkarte</span><button id="dismiss-turn-receipt" type="button" aria-label="Kartenhinweis ausblenden">×</button></div>
      <button id="awarded-card" class="awarded-card" type="button" aria-label="Erhaltene Karte und Kartenhand vergrößern"></button><p id="turn-receipt-detail"></p>
    </aside>
    <section id="victory-result" class="victory-result" aria-labelledby="victory-title" hidden>
      <button id="close-victory" class="result-close" type="button" aria-label="Endstand einklappen">×</button>
      <span id="victory-mode" class="result-eyebrow">Feldzug beendet</span>
      <div class="victory-crown" aria-hidden="true">♛</div>
      <div id="winner-portrait" class="winner-portrait"></div>
      <h2 id="victory-title"></h2><p id="victory-reason"></p>
      <p id="victory-mission" class="victory-mission" hidden></p>
      <p id="victory-stats"></p>
      <div class="result-actions"><button id="finish-game" type="button">Zur Übersicht</button><button id="play-again" class="primary-action" type="button">Nochmal spielen</button></div>
    </section>
    <section id="card-hand" class="card-hand" aria-label="Deine Länderkarten" data-expanded="false">
      <button id="cards-toggle" type="button" aria-label="Karten einklappen" aria-expanded="false" aria-controls="hand-cards" hidden>×</button>
      <div id="hand-cards" class="hand-cards"></div>
      <section id="trade-panel" class="trade-panel" aria-label="Kartensatz mit der Bank tauschen" hidden>
        <button id="trade-cards" type="button" class="primary-action" disabled>Drei Karten auswählen</button>
      </section>
      <p id="trade-feedback" role="status" aria-live="polite" hidden></p>
    </section>
    <dialog id="mission-reveal" class="mission-reveal" aria-labelledby="mission-title">
      <span class="mission-seal" aria-hidden="true">✦</span><p class="mission-eyebrow">Nur für dich · streng geheim</p>
      <h2 id="mission-title">Dein Auftrag</h2><p id="mission-text"></p>
      <span class="mission-rule" aria-hidden="true"></span><p class="mission-footnote">Mit „Auftrag ansehen“ kannst du diese Karte jederzeit erneut öffnen.</p>
      <button id="accept-mission" type="button">Auftrag merken</button>
    </dialog>
    <div class="loading" id="loading" role="status"><span></span><p>Dein Tisch wird vorbereitet …</p></div>
    <div class="error" id="error" role="alert" hidden><h1>Die Ansicht konnte nicht geöffnet werden.</h1><p id="error-detail"></p><button type="button" id="reload">Erneut laden</button></div>
`;

export function mountTableSurface() {
  const surface = document.querySelector('.prototype');
  surface.innerHTML = markup;
  const table = document.createElement('div');
  table.className = 'table-layout';
  const boardFrame = document.createElement('section');
  boardFrame.className = 'table-frame board-frame';
  boardFrame.setAttribute('aria-label', 'Fester Spielrahmen');
  const board = document.createElement('section');
  board.id = 'board-viewport';
  board.className = 'board-viewport';
  board.setAttribute('aria-label', 'Spielbrett');
  const console = document.createElement('aside');
  console.className = 'table-frame command-console';
  console.setAttribute('aria-label', 'Spieler und Spielaktionen');
  const heading = document.createElement('header');
  heading.className = 'command-heading';
  heading.innerHTML = '<h1>Stormseed’s Conquest</h1><span>Schnellspiel</span>';
  const footer = document.createElement('footer');
  footer.className = 'console-footer';
  for (const selector of ['#attack-arrows', '#territories', '.country-navigation', '#selection-status']) {
    board.append(surface.querySelector(selector));
  }
  const links = document.createElement('div'); links.className = 'table-links';
  links.append(surface.querySelector('#table-back'), surface.querySelector('#review-mission'), surface.querySelector('#surrender'));
  footer.append(links, surface.querySelector('.prototype-note'));
  const inlay=document.createElement('section');inlay.className='command-inlay';
  const turnBar=surface.querySelector('#turn-bar');
  for(const selector of ['#turn-actor-name','#combat-intent','#battle-summary','#battle-outcome','#deployment-controls','.phase-action','.reinforcement-reserve','#reset-turn','#turn-hint'])inlay.append(surface.querySelector(selector));
  turnBar.append(inlay);
  console.append(heading, surface.querySelector('#player-roster'), surface.querySelector('#turn-bar'), footer);
  boardFrame.append(board);
  table.append(boardFrame, console);
  surface.append(table);
  return mountConquestButtons();
}
