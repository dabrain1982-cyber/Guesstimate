import {Matrix4,Box3,Vector3} from './vendor/three/three.module.js';
import {BOARD_WIDTH,BOARD_DEPTH,BOARD_Y} from './territory-model.js';

// Fixed inner corners measured from the extracted frame. Resizing scales the
// same opening; neither game actions nor the mouse wheel can change this pose.
export const WINDOW_CORNERS=[[.148,.064],[.930,.064],[.935,.924],[.072,.924]];
export const MAP_CROP=.022;
// Project each physical piece separately onto the map's lettering coordinates.
// Empty corners of a formation are usable space; a fixed worst-case rectangle
// for every country hid that space and ignored the actual occupied board.
export function projectedArmyFootprints(roots,camera,width=1536,height=1024){
  const c=MAP_CROP,h=homography(WINDOW_CORNERS,[[width*c,height*c],[width*(1-c),height*c],[width*(1-c),height*(1-c)],[width*c,height*(1-c)]]);
  const pixel=p=>{p.project(camera);const x=(p.x+1)/2,y=(1-p.y)/2,d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};
  const boxes=[];
  for(const root of roots){
    root.updateWorldMatrix(true,true);
    for(const piece of root.children){
      const box=new Box3().setFromObject(piece),points=[];
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(pixel(new Vector3(x,y,z)));
      boxes.push([Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]);
    }
    if(root.children.length){const [x,y]=pixel(root.getWorldPosition(new Vector3()));boxes.push([x-22,y-10,x+22,y+10]);}
  }
  return boxes;
}
export function homography(source,target){
  const rows=[];
  source.forEach(([x,y],i)=>{const [u,v]=target[i];rows.push([x,y,1,0,0,0,-u*x,-u*y,u]);rows.push([0,0,0,x,y,1,-v*x,-v*y,v]);});
  for(let c=0;c<8;c++){
    let p=c;for(let r=c+1;r<8;r++)if(Math.abs(rows[r][c])>Math.abs(rows[p][c]))p=r;
    [rows[c],rows[p]]=[rows[p],rows[c]];
    const f=rows[c][c];if(Math.abs(f)<1e-12)throw Error('Ungültige Kartenöffnung.');
    rows[c]=rows[c].map(v=>v/f);
    for(let r=0;r<8;r++)if(r!==c){const f=rows[r][c];rows[r]=rows[r].map((v,i)=>v-f*rows[c][i]);}
  }
  return [...rows.map(r=>r[8]),1];
}
export function fitWorldWindow(camera,{miniatures=false}={}){
  const x=BOARD_WIDTH*(.5-MAP_CROP),z=BOARD_DEPTH*(.5-MAP_CROP);
  const h=homography([[-x,-z],[x,-z],[x,z],[-x,z]],WINDOW_CORNERS.map(([u,v])=>[2*u-1,1-2*v]));
  const lift=miniatures?.20:0;
  camera.position.set(0,0,0);camera.quaternion.identity();
  if(miniatures){camera.position.set(0,20,20);camera.lookAt(0,BOARD_Y,0);}
  camera.clearViewOffset();camera.updateMatrixWorld(true);
  // Extend the exact floor homography vertically. Ground points and frame
  // corners are unchanged; actual model height now rises out of the board.
  const projection=new Matrix4().set(h[0],0,h[1],h[2],h[3],lift,h[4],h[5]-lift*BOARD_Y,
    0,-.01,miniatures?-.009:0,BOARD_Y*.01,h[6],0,h[7],h[8]);
  camera.projectionMatrix.copy(projection.multiply(camera.matrixWorld));
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
