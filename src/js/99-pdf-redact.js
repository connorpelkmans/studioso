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
