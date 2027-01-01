// node tests/pdf-plus.test.js
// The bigger PDF tools' engine (module 99-pdf-plus, loaded when first used): locked PDFs
const assert = require("assert"), path = require("path"), fs = require("fs");
const L = require("pdf-lib"), LC = require("../vendor/pdflib/pdf-lib-crypt.min.js");
const src = require("../scripts/app-files").source();
const block = (a, b, names) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, "markers " + a); return new Function(src.slice(i + a.length, j) + `; return {${names}};`)(); };
const E = block("/*PDFEDIT-ENGINE-START*/", "/*PDFEDIT-ENGINE-END*/", "pdeBake, pdeSweep");
const window = {}; new Function("window", fs.readFileSync(path.join(__dirname, "..", "bundle", "pdfplus.js"), "utf8"))(window); const X = window.SBPDFX;
const {read} = require("./pdf-kit");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

(async () => {
  /* ---- Locked PDFs ---- */
  const plain = await (async () => { const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"); for (let i = 1; i <= 2; i++) d.addPage([612, 792]).drawText(`Locked words ${i}`, {x: 72, y: 700, size: 14, font: f}); d.getForm().createTextField("Name").addToPage(d.getPage(0), {x: 72, y: 600, width: 200, height: 20}); d.getForm().getTextField("Name").setText("Sam"); return d.save(); })();
  const lock = async (algorithm, userPassword, ownerPassword, may) => { const d = await LC.PDFDocument.load(plain); d.encrypt({algorithm, allowWeakCryptography: true, userPassword, ownerPassword, permissions: Object.assign({printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true}, may || {})}); return d.save(); };
  const none = {modifying: false, copying: false, annotating: false, fillingForms: false, documentAssembly: false}, formOnly = {modifying: false, annotating: false, documentAssembly: false}, un = (b, u, o) => X.unlock(LC, E.pdeSweep, b, u, o);
  for (const alg of ["AES-256", "AES-128", "RC4-128", "RC4-40"]) {
    const both = await lock(alg, "open1", "boss1", none), a = await un(both, "open1"), b = await un(both, "open1", "nope"), c = await un(both, "open1", "boss1"), d = await un(both, "boss1"), z = await un(both, "guess"), e = await un(both, "");
    ok(!a.edit && !a.bytes && !a.full && b.wrong && z.shut && e.shut, `${alg}: a reader's password opens it and no more; a wrong one does nothing`);
    ok(c.edit && c.full && c.owner === "boss1" && d.edit && d.full, `${alg}: the owner's password lifts the limits, typed first or second`);
    if (alg !== "AES-256") ok(d.open === "open1", `${alg}: and tells which password opens it, so the copy keeps that one`);
    const t = await read(c.bytes), back = await L.PDFDocument.load(c.bytes); ok(!back.isEncrypted && t.n === 2 && t.pages[0].text === "Locked words 1" && back.getForm().getTextField("Name").getText() === "Sam", `${alg}: what the editor gets is the same PDF, unlocked`);
    const again = await X.relock(LC, E.pdeSweep, (await E.pdeBake(L, c.bytes, [{k: "n", p: 1, o: [72, 500], r: 0, fs: 12, f: "h", t: "Added", w: 60, c: "#000000"}], {fonts: {}, images: {}, annots: []})).bytes, c), g = await un(again, "open1"), h = await un(again, "open1", "boss1");
    ok(!g.edit && !g.may.copy && !g.may.form && g.may.print && h.full && (await read(again, "open1")).pages[0].text.includes("Added"), `${alg}: changed and locked again, its passwords and limits are the same`);
  }
  const free = await un(await lock("AES-256", "only", undefined), "only"); ok(free.edit && free.may.all, "one password and no limits: whoever opens it may change it");
  const form = await un(await lock("AES-256", "", "boss1", formOnly), ""); ok(!form.edit && form.form && !form.notes && form.bytes, "a form its owner lets people fill in: its answers and nothing else");
  const kept = await X.relock(LC, E.pdeSweep, form.bytes, form), k1 = await un(kept, ""); ok(k1.form && !k1.edit && (await un(kept, "", "boss1")).wrong, "filled in by someone without the owner's password, the copy keeps the limits, and nobody can lift them there");
  const uni = await un(await lock("AES-256", "pässwörd é", "øwner", none), "pässwörd é", "øwner"); ok(uni.full, "passwords with accents");
  const stream = await (async () => { const d = await LC.PDFDocument.load(await (await L.PDFDocument.load(plain)).save({useObjectStreams: true})); d.encrypt({userPassword: "a1", ownerPassword: "a1"}); return d.save({useObjectStreams: true}); })(); const s1 = await un(stream, "a1"); ok(!(await L.PDFDocument.load(s1.bytes)).isEncrypted && !Buffer.from(s1.bytes).includes("/Encrypt"), "nothing of the lock is left in an unlocked copy");
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error("FAIL:", (e && e.stack) || e); process.exit(1); });
