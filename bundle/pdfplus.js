/* ===== module: 99-pdf-plus.js ===== */
/* The bigger parts of the PDF editor and PDF Tools, in a file of their own (bundle/pdfplus.js), loaded the first time one is used
   (loadPlus in 99-pdf-edit.js). Nothing here touches the app or the page: bytes and plain values in, bytes and plain values out.
   L is pdf-lib, LC the build of it that knows passwords, and K what the editor's own engine lends (pdeKit) */
window.SBPDFX = (function(){
"use strict";
/*PDFPLUS-START*/
const pdxAt = (L, doc, v) => v instanceof L.PDFRef ? doc.context.lookup(v) : v;
const pdxGet = (L, doc, d, k) => d instanceof L.PDFDict ? pdxAt(L, doc, d.get(L.PDFName.of(k))) : null;
const pdxNum = (L, v, or) => v instanceof L.PDFNumber ? v.asNumber() : or;

/* ---- Locked PDFs ----
   A PDF can have two passwords: one to open it, and its owner's, which lifts what the owner doesn't allow (changing it, printing it). A
   PDF can also open with no password and still have limits. Whoever has the right password may edit: the file is unlocked in memory and
   the rest of the editor works on that. Whoever hasn't is told so; the limits aren't worked around */
// MD5 and RC4, which older locked PDFs are checked with (nothing is kept safe by them here: this only reads what other apps wrote)
function pdxMd5(b){
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = b.length, m = new Uint8Array(((n + 8 >> 6) + 1) * 64), dv = new DataView(m.buffer); m.set(b); m[n] = 128; dv.setUint32(m.length - 8, n * 8, true);
  let h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
  for (let o = 0; o < m.length; o += 64) {
    let [a, x, c, d] = h;
    for (let i = 0; i < 64; i++) {
      const r = i >> 4, f = r === 0 ? (x & c) | (~x & d) : r === 1 ? (d & x) | (~d & c) : r === 2 ? x ^ c ^ d : c ^ (x | ~d), g = r === 0 ? i : r === 1 ? (5 * i + 1) % 16 : r === 2 ? (3 * i + 5) % 16 : 7 * i % 16;
      const t = (a + f + (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0) + dv.getInt32(o + g * 4, true)) | 0, s = S[r * 4 + i % 4]; a = d; d = c; c = x; x = (x + ((t << s) | (t >>> (32 - s)))) | 0;
    }
    h = [h[0] + a | 0, h[1] + x | 0, h[2] + c | 0, h[3] + d | 0];
  }
  const out = new Uint8Array(16), ov = new DataView(out.buffer); h.forEach((v, i) => ov.setInt32(i * 4, v, true)); return out;
}
function pdxRc4(key, data){
  const s = Uint8Array.from({length: 256}, (_, i) => i), out = new Uint8Array(data.length); let j = 0;
  for (let i = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; const t = s[i]; s[i] = s[j]; s[j] = t; }
  for (let k = 0, i = 0, q = 0; k < data.length; k++) { i = (i + 1) & 255; q = (q + s[i]) & 255; const t = s[i]; s[i] = s[q]; s[q] = t; out[k] = data[k] ^ s[(s[i] + s[q]) & 255]; }
  return out;
}
const PDX_PAD = Uint8Array.from([0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a]);
const pdxCat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
const pdxSame = (a, b, n) => { for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; };
const pdxPad = b => pdxCat(b.subarray(0, 32), PDX_PAD).slice(0, 32);
// what the file says about its lock: {V, R, P, O, U, n (key length), id, meta}, or null when this can't read it
function pdxLock(L, doc){
  const T = doc.context.trailerInfo, d = pdxAt(L, doc, T.Encrypt), g = k => pdxGet(L, doc, d, k), str = v => v && v.asBytes ? v.asBytes() : null; if (!(d instanceof L.PDFDict)) return null;
  const f = g("Filter"), V = pdxNum(L, g("V"), 0), R = pdxNum(L, g("R"), 0), O = str(g("O")), U = str(g("U")), id = pdxAt(L, doc, T.ID); if (!f || f.decodeText() !== "Standard" || !O || !U || !R) return null;
  let n = pdxNum(L, g("Length"), V === 4 ? 128 : 40); if (n < 40) n *= 8; if (V === 4) n = 128;
  const em = g("EncryptMetadata"); return {V, R, P: pdxNum(L, g("P"), 0) | 0, O, U, n: R === 2 ? 5 : n / 8, id: id instanceof L.PDFArray && id.size() ? str(id.get(0)) || new Uint8Array(0) : new Uint8Array(0), meta: !(em && em.asBoolean && em.asBoolean() === false)};
}
// SHA-256, with the longer hashing newer files ask for (revision 6)
async function pdxHash(R, pw, salt, u){
  const S = globalThis.crypto.subtle, sha = async (n, b) => new Uint8Array(await S.digest("SHA-" + n, b)); let k = await sha(256, pdxCat(pw, salt, u)); if (R < 6) return k;
  for (let i = 0, last = 0; i < 64 || last > i - 32; i++) {
    const one = pdxCat(pw, k, u), all = new Uint8Array(one.length * 64); for (let j = 0; j < 64; j++) all.set(one, j * one.length);
    const e = new Uint8Array(await S.encrypt({name: "AES-CBC", iv: k.slice(16, 32)}, await S.importKey("raw", k.slice(0, 16), "AES-CBC", false, ["encrypt"]), all)).subarray(0, all.length);
    let m = 0; for (let j = 0; j < 16; j++) m += e[j]; last = e[e.length - 1]; k = await sha([256, 384, 512][m % 3], e);
  }
  return k.slice(0, 32);
}
/* Whose password it is: {user, owner}, each true or false (one password can be both), and open: the password that opens it, when the
   owner's tells it (older files) */
async function pdxWho(lk, pw){
  const s = String(pw || "");
  if (lk.R >= 5) {
    const b = new TextEncoder().encode(s.normalize("NFKC")).slice(0, 127), none = new Uint8Array(0), u = lk.U.slice(0, 48), same = async (X, more) => pdxSame(await pdxHash(lk.R, b, X.slice(32, 40), more), X, 32);
    return {user: await same(lk.U, none), owner: await same(lk.O, u)};
  }
  const b = Uint8Array.from(s, c => c.charCodeAt(0) & 255), p4 = Uint8Array.from([0, 8, 16, 24], k => lk.P >> k & 255), xor = (k, i) => k.map(v => v ^ i);
  const opens = padded => {
    let k = pdxMd5(pdxCat(padded, lk.O.subarray(0, 32), p4, lk.id, lk.R >= 4 && !lk.meta ? Uint8Array.from([255, 255, 255, 255]) : new Uint8Array(0))); if (lk.R >= 3) for (let i = 0; i < 50; i++) k = pdxMd5(k.subarray(0, lk.n)); k = k.slice(0, lk.n);
    if (lk.R === 2) return pdxSame(pdxRc4(k, PDX_PAD), lk.U, 32);
    let x = pdxMd5(pdxCat(PDX_PAD, lk.id)); for (let i = 0; i < 20; i++) x = pdxRc4(xor(k, i), x); return pdxSame(x, lk.U, 16);
  };
  let k = pdxMd5(pdxPad(b)); if (lk.R >= 3) for (let i = 0; i < 50; i++) k = pdxMd5(k.subarray(0, lk.n)); k = k.slice(0, lk.n);
  let inner = lk.O.slice(0, 32); if (lk.R === 2) inner = pdxRc4(k, inner); else for (let i = 19; i >= 0; i--) inner = pdxRc4(xor(k, i), inner);
  const owner = s !== "" && opens(inner);
  // (where the padding starts is where the password ends)
  let cut = 32; for (let i = 0; i <= 32; i++) if (pdxSame(inner.subarray(i), PDX_PAD, 32 - i)) { cut = i; break; }
  return {user: opens(pdxPad(b)), owner, open: owner ? String.fromCharCode(...inner.subarray(0, cut)) : undefined};
}
// what the owner allows, from the file's own flags
function pdxMay(lk){
  const P = lk.P, r3 = lk.R >= 3, m = {print: !!(P & 4), sharp: !r3 || !!(P & 2048), edit: !!(P & 8), copy: !!(P & 16), notes: !!(P & 32), form: !!(P & 32) || (r3 && !!(P & 256)), pages: !!(P & 8) || (r3 && !!(P & 1024))};
  return Object.assign(m, {all: Object.values(m).every(Boolean)});
}
/* A locked PDF, unlocked when the passwords given allow it. open: the one it was opened with ("" for none); owner: the one typed for
   changing it, if any. Returns {edit, form, notes: what may be changed; bytes: the unlocked file, when something may; lk, may, open,
   owner: the passwords as they turned out; any: what opened it was the owner's; wrong: the owner password given isn't this file's} */
async function pdxUnlock(LC, sweep, bytes, open, owner){
  const doc = await LC.PDFDocument.load(bytes, {updateMetadata: false, ignoreEncryption: true}), lk = pdxLock(LC, doc);
  if (!lk) throw Object.assign(new Error("This PDF is locked in a way Studyboard can't open for changes."), {code: "locked"});
  const a = await pdxWho(lk, open), b = owner != null ? await pdxWho(lk, owner) : null, may = pdxMay(lk), full = a.owner || !!(b && b.owner); if (b && !b.owner) return {wrong: true};
  if (!a.user && !a.owner) return {shut: true};
  const out = {lk, may, full, edit: full || may.edit, form: full || may.form || may.edit, notes: full || may.notes || may.edit, open: a.user ? String(open || "") : a.open != null ? a.open : null, owner: a.owner ? open : b && b.owner ? owner : null};
  // opened with the owner's password, and nobody said what the other one is (or whether there is one)
  if (out.open == null) out.open = (await pdxWho(lk, "")).user ? "" : open;
  if (!out.form) return out;
  const plain = await LC.PDFDocument.load(bytes, {password: String(open || "") || (b ? owner : ""), updateMetadata: false, ignoreEncryption: true});
  // (the unlocked file is written without the lock, and without the old file's lists that mention it)
  await sweep(LC, plain); out.bytes = await plain.save({useObjectStreams: false, updateFieldAppearances: false}); return out;
}
/* The lock put back on a changed copy: the same passwords and limits (as AES-256, whatever it was). Without the owner's password, the
   copy gets one nobody knows, so its limits stay */
async function pdxRelock(LC, sweep, bytes, un){
  const m = un.may, doc = await LC.PDFDocument.load(bytes, {updateMetadata: false}), rnd = () => [...globalThis.crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join("");
  doc.encrypt({userPassword: un.open || "", ownerPassword: un.owner || (m.all && un.open ? un.open : rnd()), permissions: {printing: m.print ? (m.sharp ? "highResolution" : "lowResolution") : false, modifying: m.edit, copying: m.copy, annotating: m.notes, fillingForms: m.form, contentAccessibility: true, documentAssembly: m.pages}});
  await sweep(LC, doc); return doc.save();
}
/*PDFPLUS-END*/
return {unlock: pdxUnlock, relock: pdxRelock};
})();
/* ===== module: 99-pdf-word.js ===== */
/* PDF to Word: what's drawn on a page besides its words (in bundle/pdfplus.js, with 99-pdf-plus.js). A PDF has no tables, underlines,
   links or charts: only lines, boxes and letters at places. This reads PDF.js's list of what it draws and works out what each thing is,
   so pdtParagraphs (99-pdf-tools.js) can put it where it belongs. Places are in points, y up the page, as the page is read.
   T: what 99-pdf-tools.js lends: {rows, runs, text, add, wide} (pdtRows, pdtSegRuns, pdtSegText, pdtAddRuns, pdtWide) */
(function(){
"use strict";
/*PDFWORD-START*/
const pdwMul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const pdwHex = v => { if (typeof v === "string") return /^#[0-9a-f]{6}$/i.test(v) ? v.slice(1).toLowerCase() : null; if (v && v.length >= 3 && Number.isFinite(v[0])) return [v[0], v[1], v[2]].map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join(""); return null; };
const pdwLum = c => { const v = parseInt(c, 16); return ((v >> 16 & 255) * 0.299 + (v >> 8 & 255) * 0.587 + (v & 255) * 0.114) / 255; };
const pdwWhite = c => !!c && pdwLum(c) > 0.975;
const pdwMix = (c, a) => !c || !(a < 1) ? c : [16, 8, 0].map(s => Math.round((parseInt(c, 16) >> s & 255) * a + 255 * (1 - a)).toString(16).padStart(2, "0")).join("");
const pdwBox = (a, b) => ({x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1)});
const pdwNear = (a, b, d) => a.x0 <= b.x1 + d && b.x0 <= a.x1 + d && a.y0 <= b.y1 + d && b.y0 <= a.y1 + d;
const pdwIn = (b, it, d) => { const x = it.x + (it.w || 0) / 2, y = it.y + it.fs * 0.3; d = d || 0; return x > b.x0 - d && x < b.x1 + d && y > b.y0 - d && y < b.y1 + d; };
const pdwMid = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

// What a page draws: straight lines, filled boxes, other shapes, pictures, and the color of each stretch of letters.
// VT: from the PDF's places to the page as it's seen; fm(font): how big a unit of a font's widths is (1/1000, except for odd fonts)
function pdwDraw(ol, O, VT, W, H, fm){
  const out = {lines: [], fills: [], shapes: [], pics: [], inks: []}, st = [], F = new Set([O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke]), S = new Set([O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke]);
  let s = {m: VT, fill: "000000", line: "000000", fa: 1, lw: 1, clip: {x0: 0, y0: 0, x1: W, y1: H}, fs: 0, fm: 0.001, ch: 0, wd: 0, hs: 1, ld: 0, rise: 0, mode: 0}, tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, clip = false, skip = 0;
  const at = (px, py, m) => { m = m || s.m; return [m[0] * px + m[2] * py + m[4], H - (m[1] * px + m[3] * py + m[5])]; };
  const boxOf = ps => { let b = {x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9}; for (const [a, c] of ps) { if (a < b.x0) b.x0 = a; if (a > b.x1) b.x1 = a; if (c < b.y0) b.y0 = c; if (c > b.y1) b.y1 = c; } return b; };
  const cut = b => { const c = s.clip, r = {x0: Math.max(b.x0, c.x0), y0: Math.max(b.y0, c.y0), x1: Math.min(b.x1, c.x1), y1: Math.min(b.y1, c.y1)}; return r.x1 - r.x0 > -0.01 && r.y1 - r.y0 > -0.01 ? r : null; };
  const line = (b, c, w) => { const r = cut(b); if (!r || pdwWhite(c)) return; const h = r.x1 - r.x0 >= r.y1 - r.y0; if ((h ? r.x1 - r.x0 : r.y1 - r.y0) < 2) return; out.lines.push(h ? {h: true, at: (r.y0 + r.y1) / 2, a: r.x0, b: r.x1, w, c} : {h: false, at: (r.x0 + r.x1) / 2, a: r.y0, b: r.y1, w, c}); };
  const shape = (b, o) => { const r = cut(b); if (r) out.shapes.push(Object.assign(r, o)); };
  function path(d, fn){
    const fill = F.has(fn), stroke = S.has(fn); if (!fill && !stroke) return;
    const subs = []; let p = [], an = [], curve = 0; const end = () => { if (p.length > 1) subs.push({p, curve, an}); p = []; an = []; curve = 0; };
    for (let i = 0; i < d.length;) {
      const op = d[i++];
      if (op === 0) { end(); p = [at(d[i], d[i + 1])]; an.push(p[0]); i += 2; } else if (op === 1) { p.push(at(d[i], d[i + 1])); an.push(p[p.length - 1]); i += 2; }
      else if (op === 2 || op === 3) { curve++; for (let k = op; k < 5; k++, i += 2) p.push(at(d[i], d[i + 1])); an.push(p[p.length - 1]); }
      else if (op === 4) { if (p.length) p.push(p[0]); } else break;
    }
    end();
    const k = Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2])) || 1, lw = Math.max(0.1, s.lw * k), fc = s.fill && pdwMix(s.fill, s.fa);
    for (const u of subs) {
      const b = boxOf(u.p), w = b.x1 - b.x0, h = b.y1 - b.y0, flat = !u.curve && u.p.every((q, i) => !i || Math.abs(q[0] - u.p[i - 1][0]) < 0.4 || Math.abs(q[1] - u.p[i - 1][1]) < 0.4), rect = flat && u.p.every(q => Math.min(Math.abs(q[0] - b.x0), Math.abs(q[0] - b.x1)) < 0.4 && Math.min(Math.abs(q[1] - b.y0), Math.abs(q[1] - b.y1)) < 0.4);
      // (a box with round corners: four curves, and where they meet the sides they're on the box's edge)
      const round = u.curve === 4 && u.an.length > 7 && w > 30 && h > 12 && u.an.every(q => Math.min(Math.abs(q[0] - b.x0), Math.abs(q[0] - b.x1), Math.abs(q[1] - b.y0), Math.abs(q[1] - b.y1)) < 0.6);
      if (fill && (w > 0.05 || h > 0.05)) {
        if (rect && Math.min(w, h) <= 2.6) line(b, fc || "808080", Math.max(0.25, Math.min(w, h)));
        else if (rect && fc) { const r = cut(b); if (r && !pdwWhite(fc) && r.x1 - r.x0 > 1 && r.y1 - r.y0 > 1) out.fills.push(Object.assign(r, {c: fc, edge: stroke})); }
        else if (!pdwWhite(fc)) shape(b, {n: u.p.length, round, fill: fc});
      }
      if (stroke && !pdwWhite(s.line)) {
        if (u.curve) shape(b, {n: u.p.length, round, line: {c: s.line || "808080", w: lw}}); else for (let i = 1; i < u.p.length; i++) { const e = boxOf([u.p[i - 1], u.p[i]]); if (e.x1 - e.x0 < 0.4 || e.y1 - e.y0 < 0.4) line(e, s.line || "808080", lw); else shape(e, {n: 2, diag: true}); }
      }
    }
  }
  ol.fnArray.forEach((fn, k) => {
    const a = ol.argsArray[k];
    if (fn === O.beginAnnotation) { skip++; return; } if (fn === O.endAnnotation) { skip--; return; } if (skip > 0) return;
    if (fn === O.save) st.push(s); else if (fn === O.restore) { if (st.length) s = st.pop(); } else if (fn === O.transform) s = Object.assign({}, s, {m: pdwMul(s.m, a)});
    else if (fn === O.paintFormXObjectBegin) { st.push(s); if (a && a[0]) s = Object.assign({}, s, {m: pdwMul(s.m, a[0])}); if (a && a[1]) { const b = a[1], r = cut(boxOf([at(b[0], b[1]), at(b[2], b[3]), at(b[0], b[3]), at(b[2], b[1])])); s = Object.assign({}, s, {clip: r || {x0: 0, y0: 0, x1: 0, y1: 0}}); } } else if (fn === O.paintFormXObjectEnd) { if (st.length) s = st.pop(); }
    else if (fn === O.setFillRGBColor) s = Object.assign({}, s, {fill: pdwHex(a[0]) || pdwHex(a)}); else if (fn === O.setStrokeRGBColor) s = Object.assign({}, s, {line: pdwHex(a[0]) || pdwHex(a)});
    else if (fn === O.setFillColorN) s = Object.assign({}, s, {fill: null}); else if (fn === O.setStrokeColorN) s = Object.assign({}, s, {line: null}); else if (fn === O.setLineWidth) s = Object.assign({}, s, {lw: a[0]});
    else if (fn === O.setGState) { const o = {}; (a[0] || []).forEach(([n, v]) => { if (n === "LW") o.lw = v; else if (n === "ca") o.fa = v; else if (n === "Font" && v) o.fs = v[1]; }); s = Object.assign({}, s, o); }
    else if (fn === O.clip || fn === O.eoClip) clip = true;
    else if (fn === O.constructPath) {
      const d = a[1] && a[1][0], mm = a[2]; if (d && typeof d.length === "number") path(d, a[0]);
      if (clip) { clip = false; if (mm) s = Object.assign({}, s, {clip: cut(boxOf([at(mm[0], mm[1]), at(mm[2], mm[3]), at(mm[0], mm[3]), at(mm[2], mm[1])])) || {x0: 0, y0: 0, x1: 0, y1: 0}}); }
    }
    else if (fn === O.shadingFill) { const c = s.clip; if ((c.x1 - c.x0) * (c.y1 - c.y0) < W * H * 0.9) out.shapes.push(Object.assign({}, c, {n: 9})); }
    else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject || fn === O.paintImageMaskXObject || fn === O.paintImageXObjectRepeat || fn === O.paintImageMaskXObjectGroup || fn === O.paintImageMaskXObjectRepeat) { const b = cut(boxOf([at(0, 0), at(1, 0), at(0, 1), at(1, 1)])); if (b && b.x1 - b.x0 > 4 && b.y1 - b.y0 > 4) out.pics.push(b); }
    else if (fn === O.beginText) { tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; }
    else if (fn === O.setFont) s = Object.assign({}, s, {fs: a[1], fm: fm ? fm(a[0]) : 0.001}); else if (fn === O.setCharSpacing) s = Object.assign({}, s, {ch: a[0]}); else if (fn === O.setWordSpacing) s = Object.assign({}, s, {wd: a[0]}); else if (fn === O.setHScale) s = Object.assign({}, s, {hs: a[0] / 100});
    else if (fn === O.setLeading) s = Object.assign({}, s, {ld: a[0]}); else if (fn === O.setTextRise) s = Object.assign({}, s, {rise: a[0]}); else if (fn === O.setTextRenderingMode) s = Object.assign({}, s, {mode: a[0]});
    else if (fn === O.setTextMatrix) { tm = Array.from(a.length === 6 ? a : a[0]); x = y = lx = ly = 0; }
    else if (fn === O.moveText || fn === O.setLeadingMoveText) { if (fn === O.setLeadingMoveText) s = Object.assign({}, s, {ld: -a[1]}); x = lx += a[0]; y = ly += a[1]; } else if (fn === O.nextLine) { x = lx; y = ly += -s.ld; }
    else if (fn === O.showText) {
      let n = 0, ink = false; const gl = []; for (const g of a[0] || []) { if (typeof g === "number") n -= g * s.fs / 1000; else if (g) { const w = g.width * s.fm * s.fs; if (String(g.unicode || (g.isSpace ? "" : "x")).trim()) { ink = true; gl.push(n, n + w, g.unicode || ""); } n += w + s.ch + (g.isSpace ? s.wd : 0); } }
      const m = pdwMul(s.m, tm), p = at(x, y + s.rise, m), q = at(x + n * s.hs, y + s.rise, m); x += n * s.hs; if (!ink) return;
      const how = s.mode & 3, c = s.mode === 3 || s.mode === 7 ? "" : how === 1 ? s.line : pdwMix(s.fill, s.fa);
      if (Math.abs(p[1] - q[1]) < 2 && q[0] > p[0]) { const k = (q[0] - p[0]) / (n * s.hs || 1) * s.hs; for (let i = 0; i < gl.length; i += 3) { gl[i] = p[0] + gl[i] * k; gl[i + 1] = p[0] + gl[i + 1] * k; } out.inks.push({x0: p[0], x1: q[0], y: p[1], c, hide: c === "", gl}); }
    }
  });
  return out;
}

