// Node smoke test: verifies local English traineddata and the installed Tesseract core.
// The browser worker and offline service worker still require browser testing.
import {createWorker} from 'tesseract.js';
import {resolve} from 'node:path';
const worker=await createWorker('eng',1,{langPath:resolve('public/ocr'),cacheMethod:'none'});
try{const result=await worker.recognize(resolve('test/fixtures/ocr-english.png'));if(!result.data.text.includes('DOCULENS OCR TEST 91427'))throw new Error(`Unexpected OCR result: ${JSON.stringify(result.data.text)}`);console.log('Local English OCR smoke test passed:',JSON.stringify(result.data.text.trim()));}finally{await worker.terminate()}
