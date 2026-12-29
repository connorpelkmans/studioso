/* ===== module: 99-pdf-tools.js ===== */
/* Studyboard Pro: PDF tools in Files: Convert (PDF to Word or pictures; Word, PowerPoint or pictures to PDF) and PDF Batch
   (the same change to many PDFs at once). Also the groundwork for group review (off: see GROUP-REVIEW.md). */
var SBPDFT = null;
// PDF Batch is hidden for now (its code stays; set to true to show the button in Files again)
const PDT_BATCH = false;
/*PDFTOOLS-START*/
// Word: paragraphs (with headings and simple styles) to a .docx's document.xml body
const pdtX = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
function pdtDocxBody(blocks){
  return blocks.map(b => {
    if (b.pageBreak) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    const st = b.style ? `<w:pPr><w:pStyle w:val="${b.style}"/></w:pPr>` : "";
    return `<w:p>${st}${(b.runs || [{t: b.t}]).map(r => `<w:r>${r.b || r.i ? `<w:rPr>${r.b ? "<w:b/>" : ""}${r.i ? "<w:i/>" : ""}</w:rPr>` : ""}<w:t xml:space="preserve">${pdtX(r.t)}</w:t></w:r>`).join("")}</w:p>`;
  }).join("");
}
// A PDF's text as paragraphs: lines from the text pieces, paragraphs from the gaps, headings from bigger type
// (pieces: {str, x, y, fs, w}, y up the page as it's read; w is how wide the piece is)
function pdtParagraphs(pages){
  const blocks = [];
  pages.forEach((items, pi) => {
    if (pi) blocks.push({pageBreak: true});
    const its = items.filter(it => it.str && it.str.trim());
    const sizes = its.map(it => it.fs).sort((a, b) => a - b), mid = sizes[Math.floor(sizes.length / 2)] || 11;
    const lines = [];
    // one line: as high on the page, give or take a small part of the bigger piece's size (the 2 of CO2 sits lower, a footnote's number
    // higher, and both are smaller)
    const near = (l, it) => { const big = Math.max(l.fs, it.fs); return Math.abs(l.y - it.y) < big * (Math.min(l.fs, it.fs) < big * 0.8 ? 0.45 : 0.35); };
    its.forEach(it => { const ln = lines.find(l => near(l, it)); if (ln) { ln.items.push(it); if (it.fs > ln.fs) { ln.fs = it.fs; ln.y = it.y; } } else lines.push({y: it.y, fs: it.fs, items: [it]}); });
    // a space between two pieces only where there's a gap between them (a bold word before a comma has none)
    const gapped = (a, b) => !(a.w > 0) || b.x - (a.x + a.w) > Math.min(a.fs, b.fs) * 0.12;
    lines.sort((a, b) => b.y - a.y).forEach(l => { l.items.sort((a, b) => a.x - b.x); l.t = l.items.map((i, k) => (k && gapped(l.items[k - 1], i) ? " " : "") + i.str).join("").replace(/\s+/g, " ").trim(); l.x = l.items[0].x; });
    let cur = null, prev = null;
    lines.forEach(l => {
      const big = l.fs > mid * 1.25, gap = prev ? prev.y - l.y : 0;
      if (big) { blocks.push({style: l.fs > mid * 1.7 ? "Heading1" : "Heading2", t: l.t}); cur = null; prev = l; return; }
      if (!cur || gap > Math.max(prev.fs, l.fs) * 1.75 || Math.abs(l.x - (cur.x0 || l.x)) > l.fs * 2.5 || /^([•\-–*]|\d+[.)])\s/.test(l.t)) { cur = {t: l.t, x0: l.x}; blocks.push(cur); }
      else cur.t = /[a-z]-$/.test(cur.t) ? cur.t.slice(0, -1) + l.t : cur.t + " " + l.t;
      prev = l;
    });
  });
  return blocks.map(b => b.pageBreak ? b : {style: b.style, t: b.t});
}
// Word's list numbering (word/numbering.xml): numId -> {abs: the list it belongs to, lv: its levels' format, start and text ("%1."),
// over: levels it starts again, at which number}
function pdtNumbering(xml){
  const out = {}; if (!xml) return out;
  const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const val = el => el ? (el.getAttributeNS(W, "val") || el.getAttribute("w:val")) : null, at = (el, a) => el.getAttributeNS(W, a) || el.getAttribute("w:" + a);
  const one = (el, name) => [...el.childNodes].find(n => n.nodeType === 1 && n.localName === name) || null;
  const abs = {}, byStyle = {}, link = {}, startOf = l => { const v = val(one(l, "start")); return v == null || !Number.isFinite(Number(v)) ? 1 : Number(v); };
  const levels = el => { const lv = {}; [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === "lvl").forEach(l => { lv[at(l, "ilvl")] = {fmt: val(one(l, "numFmt")) || "decimal", start: startOf(l), text: val(one(l, "lvlText")), style: val(one(l, "pStyle")) || ""}; }); return lv; };
  [...doc.getElementsByTagNameNS(W, "abstractNum")].forEach(a => { const id = at(a, "abstractNumId"); abs[id] = levels(a); if (one(a, "styleLink")) byStyle[val(one(a, "styleLink"))] = id; if (one(a, "numStyleLink")) link[id] = val(one(a, "numStyleLink")); });
  [...doc.getElementsByTagNameNS(W, "num")].forEach(n => {
    let a = val(one(n, "abstractNumId")); if (a == null || !abs[a]) return;
    if (link[a] != null && byStyle[link[a]] != null) a = byStyle[link[a]];   // a list style: its levels are kept with the style's own list
    const lv = Object.assign({}, abs[a]), over = {};
    [...n.childNodes].filter(o => o.nodeType === 1 && o.localName === "lvlOverride").forEach(o => { const k = at(o, "ilvl"), st = one(o, "startOverride"); Object.assign(lv, levels(o)); if (st) over[k] = Number(val(st)) || 0; });
    out[at(n, "numId")] = {abs: a, lv, over};
  });
  return out;
}
// a list number as Word shows it: 3, c, C, iii or III (after z comes aa, then bb)
function pdtNumFmt(n, fmt){
  if (/letter/i.test(fmt)) { const s = n > 0 ? String.fromCharCode(97 + (n - 1) % 26).repeat(Math.min(30, Math.ceil(n / 26))) : ""; return fmt === "upperLetter" ? s.toUpperCase() : s; }
  if (/roman/i.test(fmt)) { let s = "", k = n; [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]].forEach(([v, r]) => { while (k >= v) { s += r; k -= v; } }); return fmt === "upperRoman" ? s.toUpperCase() : s; }
  return String(n);
}
// Word to PDF: the parts of a .docx we lay out (paragraphs with runs, list items with their numbers, tables, pictures, page breaks).
// Content controls (w:sdt: cover pages, tables of contents, template fields) and simple fields are read through.
function pdtReadDocx(xml, rels, numXml, styXml){
  const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const WRAP = /^(sdt|sdtContent|customXml)$/;
  // an element's children, looking through content controls
  const flat = el => [...el.childNodes].filter(n => n.nodeType === 1).flatMap(n => n.localName === "sdt" ? (kids(n, "sdtContent")[0] ? flat(kids(n, "sdtContent")[0]) : []) : WRAP.test(n.localName) ? flat(n) : [n]);
  const kids = (el, name) => [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === name);
  const kid = (el, name) => kids(el, name)[0] || null;
  const val = el => el ? (el.getAttributeNS(W, "val") || el.getAttribute("w:val")) : null;
  const on = el => !!el && !/^(0|false|off)$/i.test(val(el) || "true");
  const NUM = pdtNumbering(numXml), count = {}, begun = new Set();
  // a paragraph style's own list (List Bullet, List Number…), or the one of the style it's based on
  const STY = {}; if (styXml) [...new DOMParser().parseFromString(styXml, "application/xml").getElementsByTagNameNS(W, "style")].forEach(st => { const id = st.getAttributeNS(W, "styleId") || st.getAttribute("w:styleId"), ppr = kid(st, "pPr"), np = ppr && kid(ppr, "numPr"); if (id) STY[id] = {id: np ? val(kid(np, "numId")) : null, lvl: np ? val(kid(np, "ilvl")) : null, on: val(kid(st, "basedOn"))}; });
  function styleNum(style){
    let id = null, lvl = null; const seen = new Set();
    for (let k = style; k && STY[k] && !seen.has(k); k = STY[k].on) { seen.add(k); if (lvl == null) lvl = STY[k].lvl; if (id == null) id = STY[k].id; if (id != null) break; }
    if (id != null && lvl == null && NUM[id]) lvl = Object.keys(NUM[id].lv).find(k => seen.has(NUM[id].lv[k].style)) || null;
    return {id, lvl};
  }
  // the list a paragraph is in: its own, else its style's ({id: null} for none; list 0 is "taken out of the list")
  function listOf(numPr, style){
    const own = numPr ? {id: val(kid(numPr, "numId")), lvl: val(kid(numPr, "ilvl"))} : {id: null, lvl: null}, st = own.id == null ? styleNum(style) : {id: null, lvl: null};
    const id = own.id == null ? st.id : own.id; return {id: id === "0" ? null : id, lvl: Math.max(0, Math.min(8, Number(own.lvl == null ? st.lvl : own.lvl) || 0))};
  }
  // "1.", "a)", "ii." or a bullet, counting each list in document order (a level restarts under a new item above it)
  // (two lists made from the same one carry on from each other, unless one says it starts again)
  function label(id, lvl){
    const N = NUM[id]; if (!N) return {lvl, label: ""};
    const def = N.lv, c = count[N.abs] = count[N.abs] || [];
    if (!begun.has(id)) { begun.add(id); Object.keys(N.over).forEach(k => { if (c.length > Number(k)) c.length = Number(k); def[k] = Object.assign({}, def[k] || {fmt: "decimal", text: `%${Number(k) + 1}.`}, {start: N.over[k]}); }); }
    const first = k => def[k] && def[k].start != null ? def[k].start : 1;
    for (let k = 0; k < lvl; k++) if (c[k] == null) c[k] = first(k);
    c[lvl] = c[lvl] == null ? first(lvl) : c[lvl] + 1; c.length = lvl + 1;
    const L0 = def[lvl] || {fmt: "decimal", text: `%${lvl + 1}.`};
    if (L0.fmt === "bullet" || L0.fmt === "none") return {lvl, label: L0.fmt === "none" ? " " : ""};
    const t = String(L0.text == null ? `%${lvl + 1}.` : L0.text).replace(/%(\d)/g, (m, d) => { const k = Number(d) - 1; return c[k] == null ? "" : pdtNumFmt(c[k], (def[k] || {}).fmt || "decimal"); });
    return {lvl, label: t};
  }
  function para(p){
    const ppr = kid(p, "pPr"), style = ppr && val(kid(ppr, "pStyle")) || "", lt = listOf(ppr && kid(ppr, "numPr"), style), list = lt.id != null, jc = ppr && val(kid(ppr, "jc")) || "";
    const nb = list ? label(lt.id, lt.lvl) : {lvl: 0, label: ""};
    const runs = []; let pageBreak = false; const pics = [];
    const walk = node => { [...node.childNodes].forEach(n => { if (n.nodeType !== 1) return;
      if (n.localName === "r") {
        const rpr = kid(n, "rPr"), b = !!(rpr && on(kid(rpr, "b"))), i = !!(rpr && on(kid(rpr, "i"))), sz = rpr && Number(val(kid(rpr, "sz"))) / 2 || 0, col = rpr && val(kid(rpr, "color")) || "";
        [...n.childNodes].forEach(c => { if (c.nodeType !== 1) return;
          if (c.localName === "t") runs.push({t: c.textContent, b, i, sz, col});
          else if (c.localName === "tab") runs.push({t: "    ", b, i, sz, col});
          // a page break keeps its place among the words ({pb}), so text before and after it lands on different pages
          else if (c.localName === "br") { if ((c.getAttributeNS(W, "type") || c.getAttribute("w:type")) === "page") { pageBreak = true; runs.push({t: "", pb: true}); } else runs.push({t: "\n", b, i, sz, col}); }
          else if (c.localName === "drawing") { const blip = c.getElementsByTagNameNS("*", "blip")[0], ext = c.getElementsByTagNameNS("*", "extent")[0], id = blip && (blip.getAttribute("r:embed") || blip.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed")); if (id && rels[id]) pics.push({src: rels[id], w: ext ? Number(ext.getAttribute("cx")) / 12700 : 0, h: ext ? Number(ext.getAttribute("cy")) / 12700 : 0}); }
        });
      } else if (/^(hyperlink|smartTag|ins|fldSimple|sdt|sdtContent|customXml)$/.test(n.localName)) walk(n);
    }); };
    walk(p);
    return {k: "p", style, list, lvl: nb.lvl, label: nb.label, jc, runs, pageBreak, pics};
  }
  // a cell's paragraphs (a table inside a cell comes in as its paragraphs)
  const cellParas = tc => flat(tc).flatMap(n => n.localName === "p" ? [para(n)] : n.localName === "tbl" ? flat(n).filter(r => r.localName === "tr").flatMap(tr => flat(tr).filter(c => c.localName === "tc").flatMap(cellParas)) : []);
  const body = doc.getElementsByTagNameNS(W, "body")[0], out = [];
  if (!body) return out;
  flat(body).forEach(n => {
    if (n.localName === "p") out.push(para(n));
    else if (n.localName === "tbl") out.push({k: "table", rows: flat(n).filter(r => r.localName === "tr").map(tr => flat(tr).filter(c => c.localName === "tc").map(cellParas))});
  });
  return out;
}
// The words of some runs as pieces to lay out: each word with the space after it and its own style
function pdtTokens(runs){ const out = []; runs.forEach(r => { String(r.t).split(/(\n| +)/).forEach(w => { if (!w) return; if (w === "\n") out.push({br: true}); else out.push(Object.assign({}, r, {t: w})); }); }); return out; }
/*PDFTOOLS-END*/

/* Group review: the groundwork only (off). When it's on, a study group's highlights and comments on the same PDF show for everyone in the group.
   Only the markup is ever shared, never the PDF: each member opens their own copy, matched by its content (a hash), so nobody gets a file
   they don't already have. See GROUP-REVIEW.md for the plan, the data model, the database draft and what's needed before it's switched on. */
/*REVIEW-START*/
const REVIEW_ON = false;
const REVIEW_KINDS = ["hl", "ul", "so", "note", "ink"];
// One shared mark, checked the same way on every device (the server checks it again)
function reviewNorm(x){
  if (!x || typeof x !== "object") return null;
  const id = String(x.id || ""), fk = String(x.fk || ""), gid = String(x.gid || ""), uid0 = String(x.uid || "");
  if (!/^[\w-]{6,64}$/.test(id) || !/^[a-f0-9]{64}$/.test(fk) || !/^[\w-]{1,64}$/.test(gid) || !/^[\w-]{1,64}$/.test(uid0)) return null;
  const k = REVIEW_KINDS.includes(x.k) ? x.k : null; if (!k) return null;
  const p = Math.round(Number(x.p)); if (!(p >= 1 && p <= 99999)) return null;
  const num = v => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 10000) / 10000)) : null; };
  const out = {id, fk, gid, uid: uid0, name: String(x.name || "").slice(0, 60), k, p, upd: Math.max(0, Math.round(Number(x.upd) || 0)), at: Math.max(0, Math.round(Number(x.at) || 0))};
  if (x.del) { out.del = true; return out; }   // a tombstone: removed, kept so the removal reaches every device
  if (k === "note") { const a = Array.isArray(x.r) && x.r[0]; if (!a) return null; const r = [num(a[0]), num(a[1]), 0.022, 0.022]; if (r.some(v => v == null)) return null; out.r = [r]; }
  else if (k === "ink") { if (typeof x.d !== "string" || !/^[A-Za-z0-9_-]{3,24000}$/.test(x.d)) return null; out.d = x.d; }
  else { const rs = (Array.isArray(x.r) ? x.r : []).slice(0, 60).map(r => Array.isArray(r) && r.length === 4 ? r.map(num) : null).filter(r => r && r.every(v => v != null)); if (!rs.length) return null; out.r = rs; }
  // a short excerpt at most (the marked words, for the list), never the page's text: the PDF's words stay with its owners
  if (typeof x.t === "string") out.t = x.t.slice(0, 200);
  if (typeof x.cm === "string") out.cm = x.cm.slice(0, 2000);
  if (typeof x.c === "string" && /^[a-z]{1,12}$/.test(x.c)) out.c = x.c;
  if (typeof x.re === "string" && /^[\w-]{6,64}$/.test(x.re)) out.re = x.re;   // a reply to another mark's comment
  return out;
}
// Two copies of the same marks (this device and the server, or two devices): the newer change of each wins; removals travel as tombstones
function reviewMerge(a, b){
  const m = new Map();
  [...(a || []), ...(b || [])].map(reviewNorm).filter(Boolean).forEach(x => { const y = m.get(x.id); if (!y || x.upd > y.upd || (x.upd === y.upd && x.del && !y.del)) m.set(x.id, x); });
  return [...m.values()].sort((x, y) => x.p - y.p || x.at - y.at);
}
// Who may do what: anyone in the group adds marks and replies; you change or remove your own; the group's owner removes any
function reviewCan(action, item, me, role){
  if (!REVIEW_ON || !me) return false;
  if (action === "add" || action === "reply") return role === "owner" || role === "member";
  if (action === "edit") return !!item && item.uid === me;
  if (action === "remove") return !!item && (item.uid === me || role === "owner");
  return false;
}
// A PDF's identity for review: the SHA-256 of its bytes (the same file on every member's device has the same key)
async function reviewKey(bytes){ return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(b => b.toString(16).padStart(2, "0")).join(""); }
// Where marks are kept. A store has list(fk, gid), put(item), remove(id), watch(fk, gid, onChange) → stop. This one keeps them in memory (for tests);
// the database store (Supabase, as in GROUP-REVIEW.md) is added when review is switched on.
function reviewMemoryStore(){
  const rows = new Map(), subs = new Set();
  const tell = () => subs.forEach(f => { try { f(); } catch (e) {} });
  return {
    async list(fk, gid){ return [...rows.values()].filter(x => x.fk === fk && x.gid === gid); },
    async put(item){ const x = reviewNorm(item); if (!x) throw new Error("bad mark"); const old = rows.get(x.id); if (!old || x.upd >= old.upd) rows.set(x.id, x); tell(); return x; },
    async remove(id, uid0, upd){ const old = rows.get(id); if (!old) return; rows.set(id, Object.assign({}, old, {del: true, upd, uid: old.uid})); tell(); },
    watch(fk, gid, onChange){ const f = () => onChange(); subs.add(f); return () => subs.delete(f); }
  };
}
/*REVIEW-END*/

