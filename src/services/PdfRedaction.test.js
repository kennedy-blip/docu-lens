import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {loadImage,createCanvas,DOMMatrix,ImageData,Path2D} from '@napi-rs/canvas';
import {PDFDocument,PDFName,PDFRawStream} from 'pdf-lib';
import {exportPdf} from './PdfExporter.js';

test('redacted OCR words and source pixels do not survive PDF export',async()=>{
 const source=createCanvas(400,200),ctx=source.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,400,200);ctx.fillStyle='red';ctx.fillRect(0,0,400,100);ctx.fillStyle='black';ctx.font='20px sans-serif';ctx.fillText('DOCULENS-SECRET-91427',20,50);ctx.fillText('VISIBLE',20,150);
 const sourceBlob=new Blob([source.toBuffer('image/png')],{type:'image/png'});
 const page={id:'p1',name:'Fixture',blob:sourceBlob,width:400,height:200,redactions:[{id:'r1',rect:{x0:0,y0:0,x1:1000000,y1:500000}}],ocrStatus:'complete',ocrWords:[{id:'w1',text:'DOCULENS-SECRET-91427',includeInTextLayer:false,rect:{x0:20000,y0:100000,x1:800000,y1:400000}},{id:'w2',text:'VISIBLE',includeInTextLayer:false,rect:{x0:50000,y0:600000,x1:400000,y1:800000}}]};
 const oldDocument=globalThis.document,oldBitmap=globalThis.createImageBitmap;
 globalThis.document={createElement:()=>createCanvas(1,1)};
 globalThis.createImageBitmap=async blob=>{const img=await loadImage(Buffer.from(await blob.arrayBuffer()));img.close=()=>{};return img};
 globalThis.DOMMatrix??=DOMMatrix;globalThis.ImageData??=ImageData;globalThis.Path2D??=Path2D;
 try{const result=await exportPdf([page],'Fixture');const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array(result.bytes),useSystemFonts:true}).promise;const text=(await (await doc.getPage(1)).getTextContent()).items.map(x=>x.str).join(' ');assert.match(text,/VISIBLE/);assert.doesNotMatch(text,/DOCULENS-SECRET-91427/);await doc.destroy();
 const parsed=await PDFDocument.load(result.bytes),resources=parsed.getPages()[0].node.Resources(),objects=resources.lookup(PDFName.of('XObject'));const images=[];for(const [,ref] of objects.entries()){const o=parsed.context.lookup(ref);if(o instanceof PDFRawStream&&o.dict.get(PDFName.of('Subtype'))?.toString()==='/Image')images.push(o)}assert.equal(images.length,1);const rgb=inflateSync(images[0].contents);assert.equal(rgb.length,400*200*3);assert.deepEqual([...rgb.subarray((20*400+20)*3,(20*400+20)*3+3)],[0,0,0]);assert.deepEqual([...rgb.subarray((180*400+20)*3,(180*400+20)*3+3)],[255,255,255]);assert.equal(sourceBlob.size,source.toBuffer('image/png').length);assert.match(result.sha256,/^[0-9a-f]{64}$/);
 }finally{globalThis.document=oldDocument;globalThis.createImageBitmap=oldBitmap}
});
