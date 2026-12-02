import * as THREE from './vendor/three/three.module.js';
import {BOARD_WIDTH,BOARD_DEPTH,BOARD_Y} from './territory-model.js';

// The actual image fills the reference opening, without generated ocean.
export function createWorldWindow(mapTexture,{miniatures=false}={}){
  const world=new THREE.Group();world.name='Original map through the reference opening';
  const material=new THREE.MeshBasicMaterial({map:mapTexture,toneMapped:false});
  const map=new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH,BOARD_DEPTH),material);
  map.name='Original geography and unchanged anchors';
  map.rotation.x=-Math.PI/2;map.position.y=BOARD_Y;world.add(map);
  if(mapTexture.userData?.detailsTexture){
    const lettering=new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH,BOARD_DEPTH),new THREE.MeshBasicMaterial({
      map:mapTexture.userData.detailsTexture,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    }));
    lettering.name='Lesbare Ländernamen und Reisezeichen';lettering.rotation.x=-Math.PI/2;
    lettering.position.y=BOARD_Y+.0005;lettering.renderOrder=0;world.add(lettering);
  }
  if(miniatures){
    const receiver=new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH,BOARD_DEPTH),new THREE.ShadowMaterial({color:'#211c16',opacity:.52,depthWrite:false}));
    receiver.name='Schlagschatten auf der unveränderten Spielkarte';receiver.rotation.x=-Math.PI/2;
    receiver.position.y=BOARD_Y+.001;receiver.receiveShadow=true;receiver.renderOrder=1;world.add(receiver);
  }
  return world;
}
