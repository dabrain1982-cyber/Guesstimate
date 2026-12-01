import * as THREE from './vendor/three/three.module.js';

// Borders, labels and sea links come from the same world as all legal moves.
// The illustration remains an untouched image asset underneath the game layer.
export async function loadMapTexture(loader, world, fallbackUrl) {
  const texture = await loader.loadAsync(world.presentation?.mapUrl || fallbackUrl);
  if (!world.presentation?.borders) return texture;
  await document.fonts.load('600 18px Georgia');
  const { width, height, borders } = world.presentation;
  const surface = document.createElement('canvas');
  surface.width = width * 2; surface.height = height * 2;
  const ctx = surface.getContext('2d'); ctx.scale(2, 2);
  ctx.drawImage(texture.image, 0, 0, width, height);
  const byId = new Map(world.territories.map(row => [row.id, row]));
  function borderPath() {
    ctx.beginPath();
    for (const {points:[a,b]} of borders) {
      const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
      ctx.moveTo(...a);
      const steps=Math.max(1,Math.ceil(length/12));
      for(let i=1;i<=steps;i++) {
        const t=i/steps, wave=Math.sin(t*Math.PI*3)*Math.sin(t*Math.PI)*Math.min(1.4,length*.04);
        ctx.lineTo(a[0]+dx*t-dy/length*wave,a[1]+dy*t+dx/length*wave);
      }
    }
  }
  ctx.lineJoin='round'; ctx.lineCap='round';
  borderPath(); ctx.lineWidth=4.2; ctx.strokeStyle='#f5e8c288';ctx.stroke();
  borderPath(); ctx.lineWidth=2.4; ctx.strokeStyle='#253f4ecc';ctx.stroke();
  // A dashed sea route is distinct from an ordinary land border.
  ctx.setLineDash([5,6]); ctx.lineWidth=2; ctx.strokeStyle='#e3d8b6e0';
  for(const [from,to] of world.seaConnections || []) {
    const a=byId.get(from).anchor,b=byId.get(to).anchor;
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),gap=Math.min(38,length*.22);
    ctx.beginPath();ctx.moveTo(a[0]+dx/length*gap,a[1]+dy/length*gap);
    ctx.lineTo(b[0]-dx/length*gap,b[1]-dy/length*gap);ctx.stroke();
  }
  ctx.setLineDash([]);
  function plaque(text,x,y,size,large=false) {
    ctx.font=`600 ${size}px Georgia`;
    const w=ctx.measureText(text).width+16,h=size+11;
    const gradient=ctx.createLinearGradient(x,y-h/2,x,y+h/2);
    gradient.addColorStop(0,'#f1dfad');gradient.addColorStop(.5,'#e2c991');gradient.addColorStop(1,'#caa36a');
    ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,large?5:3);
    ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=large?1.8:1;ctx.strokeStyle='#66452dc9';ctx.stroke();
    ctx.fillStyle='#30200f';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+1);
  }
  for(const region of world.continents) plaque(`${region.name} +${region.bonus}`,...region.banner,19,true);
  for(const country of world.territories) plaque(country.name,...country.labelAnchor,15);
  const result = new THREE.CanvasTexture(surface);
  texture.dispose();
  result.name=`Playable map: ${world.id}`;
  return result;
}
