import{PDFDocument,StandardFonts,TextRenderingMode,beginText,endText,setFontAndSize,setTextMatrix,setTextRenderingMode,showText}from'pdf-lib';
import{rectToPixelBox,auditExportPlan}from'./DocumentAuditMirror.js';
import{fitPageToBounds}from'./PdfLayout.js';
import{wordIntersectsRedaction,wordToPdfPlacement}from'./PdfTextLayer.js';
export async function exportPdf(pages,title){
  if(!pages.length)throw new Error('No pages to export');
  const issues=auditExportPlan(pages);
  if(issues.some(x=>x.severity==='CRITICAL'))throw new Error('Critical document integrity issue');
  const pdf=await PDFDocument.create();
  pdf.setTitle(title||'DOCU-LENS Document');
  pdf.setSubject('Scanned document with locally recognized searchable text where available');
  pdf.setLanguage('en');
  const searchFont=await pdf.embedFont(StandardFonts.Helvetica);
  for(const p of pages){
    if(!Number.isSafeInteger(p.width)||!Number.isSafeInteger(p.height)||p.width<=0||p.height<=0)throw new Error('Invalid page dimensions: '+(p.name||p.id));
    const c=document.createElement('canvas');c.width=p.width;c.height=p.height;
    const x=c.getContext('2d');const image=await createImageBitmap(p.blob);
    x.drawImage(image,0,0);image.close();
    for(const r of p.redactions||[]){const b=rectToPixelBox(r.rect,p.width,p.height);x.fillStyle='#000';x.fillRect(b.x,b.y,b.width,b.height);}
    const png=await new Promise((resolve,reject)=>c.toBlob(async b=>b?resolve(new Uint8Array(await b.arrayBuffer())):reject(new Error('Raster encode failed')),'image/png'));
    const embedded=await pdf.embedPng(png),layout=fitPageToBounds(p.width,p.height),page=pdf.addPage([layout.width,layout.height]);
    page.drawImage(embedded,{x:0,y:0,width:layout.width,height:layout.height});
    // Invisible selectable text is added only for fresh OCR words outside all redaction regions.
    if(p.ocrStatus==='complete'&&Array.isArray(p.ocrWords)){
      const fontKey=page.node.newFontDictionary(searchFont.name,searchFont.ref);
      for(const word of p.ocrWords){
        if(typeof word?.text!=='string'||!word.text.trim()||wordIntersectsRedaction(word,p.redactions||[]))continue;
        const placement=wordToPdfPlacement(word,layout.width,layout.height);
        if(!placement)continue;
        try {
          const text=word.text.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,200);
          page.pushOperators(beginText(),setTextRenderingMode(TextRenderingMode.Invisible),setFontAndSize(fontKey,placement.size),setTextMatrix(1,0,0,1,placement.x,placement.y),showText(searchFont.encodeText(text)),endText());
        } catch {
          // A rare glyph outside the embedded standard font must not abort the visual PDF export.
        }
      }
    }
  }
  const bytes=await pdf.save(),hash=await crypto.subtle.digest('SHA-256',bytes);
  return{bytes,byteLength:bytes.byteLength,sha256:[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')};
}