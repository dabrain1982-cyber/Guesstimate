import { MathUtils } from './vendor/three/three.module.js';

export const MIN_ANGLE = 32;
export const MAX_ANGLE = 82;
export const REFERENCE_ANGLE = 78;

// The approved composition is fixed until the map and console are accepted.
// Fitting happens only when the opening changes size, never on game actions.
export function frameReferenceCamera(camera, {target, points, width, height}) {
  return frameCamera(camera, {target, points, width, height, angle:REFERENCE_ANGLE,
    topPixel:2, bottomPixel:height-2, horizontalLimit:.995, verticalAlignment:.5});
}

export function framingAtAngle(angle, height, topInset = 0) {
  const progress = MathUtils.clamp((angle - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE), 0, 1);
  const blend = progress * progress * (3 - 2 * progress);
  return {
    topPixel: topInset + 4,
    horizontalLimit: MathUtils.lerp(.98, .995, blend),
    verticalAlignment: MathUtils.lerp(1, .5, blend),
  };
}

export function placeCamera(camera, target, degrees, distance) {
  const radians = MathUtils.degToRad(degrees);
  camera.position.set(target.x, target.y + Math.sin(radians) * distance, target.z + Math.cos(radians) * distance);
  camera.lookAt(target);
  camera.updateMatrixWorld(true);
}

// Fit only a deliberately chosen reference pose. A lean then keeps this radius:
// moving above the board must not automatically zoom out.
export function fitTableCamera(camera, { target, points, visibilityPoints = points, width, height, pose = 'sit' }) {
  // The board owns its viewport. HUD, room and game phase never enter this fit.
  const anchorAngle = pose === 'over' ? MAX_ANGLE : MIN_ANGLE;
  const visibleLeft = 20, visibleRight = width - 20;
  const visibleTop = 24, visibleBottom = height - 24;
  const frame = frameCamera(camera, {
    target, points: pose === 'over' ? points : visibilityPoints, angle: anchorAngle, width, height,
    topPixel: visibleTop, bottomPixel: visibleBottom, horizontalLimit: 1 - 40 / width,
    verticalAlignment: .5,
  });
  const offsetY = camera.view.offsetY;
  let offsetX = 0;
  {
    visibilityPoints = pose === 'over' ? points : visibilityPoints;
    // Choose the distance once for the whole travel, including its highest
    // angle. Later leaning can translate the map down but never pull back.
    const limits = distance => {
      let minX=Infinity, maxX=-Infinity, maxHeight=0;
      camera.clearViewOffset();
      for(let angle=pose==='over'?MAX_ANGLE:MIN_ANGLE;angle<=MAX_ANGLE;angle+=2.5){
        placeCamera(camera,target,angle,distance);
        let minY=Infinity,maxY=-Infinity;
        for(const point of visibilityPoints){
          const projected=point.clone().project(camera);
          const x=(projected.x+1)*width/2, y=(1-projected.y)*height/2;
          minX=Math.min(minX,x);maxX=Math.max(maxX,x);
          minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
        maxHeight=Math.max(maxHeight,maxY-minY);
      }
      return {minX,maxX,maxHeight};
    };
    const fits = distance => {
      const {minX,maxX,maxHeight}=limits(distance);
      return maxX-minX<=visibleRight-visibleLeft && maxHeight<=visibleBottom-visibleTop;
    };
    let low=frame.distance, high=120;
    if(!fits(low)){
      if(!fits(high)) throw new Error('The viewport is too small for the playable map.');
      for(let i=0;i<22;i++){
        const middle=(low+high)/2;
        if(fits(middle)) high=middle;else low=middle;
      }
      frame.distance=high*1.0002;
    }
    const {minX,maxX}=limits(frame.distance);
    offsetX=(minX+maxX-visibleLeft-visibleRight)/2;
  }
  return { ...frame, topLimit: 1-2*visibleTop/height, bottomLimit: 1-2*visibleBottom/height,
    width, height, offsetX, offsetY, pose, visibilityPoints,
    visibleLeft, visibleRight, visibleTop, visibleBottom };
}

export function applyCameraFrame(camera, { target, angle, frame }) {
  placeCamera(camera, target, angle, frame.distance);
  camera.setViewOffset(frame.width, frame.height, frame.offsetX, frame.offsetY, frame.width, frame.height);
  {
    const ys = frame.visibilityPoints.map(point => (1 - point.clone().project(camera).y) * frame.height / 2);
    const minimumMove = frame.visibleTop - Math.min(...ys);
    const maximumMove = frame.visibleBottom - Math.max(...ys);
    const move = Math.max(minimumMove, Math.min(0, maximumMove));
    camera.setViewOffset(frame.width, frame.height, frame.offsetX, frame.offsetY - move, frame.width, frame.height);
  }
  camera.updateMatrixWorld(true);
}

export function frameCamera(camera, { target, points, angle, width, height, topPixel, bottomPixel = height * .995, horizontalLimit = .98, verticalAlignment = .5 }) {
  camera.clearViewOffset();
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const topLimit = 1 - 2 * topPixel / height;
  const bottomLimit = 1 - 2 * bottomPixel / height;
  const availableSpan = topLimit - bottomLimit;
  if (availableSpan <= .05) throw new Error('The viewport is too short to show the board.');
  const fits = (distance) => {
    placeCamera(camera, target, angle, distance);
    let minY = Infinity;
    let maxY = -Infinity;
    for (const point of points) {
      const projected = point.clone().project(camera);
      if (Math.abs(projected.x) > horizontalLimit || projected.z <= -1 || projected.z >= 1) return false;
      minY = Math.min(minY, projected.y);
      maxY = Math.max(maxY, projected.y);
    }
    return maxY - minY <= availableSpan;
  };
  let low = 1;
  let high = 120;
  if (!fits(high)) throw new Error('The available viewport is too small to frame the table.');
  for (let i = 0; i < 22; i++) {
    const middle = (low + high) / 2;
    if (fits(middle)) high = middle;
    else low = middle;
  }
  const distance = high * 1.0002;
  placeCamera(camera, target, angle, distance);
  const projected = points.map(point => point.clone().project(camera).y);
  const maxY = Math.max(...projected), minY = Math.min(...projected);
  const spare = availableSpan - (maxY - minY);
  const shift = topLimit - maxY - spare * MathUtils.clamp(verticalAlignment, 0, 1);
  camera.setViewOffset(width, height, 0, shift * height / 2, width, height);
  camera.updateMatrixWorld(true);
  return { distance, topLimit, bottomLimit };
}
