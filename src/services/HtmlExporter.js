function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function blobDataUrl(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error||new Error('Could not read page image'));reader.readAsDataURL(blob);});}
async function renderPage(page){
 if(!Number.isSafeInteger(page.width)||!Number.isSafeInteger(page.height)||page.width<=0||page.height<=0)throw new Error('Invalid page dimensions');
 const bitmap=await createImageBitmap(page.blob);
 try{
  const canvas=document.createElement('canvas');canvas.width=page.width;canvas.height=page.height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');
  ctx.drawImage(bitmap,0,0,page.width,page.height);ctx.fillStyle='#000';
  for(const item of page.redactions||[]){const r=item.rect;if(!r)continue;const x=Math.round(r.x0/1000000*page.width),y=Math.round(r.y0/1000000*page.height),right=Math.round(r.x1/1000000*page.width),bottom=Math.round(r.y1/1000000*page.height);ctx.fillRect(x,y,Math.max(0,right-x),Math.max(0,bottom-y));}
  return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not render redacted page')),'image/png'));
 }finally{bitmap.close();}
}
export async function exportHtml(pages,title='Document'){
 if(!Array.isArray(pages)||!pages.length)throw new Error('There are no pages to export');
 const sections=[];
 for(let i=0;i<pages.length;i++){const p=pages[i],safeBlob=await renderPage(p),src=await blobDataUrl(safeBlob);sections.push('<section class="page"><h2>'+escapeHtml(p.name||('Page '+(i+1)))+'</h2><img src="'+src+'" alt="'+escapeHtml(p.name||('Page '+(i+1)))+'"></section>');}
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+'</title><style>*{box-sizing:border-box}body{margin:0;padding:2rem;background:#eef1f5;color:#172333;font:16px system-ui,sans-serif}.document{max-width:960px;margin:auto}.page{background:white;margin:0 auto 2rem;padding:1.5rem;box-shadow:0 8px 28px #17233318;break-after:page}.page img{display:block;max-width:100%;height:auto;margin:auto}.page h2{font-size:1rem;font-weight:600;color:#536174}@media print{body{padding:0;background:white}.page{box-shadow:none;margin:0;break-after:page}}</style></head><body><main class="document"><h1>'+escapeHtml(title)+'</h1>'+sections.join('')+'</main></body></html>';
 return {blob:new Blob([html],{type:'text/html;charset=utf-8'}),html};
}
