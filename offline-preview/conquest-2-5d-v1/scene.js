import * as THREE from './vendor/three/three.module.js';
import { fitWorldWindow,projectedArmyFootprints,homography,WINDOW_CORNERS,MAP_CROP } from './window-projection.js';
import { createTerritoryLayer } from './territories.js';
import { BOARD_WIDTH, BOARD_DEPTH, BOARD_Y } from './territory-model.js';

import { createDicePresentation } from './dice-view.js';
import { createWorldWindow } from './world-window.js';
import { mountTableSurface } from './table-surface.js';
import { createRemoteTurn } from './remote-turn.js';
import { loadMapTexture } from './map-texture.js?v=61';
import {bindTableSound} from '../../../static/conquest/audio/scene-sound.js';
import {mountLabelEditor} from '../../../static/conquest/label-editor.js';
const buttonsReady=mountTableSurface();
const config = JSON.parse(document.querySelector('#conquest-config')?.textContent || 'null');
// A labelled, read-only design page may show the new landscape in this exact
// table. Saved games choose their persisted map and its geographic anchors.
const fantasyDesign = config?.designPreview === 'fantasy-landscape-v1'
  && config?.gameKey === 'readonly-review-fantasy'
  && location.pathname.endsWith('/static/conquest/fantasy-design.html');
const gameSound=fantasyDesign?null:bindTableSound(config);
const canvas = document.querySelector('#scene');
const boardViewport = document.querySelector('#board-viewport');
const tableLayout = document.querySelector('.table-layout');
const loading = document.querySelector('#loading');
const errorPanel = document.querySelector('#error');
const boardWidth = BOARD_WIDTH;
const boardDepth = BOARD_DEPTH;
const tabletopY = 2.85;
const tableWidth = boardWidth + 1.1;
const tableDepth = boardDepth + 1.1;
const target = new THREE.Vector3(0, tabletopY, 0);
let cameraFrameKey;
let renderer;
let scene;
let camera;
let ready = false;
let territoryLayer;
let dicePresentation;
let animationFrame = null;
let miniatureFigures=false;
let miniatureShadowsDirty=true;

function reportError(error) {
  console.error(error);
  loading.hidden = true;
  errorPanel.hidden = false;
  document.querySelector('#error-detail').textContent =
    error?.code==='CONQUEST_MAP_LOAD_FAILED'
      ? 'Das Kartenbild konnte nicht geladen werden. Bitte lade die Seite erneut.'
      : 'Die Spielansicht konnte nicht vollständig geladen werden. Bitte lade die Seite erneut.';
}

document.querySelector('#reload').addEventListener('click', () => location.reload());

// Procedural material textures are native parts of the 3D objects, not
// stretched copies of the room photo. The turn adapter supplies game state.
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeWoodTexture() {
  const surface = document.createElement('canvas');
  surface.width = 1024;
  surface.height = 512;
  const ctx = surface.getContext('2d');
  const random = seededRandom(317);
  ctx.fillStyle = '#764121';
  ctx.fillRect(0, 0, surface.width, surface.height);
  for (let row = 0; row < 1100; row++) {
    const y = random() * 512;
    const bend = random() * 12 + 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 16) {
      ctx.lineTo(x, y + Math.sin(x / (90 + random() * 8) + y * .02) * bend);
    }
    ctx.strokeStyle = row % 4 === 0 ? `rgba(226,157,80,${random() * .18})` : `rgba(28,11,4,${random() * .22})`;
    ctx.lineWidth = random() * 1.8 + .2;
    ctx.stroke();
  }
  for (let i = 0; i < 14000; i++) {
    const x = random() * 1024;
    const y = random() * 512;
    ctx.fillStyle = random() > .5 ? '#e1b57513' : '#18090518';
    ctx.fillRect(x, y, random() * 4 + 1, .6);
  }
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function octagon(width, depth, cut) {
  const x = width / 2;
  const z = depth / 2;
  return new THREE.Shape([
    new THREE.Vector2(-x + cut, -z), new THREE.Vector2(x - cut, -z),
    new THREE.Vector2(x, -z + cut), new THREE.Vector2(x, z - cut),
    new THREE.Vector2(x - cut, z), new THREE.Vector2(-x + cut, z),
    new THREE.Vector2(-x, z - cut), new THREE.Vector2(-x, -z + cut),
  ]);
}

