# Third-party notices

Studyboard itself is released under the MIT License (see `LICENSE`). It includes or is built with the following third-party software and fonts. Each keeps its own license, reproduced or referenced below. The in-app **About** page lists the same credits.

| Component | Used for | Copyright | License |
|---|---|---|---|
| Atkinson Hyperlegible and Atkinson Hyperlegible Next (typefaces) | Body text | Copyright 2020 Braille Institute of America, Inc. (https://www.brailleinstitute.org/), with Reserved Font Name "Atkinson Hyperlegible" | SIL Open Font License 1.1 |
| Lexend (typeface) | Headings | Copyright 2018 The Lexend Project Authors (https://github.com/googlefonts/lexend) | SIL Open Font License 1.1 |
| Roboto Medium (typeface) | The Sign in with Google button (Google's branding guidelines ask for it) | Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic) | SIL Open Font License 1.1 |
| Permanent Marker (typeface) | Writing on the Whiteboard in Notes | Copyright (c) 2010 by Font Diner, Inc. | Apache License 2.0 |
| Patrick Hand, Caveat, Kalam, Gochi Hand (typefaces) | Writing styles on the Whiteboard in Notes | Copyright (c) 2010-2012 Patrick Wagesreiter; Copyright 2014 The Caveat Project Authors; Copyright (c) 2014 Indian Type Foundry; Copyright (c) 2011 HT Fonts, with Reserved Font Names "Gochi" and "Gochi Hand" | SIL Open Font License 1.1 |
| @fontsource/atkinson-hyperlegible, @fontsource/atkinson-hyperlegible-next, @fontsource/lexend, @fontsource/permanent-marker, @fontsource/patrick-hand, @fontsource/caveat, @fontsource/kalam, @fontsource/gochi-hand | Packaged font files for the desktop app (offline use) | Fontsource contributors | MIT (the fonts inside keep their own OFL or Apache license) |
| pdfjs-dist (PDF.js) 6.4.299 | Reading PDFs you import (syllabi, study material); the unmodified legacy build is served from `vendor/pdfjs/` | Copyright 2012 Mozilla Foundation | Apache License 2.0 |
| Tesseract.js 7.0.0, tesseract.js-core 7.0.0 and the models for English, Spanish, French, German, Italian, Portuguese and Latin (`*.traineddata`, 4.0.0_best_int) | Reading the words in photos and scanned PDFs on the device: Recognize Text in the PDF editor, and pictures for the AI built into the browser (not in the iPhone app; loaded only then); the unmodified `dist/tesseract.min.js`, `dist/worker.min.js`, three LSTM WebAssembly cores and the language data are served from `vendor/tesseract-7.0.0/` | Copyright (c) 2016 Kevin Kwok and Guillermo Webster (Tesseract.js); Tesseract OCR by Google and contributors | Apache License 2.0 |
| transformers.js 4.3.2 (@huggingface/transformers) | Search by meaning on the device, with no key (loaded only then). Bundled with esbuild against ONNX Runtime Web's CPU-only engine as `vendor/embed-4.3.2/embed-lib.min.js` (no changes to either library's code) | Copyright (c) Hugging Face | Apache License 2.0 |
| ONNX Runtime Web 1.31.0-dev.20260914 (onnxruntime-web) | The engine that runs the search model on the processor: `ort-wasm-simd-threaded.mjs` and `.wasm`, unmodified, in `vendor/embed-4.3.2` | Copyright (c) Microsoft Corporation | MIT License |
| bge-small-en-v1.5 (BAAI), in the ONNX conversion Xenova/bge-small-en-v1.5 | The search model itself: downloaded once from Hugging Face to the student's browser when search by meaning runs on the device; not shipped in the app | Copyright (c) Beijing Academy of Artificial Intelligence (BAAI) | MIT License |
| WebLLM 0.2.89 (@mlc-ai/web-llm) and its compiled model engines | Running Google's Gemma on the device, in the browser, where Chrome's built-in AI isn't there (loaded only then); the unmodified `lib/index.js` is served as `vendor/webllm-0.2.89/web-llm.js`, with the unmodified engines from mlc-ai/binary-mlc-llm-libs in `libs/` | Copyright (c) MLC LLM contributors | Apache License 2.0 |
| Gemma 4 E2B (google/gemma-4-E2B-it, MLC build mlc-ai/gemma-4-E2B-it-q4f16_1-MLC and q4f32_1) | The model behind Studyboard's on-device AI; downloaded by the student's browser from Hugging Face only after they agree, never bundled | Copyright Google LLC | Apache License 2.0 |
| LiteRT-LM 0.19.0 (@litert-lm/core) and @litertjs/wasm-utils 2.6.0 | Running Gemma 4 E4B on computers with 16 GB of memory or more (loaded only then). Bundled unmodified with esbuild as `vendor/litertlm-0.19.0/litertlm.js`; its WebAssembly (the two JSPI builds) is included unmodified in `vendor/litertlm-0.19.0/wasm/`, for the website and the desktop app | Copyright 2026 The ODML Authors (Google) | Apache License 2.0 |
| Gemma 4 E4B (google/gemma-4-E4B-it, LiteRT-LM build litert-community/gemma-4-E4B-it-litert-lm, gemma-4-E4B-it-gpu.litertlm) | The stronger on-device model; downloaded from Hugging Face only after the student agrees, never bundled | Copyright Google LLC | Apache License 2.0 |
| Gemma 3 1B (google/gemma-3-1b-it, MLC build mlc-ai/gemma3-1b-it-q4f16_1-MLC) | The smaller model, on computers too small for Gemma 4; downloaded the same way. Gemma is provided under and subject to the Gemma Terms of Use found at ai.google.dev/gemma/terms, and its use is subject to the Gemma Prohibited Use Policy (ai.google.dev/gemma/prohibited_use_policy), which Studyboard's Terms pass on | Copyright Google LLC | Gemma Terms of Use |
| pdf-lib 1.17.1 | Writing edited PDFs (the PDF reader's Edit mode); the unmodified `dist/pdf-lib.min.js` is served from `vendor/pdflib/`. It bundles tslib (Apache 2.0), pako (MIT and zlib), @pdf-lib/standard-fonts (MIT), @pdf-lib/upng (MIT), base64-arraybuffer (MIT) and stream decoders from pdf.js and XPDF (Apache 2.0): see `vendor/pdflib/NOTICE.txt` | Copyright (c) 2019 Andrew Dillon | MIT |
| @cantoo/pdf-lib 2.11.1 | Putting a password on a downloaded PDF, and opening a locked PDF with its password to change it (loaded only then); the unmodified `dist/pdf-lib.min.js` is served as `vendor/pdflib/pdf-lib-crypt.min.js`. It bundles encryption code ported from pdf.js (Apache 2.0), fflate, culori, node-html-better-parser (MIT) and tslib (0BSD): see `vendor/pdflib/NOTICE.txt` | Copyright (c) 2019 Andrew Dillon and contributors | MIT |
| @pdf-lib/fontkit 1.1.1 | Reading and embedding fonts people add in the PDF editor (loaded only then); the unmodified `dist/fontkit.umd.min.js` is served from `vendor/pdflib/`. It bundles restructure, unicode-properties, unicode-trie, tiny-inflate, dfa (MIT), pako (MIT and zlib), a Brotli decoder (Apache 2.0, Google), base64-js (MIT), ieee754 (BSD 3-Clause), events and string_decoder (MIT, Node.js), clone and deep-equal (MIT): see `vendor/pdflib/NOTICE.txt` | Copyright (c) 2014 Devon Govett and Andrew Dillon | MIT |
| Liberation Sans and Liberation Serif 2.1.5 (cut down and renamed "Studyboard PDF Sans" and "Studyboard PDF Serif") | Accented letters, Greek and Cyrillic in PDFs the app writes; served from `vendor/pdffonts/` and loaded only then | Digitized data copyright (c) 2010 Google Corporation, with Reserved Font Arimo, Tinos and Cousine; Copyright (c) 2012 Red Hat, Inc., with Reserved Font Name Liberation | SIL Open Font License 1.1 (`vendor/pdffonts/LICENSE-sb-sans-and-sb-serif-OFL.txt`) |
| DejaVu Sans 2.37 (cut down and renamed "Studyboard PDF Symbols") | Math signs, arrows and ticks in PDFs the app writes; served from `vendor/pdffonts/` and loaded only then | Copyright (c) 2003 by Bitstream, Inc.; DejaVu changes are in the public domain; parts Copyright (c) 2006 by Tavmjong Bah | Bitstream Vera licence (`vendor/pdffonts/LICENSE-sb-symbols-DejaVu.txt`) |
| Sound recordings from BigSoundBank.com (Joseph Sardin) and OpenGameArt.org (Vehicle, Amarikah) | The sound effects and Focus timer alarms in `sounds/`, cut and mixed from the recordings by `tools/make-sounds.py`; each source is listed in `sounds/CREDITS.md` | Released to the public domain by their authors | Creative Commons CC0 1.0 (no attribution required; credited as a courtesy) |
| @supabase/supabase-js | Optional account sign-in and sync | Copyright (c) 2020 Supabase | MIT |
| fzstd 0.1.1 | Unpacking newer Anki files (collection.anki21b) in Import From Another App; the unmodified UMD build is served from `vendor/fzstd-0.1.1.umd.js` and loaded only for those files | Copyright (c) 2020 Arjun Barrett | MIT |
| math.js 15.1.1 | The calculator's arithmetic (loaded the first time the calculator opens); the unmodified `lib/browser/math.js` is served from `vendor/mathjs-15.1.1/` with its `LICENSE`, `NOTICE` and `math.js.LICENSE.txt` (it bundles @babel/runtime, complex.js, decimal.js, escape-latex, fraction.js, javascript-natural-sort, seedrandom, tiny-emitter and typed-function, all MIT) | Copyright (C) 2013-2026 Jos de Jong and contributors | Apache 2.0 |
| citeproc-js 2.4.63 (npm `citeproc`) | Formatting citations and reference lists in Writing Studio (loaded only then); the unmodified `citeproc_commonjs.js` is served, as readable source, as `vendor/citeproc-2.4.63/citeproc.js`, with its `LICENSE` and the full licence text in `CPAL-1.0.txt`. Source: https://github.com/Juris-M/citeproc-js and https://www.npmjs.com/package/citeproc | Copyright (c) 2009-2019 Frank Bennett | CPAL-1.0 (chosen from CPAL-1.0 or AGPL-3.0). It covers citeproc-js's own file only; Studyboard combines it as a Larger Work (CPAL 3.7). The project names no attribution information in Exhibit B, so no on-screen attribution is required (CPAL 14(c)). Any change to `citeproc.js` itself must be released under the CPAL with its source: keep it unmodified. |
| Citation Style Language styles and locales | The citation styles that come with Writing Studio (`vendor/citeproc-2.4.63/styles/`: APA, MLA, Chicago author-date and notes-bibliography, IEEE, Harvard Cite Them Right, AMA, ASA) and the en-US and en-GB locales (`vendor/citeproc-2.4.63/locales/`), unmodified, each with its authors and licence in the file; styles added from the Zotero Style Repository are fetched from zotero.org | Copyright the CSL project and each style's contributors | CC BY-SA 3.0 |
| KaTeX 0.18.11 (with its mhchem extension) | Drawing math and chemistry in notes, flashcards, quizzes, whiteboards and the reader; served from `vendor/katex-0.18.11/` (the unmodified `katex.min.js` and `contrib/mhchem.min.js`, the woff2 fonts, and `katex.min.css` with the woff and ttf font fallbacks removed) and loaded only when a formula is shown | Copyright (c) 2013-2020 Khan Academy and other contributors | MIT |
| Electron | The desktop app (includes Chromium and Node.js, whose own notices ship inside the installer as `LICENSES.chromium.html`) | Copyright (c) Electron contributors; Copyright (c) 2013-2020 GitHub Inc. | MIT |
| Lucide icons (lucide-static 1.49.0) | Course icons you make with Create: an icon's shapes are copied from Lucide and coloured; the library is loaded from the jsDelivr CDN only when you make one | Copyright (c) 2026 Lucide Icons and Contributors; icons derived from Feather Copyright (c) 2013-present Cole Bemis | ISC (Lucide); MIT (the Feather-derived icons) |
| Tabler Icons (@tabler/icons 3.56.0) | Course icons you make with Create: searched together with Lucide; an icon's shapes are copied from Tabler and coloured; the library is loaded from the jsDelivr CDN only when you make one | Copyright (c) 2020-2026 Paweł Kuna | MIT |
| electron-builder | Building the desktop installers (build tool, not shipped) | electron-userland contributors | MIT |

On the website the fonts (Latin subsets from `@fontsource`, SIL OFL 1.1 or Apache 2.0, licenses in `vendor/fonts/`) supabase-js, fzstd and KaTeX (`vendor/`, MIT, licenses beside them) are served from the site itself; pdf.js (`vendor/pdfjs/`), pdf-lib and fontkit (`vendor/pdflib/`, MIT, licenses and the notices for what they bundle beside them) are served from the site itself too. The PDF editor's own fonts (`vendor/pdffonts/`) are served from the site itself; fonts people add stay on their own device. The desktop app ships local copies of all of them (`npm run prep` copies them from `node_modules` and `vendor/`).

## MIT License (applies to the MIT-licensed components above)

Tabler Icons: Copyright (c) 2020-2026 Paweł Kuna.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ISC License (Lucide icons)

ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

The following Lucide icons are derived from the Feather project, Copyright (c) 2013-present Cole Bemis, and are also under the MIT License above: airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

## Apache License 2.0 (pdfjs-dist, Permanent Marker)

Permanent Marker (Copyright (c) 2010 by Font Diner, Inc.) is licensed under the Apache License, Version 2.0; the full text is in `vendor/fonts/LICENSE-permanent-marker-Apache-2.0.txt`. PDF.js is licensed under the Apache License, Version 2.0. You may obtain a copy of the License at https://www.apache.org/licenses/LICENSE-2.0. Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License. The unmodified `pdf.min.js` and `pdf.worker.min.js` files are distributed with the desktop app and carry their own license headers.

## SIL Open Font License 1.1 (Atkinson Hyperlegible, Lexend, Roboto, Patrick Hand, Caveat, Kalam, Gochi Hand)

Copyright 2020 Braille Institute of America, Inc. (https://www.brailleinstitute.org/), with Reserved Font Name "Atkinson Hyperlegible".
Copyright 2018 The Lexend Project Authors (https://github.com/googlefonts/lexend).

This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is copied below, and is also available with a FAQ at: https://openfontlicense.org

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the copyright statement(s).

"Original Version" refers to the collection of Font Software components as distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.

"Author" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.

5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

## university-domains-list (Hipo)

`supabase-schools.sql` and `supabase-schools-2.sql` contain the list of universities and colleges with their web addresses from https://github.com/Hipo/university-domains-list.

The MIT License (MIT). Copyright (c) 2014-2025 Hipo. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## High school lists (open government data)

`supabase-schools-hs-1.sql` to `-hs-4.sql` contain school names, cities and regions from:
- United States public schools: National Center for Education Statistics (NCES), Common Core of Data, school directory 2022-23. Public domain (U.S. government work).
- United States private schools: NCES Private School Universe Survey 2021-22. Public domain.
- Ontario: Ontario Ministry of Education, "School information and student demographics" 2022-23. Contains information licensed under the Open Government Licence – Ontario.
- British Columbia: "BC Schools - K-12 with Francophone Indicators", 2025-26. Contains information licensed under the Open Government Licence – British Columbia.

`supabase-lms-districts.sql` (each high school's school board or district, and the district's web domains) comes from:
- Ontario: Ontario Ministry of Education, "School information and student demographics" 2022-23 (school boards and board websites). Contains information licensed under the Open Government Licence – Ontario.
- British Columbia: BC School and District Contact Information, school contacts (school districts and their email domains). Contains information licensed under the Open Government Licence – British Columbia.
- United States public schools: the NCES school directory above (each school's district and website).

## Microsoft Office app icons

`vendor/microsoft-office-icons/` holds Microsoft's own icons for OneNote, Word, Excel and PowerPoint, downloaded unchanged from Microsoft's Fluent UI CDN and embedded byte for byte in `src/js/01-ms-icons.js` (`node scripts/gen-ms-icons.js`). They show on buttons and links that open or work with those apps (Open in OneNote, Save to OneNote, a Word file's link on a task). © Microsoft Corporation. Used under the Microsoft Fabric Assets License Agreement (`vendor/microsoft-office-icons/microsoft_fabric_assets_license_agreement_nov_2019.pdf`, https://aka.ms/fluentui-assets-license), which allows them in an application that uses a Microsoft API to work with a Microsoft service. Microsoft, OneNote, Word, Excel and PowerPoint are trademarks of the Microsoft group of companies; Studyboard isn't affiliated with or endorsed by Microsoft.
