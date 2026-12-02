import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from './vendor/three/three.module.js';
import {armyComposition,armyDescription,formationSlots} from '../../static/conquest/miniatures/army-composition.js';
import {createOgreModel} from '../../static/conquest/miniatures/ogre-model.js';
import {createClassicModel} from '../../static/conquest/miniatures/classic-models.js';
import {createFantasyModel} from '../../static/conquest/miniatures/fantasy-models.js';
import {createMiniatureFactory} from '../../static/conquest/miniatures/army-miniatures.js';
import {fitWorldWindow} from './window-projection.js';
import {boardPoint,boardRoute,BOARD_Y} from './territory-model.js';

test('Army denominations preserve every troop through all exchanges and losses',()=>{
  for(let n=0;n<=1000;n++){
    const pieces=armyComposition(n);
    assert.equal(pieces.reduce((sum,p)=>sum+p.quantity*p.value,0),n);
    assert.ok(pieces.every(p=>Number.isSafeInteger(p.quantity)&&p.quantity>0));
    assert.ok((pieces.find(p=>p.type==='infantry')?.quantity||0)<5);
    assert.ok((pieces.find(p=>p.type==='cavalry')?.quantity||0)<2);
  }
  assert.equal(armyDescription(7),'1 Wolfsreiter + 2 Oger');
  assert.equal(armyDescription(9),'1 Wolfsreiter + 4 Oger');
  assert.equal(armyDescription(17),'1 Katapult + 1 Wolfsreiter + 2 Oger');
  assert.equal(armyDescription(20),'2 Katapulte');
  assert.deepEqual(armyComposition(0),[]);
  for(const n of [-1,.5,Infinity,NaN,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>armyComposition(n));
});

test('Every piece has a separate bounded place, including a large army',()=>{
  for(let n=0;n<=100;n++){
    const slots=formationSlots(n);assert.equal(slots.length,n);
    assert.equal(new Set(slots.map(p=>`${p.x},${p.z}`)).size,n);
    for(const slot of slots){assert.ok(Math.abs(slot.x)<.4&&Math.abs(slot.z)<.4);assert.ok(slot.scale>0&&slot.scale<=1);}
  }
});

test('Classic infantry, horse and gun are volumetric shared models with correct denominations',()=>{
  for(const type of ['infantry','cavalry','artillery']){
    const model=createClassicModel(THREE,type),copy=createClassicModel(THREE,type);
    const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    assert.ok(size.x>.4&&size.y>1&&size.z>.3,type);
    assert.equal(model.children.length,2);
    for(let i=0;i<2;i++){
      assert.equal(model.children[i].geometry,copy.children[i].geometry);
      assert.ok(model.children[i].castShadow&&model.children[i].receiveShadow);
      for(const key of ['position','normal','color'])assert.ok([...model.children[i].geometry.attributes[key].array].every(Number.isFinite));
    }
  }
  const make=createMiniatureFactory(THREE,()=>{},{style:'klassisch'}),army=make(17,'#ff0000');
  assert.deepEqual(army.root.children.map(p=>p.userData.value),[10,5,1,1]);
  assert.equal(armyDescription(17,'klassisch'),'1 Kanone + 1 Reiter + 2 Musketiere');
  assert.equal(armyDescription(20,'klassisch'),'2 Kanonen');
  army.setCount(7);assert.equal(army.root.children.length,3);
  army.setCount(0);assert.equal(army.root.children.length,0);army.dispose();
});

test('Every independent figure choice preserves the map positions, including legacy original anchors',()=>{
  for(const file of ['world.json','worlds/fantasy-v1.json','worlds/sturmreiche-54.json','worlds/sturmreiche-60.json']){
    const world=JSON.parse(readFileSync(new URL('../../static/conquest/'+file,import.meta.url)));
    for(const style of ['klassisch','fantasy','modern']){
      const selected=structuredClone(world);selected.presentation={...world.presentation,figureStyle:style,figures:style==='modern'?'chips':'miniatures'};
      for(const row of selected.territories){
        const point=boardPoint(row.id,BOARD_Y,selected);
        assert.ok(Object.values(point).every(Number.isFinite),`${file}/${style}/${row.id}`);
        if(file==='world.json')assert.deepEqual(point,boardPoint(row.id,BOARD_Y,world));
      }
    }
  }
});

test('Ogre is volumetric shared geometry with two draw calls, copies transform independently',()=>{
  const a=createOgreModel(THREE),b=createOgreModel(THREE);
  const size=new THREE.Box3().setFromObject(a).getSize(new THREE.Vector3());
  assert.ok(size.x>2&&size.y>3&&size.z>.8);
  assert.equal(a.children.length,2);
  a.children.forEach((mesh,i)=>{
    assert.ok(mesh.isMesh);assert.equal(mesh.geometry,b.children[i].geometry);
    for(const key of ['position','normal','color'])assert.ok([...mesh.geometry.attributes[key].array].every(Number.isFinite));
  });
  a.rotation.y=1;assert.equal(b.rotation.y,0);
  assert.ok(a.children.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0)<30000);
});

