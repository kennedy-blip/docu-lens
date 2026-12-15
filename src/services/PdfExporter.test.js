import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inflateSync} from 'node:zlib';
import {Image,createCanvas,DOMMatrix,ImageData,Path2D} from '@napi-rs/canvas';
import {PDFDocument,PDFName,PDFRawStream} from 'pdf-lib';
import {exportPdf} from './PdfExporter.js';

test('PDF redaction removes text and source pixels, embeds only one new raster',async()=>{
 const originalCanvas=createCanvas(400,200),ctx=originalCanvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,400,200);ctx.fillStyle='red';ctx.fillRect(0,0,400,100);ctx.fillStyle='black';ctx.font='20px sans-serif';ctx.fillText('DOCULENS-SECRET-91427',20,50);ctx.fillText('VISIBLE',20,150);
 const original=originalCanvas.toDataURL('image/png');
 const page={id:'page',title:'Fixture',src:original,preset:'Original',rotation:0,geometryRevision:1,redactions:[{x0:0,y0:0,x1:1000000,y1:500000}],ocr:{geometryRevision:1,words:[{text:'DOCULENS-SECRET-91427',confidence:99,rect:{x0:20000,y0:100000,x1:800000,y1:400000}},{text:'VISIBLE',confidence:99,rect:{x0:50000,y0:600000,x1:400000,y1:800000}}]}};
 const prevImage=globalThis.Image,prevDoc=globalThis.document;globalThis.Image=Image;globalThis.document={createElement:()=>createCanvas(1,1)};
 globalThis.DOMMatrix??=DOMMatrix;globalThis.ImageData??=ImageData;globalThis.Path2D??=Path2D;
 try{
  const fontBytes=await readFile('public/fonts/DejaVuSans.ttf');const result=await exportPdf([page],'Redaction fixture',{fontBytes});
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const doc=await pdfjs.getDocument({data:new Uint8Array(result.bytes),useSystemFonts:true}).promise;const text=(await (await doc.getPage(1)).getTextContent()).items.map(x=>x.str).join(' ');assert.match(text,/VISIBLE/);assert.doesNotMatch(text,/DOCULENS-SECRET-91427/);await doc.destroy();
  const parsed=await PDFDocument.load(result.bytes);const p=parsed.getPages()[0],resources=p.node.Resources(),objects=resources.lookup(PDFName.of('XObject'));let images=[];for(const [,ref] of objects.entries()){const obj=parsed.context.lookup(ref);if(obj instanceof PDFRawStream&&obj.dict.get(PDFName.of('Subtype'))?.toString()==='/Image')images.push(obj)}assert.equal(images.length,1,'only the processed image is embedded');const rgb=inflateSync(images[0].contents);assert.equal(rgb.length,400*200*3);assert.deepEqual([...rgb.subarray((20*400+20)*3,(20*400+20)*3+3)],[0,0,0],'redacted pixel was overwritten');assert.deepEqual([...rgb.subarray((180*400+20)*3,(180*400+20)*3+3)],[255,255,255],'unredacted pixel preserved');assert.notDeepEqual([...rgb.subarray((20*400+20)*3,(20*400+20)*3+3)],[255,0,0]);assert.match(result.hash,/^[0-9a-f]{64}$/);
 }finally{globalThis.Image=prevImage;globalThis.document=prevDoc}
});
