// node tests/pdf-redact.test.js
// The redaction engine (module 99-pdf-redact, loaded when first used): finding, taking out, and the check afterwards, with no browser
const assert = require("assert"), path = require("path"), fs = require("fs");
const {make, dump, pixels, L} = require("./redact-pdf"), {read} = require("./pdf-kit"), N = L.PDFName.of;
const src = require("../scripts/app-files").source();
const block = (a, b, names) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, "markers " + a); return new Function(src.slice(i + a.length, j) + `; return {${names}};`)(); };
const E = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeMul, pdeInv, pdeFmt, pdeLex, pdeTok, pdePage, pdeStripPage, pdeUntag, pdeSweep, pdeTouch, pdeLocal, pdeStamp, pdeFont");
const K = {mul: E.pdeMul, inv: E.pdeInv, fmt: E.pdeFmt, lex: E.pdeLex, tok: E.pdeTok, page: E.pdePage, strip: E.pdeStripPage, untag: E.pdeUntag, sweep: E.pdeSweep, touch: E.pdeTouch, local: E.pdeLocal, stamp: E.pdeStamp};
const window = {}; new Function("window", fs.readFileSync(path.join(__dirname, "..", "bundle", "pdfplus.js"), "utf8"))(window); const X = window.SBPDFX;
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

