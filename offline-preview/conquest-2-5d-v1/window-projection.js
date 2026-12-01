import {Matrix4} from './vendor/three/three.module.js';
import {BOARD_WIDTH,BOARD_DEPTH,BOARD_Y} from './territory-model.js';

// Fixed inner corners measured from the extracted frame. Resizing scales the
// same opening; neither game actions nor the mouse wheel can change this pose.
export const WINDOW_CORNERS=[[.148,.064],[.930,.064],[.935,.924],[.072,.924]];
export const MAP_CROP=.022;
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
export function fitWorldWindow(camera){
  const x=BOARD_WIDTH*(.5-MAP_CROP),z=BOARD_DEPTH*(.5-MAP_CROP);
  const h=homography([[-x,-z],[x,-z],[x,z],[-x,z]],WINDOW_CORNERS.map(([u,v])=>[2*u-1,1-2*v]));
  camera.position.set(0,0,0);camera.quaternion.identity();camera.clearViewOffset();camera.updateMatrixWorld(true);
  camera.projectionMatrix.copy(new Matrix4().set(h[0],0,h[1],h[2],h[3],0,h[4],h[5],0,-.01,0,BOARD_Y*.01,h[6],0,h[7],h[8]));
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
