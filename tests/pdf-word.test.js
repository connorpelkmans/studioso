// node tests/pdf-word.test.js
// PDF to Word, the part that works out a page (module 99-pdf-word, loaded when first used) and the Word file it becomes: tables, pictures,
// colors, links, lines to write on, scans. The PDFs are made here with pdf-lib and read with PDF.js
const assert = require("assert"), path = require("path"), fs = require("fs"), zlib = require("zlib"), L = require("pdf-lib");
const src = require("../scripts/app-files").source();
const block = (a, b, names) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, "markers " + a); return new Function(src.slice(i + a.length, j) + `; return {${names}};`)(); };
const P = block("/*PDFTOOLS-START*/", "/*PDFTOOLS-END*/", "pdtRows, pdtSegRuns, pdtSegText, pdtAddRuns, pdtWide, pdtParagraphs, pdtDocxFiles, pdtSameFiles");
const window = {}; new Function("window", fs.readFileSync(path.join(__dirname, "..", "bundle", "pdfplus.js"), "utf8"))(window); const X = window.SBPDFX;
const T = {rows: P.pdtRows, runs: P.pdtSegRuns, text: P.pdtSegText, add: P.pdtAddRuns, wide: P.pdtWide};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const {rgb, degrees} = L; let pdfjs = null;
const png = (w, h) => { const crcT = Array.from({length: 256}, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }, part = (t, d) => { const b = Buffer.alloc(8 + d.length + 4); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part("IHDR", ih), part("IDAT", zlib.deflateSync(Buffer.alloc((w * 3 + 1) * h, 90))), part("IEND", Buffer.alloc(0))]); };
// a page drawn by fn, as the page reader sees it
async function see(fn, size){
  if (!pdfjs) pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const d = await L.PDFDocument.create(), pg = d.addPage(size || [612, 792]), f = await d.embedFont("Helvetica"), fb = await d.embedFont("Helvetica-Bold");
  await fn({d, pg, f, fb, say: (t, x, y, o) => pg.drawText(t, Object.assign({x, y, size: 11, font: f}, o)), line: (x1, y1, x2, y2, o) => pg.drawLine(Object.assign({start: {x: x1, y: y1}, end: {x: x2, y: y2}, thickness: 0.7}, o)), box: (x, y, w, h, o) => pg.drawRectangle(Object.assign({x, y, width: w, height: h}, o))});
  const doc = await pdfjs.getDocument({data: await d.save(), verbosity: 0, disableFontFace: true}).promise, p = await doc.getPage(1), vp = p.getViewport({scale: 1}), G = X.draw(await p.getOperatorList(), pdfjs.OPS, vp.transform, vp.width, vp.height);
  const its = (await p.getTextContent()).items.filter(i => i.str && i.str.trim()).map(i => ({str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, fs: Math.hypot(i.transform[2], i.transform[3]), f: "h", fn: "", b: false, i: false}));
  return {G, its, W: vp.width, H: vp.height, look: marks => Object.assign(X.page(G, its, vp.width, vp.height, T, marks), {its})};
}
const said = c => c.paras.map(p => p.runs.map(r => r.t).join("")).join("\n"), tables = r => r.put.filter(p => p.cells), cell = (t, r, c) => t.cells.find(x => x.r === r && x.c === c);
// a table with ruled lines: ws the columns' widths, hs the rows' heights, from the top left
const grid = ({line}, x, y, ws, hs) => { const w = ws.reduce((a, b) => a + b, 0), h = hs.reduce((a, b) => a + b, 0); let t = y; line(x, t, x + w, t); hs.forEach(v => { t -= v; line(x, t, x + w, t); }); t = x; line(t, y, t, y - h); ws.forEach(v => { t += v; line(t, y, t, y - h); }); };
const files = (pages, more) => { const info = {}, blocks = P.pdtParagraphs(pages, info), o = {}; (more ? more(blocks, info) : P.pdtDocxFiles(blocks, info)).forEach(f => { o[f.name] = typeof f.data === "string" ? f.data : Buffer.from(f.data).toString(); }); return {o, blocks, info, doc: o["word/document.xml"]}; };
const pageOf = r => Object.assign(r.its.map(it => Object.assign({}, it)), {W: r.W || 612, H: r.H || 792, put: r.put, bands: r.bands});

