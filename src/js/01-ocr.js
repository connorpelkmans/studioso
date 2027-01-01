/* ===== 01-ocr.js: reading the words in photos and scanned pages, on the device, so the small AI on the device (01-ai-device.js)
   gets plain text, which it handles well, instead of pictures, which it handles badly or not at all.
   - iPhone and iPad app: Apple's Vision framework (StudyboardOnDeviceAI.recognizeText in ios-wrapper/native/StudyboardOnDeviceAI.swift).
     Reads printed text and handwriting well.
   - Everywhere else: Tesseract.js (vendor/tesseract-7.0.0, Apache 2.0), loaded the first time it's needed (about 7 MB, then cached by
     the browser): English, and for a PDF's pages six more languages (LANGS, 1 to 2 MB each, fetched when picked). Reads printed text
     well and handwriting poorly, which is why low confidence is reported, not hidden.
   Nothing leaves the device. Both engines give lines with their position, height and confidence; lines are put back into
   paragraphs here, and taller lines stay on their own, so a scanned page's headings still split notes into sections.
   API: SBOCR.readImage({data, mime_type} | Blob | canvas, opts), SBOCR.readPdf(bytes, opts), SBOCR.textOf(lines), SBOCR.supported(),
   SBOCR.readPage(canvas, opts) for the PDF editor's Recognize Text: every line with the place of its words on the picture ===== */
