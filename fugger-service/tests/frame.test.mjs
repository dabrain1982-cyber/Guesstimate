import test from 'node:test';
import assert from 'node:assert/strict';
import {delta,applyFrame,fullFrame,FRAME_HEADER} from '../frame.mjs';
test('Bildänderungen stellen auch nach ausgelassenen Bildern den vollständigen Inhalt wieder her',()=>{
  const width=640,height=480,first=Buffer.alloc(width*height*4,255),next=Buffer.from(first);
  let viewer=applyFrame(null,delta(null,first,width,height));
  const offset=(120*width+215)*4;next.set([10,20,30,255],offset);
  const change=delta(first,next,width,height);
  assert.equal(change.length,FRAME_HEADER+4);
  viewer=applyFrame(viewer,change);assert.deepEqual(viewer.pixels,next);
  assert.equal(delta(next,next,width,height),null);
  const third=Buffer.from(next);third.set([60,70,80,255],(300*width+200)*4);
  const server=applyFrame(applyFrame(null,fullFrame(viewer)),delta(next,third,width,height));
  viewer=applyFrame(viewer,fullFrame(server));assert.deepEqual(viewer.pixels,third);
});
test('Auflösungswechsel und ungültige Ausschnitte werden sicher behandelt',()=>{
  const one=Buffer.alloc(4*4*4,255),two=Buffer.alloc(8*2*4,128);
  let viewer=applyFrame(null,delta(null,one,4,4));
  viewer=applyFrame(viewer,delta(null,two,8,2));assert.equal(viewer.width,8);assert.deepEqual(viewer.pixels,two);
  const bad=fullFrame(viewer);bad.writeUInt16LE(20,5);assert.throws(()=>applyFrame(viewer,bad));
});
