import * as THREE from './vendor/three/three.module.js';
// Place map lettering in free ground space. The same layout is used for the
// playable texture and its geometry checks, with the canvas's real font metrics.
export const COUNTRY_FONT='600 15px Georgia';
export const REGION_FONT='700 16px "Segoe UI", sans-serif';
export const BONUS_FONT='800 20px "Segoe UI", sans-serif';
export const overlaps=(a,b,gap=0)=>a[0]<b[2]+gap&&a[2]>b[0]-gap&&a[1]<b[3]+gap&&a[3]>b[1]-gap;
const polygonBounds=new WeakMap();
export function inside([x,y],parts){
  return parts.some(poly=>{
    let b=polygonBounds.get(poly);if(!b){b=[Infinity,Infinity,-Infinity,-Infinity];for(const p of poly){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}polygonBounds.set(poly,b);}
    if(x<b[0]||y<b[1]||x>b[2]||y>b[3])return false;
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }
    return hit;
  });
}
export function segmentHitsBox(a,b,box,pad=0){
  let lo=0,hi=1;
  for(let k=0;k<2;k++){
    const d=b[k]-a[k],min=box[k]-pad,max=box[k+2]+pad;
    if(Math.abs(d)<1e-10){if(a[k]<min||a[k]>max)return false;continue;}
    const t=(min-a[k])/d,u=(max-a[k])/d;
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
    if(lo>hi)return false;
  }
  return true;
}
export function figureBox(row){
  const [x,y]=row.miniatureAnchor||row.anchor;
  return [x-54,y-104,x+54,y+10];
}
export function seaLandings(world){
  const landings=[];
  for(const route of world.presentation.routes.filter(r=>r.type==='sea'))for(const id of route.ends){
    const country=world.territories.find(t=>t.id===id);
    let previous=route.points[0],was=inside(previous,country.parts),point=null;
    outer:for(let i=1;i<route.points.length;i++){
      const a=route.points[i-1],b=route.points[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
      for(let j=1;j<=steps;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/steps),now=inside(p,country.parts);
        if(now!==was){point=p.map((v,k)=>(v+previous[k])/2);break outer;}
        previous=p;was=now;
      }
    }
    if(point)landings.push({country:id,route:route.id,point});
  }
  return landings;
}
function indexSegments(segments){
  const cells=new Map();
  for(const s of segments){
    const [a,b]=s;
    for(let x=Math.floor((Math.min(a[0],b[0])-9)/64);x<=Math.floor((Math.max(a[0],b[0])+9)/64);x++)
      for(let y=Math.floor((Math.min(a[1],b[1])-9)/64);y<=Math.floor((Math.max(a[1],b[1])+9)/64);y++){
        const key=x+','+y;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(s);
      }
  }
  return box=>{
    const result=new Set();
    for(let x=Math.floor(box[0]/64);x<=Math.floor(box[2]/64);x++)for(let y=Math.floor(box[1]/64);y<=Math.floor(box[3]/64);y++)
      for(const s of cells.get(x+','+y)||[])result.add(s);
    return [...result];
  };
}
export function layoutMapLabels(world,measure,{figures=world.territories.map(figureBox)}={}){
  const {width,height}=world.presentation;
  const borders=indexSegments(world.presentation.borders.map(b=>b.points));
  const seas=indexSegments(world.presentation.routes.filter(r=>r.type==='sea').flatMap(r=>r.points.slice(1).map((p,i)=>[r.points[i],p])));
  const gates=world.presentation.routes.filter(r=>r.crossing||r.opening).map(r=>{
    const [x,y]=r.crossing||r.opening,rad=r.crossing?28:13;return [x-rad,y-rad,x+rad,y+rad];
  });
  gates.push(...seaLandings(world).map(({point:[x,y]})=>[x-11,y-11,x+11,y+11]));
  const placed=[];
  const countryRows=[...world.territories].sort((a,b)=>{
    const size=r=>{const ps=r.parts.flat();return (Math.max(...ps.map(p=>p[0]))-Math.min(...ps.map(p=>p[0])))*(Math.max(...ps.map(p=>p[1]))-Math.min(...ps.map(p=>p[1])));};
    return size(a)-size(b);
  });
  function choose(row,kind){
    const region=kind==='region',text=region?row.name.toLocaleUpperCase('de-DE'):row.name;
    const w=measure(text,region?REGION_FONT:COUNTRY_FONT)+(region?42:12),h=region?28:22;
    const anchor=region?row.banner:(row.miniatureAnchor||row.anchor);
    const fixed=!region&&row.labelPosition;
    const preferred=fixed||(region?row.banner:(row.labelAnchor||[anchor[0],anchor[1]+25]));
    const parts=region?world.territories.filter(t=>t.continent===row.id).flatMap(t=>t.parts):row.parts;
    let best=null;
    const radius=region?600:220;
    function consider(dx,dy){
      const x=preferred[0]+dx,y=preferred[1]+dy,box=[x-w/2,y-h/2,x+w/2,y+h/2];
      if(box[0]<34||box[1]<(fixed?(world.presentation.labelTopMargin??32):32)||box[2]>width-34||box[3]>height-32)return;
      if(!fixed&&!inside([x,y],parts)){
        const own=region?world.territories.filter(t=>t.continent===row.id):[row];
        if(world.territories.some(t=>inside([x,y],t.parts))||!own.some(t=>Math.hypot(x-t.anchor[0],y-t.anchor[1])<(region?250:125)))return;
      }
      const hits=borders(box).filter(s=>segmentHitsBox(...s,box,7)).length;
      const seaHits=seas(box).filter(s=>segmentHitsBox(...s,box,5)).length;
      // Figures are physical obstacles, just like borders and other plaques.
      const figureHits=figures.filter(b=>overlaps(box,b,3)).length;
      const plaqueHits=placed.filter(p=>overlaps(box,p.bounds,5)).length;
      const gateHits=gates.filter(b=>overlaps(box,b,4)).length;
      const collisions=hits+seaHits+plaqueHits+gateHits;
      const distance=Math.hypot(dx,dy);
      const score=collisions*100000+figureHits*(region?2000000:5000)+distance+(dy<0?15:0);
      if(!best||score<best.score)best={id:row.id,kind,text,x,y,bounds:box,score,collisions,anchor,bonus:row.bonus,color:row.color,figureHits,fixed:!!fixed};
    }
    if(fixed)consider(0,0);
    else for(let dy=-radius;dy<=radius;dy+=10)for(let dx=-radius;dx<=radius;dx+=10)consider(dx,dy);
    if(!fixed&&best&&(best.collisions||best.figureHits)){
      const cx=best.x-preferred[0],cy=best.y-preferred[1];
      for(let y=-10;y<=10;y+=2)for(let x=-10;x<=10;x+=2)consider(cx+x,cy+y);
    }
    if(!best)throw Error(`Kein Platz für Kartennamen: ${row.id}`);
    placed.push(best);
  }
  for(const row of world.continents)choose(row,'region');
  for(const row of countryRows.filter(r=>r.labelPosition))choose(row,'country');
  for(const row of countryRows.filter(r=>!r.labelPosition))choose(row,'country');
  return placed;
}


