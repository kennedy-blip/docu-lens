# DOCU-LENS — work in progress

This repository contains an initial web implementation, **not the complete Day 69 specification**.

## Run

```sh
npm ci
npm run audit:ts
npm run test:parity
npm run test:ocr
npm run build
npm run dev
```

Node 20+ and Python 3 are needed for development and parity tests. Python is not used by the web runtime. Dependencies are bundled at build time; there are no runtime CDN dependencies. First launch generates two sample pages locally. Images supported by the browser can be imported. Pages can be reordered, duplicated, rotated and manually perspective-cropped (unless redactions are present), enhanced with basic presets, and raster-redacted. Cropping is limited to a 16 megapixel output and currently runs on the main thread. English OCR uses locally staged Tesseract assets and provides search and redaction-filtered text download. A Node smoke test recognizes a bundled generated English fixture using the local language data; the browser worker has not yet been smoke-tested. PDF export embeds freshly rasterized pages and a searchable invisible text layer for current, non-redacted OCR words; it generates a SHA-256 digest displayed in the status bar. HTML export uses redacted raster images and redaction-filtered text; a separate accessibility report is available. Camera capture uses getUserMedia when supported and permitted; it stops the stream on closing the camera view. A bounded JSON project backup can be exported or restored from the About panel. Backups contain original unredacted images. A generated service worker precaches the application shell for offline reload after installation; update prompts require user action. Browser IndexedDB saves the current project, subject to storage quota. Changes are local to that browser/profile.

## Limitations

- The searchable PDF is untagged and does not embed page alt text. HTML includes alt text, but neither format has been externally validated for accessibility compliance. Unsupported PDF font characters are omitted with a warning.
- The redaction path rasterizes black rectangles before embedding images. An automated Node fixture checks PDF.js text extraction, a redacted embedded pixel and that the page contains only one processed raster. It does not replace browser or independent security testing; inspect exports before sharing sensitive content. Drawing is pointer-only and editing/redaction undo capabilities are limited to undoing changes.
- Newly generated demo pages include labeled ground-truth text; existing saved demo projects need to be reset to use it. OCR editing, automatic boundary detection, EXIF-specific handling, advanced enhancement algorithms, ZIP backups, revisions, synchronization, Android and CI artifact delivery are not yet verified. Offline reload and OCR have not yet been browser-tested. OpenCV assets are not staged.
- Autosave currently stores image data with document metadata rather than separating original/derived assets. Revisions, quota recovery and asset reference counting are not implemented.
- The parity tests cover the supplied baseline vectors and a collision case; they are not a comprehensive parity or security suite. The TypeScript guard detects filenames and common syntax patterns, not every possible TypeScript syntax form.
- No APK has been built or supplied. The Capacitor Android shell and CI workflow are present, but native compilation, native sharing, camera, and offline behavior have not been verified on a device. Do not treat this as a finished Android application.
- The Capacitor 6 CLI brings vulnerable development-only dependencies, including `tar`. `npm audit` currently reports a critical development dependency issue; do not use the CLI to process untrusted archives. Resolving this without breaking Capacitor 6 and Node 20 compatibility remains open.

## Privacy

The current app does not intentionally send documents to a server. Local browser storage may be cleared by the browser or user. Keep independent backups of important files.

## Offline OCR assets

`npm run stage:assets` copies the Tesseract.js 5.1.1 worker, Tesseract core LSTM and SIMD-LSTM runtimes, and the English best-integer trained data from installed packages into `public/ocr`. The build runs staging automatically and precaches these assets. The copied directory is generated and excluded from version control. The Tesseract core package declares Apache-2.0, while the Tesseract.js and language-data npm packages declare MIT licenses; see the installed package license files and upstream data provenance before redistribution.

The PDF text font is DejaVu Sans; its license is included at `public/fonts/LICENSE.txt`.

## Android build (not yet verified here)

Install Node 20, Java 17, and Android SDK 34. Run `npm ci`, `npm run android:sync`, and then `cd android && ./gradlew assembleRelease`. The expected output is `app/build/outputs/apk/release/app-release-unsigned.apk`. An unsigned release APK needs appropriate signing before installation; no signing key or release artifact is included. Native share writes the exported file to app cache and opens the Android share sheet; it limits files to 20 MiB. The recipient chosen by the user receives the shared file.
