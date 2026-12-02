import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from './vendor/three/three.module.js';
import {layoutMapLabels,segmentHitsBox,overlaps,seaLandings,inside} from './map-texture.js';
import {loadMapTexture} from './map-texture.js';
import {createWorldWindow} from './world-window.js';
import {BOARD_Y,boardPoint,buildPreviewTerritories} from './territory-model.js';
import {fitWorldWindow,projectedArmyFootprints} from './window-projection.js';
import {createMiniatureFactory} from '../../static/conquest/miniatures/army-miniatures.js';

const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-54.json',import.meta.url)));
const {widths}=JSON.parse(readFileSync(new URL('./assets/map-label-metrics.json',import.meta.url)));
const camera=new THREE.PerspectiveCamera();fitWorldWindow(camera,{miniatures:true});
const makeArmy=createMiniatureFactory({...THREE,TextureLoader:class{load(){return new THREE.Texture();}}});
const figures=projectedArmyFootprints(buildPreviewTerritories(world).map(t=>{
  const army=makeArmy(t.id==='frostgrat'?20:t.armies,t.owner.color),p=boardPoint(t.id,BOARD_Y+.004,world);
  army.root.position.set(p.x,p.y,p.z);return army.root;
}),camera);
test('Automatic plaques reserve the authored name positions at measured and slightly wider font metrics',()=>{
  for(const scale of [1,1.02]){
    const labels=layoutMapLabels(world,t=>widths[t]*scale,{figures});
    assert.equal(labels.filter(l=>l.kind==='country').length,54);
    assert.equal(labels.filter(l=>l.kind==='region').length,7);
    for(const l of labels){
      if(!l.fixed)assert.equal(l.collisions,0,l.id);
      else assert.deepEqual([l.x,l.y],world.territories.find(t=>t.id===l.id).labelPosition);
      if(l.kind==='region'){assert.equal(l.figureHits,0,l.id);assert.equal(l.color,world.continents.find(r=>r.id===l.id).color);}
      assert.ok(l.bounds[0]>=34&&l.bounds[1]>=(l.fixed?23:32)&&l.bounds[2]<=1502&&l.bounds[3]<=992,l.id);
      if(!l.fixed)for(const b of world.presentation.borders)assert.equal(segmentHitsBox(...b.points,l.bounds,6),false,`${l.id}: ${b.owners}`);
      for(const other of labels)if(other!==l)assert.equal(overlaps(l.bounds,other.bounds,4),false,`${l.id}/${other.id}`);
    }
    const mammut=labels.find(l=>l.id==='mammutgrund');
    assert.equal(mammut.y,220,'Mammutgrund remains below its figures');
    assert.equal(labels.find(l=>l.id==='schwarzschmiede').text,'Schwarzschmiede');
  }
});
test('Requested downward corrections stay in their country and clear their own troops',()=>{
  const previous={schneehain:[701.48426,174.78419,10],heulgras:[1191.97518,300.01315,16],hochfrost:[922.20303,163.95868,32]};
  for(const [id,[oldX,oldY,delta]] of Object.entries(previous)){
    const row=world.territories.find(t=>t.id===id),[x,y]=row.labelPosition;
    assert.equal(x,oldX,id);assert.ok(Math.abs(y-oldY-delta)<.001,id);
    const half=(widths[row.name]*1.02+12)/2;
    for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)assert.ok(inside([x-half+i*half/2,y-11+j*5.5],row.parts),id);
    if(id==='heulgras'||id==='hochfrost'){
      const army=makeArmy(id==='heulgras'?1:7,'#dab249'),p=boardPoint(id,BOARD_Y+.004,world);
      army.root.position.set(p.x,p.y,p.z);
      for(const b of projectedArmyFootprints([army.root],camera))assert.equal(overlaps([x-half,y-11,x+half,y+11],b,2),false,id);
    }
  }
});
test('Every legal land edge has one sign on its shared border; closed pairs never get a gate',()=>{
  const land=world.presentation.routes.filter(r=>r.type!=='sea');assert.equal(land.length,84);
  for(const route of land){
    const p=route.crossing||route.opening;assert.ok(p,route.ends.join('/'));
    const borders=world.presentation.borders.filter(b=>[...b.owners].sort().join('|')===[...route.ends].sort().join('|'));
    assert.ok(borders.some(b=>segmentHitsBox(...b.points,[p[0]-.1,p[1]-.1,p[0]+.1,p[1]+.1])),route.ends.join('/'));
  }
  for(const b of world.presentation.blockades.filter(b=>!b.crossing))assert.ok(!land.some(r=>[...r.ends].sort().join('|')===[...b.ends].sort().join('|')));
  for(const r of land.filter(r=>r.crossing))for(const t of world.territories){
    const p=t.miniatureAnchor||t.anchor;
    assert.ok(Math.hypot(p[0]-r.crossing[0],p[1]-r.crossing[1])>36,`${r.id} hidden by ${t.id}'s count`);
  }
});
test('Sturmklippe lands directly in Silberhang; Frostgrat is no longer its neighbour',()=>{
  const ports=seaLandings(world);assert.equal(ports.length,16);
  const north=ports.filter(p=>p.route==='S6');assert.deepEqual(north.map(p=>p.country).sort(),['silberhang','sturmklippe']);
  const byId=Object.fromEntries(world.territories.map(r=>[r.id,r]));
  assert.ok(byId.sturmklippe.neighbors.includes('silberhang'));assert.ok(byId.silberhang.neighbors.includes('sturmklippe'));
  assert.ok(!byId.sturmklippe.neighbors.includes('frostgrat'));assert.ok(!byId.frostgrat.neighbors.includes('sturmklippe'));
  assert.ok(north.find(p=>p.country==='silberhang').point[0]<400);
});
test('Occupied-map lettering remains on the board, depth occluded by physical models',async()=>{
  const saved=globalThis.document,canvases=[];
  const context=()=>new Proxy({measureText:t=>({width:widths[t]||80}),createLinearGradient:()=>({addColorStop(){}})},
    {get(target,key){return key in target?target[key]:()=>{};},set(target,key,value){target[key]=value;return true;}});
  globalThis.document={fonts:{load:async()=>{}},createElement(){const c={width:0,height:0,getContext:()=>context()};canvases.push(c);return c;}};
  try{
    const original=new THREE.Texture({}),texture=await loadMapTexture({loadAsync:async()=>original},world,'unused');
    assert.equal(canvases.length,2);assert.equal(texture.image,canvases[0]);
    assert.equal(texture.userData.detailsTexture.image,canvases[1]);
    texture.userData.updateLabels(figures);
    const defaults=texture.userData.getLabels().map(l=>({...l}));assert.equal(defaults.length,61);
    const first=defaults[0];texture.userData.setLabelPositions({[first.id]:[first.x+10,first.y+20]});
    assert.equal(texture.userData.getLabels()[0].x,first.x+10);
    texture.userData.updateLabels([]);assert.equal(texture.userData.getLabels()[0].x,first.x+10,'Troop updates preserve edits');
    texture.userData.setLabelPositions({});assert.deepEqual(texture.userData.getLabels(),defaults,'Reset restores stable default placements');
    const board=createWorldWindow(texture,{miniatures:true}),labels=board.children.find(m=>m.material?.map===texture.userData.detailsTexture);
    assert.ok(labels);assert.equal(labels.position.y,BOARD_Y+.0005);assert.equal(labels.material.depthTest,true);
    assert.equal(labels.material.depthWrite,false);assert.equal(labels.material.transparent,true);assert.equal(labels.renderOrder,0);
    assert.equal(board.children.find(m=>m.material?.map===texture).position.y,BOARD_Y);
  }finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
});