const OCR_DIR = "vendor/tesseract-7.0.0/";
const OCR = {maxPages: 40, pagePx: 2000, minSide: 1400, maxSide: 2600, idleMs: 90000, junk: 40, hard: 60, unreadable: 35, unreadableApple: 30};
const SBOCR = (() => {
  const abs = p => new URL(p, location.href).href;
  const native = () => { try { const N = typeof devNative === "function" ? devNative() : null; return N && typeof N.recognizeText === "function" ? N : null; } catch (e) { return null; } };
  const supported = () => !!native() || (typeof Worker === "function" && typeof WebAssembly === "object");
  const stop = signal => { if (signal && signal.aborted) throw aiErr("aborted", "Stopped."); };

  /* Tesseract: one worker, kept while it's being used and closed after a while idle (it holds a lot of memory) */
  let tess = null, idle = null, report = null, tessLangs = "", tessMode = "";
  // one picture at a time: a language or a way of reading set for one isn't changed under another
  let gate = Promise.resolve(); const alone = fn => { const p = gate.then(fn, fn); gate = p.catch(() => {}); return p; };
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("couldn't load " + src)); document.head.appendChild(s); });
  function tessWorker(langs){
    clearTimeout(idle); langs = langs || tessLangs || "eng";
    if (tess && tessLangs !== langs) { const old = tess; tess = null; old.then(w => w.terminate()).catch(() => {}); }
    if (!tess) { tessLangs = langs; tessMode = ""; tess = (async () => {
      if (!window.Tesseract) await loadScript(OCR_DIR + "tesseract.min.js");
      // workerBlobURL false: the worker runs from its own address, under its own policy (_headers), which alone allows WebAssembly
      return window.Tesseract.createWorker(langs, 1, {workerPath: abs(OCR_DIR + "worker.min.js"), corePath: abs(OCR_DIR + "core"), langPath: abs(OCR_DIR + "lang"),
        workerBlobURL: false, gzip: true, logger: m => { if (report && m && m.status === "recognizing text") report(m.progress || 0); }}).then(async w => { await w.setParameters({user_defined_dpi: "220"}); return w; });
    })().catch(e => { tess = null; throw Object.assign(aiErr("ocr-failed", "This device couldn't start its text reader. Try again, or use Studyboard AI Pro or an AI key for photos and scans."), {detail: String(e && e.message || e)}); }); }
    return tess;
  }
  // how it takes a picture: "6" one block of text (a photo of notes), "3" a page, with its columns and headings found first
  async function tessRead(cv, mode, langs, onProgress){
    const w = await tessWorker(langs || "eng"); if (tessMode !== mode) { await w.setParameters({tessedit_pageseg_mode: mode}); tessMode = mode; }
    report = onProgress || null; try { return (await w.recognize(cv, {}, {text: true, blocks: true})).data; } finally { report = null; rest(); }
  }
  const rest = () => { clearTimeout(idle); idle = setTimeout(async () => { const t = tess; tess = null; try { (await t).terminate(); } catch (e) {} }, OCR.idleMs); };

  // A picture ready to read: small photos are enlarged (Tesseract reads text best when letters are 20 or more pixels tall), huge
  // ones shrunk, and the colors dropped
  async function canvasOf(src){
    let bmp;
    if (src && src.getContext) bmp = src;
    else {
      const blob = src instanceof Blob ? src : devBlob(src.data, src.mime_type || "image/jpeg");
      bmp = await createImageBitmap(blob, {imageOrientation: "from-image"});
    }
    const w = bmp.width, h = bmp.height, long = Math.max(w, h), short = Math.min(w, h);
    const k = short < OCR.minSide ? Math.min(2.5, OCR.minSide / short, OCR.maxSide / long) : long > OCR.maxSide ? OCR.maxSide / long : 1;
    const cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const cx = cv.getContext("2d", {willReadFrequently: true}); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    cx.filter = "grayscale(1) contrast(1.15)"; cx.drawImage(bmp, 0, 0, cv.width, cv.height); cx.filter = "none";
    if (bmp.close) try { bmp.close(); } catch (e) {}
    return cv;
  }
  const b64Of = cv => cv.toDataURL("image/jpeg", 0.85).split(",")[1] || "";

  // Lines from either engine, as {text, x, y, h, conf (0 to 100)}, in reading order
  async function lines(src, opts){
    const N = native();
    if (N) {
      const data = src && src.data ? src.data : b64Of(await canvasOf(src));
      const r = await N.recognizeText({image: data});
      return {engine: "apple", lines: (r && r.lines || []).map(l => ({text: String(l.text || ""), x: +l.x || 0, y: +l.y || 0, h: +l.height || 0, conf: Math.round((+l.confidence || 0) * 100)}))};
    }
    const cv = await canvasOf(src);
    try {
      const d = await alone(() => tessRead(cv, "6", "eng", opts.onProgress));
      const out = [];
      ((d && d.blocks) || []).forEach(b => (b.paragraphs || []).forEach((p, pi) => (p.lines || []).forEach((l, li) => {
        const bb = l.bbox || {}; out.push({text: String(l.text || "").trim(), x: bb.x0 || 0, y: bb.y0 || 0, h: Math.max(1, (bb.y1 || 0) - (bb.y0 || 0)), conf: Math.round(l.confidence || 0), para: li === 0});
      })));
      return {engine: "tesseract", lines: out};
    } finally { cv.width = cv.height = 0; }
  }
  // Leave out what isn't text: very unsure lines that are mostly symbols (smudges, lines of a diagram, page edges). Spaces don't
  // count, and maths signs count as text, so "x² + y² + z² = 2" is a line of text, not a smudge
  const MATH = /[+\-−–=×÷*/^()[\]{}<>≤≥≈≠√π∑∫∞%°.,:;!?]/u;
  const real = l => { const t = l.text.trim(); if (!t) return false; const ch = [...t.replace(/\s+/g, "")];
    const al = ch.filter(c => /[\p{L}\p{N}]/u.test(c) || MATH.test(c)).length / (ch.length || 1);
    return !(l.conf < 25 || (l.conf < OCR.junk && (al < 0.6 || t.length < 4)) || al < 0.3); };
  const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  // Lines back into paragraphs, each with its height (the tallest line in it): a new paragraph at a gap or a heading (a line clearly
  // taller than the body text, which stays on its own), hyphenated words joined again
  function paras(ls){
    const L = ls.filter(real); if (!L.length) return [];
    const mh = median(L.map(l => l.h)) || 1, out = []; let cur = null, prev = null;
    L.forEach(l => {
      const head = l.h > mh * 1.3 && l.text.length < 90, gap = prev && (l.y - (prev.y + prev.h)) > mh * 1.1;
      if (!cur || head || gap || l.para || (prev && prev.head)) { cur = {lines: [], h: 0}; out.push(cur); }
      cur.lines.push(l.text); cur.h = Math.max(cur.h, l.h); prev = Object.assign({}, l, {head});
    });
    return out.map(p => ({h: p.h, text: p.lines.reduce((s2, t) => s2 ? (/[A-Za-z]-$/.test(s2) && /^[a-z]/.test(t) ? s2.slice(0, -1) + t : s2 + " " + t) : t, "").replace(/[ \t]+/g, " ").trim()})).filter(p => p.text);
  }
  const textOf = ls => paras(ls).map(p => p.text).join("\n\n");
  // How sure the reader was, weighted by how much each line says
  const confOf = ls => { const L = ls.filter(real), n = L.reduce((a, l) => a + l.text.length, 0); return n ? Math.round(L.reduce((a, l) => a + l.conf * l.text.length, 0) / n) : 0; };

  /* A PDF's page, for its own text (Recognize Text): each line with its baseline, its size and where each word starts and ends, in the
     picture's pixels. A line with a wide gap in it (columns, a table's cells) is given as separate lines; smudges are left out; a page
     scanned sideways or upside down is turned until it reads */
  const LANGS = [["eng", "English"], ["spa", "Spanish"], ["fra", "French"], ["deu", "German"], ["ita", "Italian"], ["por", "Portuguese"], ["lat", "Latin"]];
  // (another language is read with English beside it: a worksheet in Spanish with its directions in English)
  const langsOf = l => !l || l === "eng" ? "eng" : LANGS.some(x => x[0] === l) ? l + "+eng" : "eng";
  // anything on it at all? (a blank back side would be read four times, once for each way up)
  function inky(cv){
    const w = 160, h = Math.max(1, Math.round(cv.height / cv.width * w)), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(cv, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = []; for (let i = 0; i < d.length; i += 4) g.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
    const mid = median(g); let n = 0; for (const v of g) if (Math.abs(v - mid) > 14) n++; return n >= 4;
  }
  // a quarter turn clockwise, q times, and the way back from a point on the turned picture
  function turned(cv, q){ if (!q) return cv; const c = document.createElement("canvas"); c.width = q % 2 ? cv.height : cv.width; c.height = q % 2 ? cv.width : cv.height; const x = c.getContext("2d"); x.translate(c.width / 2, c.height / 2); x.rotate(q * Math.PI / 2); x.drawImage(cv, -cv.width / 2, -cv.height / 2); return c; }
  const unturn = (x, y, q, W, H) => q === 1 ? [y, H - x] : q === 2 ? [W - x, H - y] : q === 3 ? [W - y, x] : [x, y];
  const LETTERS = /[\p{L}\p{N}]/u, RULES = /^[|_~=\-—–.,:;'"‘’“”`*•·°()[\]{}<>\\/]+$/;
  // the size letters this wide usually are: on a smudgy scan the height of a row is overestimated, its width isn't
  let ruler = null; const wideSize = ws => { ruler = ruler || Object.assign(document.createElement("canvas").getContext("2d"), {font: "100px Arial, Helvetica, sans-serif"}); const a = ws.reduce((n, w) => n + w.x1 - w.x0, 0), b = ws.reduce((n, w) => n + ruler.measureText(w.t).width / 100, 0); return b > 0 ? a / b : 0; };
  // rows cut in two by the same gap, three or more in a run, each side a good few words: two columns, so the left one is read first
  function columns(rows){
    const out = [], two = r => r.length === 2, wordy = (rs, k) => rs.reduce((n, r) => n + r[k].text.length, 0) / rs.length > 13;
    for (let i = 0; i < rows.length;) {
      let j = i, a = -1e9, b = 1e9; while (j < rows.length && two(rows[j]) && Math.max(a, rows[j][0].to) < Math.min(b, rows[j][1].from)) { a = Math.max(a, rows[j][0].to); b = Math.min(b, rows[j][1].from); j++; }
      const run = rows.slice(i, j); if (run.length > 2 && wordy(run, 0) && wordy(run, 1)) { out.push(...run.map(r => r[0]), ...run.map(r => r[1])); i = j; } else { out.push(...rows[i]); i++; }
    }
    return out;
  }
  function tessPage(d){
    const rows = [];
    ((d && d.blocks) || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => {
      // (text running down the page comes back as such, its baseline upright: "along" is then y)
      const bb = l.bbox || {}, bl = l.baseline || {x0: bb.x0, y0: bb.y1, x1: bb.x1, y1: bb.y1}, down = Math.abs(bl.y1 - bl.y0) > Math.abs(bl.x1 - bl.x0) && (l.words || []).length > 0;
      const [A, B] = down ? ["y", "x"] : ["x", "y"], run = bl[A + 1] - bl[A + 0], slope = Math.abs(run) > 1 ? Math.max(-0.3, Math.min(0.3, (bl[B + 1] - bl[B + 0]) / run)) : 0, size = (l.rowAttributes && l.rowAttributes.rowHeight || (bb[B + 1] - bb[B + 0]) || 1) * 1.05, row = [];
      let ws = (l.words || []).map(w => ({t: String(w.text || "").trim(), x0: w.bbox[A + 0], x1: w.bbox[A + 1], c: w.confidence || 0, h: w.bbox[B + 1] - w.bbox[B + 0]})).filter(w => w.t && !(w.c < 35 && [...w.t].filter(c => LETTERS.test(c)).length < 2) && !(RULES.test(w.t) && w.c < 60) && !(w.h > size * 3));
      // a line read well, with a smudge at its end read as a word
      const good = median(ws.map(w => w.c)); if (good > 65) { const bad = w => w.c < 45 && w.t.length < 5; while (ws.length > 1 && bad(ws[0])) ws.shift(); while (ws.length > 1 && bad(ws[ws.length - 1])) ws.pop(); }
      const sw = wideSize(ws), sz = sw && size > sw * 1.25 ? sw * 1.05 : size; rows.push(row);
      for (let i = 0, s = 0; i < ws.length; i++) {
        if (i < ws.length - 1 && ws[i + 1].x0 - ws[i].x1 < size * 2) continue;
        const g = ws.slice(s, i + 1), x0 = g[0].x0, x1 = g[g.length - 1].x1, n = g.reduce((a, w) => a + w.t.length, 0), at = x => { const y = bl[B + 0] + slope * (x - bl[A + 0]); return down ? [y, x] : [x, y]; }, p = at(x0), q = at(x1); s = i + 1;
        row.push({from: x0, to: x1, text: g.map(w => w.t).join(" "), conf: Math.round(g.reduce((a, w) => a + w.c * w.t.length, 0) / (n || 1)), x0: p[0], y0: p[1], x1: q[0], y1: q[1], size: sz, words: g.map(w => ({t: w.t, a: w.x0 - x0, b: w.x1 - x0}))});
      }
    })));
    return columns(rows.map(r => r.filter(real)).filter(r => r.length));
  }
  /* Words the reader passed over (a name in the page's heading, next to a logo it took for a picture): ink on paper, letter-sized and in a
     row, where no line was read. Gives a box for each such row, in the picture's pixels; size is how big letters are on this page */
  function unreadRows(cv, ls, size){
    const k = Math.max(1, size / 14), w = Math.round(cv.width / k), h = Math.round(cv.height / k), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(cv, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, n = w * h, g = new Uint8Array(n), hist = new Array(256).fill(0); for (let i = 0; i < n; i++) { g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; hist[g[i]]++; } c.width = c.height = 0;
    let m = 0, paper = 255; for (; paper > 1 && m < n * 0.35; paper--) m += hist[paper]; if (paper < 110) return [];
    const on = new Uint8Array(n), Z = size / k; for (let i = 0; i < n; i++) on[i] = g[i] < paper - 45 ? 1 : 0;
    ls.forEach(l => { const x0 = Math.max(0, Math.floor(Math.min(l.x0, l.x1) / k - Z * 0.5)), x1 = Math.min(w, Math.ceil(Math.max(l.x0, l.x1) / k + Z * 0.5)); for (let X = x0; X < x1; X++) { const t = (X * k - l.x0) / ((l.x1 - l.x0) || 1), b = (l.y0 + (l.y1 - l.y0) * Math.max(0, Math.min(1, t))) / k, s = l.size / k; for (let Y = Math.max(0, Math.floor(b - s * 1.05)); Y < Math.min(h, b + s * 0.45); Y++) on[Y * w + X] = 0; } });
    const bits = [], q = []; for (let i = 0; i < n; i++) { if (on[i] !== 1) continue; let x0 = w, x1 = 0, y0 = h, y1 = 0; on[i] = 2; q.push(i);
      while (q.length) { const p = q.pop(), X = p % w, Y = (p - X) / w; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; for (let b = Math.max(0, Y - 1); b <= Math.min(h - 1, Y + 1); b++) for (let a = Math.max(0, X - 1); a <= Math.min(w - 1, X + 1); a++) if (on[b * w + a] === 1) { on[b * w + a] = 2; q.push(b * w + a); } }
      const W = x1 - x0 + 1, H = y1 - y0 + 1; if (H > Z * 0.25 && H < Z * 2.2 && W < Z * 6 && W > 1 && x0 > 2 && x1 < w - 3) bits.push({x0, x1, y0, y1, n: 1}); if (bits.length > 4000) return []; }
    bits.sort((a, b) => a.x0 - b.x0); const rows = []; bits.forEach(b => { const r = rows.find(r => b.x0 - r.x1 < Z * 1.6 && Math.min(r.y1, b.y1) - Math.max(r.y0, b.y0) > Math.min(r.y1 - r.y0, b.y1 - b.y0) * 0.5 && Math.max(r.y1, b.y1) - Math.min(r.y0, b.y0) < Z * 2.4); if (r) { r.x1 = Math.max(r.x1, b.x1); r.y0 = Math.min(r.y0, b.y0); r.y1 = Math.max(r.y1, b.y1); r.n++; } else rows.push(Object.assign({}, b)); });
    // (a photo's grain isn't writing: round letters there's mostly paper)
    return rows.filter(r => { if (r.n < 3 || r.x1 - r.x0 < Z * 1.5) return false; let c = 0, a = 0; for (let Y = Math.max(0, r.y0 - 2); Y <= Math.min(h - 1, r.y1 + 2); Y++) for (let X = r.x0; X <= r.x1; X++) { a++; if (g[Y * w + X] > paper - 30) c++; } return c > a * 0.45; }).sort((a, b) => a.y0 - b.y0).slice(0, 16).map(r => ({x: r.x0 * k, y: r.y0 * k, w: (r.x1 - r.x0 + 1) * k, h: (r.y1 - r.y0 + 1) * k}));
  }
  async function readRest(cv, ls, opts){
    const size = median(ls.flatMap(l => Array(Math.min(120, l.text.length)).fill(l.size))); if (!size) return ls;
    for (const r of unreadRows(cv, ls, size)) {
      stop(opts.signal); const p = size * 0.6, x = Math.max(0, r.x - p), y = Math.max(0, r.y - p), c = document.createElement("canvas"); c.width = Math.ceil(Math.min(cv.width - x, r.w + p * 2)); c.height = Math.ceil(Math.min(cv.height - y, r.h + p * 2)); c.getContext("2d").drawImage(cv, -x, -y);
      const got = tessPage(await alone(() => tessRead(c, "6", opts.langs))).filter(l => l.conf >= 65 && [...l.text].filter(a => LETTERS.test(a)).length > 1); c.width = c.height = 0;
      got.forEach(l => { l.x0 += x; l.x1 += x; l.y0 += y; l.y1 += y; const at = ls.findIndex(o => o.y0 > l.y0 + size * 0.5 || (Math.abs(o.y0 - l.y0) <= size * 0.5 && o.x0 > l.x0)); if (at < 0) ls.push(l); else ls.splice(at, 0, l); });
    }
    return ls;
  }
  async function readPage(cv, opts){
    opts = opts || {}; const N = native(), W = cv.width, H = cv.height, engine = N ? "apple" : "tesseract", low = N ? 35 : 50, t0 = opts.turn || 0;
    if (!inky(cv)) return {engine, conf: 0, lines: [], turn: 0, blank: true};
    const once = async (q, onProgress) => {
      stop(opts.signal); const t = turned(cv, q); let ls;
      if (N) {
        const r = await N.recognizeText({image: b64Of(t)}), k = r && r.width ? t.width / r.width : 1;
        // (Vision gives a box around each line: its letters stand about a fifth of it above its bottom edge)
        ls = ((r && r.lines) || []).map(l => { const x = (+l.x || 0) * k, y = (+l.y || 0) * k, w = (+l.width || 0) * k, h = (+l.height || 0) * k; return {text: String(l.text || "").trim(), conf: Math.round((+l.confidence || 0) * 100), x0: x, y0: y + h * 0.8, x1: x + w, y1: y + h * 0.8, size: h * 0.88, words: null}; }).filter(l => l.text && l.x1 > l.x0);
      } else {
        const g = await canvasOf(t), k = g.width / t.width;
        try { ls = tessPage(await alone(() => tessRead(g, "3", opts.langs, onProgress))); } finally { g.width = g.height = 0; }
        if (k !== 1) ls.forEach(l => { for (const a of ["x0", "y0", "x1", "y1", "size"]) l[a] /= k; l.words.forEach(w => { w.a /= k; w.b /= k; }); });
      }
      if (t !== cv) t.width = t.height = 0;
      return {q, conf: confOf(ls), lines: ls};
    };
    let best = await once(t0, opts.onProgress);
    if (best.conf < low) for (const q of [1, 3, 2, 0]) { if (q === t0) continue; const r = await once(q); if (r.conf > best.conf + 12) best = r; if (best.conf >= 70) break; }
    stop(opts.signal);
    if (!N && best.conf >= 60) { const t = turned(cv, best.q); try { await readRest(t, best.lines, opts); } finally { if (t !== cv) t.width = t.height = 0; } }
    // lines a hair bigger or smaller than the page's usual ones are the usual size
    const L = best.lines, usual = median(L.flatMap(l => Array(Math.min(120, l.text.length)).fill(l.size))); L.forEach(l => { if (Math.abs(l.size - usual) < usual * 0.16) l.size = usual; });
    L.forEach(l => { [l.x0, l.y0] = unturn(l.x0, l.y0, best.q, W, H); [l.x1, l.y1] = unturn(l.x1, l.y1, best.q, W, H); });
    return {engine, conf: best.conf, lines: L, turn: best.q};
  }

  async function readImage(src, opts){
    opts = opts || {}; stop(opts.signal);
    const r = await lines(src, opts); stop(opts.signal);
    return {text: textOf(r.lines), conf: confOf(r.lines), engine: r.engine, lines: r.lines.filter(real)};
  }
  // Too unsure to use. Apple's Vision gives only a few coarse confidences, and 0.3 for much that it reads correctly but that isn't
  // dictionary words (an equation, a code, a name), so its bar sits at that; Tesseract's is finer
  const unreadable = r => !r || r.conf < (r.engine === "apple" ? OCR.unreadableApple : OCR.unreadable);
  // A scanned PDF, page by page: each page drawn on the device and read. Returns pages shaped like aiPdfPages' ({n, lines: [{text,
  // size}]}), so the sections work the same way as for a PDF with real text
  async function readPdf(u8, opts){
    opts = opts || {}; const say = opts.onStatus || (() => {});
    await loadPdfJs();
    const doc = await window.pdfjsLib.getDocument({data: u8.slice(), ...PDF_OPTS}).promise, total = doc.numPages, n = Math.min(total, opts.maxPages || OCR.maxPages), pages = [];
    for (let i = 1; i <= n; i++) {
      stop(opts.signal);
      say(`Reading the words on page ${i} of ${n}${opts.name ? ` of ${opts.name}` : ""}…`);
      const page = await doc.getPage(i), v0 = page.getViewport({scale: 1}), vp = page.getViewport({scale: OCR.pagePx / Math.max(v0.width, v0.height)});
      const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
      await page.render({canvasContext: cx, viewport: vp}).promise;
      try { page.cleanup && page.cleanup(); } catch (e) {}
      const r = await readImage(cv, {signal: opts.signal, onProgress: p => say(`Reading the words on page ${i} of ${n}${opts.name ? ` of ${opts.name}` : ""}… ${Math.round(p * 100)}%`)});
      // the line's height stands in for its font size, so big lines are headings, as in a PDF with real text
      pages.push({n: i, lines: paras(r.lines).map(p => ({text: p.text, size: p.h})), conf: r.conf});
    }
    try { doc.destroy && doc.destroy(); } catch (e) {}
    const engine = native() ? "apple" : "tesseract";
    const text = pages.map(p => p.lines.map(l => l.text).join("\n\n")).join("\n\n"), all = pages.filter(p => p.lines.length);
    return {engine, pages, text, conf: all.length ? Math.round(all.reduce((a, p) => a + p.conf, 0) / all.length) : 0, cut: total > n, total};
  }
  // Started when a screen that reads pictures opens, so the reader is ready by the time the student presses the button (the first
  // start loads its engine and English data). Apple's reader needs no start. It closes again after a while idle, as usual
  function warm(lang){ try { if (lang ? native() : devNative && devNative() && DEVAI.kind === "apple") return; alone(() => tessWorker(langsOf(lang)).then(rest, () => {})); } catch (e) {} }
  return {supported, readImage, readPdf, readPage, LANGS, langsOf, textOf, paras, confOf, unreadable, OCR, warm, native: () => !!native()};
})();
if (window.__SB_TEST) window.SBOCR = SBOCR;
