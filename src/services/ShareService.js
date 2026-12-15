import {Capacitor,registerPlugin} from '@capacitor/core';
import {download} from './PdfExporter.js';
const DocumentShare=registerPlugin('DocumentShare');
export async function deliver(blob,filename){
 if(!Capacitor.isNativePlatform()){download(blob,filename);return 'download'}
 if(blob.size>20*1024*1024)throw new Error('Native sharing is limited to 20 MiB. Use the web app to export this file.');
 const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(r.error);r.readAsDataURL(blob)});
 await DocumentShare.shareDocument({filename,mimeType:blob.type.split(';')[0]||'application/octet-stream',base64:data.slice(data.indexOf(',')+1)});return 'share';
}
