import * as THREE from './vendor/three/three.module.js';
import { BOARD_Y, BOARD_WIDTH, boardPoint, boardRoute, buildPreviewTerritories, PREVIEW_ARMIES } from './territory-model.js';
import { createTurnControls } from './turn-controls.js';
import { lightArrowPath } from './attack.js';
import { createPieceMotion } from './piece-motion.js';
import { mountPieceFigure, setPieceCount } from './piece-figure.js';
import {createMiniatureFactory,createMiniatureMotion} from '../../../static/conquest/miniatures/army-miniatures.js';
import {armyDescription} from '../../../static/conquest/miniatures/army-composition.js';
import {cardArtForWorld} from './cards.js';

export function createTerritoryLayer({ world, scene, camera, canvas, render, remote = null, countersVisible = true,invalidateShadows=()=>{},playSound=()=>{},onFiguresChanged=()=>{} }) {
  const armies = remote?.armies || PREVIEW_ARMIES;
  const territories = buildPreviewTerritories(world).map(territory => remote ? {
    ...territory, owner: armies.find(army => army.id === remote.owner(territory.id)), armies: remote.troops(territory.id),
  } : territory);
  const byId = new Map(territories.map(territory => [territory.id, territory]));
  const layer = document.querySelector('#territories');
  const picker = document.querySelector('#territory-picker');
  const close = document.querySelector('#clear-selection');
  const status = document.querySelector('#selection-status');
  const group = new THREE.Group();
  group.name = `${territories.length} selectable territory counters`;
  layer.setAttribute('aria-label',`${territories.length} Länder – eigenes Land oder Angriffsziel auswählen`);
  group.visible = countersVisible;
  layer.hidden = !countersVisible;
  const entries = new Map();
  let selectedId = null;
  let turnControls;
  let pieceMotion;
  let lastActorId = null;
  let figureSignature='';
  const armyById = new Map(armies.map(army => [army.id, army]));
  const arrowSvg = document.querySelector('#attack-arrows');
  const arrowPaths = document.querySelector('#attack-paths');
  const arrowGroups = new Map();
  const figureStyle=world.presentation?.figureStyle||'fantasy';
  const physicalFigures=world.presentation?.figures==='miniatures';
  const createArmy=physicalFigures?createMiniatureFactory(THREE,()=>{invalidateShadows();render();},{style:figureStyle}):null;

  const baseGeometry = new THREE.CylinderGeometry(.145, .16, .055, 24);
  const ringGeometry = new THREE.RingGeometry(.20, .25, 40);
  ringGeometry.rotateX(-Math.PI / 2);
  const bronze = new THREE.MeshStandardMaterial({ color: '#b88d50', roughness: .42, metalness: .65 });

  function select(id) {
    const territory = byId.get(id);
    if (id && !territory) return;
    selectedId = territory?.id ?? null;
    picker.value = selectedId || '';
    close.hidden = !territory;
    status.textContent = territory
      ? territory.name + ': ' + turnControls.turn.troops(territory.id) + ' Truppen, Armee ' + armyById.get(turnControls.turn.owner(territory.id)).name + '.'
      : 'Auswahl aufgehoben.';
    turnControls.selected(territory);
    if (turnControls.turn.phase === 'attack') {
      selectedId = turnControls.attack.targetId || turnControls.attack.sourceId;
      picker.value = selectedId || '';
      close.hidden = !selectedId;
    }
    refreshAppearance();
  }

  for (const continent of world.continents) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = continent.name;
    for (const territory of territories.filter(item => item.continent.id === continent.id)) {
      optgroup.append(new Option(territory.name, territory.id));
    }
    picker.append(optgroup);
  }

  for (const territory of territories) {
    const { id, point, owner, armies, name } = territory;
    const troopLabel = `${armies} ${armies === 1 ? 'Truppe' : 'Truppen'}`;
    const counter = new THREE.Mesh(baseGeometry, bronze);
    counter.position.set(point.x, BOARD_Y + .032, point.z);
    counter.castShadow = true;
    counter.name = `Counter base: ${name}`;
    counter.visible = !physicalFigures&&world.presentation?.figures !== 'fantasy';
    group.add(counter);
    const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: '#ffe499', transparent: true, opacity: 1, depthWrite: false }));
    ring.position.set(point.x, BOARD_Y + .009, point.z);
    ring.visible = false;
    group.add(ring);

    // One accessible number face per physical base. Projection uses the same
    // camera as the board, so counters stay attached throughout the lean.
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'army-marker';
    button.dataset.territory = id;
    button.dataset.owner = owner.id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${name}, ${troopLabel}, Armee ${owner.name}`);
    button.title = `${name} · ${troopLabel} · ${owner.name}`;
    button.style.setProperty('--army-color', owner.color);
    button.style.setProperty('--army-ink', owner.ink);
    if(world.presentation?.figures==='fantasy') {
      mountPieceFigure(button,armies);
      button.style.setProperty('--piece-scale',territory.figureScale || 1);
    }
    let miniature=null;
    if(physicalFigures){
      button.classList.add('miniature-marker');
      const label=document.createElement('span');label.className='piece-count';button.append(label);
      miniature=createArmy(armies,owner.color);miniature.root.position.set(point.x,BOARD_Y+.004,point.z);group.add(miniature.root);
    }
    setPieceCount(button,armies);
    button.addEventListener('click', () => select(id));
    layer.append(button);
    entries.set(id, { button, ring,miniature, anchor: new THREE.Vector3(point.x, physicalFigures?BOARD_Y+.008:BOARD_Y + .065, point.z) });
  }
  scene.add(group);

  function refreshAppearance() {
      if (remote) for (const army of remote.armies) {
        if (armyById.has(army.id)) Object.assign(armyById.get(army.id), army);
        else armyById.set(army.id, army);
      }
      const { turn, attack, fortify } = turnControls;
      if (lastActorId && lastActorId !== turn.ownerId) {
        selectedId = null;
        picker.value = '';
        close.hidden = true;
      }
      lastActorId = turn.ownerId;
      const attacking = turn.phase === 'attack';
      const fortifying = turn.phase === 'fortify';
      if (attacking) {
        selectedId = attack.targetId || attack.sourceId;
        picker.value = selectedId || '';
        close.hidden = !selectedId;
      }
      const movement = fortifying ? fortify : attack;
      const targets = new Set(fortifying ? turn.fortifyTargets(fortify.sourceId) : attack.targets);
      for (const territory of territories) {
        const { button, ring,miniature } = entries.get(territory.id);
        const count = turn.troops(territory.id);
        const owner = armyById.get(turn.owner(territory.id));
        const troopLabel = `${count} ${count === 1 ? 'Truppe' : 'Truppen'}`;
        setPieceCount(button,count);
        button.setAttribute('aria-label', `${territory.name}, ${troopLabel}, Armee ${owner.name}`);
        button.title = `${territory.name} · ${troopLabel} · ${owner.name}`;
        button.dataset.owner = owner.id;
        if(miniature){
          if(miniature.setCount(count))invalidateShadows();miniature.setColor(owner.color);
          button.dataset.composition=armyDescription(count,figureStyle);button.title+=` · ${armyDescription(count,figureStyle)}`;
          button.setAttribute('aria-label',`${territory.name}, ${troopLabel}, ${armyDescription(count,figureStyle)}, Armee ${owner.name}`);
        }
        button.dataset.current = String(owner.id === turn.ownerId && turn.phase !== 'completed');
        button.style.setProperty('--army-color', owner.color);
        button.style.setProperty('--army-ink', owner.ink);
        const selected = territory.id === selectedId;
        const source = (attacking || fortifying) && territory.id === movement.sourceId;
        const attackTarget = attacking && (targets.has(territory.id) || (turn.battleRequest && territory.id === attack.targetId));
        const fortifyTarget = fortifying && targets.has(territory.id);
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('can-reinforce', turn.canReinforce(territory.id));
        button.classList.toggle('attack-source', attacking && source);
        button.classList.toggle('attack-target', attackTarget);
        button.classList.toggle('fortify-source', fortifying && source);
        button.classList.toggle('fortify-target', fortifyTarget);
        ring.visible = selected || source || attackTarget || fortifyTarget || (!physicalFigures&&world.presentation?.figures!=='fantasy' && owner.id === turn.ownerId && turn.phase !== 'completed');
        ring.material.color.set(fortifyTarget ? '#b9e7b1' : attackTarget ? '#ff9c68' : selected || source ? '#ffe499' : '#e6f1d8');
        ring.material.opacity = selected || source ? 1 : .8;
      }
      if(physicalFigures){
        const signature=territories.map(t=>turn.troops(t.id)).join(',');
        if(signature!==figureSignature){figureSignature=signature;onFiguresChanged([...entries.values()].map(e=>e.miniature.root));}
      }
      pieceMotion?.update({phase:turn.phase,board:Object.fromEntries(territories.map(t=>[t.id,{owner:turn.owner(t.id),armies:turn.troops(t.id)}])),
        sequence:Math.max(turn.lastBattle?.sequence||0,...(turn.battleEvents||[]).map(b=>b.sequence)),battle:turn.lastBattle,battles:turn.battleEvents||[]});
      render();
  }

  turnControls = createTurnControls({ territories, onChange: refreshAppearance, remote, armies, cardArt: cardArtForWorld(world),playSound });
  const miniatureMotion=physicalFigures?createMiniatureMotion({THREE,entries,group,createArmy,render:()=>{invalidateShadows();render();},
    routePoints:(from,to)=>boardRoute(world,from,to,BOARD_Y+.035)}):null;
  pieceMotion = createPieceMotion(layer,entries,{miniatures:miniatureMotion,routePoints(from,to){
    const points=boardRoute(world,from,to);
    return points?.map(point=>{const p=new THREE.Vector3(point.x,point.y,point.z).project(camera);
      return {left:(p.x+1)*canvas.clientWidth/2,top:(1-p.y)*canvas.clientHeight/2};});
  }});

  picker.disabled = false;
  picker.addEventListener('change', () => select(picker.value));
  close.addEventListener('click', () => {
    const last = selectedId;
    select(null);
    entries.get(last)?.button.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selectedId && !event.target.closest('dialog')) {
      const last = selectedId;
      select(null);
      entries.get(last)?.button.focus({ preventScroll: true });
    }
  });
  let pointerStart;
  canvas.addEventListener('pointerdown', event => {
    pointerStart = event.target.closest('button,input,select,a') ? null : [event.clientX, event.clientY];
  });
  canvas.addEventListener('pointerup', event => {
    if (pointerStart && Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) < 5 && selectedId) select(null);
    pointerStart = null;
  });

  if(physicalFigures){figureSignature=territories.map(t=>t.armies).join(',');onFiguresChanged([...entries.values()].map(e=>e.miniature.root));}
  return {
    startTurn() { turnControls.start(); },
    update() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const projected = new THREE.Vector3();
      for (const { button, anchor,miniature } of entries.values()) {
        projected.copy(anchor).project(camera);
        button.style.left = `${(projected.x + 1) * width / 2}px`;
        button.style.top = `${(1 - projected.y) * height / 2}px`;
        button.hidden = projected.z <= -1 || projected.z >= 1 || !!(miniature&&miniature.root.children.length===0);
        if(miniature&&!button.hidden){
          const box=new THREE.Box3().setFromObject(miniature.root),corners=[];
          for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
            const p=new THREE.Vector3(x,y,z).project(camera);corners.push([(p.x+1)*width/2,(1-p.y)*height/2]);
          }
          const countX=(projected.x+1)*width/2,countY=(1-projected.y)*height/2;
          const left=Math.min(countX-13,...corners.map(p=>p[0]))-3,top=Math.min(...corners.map(p=>p[1]))-3;
          button.style.left=`${left}px`;button.style.top=`${top}px`;
          button.style.width=`${Math.max(countX+13,...corners.map(p=>p[0]))-left+3}px`;
          button.style.height=`${Math.max(countY+9,...corners.map(p=>p[1]))-top+3}px`;
          button.style.setProperty('--count-left',`${countX-left}px`);button.style.setProperty('--count-top',`${countY-top-8}px`);
        }
      }
      arrowSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const phase = turnControls.turn.phase;
      const movement = phase === 'fortify' ? turnControls.fortify : turnControls.attack;
      const {sourceId, targetId} = movement;
      const routes = phase === 'attack' ? targetId ? [targetId] : [...turnControls.attack.targets] : [];
      if (phase === 'fortify' && targetId) routes.push(targetId);
      arrowSvg.classList.toggle('is-fortify', phase === 'fortify');
      const activeKeys = new Set();
      if (sourceId && ['attack','fortify'].includes(phase)) for (const destination of routes) {
        const from = boardPoint(sourceId, BOARD_Y + .07, world), to = boardPoint(destination, BOARD_Y + .07, world);
        const wraps = new Set([sourceId, destination]);
        const road=boardRoute(world,sourceId,destination);
        const segments = road ? [road] : wraps.has('alaska') && wraps.has('kamtschatka')
          ? [[from, { ...from, x: sourceId === 'alaska' ? -BOARD_WIDTH / 2 + .1 : BOARD_WIDTH / 2 - .1 }],
             [{ ...to, x: destination === 'alaska' ? -BOARD_WIDTH / 2 + .1 : BOARD_WIDTH / 2 - .1 }, to]]
          : [[from, to]];
        segments.forEach((route,index) => {
          const start=route[0],end=route.at(-1);
          const a = new THREE.Vector3(start.x,start.y,start.z).project(camera);
          const b = new THREE.Vector3(end.x,end.y,end.z).project(camera);
          const projectedRoute=road?route.map(point=>{
            const p=new THREE.Vector3(point.x,point.y,point.z).project(camera);
            return [(p.x+1)*width/2,(1-p.y)*height/2];
          }):null;
          const shape = lightArrowPath((a.x+1)*width/2,(1-a.y)*height/2,(b.x+1)*width/2,(1-b.y)*height/2,road?0:index%2?-1:1,destination===targetId,projectedRoute);
          if (!shape || a.z<=-1 || a.z>=1 || b.z<=-1 || b.z>=1) return;
          const key = phase + ':' + sourceId + ':' + destination + ':' + index;
          activeKeys.add(key);
          let view = arrowGroups.get(key);
          if (!view) {
            const group = document.createElementNS('http://www.w3.org/2000/svg','g');
            group.classList.add('combat-arrow'); group.dataset.source=sourceId; group.dataset.target=destination;
            const paths = ['arrow-aura','arrow-ribbon','arrow-core','arrow-flow','arrow-head'].map(name=>{
              const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('class',name);group.append(path);return path;
            });
            view={group,paths};arrowGroups.set(key,view);arrowPaths.append(group);
          }
          view.group.dataset.selected=String(destination===targetId);
          view.paths.forEach((path,i)=>path.setAttribute('d',i===4?shape.head:shape.line));
        });
      }
      for (const [key,view] of arrowGroups) if (!activeKeys.has(key)) {view.group.remove();arrowGroups.delete(key);}

    },
  };
}