function horizontalSolid(shape, depth, y, material, bevel = .04) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1, bevelEnabled: bevel > 0,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeTable(mapTexture, woodTexture, fixedFrame = false) {
  if (fixedFrame) return createWorldWindow(mapTexture,{miniatures:miniatureFigures});
  const table = new THREE.Group();
  table.name = 'Conquest table';
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(boardWidth, boardDepth),
    new THREE.MeshBasicMaterial({ map: mapTexture, toneMapped: false }),
  );
  board.name = 'Unchanged Conquest colour map';
  board.rotation.x = -Math.PI / 2;
  board.position.y = BOARD_Y;
  table.add(board);

  const wood = new THREE.MeshStandardMaterial({ map: woodTexture, roughness: .6, metalness: .04 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#382218', roughness: .68 });
  const brass = new THREE.MeshStandardMaterial({ color: '#b98246', metalness: .65, roughness: .37 });
  table.add(horizontalSolid(octagon(tableWidth - .2, tableDepth - .2, .3), .62, tabletopY - .86, darkWood));
  table.add(horizontalSolid(octagon(tableWidth, tableDepth, .34), .24, tabletopY - .24, wood, .055));

  const trim = new THREE.Shape([
    new THREE.Vector2(-boardWidth / 2 - .085, -boardDepth / 2 - .085),
    new THREE.Vector2(boardWidth / 2 + .085, -boardDepth / 2 - .085),
    new THREE.Vector2(boardWidth / 2 + .085, boardDepth / 2 + .085),
    new THREE.Vector2(-boardWidth / 2 - .085, boardDepth / 2 + .085),
  ]);
  trim.holes.push(new THREE.Path([
    new THREE.Vector2(-boardWidth / 2, -boardDepth / 2),
    new THREE.Vector2(-boardWidth / 2, boardDepth / 2),
    new THREE.Vector2(boardWidth / 2, boardDepth / 2),
    new THREE.Vector2(boardWidth / 2, -boardDepth / 2),
  ]));
  table.add(horizontalSolid(trim, .012, tabletopY + .062, brass, 0));

  const legHeight = tabletopY - .6;
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.25, .36, legHeight, 4), wood);
      leg.rotation.y = Math.PI / 4;
      leg.position.set(xSign * (tableWidth / 2 - .85), legHeight / 2, zSign * (tableDepth / 2 - .85));
      leg.castShadow = true;
      table.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(.365, .37, .16, 4), brass);
      foot.rotation.y = Math.PI / 4;
      foot.position.set(leg.position.x, .1, leg.position.z);
      table.add(foot);
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 8), brass);
      bolt.scale.y = .35;
      bolt.position.set(xSign * (tableWidth / 2 - .23), tabletopY + .065, zSign * (tableDepth / 2 - .23));
      table.add(bolt);
    }
  }
  return table;
}

