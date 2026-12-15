# DOCU-LENS

Private, offline-first document scanning and PDF workspace built with Svelte 5, Vite, and Capacitor 6. The browser workspace stores documents in IndexedDB; the Android shell uses the same local-first application.

## Current capabilities

- Import image pages from the device or capture a page with the Capacitor Camera plugin.
- Organize a multi-page document: select, reorder, rotate, and delete pages.
- Apply raster enhancement presets (original, document, grayscale, whiteboard, black and white).
- Draw redaction rectangles directly on the page, select them, and remove them before export. PDF and HTML export burn the selected opaque black regions into output page pixels.
- Export a PDF with a raster page image plus an invisible selectable/searchable English OCR text layer on pages that have completed OCR; export a self-contained HTML document.
- Export/import a portable `.dlpack` backup containing page images, document title, page order, dimensions, and redaction geometry.
- Keep the active document in IndexedDB and use bounded undo/redo for edits.
- Run bundled English OCR locally with a worker, WASM core, and traineddata copied into the app build; recognized text and word boxes are stored with each page.
- Run deterministic integrity checks for duplicate page IDs, invalid dimensions, missing images, malformed redaction geometry, OCR geometry collisions, and stale OCR metadata.
- Install as a PWA and build an Android release APK through GitHub Actions.

## Local development

```sh
npm install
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

## Portable document packs

A `.dlpack` is a ZIP archive with a versioned JSON manifest and page image assets. The importer validates format version, page count, IDs, dimensions, image types, asset paths, and redaction coordinates before restoring a document. Keep a second copy of important backups outside the device. Do not treat a backup pack as encrypted: it contains the document images in readable form.

## Capability status and limitations

- OCR is active for English page images and runs locally using bundled worker/core/language assets. Web PWA users need to complete the first install/cache while online; the Android package includes the assets. Additional languages are not bundled.
- Local document-boundary suggestions use image gradients and corner response; four draggable handles allow manual refinement.
- Perspective correction performs a local pixel-level quadrilateral-to-rectangle warp. It is deliberately blocked while editable redaction regions exist so their geometry cannot silently become incorrect; flatten the redacted page through export and re-import before correcting it.
- OCR text geometry is invalidated after perspective correction and OCR must be run again. Automatic detection is a suggestion, not a guarantee: inspect and adjust every corner before applying.
- PDF pages retain a high-fidelity raster image and add invisible selectable/searchable text for recognized OCR words. Words intersecting redaction regions are excluded from the text layer. This is not a tagged PDF and does not yet provide semantic reading order or full accessibility structure.
- Camera capture depends on platform permission and the Capacitor Camera plugin. Physical-device permission and capture flows still require device testing.
- The integrity doctor is a deterministic metadata/geometry check, not a legal authenticity certificate or a guarantee that source images have not been altered.
- The app has no cloud sync or account backend. Local data can be lost if browser/app storage is cleared; export backups regularly.

## Privacy and redaction

Redaction rectangles are persisted as editable regions in the local workspace. Removing a region before export means that area will not be redacted in the next export. Exporters rasterize the page and burn opaque black pixels over regions that remain. The original source image remains in the local vault unless the user deletes the page/document. Verify every exported page before sharing; redaction is a sensitive operation and this app does not replace a dedicated review process.
