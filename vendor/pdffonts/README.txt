Three small fonts for the letters a PDF's built-in fonts (Helvetica, Times, Courier) don't have. The PDF editor and Convert
(src/js/99-pdf-edit.js, 99-pdf-tools.js) fetch one the first time it's needed, and only the letters used go into the PDF.

sb-sans.ttf ("Studyboard PDF Sans"): accented letters, Greek and Cyrillic, cut down from Liberation Sans 2.1.5. SIL Open Font License 1.1.
sb-serif.ttf ("Studyboard PDF Serif"): the same letters, cut down from Liberation Serif 2.1.5. SIL Open Font License 1.1.
sb-symbols.ttf ("Studyboard PDF Symbols"): math, arrows, ticks and shapes, with the usual letters, cut down from DejaVu Sans 2.37. Bitstream Vera licence.

They're cut down and renamed, as both licences ask of changed copies (LICENSE-*.txt here). The letters' shapes weren't changed.
Made by tools/make-pdf-fonts.py. To change which letters they have, edit the lists there, run it, and put the lists it prints into
PDE_LETTERS and PDE_SIGNS; tests/pdf-edit.test.js checks that they match.
