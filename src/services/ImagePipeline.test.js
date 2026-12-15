import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderPage} from './ImagePipeline.js';

test('raster redaction overwrites the expected pixels without mutating source pixels',async()=>{
 const source=Uint8ClampedArray.from(Array.from({length:16},()=>[200,100,50,255]).flat());
 let pixels;
 class FakeImage {constructor(){this.width=4;this.height=4}set src(value){queueMicrotask(()=>this.onload())}}
 const oldImage=globalThis.Image,oldDocument=globalThis.document;
 globalThis.Image=FakeImage;
 globalThis.document={createElement(){return {width:0,height:0,getContext(){return {translate(){},rotate(){},setTransform(){},drawImage(){pixels=new Uint8ClampedArray(source)},fillRect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){let n=(j*4+i)*4;pixels.set([0,0,0,255],n)}}}}}}};
 try{await renderPage({src:'image',rotation:0,preset:'Original',redactions:[{x0:250000,y0:250000,x1:500000,y1:500000}]});assert.deepEqual([...pixels.slice(20,24)],[0,0,0,255]);assert.deepEqual([...pixels.slice(0,4)],[200,100,50,255]);assert.deepEqual([...source.slice(20,24)],[200,100,50,255])}finally{globalThis.Image=oldImage;globalThis.document=oldDocument}
});

test('generated demo supplies grounded selectable words',async()=>{const {createCanvas}=await import('@napi-rs/canvas');const {demoPage}=await import('./ImagePipeline.js');const previous=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};try{const result=demoPage('Welcome to DOCU-LENS',['A test account 91427'],1);assert.match(result.src,/^data:image\/png;base64,/);const word=result.words.find(w=>w.text==='91427');assert.ok(word);assert.ok(word.rect.x1>word.rect.x0&&word.rect.y1>word.rect.y0)}finally{globalThis.document=previous}});
