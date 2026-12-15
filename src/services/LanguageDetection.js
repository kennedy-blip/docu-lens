import { franc } from 'franc-min';

const OCR_LANGUAGE_NAMES = Object.freeze({
  eng: 'English',
  deu: 'German',
  fra: 'French',
  spa: 'Spanish',
  swa: 'Swahili'
});

const DETECTOR_TO_OCR = Object.freeze({
  eng: 'eng',
  deu: 'deu',
  fra: 'fra',
  spa: 'spa',
  swh: 'swa'
});

export function detectDocumentLanguage(text) {
  const normalized = typeof text === 'string' ? text.replace(/\\s+/g, ' ').trim() : '';
  if (normalized.length < 20) {
    return { language: null, detectorCode: 'und', name: 'Undetermined', status: 'insufficient-text' };
  }

  const detectorCode = franc(normalized, { minLength: 20 });
  const language = DETECTOR_TO_OCR[detectorCode] || null;
  if (!language) {
    return {
      language: null,
      detectorCode,
      name: 'Not yet supported',
      status: detectorCode === 'und' ? 'uncertain' : 'unsupported'
    };
  }

  return {
    language,
    detectorCode,
    name: OCR_LANGUAGE_NAMES[language],
    status: 'detected'
  };
}
