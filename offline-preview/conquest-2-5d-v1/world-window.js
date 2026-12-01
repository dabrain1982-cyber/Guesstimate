import * as THREE from './vendor/three/three.module.js';
import {BOARD_WIDTH,BOARD_DEPTH,BOARD_Y} from './territory-model.js';

// The actual image fills the reference opening, without generated ocean.
export function createWorldWindow(mapTexture){
  const world=new THREE.Group();world.name='Original map through the reference opening';
  const material=new THREE.MeshBasicMaterial({map:mapTexture,toneMapped:false});
  const map=new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH,BOARD_DEPTH),material);
  map.name='Original geography and unchanged anchors';
  map.rotation.x=-Math.PI/2;map.position.y=BOARD_Y;world.add(map);
  return world;
}