// A piece of text cut in two near x (at a space if there's one close by), from how wide its letters usually are
function pdwCut(it, x, T){
  const all = T.wide(it.str) || 1, want = (x - it.x) / (it.w || 1) * all; let n = 0, best = 0, d = 1e9;
  for (let i = 0; i <= it.str.length; i++) { const e = Math.abs(n - want) + (/\s/.test(it.str[i - 1] || "") || /\s/.test(it.str[i] || "") ? 0 : i && i < it.str.length ? 1.6 : 0); if (e < d) { d = e; best = i; } n += i < it.str.length ? T.wide(it.str[i]) : 0; }
  const a = it.str.slice(0, best), b = it.str.slice(best); if (!a.trim() || !b.trim()) return null;
  const w = it.w * T.wide(a) / all; return [Object.assign({}, it, {str: a, w}), Object.assign({}, it, {str: b, x: it.x + w, w: it.w - w})];
}
// The stretch of a piece from x0 to x1 gets what's in o; the rest of it stays as it is
function pdwMark(its, i, x0, x1, o, T){
  let it = its[i], at = i; const e = Math.max(1, it.fs * 0.15);
  // (the space beside the marked words isn't marked)
  const space = (a, b, back) => { const sp = a.fs * 0.27; if (!back && /^\s/.test(b.str)) { b.str = b.str.replace(/^\s+/, ""); a.str += " "; b.x += sp; b.w -= sp; } if (back && /\s$/.test(a.str)) { a.str = a.str.replace(/\s+$/, ""); b.str = " " + b.str; a.w -= sp; } };
  if (x0 > it.x + e && x0 < it.x + it.w - e) { const c = pdwCut(it, x0, T); if (c) { space(c[0], c[1]); its.splice(i, 1, ...c); at = i + 1; it = c[1]; } else if (x0 > it.x + it.w / 2) return; }
  if (x1 > it.x + e && x1 < it.x + it.w - e) { const c = pdwCut(it, x1, T); if (c) { space(c[0], c[1], true); its.splice(at, 1, ...c); it = its[at]; } else if (x1 < it.x + it.w / 2) return; }
  Object.assign(it, o);
}
// Each piece's color. PDF.js gives words of two colors as one piece when nothing else changes between them: it's cut where the color does
function pdwPaint(its, inks, T){
  const by = new Map(); inks.forEach(k => { const y = Math.round(k.y / 2); if (!by.has(y)) by.set(y, []); by.get(y).push(k); });
  for (let i = 0; i < its.length; i++) {
    const it = its[i]; if (!(it.w > 0)) continue; const y = Math.round(it.y / 2);
    const on = [y - 1, y, y + 1].flatMap(k => by.get(k) || []).filter(k => Math.abs(k.y - it.y) < Math.max(1, it.fs * 0.15) && Math.min(k.x1, it.x + it.w) - Math.max(k.x0, it.x) > Math.min(1, it.w * 0.3)).sort((a, b) => a.x0 - b.x0); if (!on.length) continue;
    const seg = []; on.forEach(k => { const l = seg[seg.length - 1]; if (l && l.c === k.c) l.x1 = Math.max(l.x1, k.x1); else seg.push({c: k.c, x0: k.x0, x1: k.x1}); });
    let cur = it; for (let k = 0; k < seg.length; k++) { const c = seg[k].c; let rest = null; if (k < seg.length - 1) { const two = pdwCut(cur, (seg[k].x1 + seg[k + 1].x0) / 2, T); if (two) { const p = its.indexOf(cur); its.splice(p, 1, ...two); cur = two[0]; rest = two[1]; i++; } } if (c === "") cur.hide = true; else if (c) cur.c = c; if (!rest) break; cur = rest; }
  }
}
// "S L E E P" is a word with room between its letters: one word again, with the room kept as the letters' spacing (ls)
function pdwSpaced(its, inks){
  its.forEach(it => {
    const t = it.str.trim().split(/\s+/); if (t.length < 5 || t.filter(x => [...x].length === 1).length < t.length * 0.75) return;
    const on = inks.filter(k => Math.abs(k.y - it.y) < 1 && k.x0 > it.x - 1 && k.x1 < it.x + it.w + it.fs).flatMap(k => { const o = []; for (let i = 0; i < k.gl.length; i += 3) o.push([k.gl[i], k.gl[i + 1], k.gl[i + 2]]); return o; }).sort((a, b) => a[0] - b[0]); if (on.map(g => g[2]).join("").replace(/\s/g, "") !== it.str.replace(/\s/g, "")) return;
    const gaps = on.slice(1).map((g, i) => g[0] - on[i][1]), m = pdwMid(gaps); if (m < it.fs * 0.06) return; it.str = on.map((g, i) => (i && gaps[i - 1] > m + it.fs * 0.16 ? " " : "") + g[2]).join(""); it.ls = Math.round(m * 4) / 4;
  });
}
// Lines drawn in bits (a table's borders, cell by cell) as whole ones
function pdwJoin(lines, h){
  const out = []; lines.filter(l => l.h === h).sort((a, b) => a.at - b.at || a.a - b.a).forEach(l => {
    for (let k = out.length - 1; k >= 0 && l.at - out[k].at < 1.4; k--) { const q = out[k]; if (l.a <= q.b + 2.8 && l.b >= q.a - 2.8) { q.a = Math.min(q.a, l.a); q.b = Math.max(q.b, l.b); q.src.push(l); q.w = Math.max(q.w, l.w); return; } }
    out.push({h, at: l.at, a: l.a, b: l.b, w: l.w, c: l.c, src: [l]});
  });
  return out;
}
const pdwSteps = (vs, d) => { const out = []; vs.slice().sort((a, b) => a - b).forEach(v => { const l = out[out.length - 1]; if (l && v - l[l.length - 1] < d) l.push(v); else out.push([v]); }); return out.map(l => l.reduce((a, b) => a + b, 0) / l.length); };

