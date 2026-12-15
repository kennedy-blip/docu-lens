import {test} from 'node:test';import assert from 'node:assert/strict';import {validateQuad,quadDimensions,quadTransform,warpPixels} from './Perspective.js';
const q=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
test('full-image perspective preserves all pixels',()=>{const pixels=Uint8ClampedArray.from({length:4*3*4},(_,i)=>i);assert.deepEqual(quadDimensions(q,4,3),{width:4,height:3});assert.deepEqual(warpPixels(pixels,4,3,q,4,3),pixels)});
test('projective transform maps corners precisely',()=>{const quad=[{x:.1,y:.2},{x:.9,y:.1},{x:.8,y:.9},{x:.2,y:.8}],fn=quadTransform(quad);[[0,0],[1,0],[1,1],[0,1]].forEach(([x,y],i)=>{const p=fn(x,y);assert.ok(Math.abs(p.x-quad[i].x)<1e-9&&Math.abs(p.y-quad[i].y)<1e-9)})});
test('invalid, crossed and oversized crops are rejected',()=>{assert.throws(()=>validateQuad([q[0],q[2],q[1],q[3]]));assert.throws(()=>validateQuad([q[0],q[0],q[2],q[3]]));assert.throws(()=>warpPixels(new Uint8ClampedArray(16),2,2,q,4001,4000))});
