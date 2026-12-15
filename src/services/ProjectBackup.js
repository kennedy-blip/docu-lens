// This is a bounded JSON project backup, not a redacted document or an archive.
const MAX_BYTES=25*1024*1024;
const PRESETS=new Set(['Original','Document','Grayscale','Whiteboard','Black & White']);
function validRect(r){return r&&['x0','y0','x1','y1'].every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=1000000)&&r.x0<r.x1&&r.y0<r.y1}
export function makeBackup(project){return JSON.stringify({format:'DOCU-LENS-PROJECT',version:1,project})}
export function parseBackup(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw new Error('Backup exceeds the 25 MiB limit.');
 let data;try{data=JSON.parse(text)}catch{throw new Error('Backup is not valid JSON.')}
 const p=data?.project;if(data?.format!=='DOCU-LENS-PROJECT'||data.version!==1||!p||!Array.isArray(p.pages)||p.pages.length<1||p.pages.length>200)throw new Error('Unsupported or invalid project backup.');
 if(typeof p.title!=='string'||p.title.length>500||typeof p.demo!=='boolean')throw new Error('Invalid project metadata.');
 const ids=new Set();
 for(const page of p.pages){
   if(!page||typeof page.id!=='string'||!page.id||page.id.length>100||ids.has(page.id))throw new Error('Invalid or duplicate page ID.');ids.add(page.id);
   const imageData=value=>typeof value==='string'&&/^data:image\/(png|jpeg|webp|gif|bmp|avif);base64,[a-z0-9+/=\s]+$/i.test(value);
   if(!imageData(page.src)||(page.sourceSrc!==undefined&&!imageData(page.sourceSrc)))throw new Error('Page image is not a supported embedded image.');
   if(typeof page.title!=='string'||page.title.length>500||typeof page.altText!=='string'||page.altText.length>10000||!PRESETS.has(page.preset)||!Number.isInteger(page.rotation)||page.rotation<0||page.rotation>3||!Number.isInteger(page.geometryRevision)||page.geometryRevision<1||!Array.isArray(page.redactions)||page.redactions.length>1000||!page.redactions.every(validRect))throw new Error('Invalid page metadata or redaction geometry.');
   if(page.ocr!==undefined){const o=page.ocr;if(!o||!Number.isInteger(o.geometryRevision)||o.geometryRevision<1||!Array.isArray(o.words)||o.words.length>100000||typeof o.language!=='string'||o.language.length>100||typeof o.engine!=='string'||o.engine.length>100||!Number.isFinite(o.createdAt)||o.words.some(w=>!w||typeof w.text!=='string'||w.text.length>10000||!Number.isFinite(w.confidence)||!validRect(w.rect)))throw new Error('Invalid OCR data.')} 
 }
 if(!ids.has(p.selectedId))throw new Error('Selected page is missing.');
 // Copy only understood properties. Never evaluate or follow embedded content.
 return {title:p.title,demo:p.demo,selectedId:p.selectedId,pages:p.pages.map(x=>({id:x.id,src:x.src,title:x.title,altText:x.altText,preset:x.preset,rotation:x.rotation,geometryRevision:x.geometryRevision,redactions:x.redactions.map(r=>({x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1})),...(x.sourceSrc!==undefined?{sourceSrc:x.sourceSrc}:{}),...(x.ocr!==undefined?{ocr:{geometryRevision:x.ocr.geometryRevision,language:x.ocr.language,engine:x.ocr.engine,createdAt:x.ocr.createdAt,words:x.ocr.words.map(w=>({text:w.text,confidence:w.confidence,rect:{...w.rect}}))}}:{})}))};
}
export {MAX_BYTES};