// A table's cell: its words as paragraphs, and how they sit in it
function pdwCell(its, b, T){
  const rows = T.rows(its), w = b.x1 - b.x0, out = []; if (!rows.length) return {paras: []};
  const ends = rows.map(r => ({l: r.segs[0].x0 - b.x0, r: b.x1 - r.segs[r.segs.length - 1].x1, r0: r})), pad = Math.max(2, Math.min(...ends.map(e => Math.min(e.l, e.r)))), pitch = pdwMid(rows.slice(1).map((r, k) => rows[k].y - r.y)) || rows[0].fs * 1.2;
  const lead = Math.min(...ends.map(e => e.l)), al = ends.every(e => Math.abs(e.l - e.r) < Math.max(3, w * 0.06) && e.l > pad + 1) || ends.every(e => Math.abs(e.l - e.r) < 2.5) && ends.some(e => e.l > w * 0.12) ? "center" : ends.every(e => e.r < 12 && e.l > e.r + 8) && (rows.length === 1 || Math.max(...ends.map(e => e.l)) - Math.min(...ends.map(e => e.l)) > 4) ? "right" : "";
  rows.forEach((r, k) => {
    let runs = []; r.segs.forEach((s, n) => T.add(runs, (n ? [{t: " "}] : []).concat(T.runs(s)))); if (!runs.length) return;
    const p = rows[k - 1], t = runs.map(q => q.t).join(""), one = r.segs[0].items[0], first = (/^\S+/.exec(one.str.trimStart()) || [""])[0], need = one.w > 0 ? one.w * Math.min(1, T.wide(first) / (T.wide(one.str) || 1)) : 0, mark = /^([\u2022\u25cf\u25aa\uf0b7\u2610\u2611\u2612]|\d{1,2}[.)]|[a-z][.)])\s/.test(t);
    const before = out.length ? out[out.length - 1].runs.map(q => q.t).join("") : "", goes = /^[a-zà-ÿ(]/.test(t) && !mark && /[a-zà-ÿ,\d]$/.test(before) && p.segs[p.segs.length - 1].x1 - p.segs[0].x0 > w * 0.5 && p.y - r.y < pitch * 1.35;
    const isNew = !goes && (!out.length || mark || p.y - r.y > pitch * 1.35 || Math.abs(p.fs - r.fs) > p.fs * 0.15 || b.x1 - pad - p.segs[p.segs.length - 1].x1 + (al === "center" ? -(p.segs[0].x0 - b.x0 - pad) + (p.segs[0].x0 - b.x0 - pad) * 2 : 0) > need + p.fs * 0.6);
    if (isNew) out.push({runs, fs: r.fs}); else { const l = out[out.length - 1].runs, e = l[l.length - 1]; if (/[a-z]-$/.test(e.t) && /^[a-z]/.test(t)) e.t = e.t.slice(0, -1); else if (!/[-–—/]$/.test(e.t)) e.t += " "; T.add(l, runs); }
  });
  const last = rows[rows.length - 1], up = b.y1 - rows[0].y - rows[0].fs * 0.75, down = last.y - last.fs * 0.22 - b.y0; if (al) out.forEach(p => { p.al = al; }); if (rows.length > 2) out.forEach(p => { p.line = Math.max(1, Math.min(2, Math.round(pitch / p.fs / 1.17 * 20) / 20)); });
  return {paras: out, lead: al ? null : lead, up: Math.max(0, b.y1 - rows[0].y - rows[0].fs * 0.95), va: b.y1 - b.y0 < (rows[0].y - last.y) + last.fs * 2.4 ? "" : up > 5 && Math.abs(up - down) < Math.max(3, (up + down) * 0.2) ? "center" : up > down + 8 && down < 8 ? "bottom" : ""};
}
// Tables with lines around their cells: lines that cross make a grid; where a line between two cells is missing, they're one cell.
// What a table uses is taken off the page (G, its)
function pdwGrids(G, its, W, H, T){
  const hs = pdwJoin(G.lines, true), vs = pdwJoin(G.lines, false), all = hs.concat(vs), tables = [], boxes = []; if (all.length > 4000) return {tables, boxes, lines: all};
  const up = all.map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  hs.forEach((h, i) => vs.forEach((v, j) => { if (v.at > h.a - 3 && v.at < h.b + 3 && h.at > v.a - 3 && h.at < v.b + 3) up[root(i)] = root(hs.length + j); }));
  const sets = new Map(); all.forEach((l, i) => { const r = root(i); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(l); });
  const gone = new Set(), comps = [...sets.values()].map(ls => ({ls, h: ls.filter(l => l.h), v: ls.filter(l => !l.h)})).filter(c => c.h.length && c.v.length && c.h.length + c.v.length > 2).map(c => Object.assign(c, {x0: Math.min(...c.h.map(l => l.a), ...c.v.map(l => l.at)), x1: Math.max(...c.h.map(l => l.b), ...c.v.map(l => l.at)), y0: Math.min(...c.v.map(l => l.a), ...c.h.map(l => l.at)), y1: Math.max(...c.v.map(l => l.b), ...c.h.map(l => l.at))})).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
  for (const c of comps) {
    if (c.x1 - c.x0 < 20 || c.y1 - c.y0 < 9 || tables.some(t => c.x0 > t.x0 - 2 && c.x1 < t.x1 + 2 && c.y0 > t.y0 - 2 && c.y1 < t.y1 + 2)) continue;
    const inside = its.filter(it => pdwIn(c, it)), xs = pdwSteps(c.v.map(l => l.at), 3.4), ys = pdwSteps(c.h.map(l => l.at), 3.4).reverse();
    // a side left open: the lines across go on past the last line down (and there are words there)
    if (xs[0] - c.x0 > 8 && inside.some(it => it.x + it.w / 2 < xs[0])) xs.unshift(c.x0); if (c.x1 - xs[xs.length - 1] > 8 && inside.some(it => it.x + it.w / 2 > xs[xs.length - 1])) xs.push(c.x1);
    if (c.y1 - ys[0] > 8 && inside.some(it => it.y + it.fs * 0.3 > ys[0])) ys.unshift(c.y1); if (ys[ys.length - 1] - c.y0 > 8 && inside.some(it => it.y + it.fs * 0.3 < ys[ys.length - 1])) ys.push(c.y0);
    const nc = xs.length - 1, nr = ys.length - 1; if (nc < 1 || nr < 1) continue;
    const near = G.shapes.concat(G.pics).filter(s => pdwNear(s, c, 2)), b0 = {x0: xs[0], x1: xs[nc], y0: ys[nr], y1: ys[0]};
    const own = G.fills.filter(f => f.x0 > c.x0 - 3 && f.x1 < c.x1 + 3 && f.y0 > c.y0 - 3 && f.y1 < c.y1 + 3);
    if (nc * nr === 1) { boxes.push(Object.assign(b0, {ls: c.ls, inside, near, fills: own})); continue; }
    const cellOf = (x, y) => { let i = -1, j = -1; for (let k = 0; k < nc; k++) if (x >= xs[k] - 1 && x <= xs[k + 1] + 1) { j = k; break; } for (let k = 0; k < nr; k++) if (y <= ys[k] + 1 && y >= ys[k + 1] - 1) { i = k; break; } return i < 0 || j < 0 ? null : [i, j]; };
    const words = new Set(inside.map(it => cellOf(it.x + it.w / 2, it.y + it.fs * 0.3)).filter(Boolean).map(String)), wd = pdwMid(xs.slice(1).map((v, k) => v - xs[k])), hg = pdwMid(ys.slice(1).map((v, k) => ys[k] - v)), small = Math.min(wd, hg), squared = nc > 7 && nr > 7 && wd < 30 && hg < 30 && Math.abs(wd - hg) < 1.5;
    // graph paper, and a chart with a grid behind it, aren't tables
    const loose = own.filter(f => !(xs.some(v => Math.abs(v - f.x0) < 3.5) && ys.some(v => Math.abs(v - f.y1) < 3.5))).length;
    if (nc > 40 || nr > 300 || ((small < 11 || squared) && words.size < nc * nr * 0.2) || ((near.filter(s => !s.diag || s.n > 2).length > 1 || loose > 1) && words.size < nc * nr * 0.3)) continue;
    const has = (ls, v, p) => ls.some(l => Math.abs(l.at - v) < 3.4 && l.a <= p + 0.5 && l.b >= p - 0.5), mx = j => (xs[j] + xs[j + 1]) / 2, my = i => (ys[i] + ys[i + 1]) / 2;
    const fillAt = (i, j) => { const f = own.filter(q => q.x0 < xs[j] + 4 && q.x1 > xs[j + 1] - 4 && q.y0 < my(i) && q.y1 > my(i)).pop(); return f ? f.c : ""; };
    // cells with no line between them are one
    const cu = Array.from({length: nc * nr}, (_, k) => k), cr = k => { while (cu[k] !== k) k = cu[k] = cu[cu[k]]; return k; };
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { if (j < nc - 1 && !has(c.v, xs[j + 1], my(i)) && fillAt(i, j) === fillAt(i, j + 1)) cu[cr(i * nc + j)] = cr(i * nc + j + 1); if (i < nr - 1 && !has(c.h, ys[i + 1], mx(j)) && fillAt(i, j) === fillAt(i + 1, j)) cu[cr(i * nc + j)] = cr((i + 1) * nc + j); }
    const groups = new Map(); for (let k = 0; k < nc * nr; k++) { const r = cr(k); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(k); }
    const cells = []; for (const ks of groups.values()) { const is = ks.map(k => Math.floor(k / nc)), js = ks.map(k => k % nc), r = Math.min(...is), c0 = Math.min(...js), rs = Math.max(...is) - r + 1, cs = Math.max(...js) - c0 + 1; if (rs * cs === ks.length) cells.push({r, c: c0, rs, cs}); else ks.forEach(k => cells.push({r: Math.floor(k / nc), c: k % nc, rs: 1, cs: 1})); }
    if (cells.length < 2) { boxes.push(Object.assign(b0, {ls: c.ls, inside, near, fills: own})); continue; }
    // (boxes joined by arrows are a drawing: where the arrows go, there's nothing around the empty "cells")
    const out1 = (v, k) => k ? c.h.some(l => Math.abs(l.at - ys[k < 0 ? 0 : nr]) < 3.4 && l.a <= v + 0.5 && l.b >= v - 0.5) : false, loose2 = cells.filter(q => { const bare = (q.r === 0 && !out1(mx(q.c), -1) && xs.some((_, j) => j < nc && out1(mx(j), -1))) || (q.r + q.rs === nr && !out1(mx(q.c), 1) && xs.some((_, j) => j < nc && out1(mx(j), 1))); return bare && !inside.some(it => pdwIn({x0: xs[q.c], x1: xs[q.c + q.cs], y1: ys[q.r], y0: ys[q.r + q.rs]}, it)); }).length;
    if (loose2 > Math.max(1, cells.length * 0.25)) continue;
    // words that run over a line between two cells (PDF.js gives close ones as one piece) are cut there
    const mine = inside.slice(); for (let k = 0; k < mine.length; k++) { const it = mine[k]; for (const v of xs.slice(1, -1)) if (v > it.x + it.fs && v < it.x + it.w - it.fs && has(c.v, v, it.y + it.fs * 0.3)) { const two = pdwCut(it, v, T); if (two) { mine.splice(k, 1, ...two); k--; } break; } }
    const at = (i, j) => cells.find(q => i >= q.r && i < q.r + q.rs && j >= q.c && j < q.c + q.cs); cells.forEach(q => { q.its = []; });
    mine.forEach(it => { const p = cellOf(it.x + it.w / 2, it.y + it.fs * 0.3); if (p) at(p[0], p[1]).its.push(it); });
    cells.forEach(q => { const b = {x0: xs[q.c], x1: xs[q.c + q.cs], y1: ys[q.r], y0: ys[q.r + q.rs]}; Object.assign(q, pdwCell(q.its, b, T), {fill: fillAt(q.r, q.c), no: [!has(c.h, b.y1, mx(q.c)) && "top", !has(c.v, b.x0, my(q.r)) && "left", !has(c.h, b.y0, mx(q.c)) && "bottom", !has(c.v, b.x1, my(q.r)) && "right"].filter(Boolean)}); delete q.its; });
    tables.push(Object.assign(b0, {cols: xs.slice(1).map((v, k) => v - xs[k]), tall: ys.slice(1).map((v, k) => ys[k] - v), cells, line: {w: pdwMid(c.ls.map(l => l.w)), c: c.ls[0].c}}));
    inside.forEach(it => gone.add(it)); c.ls.forEach(l => l.src.forEach(q => gone.add(q))); own.forEach(f => gone.add(f));
  }
  pdwDrop(G, its, gone); return {tables, boxes, lines: all.filter(l => !l.src.every(q => gone.has(q)))};
}
function pdwDrop(G, its, gone){ ["lines", "fills", "shapes", "pics"].forEach(k => { G[k] = G[k].filter(q => !gone.has(q)); }); const k = its.filter(it => !gone.has(it)); its.splice(0, its.length, ...k); }

// Tables with lines only across (between rows, or just above and below), or with colored rows and no lines: the columns come from the
// gaps between the words
function pdwRuled(G, its, W, H, T){
  const tables = [], gone = new Set(), sets = [], mid = it => it.x + (it.w || 0) / 2, up = it => it.y + it.fs * 0.3;
  const same = (q, l, d) => Math.abs(q[0].a - l.a) < d && Math.abs(q[0].b - l.b) < d, band = (ls, k) => its.filter(it => !gone.has(it) && mid(it) > ls[0].a - 4 && mid(it) < ls[0].b + 4 && up(it) < ls[k].at && up(it) > ls[k + 1].at);
  pdwJoin(G.lines, true).filter(l => l.b - l.a > 80).sort((a, b) => b.at - a.at).forEach(l => { const q = sets.find(q => same(q, l, 1.6) && q[q.length - 1].at - l.at < H * 0.5); if (q) q.push(l); else sets.push([l]); });
  // the longest run of lines, with words in every gap between them, that makes a table
  const tryRun = (ls, bare) => { for (let i = 0; i < ls.length - 1;) { const bands = []; let j = i, t = null; while (j < ls.length - 1) { const b = band(ls, j); if (!b.length) break; bands.push(b); j++; } for (; j > i && !t; j--) { const some = bands.slice(0, j - i); t = make(ls.slice(i, j + 1), some, bare); if (t) { tables.push(t); some.flat().concat(t.took || []).forEach(it => gone.add(it)); ls.slice(i, j + 1).forEach(l => l.src.forEach(q => gone.add(q))); i = j; break; } } if (!t) i++; } };
  sets.forEach(ls => tryRun(ls, false));
  // colored rows: fills side by side are one row, and rows as wide as each other are a table's. A row without a color can be between or after them
  const rowF = []; G.fills.filter(f => !gone.has(f) && f.y1 - f.y0 > 7 && f.y1 - f.y0 < 90).sort((a, b) => b.y1 - a.y1 || a.x0 - b.x0).forEach(f => { const r = rowF.find(q => Math.abs(q.y1 - f.y1) < 1.2 && Math.abs(q.y0 - f.y0) < 1.2 && f.x0 - q.b < 2.5 && f.x0 > q.a); if (r) { r.b = Math.max(r.b, f.x1); r.src.push(f); } else rowF.push({a: f.x0, b: f.x1, y0: f.y0, y1: f.y1, src: [f]}); });
  const fsets = []; rowF.filter(r => r.b - r.a > 80).forEach(r => { const q = fsets.find(q => same(q, r, 2) && q[q.length - 1].y0 - r.y1 < Math.max(40, (r.y1 - r.y0) * 4)); if (q) q.push(r); else fsets.push([r]); });
  fsets.forEach(fs => {
    const ls = [], edge = at => { if (!ls.length || ls[ls.length - 1].at - at > 1.5) ls.push({at, a: fs[0].a, b: fs[0].b, w: 0, c: "", src: []}); }, last = fs[fs.length - 1], h = last.y1 - last.y0; fs.forEach(f => { edge(f.y1); edge(f.y0); }); const some = ls.slice();
    const rows = T.rows(its.filter(it => !gone.has(it) && mid(it) > fs[0].a && mid(it) < fs[0].b && up(it) < last.y0)); let y = last.y0, n = 0; for (const r of rows) { if (r.items.length < 2 || y - r.y > h * 1.15 || n > 60) break; const nx = rows[rows.indexOf(r) + 1]; y = Math.min(r.y - r.fs * 0.35, nx ? (r.y + nx.y + nx.fs * 0.7) / 2 : 1e9); if (r.y - r.fs * 0.35 - y > h) y = r.y - r.fs * 0.35; edge(y); n++; }
    const had = tables.length; if (ls.length > some.length) tryRun(ls, true); if (tables.length === had) tryRun(some, true);
  });
  function make(ls, bands, bare){
    const x0 = ls[0].a, x1 = ls[0].b, fs = pdwMid(bands.flat().map(it => it.fs)) || 10, rows = bands.map(b => T.rows(b).map(r => Object.assign({}, r, {segs: r.items.map(it => ({x0: it.x, x1: it.x + (it.w || 0), items: [it]}))}))), segs = rows.flatMap(rs => rs.flatMap(r => r.segs));
    const colsOf = S => { const out = []; S.slice().sort((a, b) => a.x0 - b.x0).forEach(s => { const l = out[out.length - 1]; if (l && s.x0 < l.x1 + fs * 0.7) l.x1 = Math.max(l.x1, s.x1); else out.push({x0: s.x0, x1: s.x1}); }); return out; };
    let cols = colsOf(segs), body = colsOf(rows.slice(1).flatMap(rs => rs.flatMap(r => r.segs))); if (rows.length > 1 && body.length > cols.length && body.length > 1) cols = body; if (cols.length < 2 || cols.length > 20) return null;
    const colOf = s => { let b = 0, d = -1e9; cols.forEach((c, k) => { const o = Math.min(c.x1, s.x1) - Math.max(c.x0, s.x0); if (o > d) { d = o; b = k; } }); return b; }, last = s => { let e = colOf(s); cols.forEach((c, k) => { if (k > e && s.x1 > c.x0 + Math.min(fs, (c.x1 - c.x0) * 0.5)) e = k; }); return e; };
    // one row of the table for each line of words, or one for all the words between two lines (wrapped cells)
    const out = []; rows.forEach((rs, bi) => {
      const filled = rs.map(r => new Set(r.segs.map(colOf))), each = rs.length > 1 && filled.filter(f => f.has(0)).length > 1 && filled.filter(f => f.size > 1).length >= rs.length * 0.7; let cur = null;
      rs.forEach((r, k) => { if (!cur || (each && filled[k].has(0))) { cur = {its: [], top: k === 0 ? bi : -1, y1: 0}; out.push(cur); } cur.its.push(...r.items); cur.y = r.y; cur.fs = r.fs; cur.y0 = cur.y0 == null ? r.y : cur.y0; }); cur.end = bi + 1;
    });
    // the names of the columns may stand above the first line
    const above = T.rows(its.filter(it => !gone.has(it) && it.x + it.w / 2 > x0 - 4 && it.x + it.w / 2 < x1 + 4 && it.y > ls[0].at && it.y - ls[0].at < fs * 3.2)).pop(), names = above && above.items.every(it => { const k = colOf({x0: it.x, x1: it.x + it.w}); return it.x < cols[k].x1 + fs && it.x + it.w > cols[k].x0 - fs; }) && new Set(above.items.map(it => colOf({x0: it.x, x1: it.x + it.w}))).size > 1 ? above : null; let head = ls[0].at;
    if (names) { out.unshift({its: names.items.slice(), top: -2, y: names.y, y0: names.y, fs: names.fs, end: 0}); head = names.y + names.fs * 1.1; bands.push(names.items); cols.forEach((c, k) => names.items.forEach(it => { if (colOf({x0: it.x, x1: it.x + it.w}) === k) { c.x0 = Math.min(c.x0, it.x); c.x1 = Math.max(c.x1, it.x + it.w); } })); }
    if (out.length < 2 || (ls.length < 3 && !(cols.length > 2 && out.length > 2))) return null;
    // (text in two columns with a line above and below it isn't a table)
    if (out.length > 7 && segs.reduce((n, q) => n + q.items[0].str.length, 0) / segs.length > 30 && out.every(r => r.its.length <= cols.length)) return null;
    const mid = cols.slice(1).map((c, k) => (cols[k].x1 + c.x0) / 2), xs = [Math.min(x0, cols[0].x0 - 2), ...mid, Math.max(x1, cols[cols.length - 1].x1 + 2)], ys = out.map((r, k) => k ? r.top >= 0 ? ls[r.top].at : (out[k - 1].y + r.y0 + r.fs * 0.6) / 2 : head); ys.push(ls[ls.length - 1].at);
    const cells = []; out.forEach((r, i) => { const row = T.rows(r.its).map(q => ({segs: q.items.map(it => ({x0: it.x, x1: it.x + (it.w || 0), items: [it]}))})), by = cols.map(() => []), span = {}; row.forEach(q => q.segs.forEach(s => { const k = colOf(s), e = last(s); by[k].push(...s.items); if (e > k) span[k] = Math.max(span[k] || 1, e - k + 1); }));
      for (let k = 0; k < cols.length;) { const cs = Math.max(1, Math.min(cols.length - k, span[k] || 1)), its2 = by.slice(k, k + cs).flat(), b = {x0: xs[k], x1: xs[k + cs], y1: ys[i], y0: ys[i + 1]}, f = G.fills.filter(q => q.x0 < b.x0 + 6 && q.x1 > b.x1 - 6 && q.y0 < r.y + r.fs * 0.3 && q.y1 > r.y + r.fs * 0.3).pop(); if (f) gone.add(f);
        cells.push(Object.assign({r: i, c: k, rs: 1, cs}, pdwCell(its2, b, T), {fill: f ? f.c : "", no: ["left", "right", ...(r.top >= 0 ? [] : ["top"]), ...(out[i + 1] && out[i + 1].top < 0 ? ["bottom"] : []), ...(bare || r.top === -2 ? ["top"] : []), ...(bare ? ["bottom"] : [])]})); k += cs; } });
    // (numbers in a column end at the same place, so they're set to the right)
    cols.forEach((c, k) => { const mine = segs.filter(s => colOf(s) === k && last(s) === k); if (mine.length > 2 && mine.every(s => Math.abs(s.x1 - c.x1) < 1.5) && mine.some(s => s.x0 - c.x0 > 3)) cells.filter(q => q.c === k && q.cs === 1).forEach(q => q.paras.forEach(p => { p.al = "right"; })); else if (mine.length > 2 && mine.every(s => Math.abs(s.x0 - c.x0) < 1.5)) cells.filter(q => q.c === k && q.cs === 1).forEach(q => q.paras.forEach(p => { delete p.al; })); });
    return {x0: xs[0], x1: xs[xs.length - 1], y1: ys[0], y0: ys[ys.length - 1], cols: xs.slice(1).map((v, k) => v - xs[k]), tall: ys.slice(1).map((v, k) => ys[k] - v), cells, line: {w: pdwMid(ls.map(l => l.w)), c: ls[0].c}, open: true, took: names ? names.items : []};
  }
  pdwDrop(G, its, gone); return tables;
}
// Little squares to tick, drawn with four short lines: each becomes a letter (with what's drawn in it, if it's ticked)
function pdwTicks(G, its, gone){
  const sm = (l, h) => l.h === h && l.b - l.a > 4.5 && l.b - l.a < 17, hs = G.lines.filter(l => sm(l, true)), vs = G.lines.filter(l => sm(l, false)), out = []; if (hs.length * vs.length > 4e6) return;
  hs.forEach(t => { if (gone.has(t)) return; const s = t.b - t.a, b = hs.find(q => q !== t && !gone.has(q) && Math.abs(q.a - t.a) < 1 && Math.abs(q.b - t.b) < 1 && Math.abs(t.at - q.at - s) < 2.5), ok = x => b && vs.find(v => Math.abs(v.at - x) < 1 && Math.abs(v.a - b.at) < 1.2 && Math.abs(v.b - t.at) < 1.2), l = ok(t.a), r = ok(t.b); if (l && r) { out.push({x0: t.a, x1: t.b, y0: b.at, y1: t.at, src: [t, b, l, r]}); } });
  const big = s => s.x1 - s.x0 > 26 || s.y1 - s.y0 > 26;
  out.forEach((b, i) => {
    // (squares side by side are a grid, and ones in a drawing are part of it)
    if (out.some((q, k) => k !== i && pdwNear(q, b, 1)) || G.pics.concat(G.shapes).some(s => big(s) && pdwNear(s, b, 0))) return;
    const inn = G.shapes.concat(G.fills).filter(s => s.x0 > b.x0 - 3 && s.x1 < b.x1 + 5 && s.y0 > b.y0 - 3 && s.y1 < b.y1 + 5), x = its.find(it => pdwIn(b, it) && it.str.trim().length === 1 && it.w < 17), on = !!x || inn.some(s => s.x1 - s.x0 > 2) || G.lines.some(l => !b.src.includes(l) && l.a > (l.h ? b.x0 : b.y0) && l.b < (l.h ? b.x1 : b.y1) && l.at > (l.h ? b.y0 : b.x0) && l.at < (l.h ? b.y1 : b.x1)), h = b.y1 - b.y0;
    const row = its.filter(it => it !== x && Math.abs(it.y + it.fs * 0.35 - (b.y0 + b.y1) / 2) < it.fs * 0.6).sort((p, q) => Math.abs(p.x - b.x1) - Math.abs(q.x - b.x1))[0]; if (x) gone.add(x);
    its.push({str: on ? "\u2612" : "\u2610", x: b.x0, y: row ? row.y : b.y0 + h * 0.15, w: b.x1 - b.x0, fs: row ? row.fs : h, f: "h", fn: "", b: false, i: false}); b.src.concat(inn).forEach(q => gone.add(q));
  });
}
// The words from x0 to x1 that pass the test get what's in o. full: only if they fill that much of it, and it ends where they do
function pdwOver(its, T, x0, x1, test, o, full){
  const on = its.filter(it => it.w > 0 && test(it) && Math.min(x1, it.x + it.w) - Math.max(x0, it.x) > 0.5), sum = on.reduce((n, it) => n + Math.min(x1, it.x + it.w) - Math.max(x0, it.x), 0); if (!on.length || sum < (x1 - x0) * full) return false;
  if (full && (x0 < Math.min(...on.map(it => it.x)) - 2.6 || x1 > Math.max(...on.map(it => it.x + it.w)) + 2.6)) return false; on.forEach(it => { pdwMark(its, its.indexOf(it), x0, x1, o, T); }); return true;
}
const pdwMarks = (its, marks, T) => (marks || []).forEach(m => { const {x0, x1, y0, y1, ...o} = m; pdwOver(its, T, x0, x1, it => it.y + it.fs * 0.3 > y0 && it.y + it.fs * 0.3 < y1, o, 0); });
/* What's drawn on a scanned page, from its picture (made level): px its colors (RGBA, cw x ch, k points each way for one of the page's), its
   the words read on it. Lines are thin and darker than what's on both sides of them; shaded boxes are patches of one color with words on
   them, and other patches with hardly any paper showing are photos. What's at the page's edge is its shadow */
