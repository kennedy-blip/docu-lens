import { createWorker } from 'tesseract.js';
import { ocrWordToPpm } from './OcrGeometry.js';

let workerPromise = null;
export async function recognizePage(blob, width, height, onProgress = () => {}) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('A valid page image is required for OCR');
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      workerPath: '/tesseract/worker.min.js',
      corePath: '/tesseract/core/',
      langPath: '/tesseract/lang',
      gzip: true,
      logger: message => onProgress(message)
    });
  }
  let worker;
  try { worker = await workerPromise; }
  catch (error) { workerPromise = null; throw error; }
  const result = await worker.recognize(blob, {}, { blocks: true });
  const words = (result.data.words || []).map((word, index) => ocrWordToPpm(word, width, height, index)).filter(Boolean);
  return { text: result.data.text || '', confidence: Number.isFinite(result.data.confidence) ? result.data.confidence : null, words };
}
export async function terminateOcrWorker() {
  if (!workerPromise) return;
  try { const worker = await workerPromise; await worker.terminate(); }
  finally { workerPromise = null; }
}
