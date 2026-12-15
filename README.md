# DOCU-LENS

Private, offline-first document scanning and PDF workspace built with Svelte 5, Vite, and Capacitor 6. The browser workspace stores documents in IndexedDB; the Android shell uses the same local-first application.

## Current capabilities

- Import image pages or capture a page with the Capacitor Camera plugin.
- Organize multi-page documents: select, reorder, rotate, and delete pages.
- Apply raster enhancement presets.
- Draw editable redaction regions; PDF and HTML exporters burn opaque black pixels into output page images.
- Export PDFs with invisible selectable/searchable OCR text and self-contained HTML.
- Export/import versioned .dlpack backups containing page images, redactions, and OCR metadata.
- Keep documents in IndexedDB with bounded undo/redo.
- Run local OCR with bundled English, German, French, Spanish, and Swahili traineddata, worker, and WASM core.
- Review OCR word confidence with a per-page quality summary and a queue of low-confidence or unscored words; uncertain words are retained rather than silently discarded.
- Suggest page corners, refine them with four draggable handles, and apply a local perspective warp.
- Run integrity checks for page IDs, dimensions, missing images, redaction geometry, OCR geometry, stale OCR, and similar page fingerprints.
- Install as a PWA and build an Android release APK through GitHub Actions.

## Local development

Use Node.js 22 or newer. The Capacitor 6 CLI is adapted at install time for patched tar 8; the compatibility patch fails closed if the upstream extractor changes.

```sh
npm ci
npm run test:js
npm run build
npm run dev
```

Android build (requires Android SDK and Java 17):

```sh
npx cap add android   # only for a new checkout without android/
npm run android:sync
cd android
./gradlew assembleRelease
```

## Home Beacon integration

The web page loads the externally hosted Home Beacon client when a network connection is available. This third-party script runs with access to the page; its behavior and data handling are governed by the Home Beacon service and have not been independently verified here. The script is not bundled or required to load the application shell offline.

## OCR and offline behavior

OCR language models are copied into public/tesseract/lang during the build. The interface offers English, German, French, Spanish, and Swahili. Automatic language detection runs locally against an initial OCR text sample, then uses the matching bundled OCR model when the result is supported. Run OCR on one page or use **Recognize all pages** to process a multi-page document sequentially; each page is detected independently and stores its own recognized language and detection status. This supports documents where one page is English and another is Kiswahili without forcing one language across the entire file. Users can disable detection and choose a language manually. Short, unclear, or unsupported-language samples are reported as uncertain instead of being presented as a confident identification. Recognition and detection are performed locally; no page image or recognized text is sent to a remote OCR service. PWA users need an initial online install/cache so the worker, WASM core, and traineddata are available offline. Android builds package the assets.

## Geometry and redaction safety

Automatic corner detection is a suggestion, not a guarantee. Inspect all four handles and adjust them before applying perspective correction. OCR results are invalidated after geometric/image edits and should be regenerated.

Perspective correction is blocked while editable redaction regions exist because their geometry must not silently become misaligned. Export the redacted page, verify the flattened output, re-import it, and then apply correction if needed.

PDF output includes raster page images and invisible searchable text for recognized words. Words intersecting redaction regions are excluded from the text layer. The PDF is not tagged and does not yet provide semantic reading order or full accessibility structure.

Redaction regions remain editable in the local workspace. Exporters burn opaque black pixels into output images, but the original source remains in the vault until deleted. Always inspect every exported page before sharing. .dlpack backups are not encrypted and contain readable page images.

## Known limitations

- OCR quality depends on image clarity, language selection, and page layout. Automatic language detection is best-effort and can be uncertain on short, genuinely mixed-language within-page, or low-quality pages; page-by-page processing does not yet separate multiple languages inside the same page. Review each page's detected language and use manual selection when needed. Batch OCR continues after an individual page fails and reports failed pages in the page list.
- Automatic edge detection can fail on low contrast, patterned backgrounds, shadows, or documents touching image boundaries.
- Camera permission/capture, offline launch, OCR performance, and sharing still need physical Android-device validation.
- The integrity doctor is not a legal authenticity certificate.
- There is no cloud sync or account backend. Export backups regularly because clearing app/browser storage can remove local documents.