function pdwScan(px, cw, ch, k, its, H){
  const n = cw * ch, g = new Uint8Array(n), hist = new Array(256).fill(0), out = {lines: [], fills: [], shapes: [], pics: [], inks: []}; for (let i = 0; i < n; i++) { g[i] = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) >> 8; hist[g[i]]++; }
  let m = 0, paper = 255; for (; paper > 1 && m < n * 0.25; paper--) m += hist[paper];
  const d = Math.round(3 * k), rim = Math.round(8 * k), find = (h, min) => {
    const A = h ? ch : cw, B = h ? cw : ch, sa = h ? cw : 1, sb = h ? 1 : cw, open = [];
    for (let a = rim; a < A - rim; a++) { let s = -1, e = -1; const row = a * sa, done = () => { if (s >= 0 && e - s >= min * k) { const o = open.find(q => a - q.last < 3 && s < q.e + 6 * k && e > q.s - 6 * k); if (o) { o.s = Math.min(o.s, s); o.e = Math.max(o.e, e); o.last = a; o.sum += a * (e - s); o.n += e - s; } else open.push({s, e, first: a, last: a, sum: a * (e - s), n: e - s}); } s = -1; };
      for (let b = rim; b < B - rim; b++) { const i = row + b * sb, v = g[i]; if (v < paper - 30 && v < g[i - d * sa] - 24 && v < g[i + d * sa] - 24) { if (s < 0) s = b; e = b + 1; } else if (s >= 0 && b - e > 2) done(); } done(); }
    return open.filter(q => q.last - q.first < 4.5 * k).map(q => { const at = (q.sum / q.n + 0.5) / k; return h ? {h, at: H - at, a: q.s / k, b: q.e / k, w: 0.5, c: "000000"} : {h, at, a: H - q.e / k, b: H - q.s / k, w: 0.5, c: "000000"}; });
  };
  // (the feet of a word's letters can look like a line: one that close to them isn't)
  const hs = find(true, 30).filter(l => l.b - l.a > 200 || !its.some(it => l.at - it.y > -it.fs * 0.1 && l.at - it.y < it.fs * 0.8 && Math.min(l.b, it.x + it.w) - Math.max(l.a, it.x) > (l.b - l.a) * 0.8)), vs = find(false, 15).filter(v => hs.some(l => v.at > l.a - 4 && v.at < l.b + 4 && l.at > v.a - 4 && l.at < v.b + 4)); out.lines = hs.concat(vs);
  // patches, in blocks of 3 points
  const S = Math.round(3 * k), nx = Math.floor(cw / S), ny = Math.floor(ch / S), dark = Math.min(paper - 14, 240), on = new Uint8Array(nx * ny), q = [], u = S / k;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let c = 0; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) if (g[(y * S + b) * cw + x * S + a] < dark) c++; on[y * nx + x] = c > S * S * 0.75 ? 1 : 0; }
  for (let i = 0; i < on.length; i++) {
    if (on[i] !== 1) continue; let x0 = nx, x1 = 0, y0 = ny, y1 = 0, c = 0; on[i] = 2; q.push(i);
    while (q.length) { const p = q.pop(), x = p % nx, y = (p - x) / nx; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const t of [x ? p - 1 : -1, x < nx - 1 ? p + 1 : -1, y ? p - nx : -1, y < ny - 1 ? p + nx : -1]) if (t >= 0 && on[t] === 1) { on[t] = 2; q.push(t); } }
    const w = (x1 - x0 + 1) * u, h = (y1 - y0 + 1) * u; if (w < 24 || h < 8 || c < (x1 - x0 + 1) * (y1 - y0 + 1) * 0.6 || x0 < 2 || y0 < 2 || x1 > nx - 3 || y1 > ny - 3 || w * h > cw * ch / k / k * 0.6) continue;
    const b = {x0: x0 * u, x1: (x1 + 1) * u, y0: H - (y1 + 1) * u, y1: H - y0 * u}, some = []; for (let y = y0 * S + 2; y < (y1 + 1) * S - 2; y += 2) for (let x = x0 * S + 2; x < (x1 + 1) * S - 2; x += 2) some.push(y * cw + x);
    some.sort((a, e) => g[a] - g[e]); const t = some[Math.floor(some.length * 0.7)], flat = some.filter(e => Math.abs(g[e] - g[t]) < 15).length > some.length * 0.55, said = its.filter(it => pdwIn(b, it)).reduce((v, it) => v + it.str.length, 0);
    if (flat && (said > 2 || h < 40)) out.fills.push(Object.assign(b, {c: pdwHex([0, 1, 2].map(z => px[t * 4 + z] / Math.max(1, paper) * 255))})); else if (w > 30 && h > 20) out.pics.push(b);
  }
  return out;
}
/* Everything on a page besides its words, worked out. its: its pieces of text (changed: cut, colored, and without the ones in tables and
   charts); G: pdwDraw's answer; marks: what's been put on the page's words since ([{x0, y0, x1, y1, href | hl | u | st}]: links, and
   highlights drawn with a PDF reader). Returns {put: [what goes between the paragraphs: tables, pictures to cut out ({pic}), rules],
   bands: colored panels with words on them, scan: the page is a picture} */
