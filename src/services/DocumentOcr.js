import { detectDocumentLanguage } from './LanguageDetection.js';
import { OCR_LANGUAGES } from './OcrService.js';

export async function recognizePageWithDetection(page, {
  recognizePage,
  autoDetect = true,
  fallbackLanguage = 'eng',
  onProgress = () => {},
  detectLanguage = detectDocumentLanguage
}) {
  if (!page?.blob || !Number.isSafeInteger(page.width) || !Number.isSafeInteger(page.height)) {
    throw new Error('A valid document page is required');
  }
  if (typeof recognizePage !== 'function') throw new TypeError('An OCR recognizer is required');
  if (!Object.hasOwn(OCR_LANGUAGES, fallbackLanguage)) throw new Error('Unsupported fallback OCR language');

  let detection = { language: null, detectorCode: null, name: 'Manual selection', status: 'manual' };
  let result;
  let language = fallbackLanguage;

  if (autoDetect) {
    const sample = await recognizePage(page.blob, page.width, page.height, onProgress, 'eng');
    detection = detectLanguage(sample.text);
    language = detection.language && Object.hasOwn(OCR_LANGUAGES, detection.language)
      ? detection.language
      : fallbackLanguage;
    result = language === 'eng'
      ? sample
      : await recognizePage(page.blob, page.width, page.height, onProgress, language);
  } else {
    result = await recognizePage(page.blob, page.width, page.height, onProgress, language);
  }

  return {
    ...result,
    language,
    detectedLanguage: detection.language,
    detectionStatus: detection.status,
    detectionName: detection.name,
    detectorCode: detection.detectorCode
  };
}

export async function recognizeDocumentPages(pages, options) {
  if (!Array.isArray(pages)) throw new TypeError('Document pages must be an array');
  const results = [];
  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    options.onPageStart?.(page, index, pages.length);
    try {
      const recognized = await recognizePageWithDetection(page, options);
      results.push({ pageId: page.id, index, status: 'complete', ...recognized });
    } catch (error) {
      results.push({ pageId: page.id, index, status: 'failed', error: error?.message || 'OCR failed' });
    }
  }
  return results;
}

// Results are safe to attach only to the exact raster and dimensions recognized.
// A page may have been rotated, enhanced, replaced, deleted or restored while OCR ran.
export function applyRecognizedPages(currentPages, snapshots, results) {
  const sourceById = new Map(snapshots.map(page => [page.id, { blob: page.blob, width: page.width, height: page.height }]));
  const byId = new Map(results.map(result => [result.pageId, result]));
  let changed = 0, completed = 0, failed = 0;
  const pages = currentPages.map(page => {
    const result = byId.get(page.id), source = sourceById.get(page.id);
    if (!result || !source) return page;
    if (page.blob !== source.blob || page.width !== source.width || page.height !== source.height) { changed++; return page; }
    if (result.status !== 'complete') { failed++; return { ...page, ocrStatus:'failed', ocrError:result.error }; }
    completed++;
    return { ...page, ocrText:result.text, ocrWords:result.words, ocrStatus:'complete', ocrLanguage:result.language, ocrDetectedLanguage:result.detectedLanguage, ocrDetectionStatus:result.detectionStatus, ocrConfidence:result.confidence??null, ocrUpdatedAt:Date.now(), ocrError:null };
  });
  return { pages, completed, failed, changed };
}
