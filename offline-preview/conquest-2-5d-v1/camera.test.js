import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from './vendor/three/three.module.js';
import { frameCamera, frameReferenceCamera, REFERENCE_ANGLE, framingAtAngle, fitTableCamera, applyCameraFrame, MIN_ANGLE, MAX_ANGLE } from './camera.js';
import { playableBoardPoints } from './territory-model.js';

const target = new Vector3(0, 2.85, 0);
const boardWidth = 12;
const boardDepth = 12 * 1225 / 1284;
const corners = [-1, 1].flatMap(x => [-1, 1].map(z => new Vector3(x * boardWidth / 2, 2.928, z * boardDepth / 2)));
const visibilityPoints = playableBoardPoints().map(p => new Vector3(p.x,p.y,p.z));

test('The fixed reference perspective preserves all counters, northern coastline and complete legend',()=>{
  const innerCorners=corners.map(p=>new Vector3(p.x*.93,p.y,p.z*.93));
  for(const [width,height] of [[736,657],[830,741],[1067,936],[330,290],[274,240],[400,610]]){
    const camera=new PerspectiveCamera(40,width/height,.15,200);
    frameReferenceCamera(camera,{target,points:innerCorners,width,height});
    const direction=camera.position.clone().sub(target);
    assert.ok(Math.abs(Math.atan2(direction.y,direction.z)*180/Math.PI-REFERENCE_ANGLE)<1e-8);
    for(const [index,p] of visibilityPoints.map(p=>p.clone().project(camera)).entries()){
      const x=(1+p.x)*width/2,y=(1-p.y)*height/2;
      const inset=index<42?10:2;
      assert.ok(x>=inset&&x<=width-inset&&y>=inset&&y<=height-inset,`Protected content ${index} clipped at ${width}x${height}: ${x}/${y}`);
    }
  }
});

test('Leaning keeps the seated radius while protecting the northern coast and every counter', () => {
  for (const [width, height] of [[1920,855],[1366,768],[1101,700],[1100,700],[800,700],[561,700],[560,844],[390,844],[320,660]]) {
    const camera = new PerspectiveCamera(40, width / height, .15, 200);
    const frame = fitTableCamera(camera, {target, points:corners, visibilityPoints, width, height});
    let previous;
    for (let angle = MIN_ANGLE; angle <= MAX_ANGLE; angle += .25) {
      applyCameraFrame(camera, {target, angle, frame});
      assert.ok(Math.abs(camera.position.distanceTo(target) - frame.distance) < 1e-10);
      assert.equal(camera.fov, 40);
      for(const p of visibilityPoints.map(p=>p.clone().project(camera))){
        const y=(1-p.y)*height/2;
        assert.ok(y>=frame.visibleTop-1e-5 && y<=frame.visibleBottom+1e-5,`Playable land/counter clipped at ${width}x${height}, ${angle} degrees`);
        const x=(p.x+1)*width/2;
        assert.ok(x>=frame.visibleLeft-1e-5 && x<=frame.visibleRight+1e-5,'Playable countries must stay clear of the portraits and action panel.');
      }
      if(previous!==undefined) assert.ok(Math.abs(camera.view.offsetY-previous)<height*.005,'The protective translation must not jump.');
      previous=camera.view.offsetY;
    }
  }
});

test('The wide seated map is large and leaning above it makes local detail larger', () => {
  const width=1920, height=855, camera=new PerspectiveCamera(40,width/height,.15,200);
  const frame=fitTableCamera(camera,{target,points:corners,visibilityPoints,width,height});
  applyCameraFrame(camera,{target,angle:MIN_ANGLE,frame});
  const seated=corners.map(p=>p.clone().project(camera));
  assert.ok(Math.max(...seated.map(p=>p.x))-Math.min(...seated.map(p=>p.x)) > 1.5);
  const detail=[new Vector3(-.5,2.928,-.5),new Vector3(.5,2.928,-.5),new Vector3(.5,2.928,.5),new Vector3(-.5,2.928,.5)];
  const area=()=>{
    const p=detail.map(v=>v.clone().project(camera));
    return Math.abs(p.reduce((sum,v,i)=>sum+v.x*p[(i+1)%p.length].y-p[(i+1)%p.length].x*v.y,0))/2;
  };
  let previous=area();
  for(let angle=MIN_ANGLE+1;angle<=MAX_ANGLE;angle++){
    applyCameraFrame(camera,{target,angle,frame});
    const next=area();
    assert.ok(next>previous,'Moving above the map must increase visible local detail.');
    previous=next;
  }
  assert.ok(corners.some(p=>Math.abs(p.clone().project(camera).y)>1),'Close views may crop outer countries, as requested.');
});

test('Overview is an explicit full-map reset and subsequent leaning stays continuous', () => {
  for(const [width,height] of [[1920,855],[1366,768],[800,700],[390,844]]){
    const camera=new PerspectiveCamera(40,width/height,.15,200);
    const frame=fitTableCamera(camera,{target,points:corners,width,height,pose:'over'});
    applyCameraFrame(camera,{target,angle:MAX_ANGLE,frame});
    for(const p of corners.map(v=>v.clone().project(camera))){
      assert.ok(Math.abs(p.x)<=1 && p.y<=frame.topLimit+1e-6 && p.y>=frame.bottomLimit-1e-6);
    }
    const before=camera.position.clone();
    applyCameraFrame(camera,{target,angle:MAX_ANGLE-.1,frame});
    assert.ok(camera.position.distanceTo(before)<frame.distance*.002);
    assert.ok(Number.isFinite(camera.view.offsetY));
  }
});