function pdwPage(G, its, W, H, T, marks){
  const put = [], gone = new Set(), page = W * H, area = b => (b.x1 - b.x0) * (b.y1 - b.y0), big = b => area(b) > page * 0.6, chars = b => its.filter(it => pdwIn(b, it)).reduce((n, it) => n + it.str.trim().length, 0);
  pdwSpaced(its, G.inks); pdwPaint(its, G.inks, T); G.fills = G.fills.filter(f => !big(f)); G.shapes = G.shapes.filter(f => !big(f)); const scan = G.pics.some(big); G.pics = G.pics.filter(f => !big(f));
  pdwTicks(G, its, gone); pdwDrop(G, its, gone); gone.clear();
  // links, underlined, crossed out, highlighted: a place, a line or a band that goes with the words on it and ends where they do
  const marked = (...a) => pdwOver(its, T, ...a); pdwMarks(its, marks, T);
  const vs = G.lines.filter(l => !l.h);
  pdwJoin(G.lines, true).forEach(l => { if (vs.some(v => (Math.abs(v.at - l.a) < 3 || Math.abs(v.at - l.b) < 3) && l.at > v.a - 3 && l.at < v.b + 3)) return; if (marked(l.a, l.b, it => it.y - l.at > -it.fs * 0.06 && it.y - l.at < it.fs * 0.34, {u: true}, 0.72) || marked(l.a, l.b, it => l.at - it.y > it.fs * 0.15 && l.at - it.y < it.fs * 0.42, {st: true}, 0.72)) l.src.forEach(q => gone.add(q)); });
  G.fills.forEach(f => { const h = f.y1 - f.y0; if (marked(f.x0, f.x1, it => h < it.fs * 2.1 && h > it.fs * 0.6 && f.y0 < it.y + it.fs * 0.05 && f.y1 > it.y + it.fs * 0.45, {hl: f.c}, 0.72)) gone.add(f); });
  pdwDrop(G, its, gone); gone.clear();
  const {tables, boxes} = pdwGrids(G, its, W, H, T); put.push(...tables, ...pdwRuled(G, its, W, H, T));
  // boxes with round corners and words in them (drawn once for the color and once for the edge)
  G.shapes.filter(s => s.round && chars(s) > 11).forEach(s => { const q = boxes.find(b => Math.abs(b.x0 - s.x0) < 3 && Math.abs(b.x1 - s.x1) < 3 && Math.abs(b.y0 - s.y0) < 3 && Math.abs(b.y1 - s.y1) < 3); if (q) { q.sh.push(s); q.fill = q.fill || s.fill; q.edge = q.edge || s.line; } else boxes.push({x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1, ls: [], fills: [], sh: [s], fill: s.fill, edge: s.line}); });
  // a colored panel with words on it: one line is a shaded paragraph, more are a box of their own
  const bands = G.fills.filter(f => f.x1 - f.x0 > 110 && chars(f) > 2 && !boxes.some(b => pdwNear(b, f, 0)) && !G.shapes.some(s => pdwNear(s, f, 1) && area(s) > 30)).filter(f => { gone.add(f); if (T.rows(its.filter(it => pdwIn(f, it))).length < 2 || bandsBy(f)) return true; boxes.push({x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, ls: [], fills: [], fill: f.c, edge: null}); return false; });
  // one box with words in it (or an empty one to write in), on its own: a table with one cell. Boxes joined by arrows are a drawing
  function bandsBy(f){ return G.fills.some(q => q !== f && q.y0 < f.y1 && q.y1 > f.y0 && q.x0 < f.x1 + 40 && q.x1 > f.x0 - 40) || boxes.some(q => q.y0 < f.y1 && q.y1 > f.y0) || its.some(it => it.y > f.y0 && it.y < f.y1 && !pdwIn(f, it)); }
  const alone = b => !G.shapes.concat(G.pics).some(s => !(b.sh || []).includes(s) && pdwNear(s, b, 4)) && !boxes.some(q => q !== b && (pdwNear(q, b, 12) || (q.y0 < b.y1 && q.y1 > b.y0))) && !G.lines.some(l => !b.ls.some(q => q.src.includes(l)) && pdwNear(l.h ? {x0: l.a, x1: l.b, y0: l.at, y1: l.at} : {x0: l.at, x1: l.at, y0: l.a, y1: l.b}, b, 2));
  const onTheirOwn = boxes.filter(b => !big(b) && b.x1 - b.x0 > 60 && b.y1 - b.y0 > 14 && alone(b) && chars(b) < 2500);
  onTheirOwn.forEach(b => {
    const mine = its.filter(it => pdwIn(b, it)), f = b.fill || (b.fills[b.fills.length - 1] || {}).c || "", edge = b.edge || (b.ls.length ? {w: pdwMid(b.ls.map(l => l.w)), c: b.ls[0].c} : null);
    put.push({x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, cols: [b.x1 - b.x0], tall: [b.y1 - b.y0], cells: [Object.assign({r: 0, c: 0, rs: 1, cs: 1}, pdwCell(mine, b, T), {fill: f, no: edge ? [] : ["top", "left", "bottom", "right"]})], line: edge || {w: 0.5, c: "808080"}});
    mine.concat(b.fills, b.sh || []).forEach(q => gone.add(q)); b.ls.forEach(l => l.src.forEach(q => gone.add(q)));
  });
  put.forEach(t => (t.cells || []).forEach(c => { if (!c.fill || pdwLum(c.fill) > 0.6) c.paras.forEach(p => p.runs.forEach(r => { if (r.c && pdwLum(r.c) > 0.82 && !r.hl) delete r.c; })); }));
  pdwDrop(G, its, gone); gone.clear();
  // bullets drawn as dots or little squares: in line with each other, each in front of a line of words
  const dots = G.shapes.concat(G.fills).filter(s => { const w = s.x1 - s.x0, h = s.y1 - s.y0; return w > 1.5 && w < 26 && h > 1.5 && h < 26 && Math.abs(w - h) < 1.5; }).map(s => { const on = its.filter(it => it.y < s.y1 && it.y + it.fs * 0.75 > s.y0 && s.y1 - s.y0 < it.fs * 0.7), l = on.slice().sort((a, b) => a.x - b.x)[0]; return l && l.x > s.x1 && l.x - s.x1 < l.fs * 2.5 && Math.abs((s.y0 + s.y1) / 2 - l.y - l.fs * 0.3) < l.fs * 0.3 ? {s, l} : null; }).filter(Boolean);
  dots.forEach(d => { if (dots.filter(q => Math.abs(q.s.x0 - d.s.x0) < 1.5).length < 2 || gone.has(d.s)) return; its.push({str: "\u2022", x: d.s.x0, y: d.l.y, w: d.s.x1 - d.s.x0, fs: d.l.fs, f: d.l.f, fn: "", b: false, i: false}); gone.add(d.s); }); pdwDrop(G, its, gone); gone.clear();
  // what's left is drawn: things that touch or nearly do are one chart, diagram or picture
  const els = [...G.pics.map(q => ({b: q, pic: 1, q})), ...G.shapes.map(q => ({b: q, sh: 1, q})), ...G.fills.map(q => ({b: q, fi: 1, q})), ...G.lines.map(q => ({b: q.h ? {x0: q.a, x1: q.b, y0: q.at, y1: q.at} : {x0: q.at, x1: q.at, y0: q.a, y1: q.b}, [q.h ? "lh" : "lv"]: 1, q}))];
  let cl = []; if (els.length < 20000) { els.sort((a, b) => a.b.x0 - b.b.x0).forEach(e => { let c = {b: e.b, n: 1, pic: e.pic || 0, sh: e.sh || 0, fi: e.fi || 0, lh: e.lh || 0, lv: e.lv || 0, els: [e.q]}; for (let k = cl.length - 1; k >= 0; k--) if (pdwNear(cl[k].b, c.b, 5)) { const o = cl[k]; c = {b: pdwBox(o.b, c.b), n: o.n + c.n, pic: o.pic + c.pic, sh: o.sh + c.sh, fi: o.fi + c.fi, lh: o.lh + c.lh, lv: o.lv + c.lv, els: o.els.concat(c.els)}; cl.splice(k, 1); k = cl.length; } cl.push(c); }); }
  // (bars of a chart, a row of swatches: drawings that start at the same place, close to each other, with no words between them)
  for (let again = cl.length < 400; again;) { again = false; for (let i = 0; i < cl.length && !again; i++) for (let j = i + 1; j < cl.length; j++) {
    const a = cl[i], b = cl[j], A = a.b, B = b.b, side = Math.abs(A.y0 - B.y0) < 1.5 && A.y1 - A.y0 > 7 && B.y1 - B.y0 > 7, pile = Math.abs(A.x0 - B.x0) < 1.5 && A.x1 - A.x0 > 7 && B.x1 - B.x0 > 7; if (!(side || pile) || a.pic || b.pic || !(a.fi + a.sh) || !(b.fi + b.sh) || !pdwNear(A, B, 24)) continue;
    const gap = side ? {x0: Math.min(A.x1, B.x1), x1: Math.max(A.x0, B.x0), y0: Math.max(A.y0, B.y0), y1: Math.min(A.y1, B.y1)} : {x0: Math.max(A.x0, B.x0), x1: Math.min(A.x1, B.x1), y0: Math.min(A.y1, B.y1), y1: Math.max(A.y0, B.y0)}; if (its.some(it => pdwIn(gap, it, 1) || pdwIn(A, it) && it.str.length > 20)) continue;
    cl[i] = {b: pdwBox(A, B), n: a.n + b.n, pic: 0, sh: a.sh + b.sh, fi: a.fi + b.fi, lh: a.lh + b.lh, lv: a.lv + b.lv, els: a.els.concat(b.els), row: true}; cl.splice(j, 1); again = true; break;
  } }
  const isFig = c => { const w = c.b.x1 - c.b.x0, h = c.b.y1 - c.b.y0; return w > 20 && h > 20 && !big(c.b) && (c.pic || c.sh > 1 || (c.sh && Math.min(w, h) > 30) || c.fi > 1 || (c.lh && c.lv && c.lh + c.lv > 2)); };
  let figs = cl.filter(isFig);
  // a chart's labels: words in it, and short ones right beside it, which aren't part of a line of text
  const rows = T.rows(its), lineOf = new Map(); rows.forEach(r => r.segs.forEach(s => s.items.forEach(it => lineOf.set(it, s))));
  figs.forEach(c => { if (c.pic === c.n) return; for (let again = 0; again < 4; again++) { let more = false; its.forEach(it => { const s = lineOf.get(it), b = {x0: it.x, x1: it.x + it.w, y0: it.y - it.fs * 0.2, y1: it.y + it.fs * 0.8}; if (s && s.x1 - s.x0 < Math.max(90, it.fs * 6.5) && s.items.reduce((n, q) => n + q.str.length, 0) < 20 && (pdwNear(b, c.b, c.row ? Math.max(28, it.fs * 2.2) : 11) || (c.row && it.y > c.b.y0 && it.y < c.b.y1 && b.x0 < c.b.x1 + it.fs * 5 && b.x1 > c.b.x0 - it.fs * 5)) && !(b.x0 >= c.b.x0 && b.x1 <= c.b.x1 && b.y0 >= c.b.y0 && b.y1 <= c.b.y1)) { c.b = pdwBox(c.b, b); more = true; } }); if (!more) break; } });
  for (let again = true; again;) { again = false; for (let i = 0; i < figs.length && !again; i++) for (let j = i + 1; j < figs.length; j++) if (pdwNear(figs[i].b, figs[j].b, 3)) { figs[i] = Object.assign({}, figs[i], {b: pdwBox(figs[i].b, figs[j].b), pic: figs[i].pic + figs[j].pic, n: figs[i].n + figs[j].n, els: figs[i].els.concat(figs[j].els)}); figs.splice(j, 1); again = true; break; } }
  figs.forEach(c => { const mine = its.filter(it => pdwIn(c.b, it)), n = mine.reduce((a, it) => a + it.str.length, 0); if (big(c.b) || n > (c.pic === c.n ? 200 : 700) || (n > 200 && mine.some(it => it.w > (c.b.x1 - c.b.x0) * 0.8))) return; mine.forEach(it => gone.add(it)); c.els.forEach(q => gone.add(q)); put.push({x0: c.b.x0, x1: c.b.x1, y0: c.b.y0, y1: c.b.y1, pic: true}); });
  pdwDrop(G, its, gone); gone.clear();
  // (a colored bar across the page is a thick rule)
  G.fills.forEach(f => { if (f.x1 - f.x0 > W * 0.3 && f.y1 - f.y0 < 14) put.push({x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, rule: {w: f.y1 - f.y0, c: f.c}}); });
  // lines across that are left: blanks to write on (beside words, or several alike), or a rule between two parts of the page
  const left = pdwJoin(G.lines, true).filter(l => !G.lines.some(v => !v.h && v.at > l.a - 3 && v.at < l.b + 3 && l.at > v.a - 3 && l.at < v.b + 3)), fs = pdwMid(its.map(it => it.fs)) || 11;
  left.forEach(l => {
    const beside = its.find(it => it.y - l.at > -2 && it.y - l.at < it.fs * 0.5 && !(it.x < l.b - 1 && it.x + it.w > l.a + 1) && Math.min(Math.abs(it.x - l.b), Math.abs(it.x + it.w - l.a)) < 160), alike = left.filter(q => q !== l && Math.abs(q.a - l.a) < 4 && Math.abs(q.b - l.b) < 4 && Math.abs(q.at - l.at) > 11 && Math.abs(q.at - l.at) < 46 && !its.some(it => !it.blank && it.y > Math.min(q.at, l.at) && it.y < Math.max(q.at, l.at) && it.x < l.b && it.x + it.w > l.a)).length;
    if (l.b - l.a > 16 && (beside || alike)) { const z = beside ? beside.fs : fs; its.push({str: "_".repeat(Math.max(3, Math.floor((l.b - l.a - 2) / (z * 0.556)))), x: l.a, y: beside ? beside.y : l.at + 1, w: l.b - l.a, fs: z, f: beside ? beside.f : "h", fn: beside ? beside.fn : "", b: false, i: false, blank: true}); }
    else if (l.b - l.a > W * 0.3) put.push({x0: l.a, x1: l.b, y0: l.at, y1: l.at, rule: {w: l.w, c: l.c}});
  });
  // white words with nothing dark behind them any more would vanish on a white page
  its.forEach(it => { if (it.c && pdwLum(it.c) > 0.82 && !it.hl && !bands.some(b => pdwIn(b, it))) delete it.c; });
  return {put, bands, scan};
}
/*PDFWORD-END*/
Object.assign(window.SBPDFX, {draw: pdwDraw, page: pdwPage, paint: pdwPaint, marks: pdwMarks, spaced: pdwSpaced, scan: pdwScan});
})();
/* ===== module: 99-pdf-redact.js ===== */
/* Redact: taking words and pictures out of a PDF for good (in bundle/pdfplus.js, loaded when it's first used). What's under a box leaves
   the file, whatever it's made of: letters (the hidden ones of a recognized scan too), pixels, shapes, comments, links and form answers.
   So do the places a PDF says the same words a second time. Then the new file is read again, by different code, before anyone is told
   it's redacted.
   Bytes and plain values in and out, like the rest of this file. K: what the editor's engine lends ({mul, inv, fmt, lex, tok, page, strip,
   untag, sweep, touch, local, stamp}). A box is {o: [x, y] its bottom-left corner, r: degrees, w, h}, in the page's own units */
