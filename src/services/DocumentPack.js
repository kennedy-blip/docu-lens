import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate';

const MAX_PAGES = 250;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_PACK_BYTES = 500 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function validateRect(rect) {
  if (!rect || !['x0','y0','x1','y1'].every(k => Number.isSafeInteger(rect[k]))) throw new Error('Invalid redaction geometry');
  if (rect.x0 < 0 || rect.y0 < 0 || rect.x1 > 1000000 || rect.y1 > 1000000 || rect.x1 <= rect.x0 || rect.y1 <= rect.y0) throw new Error('Redaction geometry is out of bounds');
}
function safeId(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw new Error('Invalid page identifier');
  return id;
}
export async function packDocument({ title = 'Document', pages = [] }) {
  if (!Array.isArray(pages) || !pages.length || pages.length > MAX_PAGES) throw new Error('Document must contain 1–250 pages');
  const files = {};
  let totalSourceBytes = 0;
  const manifest = { format: 'DOCU-LENS-PACK', version: 1, title: String(title).slice(0, 240), pages: [] };
  for (const page of pages) {
    const id = safeId(page.id);
    if (!Number.isSafeInteger(page.width) || !Number.isSafeInteger(page.height) || page.width < 1 || page.height < 1 || page.width > 30000 || page.height > 30000) throw new Error('Invalid page dimensions');
    if (!(page.blob instanceof Blob) || !IMAGE_TYPES.has(page.blob.type) || page.blob.size > MAX_FILE_BYTES) throw new Error('Unsupported or oversized page image');
    totalSourceBytes += page.blob.size;
    if (totalSourceBytes > MAX_PACK_BYTES) throw new Error('Document source images exceed the 500 MB pack limit');
    const redactions = (page.redactions || []).map(item => { validateRect(item.rect); return { id: safeId(item.id), rect: item.rect }; });
    const path = 'pages/' + id + '.img';
    files[path] = new Uint8Array(await page.blob.arrayBuffer());
    const ocrWords = (page.ocrWords || []).map(word => {
      safeId(word.id);
      validateRect(word.rect);
      return { id: word.id, text: String(word.text || '').slice(0, 2000), confidence: Number.isFinite(word.confidence) ? Math.max(0, Math.min(100, word.confidence)) : null, rect: word.rect, includeInTextLayer: word.includeInTextLayer === true };
    });
    manifest.pages.push({ id, name: String(page.name || 'Page').slice(0, 240), width: page.width, height: page.height, mime: page.blob.type, path, redactions, ocrText: String(page.ocrText || '').slice(0, 50000), ocrStatus: String(page.ocrStatus || 'not-run').slice(0, 24), ocrConfidence: Number.isFinite(page.ocrConfidence) ? page.ocrConfidence : null, ocrUpdatedAt: Number.isFinite(page.ocrUpdatedAt) ? page.ocrUpdatedAt : null, ocrWords });
  }
  const manifestBytes = strToU8(JSON.stringify(manifest));
  if (manifestBytes.byteLength > 1024 * 1024) throw new Error('Document metadata exceeds the 1 MB pack limit');
  files['manifest.json'] = manifestBytes;
  const output = zipSync(files, { level: 6 });
  if (output.byteLength > MAX_PACK_BYTES) throw new Error('Generated pack exceeds 500 MB limit');
  return output;
}
export async function unpackDocument(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!bytes.length || bytes.byteLength > MAX_PACK_BYTES) throw new Error('Invalid or oversized document pack');
  let files;
  try {
    let entryCount = 0, expandedBytes = 0;
    files = unzipSync(bytes, { filter: entry => {
      if (++entryCount > MAX_PAGES + 1) throw new Error('Pack contains too many archive entries');
      const isManifest = entry.name === 'manifest.json';
      const isPage = /^pages\/[a-zA-Z0-9_-]{1,80}\.img$/.test(entry.name);
      if (!isManifest && !isPage) throw new Error('Pack contains an unexpected file path');
      const limit = isManifest ? 1024 * 1024 : MAX_FILE_BYTES;
      if (!Number.isSafeInteger(entry.originalSize) || entry.originalSize < 1 || entry.originalSize > limit) throw new Error('Pack entry exceeds its decompressed size limit');
      expandedBytes += entry.originalSize;
      if (expandedBytes > MAX_PACK_BYTES) throw new Error('Pack expands beyond the 500 MB limit');
      return true;
    } });
  } catch (error) { throw new Error('Pack archive rejected: ' + (error?.message || 'damaged or invalid')); }
  if (!files['manifest.json']) throw new Error('Pack manifest is missing');
  let manifest;
  try { manifest = JSON.parse(strFromU8(files['manifest.json'])); } catch { throw new Error('Pack manifest is not valid JSON'); }
  if (manifest.format !== 'DOCU-LENS-PACK' || manifest.version !== 1 || !Array.isArray(manifest.pages) || !manifest.pages.length || manifest.pages.length > MAX_PAGES) throw new Error('Unsupported pack format or version');
  const ids = new Set(), pages = [];
  for (const entry of manifest.pages) {
    const id = safeId(entry.id);
    if (ids.has(id)) throw new Error('Duplicate page identifier');
    ids.add(id);
    if (!Number.isSafeInteger(entry.width) || !Number.isSafeInteger(entry.height) || entry.width < 1 || entry.height < 1 || entry.width > 30000 || entry.height > 30000) throw new Error('Invalid page dimensions in pack');
    if (!IMAGE_TYPES.has(entry.mime) || typeof entry.path !== 'string' || entry.path !== 'pages/' + id + '.img') throw new Error('Invalid page asset reference');
    const asset = files[entry.path];
    if (!asset || !asset.length || asset.length > MAX_FILE_BYTES) throw new Error('Page asset is missing or oversized');
    const redactions = (entry.redactions || []).map(item => { safeId(item.id); validateRect(item.rect); return { id: item.id, rect: item.rect }; });
    const ocrWords = (entry.ocrWords || []).map(word => { safeId(word.id); validateRect(word.rect); return { id: word.id, text: String(word.text || '').slice(0, 2000), confidence: Number.isFinite(word.confidence) ? word.confidence : null, rect: word.rect, includeInTextLayer: word.includeInTextLayer === true }; });
    pages.push({ id, name: String(entry.name || 'Page').slice(0, 240), width: entry.width, height: entry.height, blob: new Blob([asset], { type: entry.mime }), redactions, ocrText: String(entry.ocrText || '').slice(0, 50000), ocrStatus: String(entry.ocrStatus || 'not-run').slice(0, 24), ocrConfidence: Number.isFinite(entry.ocrConfidence) ? entry.ocrConfidence : null, ocrUpdatedAt: Number.isFinite(entry.ocrUpdatedAt) ? entry.ocrUpdatedAt : null, ocrWords });
  }
  return { title: String(manifest.title || 'Document').slice(0, 240), pages };
}