(async () => {
  /* ---- Tables ---- */
  let r = (await see(D => { grid(D, 72, 700, [100, 120, 90], [20, 20, 34]); D.box(72, 680, 310, 20, {color: rgb(0.8, 0.85, 1)}); grid(D, 72, 700, [100, 120, 90], [20, 20, 34]); D.say("Name", 76, 686); D.say("Topic", 176, 686); D.say("Score", 296, 686); D.say("Ana", 76, 666); D.say("Cells", 176, 666); D.say("9.5", 366 - 4, 666); D.say("Ben", 76, 646); D.say("A longer answer", 176, 646); D.say("on two lines", 176, 633); D.say("10.25", 352, 646); D.say("After the table.", 72, 600); })).look();
  let t = tables(r)[0]; ok(tables(r).length === 1 && t.cols.map(Math.round).join() === "100,120,90" && t.tall.map(Math.round).join() === "20,20,34" && t.cells.length === 9, "a ruled table: its columns and rows, as wide and tall as they were");
  ok(said(cell(t, 1, 0)) === "Ana" && said(cell(t, 2, 1)).replace(/\s+/g, " ") === "A longer answer on two lines" && cell(t, 0, 1).fill === "ccd9ff" && !cell(t, 1, 1).fill, "each cell has its words (two lines are one paragraph) and its shading");
  ok(cell(t, 1, 2).paras[0].al === "right" && cell(t, 2, 2).paras[0].al === "right" && !cell(t, 1, 0).paras[0].al, "numbers lined up on the right stay there"); ok(r.its.length === 1, "and its words aren't said twice");
  r = (await see(D => { const {line, say} = D; line(72, 700, 372, 700); line(72, 680, 372, 680); line(172, 660, 372, 660); line(72, 640, 372, 640); line(72, 700, 72, 640); line(172, 700, 172, 640); line(272, 680, 272, 640); line(372, 700, 372, 640); say("Group", 76, 665); say("Sugar (mg)", 200, 686); say("Before", 176, 666); say("After", 276, 666); say("12", 176, 646); say("8", 276, 646); line(72, 680, 172, 680, {thickness: 0}); })).look();
  t = tables(r)[0]; ok(t && cell(t, 0, 1).cs === 2 && said(cell(t, 0, 1)) === "Sugar (mg)", "a heading over two columns is one wide cell");
  r = (await see(({line, say, box}) => { line(72, 700, 400, 700); line(72, 684, 400, 684); line(72, 640, 400, 640); [["City", "People"], ["Lagos", "15,388,000"], ["Lima", "10,719,000"], ["Oslo", "709,037"]].forEach((q, i) => { say(q[0], 76, 688 - i * 15); say(q[1], 380 - q[1].length * 5, 688 - i * 15); }); void box; })).look();
  t = tables(r)[0]; ok(t && t.cols.length === 2 && t.tall.length === 4 && said(cell(t, 3, 1)) === "709,037", "a table with lines only across (a science paper's)");
  r = (await see(({box, say}) => { [["Pens", "1.20"], ["Paper", "3.00"], ["Tape", "2.10"], ["Glue", "4.00"]].forEach((q, i) => { if (i % 2 === 0) box(72, 680 - i * 18, 300, 18, {color: rgb(0.9, 0.94, 1)}); say(q[0], 78, 685 - i * 18); say(q[1], 260, 685 - i * 18); }); })).look();
  t = tables(r)[0]; ok(t && t.cols.length === 2 && t.tall.length === 4, "a table with no lines, every other row shaded");
  r = (await see(({line}) => { for (let i = 0; i <= 20; i++) { line(72 + i * 15, 400, 72 + i * 15, 700); line(72, 400 + i * 15, 372, 400 + i * 15); } })).look(); ok(!tables(r).length && r.put.some(p => p.pic), "graph paper is a picture, not a table of 400 cells");
  r = (await see(({box, line, say}) => { [0, 1, 2].forEach(i => { box(72 + i * 120, 600, 80, 30, {borderWidth: 1, borderColor: rgb(0, 0, 0)}); say(["Start", "Middle", "End"][i], 90 + i * 120, 611); if (i < 2) line(152 + i * 120, 615, 192 + i * 120, 615); }); })).look(); ok(!tables(r).length && r.put.filter(p => p.pic).length === 1 && !r.its.length, "boxes joined by arrows are one picture, words and all");
  r = (await see(({box, say}) => { box(72, 600, 260, 50, {borderWidth: 1, borderColor: rgb(0.2, 0.4, 0.8), color: rgb(0.9, 0.95, 1)}); say("Note: the bus leaves", 84, 630); say("at 8:15 sharp.", 84, 614); })).look(); t = tables(r)[0]; ok(t && t.cells.length === 1 && /bus leaves/.test(said(t.cells[0])) && t.cells[0].fill, "a box with a note in it is a box with a note in it");

  /* ---- Pictures, charts, slides ---- */
  r = (await see(async ({d, pg, say}) => { const im = await d.embedPng(png(60, 40)); pg.drawImage(im, {x: 72, y: 560, width: 180, height: 120}); say("Figure 1. A cell.", 72, 545); say("Some words about it that go on for a while.", 72, 500); })).look();
  ok(r.put.length === 1 && r.put[0].pic && Math.round(r.put[0].x1 - r.put[0].x0) === 180 && r.its.length === 2, "a picture, its own size, its caption left as words");
  r = (await see(({box, say}) => { [["Light sleep", 200], ["Deep sleep", 120], ["REM sleep", 90], ["Awake", 20]].forEach((q, i) => { box(170, 600 - i * 26, q[1], 16, {color: rgb(0.3, 0.4, 0.9)}); say(q[0], 72, 604 - i * 26); }); say("About 90 minutes each, all through the night until morning.", 72, 480); })).look();
  ok(r.put.filter(p => p.pic).length === 1 && r.its.length === 1, "a bar chart is one picture, with the names of its bars");
  r = (await see(({pg, say}) => { ["Sleep replays what you learned", "It links new ideas to old", "Skipping it skips both"].forEach((s, i) => { pg.drawEllipse({x: 80, y: 604 - i * 30, xScale: 4, yScale: 4, color: rgb(0.2, 0.3, 0.9)}); say(s, 100, 600 - i * 30, {size: 14}); }); })).look();
  ok(r.its.filter(i => i.str === "\u2022").length === 3 && !r.put.length, "bullets drawn as dots are bullets");

  /* ---- Words: colors, lines, links ---- */
  r = (await see(({say, line, pg, box}) => { say("plain", 72, 700); say("red", 110, 700, {color: rgb(0.8, 0, 0)}); say("under", 140, 700); line(140, 698, 169, 698); say("gone", 190, 700); line(190, 704, 214, 704); box(240, 696, 40, 14, {color: rgb(1, 1, 0.3)}); say("marked", 242, 700); say("Name:", 72, 660); line(108, 658, 260, 658); void pg; say("the library", 72, 620); })).look([{x0: 70, x1: 130, y0: 616, y1: 632, href: "https://example.com/lib"}]);
  const it = s => r.its.find(i => i.str.trim() === s); ok(it("red").c === "cc0000" && it("plain").c === "000000" && it("under").u && it("gone").st && it("marked").hl, "colored, underlined, crossed out and highlighted words");
  ok(it("the library").href === "https://example.com/lib", "a link's words keep their link"); ok(r.its.some(i => i.blank && /^_{10,}$/.test(i.str)), "a line to write a name on is still there to write on");
  const sp = [{str: "S L E E P  W E L L", x: 72, y: 700, w: 130, fs: 12}]; { const gl = []; let x = 72; [..."SLEEPWELL"].forEach((c, i) => { if (i === 5) x += 8; gl.push(x, x + 8, c); x += 14; }); X.spaced(sp, [{x0: 72, x1: x, y: 700, gl}]); } ok(sp[0].str === "SLEEP WELL" && sp[0].ls === 6, "letters set apart are words again, as far apart as they were");

  /* ---- Scans: from the picture's dots ---- */
  const W = 612, H = 792, k = 2, px = new Uint8ClampedArray(W * k * H * k * 4).fill(244), dot = (x, y, v) => { const i = (Math.round(y) * W * k + Math.round(x)) * 4; px[i] = px[i + 1] = px[i + 2] = v; }, fill = (x0, y0, x1, y1, v) => { for (let y = y0 * k; y < y1 * k; y++) for (let x = x0 * k; x < x1 * k; x++) dot(x, y, typeof v === "function" ? v(x, y) : v); };
  [[100], [130], [160]].forEach(([y]) => fill(72, y, 372, y + 1, 40)); [72, 172, 272, 372].forEach(x => fill(x, 100, x + 1, 161, 40)); fill(72, 300, 232, 420, (x, y) => (x * 7919 + y * 104729) % 150 + 20); fill(72, 500, 400, 560, 205); fill(0, 0, 612, 5, 90);
  const scanned = [["A1", 80, 120], ["B1", 180, 120], ["C1", 280, 120], ["A2", 80, 150], ["B2", 180, 150], ["C2", 280, 150], ["A shaded note with words", 90, 530]].map(([str, x, y]) => ({str, x, y: H - y, w: str.length * 5.5, fs: 11, f: "t", fn: "", b: false, i: false}));
  const S = X.scan(px, W * k, H * k, k, scanned, H), sr = X.page(S, scanned, W, H, T, []);
  ok(tables(sr).some(t => t.cols.length === 3 && t.tall.length === 2 && said(cell(t, 1, 1)) === "B2"), "a scanned table is a table"); ok(sr.put.filter(p => p.pic).length === 1 && Math.abs(sr.put.find(p => p.pic).x1 - 232) < 5, "a scanned photo is a picture, and the shadow at the page's edge isn't"); ok(tables(sr).some(t => t.cells.length === 1 && /shaded note/.test(said(t.cells[0]))) || sr.bands.length === 1, "a shaded box keeps its shading");

  /* ---- The Word file ---- */
  const page = await see(D => { D.say("Lab Report", 72, 720, {size: 20, font: D.fb}); D.say("The sugar went down in both groups, as the first table shows", 72, 690); D.say("for the whole of the hour it was watched.", 72, 676); grid(D, 72, 650, [150, 150], [20, 20]); D.say("Group", 76, 636); D.say("Sugar", 226, 636); D.say("Control", 76, 616); D.say("12.5", 226, 616); D.say("See the library for more.", 72, 580); }); let q = page.look([{x0: 70, x1: 220, y0: 576, y1: 592, href: "https://example.com/?a=1&b=2"}]);
  let z = files([pageOf(Object.assign(q, {W: 612, H: 792}))]), xml = z.doc;
  ok(/<w:tbl>/.test(xml) && (xml.match(/<w:tc>/g) || []).length === 4 && /Control/.test(xml) && (xml.match(/<w:p[ >]/g) || []).length === (xml.match(/<\/w:p>/g) || []).length, "the file has a real table with four cells");
  const rid = (xml.match(/<w:hyperlink r:id="([^"]+)"/) || [])[1]; ok(rid && z.o["word/_rels/document.xml.rels"].includes(`Id="${rid}"`) && /Target="https:\/\/example\.com\/\?a=1&amp;b=2" TargetMode="External"/.test(z.o["word/_rels/document.xml.rels"]), "the link works from Word");
  ok(/w:pStyle w:val="Heading1"/.test(xml) && /as the first table shows(<[^>]+>|\s)*for the whole/.test(xml), "the title is a heading and a wrapped line is one paragraph");
  const two = await see(({say}) => { for (let i = 0; i < 12; i++) { say(`The left column says this on line ${i}`, 72, 700 - i * 14); say(`The right column has that on line ${i}`, 330, 700 - i * 14); } }); z = files([pageOf(two.look())]); ok(/<w:cols [^>]*w:num="2"/.test(z.doc) && z.doc.indexOf("left column says this on line 11") < z.doc.indexOf("right column has that on line 0"), "two columns are two columns in Word, the left one first");
  const p1 = await see(({say}) => say("Page one.", 72, 700)), p2 = await see(({say}) => say("Page two.", 72, 700)); z = files([pageOf(p1.look()), pageOf(p2.look())]); ok((z.doc.match(/<w:pageBreakBefore\/>/g) || []).length === 1 && !/<w:br w:type="page"/.test(z.doc), "a new page starts with its own first paragraph, so no blank page can slip in between");
  const wide = await see(({say}) => say("A wide page.", 72, 500), [792, 612]); z = files([pageOf(p1.look()), pageOf(Object.assign(wide.look(), {W: 792, H: 612}))]); ok(/w:w="12240" w:h="15840"/.test(z.doc) && /w:w="15840" w:h="12240"[^>]*w:orient="landscape"/.test(z.doc), "a page on its side is on its side in Word");
  const bad = files([pageOf((await see(({say}) => say("Tom & Jerry <b>", 72, 700))).look())]); ok(/Tom &amp; Jerry &lt;b&gt;/.test(bad.doc), "signs Word's format uses are written safely");
  const same = {}; P.pdtSameFiles([Object.assign(pageOf(page.look()), {back: {data: png(4, 4), type: "image/png"}})], (s, f, size) => s.length * size * 0.5).forEach(f => { same[f.name] = Buffer.from(f.data).toString(); }); const sd = same["word/document.xml"]; ok((sd.match(/<w:framePr /g) || []).length >= 4 && /behindDoc="1"/.test(sd) && /Lab Report/.test(sd), "Looks the Same: each line in its place, over a picture of the page"); void degrees;
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error("FAIL:", (e && e.stack) || e); process.exit(1); });
