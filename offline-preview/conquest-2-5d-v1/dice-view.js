import * as THREE from './vendor/three/three.module.js';

// Presentation only: faces always come from the server's completed battle.
export const FACE_ROTATIONS = [
  [0,0,0], [-Math.PI/2,0,0], [0,Math.PI/2,0],
  [0,-Math.PI/2,0], [Math.PI/2,0,0], [0,Math.PI,0],
];
const PIPS = [
  [[0,0]], [[-1,-1],[1,1]], [[-1,-1],[0,0],[1,1]],
  [[-1,-1],[1,-1],[-1,1],[1,1]], [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
  [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]],
];
export function faceQuaternion(value) {
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Ungültiger Würfelwert.');
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(...FACE_ROTATIONS[value-1])).invert();
}
export const DICE_VIEW_POSITION = [0,7.8,5.4];
export function restingDieQuaternion(value, index = 0) {
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),index % 2 ? -.22 : .22);
  const faceUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
  return yaw.multiply(faceUp).multiply(faceQuaternion(value));
}
export function roundedDieGeometry() {
  const geometry = new THREE.BoxGeometry(1,1,1,10,10,10);
  const p = geometry.attributes.position, point = new THREE.Vector3(), inner = new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    inner.copy(point).clampScalar(-.39,.39);
    point.sub(inner).normalize().multiplyScalar(.11).add(inner);
    p.setXYZ(i,point.x,point.y,point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function rollPresentation(previous, next, now, reducedMotion = false) {
  return { key: next, start: previous !== undefined && previous !== next && !reducedMotion ? now : null };
}


export {createDicePresentation} from './table-dice-provider.js';