export const CROSSING_RADIUS=28;

// Cut the complete pen stroke, including its fine base line, at a legal gate.
// Other country pairs keep their closed frontier even beside the same junction.
export function frontierSections(points,gate,radius=CROSSING_RADIUS) {
  if(!gate)return [points];
  const sections=[];let current=[];
  const flush=()=>{if(current.length>1)sections.push(current);current=[];};
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
    if(length2<1e-12)continue;
    const ox=a[0]-gate[0],oy=a[1]-gate[1],linear=2*(ox*dx+oy*dy);
    const discriminant=linear*linear-4*length2*(ox*ox+oy*oy-radius*radius),cuts=[0,1];
    if(discriminant>0)for(const t of [(-linear-Math.sqrt(discriminant))/(2*length2),(-linear+Math.sqrt(discriminant))/(2*length2)])if(t>0&&t<1)cuts.push(t);
    cuts.sort((x,y)=>x-y);
    for(let j=1;j<cuts.length;j++){
      const lo=cuts[j-1],hi=cuts[j],mid=(lo+hi)/2;
      if(Math.hypot(ox+dx*mid,oy+dy*mid)<radius){flush();continue;}
      const from=[a[0]+dx*lo,a[1]+dy*lo],to=[a[0]+dx*hi,a[1]+dy*hi];
      if(current.length&&Math.hypot(current.at(-1)[0]-from[0],current.at(-1)[1]-from[1])>1e-5)flush();
      if(!current.length)current.push(from);
      current.push(to);
    }
  }
  flush();return sections;
}

