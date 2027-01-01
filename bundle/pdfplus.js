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
      let n = 0, ink = false; const gl = []; for (const g of a[0] || []) { if (typeof g === "number") n -= g * s.fs / 1000; else if (g) { const w = g.width * s.fm * s.fs; if (!g.isSpace && String(g.unicode || "x").trim()) { ink = true; gl.push(n, n + w, g.unicode || ""); } n += w + s.ch + (g.isSpace ? s.wd : 0); } }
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
