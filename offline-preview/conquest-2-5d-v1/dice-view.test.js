import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion,Euler} from './vendor/three/three.module.js';
import {FACE_ROTATIONS,faceQuaternion,restingDieQuaternion,DICE_VIEW_POSITION,roundedDieGeometry,rollPresentation} from './dice-view.js';

test('Each server face, including opposite faces, is presented towards the viewer',()=>{
  for(let value=1;value<=6;value++){
    const face=new Quaternion().setFromEuler(new Euler(...FACE_ROTATIONS[value-1]));
    const normal=new Vector3(0,0,1).applyQuaternion(face).applyQuaternion(faceQuaternion(value));
    assert.ok(normal.distanceTo(new Vector3(0,0,1))<1e-10);
  }
  for(const [a,b] of [[1,6],[2,5],[3,4]]){
    const normal=value=>new Vector3(0,0,1).applyEuler(new Euler(...FACE_ROTATIONS[value-1]));
    assert.ok(normal(a).dot(normal(b))<-.999);
  }
  for(const value of [0,7,1.5,NaN])assert.throws(()=>faceQuaternion(value));
});

test('The counted result is the upward face of a resting die, with the camera showing that face most clearly',()=>{
  const up=new Vector3(0,1,0),camera=new Vector3(...DICE_VIEW_POSITION).normalize();
  assert.ok(camera.dot(up)>.8);
  assert.ok(camera.dot(up)>camera.dot(new Vector3(0,0,1)));
  for(let index=0;index<3;index++)for(let value=1;value<=6;value++){
    const pose=restingDieQuaternion(value,index);
    const normal=new Vector3(0,0,1).applyEuler(new Euler(...FACE_ROTATIONS[value-1])).applyQuaternion(pose);
    assert.ok(normal.distanceTo(up)<1e-10,`die ${index}, result ${value}`);
    const bottom=new Vector3(0,0,1).applyEuler(new Euler(...FACE_ROTATIONS[6-value])).applyQuaternion(pose);
    assert.ok(bottom.distanceTo(new Vector3(0,-1,0))<1e-10);
  }
});
test('Rounded gold edges retain a finite unit die and usable face centres',()=>{
  const geometry=roundedDieGeometry(),positions=geometry.attributes.position,normals=geometry.attributes.normal;
  for(let i=0;i<positions.count;i++){
    const p=new Vector3().fromBufferAttribute(positions,i),n=new Vector3().fromBufferAttribute(normals,i);
    assert.ok([p.x,p.y,p.z,n.x,n.y,n.z].every(Number.isFinite));
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=.500001);
    assert.ok(n.length()>.99);
  }
  geometry.dispose();
});
test('Reloads and polling do not replay a roll; a new event animates even identical values',()=>{
  assert.equal(rollPresentation(undefined,'battle:1:6,4,2',100).start,null);
  assert.equal(rollPresentation('battle:1:6,4,2','battle:1:6,4,2',200).start,null);
  assert.equal(rollPresentation('battle:1:6,4,2','battle:2:6,4,2',300).start,300);
  assert.equal(rollPresentation('','battle:1:6,4,2',400).start,400);
  assert.equal(rollPresentation('a','b',500,true).start,null);
});
