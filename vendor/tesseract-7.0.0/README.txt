Tesseract.js 7.0.0 (Apache License 2.0), its WebAssembly cores from tesseract.js-core 7.0.0 (Apache License 2.0), and the LSTM models
for English, Spanish, French, German, Italian, Portuguese and Latin (4.0.0_best_int, from @tesseract.js-data/eng, spa, fra, deu, ita,
por and lat 1.0.0; the models are by Google / the Tesseract OCR project, Apache License 2.0).

Used by src/js/01-ocr.js to read the words in photos and scanned PDFs on the device: for the PDF editor's Recognize Text, and for the
AI built into the browser. Loaded only when needed, on the website, the desktop app and the Android app (prepare.js leaves it out of the
iPhone app, which uses Apple's Vision).
Files: tesseract.min.js and worker.min.js (dist/), core/ (only the three LSTM builds: relaxed SIMD, SIMD and plain, the worker picks
one), lang/*.traineddata.gz (a language is fetched when it's picked; the list is LANGS in src/js/01-ocr.js). The worker needs 'wasm-unsafe-eval', which _headers allows for this folder only.
To update: npm pack tesseract.js tesseract.js-core @tesseract.js-data/eng (and the others), copy the same files, rename the folder, and update
OCR_DIR in src/js/01-ocr.js and the path in _headers.
