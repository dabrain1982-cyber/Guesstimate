import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boardPoint,boardRoute,buildPreviewTerritories} from './territory-model.js';
import {planPieceMotions,createPieceMotion} from './piece-motion.js';
import {lightArrowPath} from './attack.js';

const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-60.json',import.meta.url)));
test('All 60 markers use the new world anchors and a unique selectable identity',()=>{
  const rows=buildPreviewTerritories(world);
  assert.equal(rows.length,60);
  for(const row of rows)assert.deepEqual(row.point,boardPoint(row.id,undefined,world));
  assert.throws(()=>buildPreviewTerritories({...world,territories:world.territories.slice(1)}),/60/);
  assert.equal(new Set(rows.map(r=>r.id)).size,60);
  assert.ok(!rows.some(r=>r.id==='alaska'));
});
test('Every animated road is reversible, starts in its source and follows exact plan waypoints',()=>{
  for(const route of world.presentation.routes){
    const [a,b]=route.ends,forward=boardRoute(world,a,b),backward=boardRoute(world,b,a);
    assert.equal(forward.length,route.points.length);
    assert.deepEqual(forward,[...backward].reverse());
    const start=boardPoint(a,forward[0].y,world),end=boardPoint(b,forward[0].y,world);
    assert.deepEqual(forward[0],start);
    assert.deepEqual(forward.at(-1),end);
  }
  assert.equal(boardRoute(world,'steinfaust','knochenmulde'),null);
  assert.equal(boardRoute(world,'hirschfurt','goldpforte'),null);
  assert.ok(boardRoute(world,'hirschfurt','bernsteinwacht').length>=3);
  for(const route of world.presentation.routes.filter(r=>r.type==='sea'))assert.ok(route.points.length>=2);
  assert.ok(boardRoute(world,'schiffbruch','glutkessel').length>3,'The southern voyage must follow the coast rather than cut across the mainland.');
});
test('Waypoint arrows stay continuous, have one head and trim only their endpoints',()=>{
  const route=[[0,0],[60,0],[60,80],[150,80]];
  const shape=lightArrowPath(0,0,150,80,0,true,route);
  assert.equal((shape.line.match(/M /g)||[]).length,1);
  assert.equal((shape.head.match(/M /g)||[]).length,1);
  assert.match(shape.line,/60\.00 0\.00 L 60\.00 80\.00/);
  assert.match(shape.line,/^M 20\.00 0\.00/);
  assert.match(shape.head,/130\.00 80\.00/);
  const back=lightArrowPath(150,80,0,0,0,false,[...route].reverse());
  assert.ok(back);assert.match(back.head,/20\.00 0\.00/);
  assert.equal(lightArrowPath(0,0,0,0,0,false,[[0,0],[0,0],[0,0]]),null);
  assert.equal(lightArrowPath(0,0,1,1,0,false,[[0,0],[NaN,2],[1,1]]),null);
});
test('Polling a legal friendly transfer creates one motion using new territory IDs',()=>{
  const [a,b]=world.presentation.routes.find(r=>r.type==='sea').ends;
  const before={phase:'fortify',sequence:0,board:{[a]:{owner:'1',armies:8},[b]:{owner:'1',armies:2}}};
  const after=structuredClone(before);after.board[a].armies-=3;after.board[b].armies+=3;
  assert.deepEqual(planPieceMotions(before,after),[{type:'move',from:a,to:b,count:3}]);
  assert.deepEqual(planPieceMotions(after,after),[]);
});
test('A sea transfer animates through its coastal waypoints and is not replayed on polling',()=>{
  const saved=Object.fromEntries(['document','window','matchMedia'].map(k=>[k,globalThis[k]]));
  const route=world.presentation.routes.find(r=>r.id==='S9'),[a,b]=route.ends;
  let captured,flights=0;
  const piece={classList:{add(){}},dataset:{},style:{},setAttribute(){},querySelector(){return null;},
    remove(){},animate(frames,options){captured={frames,options};flights++;return {finished:Promise.resolve(),cancel(){}};}};
  const button=(x,y)=>({classList:{contains:()=>false},style:{cssText:''},getBoundingClientRect:()=>({x,y,width:28,height:28})});
  const layer={dataset:{},getBoundingClientRect:()=>({x:100,y:50}),append(){}};
  const waypoints=boardRoute(world,a,b).map((p,i)=>({left:35+i*31,top:50+i*25}));
  globalThis.document={createElement:()=>piece,addEventListener(){}};
  globalThis.window={addEventListener(){}};
  globalThis.matchMedia=()=>({matches:false});
  try{
    const motion=createPieceMotion(layer,new Map([[a,{button:button(120,80)}],[b,{button:button(300,180)}]]),{routePoints:()=>waypoints});
    const before={phase:'fortify',sequence:0,board:{[a]:{owner:'1',armies:8},[b]:{owner:'1',armies:2}}};
    const after=structuredClone(before);after.board[a].armies-=3;after.board[b].armies+=3;
    motion.update(before);motion.update(after);motion.update(after);
    assert.equal(flights,1);
    assert.equal(captured.frames.length,route.points.length);
    assert.deepEqual(captured.frames.slice(1,-1).map(p=>[parseFloat(p.left),parseFloat(p.top)]),waypoints.slice(1,-1).map(p=>[p.left,p.top]));
    assert.equal(captured.frames[0].offset,0);assert.equal(captured.frames.at(-1).offset,1);
    assert.equal(captured.frames[0].left,'34px');assert.equal(captured.frames.at(-1).left,'214px');
    assert.equal(captured.options.duration,1200);
  }finally{for(const [key,value]of Object.entries(saved)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
