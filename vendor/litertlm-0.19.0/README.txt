LiteRT-LM 0.19.0 (@litert-lm/core, Apache License 2.0, Google's ODML team): runs Gemma 4 E4B, the stronger on-device AI, in
src/js/01-ai-device.js. litertlm.js is the package bundled with esbuild; worker.js is Studyboard's own.
wasm/ holds the package's WebAssembly, unmodified, taken from the npm tarball whose sha512 is the "integrity" in package-lock.json:
  litertlm_wasm_internal.js            8321869658bc057ea60efe5ec8434f04a7fc73f8c4a8bc5227b10e0b6cf01b60
  litertlm_wasm_internal.wasm          1ee8e196c237bf75713df477da6701ab8c55028577ce017eb13cbbae92cc10dd
  litertlm_wasm_compat_internal.js     39319049578f30d0e6abaff32734e7c938179a6840a8dd4b0c2fc984ca70e433
  litertlm_wasm_compat_internal.wasm   4e70ba9621c0e8b7096bc2866703d2206eaa799b9ace7a8fa787807653c13a4b
(sha256). Only the JSPI builds (about 24 MB each, under the website's 25 MiB file limit): the asyncify builds for browsers without
JSPI are 36 MB, so E4B isn't offered in those browsers (e4bFits); they use the 8GB AI. Nothing is loaded from any other site.
To update: npm install the new version, rebundle litertlm.js, copy the four files above from node_modules/@litert-lm/core/wasm/,
update the hashes here and in tests/ai-e4b.e2e.js, rename the folder, and update E4B.dir in src/js/01-ai-device.js and _headers.
