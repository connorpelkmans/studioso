// node tests/pdf-edit.test.js
// The PDF editor's engine (module 99-pdf-edit): reading page content, taking letters out, and writing the edited file
const assert = require("assert"), path = require("path");
const L = require("pdf-lib");
const src = require("../scripts/app-files").source();
const block = (a, b, names) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, "markers " + a); return new Function(src.slice(i + a.length, j) + `; return {${names}};`)(); };
const E = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeLex, pdeStrip, pdeBake, pdeProbe, pdeBadChars, pdeTidy, pdeInside, pdeCmap, pdeWrap, pdeFontRights, pdeShapeOps, pdeReorg, pdeSigned, pdeOcrLayer, pdeCompress, pdeShown, pdeNumText, pdePage, pdeImages, pdeDetectFields, pdeProtect, pdeRealSpaces, pdeMark, pdeSegs, pdeUnmark, pdeRunsMap, pdeRunsFace, pdeFaceIs, pdeMeasureMix, pdeFamOf, pdeJoinRuns, pdeFillKind, pdeStripPage, pdeSweep");
const ES = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeSentences, pdeHeadLines, pdeHeadSize, pdeWmSize, pdeFillKind, pdeDetectFields, pdeInPlace, pdeTextOf, pdeFontkit, pdeNeeds, pdeCantDraw, PDE_LETTERS, PDE_SIGNS, pdeKit, pdeSweep");
const E2 = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeParaAt");
const E3 = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeStream, pdeFindIn");
const E4 = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeTocRows, pdeTocTree, pdeOutline, pdeCompareText");
const T = block("/*PDFTOOLS-START*/", "/*PDFTOOLS-END*/", "pdtParagraphs, pdtDocxBody, pdtTokens, pdtReadDocx");
const RD = block("/*PDFREAD-START*/", "/*PDFREAD-END*/", "pdrShare, pdrPick, pdrBest, pdrStudy, pdrAsk");
const RV = block("/*REVIEW-START*/", "/*REVIEW-END*/", "REVIEW_ON, reviewNorm, reviewMerge, reviewCan, reviewKey, reviewMemoryStore");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const enc = s => Buffer.from(s, "latin1");
const dec = u8 => Buffer.from(u8).toString("latin1");