// Each visible surface has one material. There is no projected carpet/photo
// blend and no timber fallback outside a photograph's rectangular boundary.
function buildRoom(wallTexture, furnitureTexture, rugTexture) {
  const room = scene;
  rugTexture.repeat.set(10, 10);
  const floorMaterial = new THREE.MeshBasicMaterial({ map: rugTexture, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 12;
  floor.name = 'Room floor';
  room.add(floor);

  const wallSectionWidth = 32;
  const wallWidth = wallSectionWidth * 3;
  const wallHeight = wallSectionWidth * wallTexture.image.height / wallTexture.image.width;
  wallTexture.wrapS = THREE.MirroredRepeatWrapping;
  wallTexture.repeat.x = 3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth, wallHeight),
    new THREE.MeshBasicMaterial({ map: wallTexture, toneMapped: false }));
  back.position.set(0, wallHeight / 2, -12);
  back.name = 'Complete panoramic room wall';
  room.add(back);

  const furnitureRegions = [
    { box: [44, 55, 894, 704], x: -8.8, z: -8.5, yaw: .08 },
    { box: [1155, 55, 2007, 711], x: 8.8, z: -8.5, yaw: -.08 },
  ];
  for (const region of furnitureRegions) {
    const [left, top, right, bottom] = region.box;
    const texture = furnitureTexture.clone();
    texture.repeat.set((right - left) / texture.image.width, (bottom - top) / texture.image.height);
    texture.offset.set(left / texture.image.width, 1 - bottom / texture.image.height);
    texture.needsUpdate = true;
    const height = 4.8;
    const width = height * (right - left) / (bottom - top);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .08, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    card.position.set(region.x, height / 2 - .08, region.z);
    card.rotation.y = region.yaw;
    card.name = 'Separate leather chair and lamp card';
    room.add(card);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#100904', opacity: .3 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .008;
  shadow.receiveShadow = true;
  room.add(shadow);
}

function frameView() {
  // One reference perspective. Only resizing fits the opening again.
  const width = boardViewport.clientWidth;
  const height = boardViewport.clientHeight;
  if (width < 50 || height < 50) return false;
  const frameKey = `${width}:${height}`;
  if (frameKey !== cameraFrameKey) {
    fitWorldWindow(camera,{miniatures:miniatureFigures});
    cameraFrameKey = frameKey;
  }
  return true;
}

function render() {
  if (!ready) return;
  if (!frameView()) return;
  const animating = dicePresentation?.render(performance.now());
  const rect = boardViewport.getBoundingClientRect();
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight);
  renderer.clear();
  renderer.setViewport(rect.left, canvas.clientHeight - rect.bottom, rect.width, rect.height);
  const bounds=tableLayout.getBoundingClientRect();
  const left=Math.max(rect.left,bounds.left+tableLayout.clientLeft,0);
  const right=Math.min(rect.right,bounds.left+tableLayout.clientLeft+tableLayout.clientWidth,canvas.clientWidth);
  const top=Math.max(rect.top,bounds.top+tableLayout.clientTop,0);
  const bottom=Math.min(rect.bottom,bounds.top+tableLayout.clientTop+tableLayout.clientHeight,canvas.clientHeight);
  renderer.setScissorTest(true);
  if(right>left && bottom>top){
    renderer.setScissor(left,canvas.clientHeight-bottom,right-left,bottom-top);
    if(miniatureFigures&&miniatureShadowsDirty){renderer.shadowMap.needsUpdate=true;miniatureShadowsDirty=false;}
    renderer.render(scene, camera);
  }
  renderer.setScissorTest(false);
  territoryLayer?.update();
  if (animating && animationFrame === null) animationFrame = requestAnimationFrame(() => { animationFrame = null; render(); });
}

function resize() {
  if (!ready || canvas.clientWidth < 1 || canvas.clientHeight <= 40) return;
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  render();
}