// Borders, labels and sea links come from the same world as all legal moves.
// The illustration remains an untouched image asset underneath the game layer.
export function resolveMapTextureUrl(mapUrl, fallbackUrl, moduleUrl=import.meta.url) {
  // World files store application-relative static paths. Keep the deployment
  // prefix carried by the canonical /karten/welteroberung/tisch-assets route.
  return mapUrl?.startsWith('/static/')
    ? new URL('../../../' + mapUrl.slice(1), moduleUrl).href
    : mapUrl || fallbackUrl;
}
export async function loadMapTexture(loader, world, fallbackUrl, moduleUrl=import.meta.url) {
  const url=resolveMapTextureUrl(world.presentation?.mapUrl,fallbackUrl,moduleUrl);
  let texture;
  try { texture=await loader.loadAsync(url); }
  catch(cause) {
    const error=new Error('Das Kartenbild konnte nicht geladen werden.',{cause});
    error.code='CONQUEST_MAP_LOAD_FAILED';
    throw error;
  }
  if (!world.presentation?.borders) return texture;
  await Promise.all([document.fonts.load(COUNTRY_FONT),document.fonts.load(REGION_FONT),document.fonts.load(BONUS_FONT)]);
  const { width, height, borders } = world.presentation;
  const surface = document.createElement('canvas');
  surface.width = width * 2; surface.height = height * 2;
  let ctx = surface.getContext('2d'); ctx.scale(2, 2);
  ctx.drawImage(texture.image, 0, 0, width, height);
  const byId = new Map(world.territories.map(row => [row.id, row]));
  const crossings=world.presentation.strongBlockades?world.presentation.routes.filter(r=>r.crossing):[];
  const crossingByPair=new Map(crossings.map(r=>[[...r.ends].sort().join('|'),r]));
  const openings=world.presentation.clearTravel?world.presentation.routes.filter(r=>r.opening):[];
  const openingByPair=new Map(openings.map(r=>[[...r.ends].sort().join('|'),r.opening]));
  function borderPath() {
    ctx.beginPath();
    if(world.presentation.organicBorders){
      for(const {points} of world.presentation.borderPaths){
        points.forEach((point,index)=>ctx[index?'lineTo':'moveTo'](...point));
      }
      return;
    }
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
  function paintedStroke(paths,width,palette) {
    // Warm pigment, an uneven brush edge and a lit ridge belong to the same
    // painting as the terrain. The slight grain never changes the boundary.
    const strokes=paths.map(points=>points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
      const grain=(Math.sin(p[0]*1.17+p[1]*.83)+Math.sin(p[0]*.39-p[1]*1.31))*.14;
      return [p[0]-dy/length*grain,p[1]+dx/length*grain];
    }));
    const stroke=(size,color,x=0,y=0)=>{
      ctx.beginPath();for(const points of strokes)points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p[0]+x,p[1]+y));
      ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke();
    };
    ctx.save();
    ctx.shadowColor='#20170e88';ctx.shadowBlur=2.2;ctx.shadowOffsetX=.7;ctx.shadowOffsetY=1.2;
    stroke(width+1.6,'#261b156e',.25,.5);
    ctx.shadowColor='transparent';
    stroke(width,palette.edge);
    stroke(width*.61,palette.pigment,-.1,-.15);
    stroke(Math.max(.75,width*.17),palette.light,-.65,-.75);
    // Short, fine pigment streaks avoid a perfectly clean vector/metal finish.
    ctx.beginPath();
    for(const points of strokes)for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(Math.sin((a[0]+a[1])*.19)>.18){ctx.moveTo(a[0]+.5,a[1]+.45);ctx.lineTo(b[0]+.5,b[1]+.45);}
    }
    ctx.lineWidth=.65;ctx.strokeStyle=palette.grain;ctx.stroke();ctx.restore();
  }
  if(world.presentation.organicBorders){
    paintedStroke(world.presentation.borderPaths.flatMap(r=>{
      const key=[...r.owners].sort().join('|'),gate=crossingByPair.get(key)?.crossing;
      return frontierSections(r.points,gate||openingByPair.get(key),gate?CROSSING_RADIUS:12);
    }),5.2,
      {edge:'#493824ed',pigment:'#d7bc87f2',light:'#fff0c1db',grain:'#7654338c'});
  }else{
    borderPath(); ctx.lineWidth=world.presentation.illustrated?3.5:4.2; ctx.strokeStyle='#f5e8c2bb';ctx.stroke();
    borderPath(); ctx.lineWidth=world.presentation.illustrated?1.6:2.4; ctx.strokeStyle='#253f4ecc';ctx.stroke();
  }
  if(world.presentation.strongBlockades){
    // Broad barred ink frontiers are unmistakably closed. Named passes leave
    // an actual opening at the same point used by the movement/attack route.
    const closed=[];const bars=[];
    for(const barrier of world.presentation.blockades||[]){
      const gate=barrier.crossing&&world.presentation.routes.find(r=>r.id===barrier.crossing)?.crossing;
      for(const path of (barrier.paths||barrier.segments).flatMap(points=>frontierSections(points,gate))){
        let nextMark=9,travelled=0;
        for(let i=1;i<path.length;i++){
          const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
          if(length<.0001)continue;
          closed.push([a,b]);
          while(nextMark<=travelled+length){
            const t=(nextMark-travelled)/length,p=[a[0]+dx*t,a[1]+dy*t];
            const half=6.5+Math.sin(p[0]*.27+p[1]*.31)*.8,tilt=.2+.1*Math.sin(nextMark);
            const nx=(-dy+dx*tilt)/length*half,ny=(dx+dy*tilt)/length*half;
            bars.push([[p[0]-nx,p[1]-ny],[p[0]+nx,p[1]+ny]]);
            nextMark+=17+Math.sin(nextMark*.37)*1.5;
          }
          travelled+=length;
        }
      }
    }
    const timber={edge:'#382015f5',pigment:'#b77e4df5',light:'#f6d29aeb',grain:'#56331bbb'};
    paintedStroke(closed,8.2,timber);
    paintedStroke(bars,4.8,timber);
  }else if(world.presentation.illustrated){
    // Closed frontiers remain visible over the painting, including inner barriers.
    ctx.beginPath();
    for(const barrier of world.presentation.blockades||[]){
      if(barrier.crossing)continue;
      for(const [a,b] of barrier.segments){ctx.moveTo(...a);ctx.lineTo(...b);}
    }
    ctx.lineWidth=3.5;ctx.strokeStyle='#33251ed9';ctx.stroke();
    ctx.lineWidth=1.6;ctx.strokeStyle='#d99566e6';ctx.stroke();
  }
  // A dashed sea route is distinct from an ordinary land border.
  ctx.setLineDash([5,6]); ctx.lineWidth=2; ctx.strokeStyle='#e3d8b6e0';
  for(const [from,to] of world.seaConnections || []) {
    const route=world.presentation.routes?.find(row=>row.type==='sea'&&row.ends.includes(from)&&row.ends.includes(to));
    if(route){
      ctx.beginPath();route.points.forEach((point,index)=>ctx[index?'lineTo':'moveTo'](...point));
      if(world.presentation.clearTravel){ctx.lineWidth=5;ctx.strokeStyle='#173c43e6';ctx.stroke();ctx.lineWidth=2.6;ctx.strokeStyle='#fff0c1';}
      ctx.stroke();continue;
    }
    const a=byId.get(from).anchor,b=byId.get(to).anchor;
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),gap=Math.min(38,length*.22);
    ctx.beginPath();ctx.moveTo(a[0]+dx/length*gap,a[1]+dy/length*gap);
    ctx.lineTo(b[0]-dx/length*gap,b[1]-dy/length*gap);ctx.stroke();
  }
  ctx.setLineDash([]);
  let details=null;
  if(world.presentation.clearTravel){
    // Printed map lettering shares the floor and its depth test. Its positions
    // are refreshed from actual figure footprints when armies change.
    details=document.createElement('canvas');details.width=surface.width;details.height=surface.height;
    ctx=details.getContext('2d');ctx.scale(2,2);ctx.lineJoin='round';ctx.lineCap='round';
  }
  function plaque(text,x,y,size,large=false,maxWidth=null) {
    ctx.font=`600 ${size}px Georgia`;
    const lines=[];let line='';
    for(const word of text.split(' ')){
      const next=line?line+' '+word:word;
      if(maxWidth&&line&&ctx.measureText(next).width>maxWidth){lines.push(line);line=word;}else line=next;
    }
    lines.push(line);
    const w=Math.max(...lines.map(line=>ctx.measureText(line).width))+16,h=lines.length*(size+2)+9;
    const gradient=ctx.createLinearGradient(x,y-h/2,x,y+h/2);
    gradient.addColorStop(0,'#f1dfad');gradient.addColorStop(.5,'#e2c991');gradient.addColorStop(1,'#caa36a');
    ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,large?5:3);
    ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=large?1.8:1;ctx.strokeStyle='#66452dc9';ctx.stroke();
    ctx.fillStyle='#30200f';ctx.textAlign='center';ctx.textBaseline='middle';
    lines.forEach((line,index)=>ctx.fillText(line,x,y+(index-(lines.length-1)/2)*(size+2)+1));
  }
  let defaultLabels=null,currentLabels=[],liveFigures=[],labelPositions={};
  function paintDetails(figures){
  if(figures)liveFigures=figures;
  if(details)ctx.clearRect(0,0,width,height);
  if(world.presentation.labelStyle){
    if(!defaultLabels&&figures)defaultLabels=layoutMapLabels(world,(text,font)=>{ctx.font=font;return ctx.measureText(text).width;},{figures});
    currentLabels=(defaultLabels||[]).map(label=>{
      const p=labelPositions[label.id];if(!p)return label;const dx=p[0]-label.x,dy=p[1]-label.y;
      return {...label,x:p[0],y:p[1],bounds:label.bounds.map((v,i)=>v+(i%2?dy:dx))};
    });
    for(const label of currentLabels){
      const [left,top,right,bottom]=label.bounds,w=right-left,h=bottom-top;
      ctx.save();ctx.shadowColor='#1c170e99';ctx.shadowBlur=2;ctx.shadowOffsetY=1;
      ctx.beginPath();ctx.roundRect(left,top,w,h,label.kind==='region'?6:2);
      ctx.fillStyle=label.kind==='region'?label.color:'#ead4a6f5';ctx.fill();
      ctx.shadowColor='transparent';ctx.strokeStyle=label.kind==='region'?label.color:'#6a5036';
      ctx.strokeStyle=label.kind==='region'?'#f4dfb8':ctx.strokeStyle;ctx.lineWidth=label.kind==='region'?2:1;ctx.stroke();ctx.textBaseline='middle';
      if(label.kind==='region'){
        const rgb=label.color.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16));
        const ink=(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)<132?'#fff5dc':'#152322';
        ctx.font=REGION_FONT;ctx.fillStyle=ink;ctx.textAlign='left';ctx.fillText(label.text,left+8,label.y+1);
        // A larger high-contrast bonus fits the reserved badge area without
        // moving the accepted continent signs or enlarging their footprint.
        ctx.beginPath();ctx.roundRect(right-32,top+2,30,h-4,4);
        ctx.fillStyle='#172c27';ctx.fill();ctx.strokeStyle='#f6d991';ctx.lineWidth=1.2;ctx.stroke();
        ctx.font=BONUS_FONT;ctx.fillStyle='#ffffff';
        ctx.textAlign='center';ctx.fillText('+'+label.bonus,right-17,label.y+.5,27);
      }else{
        ctx.font=COUNTRY_FONT;ctx.fillStyle='#30200f';ctx.textAlign='center';ctx.fillText(label.text,label.x,label.y+1);
      }
      ctx.restore();
    }
  }else{
    for(const region of world.continents) plaque(`${region.name} +${region.bonus}`,...region.banner,19,true);
    for(const country of world.territories) plaque(country.mapLabel||country.name,...country.labelAnchor,15,false,country.labelWidth);
  }
  for(const route of [...crossings,...openings]){
    const [x,y]=route.crossing||route.opening;
    let nearest=0;
    route.points.forEach((p,i)=>{if(Math.hypot(p[0]-x,p[1]-y)<Math.hypot(route.points[nearest][0]-x,route.points[nearest][1]-y))nearest=i;});
    const a=route.points[Math.max(0,nearest-1)],b=route.points[Math.min(route.points.length-1,nearest+1)];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    if(route.opening){
      // Ordinary borders have smaller signs; barred mountain/river frontiers
      // retain their large, unmistakable named gates.
      ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(7,0);
      ctx.moveTo(-3,-4);ctx.lineTo(-7,0);ctx.lineTo(-3,4);
      ctx.moveTo(3,-4);ctx.lineTo(7,0);ctx.lineTo(3,4);
      ctx.strokeStyle='#173c39';ctx.lineWidth=5.5;ctx.stroke();
      ctx.strokeStyle='#fff9df';ctx.lineWidth=2;ctx.stroke();ctx.restore();continue;
    }
    // A broad two-way sign has its own dark fill and ivory rim, so it remains
    // readable on snow, forest, water and lava without relying on the scenery.
    ctx.shadowColor='#100f0bcc';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
    const fill=ctx.createLinearGradient(0,-16,0,16);
    fill.addColorStop(0,'#38655d');fill.addColorStop(.5,'#153f3d');fill.addColorStop(1,'#0a2427');
    ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(0,-16);ctx.lineTo(22,0);ctx.lineTo(0,16);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#33271a';ctx.lineWidth=6;ctx.stroke();
    ctx.shadowColor='transparent';ctx.strokeStyle='#fff0bb';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);
    ctx.moveTo(-7,-5);ctx.lineTo(-12,0);ctx.lineTo(-7,5);
    ctx.moveTo(7,-5);ctx.lineTo(12,0);ctx.lineTo(7,5);
    ctx.strokeStyle='#fff9df';ctx.lineWidth=3.1;ctx.stroke();ctx.restore();
  }
  if(world.presentation.clearTravel)for(const {point:[x,y]} of seaLandings(world)){
      // A landing belongs to one named country, not to the next visible army.
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle='#153f43';ctx.strokeStyle='#fff0bb';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,5);ctx.moveTo(-3,-2);ctx.lineTo(3,-2);
      ctx.moveTo(-5,1);ctx.quadraticCurveTo(-5,6,0,5);ctx.quadraticCurveTo(5,6,5,1);ctx.stroke();ctx.restore();
  }
  if(world.presentation.routeLegend){
    for(const route of world.presentation.routes.filter(row=>row.crossing))plaque(route.id,...(route.labelAnchor||[route.crossing[0]+22,route.crossing[1]+13]),12);
    plaque('P: Pass · B: Brücke / Furt · D: Damm',width*.55,height-18,15);
  }
  }
  paintDetails();
  const result = new THREE.CanvasTexture(surface);
  if(details){result.userData.detailsTexture=new THREE.CanvasTexture(details);result.userData.detailsTexture.colorSpace=THREE.SRGBColorSpace;result.userData.updateLabels=figures=>{paintDetails(figures);result.userData.detailsTexture.needsUpdate=true;};result.userData.getLabels=()=>currentLabels;result.userData.getFigureBoxes=()=>liveFigures;result.userData.setLabelPositions=positions=>{labelPositions=positions;paintDetails();result.userData.detailsTexture.needsUpdate=true;};}
  texture.dispose();
  result.name=`Playable map: ${world.id}`;
  return result;
}
