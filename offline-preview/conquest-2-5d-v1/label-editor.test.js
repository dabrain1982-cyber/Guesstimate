import test from 'node:test';
import assert from 'node:assert/strict';
import {labelStorageKey,readLabelPositions,mountLabelEditor} from '../../static/conquest/label-editor.js';

const world={id:'test-map',presentation:{width:1000,height:800},territories:[{id:'country',name:'Land'}],continents:[{id:'region',name:'Kontinent'}]};
function memory(){const values=new Map();return {getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};}
test('Saved positions are isolated per map and reject malformed coordinates',()=>{
  const storage=memory(),key=labelStorageKey(world);
  storage.setItem(key,JSON.stringify({country:[100,200],region:[-10,900],unknown:[20,20]}));
  assert.deepEqual(readLabelPositions(world,storage),{country:[100,200],region:[34,768]});
  assert.deepEqual(readLabelPositions({...world,id:'another-map'},storage),{});
  for(const raw of ['{','null','{"country":["1",2]}','{"country":[null,2]}']){
    storage.setItem(key,raw);assert.deepEqual(readLabelPositions(world,storage),{});
  }
  assert.deepEqual(readLabelPositions(world,undefined),{});
});
test('A requested default correction replaces only that old saved position; later edits still persist',()=>{
  const revised={...world,territories:[{...world.territories[0],labelRevision:1}]},storage=memory(),key=labelStorageKey(world);
  storage.setItem(key,JSON.stringify({country:[100,200],region:[600,300]}));
  assert.deepEqual(readLabelPositions(revised,storage),{region:[600,300]});
  storage.setItem(key+':defaults',JSON.stringify({country:1}));
  assert.deepEqual(readLabelPositions(revised,storage),{country:[100,200],region:[600,300]});
});

// Small event/DOM adapter: exercises the production editor's handlers without
// inventing a second implementation of its coordinate or persistence logic.
class Element {
  constructor(){this.children=[];this.attributes=new Map();this.listeners={};this.dataset={};this.inert=false;this.clientWidth=1000;this.clientHeight=800;this.classList={add(){}};this.namespaceURI='http://www.w3.org/2000/svg';}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(k,v){this.attributes.set(k,v);}
  toggleAttribute(k,on){if(on)this.attributes.set(k,'');else this.attributes.delete(k);}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:20,top:30,width:1000,height:800};}
  set innerHTML(value){this.select=new Element();this.select.value='country';this.output=new Element();}
  querySelector(s){return s==='select'?this.select:this.output;}
  fire(type,extra={}){const e={target:this,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},stopImmediatePropagation(){this.stopped=true;},...extra};for(const f of this.listeners[type]||[])f(e);return e;}
}
test('Dragging only changes signs; closing restores controls; undo/reset and reload preserve positions',()=>{
  const originals=Object.fromEntries(['document','Option','ResizeObserver'].map(k=>[k,globalThis[k]]));
  const links=new Element(),controls=[new Element(),new Element(),new Element(),new Element()];controls[2].inert=true;
  const doc=new Element();doc.head=new Element();doc.body=new Element();doc.createElement=()=>new Element();doc.createElementNS=()=>new Element();
  doc.querySelector=s=>s==='.table-links'?links:controls[['.command-inlay','.country-navigation','#card-hand','#territories'].indexOf(s)];
  globalThis.document=doc;globalThis.Option=class extends Element {constructor(name,id){super();this.value=id;}};globalThis.ResizeObserver=class{observe(){}};
  const defaults=[{id:'country',x:200,y:300,bounds:[160,290,240,310]},{id:'region',x:600,y:200,bounds:[550,185,650,215]}];
  let positions={},renders=0;
  const api={setLabelPositions:p=>{positions=p;},getLabels:()=>defaults.map(l=>{const p=positions[l.id];return p?{...l,x:p[0],y:p[1],bounds:l.bounds.map((v,i)=>v+p[i%2]-[l.x,l.y][i%2])}:l;})};
  try{
    const storage=memory(),viewport=new Element();
    mountLabelEditor({world,texture:{userData:api},viewport,toMap:(x,y)=>[x*1000,y*800],toScreen:(x,y)=>[x/1000,y/800],render:()=>renders++,storage});
    const toggle=links.children[0],panel=doc.body.children[0],overlay=viewport.children[0];
    assert.ok(overlay.attributes.has('hidden'),'Inactive SVG must not intercept gameplay');
    toggle.fire('click');assert.ok(controls.every(c=>c.inert));assert.ok(!overlay.attributes.has('hidden'));
    const down=overlay.fire('pointerdown',{target:overlay.children[0],clientX:220,clientY:330,pointerId:1});
    overlay.fire('pointermove',{clientX:260,clientY:350,pointerId:1});
    const up=overlay.fire('pointerup');assert.ok(down.prevented&&down.stopped&&up.stopped);
    assert.deepEqual(positions.country,[240,320]);assert.deepEqual(readLabelPositions(world,storage),positions);
    panel.fire('click',{target:{dataset:{action:'undo'}}});assert.deepEqual(positions,{});
    doc.fire('keydown',{key:'ArrowRight',shiftKey:true});assert.deepEqual(positions.country,[210,300]);
    panel.select.value='region';panel.select.fire('change');doc.fire('keydown',{key:'ArrowDown'});assert.deepEqual(positions.region,[600,202]);
    panel.fire('click',{target:{dataset:{action:'reset'}}});assert.deepEqual(positions,{});
    panel.fire('click',{target:{dataset:{action:'undo'}}});assert.deepEqual(positions.region,[600,202]);
    panel.fire('click',{target:{dataset:{action:'done'}}});assert.ok(overlay.attributes.has('hidden'));assert.equal(panel.hidden,true);
    assert.deepEqual(controls.map(c=>c.inert),[false,false,true,false]);assert.deepEqual(readLabelPositions(world,storage),positions);assert.ok(renders>=5);
  }finally{for(const [k,v] of Object.entries(originals)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
