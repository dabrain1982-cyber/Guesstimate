export const labelStorageKey=world=>`conquest:label-positions:${world.id}:v1`;
export function validLabelPositions(world,value){
  const allowed=new Set([...world.territories,...world.continents].map(r=>r.id)),result={};
  if(!value||typeof value!=='object')return result;
  for(const [id,p] of Object.entries(value))if(allowed.has(id)&&Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)){
    result[id]=[Math.max(34,Math.min(world.presentation.width-34,p[0])),Math.max(32,Math.min(world.presentation.height-32,p[1]))];
  }
  return result;
}
export function readLabelPositions(world,storage){
  try{
    const key=labelStorageKey(world),positions=validLabelPositions(world,JSON.parse(storage.getItem(key)||'{}'));
    const revisions=JSON.parse(storage.getItem(key+':defaults')||'{}')||{};
    for(const row of world.territories)if(row.labelRevision&&revisions[row.id]!==row.labelRevision)delete positions[row.id];
    return positions;
  }catch{return {};}
}
export function mountLabelEditor({world,texture,viewport,toMap,toScreen,render,storage}){
  const api=texture.userData;if(!api.setLabelPositions)return;
  let positions=readLabelPositions(world,storage),history=[],drag=null,active=false,selected='';
  api.setLabelPositions(positions);
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./label-editor.css',import.meta.url);document.head.append(css);
  const toggle=document.createElement('button');toggle.type='button';toggle.className='label-editor-toggle';toggle.textContent='Beschriftung';toggle.setAttribute('aria-expanded','false');
  document.querySelector('.table-links').append(toggle);
  const panel=document.createElement('section');panel.className='label-editor-panel';panel.hidden=true;panel.setAttribute('aria-label','Beschriftung verschieben');
  panel.innerHTML='<strong>Beschriftung verschieben</strong><label>Schild <select aria-label="Schild auswählen"></select></label><p>Schild ziehen oder auswählen und mit den Pfeiltasten verschieben.</p><div><button type="button" data-action="undo">Rückgängig</button><button type="button" data-action="reset">Standard</button><button type="button" data-action="export">Exportieren</button><button type="button" data-action="done">Fertig</button></div><output role="status">Positionen werden in diesem Browser gespeichert.</output>';
  document.body.append(panel);
  const select=panel.querySelector('select'),status=panel.querySelector('output');
  for(const [title,rows] of [['Länder',world.territories],['Kontinente',world.continents]]){
    const group=document.createElement('optgroup');group.label=title;
    for(const row of rows)group.append(new Option(row.name,row.id));select.append(group);
  }
  const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');overlay.classList.add('label-editor-overlay');overlay.setAttribute('hidden','');overlay.setAttribute('aria-label','Schilder auf dem Spielbrett verschieben');viewport.append(overlay);
  function draw(){
    const w=viewport.clientWidth,h=viewport.clientHeight;overlay.setAttribute('viewBox',`0 0 ${w} ${h}`);overlay.replaceChildren();
    for(const label of api.getLabels()){
      const [a,b,c,d]=label.bounds,polygon=document.createElementNS(overlay.namespaceURI,'polygon');
      polygon.setAttribute('points',[[a,b],[c,b],[c,d],[a,d]].map(p=>{const [x,y]=toScreen(...p);return `${x*w},${y*h}`;}).join(' '));
      polygon.dataset.id=label.id;polygon.dataset.selected=String(label.id===selected);overlay.append(polygon);
    }
  }
  function save(){
    try{
      const key=labelStorageKey(world);storage.setItem(key,JSON.stringify(positions));
      storage.setItem(key+':defaults',JSON.stringify(Object.fromEntries(world.territories.filter(r=>r.labelRevision).map(r=>[r.id,r.labelRevision]))));
      status.textContent='Gespeichert - gilt auch nach dem Neuladen.';
    }catch{status.textContent='Speichern nicht möglich. Die Positionen gelten bis zum Neuladen; bitte exportieren.';}
  }
  function move(id,x,y){
    const label=api.getLabels().find(l=>l.id===id);if(!label)return;
    const hw=(label.bounds[2]-label.bounds[0])/2,hh=(label.bounds[3]-label.bounds[1])/2;
    positions={...positions,[id]:[Math.max(34+hw,Math.min(world.presentation.width-34-hw,x)),Math.max((world.presentation.labelTopMargin??32)+hh,Math.min(world.presentation.height-32-hh,y))]};
    api.setLabelPositions(positions);render();draw();
  }
  const controls=[document.querySelector('.command-inlay'),document.querySelector('.country-navigation'),document.querySelector('#card-hand'),document.querySelector('#territories')].filter(Boolean);
  const previousInert=new Map();
  function setActive(value){
    active=value;panel.hidden=!value;overlay.toggleAttribute('hidden',!value);toggle.setAttribute('aria-expanded',String(value));
    for(const control of controls){if(value){previousInert.set(control,control.inert);control.inert=true;}else control.inert=previousInert.get(control)||false;}
    if(value){selected=select.value;draw();}else{drag=null;save();}
  }
  toggle.addEventListener('click',()=>setActive(!active));
  select.addEventListener('change',()=>{selected=select.value;draw();});
  overlay.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();const id=e.target.dataset.id;if(!id)return;
    const label=api.getLabels().find(l=>l.id===id),rect=viewport.getBoundingClientRect();
    const p=toMap((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
    history.push(structuredClone(positions));selected=id;select.value=id;drag={id,dx:label.x-p[0],dy:label.y-p[1]};overlay.setPointerCapture(e.pointerId);draw();
  });
  overlay.addEventListener('pointermove',e=>{
    if(!drag)return;e.preventDefault();e.stopPropagation();const rect=viewport.getBoundingClientRect();
    const p=toMap((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);move(drag.id,p[0]+drag.dx,p[1]+drag.dy);
  });
  const finish=e=>{e.preventDefault();e.stopPropagation();if(drag){drag=null;save();}};overlay.addEventListener('pointerup',finish);overlay.addEventListener('pointercancel',finish);
  overlay.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
  document.addEventListener('keydown',e=>{
    if(!active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setActive(false);return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.target===select)return;
    e.preventDefault();e.stopImmediatePropagation();const label=api.getLabels().find(l=>l.id===selected);if(!label)return;
    history.push(structuredClone(positions));const step=e.shiftKey?10:2;move(selected,label.x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),label.y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0));save();
  },true);
  panel.addEventListener('click',e=>{
    const action=e.target.dataset.action;
    if(action==='done')setActive(false);
    if(action==='undo'&&history.length){positions=history.pop();api.setLabelPositions(positions);save();render();draw();}
    if(action==='reset'){history.push(structuredClone(positions));positions={};api.setLabelPositions(positions);save();render();draw();}
    if(action==='export'){
      const data={world:world.id,positions:Object.fromEntries(api.getLabels().map(l=>[l.id,[l.x,l.y]]))};
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Conquest-Beschriftung.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  new ResizeObserver(()=>{if(active)draw();}).observe(viewport);
  return {close:()=>setActive(false)};
}