test('Model height projects above the unchanged accepted map at all 54 country anchors',()=>{
  const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-54.json',import.meta.url)));
  const oldCamera=new THREE.PerspectiveCamera(),camera=new THREE.PerspectiveCamera();
  fitWorldWindow(oldCamera);fitWorldWindow(camera,{miniatures:true});
  for(const row of world.territories){
    const point=boardPoint(row.id,BOARD_Y,world),base=new THREE.Vector3(point.x,point.y,point.z);
    const before=base.clone().project(oldCamera),after=base.clone().project(camera),head=base.clone().add(new THREE.Vector3(0,.4,0)).project(camera);
    assert.ok(Math.abs(before.x-after.x)<1e-10&&Math.abs(before.y-after.y)<1e-10,row.id);
    assert.ok(head.y>after.y+.05,row.id);assert.ok(Math.abs(head.z)<1);
  }
});

test('Rendered armies exchange physical pieces on gains, losses and ownership changes',()=>{
  const graphics={...THREE,TextureLoader:class{load(){return new THREE.Texture();}}};
  const make=createMiniatureFactory(graphics),army=make(0,'#ff0000');
  for(const count of [1,4,5,7,10,9,0,17,20]){
    army.setCount(count);
    assert.equal(army.root.children.reduce((sum,piece)=>sum+piece.userData.value,0),count);
    if(count===7)assert.deepEqual(army.root.children.map(p=>p.userData.type),['cavalry','infantry','infantry']);
    if(count===0)assert.equal(army.root.children.length,0);
    const same=army.root.children.slice();assert.equal(army.setCount(count),false);assert.deepEqual(army.root.children,same);
  }
  army.setColor('#00ff00');
  for(const piece of army.root.children)assert.equal(piece.children[0].material.color.getHexString(),'00ff00');
  const other=make(1,'#0000ff');assert.equal(other.root.children[0].children[0].material.color.getHexString(),'0000ff');
  assert.notEqual(other.root.children[0].children[0].material,army.root.children[0].children[0].material);
  army.dispose();other.dispose();
});

test('Edge miniatures and route approaches stay in their country and end at the visible army',()=>{
  const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-54.json',import.meta.url)));
  function inside([x,y],poly){
    let result=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,ay]=poly[i],[bx,by]=poly[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)result=!result;
    }
    return result;
  }
  for(const row of world.territories.filter(t=>t.miniatureAnchor)){
    for(let i=0;i<=100;i++){
      const p=row.anchor.map((v,k)=>v+(row.miniatureAnchor[k]-v)*i/100);
      assert.ok(row.parts.some(part=>inside(p,part)),row.id);
    }
    for(const to of row.neighbors){
      const road=boardRoute(world,row.id,to),reverse=boardRoute(world,to,row.id);
      const point=boardPoint(row.id,BOARD_Y+.07,world);
      assert.deepEqual(road[0],point);assert.deepEqual(reverse.at(-1),point);
    }
  }
});

test('Larger northern ogres and formations remain below the top of the frame',()=>{
  const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-54.json',import.meta.url)));
  const camera=new THREE.PerspectiveCamera();fitWorldWindow(camera,{miniatures:true});
  const make=createMiniatureFactory({...THREE,TextureLoader:class{load(){return new THREE.Texture();}}});
  for(const row of world.territories.filter(t=>t.anchor[1]<170)){
    for(const count of [1,4,9,17]){
      const army=make(count),p=boardPoint(row.id,BOARD_Y,world);
      army.root.position.set(p.x,p.y,p.z);army.root.updateMatrixWorld(true);
      const vertex=new THREE.Vector3();
      army.root.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const positions=mesh.geometry.attributes.position;
        for(let i=0;i<positions.count;i++){
          vertex.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).project(camera);
          assert.ok((1-vertex.y)/2>.064,`${row.id}, ${count} troops clipped at the top`);
        }
      });
      army.dispose();
    }
  }
});


test('Wolf rider and catapult have full rear geometry, shared meshes and no flat artwork',()=>{
  for(const type of ['cavalry','artillery']){
    const a=createFantasyModel(THREE,type),b=createFantasyModel(THREE,type);
    const box=new THREE.Box3().setFromObject(a),size=box.getSize(new THREE.Vector3());
    assert.ok(size.x>.6&&size.y>1.8&&size.z>1.4,type);
    assert.ok(box.min.z<-.6&&box.max.z>.6,type+' front and rear');
    assert.equal(a.children.length,2);
    assert.equal(a.userData.value,type==='cavalry'?5:10);
    let triangles=0;
    a.children.forEach((mesh,i)=>{
      assert.equal(mesh.geometry,b.children[i].geometry);assert.equal(mesh.material,b.children[i].material);
      assert.equal(mesh.material.map,null);assert.ok(mesh.castShadow&&mesh.receiveShadow);
      for(const key of ['position','normal','color'])assert.ok([...mesh.geometry.attributes[key].array].every(Number.isFinite));
      triangles+=mesh.geometry.attributes.position.count/3;
    });
    assert.ok(triangles<30000,type+' geometry budget');
    a.rotation.y=1;assert.equal(b.rotation.y,0);
  }
  const army=createMiniatureFactory(THREE)(17);
  for(const piece of army.root.children){
    assert.equal(piece.children.at(-1).children.length,2);
    piece.traverse(mesh=>{if(mesh.isMesh)assert.notEqual(mesh.geometry.type,'PlaneGeometry');});
  }
  army.dispose();
});
