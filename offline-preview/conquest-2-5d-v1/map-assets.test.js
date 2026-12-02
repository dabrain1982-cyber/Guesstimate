import test from 'node:test';
import assert from 'node:assert/strict';
import {loadMapTexture} from './map-texture.js';

const pathname='/static/conquest/maps/sturmreiche-54-biomes.png';
const cases=[
  ['https://example.test/guesstimate/karten/welteroberung/tisch-assets/map-texture.js?v=61','https://example.test/guesstimate'],
  ['http://127.0.0.1:8784/karten/welteroberung/tisch-assets/map-texture.js','http://127.0.0.1:8784'],
  ['https://example.test/club/guesstimate/karten/welteroberung/tisch-assets/map-texture.js','https://example.test/club/guesstimate'],
  ['http://127.0.0.1:8784/offline-preview/conquest-2-5d-v1/map-texture.js','http://127.0.0.1:8784'],
];
for(const [moduleUrl,base] of cases)test(`The texture loader keeps the application's path at ${base}`,async()=>{
  let requested;
  const texture={image:{}};
  const loader={loadAsync:async url=>{requested=url;return texture;}};
  const world={presentation:{mapUrl:pathname}};
  assert.equal(await loadMapTexture(loader,world,'unused',moduleUrl),texture);
  assert.equal(requested,base+pathname);
  assert.equal(world.presentation.mapUrl,pathname);
});
test('The original world keeps its routed map fallback',async()=>{
  const fallback='https://example.test/guesstimate/karten/welteroberung/tisch-assets/assets/karte.png';
  let requested;
  await loadMapTexture({loadAsync:async url=>{requested=url;return {};}},{},fallback,cases[0][0]);
  assert.equal(requested,fallback);
});
test('An already prefixed map URL is not prefixed twice',async()=>{
  const url='/guesstimate/static/conquest/maps/fantasy-terrain-v1.png';
  let requested;
  await loadMapTexture({loadAsync:async value=>{requested=value;return {};}},{presentation:{mapUrl:url}},'unused',cases[0][0]);
  assert.equal(requested,url);
});
test('A missing image reports a map load failure, not a graphics capability claim',async()=>{
  const original=new Error('image response was HTML');
  await assert.rejects(loadMapTexture({loadAsync:async()=>{throw original;}},{presentation:{mapUrl:pathname}},'unused',cases[0][0]),
    error=>error.code==='CONQUEST_MAP_LOAD_FAILED'&&error.cause===original&&error.message.includes('Kartenbild'));
});