(function(){
"use strict";
/*PDFREDACT-START*/
const pdrMul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
const pdrAt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
// a box's corners, the right way round (d: that much bigger on every side)
function pdrQuad(b, d){ const a = (b.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), h = b.h == null ? b.y1 : b.h; d = d || 0; return [[-d, -d], [b.w + d, -d], [b.w + d, h + d], [-d, h + d]].map(([x, y]) => [b.o[0] + x * c - y * s, b.o[1] + x * s + y * c]); }

/* ---- Where every letter is, as PDF.js reads the page ----
   (not the code that takes letters out: what one misses, the other sees) */
// font(name): {vertical, fontMatrix, isType3Font}. Each letter: {u: what it says, p, q: where its baseline starts and ends, v: one letter-height up from p, hide, sp: a space}
function pdrLetters(ol, O, font){
  const out = [], st = []; let s = {m: [1, 0, 0, 1, 0, 0], fs: 0, f: null, ch: 0, wd: 0, hs: 1, ld: 0, rise: 0, mode: 0}, tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, skip = 0; const set = o => { s = Object.assign({}, s, o); };
  ol.fnArray.forEach((fn, k) => {
    const a = ol.argsArray[k];
    if (fn === O.beginAnnotation) { skip++; return; } if (fn === O.endAnnotation) { skip--; return; } if (skip > 0) return;
    if (fn === O.save) st.push(s); else if (fn === O.restore) { if (st.length) s = st.pop(); } else if (fn === O.transform) set({m: pdrMul(a, s.m)});
    else if (fn === O.paintFormXObjectBegin) { st.push(s); if (a && a[0]) set({m: pdrMul(a[0], s.m)}); } else if (fn === O.paintFormXObjectEnd) { if (st.length) s = st.pop(); }
    else if (fn === O.beginText) { tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; }
    else if (fn === O.setFont) set({f: font(a[0]) || {}, fs: a[1]}); else if (fn === O.setGState) (a[0] || []).forEach(([n, v]) => { if (n === "Font" && v) set({f: font(v[0]) || {}, fs: v[1]}); });
    else if (fn === O.setCharSpacing) set({ch: a[0]}); else if (fn === O.setWordSpacing) set({wd: a[0]}); else if (fn === O.setHScale) set({hs: a[0] / 100}); else if (fn === O.setLeading) set({ld: a[0]}); else if (fn === O.setTextRise) set({rise: a[0]}); else if (fn === O.setTextRenderingMode) set({mode: a[0]});
    else if (fn === O.setTextMatrix) { tm = Array.from(a.length === 6 ? a : a[0]); x = y = lx = ly = 0; }
    else if (fn === O.moveText || fn === O.setLeadingMoveText) { if (fn === O.setLeadingMoveText) set({ld: -a[1]}); x = lx += a[0]; y = ly += a[1]; } else if (fn === O.nextLine) { x = lx; y = ly += -s.ld; }
    else if (fn === O.showText) {
      const M = pdrMul(tm, s.m), F = s.f || {}, fm = F.isType3Font && F.fontMatrix ? F.fontMatrix[0] : 0.001, hide = s.mode === 3 || s.mode === 7;
      for (const g of a[0] || []) {
        if (typeof g === "number") { if (F.vertical) y += g * s.fs / 1000; else x -= g * s.fs * s.hs / 1000; continue; } if (!g) continue;
        // (isSpace only says its code is 32, and in a font whose letters are numbered as they're used that's any letter: what it says decides)
        const w = (g.width || 0) * fm * s.fs, u = String(g.unicode || ""), sp = u ? !u.trim() : !!g.isSpace, more = s.ch + (g.isSpace ? s.wd : 0);
        if (F.vertical) { const vm = g.vmetric || F.defaultVMetrics || [-1000, 0, 880], d = -vm[0] * fm * s.fs + more; out.push({u, p: pdrAt(M, x - w / 2, y - d), q: pdrAt(M, x + w / 2, y - d), v: pdrAt(M, x - w / 2, y), hide, sp, up: true}); y -= d; }
        else { out.push({u, p: pdrAt(M, x, y + s.rise), q: pdrAt(M, x + w * s.hs, y + s.rise), v: pdrAt(M, x, y + s.rise + s.fs), hide, sp}); x += (w + more) * s.hs; }
      }
    }
  });
  return out;
}
// the part of a letter that has to be seen to read it: from its baseline to the height of a small letter
const pdrCore = l => { const dx = (l.v[0] - l.p[0]) * (l.up ? 0.9 : 0.6), dy = (l.v[1] - l.p[1]) * (l.up ? 0.9 : 0.6); return [l.p, l.q, [l.p[0] + dx, l.p[1] + dy], [l.q[0] + dx, l.q[1] + dy]]; };
const pdrRg = b => ({o: b.o, r: b.r || 0, w: b.w, y0: 0, y1: b.h});
// letters as they're compared: no capitals, no accents, straight quotes and plain dashes ("ﬁ" is two letters)
const pdrFold = s => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufeff]/g, "").toLowerCase().replace(/[\u2018\u2019\u02bc\u00b4`]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s/g, " ");
/* The letters put together into lines, by where they are and not by the order they're drawn in. Each: {t: as compared, raw: as written,
   at: which letter each character is (-1: a space the PDF has no letter for), dup: letters drawn twice, a0, a1, b, em, d: the way it runs, k} */
function pdrLines(ls){
  const by = new Map(), segs = [];
  ls.forEach((l, i) => {
    let dx = l.q[0] - l.p[0], dy = l.q[1] - l.p[1], n = Math.hypot(dx, dy); const ux = l.v[0] - l.p[0], uy = l.v[1] - l.p[1], em = Math.hypot(ux, uy); if (!(em > 0.3)) return;
    if (n < em * 0.01) { dx = uy; dy = -ux; n = em; } const deg = (Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360, k = deg + (l.hide ? "h" : "") + (l.up ? "v" + i : "");
    if (!by.has(k)) by.set(k, {d: [dx / n, dy / n], r: Math.atan2(dy, dx) * 180 / Math.PI, list: []}); by.get(k).list.push({i, l, em, w: Math.hypot(l.q[0] - l.p[0], l.q[1] - l.p[1])});
  });
  for (const [k, g] of by) {
    const [c, s] = g.d; g.list.forEach(o => { o.a = o.l.p[0] * c + o.l.p[1] * s; o.b = -o.l.p[0] * s + o.l.p[1] * c; }); g.list.sort((m, n) => n.b - m.b);
    const rows = []; for (const o of g.list) { const r = rows[rows.length - 1]; if (r && Math.abs(r[0].b - o.b) < 0.22 * Math.min(o.em, r[0].em)) r.push(o); else rows.push([o]); }
    for (const row of rows) {
      row.sort((m, n) => m.a - n.a || m.i - n.i);
      // a heading with room between its letters is still one word
      const gaps = []; for (let j = 1; j < row.length; j++) if (!row[j].l.sp && !row[j - 1].l.sp) gaps.push((row[j].a - row[j - 1].a - row[j - 1].w) / row[j].em); gaps.sort((m, n) => m - n); const mid = gaps.length > 3 ? gaps[gaps.length >> 1] : 0, wide = mid > 0.1 ? mid * 1.7 : 0.17;
      let sg = null, last = null; const add = (ch, raw, i) => { sg.t += ch; sg.raw.push(raw); sg.at.push(i); };
      for (const o of row) {
        if (last && !o.l.sp && o.l.u === last.l.u && Math.abs(o.a - last.a) < 0.2 * o.em) { (sg.dup[last.i] = sg.dup[last.i] || []).push(o.i); continue; }   // (drawn twice, to look bold)
        const gap = last ? (o.a - last.a - last.w) / o.em : 0;
        if (!sg || gap > Math.max(1.6, wide * 1.5) || gap < -0.8) { sg = {t: "", raw: [], at: [], dup: {}, a0: o.a, a1: o.a + o.w, b: o.b, em: o.em, d: g.d, r: g.r, k, its: {}}; segs.push(sg); } else if (gap > wide && !o.l.sp && !/ $/.test(sg.t)) add(" ", " ", -1);
        sg.its[o.i] = o; sg.a1 = Math.max(sg.a1, o.a + o.w); sg.em = Math.max(sg.em, o.em); last = o;
        if (o.l.sp) { if (!/ $/.test(sg.t)) add(" ", " ", o.i); continue; }
        const f = pdrFold(o.l.u); if (!f) { if (sg.at.length) sg.raw[sg.raw.length - 1] += o.l.u; continue; } [...f].forEach((ch, j) => add(ch, j ? "" : o.l.u, o.i));
      }
    }
  }
  // the line each one goes on to, for what's split across two (John / Smith)
  segs.forEach(s => { let best = null; for (const n of segs) { if (n === s || n.k !== s.k) continue; const dn = (s.b - n.b) / s.em; if (dn < 0.7 || dn > 2.6 || n.a0 > s.a1 || n.a1 < s.a0 || Math.abs(n.em - s.em) > s.em * 0.35) continue; if (!best || n.b > best.b) best = n; } s.next = best; });
  return segs;
}
// A box over the characters from i to j of a line. It covers the space beside them where there is some, and its width goes up in steps, so
// its size says less about what was there; the letters next to it stay clear
function pdrBox(s, i, j){
  const on = []; for (let k = i; k < j; k++) { const n = s.at[k]; if (n >= 0 && s.its[n]) on.push(s.its[n]); } if (!on.length) return null;
  const a0 = Math.min(...on.map(o => o.a)), a1 = Math.max(...on.map(o => o.a + o.w)), em = Math.max(...on.map(o => o.em)), ids = new Set(on.map(o => o.i));
  let L = 0.34 * em, R = L; for (const o of Object.values(s.its)) { if (ids.has(o.i) || o.l.sp) continue; const gap = o.a + o.w / 2 < a0 ? a0 - o.a - o.w : o.a + o.w / 2 > a1 ? o.a - a1 : 9e9, near = gap > 0.12 * em ? gap - 0.06 * em : gap + 0.1 * o.w; if (gap === 9e9) continue; if (o.a < a0) L = Math.min(L, near); else R = Math.min(R, near); } L = Math.max(0, L); R = Math.max(0, R);
  const hid = on.every(o => o.l.hide) ? 0.12 : 0, w = a1 - a0, more = Math.min(L + R, Math.ceil((w + 0.12 * em) / (em / 2)) * em / 2 - w), l = L + R > 0 ? more * L / (L + R) : 0, [c, q] = s.d, A = a0 - l, B = s.b - (0.27 + hid) * em;   // (a scan's hidden words lie only about where the picture has them)
  return {o: [A * c - B * q, A * q + B * c], r: Math.round(s.r * 1000) / 1000, w: w + more, h: (1.1 + hid * 2) * em};
}

/* ---- Finding what to take out ---- */
const PDR_KINDS = {
  email: {re: /[a-z0-9._%+'-]+ ?@ ?[a-z0-9-]+(?:\.[a-z0-9-]+)+/g, has: /@/},
  phone: {re: /(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\) ?|\d{3}[ .-])\d{3}[ .-]?\d{4}|\+\d{1,3}(?:[ .-]?\(?\d{2,4}\)?){2,4}[ .-]?\d{2,4}|\d{10}/g, has: /\d/},
  // a student number, a health card, a social security or insurance number
  id: {re: /[a-z]{1,3}[- ]?\d{6,10}|\d{3}[- ]\d{2}[- ]\d{4}|\d{3}[- ]\d{3}[- ]\d{3}|\d{6,12}/g, has: /\d/}
};
const pdrWordy = c => !!c && /[\p{L}\p{N}]/u.test(c);
// what was typed, as something to look for: any run of spaces, and a number with or without the dashes in it
function pdrWant(q){
  const f = pdrFold(q).trim(); if (!f) return null; const num = f.replace(/[ .()-]/g, "");
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return new RegExp(/^\d{5,}$/.test(num) ? [...num].join("[ .()-]{0,2}") : f.split(/ +/).map(esc).join(" *"), "g");
}
// q: {words: [], kinds: [], whole: only whole words, all: words inside other words too ("John" and "John Smith" both)}, ready to look with; and looking: got(from, to, kind, word) for each place
const pdrTests = q => (q.words || []).map(w => ({kind: "word", w, re: pdrWant(w), whole: q.whole !== false})).filter(t => t.re).concat((q.kinds || []).map(k => ({kind: k, re: PDR_KINDS[k].re, whole: true})));
function pdrScan(tests, t, got, all){ let took = []; for (const w of tests) { if (all) took = []; w.re.lastIndex = 0; for (let m; (m = w.re.exec(t));) { const i = m.index, j = i + m[0].length; if (j === i) { w.re.lastIndex++; continue; } if (w.whole && (pdrWordy(t[i]) && pdrWordy(t[i - 1]) || pdrWordy(t[j - 1]) && pdrWordy(t[j]))) { w.re.lastIndex = i + 1; continue; } if (took.some(x => i < x[1] && j > x[0])) continue; took.push([i, j]); got(i, j, w.kind, w.w); } } }
// the same in a text that isn't laid out on the page (a comment, a link's address, a form's answer): [{t, kind, w}]
function pdrIn(text, q){ const t = pdrFold(text).replace(/ +/g, " "), out = []; pdrScan(pdrTests(q), t, (i, j, kind, w) => out.push({t: t.slice(i, j), kind, w}), q.all); return out; }
/* Gives [{kind, w, t: as written, before, after, boxes: [], hide: only the hidden words of a scan}], in reading order */
function pdrFind(segs, q){
  const hits = [], tests = pdrTests(q), scan = (t, got) => pdrScan(tests, t, got, q.all);
  const cut = (s, i, j) => s.raw.slice(i, j).join("");
  for (const s of segs) {
    scan(s.t, (i, j, kind, w) => { const b = pdrBox(s, i, j); if (b) hits.push({kind, w, t: cut(s, i, j).trim(), before: cut(s, Math.max(0, i - 28), i), after: cut(s, j, j + 28), boxes: [b], s, i}); });
    const n = s.next; if (!n) continue;
    // split across two lines, with or without a hyphen
    for (const hy of [false, true]) {
      const end = s.t.replace(/ +$/, "").length; if (hy && !(s.t[end - 1] === "-" && pdrWordy(s.t[end - 2]))) continue;
      const e = hy ? end - 1 : end, join = s.t.slice(0, e) + (hy ? "" : " "), off = join.length;
      scan(join + n.t, (i, j, kind, w) => { if (i >= e || j <= off) return; const a = pdrBox(s, i, end), b = pdrBox(n, 0, j - off); if (a && b && !hits.some(h => h.s === s && i < h.i + 1 && h.boxes.length > 1 && (!q.all || h.w === w))) hits.push({kind, w, t: (cut(s, i, e) + (hy ? "" : " ") + cut(n, 0, j - off)).trim(), before: cut(s, Math.max(0, i - 28), i), after: cut(n, j - off, j - off + 28), boxes: [a, b], s, i}); });
    }
  }
  const seen = new Set(); return hits.filter(h => { const k = h.boxes.map(b => b.o.map(v => Math.round(v)).join()).join("|"); if (seen.has(k)) return false; seen.add(k); return true; }).map(h => ({kind: h.kind, w: h.w, t: h.t, before: h.before, after: h.after, boxes: h.boxes, hide: /h/.test(h.s.k)}));
}
// What's under a box: {t: its words, box: the box, grown to cover the whole of each letter it takes}
function pdrUnder(K, letters, segs, box){
  const rg = pdrRg(box), on = new Set(); letters.forEach((l, i) => { if (K.touch(rg, pdrCore(l))) on.add(i); });
  let x0 = 0, x1 = box.w, y0 = 0, y1 = box.h;
  for (const i of on) { const l = letters[i]; if (l.sp) continue; const a = K.local(rg, ...l.p), b = K.local(rg, ...l.q); if (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1])) { x0 = Math.min(x0, a[0], b[0]); x1 = Math.max(x1, a[0], b[0]); } else { y0 = Math.min(y0, a[1], b[1]); y1 = Math.max(y1, a[1], b[1]); } }
  const a = rg.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), parts = [];
  for (const sg of segs) { let t = "", was = false; sg.at.forEach((n, k) => { if (n >= 0 ? on.has(n) : was && sg.at.slice(k + 1).some(m => on.has(m))) { t += sg.raw[k]; was = true; } else if (was && !/ $/.test(t)) { t += " "; was = false; } }); t = t.replace(/\s+/g, " ").trim(); if (t) parts.push({t, hide: /h/.test(sg.k)}); }
  const seen = new Set(), show = parts.filter(p => !p.hide || !parts.some(q => !q.hide)).map(p => p.t).filter(t => { const k = pdrFold(t); if (seen.has(k)) return false; seen.add(k); return true; });
  return {t: show.join(" "), parts: show, n: on.size, box: {o: [rg.o[0] + x0 * c - y0 * s, rg.o[1] + x0 * s + y0 * c], r: rg.r, w: x1 - x0, h: y1 - y0}};
}
// the word at a point (a tap), as a box, or null
function pdrWordAt(segs, x, y){
  for (const s of segs) { const a = x * s.d[0] + y * s.d[1], b = -x * s.d[1] + y * s.d[0]; if (b < s.b - 0.35 * s.em || b > s.b + 0.95 * s.em || a < s.a0 - 1 || a > s.a1 + 1) continue;
    let k = s.at.findIndex(n => n >= 0 && s.its[n] && a >= s.its[n].a - 0.5 && a <= s.its[n].a + s.its[n].w + 0.5 && !s.its[n].l.sp); if (k < 0) continue; let i = k, j = k + 1; while (i > 0 && s.t[i - 1] !== " ") i--; while (j < s.t.length && s.t[j] !== " ") j++;
    while (i < k && /["'(\[]/.test(s.t[i])) i++; while (j - 1 > k && /[.,;:!?)"'\]]/.test(s.t[j - 1])) j--; const box = pdrBox(s, i, j); if (box) return {t: s.raw.slice(i, j).join(""), box}; }
  return null;
}
// the text of a page that's turned into a picture, for its invisible layer: every line but what's under the boxes
function pdrKept(K, letters, boxes){
  const rgs = boxes.map(pdrRg), rest = letters.filter(l => !rgs.some(g => K.touch(g, pdrCore(l), 0.1)) && !l.up);
  return pdrLines(rest).map(s => { const o = s.its[s.at.find(n => n >= 0)], ws = []; let w = null; s.at.forEach((n, k) => { if (s.t[k] === " ") { w = null; return; } if (!w) ws.push(w = [s.raw[k], n >= 0 && s.its[n] ? s.its[n].a - s.a0 : 0]); else w[0] += s.raw[k]; });
    return o && ws.length ? {t: ws.map(x => x[0]).join(" "), ws, o: [s.a0 * s.d[0] - s.b * s.d[1], s.a0 * s.d[1] + s.b * s.d[0]], r: s.r, w: s.a1 - s.a0, h: s.em * 1.1, fs: s.em} : null; }).filter(Boolean);
}
/* The words to look for everywhere else in the file. main: what was marked, line by line; also: the names and numbers in it (a bookmark says
   "John Smith's appeal" when the box covered "From: John Smith, 42 Elm Street") */
function pdrWords(marks){
  const main = new Set(), also = new Set(), put = (S, t) => { const f = pdrFold(t).replace(/ +/g, " ").replace(/^[\s.,;:()"'-]+|[\s.,;:()"'-]+$/g, ""); if (f.replace(/[^\p{L}\p{N}]/gu, "").length >= 3) S.add(f); };
  for (const m of marks) for (const t of m.parts && m.parts.length ? m.parts : [m.t || ""]) {
    put(main, t); const w = String(t).split(/\s+/).filter(Boolean);
    w.forEach((x, i) => { if (/@/.test(x) || (x.match(/\d/g) || []).length >= 5) put(also, x); const y = w[i + 1]; if (y && /^[\p{Lu}]/u.test(x) && /^[\p{Lu}]/u.test(y) && x.length > 1 && y.length > 1 && !/[,;:]$/.test(x)) put(also, x + " " + y); });
  }
  return {main: [...main], also: [...also].filter(w => !main.has(w))};
}

/* ---- Shapes: what's drawn with lines and curves ---- */
const pdrArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
const pdrSide = (e, p) => (e[1][0] - e[0][0]) * (p[1] - e[0][1]) - (e[1][1] - e[0][1]) * (p[0] - e[0][0]);   // (over 0: on the inside)
const pdrEdges = Q => Q.map((p, i) => [p, Q[(i + 1) % 4]]);
// the part of a shape on one side of a line
function pdrHalf(P, e, inside){
  const out = [], k = inside ? 1 : -1; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = pdrSide(e, p) * k, b = pdrSide(e, q) * k; if (a >= 0) out.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
  return out;
}
const pdrInQ = (P, Q) => pdrEdges(Q).reduce((S, e) => S.length ? pdrHalf(S, e, true) : S, P);
// everything of a shape but what's in the box, in up to four pieces
function pdrOutQ(P, Q){ const out = []; let rest = P; for (const e of pdrEdges(Q)) { const o = pdrHalf(rest, e, false); if (o.length > 2 && pdrArea(o) > 1e-4) out.push(o); rest = pdrHalf(rest, e, true); if (rest.length < 3) break; } return out; }
const pdrIsIn = (p, Q) => pdrEdges(Q).every(e => pdrSide(e, p) > 0);
// do some points' surroundings and a box meet? (pts: a shape's corners; near enough for curves, whose control points surround them)
function pdrMeet(pts, Q){
  const ax = [[1, 0], [0, 1]], e = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]]; if (Math.abs(e[0]) > 1e-6 && Math.abs(e[1]) > 1e-6) ax.push(e, [-e[1], e[0]]);
  return ax.every(a => { let p0 = 1e18, p1 = -1e18, q0 = 1e18, q1 = -1e18; for (const p of pts) { const v = p[0] * a[0] + p[1] * a[1]; p0 = Math.min(p0, v); p1 = Math.max(p1, v); } for (const p of Q) { const v = p[0] * a[0] + p[1] * a[1]; q0 = Math.min(q0, v); q1 = Math.max(q1, v); } return p1 >= q0 && p0 <= q1; });
}
// the parts of a straight line outside the box, as [from, to] shares of its length
function pdrOutLine(p, q, Q){
  let t0 = 0, t1 = 1; for (const e of pdrEdges(Q)) { const a = pdrSide(e, p), b = pdrSide(e, q); if (a < 0 && b < 0) return [[0, 1]]; if (a < 0) t0 = Math.max(t0, a / (a - b)); else if (b < 0) t1 = Math.min(t1, a / (a - b)); }
  return t0 >= t1 ? [[0, 1]] : [[0, t0], [t1, 1]].filter(x => x[1] - x[0] > 1e-6);
}
const pdrCurve = (a, b, c, d, n) => Array.from({length: n}, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });

/* What pdeStripPage asks for each list of commands: the changes that take pictures and shapes out from under the boxes. o: {quads, old, rep,
   tasks: pictures whose pixels have to be painted over, stuck(why): this page can't be done in part, dry: only look} */
function pdrDraw(L, doc, K, o){
  const ctx = doc.context, N = L.PDFName.of, at = v => v instanceof L.PDFRef ? ctx.lookup(v) : v, get = (d, k) => d instanceof L.PDFDict ? at(d.get(N(k))) : null, nm = v => { v = at(v); return v instanceof L.PDFName ? v.decodeText() : ""; }, num = v => { v = at(v); return v instanceof L.PDFNumber ? v.asNumber() : NaN; };
  const hitQ = o.boxes.map(b => pdrQuad(b, -0.15)), cutQ = o.boxes.map(b => pdrQuad(b, -Math.min(0.2, b.w / 4, b.h / 4))), allQ = o.boxes.map(b => pdrQuad(b, 0.6)), busyOf = new Map();
  // does a pattern or a soft mask have words or pictures of its own in it?
  const busy = s => { if (!s || !s.dict) return false; if (busyOf.has(s)) return busyOf.get(s); let b = true; try { b = K.lex(s instanceof L.PDFRawStream ? L.decodePDFRawStream(s).decode() : s.getUnencodedContents()).some(x => /^(Tj|TJ|'|"|Do|BI)$/.test(x.op)); } catch (e) {} busyOf.set(s, b); return b; };
  const toObj = t => t.t === "n" ? N(t.v) : t.t === "#" ? L.PDFNumber.of(t.v) : t.t === "s" ? L.PDFHexString.of(Array.from(t.v, c => (c < 16 ? "0" : "") + c.toString(16)).join("")) : t.t === "b" ? (t.v ? L.PDFBool.True : L.PDFBool.False) : t.t === "a" ? (() => { const a = ctx.obj([]); t.v.forEach(x => a.push(toObj(x))); return a; })() : t.t === "d" ? (() => { const d = ctx.obj({}); Object.entries(t.v).forEach(([k, v]) => d.set(N(k), toObj(v))); return d; })() : L.PDFNull;
  const LONG = {BPC: "BitsPerComponent", CS: "ColorSpace", D: "Decode", DP: "DecodeParms", F: "Filter", H: "Height", IM: "ImageMask", I: "Interpolate", W: "Width"}, NAMES = {G: "DeviceGray", RGB: "DeviceRGB", CMYK: "DeviceCMYK", I: "Indexed", AHx: "ASCIIHexDecode", A85: "ASCII85Decode", LZW: "LZWDecode", Fl: "FlateDecode", RL: "RunLengthDecode", CCF: "CCITTFaxDecode", DCT: "DCTDecode"};
  return (ops, bytes, env) => {
    const sw = [], st = [], res = env.res; let g = {m: env.ctm, lw: 1, pf: null, ps: null, sm: null, uf: null, us: null}, path = [], sub = null, from = -1, clip = "";
    const xd = make => { let d = get(res, "XObject"); if (!d && make && res instanceof L.PDFDict) { d = ctx.obj({}); res.set(N("XObject"), d); } return d; }, fresh = d => { let k = 1; while (d.get(N("SbRd" + k))) k++; return "SbRd" + k; };
    const go = (x, y, s) => { sub = {s: [x, y], seg: [], raw: null}; path.push(sub); if (from < 0) from = s; };
    const pat = a => { const x = a[a.length - 1], p = x && x.t === "n" ? get(get(res, "Pattern"), x.v) : null; return p && p.dict && num(p.dict.get(N("PatternType"))) === 1 ? p : null; };
    // (a pattern nothing is painted with any more goes too, with the words in it: uses, each time one is picked)
    const uses = [], pick = (op, p) => { if (!p) return null; const u = {op, kept: 0, cut: 0}; uses.push(u); return u; }, used = (f, l, how) => { if (f && g.uf) g.uf[how]++; if (l && g.us) g.us[how]++; };
    const P = p => pdrAt(g.m, p[0], p[1]);
    function picture(op, obj, ref, stencil){
      const quad = [[0, 0], [1, 0], [1, 1], [0, 1]].map(P), on = o.boxes.map((b, i) => i).filter(i => pdrMeet(quad, hitQ[i]) && pdrArea(pdrInQ(quad, hitQ[i])) > 0); if (!on.length) return;
      if (g.sm && busy(g.sm)) { o.stuck("mask"); return; }
      const A = pdrArea(quad), W = num(obj.dict.get(N("Width"))), H = num(obj.dict.get(N("Height"))); if (ref) o.old.add(ref);
      if (!(A > 0) || on.some(i => pdrArea(pdrInQ(quad, allQ[i])) > A * 0.998)) { o.rep.pics++; o.seen.push({whole: true}); sw.push({s: op.s, e: op.e, text: ""}); return; }
      if (!(W > 0 && H > 0)) { o.stuck("picture"); return; }
      const inv = K.inv(g.m), polys = on.map(i => pdrQuad(o.boxes[i]).map(q => { const u = pdrAt(inv, q[0], q[1]); return [u[0] * W, (1 - u[1]) * H]; })), t = {obj, W, H, stencil, polys}; o.tasks.push(t); o.rep.parts++;
      if (o.dry) return; const d = xd(true); if (!d) { o.stuck("picture"); return; }
      const name = fresh(d); t.ref = ctx.nextRef(); d.set(N(name), t.ref); sw.push({s: op.s, e: op.e, text: `/${name} Do`});
    }
    function paint(op){
      const subs = path, s0 = from, c = clip; path = []; sub = null; from = -1; clip = ""; if (!subs.length) return;
      const fill = /^(f|F|f\*|B\*?|b\*?)$/.test(op.op), line = /^(S|s|B\*?|b\*?)$/.test(op.op), eo = /\*$/.test(op.op), shut = /^[sb]/.test(op.op), inv = Math.abs(g.m[0] * g.m[3] - g.m[1] * g.m[2]) > 1e-12 ? K.inv(g.m) : null, half = line ? g.lw * Math.sqrt(Math.abs(g.m[0] * g.m[3] - g.m[1] * g.m[2])) / 2 : 0;
      let any = false;
      for (const u of subs) {
        const pts = [P(u.s)]; let straight = true; u.seg.forEach(q => { for (let k = 0; k < q.length; k += 2) pts.push(P([q[k], q[k + 1]])); if (q.length > 2) straight = false; }); if (shut) u.shut = true; u.pts = pts;
        u.on = hitQ.map((_, i) => i).filter(i => pdrMeet(pts, hitQ[i])); if (!u.on.length) continue;
        // a rule, a table's border, a background: it goes on past the box, and what's under the box says nothing
        const flat = straight && pts.length <= 5 && pts.every((p, i) => !i || Math.abs(p[0] - pts[i - 1][0]) < 0.4 || Math.abs(p[1] - pts[i - 1][1]) < 0.4), into = u.on.some(i => pts.some(p => pdrIsIn(p, cutQ[i])));
        if (u.on.some(i => pts.every(p => pdrIsIn(p, pdrQuad(o.boxes[i], 0.6 + half))))) u.how = fill || line || !flat ? "gone" : ""; else if (!flat || (into && (fill || line))) u.how = "cut"; if (!u.how) u.by = true; else any = true;
      }
      const touched = subs.some(u => u.on.length); if (!touched) { used(fill, line, "kept"); return; }
      const part = subs.some(u => u.how !== "gone"); used(fill, line, part ? "kept" : "cut");
      if (g.sm && busy(g.sm) && (fill || line)) { o.stuck("mask"); return; } if (((fill && g.pf && busy(g.pf)) || (line && g.ps && busy(g.ps))) && subs.some(u => u.on.length && u.how !== "gone")) { o.stuck("pattern"); return; }
      if (!any) return; o.rep.shapes++; o.seen.push({shape: true}); if (o.dry) return;
      const f = p => { const q = pdrAt(inv, p[0], p[1]); return K.fmt(q[0]) + " " + K.fmt(q[1]); }, own = u => u.raw || [`${u.s.map(K.fmt).join(" ")} m`].concat(u.seg.map(q => `${q.map(K.fmt).join(" ")} ${q.length > 2 ? "c" : "l"}`), u.shut ? ["h"] : []).join(" ");
      const bits = u => { const out = [P(u.s)]; u.seg.forEach(q => { const a = out[out.length - 1]; if (q.length === 2) out.push(P(q)); else out.push(...pdrCurve(a, P([q[0], q[1]]), P([q[2], q[3]]), P([q[4], q[5]]), 16)); }); return out; };
      const solid = subs.map(u => u.how === "gone" ? "" : u.how !== "cut" ? own(u) : !inv ? "" : u.on.reduce((ps, i) => ps.flatMap(p => pdrOutQ(p, cutQ[i])), [bits(u)]).map(p => p.map((q, i) => `${f(q)} ${i ? "l" : "m"}`).join(" ") + " h").join(" ")).filter(Boolean).join(" ");
      const wire = !line ? "" : subs.map(u => {
        if (u.how === "gone") return ""; if (u.how !== "cut") return own(u); if (!inv) return ""; const pts = bits(u); if (u.shut) pts.push(pts[0]); const out = []; let pen = null;
        for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; let keep = [[0, 1]]; for (const q of u.on) { const no = pdrOutLine(a, b, cutQ[q]); keep = keep.flatMap(([x, y]) => no.map(([m, n]) => [Math.max(x, m), Math.min(y, n)]).filter(z => z[1] - z[0] > 1e-6)); }
          for (const [x, y] of keep) { const p = [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x], q = [a[0] + (b[0] - a[0]) * y, a[1] + (b[1] - a[1]) * y]; if (!pen || Math.hypot(pen[0] - p[0], pen[1] - p[1]) > 1e-6) out.push(f(p) + " m"); out.push(f(q) + " l"); pen = q; } }
        return out.join(" "); }).filter(Boolean).join(" ");
      sw.push({s: s0, e: op.e, text: [fill && solid ? `${solid} ${eo ? "f*" : "f"}` : "", line && wire ? `${wire} S` : "", c ? `${solid || "0 0 0 0 re"} ${c} n` : ""].filter(Boolean).join("\n") || "n"});
      if (!fill && !line && !c) sw.pop();
    }
    for (const op of ops) {
      const a = op.args.map(x => x && x.t === "#" ? x.v : NaN), ok = n => a.length >= n && a.slice(0, n).every(Number.isFinite), cur = () => sub ? sub.seg.length ? sub.seg[sub.seg.length - 1].slice(-2) : sub.s : [0, 0];
      switch (op.op) {
        case "q": st.push(Object.assign({}, g)); break; case "Q": if (st.length) g = st.pop(); break; case "cm": if (ok(6)) g.m = pdrMul(a, g.m); break; case "w": if (ok(1)) g.lw = a[0]; break;
        case "gs": { const d = op.args[0] ? get(get(res, "ExtGState"), op.args[0].v) : null, lw = get(d, "LW"), sm = get(d, "SMask"); if (lw) g.lw = num(lw); if (sm) g.sm = sm instanceof L.PDFDict ? get(sm, "G") : null; break; }
        case "g": case "rg": case "k": case "cs": case "sc": g.pf = g.uf = null; break; case "G": case "RG": case "K": case "CS": case "SC": g.ps = g.us = null; break; case "scn": g.pf = pat(op.args); g.uf = pick(op, g.pf); break; case "SCN": g.ps = pat(op.args); g.us = pick(op, g.ps); break;
        case "Tj": case "TJ": case "'": case '"': used(true, true, "kept"); break;
        case "m": if (ok(2)) go(a[0], a[1], op.s); break; case "l": if (ok(2)) { if (!sub) go(a[0], a[1], op.s); else { if (sub.done) go(...sub.s, op.s); sub.seg.push([a[0], a[1]]); } } break;
        case "c": if (ok(6)) { if (!sub || sub.done) go(...(sub ? sub.s : [a[0], a[1]]), op.s); sub.seg.push(a.slice(0, 6)); } break; case "v": if (ok(4)) { if (!sub || sub.done) go(...(sub ? sub.s : [a[0], a[1]]), op.s); sub.seg.push([...cur(), ...a.slice(0, 4)]); } break; case "y": if (ok(4)) { if (!sub || sub.done) go(...(sub ? sub.s : [a[0], a[1]]), op.s); sub.seg.push([a[0], a[1], a[2], a[3], a[2], a[3]]); } break;
        case "h": if (sub) { sub.shut = sub.done = true; } break;
        case "re": if (ok(4)) { const [x, y, w, h] = a; go(x, y, op.s); sub.seg.push([x + w, y], [x + w, y + h], [x, y + h]); sub.shut = sub.done = true; sub.raw = `${a.slice(0, 4).map(K.fmt).join(" ")} re`; } break;
        case "W": case "W*": clip = op.op; break; case "S": case "s": case "f": case "F": case "f*": case "B": case "B*": case "b": case "b*": case "n": paint(op); break;
        case "Do": { used(true, true, "kept"); const d = xd(), ref = d && op.args[0] ? d.get(N(op.args[0].v)) : null, x = at(ref); if (!x || !x.dict) break; const t = nm(x.dict.get(N("Subtype"))); if (t === "Image") picture(op, x, ref, get(x.dict, "ImageMask") === L.PDFBool.True);
          else if (t === "Form" && g.sm && busy(g.sm)) { const B = get(x.dict, "BBox"), M = get(x.dict, "Matrix"), m = M instanceof L.PDFArray && M.size() === 6 ? pdrMul(M.asArray().map(num), g.m) : g.m, b = B instanceof L.PDFArray ? B.asArray().map(num) : null; if (!b || hitQ.some(Q => pdrMeet([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(p => pdrAt(m, p[0], p[1])), Q))) o.stuck("mask"); } break; }
        case "BI": { used(true, true, "kept"); const d = ctx.obj({Type: "XObject", Subtype: "Image"}), v = op.d || []; for (let i = 0; i + 1 < v.length; i += 2) { const k = v[i].t === "n" ? LONG[v[i].v] || v[i].v : ""; if (!k || k === "L" || k === "Length") continue; let x = v[i + 1]; const ren = y => y.t === "n" ? {t: "n", v: NAMES[y.v] || y.v} : y.t === "a" ? {t: "a", v: y.v.map(ren)} : y; if (k === "ColorSpace" || k === "Filter") x = ren(x); let val = toObj(x); if (k === "ColorSpace" && x.t === "n") { const own = get(res, "ColorSpace"), r = own && own.get(N(v[i + 1].v)); if (r) val = r; } d.set(N(k), val); }
          picture(op, L.PDFRawStream.of(d, bytes.slice(op.ds, op.de)), null, d.get(N("ImageMask")) === L.PDFBool.True); break; }
      }
    }
    for (const u of uses) if (u.cut && !u.kept) sw.push({s: u.op.s, e: u.op.e, text: ""});
    return sw;
  };
}
// one of the file's pictures on a page of its own, as big as it has pixels, for the browser to draw: that reads every kind of picture there is
async function pdrOne(L, doc, t){
  const N = L.PDFName.of, nd = await L.PDFDocument.create(), d = t.obj.dict.clone(doc.context); ["OC", "Metadata", "Alternates", "PieceInfo", "StructParent", "OPI", "AF"].forEach(k => d.delete(N(k)));
  const copy = L.PDFObjectCopier.for(doc.context, nd.context).copy(L.PDFRawStream.of(d, t.obj.contents || t.obj.getContents())), pg = nd.addPage([t.W, t.H]), ref = nd.context.register(copy);
  pg.node.set(N("Resources"), nd.context.obj({XObject: {I: ref}})); pg.node.set(N("Contents"), nd.context.register(nd.context.stream(`q 0 g ${t.W} 0 0 ${t.H} 0 0 cm /I Do Q`))); return nd.save({useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false});
}

/* ---- The rest of the file ---- */
// Every dictionary in the file, with what each thing in it is called: each(dict, holder's key)
function pdrEach(L, doc, each){
  const go = (v, k, n) => { if (n > 60) return; if (v instanceof L.PDFDict) { each(v, k); for (const [q, x] of v.entries()) if (!(x instanceof L.PDFRef)) go(x, q.decodeText(), n + 1); } else if (v instanceof L.PDFArray) v.asArray().forEach(x => { if (!(x instanceof L.PDFRef)) go(x, k, n + 1); }); else if (v && v.dict instanceof L.PDFDict) go(v.dict, k, n + 1); };
  for (const [, o] of doc.context.enumerateIndirectObjects()) go(o, "", 0);
}
// what shows on a page, or is an address, and isn't changed behind anyone's back: it's found by looking for it, and marked
const PDR_SHOWN = new Set(["V", "DV", "Opt", "Contents", "RC", "CA", "AC", "URI", "DA", "DS", "ID", "F", "UF", "JS", "Cert", "M", "CreationDate", "ModDate", "O", "U", "OE", "UE", "Perms", "CheckSum", "Ordering", "Registry", "CharSet", "Lang"]);
const pdrText = (L, v) => { if (!(v instanceof L.PDFString || v instanceof L.PDFHexString)) return null; try { return v.decodeText(); } catch (e) { return null; } };
// a text with some words in it taken out, or null when none are
function pdrScrub(text, words){
  const f = [], at = []; [...String(text)].forEach((c, i) => { for (const x of pdrFold(c)) { f.push(x); at.push(i); } }); const s = f.join(""), chars = [...String(text)], cut = new Uint8Array(chars.length); let n = 0;
  for (const w of words) { if (!w) continue; for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) { if (pdrWordy(w[0]) && pdrWordy(s[i - 1]) || pdrWordy(w[w.length - 1]) && pdrWordy(s[i + w.length])) continue; for (let k = at[i]; k <= at[i + w.length - 1]; k++) cut[k] = 1; n++; } }
  if (!n) return null; let out = ""; chars.forEach((c, i) => { if (!cut[i]) out += c; else if (!cut[i - 1]) out += "[Redacted]"; }); return out;
}
/* Takes what's under the boxes out of the file.
   job: {boxes: a Map from page number to its boxes, notes: a Map from page number to the comments and links that go whole (their numbers, as
   PDF.js gives them: "12R"), words: {main, also} (pdrWords), pics: a Set of pages to turn into pictures}
   tools: {pixels({pdf, W, H, stencil, polys}): a picture painted over (done by the browser), page(p, boxes): a page drawn with its boxes on it
   {bytes, w, h, view}, text(L, doc, p, boxes): adds the invisible words of a page that's a picture now}
   Gives {bytes, rep} or, when a page can't be done in part, {stuck: [[page, why]]} */
async function pdrRedact(L, K, bytes, job, tools){
  const doc = await L.PDFDocument.load(bytes, {updateMetadata: false, ignoreEncryption: true}); if (doc.isEncrypted) throw Object.assign(new Error("This PDF is locked, so it can't be changed without its password."), {code: "locked"});
  const ctx = doc.context, N = L.PDFName.of, at = v => v instanceof L.PDFRef ? ctx.lookup(v) : v, get = (d, k) => d instanceof L.PDFDict ? at(d.get(N(k))) : null, nm = v => { v = at(v); return v instanceof L.PDFName ? v.decodeText() : ""; }, num = v => { v = at(v); return v instanceof L.PDFNumber ? v.asNumber() : NaN; };
  const old = new Set(), gone = new Set(), stuck = new Map(), tasks = [], pics = job.pics || new Set(), enc = new TextEncoder();
  const rep = {letters: 0, pics: 0, parts: 0, shapes: 0, notes: 0, links: 0, fields: 0, bookmarks: 0, alt: 0, files: 0, scripts: 0, info: [], pages: [...job.boxes.keys()].sort((a, b) => a - b), pictured: [...pics].sort((a, b) => a - b)};
  await K.sweep(L, doc);   // (what nothing uses goes first, so it isn't counted)
  for (const [p, boxes] of job.boxes) {
    const pg = K.page(L, doc, p); if (!pg || !boxes.length) continue; const node = pg.node, seen = [];
    // what the page has in its lists but doesn't draw any more goes too
    for (const k of ["XObject", "Pattern", "ExtGState"]) { const d = get(pg.res, k); if (d instanceof L.PDFDict) d.values().forEach(v => old.add(v)); }
    const pic = pics.has(p), r = K.strip(L, doc, pg, boxes.map(b => Object.assign(pdrRg(b), {touch: true})), pic, {old, all: true, more: pdrDraw(L, doc, K, {boxes, old, rep, tasks: pic ? [] : tasks, seen, dry: pic, stuck: why => { if (!stuck.has(p)) stuck.set(p, why); }})});
    rep.letters += r.info.reduce((n, I) => n + (I ? I.n - I.spaces : 0), 0); if (r.blind.some(Boolean) && !stuck.has(p)) stuck.set(p, "font");
    if (pic) {
      // the page as a picture, with the boxes on it and nothing under them
      const ids = new Set(); for (const o of K.lex(pg.content)) if (o.op === "BDC" && o.args[1]) { const d = o.args[1].t === "d" ? o.args[1].v.MCID : null, q = o.args[1].t === "n" ? get(get(pg.res, "Properties"), o.args[1].v) : null, id = d ? d.v : q ? num(q.get(N("MCID"))) : NaN; if (Number.isFinite(id)) ids.add(id); } if (ids.size) K.untag(L, doc, node, ids, true);
      const im = await tools.page(p, boxes), [x0, y0, x1, y1] = im.view, ref = ctx.register(ctx.stream(im.bytes, {Type: "XObject", Subtype: "Image", Width: im.w, Height: im.h, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode"}));
      node.set(N("Resources"), ctx.obj({XObject: {SbPage: ref}})); node.set(N("Contents"), ctx.register(ctx.flateStream(`q ${K.fmt(x1 - x0)} 0 0 ${K.fmt(y1 - y0)} ${K.fmt(x0)} ${K.fmt(y0)} cm /SbPage Do Q\n`))); node.delete(N("Group"));
      await tools.text(L, doc, p, boxes);
    } else {
      const box = boxes.map(b => { const a = (b.r || 0) * Math.PI / 180; return `q 0 g ${[Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), b.o[0], b.o[1]].map(K.fmt).join(" ")} cm 0 0 ${K.fmt(b.w)} ${K.fmt(b.h)} re f Q\n`; }).join("");
      const a = enc.encode("q\n".repeat(1 + r.under)), z = enc.encode("\n" + "Q\n".repeat(r.open) + "Q\n/Artifact BMC\n" + box + "EMC\n"), all = new Uint8Array(a.length + r.bytes.length + z.length); all.set(a); all.set(r.bytes, a.length); all.set(z, a.length + r.bytes.length); node.set(N("Contents"), ctx.register(ctx.flateStream(all)));
    }
    notes(node, boxes);
  }
  for (const [p, ids] of job.notes || []) { const pg = doc.getPages()[p - 1]; if (pg && ids.size) notes(pg.node, [], ids); }
  for (const p of pics) stuck.delete(p); if (stuck.size) return {stuck: [...stuck].sort((a, b) => a[0] - b[0])};
  for (const t of tasks) {
    const out = t.ref && await tools.pixels({pdf: await pdrOne(L, doc, t), W: t.W, H: t.H, stencil: t.stencil, polys: t.polys, photo: ["DCTDecode", "JPXDecode"].some(f => nm(t.obj.dict.get(N("Filter"))) === f || (at(t.obj.dict.get(N("Filter"))) instanceof L.PDFArray && at(t.obj.dict.get(N("Filter"))).asArray().some(x => nm(x) === f)))});
    const d = {Type: "XObject", Subtype: "Image", Width: out.w, Height: out.h, BitsPerComponent: out.bits}; if (t.stencil) d.ImageMask = true; else d.ColorSpace = out.comps === 1 ? "DeviceGray" : "DeviceRGB"; if (out.jpeg) d.Filter = "DCTDecode";
    const s = out.jpeg ? ctx.stream(out.bytes, d) : ctx.flateStream(out.bytes, d); if (out.alpha) s.dict.set(N("SMask"), ctx.register(ctx.flateStream(out.alpha, {Type: "XObject", Subtype: "Image", Width: out.w, Height: out.h, ColorSpace: "DeviceGray", BitsPerComponent: 8})));
    for (const k of ["OC", "Interpolate", "StructParent"]) { const v = t.obj.dict.get(N(k)); if (v) s.dict.set(N(k), v); } ctx.assign(t.ref, s);
  }
  // comments, links and form answers that touch a box. (Handwriting only when a stroke does: an app can keep a whole page of it as one)
  function notes(node, boxes, ids){
    const list = get(node, "Annots"); if (!(list instanceof L.PDFArray)) return; const qs = boxes.map(b => pdrQuad(b, -0.5));
    const keep = list.asArray().filter(ref => {
      const d = at(ref); if (!(d instanceof L.PDFDict)) return false; const named = !!ids && ref instanceof L.PDFRef && ids.has(ref.objectNumber + "R" + (ref.generationNumber || "")), sub = nm(d.get(N("Subtype"))), R = get(d, "Rect"), r = R instanceof L.PDFArray ? R.asArray().map(num) : null; if (!named && (!r || r.length < 4 || !r.every(Number.isFinite))) return true;
      let on; const qp = get(d, "QuadPoints"), ink = get(d, "InkList"), hit = (x0, y0, x1, y1) => qs.some((Q, i) => { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; if (!pdrMeet(P, Q)) return false; const I = pdrInQ(P, Q); if (I.length < 3) return false; const h = Math.max(...I.map(q => q[1])) - Math.min(...I.map(q => q[1])), b = boxes[i]; return h >= 0.2 * Math.min(y1 - y0, b.r % 180 ? b.w : b.h); });
      if (named) on = true; else if (qp instanceof L.PDFArray && qp.size() >= 8) { const v = qp.asArray().map(num); on = false; for (let i = 0; i + 7 < v.length; i += 8) { const xs = [v[i], v[i + 2], v[i + 4], v[i + 6]], ys = [v[i + 1], v[i + 3], v[i + 5], v[i + 7]]; if (hit(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))) on = true; } }
      else if (sub === "Ink" && ink instanceof L.PDFArray) on = ink.asArray().some(s => { const v = at(s) instanceof L.PDFArray ? at(s).asArray().map(num) : []; for (let i = 0; i + 1 < v.length; i += 2) { const p = [v[i], v[i + 1]], q = i + 3 < v.length ? [v[i + 2], v[i + 3]] : p; if (qs.some(Q => pdrMeet([p, q], Q))) return true; } return false; });
      else on = hit(Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3]));
      if (!on) return true; if (ref instanceof L.PDFRef) gone.add(ref); if (sub === "Link") rep.links++; else if (sub === "Widget") rep.fields++; else if (sub === "Popup") return false; else rep.notes++; return false;
    });
    if (keep.length !== list.size()) node.set(N("Annots"), ctx.obj(keep));
  }
  // files and scripts inside it
  const root = doc.catalog, names = get(root, "Names"); if (names instanceof L.PDFDict) { const count = d => { const a = get(d, "Names"), k = get(d, "Kids"); return (a instanceof L.PDFArray ? Math.floor(a.size() / 2) : 0) + (k instanceof L.PDFArray ? k.asArray().reduce((n, x) => n + count(at(x)), 0) : 0); }; if (get(names, "EmbeddedFiles")) { rep.files += count(get(names, "EmbeddedFiles")); names.delete(N("EmbeddedFiles")); } if (get(names, "JavaScript")) { rep.scripts += count(get(names, "JavaScript")) || 1; names.delete(N("JavaScript")); } }
  doc.getPages().forEach(pg => { const a = get(pg.node, "Annots"); if (!(a instanceof L.PDFArray)) return; const keep = a.asArray().filter(r => { const d = at(r); if (!(d instanceof L.PDFDict) || nm(d.get(N("Subtype"))) !== "FileAttachment") return true; if (r instanceof L.PDFRef) gone.add(r); rep.files++; return false; }); if (keep.length !== a.size()) pg.node.set(N("Annots"), ctx.obj(keep)); });
  // what it says about itself: its title and author, when it was made, and each app's own notes (Illustrator keeps a whole second drawing)
  const info = at(ctx.trailerInfo.Info); if (info instanceof L.PDFDict) for (const [k, v] of info.entries()) { const t = pdrText(L, v); if (t && t.trim() && /^(Title|Author|Subject|Keywords)$/.test(k.decodeText())) rep.info.push(k.decodeText().toLowerCase()); } ctx.trailerInfo.Info = undefined;
  ["SpiderInfo", "Collection"].forEach(k => root.delete(N(k))); const af = get(root, "AcroForm"); if (af instanceof L.PDFDict) af.delete(N("XFA"));
  let xmp = false; const js = d => d instanceof L.PDFDict && (nm(d.get(N("S"))) === "JavaScript" || !!d.get(N("JS")));
  pdrEach(L, doc, d => {
    if (d.get(N("Metadata"))) { d.delete(N("Metadata")); xmp = true; } ["PieceInfo", "LastModified", "Thumb"].forEach(k => d.delete(N(k))); if (d.get(N("AF"))) d.delete(N("AF"));
    if (d.get(N("AA"))) { d.delete(N("AA")); rep.scripts++; } for (const k of ["A", "OpenAction", "Next"]) if (js(at(d.get(N(k))))) { d.delete(N(k)); rep.scripts++; }
  });
  if (xmp && !rep.info.length) rep.info.push("other details");
  // what's gone is taken off every list that still names it: a form's fields, a comment's replies, the reading order
  for (let more = true, n = 0; more && n < 30; n++) {
    more = false;
    for (const [ref, o] of ctx.enumerateIndirectObjects()) { const d = o instanceof L.PDFDict ? o : null; if (!d || gone.has(ref)) continue; if ([...["Parent", "IRT"]].some(k => gone.has(d.get(N(k))) && (k === "IRT" || nm(d.get(N("Subtype"))) === "Popup"))) { gone.add(ref); more = true; } const kids = get(d, "Kids"); if (kids instanceof L.PDFArray && kids.size() && (d.get(N("T")) || d.get(N("FT"))) && !d.get(N("S")) && kids.asArray().every(k => gone.has(k))) { gone.add(ref); more = true; } }
  }
  if (gone.size) { const clean = v => { if (v instanceof L.PDFDict) { for (const [k, x] of v.entries()) if (gone.has(x)) v.delete(k); else if (!(x instanceof L.PDFRef)) clean(x); } else if (v instanceof L.PDFArray) { for (let i = v.size() - 1; i >= 0; i--) { const x = v.get(i); if (gone.has(x)) v.remove(i); else if (!(x instanceof L.PDFRef)) clean(x); } } else if (v && v.dict instanceof L.PDFDict) clean(v.dict); }; for (const [ref, o] of ctx.enumerateIndirectObjects()) if (!gone.has(ref)) clean(o); gone.forEach(r => ctx.delete(r)); }
  // the same words in a bookmark, a picture's description, a name nobody sees
  const words = (job.words.main || []).concat(job.words.also || []).sort((a, b) => b.length - a.length), tidy = (v, put, k, d) => { const t = pdrText(L, v), n = t && pdrScrub(t, words); if (n == null || n === "") return; put(L.PDFHexString.fromText(n)); if (k === "Title" && d.get(N("Parent"))) rep.bookmarks++; else rep.alt++; };
  if (words.length) pdrEach(L, doc, (d, key) => { for (const [q, v] of d.entries()) { const k = q.decodeText(); if (PDR_SHOWN.has(k)) continue; if (v instanceof L.PDFArray) { const deep = a => { for (let i = 0; i < a.size(); i++) { const x = a.get(i); if (x instanceof L.PDFArray) deep(x); else tidy(x, n => a.set(i, n), k, d); } }; deep(v); } else tidy(v, n => d.set(q, n), k, d); }
    if (key === "Dests" || d === get(root, "Dests")) for (const [q] of d.entries()) if (pdrScrub(q.decodeText(), words)) d.delete(q); });
  for (const [, o] of ctx.enumerateIndirectObjects()) if (words.length && o instanceof L.PDFArray) for (let i = 0; i < o.size(); i++) tidy(o.get(i), n => o.set(i, n), "", null);
  K.stamp(doc); await K.sweep(L, doc, old);
  return {bytes: await doc.save({useObjectStreams: false, updateFieldAppearances: false}), rep};
}

/* ---- Looking again ----
   At the finished file, opened afresh. {letters: on each page, how many are still under a box; pics: its pictures that a box covers part of,
   as jobs for tools.pixels; words: [[word, where]] for the words found in what can't be seen on a page; drawn: [[word, page or 0]] for those
   in the commands that draw the pages (fine when the word still shows somewhere else); shown: [[word, where]] for those in comments, links
   and answers} */
async function pdrCheck(L, K, bytes, job){
  const doc = await L.PDFDocument.load(bytes, {updateMetadata: false}), ctx = doc.context, N = L.PDFName.of, at = v => v instanceof L.PDFRef ? ctx.lookup(v) : v, get = (d, k) => d instanceof L.PDFDict ? at(d.get(N(k))) : null, out = {letters: new Map(), pics: [], words: [], drawn: [], shown: [], streams: 0};
  for (const [p, boxes] of job.boxes) {
    const pg = K.page(L, doc, p), tasks = [], rep = {}; let bad = 0; const r = K.strip(L, doc, pg, boxes.map(b => Object.assign(pdrRg(b), {touch: true, k: 0.6})), true, {old: new Set(), more: pdrDraw(L, doc, K, {boxes, old: new Set(), rep, tasks, seen: [], stuck: () => {}, dry: true})});
    bad = r.info.reduce((n, I) => n + (I ? I.n - I.spaces : 0), 0); if (bad > 0) out.letters.set(p, bad); if (job.pics && job.pics.has(p)) continue;
    for (const t of tasks) out.pics.push({p, job: {pdf: await pdrOne(L, doc, t), W: t.W, H: t.H, stencil: t.stencil, polys: t.polys, look: true}});
  }
  const words = (job.words.main || []).filter(w => w.replace(/[^\p{L}\p{N}]/gu, "").length >= 4), has = (t, where, to) => { const f = pdrFold(t).replace(/ +/g, " "); for (const w of words) if (pdrScrub(f, [w])) (to || out.words).push([w, where]); };
  const drawn = new Map(), plain = new TextDecoder("latin1"); doc.getPages().forEach((pg, i) => { const a = at(pg.node.get(N("Contents"))); drawn.set(a, i + 1); if (a instanceof L.PDFArray) a.asArray().forEach(x => drawn.set(at(x), i + 1)); });
  for (const [, o] of ctx.enumerateIndirectObjects()) {
    if (!(o instanceof L.PDFRawStream)) continue; out.streams++; const d = o.dict, sub = get(d, "Subtype"), t = sub instanceof L.PDFName ? sub.decodeText() : ""; if (t === "Image" || d.get(N("Length1")) || /^(Type1C|CIDFontType0C|OpenType)$/.test(t)) continue;
    let b; try { b = L.decodePDFRawStream(o).decode(); } catch (e) { continue; } let n = 0; const m = Math.min(b.length, 4000); for (let i = 0; i < m; i++) if (b[i] === 0 || b[i] === 9 || b[i] === 10 || b[i] === 13 || b[i] > 31) n++; if (!m || n < m * 0.9) continue; const draws = drawn.has(o) || t === "Form"; has(plain.decode(b).replace(/\0/g, ""), draws ? drawn.get(o) || 0 : "stream", draws ? out.drawn : null);
  }
  pdrEach(L, doc, d => { for (const [q, v] of d.entries()) { const k = q.decodeText(); (v instanceof L.PDFArray ? v.asArray() : [v]).forEach(x => { const t = pdrText(L, x); if (t) has(t, k, PDR_SHOWN.has(k) ? out.shown : null); }); } });
  return out;
}
/*PDFREDACT-END*/
Object.assign(window.SBPDFX, {letters: pdrLetters, lines: pdrLines, find: pdrFind, under: pdrUnder, wordAt: pdrWordAt, kept: pdrKept, words: pdrWords, within: pdrIn, touches: (K, b, l, k) => K.touch(pdrRg(b), pdrCore(l), k), quad: pdrQuad, scrub: pdrScrub, redact: pdrRedact, recheck: pdrCheck, core: pdrCore, fold: pdrFold, kinds: PDR_KINDS, want: pdrWant});
})();