(() => {
  const P = typeof SBPRO !== "undefined" ? SBPRO : null; if (!P) return;
  const lib = () => window.SBPDE && SBPDE.lib;
  const isPdfFile = f => !!f && f.kind === "file" && f.revs && f.revs.length && /\.pdf$/i.test(curRev(f).name || f.name);
  const pdfFiles = () => Object.values(state.files || {}).filter(isPdfFile).filter(f => ui.fCourse === "all" || !ui.fCourse ? true : (f.courseId || "") === (ui.fCourse === "general" ? "" : ui.fCourse)).sort((a, b) => a.name.localeCompare(b.name));
  const mb = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  /* A dialog of our own (it opens over Files, or over the reader) */
  function dialogOf(id, html){
    let d = document.getElementById(id);
    if (!d) { d = document.createElement("dialog"); d.id = id; d.className = "pdt-dlg"; document.body.appendChild(d); }
    d.innerHTML = html; d.oncancel = e => { e.preventDefault(); if (!d.dataset.busy) d.close(); };
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } }
    return d;
  }
  const head = (t, sub) => `<div class="sheet-head"><h2>${esc(t)}</h2><button type="button" class="icon-btn" data-pdt="close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${sub ? `<p class="mini pdt-sub">${sub}</p>` : ""}`;
  // a new file in Files (where Files is open), or a download when this device can't store files
  async function keepFile(bytes, name, type){
    const assets = await getAssets().catch(() => null);
    if (!assets) { await lib().deliver(bytes, name); return false; }
    const cid = ui.fCourse && ui.fCourse !== "all" ? (ui.fCourse === "general" ? "" : ui.fCourse) : "", folder = ui.fFolder || "other";
    const up = await assets.upload(new File([bytes], name, {type}), {type, courseId: cid, folderId: folder});
    if (type === "application/pdf") try { await idbSet("pdf:" + up.id, new Blob([bytes], {type})); } catch (e) {}
    const nf = normFile({id: uid(), name, courseId: cid, folderId: folder, kind: "file", revs: [Object.assign({assetId: up.id, size: up.sizeBytes || bytes.length, type, at: Date.now(), name}, up.localRel ? {localRel: up.localRel} : {})], created: Date.now()});
    applyChanges([{kind: "file", id: nf.id, after: nf}], `${name} added to your files`);
    return true;
  }
  async function deliverAny(bytes, name, type){
    if (inPreview()) { const dl = caps.downloads || await useCap("downloads"); if (!dl) { toast("Downloads aren't available here"); return; } await dl.save({filename: name, data: bytes}); }
    else saveBlob(name, bytes, type);
  }

  /* ---------- Convert ---------- */
  const CONV = {src: null, stop: false};
  const kindOf = (name, type) => /\.pdf$/i.test(name) || type === "application/pdf" ? "pdf" : /\.docx$/i.test(name) ? "docx" : /\.pptx$/i.test(name) ? "pptx" : /^image\//.test(type || "") || /\.(png|jpe?g|webp|gif|heic)$/i.test(name) ? "img" : "";
  function convertOpen(){
    CONV.src = null;
    // the student's own files that convert: PDFs, Word, PowerPoint and pictures (a picture makes a PDF)
    const pdfs = Object.values(state.files || {}).filter(f => f && f.kind === "file" && f.revs && f.revs.length && /\.(pdf|docx|pptx|png|jpe?g|webp|gif)$/i.test(curRev(f).name || f.name)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 300);
    dialogOf("pdtConv", `<div class="sheet">${head("Convert", "PDF to Word or pictures; Word, PowerPoint or pictures to PDF. Done on this device: nothing is uploaded to convert it.")}
      <div class="sheet-body pdt-body">
        <div class="drop pdt-drop" id="pdtDrop"><p style="margin:0 0 10px"><strong>Choose a PDF, a Word or PowerPoint file, or pictures.</strong><span class="mini">Or drop them here.</span></p>
          <label class="btn primary">Choose a File<input type="file" class="sr" data-pdt-in accept=".pdf,.docx,.pptx,image/png,image/jpeg,image/webp,application/pdf" multiple></label>
          ${pdfs.length ? `<select data-pdt="pick" aria-label="Or a file in Studyboard"><option value="">Or one of your files…</option>${pdfs.map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</select>` : ""}</div>
        <div id="pdtConvOpts"></div><p class="mini" id="pdtConvMsg" aria-live="polite"></p>
      </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-pdt="close">Close</button></div></div>`);
  }
  function convertOptions(){
    const box = $("#pdtConvOpts"), s = CONV.src; if (!box || !s) return;
    const label = s.files.length > 1 ? `${s.files.length} pictures` : s.files[0].name;
    if (s.kind === "pdf") box.innerHTML = `<p><b>${esc(label)}</b></p>
      <fieldset class="pde-radios"><legend class="lh">Make</legend><label class="pde-chk"><input type="radio" name="pdtTo" value="docx" checked> A Word document (.docx): the text, in paragraphs and headings</label>
        <label class="pde-chk"><input type="radio" name="pdtTo" value="png"> Pictures of the pages (PNG)</label><label class="pde-chk"><input type="radio" name="pdtTo" value="jpg"> Pictures of the pages (JPEG, smaller)</label></fieldset>
      <div class="pde-row2"><label class="f"><span class="lh">Picture sharpness</span><select data-pdt="dpi"><option value="72">Screen (72 dpi)</option><option value="150" selected>Good (150 dpi)</option><option value="300">Print (300 dpi)</option></select></label>
        <label class="f"><span class="lh">Pages</span><input type="text" data-pdt="pages" placeholder="All, or 1-3, 5" style="width:10em"></label></div>
      <p class="mini">Word files get the text only (no pictures or exact layout). Several pages of pictures come as one ZIP.</p>
      <div class="row-actions"><button type="button" class="btn primary" data-pdt="go">Convert and Download</button></div>`;
    else box.innerHTML = `<p><b>${esc(label)}</b></p><p class="mini">Makes a PDF${s.kind === "docx" ? " from the document's text, headings, lists, tables and pictures" : s.kind === "pptx" ? ", one page per slide, with each slide's text, pictures, background and colored boxes" : " with one picture per page"}. ${s.kind === "img" ? "" : "It's close to the original but not exact: fonts become standard ones, and some layout (columns, shapes, effects) is simplified. Letters outside Western European languages become “?” for now."}</p>
      <div class="row-actions"><button type="button" class="btn primary" data-pdt="go">Make the PDF</button></div>`;
  }
  // "1-3, 5" as page numbers (all when empty; none when nothing typed is a page of this PDF)
  const pageList = (txt, n) => { const out = new Set(); String(txt || "").split(",").forEach(part => { const m = part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/); if (!m) return; const a = Number(m[1]), b = Number(m[2] || m[1]); for (let k = Math.max(1, a); k <= Math.min(n, b); k++) out.add(k); }); return out.size ? [...out].sort((a, b) => a - b) : String(txt || "").trim() ? [] : Array.from({length: n}, (_, i) => i + 1); };
  // Pictures of pages: at most this many pages and pixels at once, and each picture no bigger than a phone's canvas allows
  const PIC_PAGES = 200, PIC_PX = 400e6, CANVAS_PX = 16e6, CANVAS_SIDE = 8192;
  async function convertGo(){
    const s = CONV.src, msg = $("#pdtConvMsg"), say = t => { if (msg) msg.innerHTML = t; }, go = document.querySelector('#pdtConv [data-pdt="go"]'); if (!s) return;
    if (go) go.disabled = true;
    try {
      if (s.kind === "pdf") {
        const to = (document.querySelector('#pdtConv input[name="pdtTo"]:checked') || {}).value, bytes = await s.bytes(0);
        await loadPdfJs(); const doc = await window.pdfjsLib.getDocument({data: bytes.slice(), ...PDF_OPTS}).promise, pages = pageList(document.querySelector('#pdtConv [data-pdt="pages"]').value, doc.numPages), base = s.files[0].name.replace(/\.pdf$/i, "");
        if (!pages.length) { say(`Those pages aren't in this PDF. It has ${doc.numPages} page${doc.numPages === 1 ? "" : "s"}.`); try { doc.destroy(); } catch (e) {} return; }
        if (to === "docx") {
          const texts = [];
          for (const n of pages) { say(`<span class="ai-spin" aria-hidden="true"></span> Reading page ${n}…`); const pg = await doc.getPage(n), vp = pg.getViewport({scale: 1}), tc = await pg.getTextContent();
            // (where each piece is on the page as it's read: a page can be stored turned)
            texts.push(tc.items.filter(it => typeof it.str === "string").map(it => { const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5]); return {str: it.str, x, y: -y, w: it.width || 0, fs: Math.hypot(it.transform[2], it.transform[3]) || 11}; })); }
          const blocks = pdtParagraphs(texts);
          if (!blocks.some(b => b.t)) { say("This PDF has no text to put in a Word file. For a scan, use Recognize Text in the reader first."); return; }
          const zip = docxOf(blocks); await deliverAny(zip, base + ".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"); say(`Made ${esc(base)}.docx`);
        } else {
          const dpi = Number(document.querySelector('#pdtConv [data-pdt="dpi"]').value) || 150, files = [], dlg = document.getElementById("pdtConv");
          const v1 = (await doc.getPage(pages[0])).getViewport({scale: dpi / 72});
          if (pages.length > PIC_PAGES || pages.length * v1.width * v1.height > PIC_PX) { say(`That's too many pictures at once (${pages.length} page${pages.length === 1 ? "" : "s"} at ${dpi} dpi). Pick fewer pages or a lower sharpness.`); try { doc.destroy(); } catch (e) {} return; }
          CONV.stop = false; dlg.dataset.busy = "1";
          try {
            for (const n of pages) {
              if (CONV.stop) break;
              say(`<span class="ai-spin" aria-hidden="true"></span> Drawing page ${n} (${files.length + 1} of ${pages.length})… <button type="button" class="btn small" data-pdt="stop">Stop</button>`);
              const page = await doc.getPage(n), v0 = page.getViewport({scale: 1}), k = Math.min(dpi / 72, Math.sqrt(CANVAS_PX / (v0.width * v0.height)), CANVAS_SIDE / Math.max(v0.width, v0.height));
              const vp = page.getViewport({scale: k}), cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
              const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); await page.render({canvasContext: ctx, viewport: vp}).promise;
              const blob = await new Promise(res => cv.toBlob(res, to === "jpg" ? "image/jpeg" : "image/png", 0.88)); cv.width = cv.height = 0;
              if (!blob) throw new Error(`Couldn't draw page ${n}. Try a lower sharpness.`);
              files.push({name: `${base} p${n}.${to}`, data: new Uint8Array(await blob.arrayBuffer())});
            }
          } finally { delete dlg.dataset.busy; }
          if (CONV.stop) { say("Stopped. Nothing was downloaded."); try { doc.destroy(); } catch (e) {} return; }
          if (files.length === 1) await deliverAny(files[0].data, files[0].name, to === "jpg" ? "image/jpeg" : "image/png");
          else await deliverAny(zipMany(files), base + " pages.zip", "application/zip");
          say(`Made ${files.length} picture${files.length === 1 ? "" : "s"}`);
        }
        try { doc.destroy(); } catch (e) {}
        return;
      }
      say(`<span class="ai-spin" aria-hidden="true"></span> Making the PDF…`);
      const L = await lib().loadLib(), out = s.kind === "docx" ? await docxToPdf(L, await s.bytes(0)) : s.kind === "pptx" ? await pptxToPdf(L, await s.bytes(0)) : await imagesToPdf(L, s);
      const name = (s.files.length > 1 ? "Pictures" : s.files[0].name.replace(/\.(docx|pptx|png|jpe?g|webp|gif|heic)$/i, "")) + ".pdf";
      const kept = await keepFile(out.bytes, name, "application/pdf");
      say(`${kept ? "Added" : "Downloaded"} ${esc(name)} (${out.pages} page${out.pages === 1 ? "" : "s"})${out.note ? ". " + esc(out.note) : ""}`);
    } catch (err) { say(esc((err && err.message) || "Couldn't convert that file.")); }
    finally { if (go) go.disabled = false; }
  }
  function docxOf(blocks){
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const sty = (id, name, rpr, ppr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const styles = H + `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
      + sty("Heading1", "heading 1", '<w:b/><w:sz w:val="32"/><w:szCs w:val="32"/>', '<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/>') + sty("Heading2", "heading 2", '<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/>', '<w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/>') + `</w:styles>`;
    return zipMany([
      {name: "[Content_Types].xml", data: H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'},
      {name: "_rels/.rels", data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},
      {name: "word/document.xml", data: H + `<w:document xmlns:w="${W}"><w:body>${pdtDocxBody(blocks)}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`},
      {name: "word/_rels/document.xml.rels", data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
      {name: "word/styles.xml", data: styles}
    ]);
  }
  // Laying out styled words on pages (for Word and PowerPoint): fonts, wrapping, new pages
  async function layoutKit(L, doc){
    const fonts = {}, f = async k => fonts[k] || (fonts[k] = await doc.embedFont(L.StandardFonts[k]));
    const fontFor = async r => f(r.serif ? (r.b && r.i ? "TimesRomanBoldItalic" : r.b ? "TimesRomanBold" : r.i ? "TimesRomanItalic" : "TimesRoman") : (r.b && r.i ? "HelveticaBoldOblique" : r.b ? "HelveticaBold" : r.i ? "HelveticaOblique" : "Helvetica"));
    const clean = t => [...pdeTidy(t)].map(ch => pdeBadChars(ch).length ? "?" : ch).join("");
    const rgb = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); const v = m ? parseInt(m[1], 16) : 0; return L.rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
    // words into lines no wider than w: [{toks: [{t, font, size, color, w}], h, w}]
    async function lines(runs, w, base){
      const out = []; let line = {toks: [], w: 0, h: 0};
      for (const tk of pdtTokens(runs)) {
        if (tk.br) { out.push(line); line = {toks: [], w: 0, h: base * 1.25}; continue; }
        const font = await fontFor(tk), size = tk.sz || base, wide = t => font.widthOfTextAtSize(t, size); let t = clean(tk.t), tw = wide(t);
        const put = (t, tw) => { line.toks.push({t, font, size, color: rgb(tk.col), w: tw}); line.w += tw; line.h = Math.max(line.h, size * 1.25); };
        if (line.w + tw > w && line.toks.length && t.trim()) { out.push(line); line = {toks: [], w: 0, h: 0}; }
        // a word longer than the line (a web address) goes on over as many lines as it needs
        while (tw > w && t.trim()) {
          const cs = [...t]; let n = 1; while (n < cs.length && wide(cs.slice(0, n + 1).join("")) <= w) n++;
          if (n >= cs.length) break;
          const a = cs.slice(0, n).join(""); put(a, wide(a)); out.push(line); line = {toks: [], w: 0, h: 0}; t = cs.slice(n).join(""); tw = wide(t);
        }
        put(t, tw);
      }
      if (line.toks.length || !out.length) out.push(line);
      out.forEach(l => { if (!l.h) l.h = base * 1.25; });
      return out;
    }
    return {lines, fontFor, clean, rgb, f};
  }
  // an Office file part's relationships (id -> {t: the part it points to, type}), with "../" and "/" paths worked out
  const relsOf = (files, p) => {
    const out = {}, f = files[p.replace(/([^/]+)$/, "_rels/$1.rels")]; if (!f) return out;
    const resolve = t => { const parts = p.split("/").slice(0, -1); t.split("/").forEach(s => { if (s === "..") parts.pop(); else if (s && s !== ".") parts.push(s); }); return parts.join("/"); };
    (new TextDecoder().decode(f).match(/<(?:\w+:)?Relationship\b[^>]*>/g) || []).forEach(m => { const a = k => ((new RegExp("\\s" + k + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')").exec(m) || []).slice(1).find(v => v != null) || "").replace(/&amp;/g, "&"), t = a("Target"); out[a("Id")] = {t: /^\//.test(t) ? t.slice(1) : resolve(t), type: a("Type")}; });
    return out;
  };
  const some = (n, one, many) => n ? `${n} ${n === 1 ? one : many}` : "";
  async function docxToPdf(L, bytes){
    const files = await unzipBytes(bytes, n => n === "word/document.xml" || n === "word/_rels/document.xml.rels" || n === "word/numbering.xml" || n === "word/styles.xml" || /^(word\/)?media\//.test(n), {max: 40e6});
    const dec = new TextDecoder(), xml = files["word/document.xml"]; if (!xml) throw new Error("That isn't a Word document Studyboard can read.");
    const rels = {}, text = p => files[p] ? dec.decode(files[p]) : ""; Object.entries(relsOf(files, "word/document.xml")).forEach(([id, r]) => { rels[id] = r.t; });
    const blocks = pdtReadDocx(dec.decode(xml), rels, text("word/numbering.xml"), text("word/styles.xml")), doc = await L.PDFDocument.create(), K = await layoutKit(L, doc);
    const PW = 612, PH = 792, M = 72, CW = PW - M * 2; let page = doc.addPage([PW, PH]), y = PH - M, skipped = 0;
    const newPage = () => { page = doc.addPage([PW, PH]); y = PH - M; };
    const sizes = {Title: 26, Heading1: 18, Heading2: 15, Heading3: 13};
    async function drawPara(p, x, w, base){
      const sz = sizes[p.style] || 0, runs = p.runs.map(r => Object.assign({}, r, sz ? {sz: r.sz || sz, b: true} : {}));
      if (p.list) runs.unshift({t: (p.label || "•") + "  ", sz: base});
      const ls = await K.lines(runs, w - (p.list ? 0 : 0), sz || base);
      for (const l of ls) {
        if (y - l.h < M) newPage();
        let lx = x + (p.list ? 0 : 0); if (p.jc === "center") lx = x + (w - l.w) / 2; else if (p.jc === "right") lx = x + w - l.w;
        y -= l.h; l.toks.forEach(t => { if (t.t.trim()) page.drawText(t.t, {x: lx, y: y + l.h * 0.22, size: t.size, font: t.font, color: t.color}); lx += t.w; });
      }
      return ls.reduce((s0, l) => s0 + l.h, 0);
    }
    // a picture, no bigger than this (null for one that can't be drawn, which is counted)
    async function picOf(pic, maxW, maxH){
      const data = files[pic.src]; let img = null; if (data && /\.(png|jpe?g)$/i.test(pic.src)) try { img = /\.png$/i.test(pic.src) ? await doc.embedPng(data) : await doc.embedJpg(data); } catch (e) {}
      if (!img) { skipped++; return null; }
      const w0 = pic.w || img.width * 0.75, h0 = pic.h || img.height * 0.75, k = Math.min(1, maxW / w0, maxH / h0); return {img, w: w0 * k, h: h0 * k};
    }
    for (const b of blocks) {
      if (b.k === "p") {
        // the paragraph's words in parts between its page breaks: each break starts a new page where it is in the text
        const segs = [[]]; b.runs.forEach(r => { if (r.pb) segs.push([]); else segs[segs.length - 1].push(r); });
        const ind = b.list ? 18 * (1 + Math.min(4, b.lvl || 0)) : 0, tail = segs.length > 1 && !segs[segs.length - 1].some(r => r.t.trim());
        for (let si = 0; si < segs.length - (tail ? 1 : 0); si++) {
          if (si) newPage();
          const part = Object.assign({}, b, {runs: segs[si], list: b.list && !si});
          if (part.runs.some(r => r.t.trim()) || (segs.length === 1 && !b.pics.length)) { await drawPara(part, M + ind, CW - ind, 11); y -= sizes[b.style] ? 6 : 4; }
        }
        for (const pic of b.pics) { const im = await picOf(pic, CW, PH - M * 2); if (!im) continue; if (y - im.h < M) newPage(); y -= im.h; page.drawImage(im.img, {x: M, y, width: im.w, height: im.h}); y -= 6; }
        if (tail) newPage();
      } else if (b.k === "table") {
        // a table: equal columns with borders, each row as tall as its tallest cell (a cell's lines and pictures, one under the other)
        for (const row of b.rows) {
          const cols = Math.max(1, row.length), cw = CW / cols, full = PH - M * 2, cells = [];
          for (const cell of row) { const ls = []; for (const p of cell) { const runs = p.list ? [{t: "  ".repeat(Math.min(4, p.lvl || 0)) + (p.label || "•") + "  "}].concat(p.runs) : p.runs; if (!p.pics.length || runs.some(r => r.t.trim())) ls.push(...await K.lines(runs, cw - 8, 10)); for (const pic of p.pics) { const im = await picOf(pic, cw - 8, full - 8); if (im) ls.push(Object.assign({toks: []}, im)); } } cells.push(ls); }
          const tall = ls => ls.reduce((s0, l) => s0 + l.h, 0) + 8, h = Math.max(...cells.map(tall), 8);
          // a row that doesn't fit goes on the next page; one taller than a page (Cornell notes, a lab report) goes on over as many as it needs
          if (y - h < M && (h <= full || y - M < 60)) newPage();
          do {
            const part = cells.map(ls => { let n = 0, u = 8; while (n < ls.length && (u + ls[n].h <= y - M || (!n && y >= PH - M))) u += ls[n++].h; return ls.splice(0, n); }), ph = Math.max(...part.map(tall), 8);
            if (part.every(ls => !ls.length) && cells.some(ls => ls.length)) { newPage(); continue; }
            part.forEach((ls, k) => { const x0 = M + k * cw; page.drawRectangle({x: x0, y: y - ph, width: cw, height: ph, borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.6}); let yy = y - 4; ls.forEach(l => { yy -= l.h; if (l.img) { page.drawImage(l.img, {x: x0 + 4, y: yy, width: l.w, height: l.h}); return; } let lx = x0 + 4; l.toks.forEach(t => { if (t.t.trim()) page.drawText(t.t, {x: lx, y: yy + l.h * 0.22, size: t.size, font: t.font, color: t.color}); lx += t.w; }); }); });
            y -= ph; if (cells.some(ls => ls.length)) newPage();
          } while (cells.some(ls => ls.length));
        }
        y -= 8;
      }
    }
    pdeStamp(doc);
    return {bytes: await doc.save(), pages: doc.getPageCount(), note: skipped ? `${skipped} picture${skipped === 1 ? " isn't a PNG or JPEG this can read, so it was" : "s aren't PNG or JPEG this can read, so they were"} left out` : ""};
  }
  async function pptxToPdf(L, bytes){
    const files = await unzipBytes(bytes, n => /^ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|(slides|slideLayouts|slideMasters)\/(_rels\/)?(slide|slideLayout|slideMaster)\d+\.xml(\.rels)?|theme\/theme\d+\.xml|diagrams\/drawing\d+\.xml|media\/.+)$/.test(n), {max: 40e6});
    const dec = new TextDecoder(), pres = files["ppt/presentation.xml"] ? dec.decode(files["ppt/presentation.xml"]) : ""; if (!pres) throw new Error("That isn't a PowerPoint file Studyboard can read.");
    const sz = /<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(pres), PW = sz ? Number(sz[1]) / 12700 : 720, PH = sz ? Number(sz[2]) / 12700 : 540;
    const relsAt = p => relsOf(files, p);
    const xmlOf = {}, parse = p => p && files[p] ? (xmlOf[p] = xmlOf[p] || new DOMParser().parseFromString(dec.decode(files[p]), "application/xml")) : null;
    const relOfType = (p, re) => { const r = Object.values(relsAt(p)).find(x => re.test(x.type)); return r ? r.t : ""; };
    const prels = relsAt("ppt/presentation.xml");
    const order = [...pres.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)].map(m => prels[m[1]] && prels[m[1]].t).filter(Boolean);
    const kids = (el, name) => el ? [...el.children].filter(n => n.localName === name) : [], kid = (el, name) => kids(el, name)[0] || null;
    const doc = await L.PDFDocument.create(), K = await layoutKit(L, doc); let skipped = 0, charts = 0; const cut = new Set();
    for (const sp of order) {
      const sx = parse(sp); if (!sx) continue;
      const page = doc.addPage([PW, PH]);
      const rels = {}; Object.entries(relsAt(sp)).forEach(([id, r]) => { rels[id] = r.t; });
      // what the slide is built on: its layout, the layout's master and the master's theme (colors, backgrounds, places and shapes)
      const layP = relOfType(sp, /slideLayout$/), lay = parse(layP), masP = layP ? relOfType(layP, /slideMaster$/) : "", mas = parse(masP), th = masP ? parse(relOfType(masP, /theme$/)) : null;
      const scheme = {}; if (th) { const cs = th.getElementsByTagNameNS("*", "clrScheme")[0]; [...(cs ? cs.children : [])].forEach(c => { const v = c.firstElementChild; if (v) scheme[c.localName] = v.getAttribute("val") || v.getAttribute("lastClr") || ""; }); }
      const cmEl = mas && mas.getElementsByTagNameNS("*", "clrMap")[0], cmap = {bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2"}; if (cmEl) [...cmEl.attributes].forEach(a => { cmap[a.name] = a.value; });
      // a color (srgbClr, a theme color or a system color) as "#RRGGBB", or "" when there isn't one we can use
      const colorIn = el => { const c = el && [...el.children].find(n => /^(srgbClr|schemeClr|sysClr)$/.test(n.localName)); if (!c) return ""; const v = c.localName === "srgbClr" ? c.getAttribute("val") : c.localName === "sysClr" ? c.getAttribute("lastClr") : scheme[cmap[c.getAttribute("val")] || c.getAttribute("val")]; return /^[0-9a-f]{6}$/i.test(v || "") ? "#" + v : ""; };
      const fillOf = (spPr, style) => { if (!spPr || kid(spPr, "noFill")) return ""; const sf = kid(spPr, "solidFill"); if (sf) return colorIn(sf); if (kid(spPr, "gradFill") || kid(spPr, "blipFill") || kid(spPr, "pattFill") || kid(spPr, "grpFill")) return ""; const fr = style && kid(style, "fillRef"); return fr && fr.getAttribute("idx") !== "0" ? colorIn(fr) : ""; };
      const treeOf = x => x ? x.getElementsByTagNameNS("*", "spTree")[0] : null;
      // the slide's background: its own, else the layout's, else the master's
      for (const x of [sx, lay, mas]) {
        const bg = x && x.getElementsByTagNameNS("*", "bg")[0]; if (!bg) continue;
        const bp = kid(bg, "bgPr"), c = bp ? (kid(bp, "solidFill") ? colorIn(kid(bp, "solidFill")) : "") : colorIn(kid(bg, "bgRef"));
        if (c) page.drawRectangle({x: 0, y: 0, width: PW, height: PH, color: K.rgb(c)});
        break;
      }
      // where something is, in points: its own a:xfrm (PowerPoint also writes other things called ext, in the lists after a shape's name)
      const xfOf = el => kid(kid(el, "spPr") || kid(el, "grpSpPr"), "xfrm") || kid(el, "xfrm"), pair = (x, n, a, b) => { const e = x && kid(x, n); return e ? [Number(e.getAttribute(a)) / 12700, Number(e.getAttribute(b)) / 12700] : null; };
      const box = el => { const x = xfOf(el), off = pair(x, "off", "x", "y"), ext = pair(x, "ext", "cx", "cy"); return off && ext ? {x: off[0], y: off[1], w: ext[0], h: ext[1]} : null; };
      // inside a group, places are in the group's own units: T turns them into the slide's (x * sx + dx, y * sy + dy)
      const placed = (b, T) => b && T ? {x: b.x * T.sx + T.dx, y: b.y * T.sy + T.dy, w: b.w * T.sx, h: b.h * T.sy} : b;
      const inGroup = (el, T) => { const x = xfOf(el), b = placed(box(el), T), co = pair(x, "chOff", "x", "y"), ce = pair(x, "chExt", "cx", "cy"); if (!b || !co || !ce) return T; const sx = ce[0] > 0 && b.w > 0 ? b.w / ce[0] : T ? T.sx : 1, sy = ce[1] > 0 && b.h > 0 ? b.h / ce[1] : T ? T.sy : 1; return {sx, sy, dx: b.x - co[0] * sx, dy: b.y - co[1] * sy}; };
      const phOf = el => { const nv = kid(el, "nvSpPr"), nvPr = nv && kid(nv, "nvPr"); return nvPr ? kid(nvPr, "ph") : null; };
      // the layout's (then the master's) placeholder this one takes its place and look from: the same idx, else the same type
      const phType = ph => { const t = ph.getAttribute("type") || "body"; return /title/i.test(t) ? "title" : t === "subTitle" ? "body" : t; };
      const phIn = (x, ph) => { const tr = treeOf(x); if (!tr || !ph) return null; const all = kids(tr, "sp").filter(phOf), idx = ph.getAttribute("idx"); return (idx && all.find(e => phOf(e).getAttribute("idx") === idx)) || all.find(e => phType(phOf(e)) === phType(ph)) || null; };
      const txStyle = ph => { const ts = mas && mas.getElementsByTagNameNS("*", "txStyles")[0]; return ts ? kid(ts, !ph ? "otherStyle" : phType(ph) === "title" ? "titleStyle" : "bodyStyle") : null; };
      const lvl1 = el => { const tb = el && kid(el, "txBody"), ls = tb && kid(tb, "lstStyle"); return ls ? kid(ls, "lvl1pPr") : null; };
      // drawing one shape tree: filled rectangles and ovals, pictures and text; a master or layout draws only its own shapes, not its placeholders
      // a paragraph's words in order: its runs, fields (a date, the slide's number) and line breaks
      const runsOf = (p, dCol) => {
        const one = r => { const pr = kid(r, "rPr"), t = r.getElementsByTagNameNS("*", "t")[0]; return {t: t ? t.textContent : "", b: pr && pr.getAttribute("b") === "1", i: pr && pr.getAttribute("i") === "1", sz: pr && pr.getAttribute("sz") ? Number(pr.getAttribute("sz")) / 100 : 0, col: (pr && colorIn(kid(pr, "solidFill"))) || dCol}; };
        const walk = el => [...el.children].flatMap(n => n.localName === "br" ? [{t: "\n", col: dCol}] : n.localName === "r" || n.localName === "fld" ? [one(n)] : n.localName === "AlternateContent" ? (n.children[0] ? walk(n.children[0]) : []) : /^(pPr|rPr|endParaRPr)$/.test(n.localName) ? [] : walk(n));
        return walk(p);
      };
      // paragraphs one under another from the top of a box, w wide: [{l, al, gap}] and how tall they are, at k times their size
      async function setText(ps, w, k){
        const out = []; let h = 0; const gap = g => { h += g; out.push({gap: g}); };
        for (const p of ps) {
          if (!p.runs.some(r => r.t.trim())) { gap(8 * k); continue; }
          for (const l of await K.lines(k === 1 ? p.runs : p.runs.map(r => Object.assign({}, r, {sz: (r.sz || p.base) * k})), w, p.base * k)) { h += l.h; out.push({l, al: p.al}); }
          gap(4 * k);
        }
        return {out, h};
      }
      // drawn down from top; a line that would go below floor (the slide's edge) is left out, and the slide's number is said at the end
      const putText = (set, x, w, top, floor) => { let y = top; set.out.forEach(o => { if (o.gap != null) { y -= o.gap; return; } y -= o.l.h; if (y < floor) { cut.add(doc.getPageCount()); return; } let lx = x + (o.al === "ctr" ? (w - o.l.w) / 2 : o.al === "r" ? w - o.l.w : 0); o.l.toks.forEach(t => { if (t.t.trim()) page.drawText(t.t, {x: lx, y: y + o.l.h * 0.22, size: t.size, font: t.font, color: t.color}); lx += t.w; }); }); };
      // the text at its size, or smaller when it doesn't fit in the room there is
      async function fitText(ps, w, room, k){ let set = await setText(ps, w, k); for (let n = 0; set.h > room && n < 14; n++) { k *= 0.92; set = await setText(ps, w, k); } return set; }
      // a table: its columns and rows as wide and tall as the slide says, rows taller where their words need it
      async function drawTable(tbl, b){
        const grid = kids(kid(tbl, "tblGrid"), "gridCol").map(c => Number(c.getAttribute("w")) / 12700), rows = kids(tbl, "tr"), n = Math.max(grid.length, 1, ...rows.map(r => kids(r, "tc").length));
        const sum = grid.reduce((a, c) => a + c, 0), ws = grid.length === n && sum > 0 ? grid.map(c => c * b.w / sum) : Array.from({length: n}, () => b.w / n);
        const room = Math.max(b.h, PH - b.y - 10); let k = 1, set = null;
        for (let t = 0; t < 14; t++, k *= 0.92) {
          set = []; let h = 0;
          for (const r of rows) { const cells = []; let i = 0, rh = (Number(r.getAttribute("h")) || 0) / 12700 * (t ? k : 1); for (const c of kids(r, "tc")) { const span = Math.max(1, Number(c.getAttribute("gridSpan")) || 1), at = i++, off = /^(1|true)$/.test(c.getAttribute("hMerge") || ""), under = /^(1|true)$/.test(c.getAttribute("vMerge") || ""); if (off) continue; const w = ws.slice(at, at + span).reduce((a, v) => a + v, 0), pr = kid(c, "tcPr"), ps = kids(kid(c, "txBody"), "p").map(p => ({runs: runsOf(p, ""), base: 18, al: (kid(p, "pPr") && kid(p, "pPr").getAttribute("algn")) || ""})), tx = await setText(ps, Math.max(8, w - 10), k); cells.push({x: ws.slice(0, at).reduce((a, v) => a + v, 0), w, tx, under, fill: pr ? fillOf(pr) : ""}); if (Number(c.getAttribute("rowSpan")) > 1) continue; rh = Math.max(rh, tx.h + 6); } set.push({cells, h: rh}); h += rh; }
          if (h <= room) break;
        }
        let y = PH - b.y;
        for (const r of set) { r.cells.forEach(c => { const o = {x: b.x + c.x, y: y - r.h, width: c.w, height: r.h}; if (c.fill) page.drawRectangle(Object.assign({color: K.rgb(c.fill)}, o)); if (!c.under) page.drawRectangle(Object.assign({borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.6}, o)); }); r.cells.forEach(c => putText(c.tx, b.x + c.x + 5, c.w - 10, y - 3, 2)); y -= r.h; }
      }
      // (a newer kind of thing comes with a plainer stand-in for apps that don't know it: the first of them we can draw)
      const plain = tr => [...tr.children].flatMap(el => { if (el.localName !== "AlternateContent") return [el]; const w = [...el.children].map(c => [...c.children]).find(c => c.some(e => /^(sp|pic|grpSp)$/.test(e.localName) || e.getElementsByTagNameNS("*", "tbl")[0])); if (!w) charts++; return w || []; });
      async function drawTree(tr, rmap, own, T){
        for (const el of tr ? plain(tr) : []) {
          if (el.localName === "grpSp") { await drawTree(el, rmap, own, inGroup(el, T)); continue; }
          if (el.localName === "graphicFrame") {
            const b = placed(box(el), T), tbl = el.getElementsByTagNameNS("*", "tbl")[0], ids = el.getElementsByTagNameNS("*", "relIds")[0]; if (!b) { charts++; continue; }
            if (tbl) { await drawTable(tbl, b); continue; }
            // SmartArt: PowerPoint keeps a drawing of it beside its data (diagrams/data3.xml, diagrams/drawing3.xml)
            const dm = ids && rmap[ids.getAttribute("r:dm") || ids.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "dm")], art = dm && treeOf(parse(dm.replace(/data(\d+)\.xml$/, "drawing$1.xml")));
            if (art) await drawTree(art, {}, true, {sx: 1, sy: 1, dx: b.x, dy: b.y}); else charts++;
            continue;
          }
          if (el.localName === "pic") {
            const blip = el.getElementsByTagNameNS("*", "blip")[0], id = blip && (blip.getAttribute("r:embed") || blip.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed")), b = placed(box(el), T), src = id && rmap[id], data = src && files[src]; let img = null;
            if (data && b && /\.(png|jpe?g)$/i.test(src)) try { img = /\.png$/i.test(src) ? await doc.embedPng(data) : await doc.embedJpg(data); } catch (e) {}
            if (!img) { skipped++; continue; }
            page.drawImage(img, {x: b.x, y: PH - b.y - b.h, width: b.w, height: b.h}); continue;
          }
          if (el.localName !== "sp") continue;
          const ph = phOf(el); if (ph && !own) continue;
          const up = ph ? [phIn(lay, ph), phIn(mas, ph)].filter(Boolean) : [];
          const spPr = kid(el, "spPr"), geo = spPr && kid(spPr, "prstGeom"), prst = geo ? geo.getAttribute("prst") : spPr && kid(spPr, "custGeom") ? "cust" : "rect";
          const b = placed(box(el), T) || up.map(box).find(Boolean) || (ph && phType(ph) === "title" ? {x: PW * 0.06, y: PH * 0.06, w: PW * 0.88, h: PH * 0.16} : ph ? {x: PW * 0.06, y: PH * 0.26, w: PW * 0.88, h: PH * 0.68} : null);
          // a filled box or oval (the colored boxes and bars of a slide), with its outline
          const fill = fillOf(spPr, kid(el, "style")), ln = spPr && kid(spPr, "ln"), lc = ln && !kid(ln, "noFill") ? colorIn(kid(ln, "solidFill")) : "", lw = ln && Number(ln.getAttribute("w")) ? Number(ln.getAttribute("w")) / 12700 : 0.75;
          if (b && (fill || lc) && /^(rect|roundRect|snip1Rect|snip2SameRect|round1Rect|round2SameRect|flowChartProcess|flowChartAlternateProcess|ellipse|flowChartConnector)$/.test(prst)) {
            const o = Object.assign(fill ? {color: K.rgb(fill)} : {}, lc ? {borderColor: K.rgb(lc), borderWidth: lw} : {});
            if (/ellipse|Connector/.test(prst)) page.drawEllipse(Object.assign({x: b.x + b.w / 2, y: PH - b.y - b.h / 2, xScale: b.w / 2, yScale: b.h / 2}, o));
            else page.drawRectangle(Object.assign({x: b.x, y: PH - b.y - b.h, width: b.w, height: b.h}, o));
          }
          const tx = kid(el, "txBody"); if (!tx || !b) continue;
          // the look of the text: the paragraph's own, else the placeholder's in the layout or master, else the master's text styles
          const chain = [lvl1(el), ...up.map(lvl1), (() => { const s = txStyle(ph); return s ? kid(s, "lvl1pPr") : null; })()].filter(Boolean);
          const algnOf = p => { const pp = kid(p, "pPr"); return (pp && pp.getAttribute("algn")) || (chain.find(x => x.getAttribute("algn")) || {getAttribute: () => ""}).getAttribute("algn") || ""; };
          const defR = chain.map(x => kid(x, "defRPr")).filter(Boolean), dSz = (defR.find(x => x.getAttribute("sz")) || {getAttribute: () => 0}).getAttribute("sz"), dCol = defR.map(x => colorIn(kid(x, "solidFill"))).find(Boolean) || "";
          const isTitle = ph && phType(ph) === "title", base = Number(dSz) ? Number(dSz) / 100 : isTitle ? 32 : 18;
          const pt = ph ? ph.getAttribute("type") || "body" : "", bullet = !!ph && !isTitle && !/subTitle/i.test(pt);
          const ps = kids(tx, "p").map(p => { const runs = runsOf(p, dCol); if (bullet && runs.some(r => r.t.trim())) runs.unshift({t: "•  ", sz: runs[0].sz || base, col: runs[0].col}); return {runs, base, al: algnOf(p)}; });
          if (!ps.some(p => p.runs.some(r => r.t.trim()))) continue;
          // (PowerPoint says how much it shrank text to fit its box; more than fits is made smaller still, so none of it is lost)
          const auto = kid(kid(tx, "bodyPr"), "normAutofit"), fs = auto && parseFloat(auto.getAttribute("fontScale") || ""), k = fs ? (/%/.test(auto.getAttribute("fontScale")) ? fs / 100 : fs / 100000) : 1;
          const x0 = b.x + 4, w = Math.max(20, b.w - 8), top = PH - b.y - 4;
          putText(await fitText(ps, w, Math.max(12, Math.min(b.h + 36, top - 10)), k > 0.1 && k <= 1 ? k : 1), x0, w, top, 2);
        }
      }
      // the master's and the layout's own shapes (a colored bar, a logo) sit under the slide's, unless the slide or layout hides them
      const hides = x => x && x.documentElement && x.documentElement.getAttribute("showMasterSp") === "0";
      if (!hides(sx)) {
        if (!hides(lay) && mas) { const mr = {}; Object.entries(relsAt(masP)).forEach(([id, r]) => { mr[id] = r.t; }); await drawTree(treeOf(mas), mr, false); }
        if (lay) { const lr = {}; Object.entries(relsAt(layP)).forEach(([id, r]) => { lr[id] = r.t; }); await drawTree(treeOf(lay), lr, false); }
      }
      await drawTree(treeOf(sx), rels, true);
    }
    if (!doc.getPageCount()) throw new Error("No slides found in that file.");
    pdeStamp(doc);
    return {bytes: await doc.save(), pages: doc.getPageCount(), note: [some(skipped, "picture was left out (not a PNG or JPEG this can read)", "pictures were left out (not PNG or JPEG this can read)"), some(charts, "chart or diagram was left out", "charts or diagrams were left out"), cut.size ? `Some text didn't fit on slide${cut.size === 1 ? "" : "s"} ${[...cut].slice(0, 8).join(", ")}` : ""].filter(Boolean).join(". ")};
  }
  async function imagesToPdf(L, s){
    const doc = await L.PDFDocument.create();
    for (let k = 0; k < s.files.length; k++) {
      let bmp; try { bmp = await createImageBitmap(s.files[k], {imageOrientation: "from-image"}); } catch (e) { continue; }
      const sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc); cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const png = /png|gif|webp/i.test(s.files[k].type), blob = await new Promise(res => cv.toBlob(res, png ? "image/png" : "image/jpeg", 0.88)), data = new Uint8Array(await blob.arrayBuffer());
      const img = png ? await doc.embedPng(data) : await doc.embedJpg(data), w = 612, h = Math.round(612 * cv.height / cv.width); doc.addPage([w, h]).drawImage(img, {x: 0, y: 0, width: w, height: h});
    }
    if (!doc.getPageCount()) throw new Error("None of those pictures could be read.");
    pdeStamp(doc);
    return {bytes: await doc.save(), pages: doc.getPageCount()};
  }

  /* ---------- PDF Batch: one change to many PDFs ---------- */
  const BATCH = {stop: false};
  function batchOpen(){
    const list = pdfFiles(), m = lib() ? lib().me() : {};
    if (!list.length) { toast("No PDFs here to change"); return; }
    dialogOf("pdtBatch", `<div class="sheet">${head("PDF Batch", "The same change to several PDFs at once. Each one gets a new version (passwords make a ZIP to download instead).")}
      <div class="sheet-body pdt-body">
        <div class="row-actions"><button type="button" class="link-btn" data-pdt="all">Select All</button><button type="button" class="link-btn" data-pdt="none">Select None</button></div>
        <ul class="pdt-files">${list.map(f => `<li><label class="pde-chk"><input type="checkbox" data-pdt-f="${esc(f.id)}"> ${esc(f.name)} <span class="mini">${mb(curRev(f).size || 0)}</span></label><span class="mini" data-pdt-st="${esc(f.id)}"></span></li>`).join("")}</ul>
        <label class="f"><span class="lh">Change</span><select data-pdt="act"><option value="small">Make smaller</option><option value="header">Add a header and page numbers</option><option value="wm">Add a watermark</option><option value="lock">Lock form answers and markup</option><option value="pw">Protect with a password (download a ZIP)</option>${aiReady() ? `<option value="ocr">Recognize text in scans (uses AI)</option>` : ""}</select></label>
        <div id="pdtBatchOpts"></div><p class="mini" id="pdtBatchMsg" aria-live="polite"></p>
      </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-pdt="close">Close</button><button type="button" class="btn primary" data-pdt="run">Change Them</button></div></div>`);
    batchOptions();
    void m;
  }
  function batchOptions(){
    const box = $("#pdtBatchOpts"), act = (document.querySelector('#pdtBatch [data-pdt="act"]') || {}).value, m = lib() ? lib().me() : {}; if (!box) return;
    box.innerHTML = act === "small" ? `<label class="f"><span class="lh">How small</span><select data-pdt="dpi"><option value="150">Smaller (pictures at 150 dpi)</option><option value="100">Smallest (pictures at 100 dpi)</option></select></label>`
      : act === "header" ? `<label class="f"><span class="lh">Header</span><input type="text" data-pdt="htext" maxlength="200" value="${esc([m.name, lib() ? lib().todayText() : ""].filter(Boolean).join(" · "))}"></label><label class="f"><span class="lh">Page numbers</span><select data-pdt="hnum"><option value="bc">Bottom center: Page 1 of 9</option><option value="br">Bottom right: Page 1 of 9</option><option value="none">None</option></select></label>`
      : act === "wm" ? `<label class="f"><span class="lh">Watermark</span><input type="text" data-pdt="wm" maxlength="60" value="DRAFT"></label>`
      : act === "pw" ? `<div class="pde-row2"><label class="f"><span class="lh">Password</span><input type="password" data-pdt="pw1" autocomplete="new-password"></label><label class="f"><span class="lh">Type it again</span><input type="password" data-pdt="pw2" autocomplete="new-password"></label></div><p class="mini">Studyboard doesn't keep the password, so remember it. Your copies in Studyboard stay without one.</p>`
      : act === "ocr" ? (() => { const W = lib().aiWhoGets(); return `<div class="pde-ai-note" role="note"><b>Pictures of the pages are sent to ${esc(W.company)}.</b> For each PDF you pick, Studyboard sends a picture of each page that has no text yet to <b>${esc(W.company)} ${esc(W.product)}</b> to read its words. Nothing else is sent. Pages that already have text are skipped.</div>`; })()
      : `<p class="mini">Form answers and highlights or comments saved into these PDFs become part of the page.</p>`;
  }
  async function batchRun(){
    const d = document.getElementById("pdtBatch"), ids = [...d.querySelectorAll("[data-pdt-f]:checked")].map(x => x.dataset.pdtF), act = d.querySelector('[data-pdt="act"]').value, msg = $("#pdtBatchMsg");
    if (!ids.length) { msg.textContent = "Pick the PDFs to change."; return; }
    const val = k => (d.querySelector(`[data-pdt="${k}"]`) || {}).value;
    if (act === "pw" && ((val("pw1") || "").length < 4 || val("pw1") !== val("pw2"))) { msg.textContent = (val("pw1") || "").length < 4 ? "Use a password of 4 characters or more." : "The two passwords don't match."; return; }
    if (act === "ocr" && !(await askBox({title: "Send Page Pictures?", text: `Pictures of the pages without text in ${ids.length} PDF${ids.length === 1 ? "" : "s"} go to ${lib().aiWhoGets().company}.`, yes: "Send Them", no: "Cancel"}))) return;
    const run = d.querySelector('[data-pdt="run"]'); run.disabled = true; d.dataset.busy = "1"; BATCH.stop = false;
    const L = await lib().loadLib(), zip = []; let ok = 0, fail = 0;
    for (const fid of ids) {
      const st = d.querySelector(`[data-pdt-st="${CSS.escape(fid)}"]`), f = state.files[fid], set = t => { if (st) st.textContent = t; };
      if (!f || BATCH.stop) continue;
      try {
        set("Working…");
        const rev = curRev(f), bytes = await lib().pdfBytesOf(rev.assetId), pending = (Array.isArray(f.pe) ? f.pe : []).filter(e => e && e.a === rev.assetId);
        let out = null, label = "";
        if (act === "ocr") {
          await loadPdfJs(); const pd = await window.pdfjsLib.getDocument({data: bytes.slice(), ...PDF_OPTS}).promise, need = [];
          for (let n = 1; n <= pd.numPages; n++) { const tc = await (await pd.getPage(n)).getTextContent(); if (tc.items.filter(i => String(i.str || "").trim()).length < 3) need.push(n); }
          if (!need.length) { set("Already has text"); try { pd.destroy(); } catch (e) {} continue; }
          const read = await lib().ocrRead(pd, need, (d, t) => set(`Reading pages (${d} of ${t} done)…`)); try { pd.destroy(); } catch (e) {}
          const base = pending.length ? (await bakeAll(bytes, pending.map(e => Object.assign({}, e)), {})).bytes : bytes;
          out = (await lib().ocrApply(base, read)).bytes; label = `text recognized on ${need.length} page${need.length === 1 ? "" : "s"}`;
        } else {
          const edits = pending.map(e => Object.assign({}, e)).filter(e => !(act === "header" && e.k === "h") && !(act === "wm" && e.k === "m")), opts = {};
          if (act === "header") edits.push({id: uid(), a: rev.assetId, p: 1, k: "h", text: val("htext") || "", pos: "tr", num: val("hnum"), fmt: "pnn", fs: 10});
          if (act === "wm") edits.push({id: uid(), a: rev.assetId, p: 1, k: "m", text: val("wm") || "DRAFT", fs: 60, c: "#c0262d", op: 0.18});
          if (act === "lock") opts.flatten = true;
          if (act === "small") { opts.compress = Number(val("dpi")) || 150; opts.recode = lib().recode; }
          const r = await bakeAll(bytes, edits, opts); out = r.bytes;
          label = {small: "made smaller", header: "header and page numbers added", wm: "watermark added", lock: "locked", pw: ""}[act];
          if (act === "small" && out.length >= bytes.length * 0.97) { set("Already small"); continue; }
        }
        if (act === "pw") { zip.push({name: (curRev(f).name || f.name).replace(/(\.pdf)?$/i, ".pdf"), data: await lib().protect(out, {pw: val("pw1"), print: true, copy: false})}); set("Protected"); ok++; continue; }
        await newVersion(fid, out, label); set(act === "small" ? `Done: ${mb(bytes.length)} → ${mb(out.length)}` : "Done"); ok++;
      } catch (err) { set((err && err.message) || "Couldn't change this one"); fail++; }
    }
    if (zip.length) await deliverAny(zipMany(zip), "Protected PDFs.zip", "application/zip");
    msg.textContent = `${ok} changed${fail ? `, ${fail} couldn't be` : ""}.`; run.disabled = false; delete d.dataset.busy;
  }
  // the editor's waiting edits baked in with what they need (their pictures and signatures, and fonts added on this device), the
  // same as the editor's own Save. If any of it isn't on this device the file is left as it is: the new version would lose them,
  // and the waiting edits are taken off the file with it
  async function bakeAll(bytes, edits, opts){
    const need = edits.some(e => e && (e.ff || ((e.k === "i" || e.k === "x") && e.img)));
    const extra = need && lib().bakeOpts ? await lib().bakeOpts(edits) : {};
    const r = await pdeBake(await lib().loadLib(), bytes, edits, Object.assign({}, extra, opts));
    const rp = r && r.report || {};
    if (rp.missingImages || rp.missingFonts) throw new Error("This PDF has edits waiting whose pictures or fonts aren't on this device. Open it in Edit and save it first.");
    return r;
  }
  // a new version of a file, made outside the reader (highlights and handwriting come along; its edits are now in the file)
  async function newVersion(fid, bytes, label){
    const assets = await getAssets().catch(() => null); if (!assets) throw new Error("This device can't store files here");
    const f0 = state.files[fid], name = curRev(f0).name || f0.name, old = curRev(f0).assetId;
    const up = await assets.upload(new File([bytes], name, {type: "application/pdf"}), {type: "application/pdf", courseId: f0.courseId, folderId: f0.folderId});
    try { await idbSet("pdf:" + up.id, new Blob([bytes], {type: "application/pdf"})); } catch (e) {}
    const n = clone(state.files[fid]);
    n.revs = n.revs.concat(Object.assign({assetId: up.id, size: up.sizeBytes || bytes.length, type: "application/pdf", at: Date.now(), name}, up.localRel ? {localRel: up.localRel} : {}));
    if (Array.isArray(n.hl)) n.hl = n.hl.map(h => h && h.a === old ? Object.assign({}, h, {a: up.id}) : h);
    if (Array.isArray(n.ink)) n.ink = n.ink.map(s => s && s.a === old ? Object.assign({}, s, {a: up.id}) : s);
    const rest = (Array.isArray(n.pe) ? n.pe : []).filter(e => e && e.a !== old); if (rest.length) n.pe = rest; else delete n.pe;
    n.updated = Date.now();
    applyChanges([{kind: "file", id: fid, after: n}], `${n.name}: Rev ${revLetter(n.revs.length - 1)} ${label}`);
  }

  /* Wiring */
  // a file dropped on the Convert box goes through the same input as one chosen
  document.addEventListener("dragover", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (!d) return; ev.preventDefault(); d.classList.add("over"); });
  document.addEventListener("dragleave", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (d && !d.contains(ev.relatedTarget)) d.classList.remove("over"); });
  document.addEventListener("drop", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (!d) return; ev.preventDefault(); d.classList.remove("over");
    const inp = d.querySelector("[data-pdt-in]"), fl = ev.dataTransfer && ev.dataTransfer.files; if (!inp || !fl || !fl.length) return;
    try { inp.files = fl; } catch { return; } inp.dispatchEvent(new Event("change", {bubbles: true})); });
  document.addEventListener("change", async ev => {
    const t = ev.target; if (!t.closest) return;
    if (t.closest("#pdtConv")) {
      if (t.matches("[data-pdt-in]")) {
        const files = [...(t.files || [])]; t.value = ""; if (!files.length) return;
        const kinds = files.map(f => kindOf(f.name, f.type));
        if (kinds.some(k => !k)) { $("#pdtConvMsg").textContent = "Use a PDF, a Word (.docx) or PowerPoint (.pptx) file, or pictures."; return; }
        if (files.length > 1 && kinds.some(k => k !== "img")) { $("#pdtConvMsg").textContent = "Pick one document at a time (or several pictures)."; return; }
        CONV.src = {kind: kinds[0], files, bytes: async i => new Uint8Array(await files[i].arrayBuffer())}; $("#pdtConvMsg").textContent = ""; convertOptions();
      } else if (t.dataset.pdt === "pick") {
        const f = state.files[t.value]; t.value = ""; if (!f) return;
        const nm = curRev(f).name || f.name, kind = kindOf(nm, curRev(f).type), bytes = async () => lib().pdfBytesOf(curRev(f).assetId);
        // a picture is drawn from the file itself (imagesToPdf reads each one as an image), so its bytes are fetched first
        if (kind === "img") {
          try { const b = await bytes(); CONV.src = {kind, files: [new File([b], nm, {type: curRev(f).type || (/\.png$/i.test(nm) ? "image/png" : "image/jpeg")})], bytes: async () => b}; }
          catch (err) { $("#pdtConvMsg").textContent = "Couldn't open that picture here."; return; }
          $("#pdtConvMsg").textContent = ""; convertOptions(); return;
        }
        CONV.src = {kind, files: [{name: nm}], bytes}; convertOptions();
      }
    }
    if (t.closest("#pdtBatch") && t.dataset.pdt === "act") batchOptions();
  });
  document.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest("[data-pdt]"); if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const d = b.closest("dialog"), k = b.dataset.pdt;
    if (k === "tool") { toolGo(b.dataset.id); return; }
    if (k === "close") { if (d && d.dataset.busy) { if (d.id === "pdtConv") { CONV.stop = true; toast("Stopping…"); } else { BATCH.stop = true; toast("Stopping after this file…"); } return; } if (d) d.close(); }
    else if (k === "stop") CONV.stop = true;
    else if (k === "go") convertGo();
    else if (k === "run") batchRun();
    else if (k === "all" || k === "none") d.querySelectorAll("[data-pdt-f]").forEach(x => { x.checked = k === "all"; });
  });
  /* PDF Tools, in Files: the one way in to everything that changes a file itself. Convert (and Batch) work on any file; the rest
     work on one PDF, which opens in the Reader with that tool ready (99-pdf-edit.js) */
  const TOOLS_WHY = "PDF Tools are part of Studyboard Pro: convert files, add page numbers and a header, stamps, a watermark, fillable fields, links, bookmarks and a password, and compare versions. Reading and highlighting are free.";
  const tIco = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const T_CONV = '<path d="M20 11a8 8 0 0 0-14.9-3.9M4 13a8 8 0 0 0 14.9 3.9"/><path d="M4 4v4h4M20 20v-4h-4"/>', T_TOOLS = '<path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z"/><path d="M8 8h6M8 12h4"/><path d="M15 16l2 2 4-4"/>';
  function toolsOpen(){
    const free = P.locked(), list = pdfFiles().slice(0, 300), per = window.SBPDE && SBPDE.ptools ? SBPDE.ptools().filter(t => t.id !== "convert") : [];
    const row = (attrs, icon, label, sub) => `<button type="button" class="pdt-tool" ${attrs}>${tIco(icon)}<span><b>${esc(label)}</b><span class="mini">${esc(sub)}</span></span></button>`;
    dialogOf("pdtTools", `<div class="sheet">${head("PDF Tools", "")}
      <div class="sheet-body pdt-body">
        ${free ? `<p class="pdt-pro" role="note">${typeof PRO_BADGE === "string" ? PRO_BADGE : ""}<span>PDF Tools come with Studyboard Pro. Reading and highlighting a PDF are free.</span></p>` : ""}
        <h3 class="pdt-h">Any File</h3>
        <div class="pdt-tools">${row('data-pdt="tool" data-id="convert"', T_CONV, "Convert", "PDF to Word or pictures, and Word, PowerPoint or pictures to PDF")}${PDT_BATCH ? row('data-pdt="tool" data-id="batch"', T_TOOLS, "PDF Batch", "The same change to many PDFs at once") : ""}</div>
        <h3 class="pdt-h">One PDF</h3>
        ${list.length ? `<label class="f"><span class="lh">PDF</span><select data-pdt="tfile" id="pdtToolFile" aria-label="The PDF to change">${list.map(f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</select></label>
        <div class="pdt-tools">${per.map(t => row(`data-pdt="tool" data-id="${esc(t.id)}"`, t.icon, t.label, t.sub)).join("")}</div>`
          : `<p class="mini">Add a PDF to Files first. These tools then open it with page numbers, a stamp, a watermark, fields, links, bookmarks or a password ready to add.</p>`}
      </div></div>`);
  }
  function toolGo(id){
    const d = document.getElementById("pdtTools"), fid = d && d.querySelector("#pdtToolFile") ? d.querySelector("#pdtToolFile").value : "";
    // free plan: the term's free PDF keeps its own PDF Tools (as in its reader); every other PDF, Convert and Batch are Pro
    const ownFree = id !== "convert" && id !== "batch" && fid && window.SBPDE && SBPDE.freeEdit && SBPDE.freeEdit(fid) === "open";
    if (P.locked() && !ownFree) { if (d && d.open) d.close(); if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(TOOLS_WHY); return; }
    if (id === "convert" || id === "batch") { if (d && d.open) d.close(); if (!lib()) return; if (id === "convert") convertOpen(); else batchOpen(); return; }
    if (!fid || !state.files[fid] || !(window.SBPDE && SBPDE.openTool)) return;
    if (d && d.open) d.close();
    SBPDE.openTool(fid, id);
  }
  hook("act", (act) => {
    if (act !== "pdt-convert" && act !== "pdt-batch" && act !== "pdt-tools") return false;
    // the list of tools opens for everyone (a free plan sees what each does); using one is Pro
    if (act === "pdt-tools") { if (dlg.open) dlg.close(); toolsOpen(); return true; }
    if (P.locked()) { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(TOOLS_WHY); return true; }
    if (!lib()) return true;
    if (act === "pdt-convert") convertOpen(); else batchOpen();
    return true;
  });
  SBPDFT = window.SBPDFT = {
    filesBtns: () => inPreview() ? "" : `<button type="button" class="btn small" data-act="pdt-tools">${tIco(T_TOOLS)}PDF Tools${P.locked() && typeof PRO_BADGE === "string" ? " " + PRO_BADGE : ""}</button>`,
    convert: () => { if (lib()) convertOpen(); },
    review: {on: REVIEW_ON, norm: reviewNorm, merge: reviewMerge, can: reviewCan, key: reviewKey, memoryStore: reviewMemoryStore}
  };
  const css = document.createElement("style");
  css.textContent = `
.pdt-dlg{width:min(720px,calc(100% - 24px))}
@media (max-width:600px){.pdt-dlg{width:100%}}
.pdt-sub{margin:0 18px 6px}
.pdt-body{display:grid;gap:12px}
.pdt-body select{max-width:100%}
.pdt-files{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:40vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 10px}
.pdt-files li{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pdt-h{margin:4px 0 0;font:600 .95rem var(--display)}
/* with no PDF yet the note sits under its heading like the tools do, not a paragraph margin further down */
.pdt-h + p.mini{margin:0}
.pdt-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.pdt-tool{display:flex;align-items:flex-start;gap:10px;text-align:left;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;cursor:pointer;min-height:56px}
.pdt-tool:hover,.pdt-tool:focus-visible{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 6%,var(--surface))}
.pdt-tool svg{flex:none;margin-top:2px;color:var(--accent)}
.pdt-tool > span{display:grid;gap:2px;min-width:0}
.pdt-tool .mini{color:var(--muted)}
.pdt-pro{display:flex;align-items:center;gap:8px;margin:0;padding:8px 12px;border-radius:10px;background:var(--soft);font-size:.9rem}
`;
  document.head.appendChild(css);
})();
