import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from './vendor/three/three.module.js';
import {createWorldWindow} from './world-window.js';
import {fitWorldWindow,WINDOW_CORNERS,MAP_CROP} from './window-projection.js';
import {BOARD_WIDTH,BOARD_DEPTH,BOARD_Y,playableBoardPoints} from './territory-model.js';

test('The window contains only the original map, without generated sea or backing',()=>{
 const world=createWorldWindow(new THREE.Texture());assert.equal(world.children.length,1);
 assert.equal(world.children[0].material.transparent,false);
 assert.equal(world.children[0].geometry.parameters.width,BOARD_WIDTH);
});
test('The image corners fit the same oblique reference opening at every size',()=>{
 const camera=new THREE.PerspectiveCamera();fitWorldWindow(camera);
 const x=BOARD_WIDTH*(.5-MAP_CROP),z=BOARD_DEPTH*(.5-MAP_CROP);
 for(const [i,[a,b]] of [[-x,-z],[x,-z],[x,z],[-x,z]].entries()){
  const p=new THREE.Vector3(a,BOARD_Y,b).project(camera);
  assert.ok(Math.abs((p.x+1)/2-WINDOW_CORNERS[i][0])<1e-9);
  assert.ok(Math.abs((1-p.y)/2-WINDOW_CORNERS[i][1])<1e-9);
 }
});
test('All original country anchors, northern coast and full legend remain inside the opening',()=>{
 const camera=new THREE.PerspectiveCamera();fitWorldWindow(camera);
 for(const p of playableBoardPoints()){
  assert.ok(Math.abs(p.x)<BOARD_WIDTH*(.5-MAP_CROP));
  assert.ok(Math.abs(p.z)<BOARD_DEPTH*(.5-MAP_CROP));
  const point=new THREE.Vector3(p.x,p.y,p.z).project(camera);
  assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));
 }
 const before=camera.projectionMatrix.elements.slice();fitWorldWindow(camera);assert.deepEqual(before,camera.projectionMatrix.elements);
});
