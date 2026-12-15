import test from 'node:test';
import assert from 'node:assert/strict';
import { orderCorners, validateCorners, perspectiveTransform, rotateNormalizedRectClockwise } from './DocumentGeometry.js';

test('orders four corners clockwise from top-left',()=>{
 const p=orderCorners([{x:90,y:90},{x:10,y:10},{x:90,y:10},{x:10,y:90}]);
 assert.deepEqual(p,[{x:10,y:10},{x:90,y:10},{x:90,y:90},{x:10,y:90}]);
});
test('rejects crossed, tiny and out-of-bounds quadrilaterals',()=>{
 assert.equal(validateCorners([{x:1,y:1},{x:99,y:99},{x:99,y:1},{x:1,y:99}],100,100),false);
 assert.equal(validateCorners([{x:2,y:2},{x:4,y:2},{x:4,y:4},{x:2,y:4}],100,100),false);
 assert.equal(validateCorners([{x:-1,y:1},{x:90,y:1},{x:90,y:90},{x:1,y:90}],100,100),false);
});
test('perspective warp maps a rectangular page and preserves pixels',()=>{
 const pixels=new Uint8ClampedArray(100*120*4);
 for(let i=0;i<pixels.length;i+=4){pixels[i]=200;pixels[i+1]=100;pixels[i+2]=50;pixels[i+3]=255;}
 const result=perspectiveTransform({data:pixels},100,120,[{x:0,y:0},{x:99,y:0},{x:99,y:119},{x:0,y:119}]);
 assert.equal(result.width,100);assert.equal(result.height,120);
 assert.equal(result.imageData.data[0],200);assert.equal(result.imageData.data[3],255);
});

test('clockwise page rotation maps redaction rectangles without losing coverage',()=>{
 assert.deepEqual(rotateNormalizedRectClockwise({x0:100000,y0:200000,x1:400000,y1:600000}),{x0:400000,y0:100000,x1:800000,y1:400000});
 assert.throws(()=>rotateNormalizedRectClockwise({x0:-1,y0:0,x1:10,y1:10}),/bounds/);
});

test('perspective warp maps a skewed page quadrilateral into a flat rectangle',()=>{
 const width=120,height=120,pixels=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;pixels[i]=x;pixels[i+1]=y;pixels[i+2]=0;pixels[i+3]=255;}
 const corners=[{x:10,y:10},{x:100,y:5},{x:110,y:110},{x:5,y:100}];
 const result=perspectiveTransform({data:pixels},width,height,corners);
 const first=result.imageData.data;
 assert.equal(first[0],10);assert.equal(first[1],10);assert.equal(first[3],255);
 const last=(result.height*result.width-1)*4;
 assert.equal(first[last],110);assert.equal(first[last+1],110);assert.equal(first[last+3],255);
});