(async () => {
  const pdfjs = await import(path.join(__dirname, "..", "node_modules/pdfjs-dist/legacy/build/pdf.mjs")), open = b => pdfjs.getDocument({data: Uint8Array.from(b), disableFontFace: true, isEvalSupported: false, verbosity: 0}).promise;
  const look = async (doc, p) => { const pg = await doc.getPage(p), ol = await pg.getOperatorList({annotationMode: 0}), fonts = {}; for (const f of new Set(ol.fnArray.map((o, k) => o === pdfjs.OPS.setFont ? ol.argsArray[k][0] : "").filter(Boolean))) await new Promise(r => pg.commonObjs.get(f, v => { fonts[f] = v; r(); })); const letters = X.letters(ol, pdfjs.OPS, f => fonts[f]); return {letters, lines: X.lines(letters)}; };
  const tools = {pixels: async j => j.stencil ? {w: j.W, h: j.H, bits: 1, bytes: new Uint8Array(Math.ceil(j.W / 8) * j.H)} : {w: j.W, h: j.H, bits: 8, comps: 1, bytes: new Uint8Array(j.W * j.H)}};
  // a page of the given commands, in Helvetica (F1) and Times (F2)
  const page = async (ops, more) => { const d = await L.PDFDocument.create(), p = d.addPage([612, 792]); for (const [k, f] of [["F1", "Helvetica"], ["F2", "Times-Roman"]]) p.node.setFontDictionary(N(k), (await d.embedFont(f)).ref); if (more) more(d, p); p.node.addContentStream(d.context.register(d.context.stream(ops))); return d.save({useObjectStreams: false}); };
  const marked = async (bytes, q) => { const doc = await open(bytes), marks = [], boxes = new Map(); for (let p = 1; p <= doc.numPages; p++) for (const h of X.find((await look(doc, p)).lines, q)) { marks.push(Object.assign({p}, h)); boxes.set(p, (boxes.get(p) || []).concat(h.boxes)); } return {marks, job: {boxes, words: X.words(marks)}}; };

  /* ---- Finding ---- */
  const secret = await make(), all = await marked(secret, {words: ["john smith"], kinds: ["email", "phone", "id"]});
  ok(all.marks.filter(m => m.p === 1).length === 10 && all.marks.filter(m => m.p === 2).length === 2, "a name, an email, phone numbers and an ID number, in every way a page can write them: " + all.marks.map(m => m.t).join(" | "));
  ok(all.marks.some(m => m.boxes.length === 2 && m.t === "John Smith") && all.marks.some(m => m.boxes[0].r === 90) && all.marks.some(m => m.hide), "split over two lines, on its side, and hidden under a scan");
  ok(!all.marks.some(m => /Smithson|Johnny/.test(m.t)), "whole words only");
  const q = (t, words, o) => X.within(t, Object.assign({words, kinds: [], whole: true}, o)).map(h => h.t);
  ok(q("JOSÉ met Jose\u0301 and jose", ["josé"]).length === 3 && q("O’Neil and O'Neil", ["o'neil"]).length === 2, "capitals, accents and curly quotes don't matter");
  ok(q("20 123 456, 20-123-456 and 20123456", ["20123456"]).length === 3 && !q("120123456", ["20123456"]).length, "a number is found with or without its dashes and spaces, not inside a longer one");
  ok(q("Student Name", ["student", "student name"]).length === 1 && q("Student Name", ["student", "student name"], {all: true}).length === 2, "a short word doesn't hide the longer one it's in, when each is asked for");
  const kinds = (t, k) => X.within(t, {words: [], kinds: [k]}).map(h => h.t);
  ok(kinds("a@b.ca, first.last+x@uni.example.edu", "email").length === 2 && kinds("(902) 555-0147, +1 902 555 0147, 902.555.0147", "phone").length === 3 && !kinds("In 1999-2004, 12 of 30 rooms", "phone").length && kinds("B00123456 and 123-45-6789", "id").length === 2, "emails, phone numbers and ID numbers, and not years or room numbers");
  ok(X.scrub("John Smith's appeal", ["john smith"]) === "[Redacted]'s appeal" && X.scrub("Smithson", ["smith"]) === null, "words in a title are taken out whole, or left alone");

  /* ---- Taking out ---- */
  // (a comment, a link and a form's answer are marked on their own, as the app does)
  const anns = await (await (await open(secret)).getPage(1)).getAnnotations(); all.job.notes = new Map([[1, new Set(anns.filter(a => /John Smith/.test((a.contentsObj && a.contentsObj.str) || "")).map(a => a.id))]]); all.job.boxes.get(1).push({o: [70, 278], r: 0, w: 210, h: 24});
  const r = await X.redact(L, K, secret, all.job, tools), t = await dump(r.bytes), back = await read(r.bytes);
  ok(!r.stuck && !/John Smith|20123456|john\.smith@|555-01|\bSmith\b/.test(t), "nothing of them is left anywhere in the file");
  ok(/Smithson and Johnny/.test(back.pages[0].text) && /would be heard on Monday in room 12/.test(back.pages[0].text) && /42 Elm Street/.test(back.pages[0].text) && /nothing else private/.test(back.pages[1].text), "and everything else still reads as it did");
  ok(r.rep.files === 1 && r.rep.scripts >= 1 && r.rep.bookmarks === 1 && r.rep.alt >= 1 && r.rep.info.length >= 2, "with its title, attached file, scripts, a bookmark and a hidden description: " + JSON.stringify(r.rep));
  const c = await X.recheck(L, K, r.bytes, all.job); ok(!c.letters.size && !c.words.length, "the check afterwards agrees");
  const c0 = await X.recheck(L, K, secret, all.job); ok(c0.letters.size === 2 && c0.words.length && c0.drawn.length, "and it isn't fooled: the file from before doesn't pass");

  /* ---- Standard fonts that leave their letters' widths out ---- */
  let off = 0, tried = 0; const diff = {Type: "Encoding", Differences: [65, "emdash", "quotedblleft", "Aacute", "bullet", "fi", 200, "Lslash", "endash"]};
  for (const base of ["Helvetica", "Helvetica-BoldOblique", "Times-Roman", "Times-BoldItalic", "Courier", "Symbol", "ZapfDingbats", "ArialMT", "TimesNewRoman,Bold"]) for (const enc of ["WinAnsiEncoding", "MacRomanEncoding", "", diff]) {
    if (/Symbol|Zapf/.test(base) && enc) continue; const d = await L.PDFDocument.create(), p = d.addPage(), o = {Type: "Font", Subtype: "Type1", BaseFont: base}, codes = []; if (enc) o.Encoding = enc; for (let k = 33; k < 256; k++) if (k !== 240) codes.push(k);
    const f = d.context.register(d.context.obj(o)); p.node.setFontDictionary(N("F1"), f); p.node.addContentStream(d.context.register(d.context.stream("BT /F1 10 Tf 10 700 Td <" + codes.map(k => k.toString(16).padStart(2, "0")).join("") + "> Tj ET")));
    const ol = await (await (await open(await d.save())).getPage(1)).getOperatorList(), g = ol.argsArray[ol.fnArray.indexOf(pdfjs.OPS.showText)][0].filter(x => x && typeof x === "object"), F = E.pdeFont(L, d, d.context.lookup(f), "F1"); g.forEach((x, k) => { tried++; if (Math.abs(F.w(codes[k]) * 1000 - x.width) > 1) off++; });
  }
  ok(tried > 6000 && !off, `curly quotes, dashes, bullets and renamed letters are as wide as they're drawn: ${tried} codes, ${off} off`);
  const curly = await page("BT /F2 12 Tf 72 700 Td (He said \\223I wrote it\\224 \\226 \\223Ann Lee\\224 \\227 and left) Tj ET"), cm = await marked(curly, {words: ["Ann Lee"], kinds: []}), cr = await X.redact(L, K, curly, cm.job, tools);
  ok((await read(cr.bytes)).pages[0].text.replace(/\s+/g, " ") === "He said “I wrote it” – “ ” — and left", "so a name between curly quotes goes, and the quotes stay: " + (await read(cr.bytes)).pages[0].text);

  // fonts whose letters are numbered as they're used (LibreOffice, and many cut-down ones): code 32 is a letter here (I, in Iris), not a space
  for (const uni of [true, false]) {
    const d = await L.PDFDocument.create(), p = d.addPage([612, 792]), abc = ["space", ..."abcdefghijklmnopqrstuvwxyz".split(""), "T", "period", "N", "A", "I"].map((g, k) => [g, k + 1]), says = g => g === "space" ? " " : g === "period" ? "." : g, code = new Map(abc.map(([g, c]) => [says(g), c])), hx = (v, w) => v.toString(16).padStart(w, "0");
    const f = d.context.obj({Type: "Font", Subtype: "Type1", BaseFont: "Helvetica", FirstChar: 1, LastChar: 32, Widths: Array(32).fill(500)}); f.set(N("Encoding"), d.context.obj({Type: "Encoding", Differences: [1, ...abc.map(([g]) => N(g))]}));
    if (uni) f.set(N("ToUnicode"), d.context.register(d.context.flateStream(`begincmap 1 begincodespacerange <00> <FF> endcodespacerange ${abc.length} beginbfchar ${abc.map(([g, c]) => `<${hx(c, 2)}> <${hx(says(g).charCodeAt(0), 4)}>`).join("\n")} endbfchar endcmap`)));
    p.node.setFontDictionary(N("F1"), d.context.register(f)); p.node.addContentStream(d.context.register(d.context.stream(`BT /F1 12 Tf 72 700 Td <${[..."Nurse Iris spoke. It rained."].map(c => hx(code.get(c), 2)).join("")}> Tj ET`)));
    const b = await d.save({useObjectStreams: false}), m = await marked(b, {words: ["Iris"], kinds: []}); ok(m.marks.length === 1 && m.marks[0].t === "Iris", `a name whose first letter has a space's code is found${uni ? "" : ", in a font that only names its letters"}: ` + JSON.stringify(m.marks.map(x => x.t)));
    const r = await X.redact(L, K, b, m.job, tools), t = (await read(r.bytes)).pages[0].text.replace(/\s+/g, " ").trim(); ok(t === "Nurse spoke. It rained." && r.rep.letters === 4, `and all four letters go: ${t} (${r.rep.letters})`);
    // (only its I left under the box: the check sees it)
    const one = {boxes: new Map([[1, [{o: [72 + 6 * 6 - 0.2, 698], r: 0, w: 6.4, h: 11}]]]), words: m.job.words}, c = await X.recheck(L, K, b, one); ok((c.letters.get(1) || 0) === 1, "and the check afterwards counts it as a letter, not a space");
  }

  /* ---- The gaps ---- */
  const line = await page("BT /F1 12 Tf 72 700 Td (Ann met Bob and Ann met Bob and Ann met Bob and Ann met Bob today) Tj ET"), lm = await marked(line, {words: ["Ann", "Bob"], kinds: []}), lr = await X.redact(L, K, line, lm.job, tools);
  const was = (await look(await open(line), 1)).letters, now = (await look(await open(lr.bytes), 1)).letters.filter(l => !l.sp), free = was.filter(l => !l.sp && !lm.job.boxes.get(1).some(b => X.touches(K, b, l)));
  const moved = free.map((l, k) => Math.abs(l.p[0] - now[k].p[0])); ok(lm.marks.length === 8 && free.length === now.length && Math.max(...moved) < 0.08 * 12, `eight gaps on one line, and what follows them hasn't drifted: ${Math.max(...moved).toFixed(2)} pt at most`);
  ok(!(await X.recheck(L, K, lr.bytes, lm.job)).letters.size, "so no letter that stays ends up under the next box");
  const gap = async w => { const b = await page(`BT /F1 12 Tf 72 700 Td (x ${w} y) Tj ET`), m = await marked(b, {words: [w], kinds: []}), o = (await look(await open((await X.redact(L, K, b, m.job, tools)).bytes), 1)).letters.filter(l => !l.sp); return +(o[1].p[0] - o[0].p[0]).toFixed(2); };
  const steps = []; for (const w of ["Lena", "Mark", "Dana", "Bob", "Will", "Priya"]) steps.push(await gap(w) / 1.5); ok(steps.every(v => Math.abs(v - steps[0] - Math.round(v - steps[0])) < 0.02), "a gap is rounded to an eighth of the letters' size, so it doesn't give a name's exact width: " + steps.map(v => v.toFixed(2)));

  /* ---- Letters in many places, by chance ---- */
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; let left = 0, lost = 0, stuck = 0; const sd = await open(secret), v1 = await look(sd, 1);
  for (let k = 0; k < 12; k++) {
    const boxes = []; for (let i = 0; i < 4; i++) boxes.push(X.under(K, v1.letters, v1.lines, {o: [60 + rnd() * 380, 540 + rnd() * 190], r: 0, w: 15 + rnd() * 120, h: 6 + rnd() * 30}).box);
    const j = {boxes: new Map([[1, boxes]]), words: {main: [], also: []}}, x = await X.redact(L, K, secret, j, tools); if (x.stuck) { stuck++; continue; }
    const a = (await look(await open(x.bytes), 1)).letters.filter(l => !l.sp), stay = v1.letters.filter(l => !l.sp && !boxes.some(b => X.touches(K, b, l))); left += a.filter(l => boxes.some(b => X.touches(K, b, l, 0.6))).length; lost += Math.abs(stay.length - a.length); left += (await X.recheck(L, K, x.bytes, j)).letters.size;
  }
  ok(!left && !lost && !stuck, `boxes drawn anywhere: ${left} letters left under them, ${lost} lost beside them`);

  /* ---- What can't be taken apart ---- */
  const box = {boxes: new Map([[1, [{o: [60, 590], r: 0, w: 300, h: 30}]]]), words: {main: [], also: []}};
  const pat = await page("q /Pattern cs /P1 scn 60 590 300 30 re f Q", (d, p) => { const P = d.context.register(d.context.flateStream("BT /F1 10 Tf 2 4 Td (Hidden) Tj ET", {Type: "Pattern", PatternType: 1, PaintType: 1, TilingType: 1, BBox: [0, 0, 80, 20], XStep: 80, YStep: 20, Resources: {Font: {F1: p.node.Resources().lookup(N("Font")).get(N("F1"))}}})); p.node.Resources().set(N("Pattern"), d.context.obj({P1: P})); });
  const whole = await X.redact(L, K, pat, box, tools); ok(whole.bytes && !/Hidden/.test(await dump(whole.bytes)), "a shape that's all under a box goes, with the words in its pattern");
  box.boxes.set(1, [{o: [60, 590], r: 0, w: 90, h: 12}]); const pr = await X.redact(L, K, pat, box, tools); ok(pr.stuck && pr.stuck[0][0] === 1 && !pr.bytes, "only part of it: the page is named, and nothing is made");
  const odd = await page("BT /F3 12 Tf 72 600 Td <00410042> Tj ET", (d, p) => p.node.setFontDictionary(N("F3"), d.context.register(d.context.obj({Type: "Font", Subtype: "Type0", BaseFont: "Odd", Encoding: "UniJIS-UCS2-H", DescendantFonts: [{Type: "Font", Subtype: "CIDFontType0", BaseFont: "Odd", CIDSystemInfo: {Registry: L.PDFString.of("Adobe"), Ordering: L.PDFString.of("Japan1"), Supplement: 2}}]}))));
  const or = await X.redact(L, K, odd, box, tools); ok(or.stuck && or.stuck[0][0] === 1, "letters in a font that can't be read: the same");
  let locked = ""; try { const LC = require("../vendor/pdflib/pdf-lib-crypt.min.js"), d = await LC.PDFDocument.load(line); d.encrypt({userPassword: "a", ownerPassword: "b"}); await X.redact(L, K, await d.save(), box, tools); } catch (e) { locked = e.code; } ok(locked === "locked", "and a locked PDF isn't touched without its password");
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