// A one-page PDF from a content stream, with Helvetica as /F1 (no widths in the file, like many generators)
function pdf(content, extra){
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R${(extra && extra.page) || ""} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>"];
  if (extra && extra.objs) objs.push(...extra.objs);
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R${(extra && extra.trailer) || ""} >>\nstartxref\n${x}\n%%EOF`;
  return new Uint8Array(enc(out));
}
let pdfjs = null;
async function textOf(bytes){
  if (!pdfjs) pdfjs = await import(path.join(__dirname, "..", "node_modules", "pdfjs-dist", "legacy", "build", "pdf.mjs"));
  const doc = await pdfjs.getDocument({data: bytes.slice(), disableFontFace: true, isEvalSupported: false, verbosity: 0}).promise;
  const tc = await (await doc.getPage(1)).getTextContent();
  return tc.items.filter(i => i.str.trim()).map(i => ({s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, fs: Math.hypot(i.transform[2], i.transform[3])}));
}
const region = (it, extra) => Object.assign({k: "t", p: 1, o: [it.x, it.y], r: 0, w: it.w, y0: -0.22 * it.fs, y1: 0.9 * it.fs, fs: it.fs, f: "h", b: 0, i: 0, c: "#000000", bg: "#ffffff", old: it.s}, extra);

(async () => {
  /* Reading content */
  const ops = E.pdeLex(enc("q % a comment (not a string)\n/P <</MCID 3 /Alt (a\\)b)>> BDC BT /F1 12 Tf (a\\(b\\)c \\101\\\\ (nest) x) Tj <48 65 6c 6C 6f> Tj [(A) -120 (B)] TJ ET EMC\nBI /W 2 /H 1 /BPC 8 /CS /G ID \x00EI\xffx EI Q"));
  const names = ops.map(o => o.op);
  ok(names.join(" ") === "q BDC BT Tf Tj Tj TJ ET EMC BI Q", "operators in order, with comments, dictionaries and an inline image skipped: " + names.join(" "));
  ok(dec(ops[4].args[0].v) === "a(b)c A\\ (nest) x", "literal strings: escapes, octal and nested brackets");
  ok(dec(ops[5].args[0].v) === "Hello", "hex strings");
  ok(ops[6].args[0].v.length === 3 && ops[6].args[0].v[1].v === -120, "TJ arrays keep their spacing numbers");
  ok(names[9] === "BI" && names[10] === "Q", "image data that happens to hold “EI” doesn't end the image early");

  /* Taking letters out without moving the others */
  const c1 = "BT /F1 14 Tf 72 700 Td (Mitochondria produce most of the cell's ATP.) Tj ET\nBT /F1 14 Tf 72 676 Td (Ribosomes build proteins.) Tj ET";
  const b1 = pdf(c1), t1 = await textOf(b1);
  const line = t1.find(i => /Mitochondria/.test(i.s));
  const hv = L.StandardFontEmbedder.for(L.StandardFonts.Helvetica), wd = s => hv.widthOfTextAtSize(s, 14);
  const x0 = 72 + wd("Mitochondria produce "), x1 = x0 + wd("most");
  const r1 = await E.pdeBake(L, b1, [{k: "w", p: 1, o: [x0 + 1, 696], r: 0, w: x1 - x0 - 2, h: 14, bg: "#ffffff"}]);
  const t1b = await textOf(r1.bytes), rest = t1b.filter(i => /Mitochondria|of the cell/.test(i.s));
  ok(!t1b.some(i => /most/.test(i.s)) && rest.length >= 1, "a white-out takes out just the word under it: " + t1b.map(i => i.s).join(" | "));
  const of = t1b.find(i => /of the cell/.test(i.s));
  ok(of && Math.abs(of.x - (x1 + wd(" "))) < 0.6 || (rest.length === 1 && /Mitochondria produce\s+of the cell/.test(rest[0].s)), "the words after it stay exactly where they were");
  ok(t1b.some(i => i.s === "Ribosomes build proteins."), "other lines aren't touched");

  /* Replacing a line keeps the PDF's font when it has the letters */
  const r2 = await E.pdeBake(L, b1, [region(line, {t: "Chloroplasts produce most of the cell's sugar."})]);
  const t2 = await textOf(r2.bytes);
  ok(t2.some(i => /Chloroplasts produce most of the cell.s sugar\./.test(i.s)) && !t2.some(i => /Mitochondria|ATP/.test(i.s)), "the line's text is replaced in the file");
  ok(r2.report.kept === 1 && r2.report.swapped === 0 && r2.report.covered === 0, "in the PDF's own font, with nothing left to cover: " + JSON.stringify(r2.report));
  const nl = t2.find(i => /Chloroplasts/.test(i.s));
  ok(Math.abs(nl.x - 72) < 0.01 && Math.abs(nl.y - 700) < 0.01 && Math.abs(nl.fs - 14) < 0.01, "on the same baseline, at the same size");
  const r2b = await E.pdeBake(L, b1, [region(line, {t: "Mitochondria café"})]);
  { const t2b = await textOf(r2b.bytes), mi = t2b.find(i => /Mitochondria/.test(i.s));
    ok(r2b.report.kept === 1 && r2b.report.mixed === 1 && r2b.report.swapped === 0 && mi && Math.abs(mi.x - 72) < 0.01 && t2b.some(i => /é/.test(i.s)), "a letter the font can't draw (é) is filled in with a look-alike, and the rest of the line stays in the PDF's font: " + JSON.stringify(r2b.report));
    const r2g = await E.pdeBake(L, b1, [region(line, {t: "Ωμέγα λόγος"})]);
    ok(r2g.report.swapped === 1 && r2g.report.kept === 0, "a line the font can write almost none of goes whole into a standard font");
    const r2e = await E.pdeBake(L, b1, [region(line, {t: "Chloroplasts make sugar.", fs: 7, s0: 14})]), big = (await textOf(r2e.bytes)).find(i => /Chloroplasts/.test(i.s));
    ok(r2e.report.kept === 1 && r2e.report.swapped === 0 && big && Math.abs(big.fs - 7) < 0.01 && Math.abs(big.x - 72) < 0.01, "a line made smaller stays in the PDF's own font, at the new size: " + JSON.stringify(big)); }
  const r2c = await E.pdeBake(L, b1, [region(line, {t: ""})]);
  ok(!(await textOf(r2c.bytes)).some(i => /Mitochondria/.test(i.s)), "an empty line removes the text");
  const rQ = await E.pdeBake(L, b1, [{k: "n", p: 1, o: [72, 500], r: 0, fs: 12, f: "h", t: "Room Ω and 📚"}]);
  ok(rQ.report.qmarks === 2 && r2b.report.qmarks === 0, "letters no font can draw become ?, and the report counts them so saving can say so: " + rQ.report.qmarks);

  /* Kerning arrays, ' and ", Tz and Tc, and a WinAnsi font */
  const c3 = "BT /F2 12 Tf 14 TL 80 600 Td [(Mid) 40 (term) -250 (on) -250 (Friday)] TJ (Second line) ' 2 0.5 (Third line) \" 110 Tz 1 Tc 0 -40 Td (Wide caf\xe9 text) Tj ET";
  const b3 = pdf(c3), t3 = await textOf(b3);
  for (const want of ["Second line", "Third line", "Wide café text"]) {
    const it = t3.find(i => i.s.includes(want.split(" ")[0])); assert(it, want);
    const r = await E.pdeBake(L, b3, [region(it, {f: "t", t: "Changed: " + want})]);
    const tx = (await textOf(r.bytes)).map(i => i.s).join(" | ");
    ok(tx.includes("Changed: " + want) && tx.split(want).length === 2 && r.report.covered === 0, `replaced a line shown with ${want === "Second line" ? "'" : want === "Third line" ? '"' : "Tz and Tc"}: ${tx}`);
  }
  const mid = t3.find(i => /Mid/.test(i.s)), r3 = await E.pdeBake(L, b3, [region(mid, {f: "t", t: "Final on Monday"})]);
  ok((await textOf(r3.bytes)).some(i => i.s === "Final on Monday") && r3.report.kept === 1, "a TJ line with kerning is replaced in the PDF's own font");

  /* Unbalanced q/Q and a moved, rotated coordinate system */
  const c4 = "Q 1 0 0 1 100 100 cm q 0 1 -1 0 300 200 cm BT /F1 12 Tf 0 0 Td (Turned text here) Tj ET";
  const b4 = pdf(c4), t4 = await textOf(b4), turned = t4.find(i => /Turned/.test(i.s));
  const tr = turned && (await (async () => { const pj = await import(path.join(__dirname, "..", "node_modules", "pdfjs-dist", "legacy", "build", "pdf.mjs")); const d = await pj.getDocument({data: b4.slice(), verbosity: 0}).promise; const it = (await (await d.getPage(1)).getTextContent()).items.find(i => /Turned/.test(i.str)); return it.transform; })());
  const rot = Math.atan2(tr[1], tr[0]) * 180 / Math.PI;
  const r4 = await E.pdeBake(L, b4, [region(turned, {r: rot, t: "Upright now"})]);
  const t4b = await textOf(r4.bytes);
  ok(!t4b.some(i => /Turned/.test(i.s)) && t4b.some(i => i.s === "Upright now"), "rotated text inside a moved coordinate system is found and replaced (rotation " + Math.round(rot) + "°)");
  const nu = t4b.find(i => i.s === "Upright now");
  ok(Math.abs(nu.x - turned.x) < 0.01 && Math.abs(nu.y - turned.y) < 0.01, "and lands where the old text started, even after an extra Q in the page");

  /* Two-byte fonts (Identity-H) with a ToUnicode map, as Word and Chrome write them */
  const cmap = "/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 3 beginbfchar <0003> <0020> <0010> <0041> <0011> <0042> endbfchar 1 beginbfrange <0020> <0022> <0063> endbfrange endcmap end end";
  const cm = E.pdeCmap(enc(cmap));
  ok(cm.map.get(0x10) === "A" && cm.map.get(0x21) === "d" && cm.map.get(3) === " ", "ToUnicode maps: single codes and ranges");
  const c5 = "BT /F3 12 Tf 72 500 Td <0010001100030020> Tj ET";
  const b5 = pdf(c5, {page: "", objs: [`<< /Type /Font /Subtype /Type0 /BaseFont /ABCDEF+Calibri /Encoding /Identity-H /DescendantFonts [8 0 R] /ToUnicode 9 0 R >>`, `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /ABCDEF+Calibri /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 500 /W [3 [250] 16 [600 550]] /FontDescriptor 10 0 R >>`, `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`, "<< /Type /FontDescriptor /FontName /ABCDEF+Calibri /Flags 32 /FontBBox [0 0 1000 1000] /ItalicAngle 0 /Ascent 750 /Descent -250 /CapHeight 700 /StemV 80 >>"]});
  const b5f = new Uint8Array(enc(dec(b5).replace("/Font << /F1 4 0 R /F2 6 0 R >>", "/Font << /F1 4 0 R /F2 6 0 R /F3 7 0 R >>")));
  const doc5 = await L.PDFDocument.load(b5f);
  const e5 = {k: "t", p: 1, o: [72, 500], r: 0, w: 600 * 0.012 + 550 * 0.012 + 3 + 6, y0: -3, y1: 11, fs: 12, f: "h", old: "AB c", t: "BA d"};
  const pr = E.pdeProbe(L, doc5, 1, [e5])[0];
  ok(pr && pr.hits === 3 && pr.keep === true && pr.base === "Calibri" && !pr.serif, "a two-byte font: its letters are found, it can draw “BA d”, and its name is read: " + JSON.stringify(pr));
  ok(E.pdeProbe(L, doc5, 1, [Object.assign({}, e5, {t: "Zebra"})])[0].keep === false, "but not letters it doesn't have (cut-down fonts)");
  const r5 = await E.pdeBake(L, b5f, [e5]), body = await (async () => { const d = await L.PDFDocument.load(r5.bytes); const pg = d.getPages()[0].node, cs = d.context.lookup(pg.get(L.PDFName.of("Contents"))); return [0, 1].map(k => dec(L.decodePDFRawStream(d.context.lookup(cs.get(k))).decode())).join("\n"); })();
  ok(/\/F3 12 Tf/.test(body) && /<0011001000030021>/.test(body), "it's written with the same font and two-byte codes");
  ok(/\[\s*(-?[\d.]+\s*)*\]\s*TJ/.test(body) && !/<0010001100030020>/.test(body), "and the old letters are gone from the page");

  /* Locked files */
  const b6 = pdf("BT /F1 12 Tf 72 700 Td (Secret) Tj ET", {objs: ["<< /Filter /Standard /V 1 /R 2 /O (aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa) /U (aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa) /P -4 >>"], trailer: " /Encrypt 7 0 R /ID [<00> <00>]"});
  let locked = null; try { await E.pdeBake(L, b6, [{k: "w", p: 1, o: [70, 690], r: 0, w: 60, h: 20}]); } catch (e) { locked = e; }
  ok(locked && locked.code === "locked", "an encrypted PDF is refused, not written broken");

  /* Text the PDF's fonts can draw */
  const r2d = await E.pdeBake(L, b1, [region(line, {t: "Arrow → here"})]);
  ok(/Arrow\s*\?\s*here/.test((await textOf(r2d.bytes)).filter(i => Math.abs(i.y - 700) < 1).sort((a, b) => a.x - b.x).map(i => i.s).join(" ")) && r2d.report.qmarks === 1, "a letter no font here can draw becomes ? instead of stopping the save");
  ok(E.pdeBadChars("Café – “quotes” €5").length === 0 && E.pdeBadChars("日本 ok ж").join("") === "日本ж", "letters outside Windows-1252 are caught before saving");
  ok(E.pdeTidy("a‑b c​d−e") === "a-b cd-e", "pasted text is tidied (non-breaking hyphens, spaces, invisible characters, minus signs)");

  /* What's kept on the file (and synced) is checked */
  const fn = src.slice(src.indexOf("function normPdfEdits("), src.indexOf("\n}\n", src.indexOf("function normPdfEdits(")) + 2);
  const norm = new Function(fn + "; return normPdfEdits;")();
  const kept = norm([{id: "a", a: "r1", p: 2, k: "t", o: [1, 2], r: 0, w: 50, y0: -2, y1: 9, fs: 10, t: "x", old: "y", c: "#FF0000", bg: "#fff", cf: "\"Georgia\",serif"},
    {id: "b", k: "w", p: 1, o: [0, 0], w: 0, h: 5}, {id: "c", k: "n", p: 1, o: [5, 5], fs: 9999, t: "z".repeat(5000), c: "red", f: "comic"}, {id: "a", k: "n", p: 1, o: [0, 0], fs: 9}, {id: "<x>", k: "n", p: 1, o: [0, 0], fs: 9},
    {id: "d", k: "t", p: 1, o: [0, 0], w: 5, y0: 4, y1: 2, fs: 9}, {id: "e", k: "t", p: 1, o: [0, 0], w: 5, y0: 0, y1: 2, fs: 9, cf: "x;background:url(evil)"}], 200);
  ok(kept.map(e => e.id).join() === "a,c,e", "bad edits are dropped (no size, duplicate or odd ids, upside-down areas)");
  ok(kept[0].c === "#ff0000" && kept[0].bg === "#ffffff" && kept[0].cf === "\"Georgia\",serif", "colors must be #rrggbb, font names plain");
  ok(kept[1].fs === 500 && kept[1].t.length === 2000 && kept[1].c === "#000000" && kept[1].f === "h", "sizes, lengths, colors and fonts are clamped");
  ok(!("cf" in kept[2]), "a font name that could carry CSS is dropped");

  /* Paragraphs, font licences, marks, forms, markup and pages */
  ok(JSON.stringify(E.pdeWrap("one two three\nfour", 9, t => t.length)) === JSON.stringify([{t: "one two", end: false}, {t: "three", end: true}, {t: "four", end: true}]), "paragraphs wrap to their width, and keep their line breaks");
  ok(E.pdeWrap("abcdefghijkl", 5, t => t.length).map(l => l.t).join("|") === "abcde|fghij|kl", "a word wider than the paragraph is split");
  { const w = E.pdeWrap("aa bb cc dd ee", 8, t => t.length, 3);
    ok(w.map(l => l.t).join("|") === "aa bb|cc dd ee" && w[0].ind === 3 && !("ind" in w[1]), "an indented first line holds less, and says how far in it starts");
    const h = E.pdeWrap("aa bb cc dd ee", 5, t => t.length, -3);
    ok(h.map(l => l.t).join("|") === "aa bb cc|dd ee" && h[0].ind === -3, "a hanging first line holds more"); }
  { const t = "In The Great Gatsby, the light", runs = [[3, 0], [16, 1], [11, 0]], m = E.pdeMark(t, runs), M = String.fromCharCode(0xE001);
    ok(m === `In ${M}The ${M}Great ${M}Gatsby\uE000, the light` && E.pdeUnmark(m) === t, "a paragraph with italic words carries a mark on each of them, and reads the same without the marks");
    ok(JSON.stringify(E.pdeSegs(`In ${M}The ${M}Great x`)) === JSON.stringify([{t: "In ", s: 0}, {t: "The", s: 1}, {t: " ", s: 0}, {t: "Great", s: 1}, {t: " x", s: 0}]), "a line splits into pieces of one face each");
    ok(E.pdeMeasureMix([x => x.length, x => x.length * 2])(`In ${M}The x`) === 3 + 6 + 2, "each piece is measured in its own face");
    ok(JSON.stringify(E.pdeRunsMap(runs, t, t.replace("light", "green light"))) === JSON.stringify([[3, 0], [16, 1], [17, 0]]), "typing in the plain part keeps the italics where they were");
    ok(JSON.stringify(E.pdeRunsMap(runs, t, t.replace("Great", "Grand"))) === JSON.stringify(runs), "typing over italic words keeps them italic");
    ok(E.pdeRunsMap(runs, t, "In the light") === undefined && E.pdeRunsMap(null, "a", "b") === undefined, "and a paragraph left with one face has no runs"); }
  // bold or italic for some of a paragraph's words
  { const ln = {o: [72, 700], w: 300, y0: -2, y1: 9}, p = {k: "p", t: "one two three four", f: "t", b: 0, i: 0, fs: 12, lines: [ln]}, on = (e, r) => Object.assign({}, e, r);
    const a = on(p, E.pdeRunsFace(p, 4, 13, "b", true));
    ok(JSON.stringify(a.runs) === "[[4,0],[9,1],[5,0]]" && a.sty.length === 2 && a.sty[1].b === 1 && a.sty[1].add === 1 && !a.sty[0].add, "two words made bold: a style of their own, the rest as it was: " + JSON.stringify(a.runs));
    ok(E.pdeFaceIs(a, 4, 13, "b") && E.pdeFaceIs(a, 4, 14, "b") && !E.pdeFaceIs(a, 0, 13, "b") && !E.pdeFaceIs(a, 4, 13, "i"), "and they're known to be bold (a space beside them aside)");
    const b = on(a, E.pdeRunsFace(a, 8, 18, "i", true)); ok(b.sty.length === 4 && b.sty.some(x => x.b && x.i) && b.sty.some(x => !x.b && x.i), "italics over some of them: bold italic where both are");
    const c = E.pdeRunsFace(a, 4, 13, "b", false); ok(c.runs === undefined && c.sty === undefined, "made plain again, the paragraph is in one style");
    const q = {k: "p", t: "In Gatsby, the light", f: "t", b: 0, i: 0, fs: 12, lines: [ln], runs: [[3, 0], [6, 1], [11, 0]], sty: [Object.assign({f: "t", b: 0, i: 0}, ln), Object.assign({f: "t", b: 0, i: 1}, ln)]};
    const r = E.pdeRunsFace(q, 15, 20, "i", true); ok(r.sty.length === 2 && JSON.stringify(r.runs) === "[[3,0],[6,1],[6,0],[5,1]]", "a style the paragraph already has is used for it, so the PDF's own italics are"); }
  ok(E.pdeRealSpaces("Attention Is All", "Attention~Is~All") === "Attention Is All" && E.pdeRealSpaces("Sum mer", "Summer") === "Summer", "words set apart by position (no space letter, as LaTeX does) keep their spaces");
  ok(E.pdeFamOf("ABCDEF+CMR10") === "t" && E.pdeFamOf("NimbusRomNo9L-Regu") === "t" && E.pdeFamOf("CMTT10") === "c" && E.pdeFamOf("Helvetica") === "h" && E.pdeFamOf("Arial-BoldMT") === "h", "TeX and common font names are told apart as serif, sans or mono");
  const fs = t => ({"OS/2": {fsType: Object.assign({noEmbedding: false, viewOnly: false, editable: false, noSubsetting: false, bitmapOnly: false}, t)}});
  ok(E.pdeFontRights(fs({})).ok && E.pdeFontRights(fs({})).subset, "an installable font can be embedded, as a subset");
  ok(!E.pdeFontRights(fs({noEmbedding: true})).ok && /Restricted/.test(E.pdeFontRights(fs({noEmbedding: true})).why), "a font marked Restricted License can't be put in a PDF, and says why");
  ok(!E.pdeFontRights(fs({bitmapOnly: true})).ok, "nor one that only allows its bitmaps");
  ok(E.pdeFontRights(fs({viewOnly: true})).ok && /viewing and printing only/.test(E.pdeFontRights(fs({viewOnly: true})).why), "a Preview & Print font can be used, and says it's for viewing and printing");
  ok(E.pdeFontRights(fs({noSubsetting: true})).subset === false, "a font that forbids subsetting is embedded whole");
  ok(/re S/.test(E.pdeShapeOps({sh: "rect", o: [10, 10], w: 20, h: 10})) && / c /.test(E.pdeShapeOps({sh: "ellipse", o: [0, 0], w: 20, h: 10})) && /h f/.test(E.pdeShapeOps({sh: "arrow", pts: [0, 0, 50, 50]})), "marks become drawing instructions (box, circle, arrow with its head)");
  const fdoc = await L.PDFDocument.create(), fpg = fdoc.addPage([612, 792]), form = fdoc.getForm();
  form.createTextField("name").addToPage(fpg, {x: 50, y: 700, width: 200, height: 20}); form.createCheckBox("ok").addToPage(fpg, {x: 50, y: 650, width: 14, height: 14});
  const fbytes = await fdoc.save();
  const rf = await E.pdeBake(L, fbytes, [{k: "f", name: "name", v: "Ana López"}, {k: "f", name: "ok", v: true}, {k: "f", name: "missing", v: "x"}]);
  const ff = (await L.PDFDocument.load(rf.bytes)).getForm();
  ok(ff.getTextField("name").getText() === "Ana López" && ff.getCheckBox("ok").isChecked() && rf.report.fields === 2 && rf.report.fieldsSkipped === 1, "form answers are written into the fields; a field that isn't there is counted, not fatal");
  // Yes and No as two boxes of one field, each with its own value; and choices with a code behind each name
  const pick = await (async () => {
    const d = await L.PDFDocument.create(), p = d.addPage([400, 400]), fm = d.getForm(), N = L.PDFName.of, S = L.PDFString.of, cb = fm.createCheckBox("Citizen");
    cb.addToPage(p, {x: 20, y: 300, width: 14, height: 14}); cb.addToPage(p, {x: 60, y: 300, width: 14, height: 14});
    const ap = cb.acroField.getWidgets()[1].dict.lookup(N("AP")); for (const k of ["N", "D"]) { const s = ap.lookup(N(k)), y = s && s.get(N("Yes")); if (y) { s.set(N("No"), y); s.delete(N("Yes")); } }
    const dd = fm.createDropdown("State"), lb = fm.createOptionList("Level"), pl = fm.createDropdown("Plain"); [[dd, 250], [lb, 180], [pl, 140]].forEach(([x, y]) => { x.addOptions(["x"]); x.addToPage(p, {x: 20, y, width: 140, height: 20}); }); pl.setOptions(["Red", "Blue"]);
    dd.acroField.dict.set(N("Opt"), d.context.obj([[S("CA"), S("California")], [S("NY"), S("New York")]])); lb.acroField.dict.set(N("Opt"), d.context.obj([[S("1"), S("Beginner")], [S("2"), S("Advanced")]]));
    return d.save({updateFieldAppearances: false}); })();
  const states = async v => { const r = await E.pdeBake(L, pick, [{k: "f", name: "Citizen", v}]); return (await L.PDFDocument.load(r.bytes)).getForm().getCheckBox("Citizen").acroField.getWidgets().map(w => String(w.getAppearanceState())).join(); };
  ok(await states("No") === "/Off,/No" && await states("Yes") === "/Yes,/Off" && await states(true) === "/Yes,/Off" && await states(false) === "/Off,/Off", "ticking No in a Yes / No pair with one name saves No, not Yes");
  const rp = await E.pdeBake(L, pick, [{k: "f", name: "State", v: "NY"}, {k: "f", name: "Level", v: "2"}, {k: "f", name: "Plain", v: "Blue"}]), pf = (await L.PDFDocument.load(rp.bytes)).getForm(), val = n => pf.getField(n).acroField.dict.lookup(L.PDFName.of("V")).decodeText();
  ok(rp.report.fields === 3 && rp.report.fieldsSkipped === 0 && val("State") === "NY" && val("Level") === "2" && val("Plain") === "Blue" && !pf.getDropdown("State").isEditable(), "a choice with a code behind it is saved as its code, in lists too, and stays a pick from the list");
  const flatPick = (await textOf((await E.pdeBake(L, pick, [{k: "f", name: "State", v: "NY"}], {flatten: true})).bytes)).map(i => i.s);
  ok(flatPick.includes("New York") && !flatPick.includes("NY"), "and the page shows its name (New York), not the code");
  // a new field on a page that's stored turned: where it was drawn, reading the way the page does, with what was typed in it
  for (const [turn, w, h] of [[0, 120, 20], [90, 20, 120], [270, 20, 120]]) {
    const d = await L.PDFDocument.create(); d.addPage([300, 200]).setRotation(L.degrees(turn));
    const r = await E.pdeBake(L, await d.save(), [{id: "q1", k: "q", p: 1, ft: "text", name: "Answer", o: [60, 60], w, h, v: "Hello there"}]), wd = (await L.PDFDocument.load(r.bytes)).getForm().getTextField("Answer").acroField.getWidgets()[0], rc = wd.getRectangle();
    const said = (await textOf((await E.pdeBake(L, r.bytes, [], {flatten: true})).bytes)).map(i => i.s);
    ok([rc.x, rc.y, rc.width, rc.height].join() === [60, 60, w, h].join() && wd.getAppearanceCharacteristics().getRotation() === turn && r.report.fieldNames.q1 === "Answer" && dec(L.decodePDFRawStream(wd.dict.lookup(L.PDFName.of("AP")).lookup(L.PDFName.of("N"))).decode()).includes(Buffer.from("Hello there").toString("hex").toUpperCase()) && said.includes("Hello there"), `a field added to a page turned ${turn} is in its place, turned with the page, and shows what was typed in it`);
  }
  const kinds = n => E.pdeFillKind(String(n).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_.\-]+/g, " ").toLowerCase(), {date: "D", id: "I", name: "N", cls: "C"});
  ok(["Date", "Today's Date", "signature_date", "DateSigned"].every(n => kinds(n) === "D") && ["Student ID", "studentID", "candidate_number", "ID", "ID Number"].every(n => kinds(n) === "I") && ["Name", "Student Name", "Candidate Name", "Print Name"].every(n => kinds(n) === "N") && ["Class", "Course Name", "Subject"].every(n => kinds(n) === "C"), "Quick Fill knows a form's name, date, ID and class fields");
  ok(["Date of Birth", "Due Date", "Last Updated", "Phone Number", "Room No", "Question No 3", "Number", "Company Name", "Emergency Contact Name", "Mother's Name", "Course Number", "Mandate", "Username"].every(n => kinds(n) === ""), "and leaves a field it isn't sure of empty");
  const ra = await E.pdeBake(L, b1, [], {annots: [{p: 1, k: "hl", quads: [[72, 715, 200, 715, 72, 700, 200, 700]], c: "#ffd84d", t: "Mitochondria"}, {p: 1, k: "ink", paths: [[[80, 600], [120, 640]]], w: 2, c: "#2457c5"}]});
  const annots = (await L.PDFDocument.load(ra.bytes)).getPages()[0].node.Annots();
  ok(annots && annots.size() === 2 && ra.report.annots === 2, "highlights and handwriting become standard PDF annotations");
  ok(/Studyboard/.test((await L.PDFDocument.load(ra.bytes, {updateMetadata: false})).getProducer() || ""), "a saved file says it was edited with Studyboard");
  const two = await (async () => { const d = await L.PDFDocument.create(); for (let i = 0; i < 3; i++) d.addPage([612, 792]); return d.save(); })();
  const re3 = await L.PDFDocument.load(await E.pdeReorg(L, two, [{s: 0, p: 3, rot: 90}, {blank: [300, 300]}, {s: 1, p: 1}, {s: 0, p: 1}], [b1]));
  ok(re3.getPageCount() === 4 && re3.getPages()[0].getRotation().angle === 90 && re3.getPages()[1].getWidth() === 300, "pages: a new order, turned, a blank page, and a page from another PDF");
  // a page used twice, and turned: each copy gets its own turn, of this PDF's pages and of an added one's
  const turns = async (plan, more) => (await L.PDFDocument.load(await E.pdeReorg(L, two, plan, more))).getPages().map(p => p.getRotation().angle).join();
  ok(await turns([{s: 0, p: 1, rot: 90}, {s: 0, p: 1, rot: 90}]) === "90,90" && await turns([{s: 0, p: 1, rot: 90}, {s: 0, p: 1, rot: 0}]) === "90,0", "a turned page and its duplicate are each turned as asked, not twice");
  ok(await turns([{s: 0, p: 1}, {s: 1, p: 1, rot: 90}, {s: 1, p: 1}, {s: 1, p: 1, rot: 90}], [b1]) === "0,90,0,90", "a page of an added PDF used more than once is a page of its own each time");
  // a file whose pages take their size, fonts and turn from a group in the middle of its page tree, with links, bookmarks and a field
  const ctn = t => { const c = `BT /F1 24 Tf 50 100 Td (${t}) Tj ET`; return `<< /Length ${c.length} >>\nstream\n${c}\nendstream`; };
  const treeObjs = ["<< /Type /Catalog /Pages 2 0 R /Outlines 13 0 R /Dests << /mid [6 0 R /XYZ 0 100 0] >> /AcroForm << /Fields [12 0 R] /DA (/F1 12 Tf 0 g) >> >>", "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 3 /MediaBox [0 0 200 200] >>",
    "<< /Type /Pages /Parent 2 0 R /Kids [5 0 R 6 0 R] /Count 2 /MediaBox [0 0 300 400] /Rotate 90 /Resources << /Font << /F1 10 0 R >> >> >>", "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 10 0 R >> >> /Contents 9 0 R /Annots [<< /Type /Annot /Subtype /Link /Rect [0 0 20 20] /Dest [5 0 R /Fit] >>] >>",
    "<< /Type /Page /Parent 3 0 R /Contents 7 0 R /Annots [11 0 R] >>", "<< /Type /Page /Parent 3 0 R /Contents 8 0 R /Annots [12 0 R] >>", ctn("Nested one"), ctn("Nested two"), ctn("Flat three"), "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Annot /Subtype /Link /Rect [0 0 50 50] /Dest /mid /P 5 0 R >>", "<< /Type /Annot /Subtype /Widget /FT /Tx /T (deep) /V (SECRET ANSWER) /Rect [40 40 140 60] /P 6 0 R /DA (/F1 12 Tf 0 g) >>",
    "<< /Type /Outlines /First 14 0 R /Last 15 0 R /Count 2 >>", "<< /Title (One) /Parent 13 0 R /Next 15 0 R /Dest [5 0 R /Fit] >>", "<< /Title (Two) /Parent 13 0 R /Prev 14 0 R /A << /S /GoTo /D [6 0 R /Fit] >> >>"];
  const tree = (() => { let out = "%PDF-1.4\n"; const at = []; treeObjs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = out.length; out += `xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${at.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`; return new Uint8Array(enc(out)); })();
  await textOf(b1);
  // a PDF as the app's own reader sees it: each page's text, box, turn and links (as page numbers), the bookmarks and the fields
  const look = async bytes => { const d = await pdfjs.getDocument({data: bytes.slice(), disableFontFace: true, isEvalSupported: false, verbosity: 0}).promise, out = {pages: [], marks: [], fields: [...(await d.getFieldObjects() || new Map()).keys()].join()};
    const to = async x => { if (typeof x === "string") x = await d.getDestination(x); try { return x ? (await d.getPageIndex(x[0])) + 1 : 0; } catch (e) { return 0; } };
    for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), links = []; for (const a of await p.getAnnotations()) if (a.subtype === "Link") links.push(await to(a.dest)); out.pages.push([(await p.getTextContent()).items.map(t => t.str).join(""), p.view.join(" "), p.rotate, links.join()].join("|")); }
    for (const b of await d.getOutline() || []) out.marks.push(b.title + ">" + await to(b.dest)); return out; };
  const flip = await look(await E.pdeReorg(L, tree, [{s: 0, p: 2}, {s: 0, p: 1, rot: 90}, {s: 0, p: 3}]));
  ok(flip.pages.join(" / ") === "Nested two|0 0 300 400|90| / Nested one|0 0 300 400|180|1 / Flat three|0 0 200 200|0|2" && flip.marks.join() === "One>2,Two>1" && flip.fields === "deep", "pages that take their size, fonts and turn from a group keep them when they're moved, and links, bookmarks and fields still lead there");
  const oneOut = await E.pdeReorg(L, tree, [{s: 0, p: 1}, {s: 0, p: 3}]), oneSeen = await look(oneOut);
  ok(oneSeen.pages.join(" / ") === "Nested one|0 0 300 400|90|0 / Flat three|0 0 200 200|0|1" && oneSeen.marks.join() === "One>1,Two>0" && oneSeen.fields === "" && !/SECRET|Nested two/.test(dec(oneOut)), "a page taken out is gone from the file, with its text and its answers; links to it lead nowhere and the rest still work");
  const long = await (async () => { const d = await L.PDFDocument.create(); for (let i = 0; i < 40; i++) { const p = d.addPage([300, 400]); for (let k = 0; k < 60; k++) p.drawText("page " + i + " line " + k + " " + Math.random(), {x: 20, y: 6 * k + 10, size: 5}); } return d.save({useObjectStreams: false}); })();
  ok((await E.pdeReorg(L, long, [{s: 0, p: 7}])).length < long.length / 10, "one page saved from a long PDF is a small file, not the whole PDF with the other pages hidden");
  // a field shown on two pages stays whole when one of them goes
  const twoBox = await (async () => { const d = await L.PDFDocument.create(), a = d.addPage([300, 300]), b = d.addPage([300, 300]), fm = d.getForm(), g = fm.createRadioGroup("pick"), t = fm.createTextField("only"); g.addOptionToPage("yes", a, {x: 20, y: 20}); g.addOptionToPage("no", b, {x: 20, y: 20}); g.select("no"); t.addToPage(a, {x: 20, y: 60}); return d.save(); })();
  const tbf = (await L.PDFDocument.load(await E.pdeReorg(L, twoBox, [{s: 0, p: 2}]))).getForm();
  ok(tbf.getFields().map(x => x.getName()).join() === "pick" && tbf.getRadioGroup("pick").getSelected() === "no", "a question with boxes on two pages keeps its answer when one page is taken out");
  let none = null; try { await E.pdeReorg(L, two, []); } catch (e) { none = e; } ok(none, "a PDF can't be left with no pages");
  ok(E.pdeSigned(L, await L.PDFDocument.load(fbytes)) === 0, "a PDF without a filled signature field isn't treated as signed");
  const kept2 = norm([{id: "p1", k: "p", p: 1, o: [1, 2], fs: 10, W: 300, lh: 14, al: "j", lines: [{o: [1, 2], w: 300, y0: -2, y1: 9, old: "a"}, {o: [1, -12], w: 5, y0: 4, y1: 2}], t: "x"},
    {id: "s1", k: "s", p: 1, sh: "arrow", o: [0, 0], pts: [0, 0, 5, 5], c: "#c0262d", lw: 2}, {id: "s2", k: "s", p: 1, sh: "star", o: [0, 0], w: 5, h: 5},
    {id: "i1", k: "i", p: 1, o: [0, 0], w: 50, h: 20, img: "0123456789abcdef", sig: 1}, {id: "i2", k: "i", p: 1, o: [0, 0], w: 50, h: 20, img: "../evil"},
    {id: "f1", k: "f", p: 1, name: "name", v: "Ana"}, {id: "f2", k: "f", p: 1, name: "name", v: "dup"}, {id: "t1", k: "n", p: 1, o: [0, 0], fs: 9, ff: "abc", fn: "x"}], 200);
  ok(kept2.map(e => e.id).join() === "p1,s1,i1,f1,t1", "paragraphs, marks, pictures and form answers are checked; unknown marks, odd picture ids and repeated fields are dropped: " + kept2.map(e => e.id).join());
  ok(kept2[0].lines.length === 1 && kept2[2].sig === 1 && !("ff" in kept2[4]), "an upside-down paragraph line and a font id that isn't one are dropped");

  /* Comments, locking, header and page numbers, recognized text, smaller files */
  const rc = await E.pdeBake(L, b1, [], {annots: [{p: 1, k: "ul", quads: [[72, 715, 200, 715, 72, 700, 200, 700]], c: "#2457c5", t: "why?"}, {p: 1, k: "so", quads: [[72, 691, 200, 691, 72, 676, 200, 676]], c: "#c0262d"}, {p: 1, k: "note", at: [400, 600], t: "Ask in class"}]});
  const ca = (await L.PDFDocument.load(rc.bytes)).getPages()[0].node.Annots(), subs = [];
  for (let k = 0; k < ca.size(); k++) subs.push(rc.bytes && (await L.PDFDocument.load(rc.bytes)).context.lookup(ca.get(k)).get(L.PDFName.of("Subtype")).decodeText());
  ok(subs.join() === "Underline,StrikeOut,Text", "underlines, strike-throughs and sticky notes are standard PDF comments: " + subs.join());
  const rl = await E.pdeBake(L, b1, [], {annots: [{p: 1, k: "note", at: [400, 600], t: "x"}], flatten: true});
  const la = (await L.PDFDocument.load(rl.bytes)).getPages()[0].node.Annots();
  ok((!la || la.size() === 0) && rl.report.annots === 1, "locked: the markup is drawn into the page instead");
  const rh = await E.pdeBake(L, b1, [{id: "h", k: "h", p: 1, text: "Ana · BIO 101", pos: "tr", num: "bc", fmt: "pnn", fs: 10}]);
  const th = await textOf(rh.bytes);
  ok(th.some(i => i.s === "Ana · BIO 101" && i.x > 400 && i.y > 740) && th.some(i => i.s === "Page 1 of 1" && i.y < 40), "a header at the top right and page numbers at the bottom");
  const rotDoc = await L.PDFDocument.create(); rotDoc.addPage([612, 792]).setRotation(L.degrees(90));
  const s0 = E.pdeShown(rotDoc.getPages()[0], 30, 30);
  ok(s0.r === 90 && s0.w === 792 && s0.h === 612 && s0.x === 30 && s0.y === 30, "on a turned page, the header is placed and turned to read upright");
  ok(E.pdeNumText("pnn", 2, 9) === "Page 2 of 9" && E.pdeNumText("n", 2, 9) === "2", "page number styles");
  const od = await L.PDFDocument.load(b1), ofont = await od.embedFont(L.StandardFonts.Helvetica);
  ok(await E.pdeOcrLayer(L, od, 1, [{t: "Recognized words here", o: [72, 400], r: 0, w: 200, h: 14}, {t: "", o: [0, 0], w: 5, h: 5}], ofont) === 1, "recognized lines become invisible text (empty ones are skipped)");
  { const wd = await L.PDFDocument.create(), wf = await wd.embedFont("Helvetica"); wd.addPage([612, 792]); await E.pdeOcrLayer(L, wd, 1, [{t: "Name   Date Score", o: [72, 400], r: 0, w: 300, h: 12, fs: 12, ws: [["Name", 0, 40], ["Date", 120, 150], ["Score", 260, 300]]}], wf);
    const c = Buffer.from(require("zlib").inflateSync(Buffer.from(wd.getPage(0).node.Contents().get(0) instanceof L.PDFRef ? wd.context.lookup(wd.getPage(0).node.Contents().get(0)).contents : []))).toString(), tz = Number(/([\d.]+) Tz/.exec(c)[1]) / 100, w = t => wf.widthOfTextAtSize(t, 12) * tz, gap = [...c.matchAll(/> (-?[\d.]+) </g)].map(m => -m[1] / 1000 * 12 * tz);
    ok(/TJ/.test(c) && Math.abs(w("Name ") + gap[0] - 120) < 0.2 && Math.abs(w("Name ") + gap[0] + w("Date ") + gap[1] - 260) < 0.2, "a recognized line whose words have places: each word starts where it's printed"); }
  const ob = await od.save(), ot = await textOf(ob);
  ok(ot.some(i => i.s === "Recognized words here" && Math.abs(i.x - 72) < 0.5 && Math.abs(i.w - 200) < 2), "where the words are, as wide as they are");
  const oi = ot.find(i => i.s === "Recognized words here"), ore = await E.pdeBake(L, ob, [region(oi, {t: "Changed words"})]);
  ok(ore.report.covered === 1, "editing recognized text still covers the picture of the old words");
  const big = await L.PDFDocument.create(); big.addPage([612, 792]);
  const raw = new Uint8Array(400 * 300 * 3).fill(128), st = big.context.flateStream(raw, {Type: "XObject", Subtype: "Image", Width: 400, Height: 300, ColorSpace: "DeviceRGB", BitsPerComponent: 8});
  const imgRef = big.context.register(st);
  let asked = null;
  const cr = await E.pdeCompress(L, big, 100, async x => { asked = x; return {bytes: new Uint8Array(50), w: 200, h: 150}; });
  ok(cr.done === 1 && asked.kind === "raw" && asked.comps === 3 && asked.maxPx === 1100 && big.context.lookup(imgRef).dict.get(L.PDFName.of("Filter")).decodeText() === "DCTDecode", "smaller: a picture is re-saved as JPEG no sharper than the dpi asked for");
  const masks = await L.PDFDocument.create(); masks.context.register(masks.context.flateStream(new Uint8Array(100 * 100), {Type: "XObject", Subtype: "Image", Width: 100, Height: 100, ImageMask: true, BitsPerComponent: 1}));
  ok((await E.pdeCompress(L, masks, 100, async () => { throw new Error("no"); })).done === 0, "masks and odd pictures are left alone");

  /* Worksheets made fillable, the PDF's own pictures, stamps, a watermark, links, contents and passwords */
  const wsDocB = await L.PDFDocument.create(), wsPgB = wsDocB.addPage([612, 792]), wsFB = await wsDocB.embedFont(L.StandardFonts.Helvetica);
  wsPgB.drawText("Student name:", {x: 72, y: 700, size: 12, font: wsFB}); wsPgB.drawLine({start: {x: 160, y: 698}, end: {x: 420, y: 698}, thickness: 0.8});
  wsPgB.drawText("Notes", {x: 72, y: 640, size: 12, font: wsFB}); wsPgB.drawRectangle({x: 72, y: 520, width: 400, height: 100, borderWidth: 1, borderColor: L.rgb(0, 0, 0)});
  wsPgB.drawRectangle({x: 72, y: 480, width: 10, height: 10, borderWidth: 1, borderColor: L.rgb(0, 0, 0)}); wsPgB.drawText("I give permission", {x: 90, y: 481, size: 11, font: wsFB});
  const dotB = await wsDocB.embedPng(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
  wsPgB.drawImage(dotB, {x: 400, y: 300, width: 100, height: 80});
  const wsB = await wsDocB.save(), wsItemsB = (await textOf(wsB)).map(i => ({str: i.s, o: [i.x, i.y], w: i.w, fs: i.fs, r: 0}));
  const wslB = await L.PDFDocument.load(wsB), wspB = E.pdePage(L, wslB, 1), foundB = E.pdeDetectFields(wspB.content, wsItemsB);
  ok(foundB.some(f => f.ft === "text" && /Student name/.test(f.name)) && foundB.some(f => f.ft === "multi" && /Notes/.test(f.name)) && foundB.some(f => f.ft === "check" && /permission/.test(f.name)), "a flat worksheet's blank line, writing box and tick box are found and named from their words: " + foundB.map(f => f.ft + ":" + f.name).join(", "));
  const picsB = E.pdeImages(wspB.content, wspB.xobj);
  ok(picsB.length === 1 && Math.round(picsB[0].m[4]) === 400 && Math.round(picsB[0].m[0]) === 100, "the PDF's own picture is found where it's drawn");
  const mB0 = picsB[0].m, editsB4 = foundB.map((f, k) => ({id: "q" + k, k: "q", p: 1, ft: f.ft, o: [f.x, f.y], w: f.w, h: f.h, name: f.name}))
    .concat([{id: "x1", k: "x", p: 1, i: 0, m0: mB0, m: [mB0[0], 0, 0, mB0[3], 100, 100]}, {id: "m1", k: "m", p: 1, text: "DRAFT", fs: 72, c: "#c0262d", op: 0.2},
      {id: "k1", k: "k", p: 1, o: [400, 650], w: 120, h: 44, r: 0, t: "GRADED\nNov 2, 2026", c: "#c0262d"}, {id: "l1", k: "l", p: 1, o: [72, 200], w: 120, h: 20, url: "https://example.edu"},
      {id: "o1", k: "o", p: 1, items: [{t: "Form", p: 1, kids: [{t: "Notes", p: 1}]}]}]);
  const rB4 = await E.pdeBake(L, wsB, editsB4);
  if (!pdfjs) pdfjs = await import(path.join(__dirname, "..", "node_modules", "pdfjs-dist", "legacy", "build", "pdf.mjs"));
  const dB4 = await pdfjs.getDocument({data: rB4.bytes.slice(), verbosity: 0}).promise, pB4 = await dB4.getPage(1), anB4 = await pB4.getAnnotations();
  ok(anB4.filter(a => a.fieldName).length === foundB.length && anB4.some(a => a.fieldType === "Btn" && a.checkBox), "the fields become real form fields, the tick box a checkbox");
  ok(anB4.some(a => a.subtype === "Link" && a.url === "https://example.edu/" || a.url === "https://example.edu"), "an added link is a PDF link");
  const olB4 = await dB4.getOutline();

  ok(olB4 && olB4[0].title === "Form" && olB4[0].items[0].title === "Notes", "the contents are written as the PDF's bookmarks");
  const txB4 = (await pB4.getTextContent()).items.map(i => i.str).join("|");
  ok(/DRAFT/.test(txB4) && /GRADED/.test(txB4) && /Nov 2, 2026/.test(txB4), "the watermark and stamp are on the page");
  const opsB4 = await pB4.getOperatorList(), paintIdxB = opsB4.fnArray.findIndex(f => f === pdfjs.OPS.paintImageXObject);
  const movedB = await L.PDFDocument.load(rB4.bytes), mpB = E.pdeImages(E.pdePage(L, movedB, 1).content, E.pdePage(L, movedB, 1).xobj).filter(o => !o.sb);
  ok(paintIdxB >= 0 && mpB.length === 1 && Math.round(mpB[0].m[4]) === 100 && Math.round(mpB[0].m[5]) === 100, "the picture is moved to its new place");
  const rB5 = await E.pdeBake(L, wsB, [{id: "x2", k: "x", p: 1, i: 0, mB0, del: true}]), pB5 = await (await pdfjs.getDocument({data: rB5.bytes.slice(), verbosity: 0}).promise).getPage(1);
  ok(!(await pB5.getOperatorList()).fnArray.includes(pdfjs.OPS.paintImageXObject), "a picture taken out is gone from the page");
  /* Pieces of one line (as PDF.js gives them) are joined; other text isn't */
  const pc = (str, x, o) => Object.assign({str, o: [x, 700], r: 0, w: str.length * 6, fs: 12, y0: -2.6, y1: 10.8, fn: "g1", f: "h", b: 0, i: 0, cf: "Helvetica"}, o);
  const jr = E.pdeJoinRuns([pc("US$40.", 72), pc("05", 108), pc("Total", 300), pc("bold", 340, {b: 1, fn: "g2"}), pc("2", 110 + 30, {o: [140, 705], fs: 7, w: 4}), pc("next line", 72, {o: [72, 680]})]);
  ok(jr.some(x => x.str === "US$40.05" && x.w === 48), "a line PDF.js split (“US$40.” and “05”) is one piece of text: " + jr.map(x => x.str).join("|"));
  ok(jr.some(x => x.str === "Total") && jr.some(x => x.str === "bold") && jr.some(x => x.str === "2") && jr.some(x => x.str === "next line"), "far-off text (another column), a bold word, a superscript and the next line stay apart");
  const jw = E.pdeJoinRuns([pc("most", 158), pc("Mitochondria", 72, {w: 44}), pc("produce", 72 + 44 + 3, {w: 36})]);
  ok(jw.length === 1 && jw[0].str === "Mitochondria produce most", "word pieces a space apart join in order along the line, with the space: " + jw.map(x => x.str).join("|"));

  /* Marks, stamps and text boxes stay movable after saving: each is its own object that a later edit finds, moves or takes out */
  const blankO = await (async () => { const d = await L.PDFDocument.create(), pg = d.addPage([612, 792]), f = await d.embedFont(L.StandardFonts.Helvetica); pg.drawText("Under the stamp", {x: 410, y: 670, size: 10, font: f}); return d.save(); })();
  const rO = await E.pdeBake(L, blankO, [{id: "s1", k: "s", p: 1, sh: "check", o: [100, 100], w: 20, h: 20, r: 0, c: "#c0262d", lw: 2}, {id: "k1", k: "k", p: 1, o: [400, 650], w: 120, h: 44, r: 0, t: "GRADED", c: "#c0262d"},
    {id: "n1", k: "n", p: 1, o: [72, 500], fs: 12, t: "Hello there\nline two", c: "#000000"}]);
  const dO = await L.PDFDocument.load(rO.bytes), pgO = E.pdePage(L, dO, 1), objsO = E.pdeImages(pgO.content, pgO.xobj);
  ok(objsO.length === 3 && objsO.every(o => o.sb), "a saved mark, stamp and text box are each an object a later edit can pick: " + objsO.length);
  const stampO = objsO.find(o => o.m[4] > 390 && o.m[4] < 400 && o.m[0] > 120);
  ok(stampO && Math.abs(stampO.m[3] - 46.2) < 3, "the stamp's object fits its box");
  const txO = (await textOf(rO.bytes)).map(i => i.s).join("|");
  ok(/GRADED/.test(txO) && /Hello there/.test(txO) && /line two/.test(txO) && /Under the stamp/.test(txO), "their words are still on the page (and the words under the stamp too): " + txO);
  const rO2 = await E.pdeBake(L, rO.bytes, [{id: "x1", k: "x", p: 1, i: stampO.i, m0: stampO.m, m: [stampO.m[0], 0, 0, stampO.m[3], 60, 300]}, {id: "x2", k: "x", p: 1, i: objsO.find(o => o !== stampO && o.m[5] > 400).i, m0: [1, 0, 0, 1, 0, 0], del: true}]);
  const tO2 = await textOf(rO2.bytes), gO2 = tO2.find(i => /GRADED/.test(i.s));
  ok(gO2 && gO2.x > 60 && gO2.x < 80 && gO2.y > 300 && gO2.y < 350, "a saved stamp moves to its new place: " + JSON.stringify(gO2));
  ok(!tO2.some(i => /Hello there/.test(i.s)) && tO2.some(i => /Under the stamp/.test(i.s)), "a saved text box taken out is gone, and what was under the stamp shows (nothing was covered)");

  /* What's taken out is gone from the saved file itself, not only from the page (a PDF keeps what nothing uses any more unless it's cleared out) */
  {
    const zlib = require("zlib");
    // every stream in a file unpacked, with the rest of its bytes: whether a word is anywhere inside, as letters, hex or UTF-16
    const inside = (u8, word) => {
      const buf = Buffer.from(u8), all = [dec(u8)]; let k = 0;
      while ((k = buf.indexOf("stream", k)) >= 0) { let s = k + 6; if (buf[s] === 13) s++; if (buf[s] === 10) s++; const e = buf.indexOf("endstream", s); if (e < 0) break; try { all.push(zlib.inflateSync(buf.subarray(s, e), {finishFlush: zlib.constants.Z_SYNC_FLUSH}).toString("latin1")); } catch (err) {} k = e + 9; }
      const hex = Buffer.from(word, "latin1").toString("hex"), wide = [...word].map(c => c.charCodeAt(0).toString(16).padStart(4, "0")).join("");
      return all.some(t => t.includes(word) || t.toLowerCase().includes(hex) || t.toLowerCase().includes(wide));
    };
    const make = async (objectStreams, same) => { const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), a = d.addPage([612, 792]), b = d.addPage([612, 792]); a.drawText("SECRETWORD", {x: 72, y: 700, size: 14, font: f}); a.drawText("Stays here", {x: 72, y: 600, size: 14, font: f}); b.drawText("Page two", {x: 72, y: 700, size: 14, font: f});
      if (same) { await d.flush(); b.node.set(L.PDFName.of("Contents"), a.node.get(L.PDFName.of("Contents"))); } return d.save({useObjectStreams: objectStreams}); };
    const wo = {id: "w", k: "w", p: 1, o: [70, 695], r: 0, w: 200, h: 20, bg: "#ffffff"};
    for (const os of [false, true]) {
      const b = await make(os), it = (await textOf(b)).find(i => i.s === "SECRETWORD");
      ok(inside(b, "SECRETWORD"), "(the word is found in the file before)");
      for (const [what, e] of [["White-Out", wo], ["Edit Text", region(it, {id: "t", t: "Hello"})]]) for (const o of [{}, {compress: 100, recode: async () => null}, {flatten: true}]) {
        const r = await E.pdeBake(L, b, [e], o), tx = (await textOf(r.bytes)).map(i => i.s).join("|"), d = await L.PDFDocument.load(r.bytes);
        ok(!inside(r.bytes, "SECRETWORD") && /Stays here/.test(tx) && d.getPageCount() === 2 && !r.report.hidden, `${what} takes the words out of the file for good (${Object.keys(o)[0] || "plain"}): ${tx}`);
      }
    }
    const sh = await E.pdeBake(L, await make(false, true), [wo]), shD = await pdfjs.getDocument({data: sh.bytes.slice(), verbosity: 0}).promise;
    ok((await (await shD.getPage(2)).getTextContent()).items.some(i => i.str === "SECRETWORD"), "a page that shares its content with the changed one keeps its words");
    // a file an older version saved, with the old words still inside, is cleared out by its next save
    const oldD = await L.PDFDocument.load(await make(false)); oldD.context.register(oldD.context.flateStream("BT (LEFTOVER) Tj ET")); const oldB = await oldD.save({useObjectStreams: false});
    ok(inside(oldB, "LEFTOVER") && !inside((await E.pdeBake(L, oldB, [{id: "n", k: "n", p: 1, o: [72, 300], fs: 12, t: "New"}])).bytes, "LEFTOVER"), "leftovers from an earlier save go too");

    // pictures: taken out or swapped, they're gone; one another page or place still draws stays
    const png = (r, g, b) => { const raw = Buffer.from([0, r, g, b]), crc = x => { let c = ~0; for (const v of x) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; }, ch = (t, d) => { const body = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(body)); return Buffer.concat([l, body, c]); }, hd = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]); return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", hd), ch("IDAT", zlib.deflateSync(raw)), ch("IEND", Buffer.alloc(0))])); };
    const pics = async (twoPages, shared) => { const d = await L.PDFDocument.create(), im = await d.embedPng(png(1, 2, 3)), a = d.addPage([612, 792]), b = d.addPage([612, 792]); a.drawImage(im, {x: 50, y: 50, width: 100, height: 100}); if (twoPages) b.drawImage(im, {x: 50, y: 50, width: 100, height: 100}); if (shared) b.node.set(L.PDFName.of("Resources"), a.node.get(L.PDFName.of("Resources"))); return d.save({useObjectStreams: false}); };
    const nPics = async u8 => (await L.PDFDocument.load(u8)).context.enumerateIndirectObjects().filter(([, o]) => o.dict && o.dict.get(L.PDFName.of("Subtype")) === L.PDFName.of("Image")).length, del = {id: "x", k: "x", p: 1, i: 0, del: true};
    ok(await nPics(await pics()) === 1 && await nPics((await E.pdeBake(L, await pics(), [del])).bytes) === 0, "a picture taken out is gone from the file");
    ok(await nPics((await E.pdeBake(L, await pics(false, true), [del])).bytes) === 0, "also when another page's list names it without drawing it");
    ok(await nPics((await E.pdeBake(L, await pics(true), [del])).bytes) === 1, "a picture another page still shows stays");
    ok(await nPics((await E.pdeBake(L, await pics(), [{id: "x", k: "x", p: 1, i: 0, img: "q"}], {images: {q: {bytes: png(9, 9, 9), type: "png"}}})).bytes) === 1, "a swapped picture leaves only the new one");
    const hid = await E.pdeBake(L, await pics(), [{id: "w", k: "w", p: 1, o: [60, 60], r: 0, w: 30, h: 10, bg: "#ffffff"}]), clear = await E.pdeBake(L, await pics(), [{id: "w", k: "w", p: 1, o: [300, 300], r: 0, w: 30, h: 10, bg: "#ffffff"}]);
    ok(hid.report.hidden === 1 && clear.report.hidden === 0, "covering part of a picture is reported as hidden, not removed");
    {
      const grp = async body => { const d = await L.PDFDocument.create(), pg = d.addPage([612, 792]), c = d.context, N = L.PDFName.of, im = await d.embedPng(png(4, 5, 6)); await d.flush(); const f = c.register(c.obj({Type: "Font", Subtype: "Type1", BaseFont: "Helvetica", Encoding: "WinAnsiEncoding"}));
        const g = c.register(c.stream(body, {Type: "XObject", Subtype: "Form", BBox: [0, 0, 612, 792], Resources: {Font: {F1: f}, XObject: {Im: im.ref}}})); pg.node.set(N("Resources"), c.obj({XObject: {G: g}})); pg.node.set(N("Contents"), c.register(c.stream("/G Do"))); return d.save({useObjectStreams: false}); };
      const cov = {id: "w", k: "w", p: 1, o: [70, 695], r: 0, w: 120, h: 20, bg: "#ffffff"}, at = async body => (await E.pdeBake(L, await grp(body), [cov])), words = "BT /F1 12 Tf 72 700 Td (SECRETWORD) Tj ET 72 690 200 1 re f";
      const w1 = await at(words); ok(w1.report.hidden === 0 && !inside(w1.bytes, "SECRETWORD"), "words in a group are gone, and nothing says they're only hidden");
      ok((await at("72 690 200 40 re f")).report.hidden === 1 && (await at("q 100 0 0 40 72 690 cm /Im Do Q BT /F1 12 Tf 72 400 Td (Elsewhere) Tj ET")).report.hidden === 1 && (await at("q 100 0 0 40 72 300 cm /Im Do Q BT /F1 12 Tf 72 700 Td (Here) Tj ET")).report.hidden === 0, "a drawing or a picture in a group, under a white-out, is reported; one somewhere else isn't");
      // a list of pictures on the group of pages, which no page reads as each has its own
      const u = await L.PDFDocument.load(await pics()); u.catalog.Pages().set(L.PDFName.of("Resources"), u.context.obj({XObject: {Old: [...u.getPage(0).node.Resources().lookup(L.PDFName.of("XObject")).entries()][0][1]}}));
      ok(await nPics((await E.pdeBake(L, await u.save({useObjectStreams: false}), [del])).bytes) === 0, "a picture only a shared list still names goes too");
      // an object too damaged to read keeps what it points to
      const v = await L.PDFDocument.load(await pics()), kept = v.context.register(v.context.stream("KEPTSTREAM")), bad = v.context.register(L.PDFInvalidObject.of(new Uint8Array(Buffer.from(`<< /A ${kept.objectNumber} 0 R /B ( `)))); v.catalog.set(L.PDFName.of("PieceBad"), bad);
      const before = [kept, bad].every(r => v.context.lookup(r)); await ES.pdeSweep(L, v); ok(before && [kept, bad].every(r => v.context.lookup(r)), "something damaged is kept as it was, with what it points to");
    }

    // tagged PDFs: the second copy of the words, in the page, in its lists and in the reading order
    const tagged = pdf("/Span <</MCID 0 /ActualText (SECRETWORD)>> BDC BT /F1 14 Tf 72 700 Td (SECRETWORD) Tj ET EMC /P /MC1 BDC BT /F1 14 Tf 72 600 Td (Stays here) Tj ET EMC", {page: " /StructParents 0", objs: [
      "<< /Type /StructTreeRoot /K 8 0 R /ParentTree << /Nums [0 [9 0 R 10 0 R]] >> >>", "<< /S /Document /P 7 0 R /K [9 0 R 10 0 R] >>",
      "<< /S /Span /P 8 0 R /Pg 3 0 R /K 0 /ActualText (SECRETWORD) >>", "<< /S /P /P 8 0 R /Pg 3 0 R /K 1 /ActualText (KEPTTWIN) >>"]});
    const tD = await L.PDFDocument.load(tagged); tD.catalog.set(L.PDFName.of("StructTreeRoot"), L.PDFRef.of(7)); tD.getPage(0).node.Resources().set(L.PDFName.of("Properties"), tD.context.obj({MC1: {MCID: 1}}));
    const tB = await tD.save({useObjectStreams: false}), tR = await E.pdeBake(L, tB, [wo]), tP = E.pdePage(L, await L.PDFDocument.load(tR.bytes), 1);
    ok(inside(tB, "SECRETWORD") && !inside(tR.bytes, "SECRETWORD") && inside(tR.bytes, "KEPTTWIN"), "a tagged PDF's second copy of the words goes too, and other tags keep theirs");
    ok(/MCID 0/.test(dec(tP.content)) && /Stays here/.test((await textOf(tR.bytes)).map(i => i.s).join()), "the page's tags are still in place");
  }
  const LCB = require("@cantoo/pdf-lib"), lockedB = await E.pdeProtect(LCB, rB4.bytes, {pw: "abc123", print: true, copy: false});
  let needsB = false; try { await pdfjs.getDocument({data: new Uint8Array(lockedB), verbosity: 0}).promise; } catch (e) { needsB = e.name === "PasswordException"; }
  ok(needsB, "a protected PDF needs its password to open");
  const unB = await pdfjs.getDocument({data: new Uint8Array(lockedB), password: "abc123", verbosity: 0}).promise;
  ok(unB.numPages === 1 && (await (await unB.getPage(1)).getAnnotations()).filter(a => a.fieldName).length === foundB.length, "with the password it opens, fields and all");
  const keptB4 = norm([{id: "x1", k: "x", p: 1, o: [0, 0], w: 5, h: 5, i: 0, m0: [1, 0, 0, 1, 0, 0], m: [1, 0, 0, 1, 2, 2]}, {id: "x2", k: "x", p: 1, o: [0, 0], w: 5, h: 5, i: -1, m0: [1, 0, 0, 1, 0, 0]},
    {id: "k1", k: "k", p: 1, o: [0, 0], w: 50, h: 20, t: "DRAFT"}, {id: "l1", k: "l", p: 1, o: [0, 0], w: 5, h: 5, url: "javascript:alert(1)"}, {id: "l2", k: "l", p: 1, o: [0, 0], w: 5, h: 5, url: "https://a.b"},
    {id: "l3", k: "l", p: 1, del: true, rect: [1, 2, 3, 4]}, {id: "q1", k: "q", p: 1, o: [0, 0], w: 5, h: 5, ft: "evil", name: ""}, {id: "m1", k: "m", p: 1, text: "  "}, {id: "m2", k: "m", p: 1, text: "DRAFT", op: 5},
    {id: "o1", k: "o", p: 1, items: [{t: "A", p: 2, kids: [{t: "B", p: 3, kids: [{t: "C"}]}]}, {t: ""}]}], 200);
  ok(keptB4.map(e => e.id).join() === "x1,k1,l2,l3,q1,m2,o1", "new kinds are checked: a bad picture number, a script link and an empty watermark are dropped: " + keptB4.map(e => e.id).join());
  const qB1 = keptB4.find(e => e.id === "q1"), mB2 = keptB4.find(e => e.id === "m2"), oB1 = keptB4.find(e => e.id === "o1");
  ok(qB1.ft === "text" && qB1.name === "Field" && mB2.op === 0.6 && oB1.items.length === 1 && oB1.items[0].kids[0].kids[0].t === "C", "field kinds and watermark strength are kept in bounds, and contents at every level");

  /* A heading drawn as two runs a little apart (PDF.js reads "Summe r"): the line is edited with the PDF's own letters and spaces */
  const cS = "BT /F2 16 Tf 140 720 Td (BIOS 230 Ecology and Evolution, Summe) Tj ET BT /F2 16 Tf " + (140 + L.StandardFontEmbedder.for(L.StandardFonts.TimesRoman).widthOfTextAtSize("BIOS 230 Ecology and Evolution, Summe", 16) + 2.2) + " 720 Td (r 2026) Tj ET";
  const bS = pdf(cS), hS = (await textOf(bS))[0];
  ok(hS.s === "BIOS 230 Ecology and Evolution, Summe r 2026", "PDF.js puts a space between letters that sit a little apart: " + hS.s);
  const dS = await L.PDFDocument.load(bS), pS = E.pdeProbe(L, dS, 1, [region(hS)])[0];
  ok(pS.I.seq.replace(/ /g, "").length === 37 && pS.I.seq.split(" ").length === 7, "the probe lists the PDF's own letters and spaces in order: " + pS.I.seq);
  ok(E.pdeRealSpaces(hS.s, pS.I.seq) === "BIOS 230 Ecology and Evolution, Summer 2026", "so the space that isn't in the PDF is left out");
  ok(E.pdeRealSpaces("a b", "xx x") === "a b" && E.pdeRealSpaces("ﬁne", "xx x") === "ﬁne" && E.pdeRealSpaces("ab cd", "xxxx") === "abcd", "and nothing else changes (letters that don't match up one to one leave the words as they were)");

  /* Convert: a PDF's text as paragraphs and headings, then a Word bodyB */
  const itemsB = [{str: "Lab Report", x: 72, y: 720, fs: 22}, {str: "The first line of a", x: 72, y: 680, fs: 11}, {str: "paragraph that wraps.", x: 72, y: 666, fs: 11},
    {str: "A new paragraph after a gap.", x: 72, y: 630, fs: 11}, {str: "Method", x: 72, y: 590, fs: 15}, {str: "• Cut five slices", x: 72, y: 560, fs: 11}, {str: "• Weigh each one", x: 72, y: 546, fs: 11}];
  const blB = T.pdtParagraphs([itemsB, [{str: "Page two", x: 72, y: 700, fs: 11}]]);
  ok(blB[0].style === "Heading1" && blB[0].t === "Lab Report" && blB[1].t === "The first line of a paragraph that wraps." && blB[2].t === "A new paragraph after a gap." && blB[3].style === "Heading2", "PDF to Word: big type becomes headings, wrapped lines join into paragraphs: " + JSON.stringify(blB.slice(0, 4)));
  ok(blB[4].t === "• Cut five slices" && blB[5].t === "• Weigh each one" && blB[6].pageBreak && blB[7].t === "Page two", "list items stay separate, and pages break");
  const bodyB = T.pdtDocxBody([{style: "Heading1", t: "A & B"}, {runs: [{t: "bold", b: true}, {t: " <i>", i: true}]}]);
  ok(bodyB.includes('<w:pStyle w:val="Heading1"/>') && bodyB.includes("A &amp; B") && bodyB.includes("<w:b/>") && bodyB.includes("&lt;i&gt;"), "the Word body is escaped and styled");
  ok(T.pdtTokens([{t: "two words\nnext", b: true}]).map(t => t.br ? "BR" : t.t).join("|") === "two| |words|BR|next", "words for laying out Word and PowerPoint text");

  // pieces that touch are one word (a bold word before a comma), and small letters set lower or higher stay on their line
  const joinB = its => T.pdtParagraphs([its.map(([str, x, y, w, fs]) => ({str, x, y, w, fs: fs || 11}))]).map(b => b.t).join(" / ");
  ok(joinB([["The enzyme", 72, 700, 55], ["rubisco", 130, 700, 38], [", found in chloroplasts, fixes CO", 168, 700, 160], ["2", 328, 697, 4, 7], [".", 332, 700, 3]]) === "The enzyme rubisco, found in chloroplasts, fixes CO2.", "PDF to Word: no space before a comma or a subscript");
  ok(joinB([["E = mc", 72, 700, 35], ["2", 107, 704.5, 4, 7], ["is", 114, 700, 8]]) === "E = mc2 is", "a superscript stays on its line");

  // Word's lists: from a style (List Bullet), two lists made from one (they carry on), and one that starts again
  {
    globalThis.DOMParser = require("@xmldom/xmldom").DOMParser;
    // (a browser's node lists can be gone through with for…of; this parser's can't)
    { const d = new DOMParser().parseFromString("<a/>", "application/xml"); [d.childNodes, d.getElementsByTagNameNS("*", "a")].forEach(l => { Object.getPrototypeOf(l)[Symbol.iterator] = Array.prototype[Symbol.iterator]; }); }
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', p = (t, ppr) => `<w:p><w:pPr>${ppr || ""}</w:pPr><w:r><w:t>${t}</w:t></w:r></w:p>`, st = s => `<w:pStyle w:val="${s}"/>`, np = (id, l) => `<w:numPr>${l == null ? "" : `<w:ilvl w:val="${l}"/>`}<w:numId w:val="${id}"/></w:numPr>`;
    const lvl = (i, fmt, text, sty) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/>${sty ? st(sty) : ""}<w:lvlText w:val="${text}"/></w:lvl>`;
    const num = `<w:numbering ${W}><w:abstractNum w:abstractNumId="0">${lvl(0, "bullet", "•", "ListBullet")}</w:abstractNum><w:abstractNum w:abstractNumId="1">${lvl(0, "decimal", "%1.", "ListNumber")}${lvl(1, "lowerLetter", "%2)", "ListNumber2")}</w:abstractNum>`
      + `<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num><w:num w:numId="3"><w:abstractNumId w:val="1"/></w:num><w:num w:numId="4"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num></w:numbering>`;
    const sty = (id, on, ppr) => `<w:style w:type="paragraph" w:styleId="${id}">${on ? `<w:basedOn w:val="${on}"/>` : ""}<w:pPr>${ppr || ""}</w:pPr></w:style>`;
    const styles = `<w:styles ${W}>${sty("ListBullet", "", np(1))}${sty("ListNumber", "", np(2))}${sty("ListNumber2", "", np(2))}${sty("MyList", "ListBullet")}</w:styles>`;
    const read = body => T.pdtReadDocx(`<w:document ${W}><w:body>${body}</w:body></w:document>`, {}, num, styles).map(b => (b.list ? b.lvl + ":" + (b.label || "•") + " " : "") + b.runs.map(r => r.t).join("")).join(" | ");
    let r = read(p("a", st("ListBullet")) + p("b", st("MyList")) + p("one", st("ListNumber")) + p("sub", st("ListNumber2")) + p("two", st("ListNumber")) + p("plain", st("ListNumber") + np(0)));
    ok(r === "0:• a | 0:• b | 0:1. one | 1:a) sub | 0:2. two | plain", "Word to PDF: lists that come from a paragraph's style keep their bullets, numbers and levels: " + r);
    r = read(p("one", np(2, 0)) + p("text") + p("two", np(3, 0)) + p("again", np(4, 0)) + p("next", np(4, 0)));
    ok(r === "0:1. one | text | 0:2. two | 0:1. again | 0:2. next", "two lists made from one carry on, unless one starts again: " + r);
  }

  /* Group review: only the groundwork, switched off */
  ok(RV.REVIEW_ON === false && RV.reviewCan("add", null, "u1", "owner") === false, "group review is off: nothing can be shared");
  const fkB = await RV.reviewKey(new TextEncoder().encode("same pdf"));
  ok(/^[a-f0-9]{64}$/.test(fkB) && fkB === await RV.reviewKey(new TextEncoder().encode("same pdf")), "a PDF's review key is its SHA-256 (the same file, the same key)");
  const mkB = (o) => Object.assign({id: "mark01", fk: fkB, gid: "g1", uid: "u1", k: "hl", p: 1, r: [[0.1, 0.1, 0.2, 0.05]], upd: 1, at: 1}, o);
  ok(RV.reviewNorm(mkB({})) && !RV.reviewNorm(mkB({k: "script"})) && !RV.reviewNorm(mkB({fk: "x"})) && !RV.reviewNorm(mkB({r: [[0, 0, "a", 1]]})) && RV.reviewNorm(mkB({t: "x".repeat(900)})).t.length === 200, "shared marks are checked; quoted words are kept short");
  const mergedB = RV.reviewMerge([mkB({cm: "old", upd: 1}), mkB({id: "mark02", upd: 3})], [mkB({cm: "new", upd: 2}), mkB({id: "mark02", del: true, upd: 3})]);
  ok(mergedB.length === 2 && mergedB[0].cm === "new" && mergedB.find(x => x.id === "mark02").del, "merging: the newer change wins and a removal stays removed");
  const storeB = RV.reviewMemoryStore(); let toldB = 0; const stopB = storeB.watch(fkB, "g1", () => toldB++);
  await storeB.put(mkB({})); await storeB.remove("mark01", "u1", 5); stopB(); await storeB.put(mkB({id: "mark03"}));
  ok(toldB === 2 && (await storeB.list(fkB, "g1")).find(x => x.id === "mark01").del, "the store keeps marks and removals and tells watchers");

  // Which of a long PDF's text goes to the AI (Ask This PDF, Study)
  {
    const pages = (k, len, f) => Array.from({length: k}, (_, i) => ({n: i + 1, t: f && f(i + 1) || (`Page ${i + 1} opens here. ` + "Filler words go on and on. ".repeat(Math.ceil(len / 27))).slice(0, len)}));
    const size = L => L.reduce((s, p) => s + p.t.length, 0), short = pages(5, 2000);
    let a = RD.pdrAsk(short, "What is the main point?", "", 30000);
    ok(a.passages.length === 5 && !a.spread && a.passages[4].t === short[4].t, "Ask: a short PDF goes whole");
    const long = pages(48, 3500, n => n === 30 ? "The mitral valve sits between the left atrium and ventricle. " + "Filler words go on. ".repeat(170) : "");
    a = RD.pdrAsk(long, "What does the mitral valve do?", "", 30000);
    ok(!a.spread && a.passages.length === 1 && a.passages[0].n === 30, "Ask: a long PDF sends the passages that match the question");
    for (const q of ["Summarize this chapter for me", "What's the main argument?", "What about zebras?"]) {
      a = RD.pdrAsk(long, q, "", 30000);
      ok(a.spread && a.passages.length >= 30 && a.passages[0].n === 1 && a.passages[a.passages.length - 1].n === 48 && size(a.passages) <= 30000 && a.passages.every(p => long[p.n - 1].t.startsWith(p.t)), `Ask: with nothing to match ("${q}"), the openings of pages from across it, each under its own page number`);
    }
    a = RD.pdrAsk(long, "and why?", "What does the mitral valve do?", 30000);
    ok(!a.spread && a.passages[0].n === 30, "Ask: a follow-up is matched with the question before it");
    ok(RD.pdrAsk(pages(3, 0, () => "").map(p => ({n: p.n, t: ""})), "What is this?", "", 30000).passages.length === 0, "Ask: a scan has nothing to send");
    let s = RD.pdrStudy(short, 58000, 1000); ok(!s.cut && !s.rest && s.used.length === 5, "Study: a short PDF is used whole");
    s = RD.pdrStudy(long, 58000, 1000); ok(s.used.length === 48 && s.cut && !s.rest && size(s.used) <= 58000 && s.used.every(p => p.t.length > 900), "Study: a 48-page PDF is used to its last page, each page getting a share");
    s = RD.pdrStudy(pages(130, 3500), 58000, 1000); ok(s.used.length === 58 && s.used[57].n === 58 && s.rest[0] === 59 && s.rest[1] === 130 && size(s.used) <= 58000, "Study: a 130-page PDF uses as many pages as get enough each, and says which are left");
    s = RD.pdrStudy(pages(20, 9000, n => n % 2 ? "A short page." : ""), 58000, 1000); ok(s.used.find(p => p.n === 2).t.length > 5000 && s.used.find(p => p.n === 1).t === "A short page.", "Study: what short pages don't need goes to the long ones");
    ok(/[.!?]$/.test(s.used.find(p => p.n === 2).t), "Study: a shortened page ends at the end of a sentence");
  }
  /* Fixes from the full review of the editor and the tools */
  {
    const sents = t => ES.pdeSentences(t).map(([a, b]) => t.slice(a, b).trim());
    ok(JSON.stringify(sents("Dr. Lee said no. Then we left at 9 a.m. We met J. R. Smith, Ph.D. in the U.S. Army.")) === JSON.stringify(["Dr. Lee said no.", "Then we left at 9 a.m.", "We met J. R. Smith, Ph.D. in the U.S. Army."]), "Read Aloud: titles, initials and “a.m.” don't cut a sentence short");
    ok(sents("See Fig. 3 and p. 12. It rose 7.4 percent, e.g. in May. \u201CReally?\u201D she asked.").length === 4 && sents("Smith et al. (2019) agree. Cats, dogs, etc. The rest is fine.").length === 3 && sents("No end here").length === 1, "nor do “Fig. 3”, “e.g.”, “et al.” or a decimal; “etc.” ends one when a new one follows");
    const kind = k => ES.pdeFillKind(k, {date: "D", id: "I", name: "Maria Elena Garcia", cls: "C"});
    ok(kind("first name") === "Maria" && kind("last name") === "Garcia" && kind("middle name") === "Elena" && kind("student name") === "Maria Elena Garcia" && kind("parent first name") === "" && kind("emergency contact last name") === "", "a form with the name in parts gets the right part in each, and nobody else's boxes are filled");
    const one = ES.pdeHeadLines({text: "Garcia", pos: "tr", num: "tr", fmt: "n"}, 2, 9), two = ES.pdeHeadLines({text: "Garcia", pos: "tl", num: "tr", fmt: "n"}, 2, 9);
    ok(one.length === 1 && one[0].text === "Garcia 2" && two.length === 2, "a header and page number in the same corner are one line (“Garcia 2”), not on top of each other");
    const wide = t => t.length * 0.5, long = {text: "x".repeat(200), pos: "tl"};
    ok(ES.pdeHeadSize({text: "Garcia", pos: "tr"}, [], 10, 612, wide) === 10 && ES.pdeHeadSize(long, [long], 10, 612, wide) * wide(long.text) <= 612 - 59, "a long header is made smaller so it stays on the page");
    // form answers have their own room: a long form doesn't use up the drawn edits, or lose them when it's kept
    const nf = new Function(fn + "; return normPdfEdits;")(), many = Array.from({length: 260}, (_, i) => ({id: "f" + i, k: "f", p: 1, name: "Box " + i, v: "x"})).concat([{id: "n1", k: "n", p: 1, o: [5, 5], fs: 11, t: "mine", c: "#000000", f: "h"}]);
    const keptN = nf(many, 200, 1000); ok(keptN.length === 261 && keptN.some(e => e.id === "n1"), "260 form answers and a text box are all kept: " + keptN.length);
    // PDF to Word: two columns are read one after the other, a heading is a heading, a word cut by a hyphen is whole again
    const col = (x, from) => Array.from({length: 12}, (_, k) => ({str: `${from} words ${k + 1} of this column go on here`, x, y: 640 - k * 14, w: 220, fs: 10})), title = {str: "Sleep Timing and Grades", x: 150, y: 720, w: 310, fs: 20};
    const twoCols = T.pdtParagraphs([[title, ...col(72, "left"), ...col(320, "right")].sort((a, b) => b.y - a.y || a.x - b.x)]), txt = twoCols.map(b => b.t || "").join(" ");
    ok(txt.lastIndexOf("left words 12") < txt.indexOf("right words 1 ") && /^(Title|Heading)/.test(twoCols[0].style || ""), "PDF to Word reads two columns one after the other, and keeps the title as one: " + (twoCols[0].style || "none"));
    // new words are written last in the file, and read where they are on the page (Compare, Read Aloud, Ask, Text View)
    const od = await L.PDFDocument.create(), op = od.addPage([612, 792]), of = await od.embedFont(L.StandardFonts.Helvetica), draw = (t, x, y) => op.drawText(t, {x, y, size: 11, font: of});
    ["Maria Garcia", "Professor Lee", "ENG 102"].forEach((t, k) => draw(t, 72, 700 - k * 24)); for (let k = 0; k < 6; k++) draw(`left ${k}`, 72, 600 - k * 16); for (let k = 0; k < 6; k++) draw(`right ${k}`, 320, 600 - k * 16);
    const ob = await od.save(), ot = await textOf(ob), it0 = s => ot.find(i => i.s === s), edit = (s, t, id, x) => Object.assign(region(it0(s), {t, id}), x);
    const oe = [edit("Maria Garcia", "Elena Garcia", "a"), edit("left 3", "LEFT three", "b"), edit("right 5", "RIGHT \u2713 \u0394", "c", {k: "t"}), {id: "d", k: "n", p: 1, o: [150, 652], fs: 11, f: "h", b: 0, i: 0, c: "#000000", t: "(added)", r: 0}];
    const oOut = (await E.pdeBake(L, ob, oe, {fonts: {}, images: {}, annots: []})).bytes, oDoc = await pdfjs.getDocument({data: oOut.slice(), disableFontFace: true, isEvalSupported: false, verbosity: 0}).promise, oPage = await oDoc.getPage(1);
    const plain = (await oPage.getTextContent()).items.map(i => i.str).filter(t => t.trim()).join("|"), placed = ES.pdeInPlace((await oPage.getTextContent({includeMarkedContent: true})).items).map(i => i.str).filter(t => t.trim()).join("|");
    ok(plain.indexOf("Elena") > plain.indexOf("right 4") && /^Elena Garcia\|Professor Lee\|ENG 102\|\(added\)\|left 0\|left 1\|left 2\|LEFT three\|left 4\|left 5\|right 0.*\|right 4\|RIGHT/.test(placed), "edited words are read where they are on the page, columns kept apart: " + placed);
    // two blank lines under one question are one answer's two lines
    const wd = await L.PDFDocument.create(), wp = wd.addPage([612, 792]), wf = await wd.embedFont(L.StandardFonts.Helvetica);
    wp.drawText("1. What gas is released?", {x: 72, y: 700, size: 12, font: wf}); [676, 652].forEach(y => wp.drawLine({start: {x: 72, y}, end: {x: 500, y}, thickness: 0.8}));
    const wb = await wd.save(), wi = (await textOf(wb)).map(i => ({str: i.s, o: [i.x, i.y], w: i.w, fs: i.fs, r: 0})), wl = await L.PDFDocument.load(wb), names2 = ES.pdeDetectFields(E.pdePage(L, wl, 1).content, wi).map(f => f.name);
    ok(names2.length === 2 && /gas is released/.test(names2[0]) && names2[1] === names2[0] + ", line 2", "Make Fillable names a second line after its question, not “Field 2”: " + names2.join(" / "));
  }
  /* Letters and signs the built-in fonts don't have, lists with several choices, locked copies, and files saved before edits were marked */
  {
    const fs = require("fs"), fk = require("../vendor/pdflib/fontkit.umd.min.js"), ttf = n => new Uint8Array(fs.readFileSync(path.join(__dirname, "..", "vendor", "pdffonts", `sb-${n}.ttf`)));
    const more = {h: ttf("sans"), t: ttf("serif"), s: ttf("symbols")}, opts = x => Object.assign({fontkit: fk, more, fonts: {}, images: {}, annots: []}, x), N = L.PDFName.of;
    const hex = s => { const out = new Set(); s.split(",").forEach(r => { const [a, b] = r.split("-").map(h => parseInt(h, 16)); for (let c = a; c <= (b || a); c++) out.add(c); }); return out; };
    const same = (a, set) => { const b = a.filter(c => c > 255 && c !== 0xFFFF); return b.length === set.size && b.every(c => set.has(c)); };
    ok(same(fk.create(more.h).characterSet, hex(ES.PDE_LETTERS)) && same(fk.create(more.t).characterSet, hex(ES.PDE_LETTERS)) && same(fk.create(more.s).characterSet, hex(ES.PDE_SIGNS)), "the lists of letters match the fonts in vendor/pdffonts");
    ok(!ES.pdeCantDraw("\u0141ukasz \u0394 \u2264 \u2713 \u042E\u043B\u0438\u044F Nguy\u1EC5n").length && ES.pdeCantDraw("a\u6F22\u{1F600}\u0645").length === 3, "Polish, Vietnamese, Greek, Cyrillic and math can be drawn; Chinese, Arabic and emoji still can't");
    ok([...ES.pdeNeeds([{k: "n", f: "h", t: "caf\u00E9 \u2019"}])].length === 0 && [...ES.pdeNeeds([{k: "t", f: "t", t: "\u0394 \u2713"}])].sort().join() === "s,t", "the extra fonts are only asked for when they're needed");
    // every letter of a cut-down font still has its shape (after one with an odd number of bytes, every other one was lost)
    const shapes = async bytes => { const d = await L.PDFDocument.load(bytes), out = {}; for (const [, o] of d.context.enumerateIndirectObjects()) { const ff = o instanceof L.PDFDict && o.lookup(N("FontFile2")); if (!ff) continue; const f = fk.create(Buffer.from(L.decodePDFRawStream(ff).decode())); let bare = 0; for (let g = 1; g < f.numGlyphs; g++) if (!f.getGlyph(g).path.commands.length) bare++; out[o.lookup(N("FontName")).decodeText()] = [f.numGlyphs - 1, bare]; } return out; };
    const d = await L.PDFDocument.create(); d.addPage([612, 792]).drawText("Page one", {x: 72, y: 740, size: 12}); const plain = await d.save(), said = "\u0141ukasz \u017B\u00F3\u0142\u0107, \u042E\u043B\u0438\u044F: \u0394 \u2264 5 \u2713 \u03B1\u03B2\u03B3\u03B4\u03B5";
    const box = (x, y) => Object.assign({k: "n", p: 1, o: [72, y], r: 0, fs: 14, f: "h", b: 0, i: 0, c: "#000000", t: said}, x);
    const r = await E.pdeBake(L, plain, [box({}, 600), box({f: "t", b: 1}, 560), box({f: "t", i: 1}, 520)], opts()), txt = (await textOf(r.bytes)).map(i => i.s).join(""), sh = await shapes(r.bytes);
    ok(r.report.qmarks === 0 && txt.replace(/ /g, "").split(said.replace(/ /g, "")).length === 4, "names and signs in a text box are written as they were typed, in bold and italics too: " + txt);
    ok(Object.keys(sh).length === 3 && Object.values(sh).every(v => v[1] === 0 && v[0] > 1), "and each letter keeps its shape in the file: " + JSON.stringify(sh));
    ok((await E.pdeBake(L, plain, [box({}, 600)])).report.qmarks > 5, "without those fonts a letter that can't be drawn is counted, as before");
    const own = await E.pdeBake(L, plain, [{k: "n", p: 1, o: [72, 600], r: 0, fs: 14, f: "h", t: "Plain words"}], opts()); ok(!Object.keys(await shapes(own.bytes)).length, "a PDF that doesn't need them doesn't get them");
    const hw = await E.pdeBake(L, plain, [{k: "h", p: 1, text: "\u0141ukasz", pos: "tr", num: "none", fs: 10}, {k: "m", p: 1, text: "\u0427\u0415\u0420\u041D\u041E\u0412\u0418\u041A", fs: 60}, {k: "k", p: 1, o: [300, 300], w: 120, h: 40, r: 0, t: "\u0413\u041E\u0422\u041E\u0412\u041E", c: "#c0262d"}], opts()), hT = (await textOf(hw.bytes)).map(i => i.s).join("|");
    ok(/\u0141\|?ukasz/.test(hT) && /\u0427\u0415\u0420\u041D\u041E\u0412\u0418\u041A/.test(hT) && hw.report.qmarks === 0, "headers and watermarks have them too: " + hT);
    // recognized text
    const od = await L.PDFDocument.create(); od.addPage([612, 792]); od.registerFontkit(ES.pdeFontkit(fk)); const hv = await od.embedFont("Helvetica"), K = ES.pdeKit(L, {h: await od.embedFont(more.h, {subset: true})}, () => {});
    await E.pdeOcrLayer(L, od, 1, [{t: "Zażółć gęślą jaźń", o: [72, 700], r: 0, w: 200, h: 14}], hv, K); ok((await textOf(await od.save())).map(i => i.s).join("").replace(/ /g, "") === "Zażółćgęśląjaźń", "recognized text in another language can be searched");

    // a form: an answer with signs in it, a list with two choices, and a locked copy
    const fd = await L.PDFDocument.create(), fp = fd.addPage([612, 792]), fm = fd.getForm(), ans = fm.createTextField("ans"), ls = fm.createOptionList("pick"); ans.addToPage(fp, {x: 72, y: 600, width: 300, height: 20});
    ls.setOptions(["Cells", "Energy", "Genes", "Plants"]); ls.enableMultiselect(); ls.addToPage(fp, {x: 72, y: 450, width: 120, height: 80});
    ls.acroField.dict.set(N("Opt"), fd.context.obj(["c", "e", "g", "p"].map((c, i) => [L.PDFString.of(c), L.PDFString.of(["Cells", "Energy", "Genes", "Plants"][i])])));
    ls.acroField.setDefaultAppearance("/Helv 0 Tf 0 g"); ls.acroField.getWidgets().forEach(w => w.dict.delete(N("DA"))); const form = await fd.save({updateFieldAppearances: false});
    const fe = [{k: "f", name: "ans", v: "x \u2248 5, \u0141\u00F3d\u017A \u2713"}, {k: "f", name: "pick", v: "e", vs: ["e", "p"]}], f1 = await E.pdeBake(L, form, fe, opts()), g = (await L.PDFDocument.load(f1.bytes)).getForm();
    const V = g.getField("pick").acroField.dict.lookup(N("V")); ok(V instanceof L.PDFArray && V.asArray().map(v => v.decodeText()).join() === "e,p" && f1.report.fields === 2, "a list keeps every choice picked, by its value in the file");
    ok(g.getTextField("ans").getText() === fe[0].v && !f1.report.needApp && !g.acroForm.dict.get(N("NeedAppearances")), "an answer with \u2248 and \u0141 in it is drawn in the file itself");
    const f2 = await E.pdeBake(L, form, fe, opts({flatten: true})), f2T = (await textOf(f2.bytes)), lk = await L.PDFDocument.load(f2.bytes), gone = [];
    lk.getPages().forEach(pg => { const an = pg.node.Annots(); if (an) an.asArray().forEach(v => { if (v instanceof L.PDFRef && !lk.context.lookup(v)) gone.push(v.toString()); }); });
    ok(f2T.some(i => i.s.replace(/ /g, "") === fe[0].v.replace(/ /g, "")) && f2T.filter(i => /Energy|Plants/.test(i.s)).every(i => Math.round(i.fs) === 11), "a locked copy shows the same answer, and a list at a normal size");
    ok(!gone.length, "a locked copy doesn't point to fields that are no longer in it" + gone.join());

    // saved before edits were marked (the same file without the marks)
    const unmark = async b => { const x = await L.PDFDocument.load(b, {updateMetadata: false}); for (const [ref, o] of x.context.enumerateIndirectObjects()) { if (!(o instanceof L.PDFRawStream) || o.dict.get(N("Subtype")) || o.dict.get(N("Type")) || o.dict.get(N("Length1"))) continue; let t; try { t = dec(L.decodePDFRawStream(o).decode()); } catch (e) { continue; } if (/SBEdit BMC/.test(t)) x.context.assign(ref, x.context.flateStream(enc(t.replace(/\/SBEdit BMC\n/g, "").replace(/\nEMC(?=\n|$)/g, "")))); } return x.save({useObjectStreams: false}); };
    const two = await L.PDFDocument.create(), tf = await two.embedFont("Helvetica"), tp = two.addPage([612, 792]); tp.drawText("A Title Across", {x: 200, y: 740, size: 18, font: tf});
    for (const x of [60, 330]) for (let i = 0; i < 9; i++) tp.drawText(`${x === 60 ? "left" : "right"} line ${i}`, {x, y: 700 - i * 16, size: 12, font: tf}); tp.drawText("Page 1", {x: 290, y: 40, size: 10, font: tf}); const tb = await two.save();
    const was = (x, y, w, t, size) => ({k: "t", p: 1, o: [x, y], r: 0, w, y0: -2.6, y1: 10.8, fs: size || 12, f: "h", b: 0, i: 0, c: "#000000", bg: "#ffffff", keep: false, t}), wL = tf.widthOfTextAtSize("right line 0", 12);
    const read = async (b, mark) => { const doc = await pdfjs.getDocument({data: b.slice(), disableFontFace: true, isEvalSupported: false, verbosity: 0}).promise, pg = await doc.getPage(1); return (mark === false ? await pg.getTextContent() : await ES.pdeTextOf(pg, doc)).items.map(i => i.str).filter(t => t.trim()).join("|"); };
    const old = async es => unmark((await E.pdeBake(L, tb, es, opts())).bytes), o1 = await old([was(330, 620, wL, "RIGHT 5"), was(60, 700, wL, "LEFT 0"), was(60, 572, wL, "LEFT 8")]), got = await read(o1);
    ok(/Page 1\|RIGHT 5\|LEFT 0\|LEFT 8$/.test(await read(o1, false)) && /^A Title Across\|LEFT 0\|left line 1\|.*left line 7\|LEFT 8\|right line 0\|.*right line 4\|RIGHT 5\|right line 6\|.*Page 1$/.test(got), "lines edited in a file saved before this are read where they are: " + got);
    ok(/^A New Title\|left line 0/.test(await read(await old([was(200, 740, 130, "A New Title", 18)]))), "an edited title too");
    ok(/Page 1\|my own note$/.test(await read(await old([{k: "n", p: 1, o: [420, 200], r: 0, fs: 12, f: "h", t: "my own note"}]))) && await read(tb) === await read(tb, false), "a note put in an empty part of the page, and pages nobody edited, are left as they are");
  }

  /* What was taken out is out of the file, not just off the page: every object and every stream of the saved file is read for it */
  {
    const N = L.PDFName.of, opts = x => Object.assign({fonts: {}, images: {}, annots: []}, x);
    const inside = async (bytes, words) => {
      const d = await L.PDFDocument.load(bytes, {updateMetadata: false}); let all = "";
      for (const [, o] of d.context.enumerateIndirectObjects()) {
        all += o.toString() + "\n"; const walk = v => { if (v instanceof L.PDFString || v instanceof L.PDFHexString) all += v.decodeText() + "\n"; else if (v instanceof L.PDFDict) v.values().forEach(walk); else if (v instanceof L.PDFArray) v.asArray().forEach(walk); else if (v && v.dict instanceof L.PDFDict) walk(v.dict); }; walk(o);
        if (o instanceof L.PDFRawStream) { let b = o.contents; try { b = L.decodePDFRawStream(o).decode(); } catch (e) {} const t = dec(b); all += t + "\n" + t.replace(/<([0-9a-fA-F\s]+)>/g, (m, h) => dec(Buffer.from(h.replace(/\s/g, ""), "hex"))) + "\n"; }
      }
      return words.filter(w => all.includes(w));
    };
    const raw = pdf("BT /F1 12 Tf 72 700 Td (Student 20417733) Tj 0 -40 Td (Grade was C minus) Tj 0 -40 Td (Everything else) Tj ET", {page: " /Thumb 7 0 R", objs: ["<< /Length 11 >>\nstream\nold-picture\nendstream"]}), it = await textOf(raw), at = w => it.find(i => i.s.includes(w));
    const es = () => [{k: "w", p: 1, o: [at("Student").x - 1, at("Student").y - 3], r: 0, w: at("Student").w + 2, h: 15, bg: "#ffffff"}, region(at("Grade"), {t: "Grade was B"})];
    ok((await inside(raw, ["20417733", "C minus", "old-picture"])).length === 3, "the check finds what's in a file before it's edited");
    const a = await E.pdeBake(L, raw, es(), opts()), left = await inside(a.bytes, ["20417733", "C minus", "old-picture"]);
    ok(!left.length && a.report.swept && !a.report.left && (await inside(a.bytes, ["Everything else"])).length === 1, "White-Out and Edit Text: the words are gone from the saved file, and the page's old thumbnail with them: " + left.join());
    ok(!(await inside((await E.pdeBake(L, raw, es(), opts({flatten: true, compress: true}))).bytes, ["20417733", "C minus"])).length, "and from a locked, smaller copy");
    ok(!(await L.PDFDocument.load(a.bytes)).catalog.get(N("AcroForm")), "a PDF with no form isn't given one");

    // words in groups (a letterhead two pages share, and a group in a group), with one list of resources for the whole file
    const d = await L.PDFDocument.create(), X = d.context, font = X.register(X.obj({Type: "Font", Subtype: "Type1", BaseFont: "Helvetica", Encoding: "WinAnsiEncoding"}));
    const grp = (t, more, m) => { const s = X.stream(t, Object.assign({Type: "XObject", Subtype: "Form", BBox: [0, 0, 612, 792], Resources: Object.assign({Font: {F9: font}}, more || {})}, m ? {Matrix: m} : {})); return X.register(s); };
    const head = grp("BT /F9 12 Tf 72 740 Td (Shared SECRET-A) Tj ET"), inner = grp("BT /F9 12 Tf 0 0 Td (Inner SECRET-B) Tj ET", null, [1, 0, 0, 1, 72, 600]), outer = grp("q 1 0 0 1 0 -20 cm /In Do Q BT /F9 12 Tf 72 500 Td (Outer stays) Tj ET", {XObject: {In: inner}});
    const res = X.register(X.obj({Font: {F1: font}, XObject: {Hd: head, Ou: outer}}));
    for (const t of ["/Hd Do /Ou Do", "/Hd Do", ""]) { const pg = d.addPage([612, 792]); pg.node.set(N("Resources"), res); pg.node.set(N("Contents"), X.register(X.stream(t + " BT /F1 12 Tf 72 400 Td (Body) Tj ET"))); }
    const gb = await d.save({useObjectStreams: false}), gi = await textOf(gb), g = w => gi.find(i => i.s.includes(w)), hide = (w, p) => ({k: "w", p, o: [g(w).x - 1, g(w).y - 3], r: 0, w: g(w).w + 2, h: 15, bg: "#ffffff"});
    const g1 = await E.pdeBake(L, gb, [hide("SECRET-B", 1), region(g("SECRET-A"), {t: "New head"})], opts()), t1 = (await textOf(g1.bytes)).map(i => i.s).join("|");
    ok(g1.report.covered === 0 && g1.report.kept === 1 && /New head/.test(t1) && /Outer stays/.test(t1) && !/SECRET/.test(t1), "words in a group are edited in the group's own font, and what's beside them stays: " + t1);
    ok((await inside(g1.bytes, ["SECRET-A", "SECRET-B"])).join() === "SECRET-A", "a group another page also draws is left alone there, and nothing is left of the one only this page drew");
    const g2 = await E.pdeBake(L, gb, [hide("SECRET-B", 1), hide("SECRET-A", 1), hide("SECRET-A", 2)], opts()); ok(!(await inside(g2.bytes, ["SECRET-A", "SECRET-B"])).length && (await L.PDFDocument.load(g2.bytes)).getPageCount() === 3, "taken out on both pages, it's gone");

    // a tagged PDF has its words a second time, for copying and screen readers; its bookmarks and attachments aren't touched
    const q = await L.PDFDocument.create(), Q = q.context, qf = Q.register(Q.obj({Type: "Font", Subtype: "Type1", BaseFont: "Helvetica"})), qp = q.addPage([612, 792]); await q.attach(Buffer.from("attached words"), "data.txt");
    const list = Q.register(Q.obj({MCID: 1, ActualText: L.PDFString.of("SECRET-D list")})); qp.node.set(N("Resources"), Q.obj({Font: {F1: qf}, Properties: {MC1: list}})); qp.node.set(N("StructParents"), Q.obj(0));
    qp.node.set(N("Contents"), Q.register(Q.stream("/Span <</MCID 0 /ActualText (SECRET-C twice)>> BDC BT /F1 12 Tf 72 680 Td (SECRET-C twice) Tj ET EMC /P /MC1 BDC BT /F1 12 Tf 72 660 Td (SECRET-D list) Tj ET EMC /P <</MCID 2 /ActualText (Kept words)>> BDC BT /F1 12 Tf 72 640 Td (Kept words) Tj ET EMC")));
    const root = Q.register(Q.obj({Type: "StructTreeRoot"})), kids = ["SECRET-C twice", "SECRET-D list", "Kept words"].map((t, i) => Q.register(Q.obj({Type: "StructElem", S: "P", P: root, Pg: qp.ref, K: i, ActualText: L.PDFString.of(t)}))); Q.lookup(root).set(N("K"), Q.obj(kids)); Q.lookup(root).set(N("ParentTree"), Q.obj({Nums: [0, kids]})); q.catalog.set(N("StructTreeRoot"), root);
    q.catalog.set(N("Outlines"), Q.register(Q.obj({Type: "Outlines", Count: 0})));
    const qb = await q.save({useObjectStreams: false}), qi = await textOf(qb), qh = w => { const i = qi.find(z => z.s.includes(w)); return {k: "w", p: 1, o: [i.x - 1, i.y - 3], r: 0, w: i.w + 2, h: 15, bg: "#ffffff"}; };
    const q1 = await E.pdeBake(L, qb, [qh("SECRET-C"), qh("SECRET-D")], opts()), qd = await L.PDFDocument.load(q1.bytes); ok(!(await inside(q1.bytes, ["SECRET-C", "SECRET-D"])).length && (await inside(q1.bytes, ["Kept words", "attached words"])).length === 2, "the second copy of the words in a tagged PDF goes too, and nobody else's");
    ok(["StructTreeRoot", "Outlines", "Names"].every(k => qd.catalog.get(N(k))), "its tags, bookmarks and attachment are still there");
    // letters in a font whose codes can't be read: covered, and the report says they're still inside
    const odd = pdf("BT /F3 12 Tf 72 700 Td <00410042> Tj ET"), od = await L.PDFDocument.load(odd); od.getPage(0).node.Resources().lookup(N("Font")).set(N("F3"), od.context.obj({Type: "Font", Subtype: "Type0", BaseFont: "Odd", Encoding: "UniJIS-UCS2-H", DescendantFonts: [{Type: "Font", Subtype: "CIDFontType0", BaseFont: "Odd", DW: 1000, CIDSystemInfo: {Registry: L.PDFString.of("Adobe"), Ordering: L.PDFString.of("Japan1"), Supplement: 2}}]}));
    const o1 = await E.pdeBake(L, await od.save(), [{k: "w", p: 1, o: [70, 695], r: 0, w: 60, h: 20, bg: "#ffffff"}], opts()); ok(o1.report.left === 2, "letters that can't be taken out are counted, so saving can say so");
  }
  {
    // a table's top edge isn't a blank line; the empty cells under it still are, and so is a plain line
    const line = (x0, y0, x1, y1) => `${x0} ${y0} m ${x1} ${y1} l S`, t0 = [[500, 72], [470, 72], [440, 72]].map(([y, x]) => line(x, y, x + 300, y)).concat([72, 222, 372].map(x => line(x, 440, x, 500)), line(72, 300, 300, 300)).join("\n");
    const split = t0.replace("72 500 m 372 500 l S", line(72, 500, 222, 500) + "\n" + line(222, 500, 372, 500)).replace("72 470 m 372 470 l S", line(72, 470, 222, 470) + "\n" + line(222, 470, 372, 470)).replace("72 440 m 372 440 l S", line(72, 440, 222, 440) + "\n" + line(222, 440, 372, 440));
    const it = (str, x, y) => ({str, o: [x, y], w: str.length * 6, fs: 12, r: 0}), got = ES.pdeDetectFields(Buffer.from(split, "latin1"), [it("Sign", 78, 480), it("Value", 228, 480), it("Pulse", 78, 450)]);
    ok(got.length === 2 && got[0].x === 222 && got[0].y === 441 && got[1].y === 301, "no field above a table, one in its empty cell, one on a blank line: " + JSON.stringify(got.map(f => [f.x, f.y])));
    // answer lines closer together than a field is tall: each one still gets its field, up to the line above
    const close = ES.pdeDetectFields(Buffer.from([628, 612, 596, 580].map(y => line(72, y, 540, y)).join("\n"), "latin1"), [it("1. Where does it take place?", 72, 650)]);
    ok(close.length === 4 && close.every(f => f.h >= 12) && close.every((f, i) => !i || f.y + f.h < close[i - 1].y), "four lines 16 points apart are four fields that don't touch: " + JSON.stringify(close.map(f => [f.y, f.h])));
  }
  {
    // a font whose letters are numbered in turn (LibreOffice): code 32 is its "I", not a space, so justifying doesn't pull "It" apart
    const d = await L.PDFDocument.create(), pg = d.addPage([612, 792]), N = L.PDFName.of, abc = ["space", ..."abcdefghijklmnopqrstuvwxyz".split(""), "T", "period", "N", "A", "S", "I"].map((g, k) => [g, k < 31 ? k + 1 : 32]);
    const code = new Map(abc.map(([g, c]) => [g === "space" ? " " : g === "period" ? "." : g, c])), uni = abc.map(([g, c]) => `<${c.toString(16).padStart(2, "0")}> <${(g === "space" ? " " : g === "period" ? "." : g).charCodeAt(0).toString(16).padStart(4, "0")}>`);
    const font = d.context.obj({Type: "Font", Subtype: "Type1", BaseFont: "Helvetica", FirstChar: 1, LastChar: 32, Widths: Array(32).fill(500)});
    font.set(N("Encoding"), d.context.obj({Type: "Encoding", Differences: [1, ...abc.map(([g]) => N(g))]})); font.set(N("ToUnicode"), d.context.register(d.context.flateStream(`begincmap 1 begincodespacerange <00> <FF> endcodespacerange ${uni.length} beginbfchar ${uni.join("\n")} endbfchar endcmap`)));
    const hex = t => "<" + [...t].map(c => code.get(c).toString(16).padStart(2, "0")).join("") + ">", L1 = "This is so. It begins at home and", L2 = "it goes on.";
    pg.node.set(N("Resources"), d.context.obj({Font: {F1: d.context.register(font)}})); pg.node.set(N("Contents"), d.context.register(d.context.flateStream(`BT /F1 12 Tf 72 700 Td ${hex(L1)} Tj 0 -15 Td ${hex(L2)} Tj ET`)));
    const ln = (t, y) => ({o: [72, y], w: t.length * 6, y0: -2.6, y1: 10.8, old: t}), W = L1.length * 6 + 20, t = "This is so. It begins at a home and it goes on.";
    const r = await E.pdeBake(L, await d.save(), [{id: "i", p: 1, k: "p", o: [72, 700], r: 0, lines: [ln(L1, 700), ln(L2, 685)], W, lh: 15, al: "j", fs: 12, s0: 12, f: "h", b: 0, i: 0, c: "#000000", bg: "#ffffff", old: L1 + " " + L2, t}], {fonts: {}, images: {}, annots: []});
    const ops = dec(E.pdePage(L, await L.PDFDocument.load(r.bytes), 1).content), edit = ops.slice(ops.indexOf("/SBEdit")), I = "2015"; // "I" then "t"
    ok(/\] TJ/.test(edit) && / -?[\d.]+ </.test(edit) && edit.replace(/[<>]/g, "").includes(I), "a justified line keeps “It” together when code 32 is a letter: " + (/\[<.*?TJ/.exec(edit) || [""])[0].slice(0, 90));
  }
  /* Which lines are one paragraph */
  {
    const doc = await L.PDFDocument.create(), times = await doc.embedFont("Times-Roman"), wide = (t, fs) => times.widthOfTextAtSize(t, fs), width = (f, t) => wide(t, 100), view = [0, 0, 612, 792];
    const it = (t, x, y, o) => Object.assign({str: t, o: [x, y], r: 0, w: wide(t, 12), fs: 12, y0: -2.6, y1: 10.8, fn: "g1", f: "t", b: 0, i: 0, cf: "serif"}, o);
    // text wrapped to a width, as a word processor does it: each line a piece
    const flow = (t, x, y, W, o) => { o = Object.assign({lead: 24, ind: 0, fs: 12}, o); const out = []; let cur = "", k = 0; const put = last => { const x0 = x + (k ? 0 : o.ind), w = o.just && !last ? W - (k ? 0 : o.ind) : wide(cur, o.fs); out.push(it(cur, x0, y - k * o.lead, {w, fs: o.fs})); k++; };
      for (const w of t.split(" ")) { const nx = cur ? cur + " " + w : w; if (cur && wide(nx, o.fs) > W - (k ? 0 : o.ind)) { put(false); cur = w; } else cur = nx; } put(true); return out; };
    const at = (items, q) => { const i = items.find(x => x.str.includes(q)), p = E2.pdeParaAt(items, i.o, {view, width}); return p; };
    const A = "It is worth noticing that nobody in the scene speaks for almost a full page. The silence isn\u2019t empty, however, because the narrator fills it with small, precise details about the light. When Marlow describes the water as \u201ca mighty big river,\u201d he is already admitting how small his own plans have become.", B = "Critics have often read this passage as simple nostalgia, but the rhythm of the sentence suggests something less comfortable. Few of them say why, and the ones who do disagree with each other.";
    const a = flow(A, 72, 600, 464, {ind: 36}), b = flow(B, 72, 600 - a.length * 24, 464, {ind: 36}), head = ["Maria Garcia", "Professor Lee", "ENG 102"].map((t, k) => it(t, 72, 720 - k * 24)), essay = [...head, ...a, ...b];
    ok(a.some(l => /\.$/.test(l.str) && l !== a[a.length - 1]) && essay.filter(l => a.includes(l)).every(l => at(essay, l.str).t === A), "a paragraph goes on past a line that happens to end with a period a little short of the edge");
    ok(b.every(l => at(essay, l.str).t === B) && at(essay, B.slice(0, 12)).ind === 36, "the next one, from any of its lines, with its first line's indent");
    ok(head.every(h => at(essay, h.str) === null), "a name, a teacher and a class on lines of their own stay three lines");
    const two = flow("The silence is not empty at all, because the narrator fills it with small and precise details about the light and the water.", 72, 300, 468); ok(two.length === 2 && at([...a, ...two], "The silence is not").al === "l", "two lines of left-aligned text aren't taken for justified");
    const jj = flow(A, 72, 600, 468, {just: 1}), j2 = flow("The silence is not empty at all, because the narrator fills it with small and precise details about the light and the water.", 72, 400, 468, {just: 1}); ok(at([...jj, ...j2], "The silence is not").al === "j" && at(jj, "It is worth").al === "j", "two lines of a justified page are");
    // two justified columns a letter's width apart, their lines at the same heights
    const c1 = flow(A, 72, 700, 229, {just: 1, lead: 12, fs: 10}), c2 = flow(B + " " + A, 311, 700, 229, {just: 1, lead: 12, fs: 10}), cols = [...c1, ...c2].map(x => Object.assign(x, {y0: -2.2, y1: 9}));
    ok(c1.every(l => at(cols, l.str).t === A) && at(cols, c2[3].str).t === B + " " + A, "the next column of a paper, right beside it, isn't mixed in");
    const joined = E.pdeJoinRuns(cols.flatMap(l => { const w = l.str.split(" "), h = Math.ceil(w.length / 2), t1 = w.slice(0, h).join(" ") + " "; return [Object.assign({}, l, {str: t1, w: l.w / 2}), Object.assign({}, l, {str: w.slice(h).join(" "), o: [l.o[0] + l.w / 2, l.o[1]], w: l.w / 2})]; }));
    ok(joined.length === cols.length && !joined.some(l => l.w > 230), "nor are two columns' lines joined into one piece of text");
    // a table: a column of numbers, a column of wrapped cells
    const tbl = [["12.6", "Costs of production in", "the short run"], ["12.4", "Elasticity"], ["3.9", "Consumer choice and", "curves of every kind"], ["8.1", "Monopoly"]]; let y = 500; const cells = []; tbl.forEach(r => { cells.push(it(r[0], 100, y)); r.slice(1).forEach((t, k) => cells.push(it(t, 200, y - k * 13.8))); y -= (r.length - 1) * 13.8; });
    ok(["12.6", "12.4", "3.9", "Elasticity", "Monopoly"].every(q => at(cells, q) === null) && at(cells, "Costs of").t === "Costs of production in the short run", "a table's cells stay apart, and a wrapped cell is one text");
    const list = [...flow("1. Weigh the sample twice and write both of the numbers down in the table on the back of this sheet, in grams.", 72, 500, 468, {lead: 14}), ...flow("2. Add the buffer and wait for ten minutes until it is clear, then close the lid and turn the tube over three times.", 72, 472, 468, {lead: 14})];
    ok(at(list, "1. Weigh").lines.length === 2 && at(list, "2. Add").lines.length === 2, "each item of a numbered list is its own paragraph");
    const wc = ["Cameron, Ardis. Radicals of the Worst Sort: Laboring Women in Lawrence, Massachusetts, 1860-1912. University of Illinois Press, 1993.", "Cole, Donald B. Immigrant City: Lawrence, Massachusetts, 1845-1921. University of North Carolina Press, 1963, first edition."]; let wy = 500; const cited = wc.flatMap(t => { const f = flow(t, 108, wy, 432, {ind: -36}); wy -= f.length * 24; return f; });
    ok(wc.every(t => at(cited, t.slice(0, 14)).t === t && at(cited, t.slice(0, 14)).ind === -36), "works-cited entries keep to themselves, with their hanging indent");
    const wk = [it("Week 1: Cells and membranes. Read chapter one.", 72, 600), it("Week 2: Energy and enzymes. Hall B lab.", 72, 570), ...flow("Safety comes first in every lab session this term. Students must wear goggles and closed shoes at all times.", 72, 500, 250, {lead: 14})];
    ok(at(wk, "Week 1") === null && at(wk, "Safety").lines.length === 3, "two short lines spaced apart aren't a paragraph");
  }
  /* Find: a page's text in one piece */
  {
    const it = (str, x, y, w, o) => Object.assign({str, o: [x, y], r: 0, w, fs: 12}, o), F = (items, q, o) => { const st = E3.pdeStream(items); return E3.pdeFindIn(st.t, q, o).map(([a, b]) => st.t.slice(a, b)); };
    const pg = [it("Students must wear ", 72, 700, 100), it("goggles", 172, 700, 40, {b: 1}), it(" and closed", 212, 700, 60), it("shoes at all times. The experi-", 72, 686, 170), it("ment ends at noon.", 72, 672, 100), it("A well-", 72, 640, 40), it("known caf\u00e9 (est. 1990) says \u201chello\u201d", 72, 626, 200)];
    ok(F(pg, "wear goggles and").length === 1 && F(pg, "closed shoes").length === 1, "a phrase with a bold word in it, and one over the end of a line, are found");
    ok(F(pg, "experiment").length === 1 && F(pg, "well-known").length === 1, "a word broken by a hyphen at the end of a line is found, and one written with a hyphen");
    ok(F(pg, "cafe").length === 1 && F(pg, "Caf\u00e9").length === 1 && F(pg, "cafe", {mc: 1}).length === 0 && F(pg, '"hello"').length === 1, "accents and curly quotes don't have to be typed");
    ok(F(pg, "at", {ww: 1}).length === 2 && F(pg, "no", {ww: 1}).length === 0 && F(pg, "no").length === 2, "whole words only");
    ok(F(pg, "(est. 1990)").length === 1 && F(pg, ".*").length === 0 && F(pg, "  ").length === 0 && F(pg, "Students", {mc: 1}).length === 1 && F(pg, "students", {mc: 1}).length === 0, "signs are only signs; spaces alone find nothing; Match case");
    ok(E3.pdeStream([it("Total", 72, 700, 30), it("$40", 400, 700, 20)]).t === "Total $40", "words far apart on a line have a space between them");
  }
  /* Bookmarks: every level, where on the page, links and looks; page numbers from any number; what changed between versions */
  {
    const d = await L.PDFDocument.create(); for (let k = 0; k < 4; k++) d.addPage([612, 792]);
    const rows = [{t: "Part One", p: 1, lv: 0, b: 1, c: [200, 0, 0], open: 1}, {t: "Chapter 1", p: 2, lv: 1, d: ["XYZ", 72, 500, null]}, {t: "1.1 Aims", p: 2, lv: 2}, {t: "Deep", p: 3, lv: 3}, {t: "Sources", p: 0, lv: 0}, {t: "Web", p: 0, lv: 0, u: "https://a.b/c(d)"}];
    const tree = E4.pdeTocTree(rows); assert.deepStrictEqual(E4.pdeTocRows(tree), rows); ok(true, "contents as rows and back again, unchanged");
    const kept = norm([{id: "o9", k: "o", p: 1, items: tree}], 10)[0].items; E4.pdeOutline(L, d, kept); const o = await (await pdfjs.getDocument({data: await d.save(), verbosity: 0}).promise).getOutline();
    const deep = o[0].items[0].items[0].items[0]; ok(o.length === 3 && deep.title === "Deep" && o[0].bold && o[0].color[0] === 200 && o[0].count > 0, "four levels are saved, with bold, color and which are open");
    ok(o[0].items[0].dest[1].name === "XYZ" && o[0].items[0].dest[3] === 500 && o[1].dest === null && o[2].url === "https://a.b/c%28d%29", "and where on the page they go, one that goes nowhere, and a web address: " + o[2].url);
    const h = {text: "", num: "br", fmt: "pnn", start: 0}; ok(ES.pdeHeadLines(h, 2, 5)[0].text === "Page 1 of 4" && ES.pdeHeadLines({num: "br", fmt: "n"}, 2, 5)[0].text === "2" && norm([{id: "h9", k: "h", p: 1, num: "br", fmt: "n", start: 12}], 10)[0].start === 12, "page numbers can start at another number");
    const lines = t => t.match(/.{1,60}(\s|$)/g).map(x => x.trim()), text = "The river moved through the city by a system nobody had designed. Wages had risen that year, and the mills ran at night. Nobody in the town spoke of it until spring, when the first letters came. They were short and plain, and each asked for the same thing.".split(" ");
    const pages = (w, per, head) => { const out = []; for (let k = 0; k < w.length; k += per) out.push([`${head} ${out.length + 1}`, ...lines(w.slice(k, k + per).join(" "))]); return out; }, show = H => JSON.stringify(H.map(x => [x.n, x.na, x.old.join(" "), x.nw.join(" "), x.page || "", !!x.head]));
    const v1 = pages(text, 12, "Garcia"), w2 = text.slice(); w2.splice(11, 1, "planned", "at", "all."); const c1 = E4.pdeCompareText(v1, pages(w2, 12, "Garcia"));
    ok(c1.length === 1 && c1[0].old.join(" ") === "designed." && c1[0].nw.join(" ") === "planned at all.", "words that only moved to the next page aren't changes: " + show(c1));
    const c2 = E4.pdeCompareText(v1, [v1[0], ["Garcia 2", "A whole new page about something else entirely, added here."], ...v1.slice(1)]); ok(c2.length === 1 && c2[0].page === "+" && c2[0].pages.join() === "2", "a page added is one change: " + show(c2));
    const c3 = E4.pdeCompareText(v1, [v1[0], ...v1.slice(2)]); ok(c3.length === 1 && c3[0].page === "-" && c3[0].pages.join() === "2", "and a page taken out: " + show(c3));
    const c4 = E4.pdeCompareText(v1, pages(text, 12, "Maria Garcia")); ok(c4.length === 1 && c4[0].head && c4[0].old.join(" ") === "Garcia 1" && c4[0].nw.join(" ") === "Maria Garcia 1", "a changed header is said once: " + show(c4));
    ok(E4.pdeCompareText(v1, v1).length === 0 && E4.pdeCompareText([[]], [[]]).length === 0, "the same text has no changes");
    const big = Array.from({length: 40000}, (_, k) => "w" + (k * 7919 % 9973)), bp = w => { const o = []; for (let k = 0; k < w.length; k += 400) o.push([w.slice(k, k + 400).join(" ")]); return o; }, t0 = Date.now(), big2 = big.slice(); for (let k = 50; k < 40000; k += 400) big2.splice(k, 1, "x" + k, "y"); const c5 = E4.pdeCompareText(bp(big), bp(big2)), ms = Date.now() - t0;
    ok(c5.length === 100 && ms < 4000, `${c5.length} changes in a 100-page paper are found, in ${ms} ms`);
    const same3 = one => [1, 2, 3].map(p => Array.from({length: 6}, (_, i) => p === 1 && !i && one || `The big river is on line ${i + 1} of page ${p}.`)), c6 = E4.pdeCompareText(same3(), same3("The $& costs $5 on line 1 of page 1."));
    ok(c6.length === 1 && c6[0].old.join(" ") === "big river is" && c6[0].nw.join(" ") === "$& costs $5", "one page's first line changed, on pages whose lines are all alike, is one change with both sides: " + JSON.stringify(c6.map(c => [c.old.join(" "), c.nw.join(" ")])));
  }
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