test('Game updates keep every country projection fixed at the chosen close view', () => {
  const width=1920,height=855,camera=new PerspectiveCamera(40,width/height,.15,200);
  const frame=fitTableCamera(camera,{target,points:corners,visibilityPoints,width,height});
  applyCameraFrame(camera,{target,angle:64,frame});
  const before=corners.map(p=>p.clone().project(camera).toArray());
  for(const phase of ['reinforce','attack','result','occupy','fortify']){
    applyCameraFrame(camera,{target,angle:64,frame});
    assert.deepEqual(corners.map(p=>p.clone().project(camera).toArray()),before);
  }
});

for (const [width, height, topInset] of [
  [2133, 950, 0], [1920, 900, 0], [1920, 1080, 0],
  [1366, 768, 0], [1024, 600, 0], [390, 844, 220],
]) {
  test(`The map fills the usable ${width}x${height} view throughout the lean`, () => {
    const camera = new PerspectiveCamera(40, width / height, .15, 200);
    let previousPosition;
    for (let angle = MIN_ANGLE; angle <= MAX_ANGLE; angle += .25) {
      const framing = framingAtAngle(angle, height, topInset);
      const result = frameCamera(camera, { target, points: corners, angle, width, height, ...framing });
      assert.ok(Number.isFinite(result.distance));
      const projected = corners.map(point => point.clone().project(camera));
      for (const point of projected) {
        assert.ok(point.z > -1 && point.z < 1, 'The map must stay in front of the camera.');
        assert.ok(Math.abs(point.x) <= framing.horizontalLimit + 1e-6, `Horizontal edge at ${angle} degrees`);
        assert.ok(point.y <= result.topLimit + 1e-6, `Map exceeds upper usable boundary at ${angle} degrees`);
        assert.ok(point.y >= result.bottomLimit - 1e-6, `Map cut off below viewport at ${angle} degrees`);
      }
      const horizontalUse = Math.max(...projected.map(point => Math.abs(point.x))) / framing.horizontalLimit;
      const verticalUse = (Math.max(...projected.map(point => point.y)) - Math.min(...projected.map(point => point.y))) / (result.topLimit - result.bottomLimit);
      assert.ok(Math.max(horizontalUse, verticalUse) > .998, 'The view must use the available size instead of fitting every pose at one distant radius.');
      assert.equal(camera.fov, 40, 'Leaning must not change the lens.');
      if (previousPosition) assert.ok(camera.position.distanceTo(previousPosition) < result.distance * .012, 'The lean must remain continuous.');
      previousPosition = camera.position.clone();
    }
    assert.deepEqual(target.toArray(), [0, 2.85, 0]);
  });
}

test('The seated view reaches the lower edge and uses nearly the full map width', () => {
  const width = 1920, height = 900;
  const camera = new PerspectiveCamera(40, width / height, .15, 200);
  frameCamera(camera, { target, points: corners, angle: MIN_ANGLE, width, height, ...framingAtAngle(MIN_ANGLE, height, 0) });
  const mapHalfWidth = Math.max(...corners.map(point => Math.abs(point.clone().project(camera).x)));
  assert.ok(mapHalfWidth > .975 && mapHalfWidth <= .98);
  const bottom = Math.min(...corners.map(point => point.clone().project(camera).y));
  assert.ok(Math.abs(bottom - (1 - 2 * .995)) < .001, 'Do not leave a floor gap in front of the table.');
});

test('The overview balances spare space instead of leaving it all below the map',()=>{
  const width=700,height=1000,camera=new PerspectiveCamera(40,width/height,.15,200);
  const framed=frameCamera(camera,{target,points:corners,angle:MAX_ANGLE,width,height,...framingAtAngle(MAX_ANGLE,height,0),bottomPixel:900});
  const ys=corners.map(point=>point.clone().project(camera).y);
  const topGap=framed.topLimit-Math.max(...ys),bottomGap=Math.min(...ys)-framed.bottomLimit;
  assert.ok(Math.abs(topGap-bottomGap)<1e-6);
});

test('The overview can crop the front wooden rim while keeping the entire map visible', () => {
  const width = 1920, height = 900;
  const camera = new PerspectiveCamera(40, width / height, .15, 200);
  frameCamera(camera, { target, points: corners, angle: MAX_ANGLE, width, height, ...framingAtAngle(MAX_ANGLE, height, 0) });
  const frontRim = new Vector3(0, 2.905, (boardDepth + 1.1) / 2).project(camera);
  assert.ok(frontRim.y < -1, 'The front wooden rim should extend below the image.');
  assert.ok(corners.every(point => point.clone().project(camera).y >= -.995));
});


test('The board fits its own rectangle at desktop and stacked mobile sizes', () => {
  for(const [width,height] of [[1242,748],[799,666],[530,540],[342,388]]){
    const camera=new PerspectiveCamera(40,width/height,.15,200);
    const frame=fitTableCamera(camera,{target,points:corners,visibilityPoints,width,height});
    for(const angle of [MIN_ANGLE,57,MAX_ANGLE]){
      applyCameraFrame(camera,{target,angle,frame});
      for(const point of visibilityPoints.map(p=>p.clone().project(camera))){
        const x=(point.x+1)*width/2,y=(1-point.y)*height/2;
        assert.ok(x>=20-1e-4 && x<=width-20+1e-4);
        assert.ok(y>=24-1e-4 && y<=height-24+1e-4);
      }
      assert.equal(camera.aspect,width/height);
    }
  }
});
