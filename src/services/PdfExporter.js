import {PDFDocument,PDFName,PDFString,TextRenderingMode,beginText,endText,setFontAndSize,setTextMatrix,setTextRenderingMode,showText} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {renderPage} from './ImagePipeline.js';
import {visibleWords} from './OcrService.js';
import {auditExportPlan} from './DocumentAuditMirror.js';

// Exports only freshly rendered page rasters; source assets never enter the PDF.
// OCR words intersecting a redaction or belonging to old geometry are excluded.
export async function exportPdf(pages,title,options={}){
 if(!Array.isArray(pages)||!pages.length)throw new Error('There are no pages to export.');
 const pdf=await PDFDocument.create();pdf.setTitle(title||'Untitled Document');pdf.setProducer('DOCU-LENS');pdf.catalog.set(PDFName.of('Lang'),PDFString.of('en'));pdf.registerFontkit(fontkit);
 const warnings=[];
 let font=null,chars;
 if(pages.some(p=>visibleWords(p).length)){
   let fontBytes=options.fontBytes;
   if(!fontBytes){const base=import.meta.env?.BASE_URL||'/';const response=await fetch(new URL(`${base}fonts/DejaVuSans.ttf`,location.href));if(!response.ok)throw new Error('Local PDF text font could not be loaded.');fontBytes=await response.arrayBuffer()}
   font=await pdf.embedFont(fontBytes,{subset:true});chars=new Set(font.getCharacterSet());
 }
 for(const p of pages){
   const c=await (options.render||renderPage)(p);
   const words=visibleWords(p);
   const audit=auditExportPlan([{id:p.id,width:c.width,height:c.height,redactions:(p.redactions||[]).map(rect=>({rect})),ocrWords:words.map((word,i)=>({id:String(i),rect:word.rect,includeInTextLayer:true}))}]);
   if(audit.some(issue=>issue.severity==='CRITICAL'))throw new Error('Export blocked by critical geometry or OCR/redaction collision.');
   const imageBytes=await (await fetch(c.toDataURL('image/png'))).arrayBuffer();
   const img=await pdf.embedPng(imageBytes);const page=pdf.addPage([c.width*72/200,c.height*72/200]);const pw=page.getWidth(),ph=page.getHeight();
   page.drawImage(img,{x:0,y:0,width:pw,height:ph});
   if(font){const name=page.node.newFontDictionary(font.name,font.ref);for(const word of words){
     if([...word.text].some(ch=>!chars.has(ch.codePointAt(0)))){warnings.push(`Some OCR characters on ${p.title||p.id} are not supported by the bundled font and were omitted.`);continue}
     const r=word.rect,size=Math.max(1,(r.y1-r.y0)/1000000*ph),width=(r.x1-r.x0)/1000000*pw,natural=font.widthOfTextAtSize(word.text,size);if(!natural||!width)continue;
     page.pushOperators(beginText(),setTextRenderingMode(TextRenderingMode.Invisible),setFontAndSize(name,size),setTextMatrix(width/natural,0,0,1,r.x0/1000000*pw,(1-r.y1/1000000)*ph),showText(font.encodeText(word.text)),endText());
   }}
 }
 const bytes=await pdf.save();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');return {bytes,hash,warnings:[...new Set(warnings)]};
}
export function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
