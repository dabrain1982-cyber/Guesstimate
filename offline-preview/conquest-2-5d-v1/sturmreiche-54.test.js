import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boardPoint,boardRoute,buildPreviewTerritories} from './territory-model.js';
import {lightArrowPath} from './attack.js';
import {frontierSections,CROSSING_RADIUS} from './map-texture.js';

const world=JSON.parse(readFileSync(new URL('../../static/conquest/worlds/sturmreiche-54.json',import.meta.url)));
test('54 selectable countries use the reduced map and all routes remain reversible',()=>{
  const rows=buildPreviewTerritories(world);
  assert.equal(rows.length,54);
  assert.equal(new Set(rows.map(r=>r.id)).size,54);
  for(const id of ['firnpass','eichenhain','keulenhain','torfhain','kornmark','funkenpass'])assert.ok(!rows.some(r=>r.id===id));
  for(const route of world.presentation.routes){
    const [a,b]=route.ends,forward=boardRoute(world,a,b),backward=boardRoute(world,b,a);
    assert.deepEqual(forward,[...backward].reverse());
    assert.deepEqual(forward[0],boardPoint(a,forward[0].y,world));
    assert.deepEqual(forward.at(-1),boardPoint(b,forward[0].y,world));
    const points=route.points,from=points[0],to=points.at(-1);
    const arrow=lightArrowPath(...from,...to,0,true,points);
    assert.ok(arrow);assert.doesNotMatch(arrow.line+arrow.head,/NaN|Infinity/);
    assert.equal((arrow.head.match(/M /g)||[]).length,1);
  }
});

test('a passage removes the full border stroke, including a segment spanning the entire gap',()=>{
  const points=[[-60,0],[60,0]];
  assert.deepEqual(frontierSections(points,[0,0]),[[[-60,0],[-CROSSING_RADIUS,0]],[[CROSSING_RADIUS,0],[60,0]]]);
  assert.deepEqual(frontierSections(points,null),[points]);
  assert.deepEqual(frontierSections([[-5,0],[5,0]],[0,0]),[]);
});

test('all ten marked passages coincide with their legal frontier; Donnerhort uses the stairs',()=>{
  const gates=world.presentation.routes.filter(r=>r.crossing);
  assert.equal(gates.length,10);
  const distance=(p,a,b)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));
    return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);
  };
  for(const gate of gates){
    const barrier=world.presentation.blockades.find(b=>b.crossing===gate.id);
    assert.deepEqual([...barrier.ends].sort(),[...gate.ends].sort());
    assert.ok(Math.min(...barrier.segments.map(([a,b])=>distance(gate.crossing,a,b)))<.08,gate.id);
    assert.ok(gate.points.some(p=>Math.hypot(p[0]-gate.crossing[0],p[1]-gate.crossing[1])<.001),gate.id);
    for(const path of barrier.paths)for(const section of frontierSections(path,gate.crossing)){
      for(let i=1;i<section.length;i++)assert.ok(distance(gate.crossing,section[i-1],section[i])>=CROSSING_RADIUS-1e-5,gate.id);
    }
  }
  const stairs=gates.find(r=>r.id==='D1');
  assert.ok(Math.hypot(stairs.crossing[0]-414,stairs.crossing[1]-681)<.01);
  assert.ok(stairs.points.some(p=>p[0]===407&&p[1]===672));
  assert.ok(stairs.points.some(p=>p[0]===427&&p[1]===698));
});