async function main() {
  await buttonsReady;
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setClearColor('#000000', 0);
  renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1), 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  renderer.autoClear = false;
  camera = new THREE.PerspectiveCamera(40, 1, .15, 200);

  const loader = new THREE.TextureLoader();
  const world = await fetch(config?.worldUrl || new URL('./assets/world.json', import.meta.url).href).then(response => {
      if (!response.ok) throw new Error('Die Gebietsdaten konnten nicht geladen werden.');
      return response.json();
    });
  world.presentation ||= {};
  if(config?.figureStyle){
    world.presentation.figureStyle=config.figureStyle;
    world.presentation.figures=config.figureStyle==='modern'?'chips':'miniatures';
  }
  if(world.presentation?.tableAspect){
    const surface=document.querySelector('.prototype');
    surface.style.setProperty('--scene-aspect',world.presentation.tableAspect);
    surface.style.setProperty('--board-share',`${world.presentation.tableAspect-.605}fr`);
  }
  const mapTexture = fantasyDesign ? await loader.loadAsync(new URL('../../../static/conquest/ui/fantasy-landscape-draft-v1.png',import.meta.url).href)
    : await loadMapTexture(loader, world, new URL('./assets/karte.png', import.meta.url).href);
  mapTexture.colorSpace = THREE.SRGBColorSpace;
  mapTexture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  miniatureFigures=world.presentation?.figures==='miniatures';
  fitWorldWindow(camera,{miniatures:miniatureFigures});
  if(miniatureFigures)renderer.toneMappingExposure=1.13;
  // The same fixed opening uses each complete original illustration.
  scene.add(makeTable(mapTexture, null, true));
  const remote = config ? createRemoteTurn(config, world) : null;
  territoryLayer = createTerritoryLayer({ world, scene, camera, canvas: boardViewport, render, remote, countersVisible:!fantasyDesign,
    onFiguresChanged:roots=>mapTexture.userData.updateLabels?.(projectedArmyFootprints(roots,camera,world.presentation.width||1536,world.presentation.height||1024)),
    playSound:(id,options)=>void gameSound?.play(id,options),
    invalidateShadows(){miniatureShadowsDirty=true;} });
  if (config) {
    document.querySelector('#table-back').hidden = false;
    document.querySelector('#table-back').href = config.backUrl;
    document.querySelector('.prototype-note').textContent = 'Lokaler Entwickler-Test · Du steuerst alle Testarmeen';
    document.querySelector('.prototype-note').hidden = !config.game.developer;
    document.querySelector('#reset-turn').hidden = true;
  }

  scene.add(new THREE.HemisphereLight(miniatureFigures?'#d9e3eb':'#ffeac9', miniatureFigures?'#322b22':'#35251a', miniatureFigures?1.5:2.1));
  const light = new THREE.DirectionalLight('#fff2dc', miniatureFigures?3.5:3.0);
  light.position.set(miniatureFigures?-5:-7,miniatureFigures?14:18,10);
  if(miniatureFigures){light.target.position.set(0,BOARD_Y,0);scene.add(light.target);
    const rim=new THREE.DirectionalLight('#b7c9e2',.85);rim.position.set(7,11,-8);scene.add(rim);}
  light.castShadow = true;
  light.shadow.mapSize.set(miniatureFigures?2048:1024,miniatureFigures?2048:1024);
  const shadowExtent=miniatureFigures?9:12;
  Object.assign(light.shadow.camera, { left: -shadowExtent, right: shadowExtent, top: shadowExtent, bottom: -shadowExtent, near: 1, far: 50 });
  light.shadow.bias = miniatureFigures?-.00012:-.0005;
  light.shadow.normalBias = miniatureFigures?.003:.025;
  scene.add(light);
  territoryLayer.startTurn();
  if(world.presentation.labelStyle&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
    const {width:w,height:h}=world.presentation,c=MAP_CROP;
    const corners=[[c*w,c*h],[(1-c)*w,c*h],[(1-c)*w,(1-c)*h],[c*w,(1-c)*h]];
    const forward=homography(corners,WINDOW_CORNERS),back=homography(WINDOW_CORNERS,corners);
    const project=(m,x,y)=>{const d=m[6]*x+m[7]*y+1;return [(m[0]*x+m[1]*y+m[2])/d,(m[3]*x+m[4]*y+m[5])/d];};
    let storage;try{storage=localStorage;}catch{}
    mountLabelEditor({world,texture:mapTexture,viewport:boardViewport,toMap:(x,y)=>project(back,x,y),toScreen:(x,y)=>project(forward,x,y),render,storage});
  }
  dicePresentation = createDicePresentation(renderer,remote);
  ready = true;
  loading.hidden = true;
  resize();
  renderer.shadowMap.autoUpdate = false;
  document.body.dataset.ready = 'true';
}

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  reportError(new Error('WebGL context lost'));
});
window.addEventListener('resize', resize);
new ResizeObserver(() => render()).observe(boardViewport);
document.querySelector('.table-layout').addEventListener('scroll', render, {passive: true});
main().catch(reportError);
