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
