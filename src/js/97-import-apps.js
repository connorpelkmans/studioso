/* ===== module: 97-import-apps.js ===== */
/* Import From Another App */
(() => {
/*IMPORTAPPS-START*/
const IA = (() => {
  const CARD_CAP = 20000, NOTE_CAP = 500, TEXT_CAP = 4000, NOTE_TEXT = 8000;
  const pad2 = n => String(n).padStart(2, "0");
  const isoLocal = ms => { const d = new Date(ms); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); };
  const okDate = (y, m, d) => { const t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? y + "-" + pad2(m) + "-" + pad2(d) : ""; };
  const addDaysISO = (s, n) => { const [y, m, d] = s.split("-").map(Number); return isoLocal(new Date(y, m - 1, d + n).getTime()); };
  // the level (0..5) that matches an interval in days
  const boxFor = n => n <= 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 8 ? 3 : n <= 20 ? 4 : 5;
  const clip = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;

  /* SQLite, read only */
  function sqlite(bytes){
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const MAGIC = "SQLite format 3\u0000";
    if (u8.length < 512) throw new Error("not sqlite");
    for (let i = 0; i < 16; i++) if (u8[i] !== MAGIC.charCodeAt(i)) throw new Error("not sqlite");
    let ps = dv.getUint16(16); if (ps === 1) ps = 65536;
    if (ps < 512 || (ps & (ps - 1))) throw new Error("bad page size");
    const usable = ps - u8[20], pages = Math.floor(u8.length / ps), enc = dv.getUint32(56);
    const dec = new TextDecoder(enc === 2 ? "utf-16le" : enc === 3 ? "utf-16be" : "utf-8");
    const vi = (a, p) => { let v = 0; for (let i = 0; i < 8; i++) { const b = a[p + i]; v = v * 128 + (b & 0x7f); if (!(b & 0x80)) return [v, p + i + 1]; } return [v * 256 + a[p + 8], p + 9]; };
    const int = (a, p, len) => {
      if (len === 8) { const v = new DataView(a.buffer, a.byteOffset + p, 8); return v.getInt32(0) * 4294967296 + v.getUint32(4); }
      let v = 0; for (let i = 0; i < len; i++) v = v * 256 + a[p + i];
      return a[p] & 0x80 ? v - Math.pow(2, 8 * len) : v;
    };
    const LEN = [0, 1, 2, 3, 4, 6, 8];
    // idx: a cell of an index page (a table made WITHOUT ROWID keeps its rows that way), which spills sooner
    function payload(p, n, idx){
      if (n > u8.length) throw new Error("bad record");
      const X = idx ? Math.floor((usable - 12) * 64 / 255) - 23 : usable - 35;
      if (n <= X) return u8.subarray(p, p + n);
      const M = Math.floor((usable - 12) * 32 / 255) - 23, K = M + (n - M) % (usable - 4), local = K <= X ? K : M;
      const out = new Uint8Array(n); out.set(u8.subarray(p, p + local), 0);
      let got = local, next = dv.getUint32(p + local), hops = 0;
      while (got < n && next && hops++ <= pages) {
        if (next > pages) throw new Error("bad overflow page");
        const o = (next - 1) * ps, take = Math.min(usable - 4, n - got);
        out.set(u8.subarray(o + 4, o + 4 + take), got); got += take; next = dv.getUint32(o);
      }
      if (got < n) throw new Error("short record");
      return out;
    }
    function record(b){
      let r = vi(b, 0); const hs = r[0]; let hp = r[1], dp = hs; const out = [];
      while (hp < hs) {
        r = vi(b, hp); const t = r[0]; hp = r[1];
        if (t === 0 || t === 10 || t === 11) out.push(null);
        else if (t <= 6) { out.push(int(b, dp, LEN[t])); dp += LEN[t]; }
        else if (t === 7) { out.push(new DataView(b.buffer, b.byteOffset + dp, 8).getFloat64(0)); dp += 8; }
        else if (t === 8 || t === 9) out.push(t - 8);
        else { const len = (t - (t % 2 ? 13 : 12)) / 2, s = b.subarray(dp, dp + len); out.push(t % 2 ? dec.decode(s) : s); dp += len; }
      }
      return out;
    }
    function walk(root, fn){
      const stack = [root], seen = new Set();
      while (stack.length) {
        const pg = stack.pop();
        if (!(pg >= 1 && pg <= pages) || seen.has(pg)) throw new Error("bad page " + pg);
        seen.add(pg);
        const base = (pg - 1) * ps, h = pg === 1 ? base + 100 : base, type = u8[h], n = dv.getUint16(h + 3);
        if (type === 13) {
          for (let i = 0; i < n; i++) {
            const c = base + dv.getUint16(h + 8 + 2 * i); let r = vi(u8, c); const size = r[0]; r = vi(u8, r[1]);
            fn(record(payload(r[1], size)), r[0]);
          }
        } else if (type === 5) {
          stack.push(dv.getUint32(h + 8));
          for (let i = n - 1; i >= 0; i--) stack.push(dv.getUint32(base + dv.getUint16(h + 12 + 2 * i)));
        } else if (type === 10 || type === 2) {
          // index pages: every cell is a row, and on an inner page it also points to the page before it
          const at = type === 2 ? 4 : 0;
          if (type === 2) stack.push(dv.getUint32(h + 8));
          for (let i = 0; i < n; i++) {
            const c = base + dv.getUint16(h + (type === 2 ? 12 : 8) + 2 * i), r = vi(u8, c + at);
            if (type === 2) stack.push(dv.getUint32(c));
            fn(record(payload(r[1], r[0], true)), null);
          }
        } else throw new Error("not a table page");
      }
    }
    function columns(sql){
      const body = sql.slice(sql.indexOf("(") + 1, sql.lastIndexOf(")")), parts = []; let depth = 0, q = "", cur = "";
      for (const ch of body) {
        if (q) { if (ch === q) q = ""; cur += ch; continue; }
        if (ch === '"' || ch === "'" || ch === "`" || ch === "[") { q = ch === "[" ? "]" : ch; cur += ch; continue; }
        if (ch === "(") depth++; else if (ch === ")") depth--;
        if (ch === "," && !depth) { parts.push(cur); cur = ""; } else cur += ch;
      }
      parts.push(cur);
      const cols = [];
      parts.map(s => s.trim()).filter(s => s && !/^(constraint|primary\s+key|unique|check|foreign\s+key)\b/i.test(s)).forEach(s => {
        const m = /^(?:"([^"]+)"|\[([^\]]+)\]|`([^`]+)`|'([^']+)'|(\S+))/.exec(s);
        cols.push({name: (m[1] || m[2] || m[3] || m[4] || m[5]).toLowerCase(), ipk: /^\S+\s+integer\s+primary\s+key\b/i.test(s)});
      });
      return cols;
    }
    const tables = {};
    walk(1, v => { if (v[0] === "table" && typeof v[4] === "string") tables[String(v[1]).toLowerCase()] = {root: v[3], cols: columns(v[4])}; });
    const has = name => !!tables[name];
    function each(name, fn, pick){
      const t = tables[name]; if (!t) return;
      const idx = t.cols.map((c, i) => [c.name, i, c.ipk]).filter(c => !pick || pick.includes(c[0]));
      walk(t.root, (v, rowid) => { const o = {}; for (const [k, i, ipk] of idx) o[k] = ipk && v[i] == null ? rowid : v[i] === undefined ? null : v[i]; fn(o); });
    }
    const all = (name, pick) => { const out = []; each(name, o => out.push(o), pick); return out; };
    const count = name => { let n = 0; if (tables[name]) walk(tables[name].root, () => { n++; }); return n; };
    return {has, each, all, count, tables: () => Object.keys(tables)};
  }

  /* Text from Anki's HTML fields */
  const ENT = {amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
    times: "×", divide: "÷", deg: "°", middot: "·", bull: "•", copy: "©", reg: "®", trade: "™", euro: "€", pound: "£", cent: "¢", yen: "¥", sect: "§", para: "¶",
    plusmn: "±", micro: "µ", laquo: "«", raquo: "»", shy: "", larr: "←", rarr: "→", uarr: "↑", darr: "↓", harr: "↔", le: "≤", ge: "≥", ne: "≠", asymp: "≈", minus: "−", alpha: "α",
    beta: "β", gamma: "γ", delta: "δ", pi: "π", sigma: "σ", mu: "μ", lambda: "λ", theta: "θ", omega: "ω", Delta: "Δ", Sigma: "Σ", Omega: "Ω", infin: "∞", radic: "√", sup2: "²", sup3: "³", frac12: "½", frac14: "¼", frac34: "¾"};
  const MARK = {acute: "\u0301", grave: "\u0300", circ: "\u0302", uml: "\u0308", tilde: "\u0303", ring: "\u030a", cedil: "\u0327"};
  Object.assign(ENT, {szlig: "ß", aelig: "æ", AElig: "Æ", oslash: "ø", Oslash: "Ø", eth: "ð", thorn: "þ", iexcl: "¡", iquest: "¿"});
  const named = e => { if (ENT[e] != null) return ENT[e]; const m = /^([a-zA-Z])(acute|grave|circ|uml|tilde|ring|cedil)$/.exec(e); return m ? (m[1] + MARK[m[2]]).normalize("NFC") : ENT[e.toLowerCase()]; };
  const chr = n => n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "";
  const decodeEnt = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => e[0] === "#" ? chr(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : named(e) != null ? named(e) : m);
  // count: {pics, sounds} is added to for each picture and sound left out
  // Math stays TeX: \(...\) and \[...\] as written, and Anki's older [$], [$$] and [latex] become them
  const MATH_RE = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\[\$\$\]([\s\S]*?)\[\/\$\$\]|\[\$\]([\s\S]*?)\[\/\$\]|\[latex\]([\s\S]*?)\[\/latex\]/gi;
  const texOf = s => decodeEnt(String(s).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "")).replace(/ /g, " ");
  const latexBody = s => { const t = texOf(s).replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}|\\usepackage(\[[^\]]*\])?\{[^}]*\}|\\pagestyle\{[^}]*\}|\\begin\{document\}|\\end\{document\}/g, "").trim(), m = /^\$\$?([\s\S]*?)\$?\$$/.exec(t); return m ? m[1].trim() : t; };
  function mathOut(s, keep){
    return s.replace(MATH_RE, (m, a, b, c, d, e) => {
      const tex = a != null ? "\\(" + texOf(a) + "\\)" : b != null ? "\\[" + texOf(b) + "\\]" : c != null ? "\\[" + texOf(c).trim() + "\\]" : d != null ? "\\(" + texOf(d).trim() + "\\)" : "\\[" + latexBody(e) + "\\]";
      keep.push(tex); return "\u0002" + (keep.length - 1) + "\u0003";
    });
  }
  function htmlText(h, count){
    let s = String(h == null ? "" : h);
    s = s.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
    const tex = []; s = mathOut(s, tex);
    s = s.replace(/<img\b[^>]*>/gi, () => { if (count) count.pics++; return ""; }).replace(/\[sound:[^\]]*\]/gi, () => { if (count) count.sounds++; return ""; });
    s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<li\b[^>]*>/gi, "\u0001• ").replace(/<\/?(div|p|li|ul|ol|h[1-6]|tr|table|blockquote|pre|section)\b[^>]*>/gi, "\u0001");
    // furigana: <ruby>漢字<rt>かんじ</rt></ruby> and Anki's " 漢字[かんじ]" both read as 漢字(かんじ)
    s = s.replace(/<rp\b[^>]*>[\s\S]*?<\/rp\s*>/gi, "").replace(/<rt\b[^>]*>([\s\S]*?)<\/rt\s*>/gi, (m, r) => "(" + r.replace(/<[^>]*>/g, "").trim() + ")");
    s = s.replace(/<[^>]*>/g, "");
    s = s.replace(/ ?([\u3005\u3006\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u30f5\u30f6]+)\[([\u3040-\u30ff]+)\]/g, "$1($2)");
    s = decodeEnt(s).replace(/ /g, " ").replace(/\n?\u0001+\n?/g, "\n").replace(/\r\n?/g, "\n");
    s = s.split("\n").map(l => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return tex.length ? s.replace(/\u0002(\d+)\u0003/g, (m, i) => tex[+i] || "") : s;
  }
  const hasCloze = s => /\{\{c\d+::/.test(s);
  // The text as words and blanks, a blank holding its own words and blanks (Anki lets one sit inside another)
  function clozeTree(text){
    const open = /\{\{c(\d+)::/y, st = [{kids: []}], add = x => { const k = st[st.length - 1].kids; if (typeof x === "string" && typeof k[k.length - 1] === "string") k[k.length - 1] += x; else k.push(x); };
    for (let i = 0; i < text.length;) {
      open.lastIndex = i; const m = open.exec(text);
      if (m) { st.push({n: Number(m[1]), src: m[0], kids: []}); i += m[0].length; }
      else if (st.length > 1 && text.startsWith("}}", i)) { const c = st.pop(); add(c); i += 2; }
      else add(text[i++]);
    }
    while (st.length > 1) { const c = st.pop(); add(c.src); c.kids.forEach(add); }   // one that's never closed is plain text
    return st[0].kids;
  }
  // a blank's words, and its hint after the first ::
  function clozeParts(c){
    const k = c.kids.findIndex(x => typeof x === "string" && x.includes("::")); if (k < 0) return {a: c.kids, hint: []};
    const at = c.kids[k].indexOf("::"); return {a: c.kids.slice(0, k).concat(c.kids[k].slice(0, at)), hint: [c.kids[k].slice(at + 2)].concat(c.kids.slice(k + 1))};
  }
  const clozeFlat = kids => kids.map(x => typeof x === "string" ? x : clozeFlat(clozeParts(x).a)).join("");
  // One cloze card the way Studyboard writes fill-in-the-blank cards
  function clozeCard(text, n){
    const ans = [];
    const show = kids => kids.map(x => { if (typeof x === "string") return x; const p = clozeParts(x); if (x.n !== n) return show(p.a); ans.push(clozeFlat(p.a)); const h = clozeFlat(p.hint); return h ? `_____ (${h})` : "_____"; }).join("");
    const front = show(clozeTree(text));
    return ans.length ? {front, back: ans.join(", ")} : null;
  }
  // NotetypeConfig (protobuf, newer Anki): kind is field 1 (1 = cloze), original_stock_kind field 9 (6 = image occlusion)
  function pbInt(b, want){
    if (!(b instanceof Uint8Array)) return 0;
    let p = 0;
    const v = () => { let x = 0, m = 1; for (let i = 0; i < 10 && p < b.length; i++) { const c = b[p++]; x += (c & 0x7f) * m; m *= 128; if (!(c & 0x80)) break; } return x; };
    while (p < b.length) {
      const key = v(), f = Math.floor(key / 8), wt = key % 8;
      if (wt === 0) { const x = v(); if (f === want) return x; }
      else if (wt === 1) p += 8; else if (wt === 5) p += 4;
      else if (wt === 2) p += v(); else break;
    }
    return 0;
  }
  const pbKind = b => pbInt(b, 1);
  // The media list of a newer package (MediaEntries): [{name, zip}], zip being the file's name in the package
  function pbMedia(b){
    const out = [], dec = new TextDecoder(); let p = 0;
    const v = () => { let x = 0, m = 1; for (let i = 0; i < 10 && p < b.length; i++) { const c = b[p++]; x += (c & 0x7f) * m; m *= 128; if (!(c & 0x80)) break; } return x; };
    while (p < b.length) {
      const key = v(), wt = key % 8;
      if (wt !== 2) { if (wt === 0) v(); else if (wt === 1) p += 8; else if (wt === 5) p += 4; else break; continue; }
      const len = v(), end = p + len, e = {name: "", zip: String(out.length)};
      if (Math.floor(key / 8) === 1) {
        while (p < end) {
          const k2 = v(), f = Math.floor(k2 / 8), w2 = k2 % 8;
          if (w2 === 2) { const l = v(); if (f === 1) e.name = dec.decode(b.subarray(p, p + l)); p += l; }
          else if (w2 === 0) { const x = v(); if (f === 255) e.zip = String(x); }
          else if (w2 === 1) p += 8; else if (w2 === 5) p += 4; else break;
        }
        if (e.name) out.push(e);
      }
      p = end;
    }
    return out;
  }

  /* Image occlusion: Anki's own note type (23.10+) and the Image Occlusion Enhanced add-on */
  const r4 = v => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 10000) / 10000;
  const IO_RE = /\{\{c(\d+(?:,\d+)*)::image-occlusion:(\w+)((?:[^}]|\}(?!\}))*)\}\}/g;
  const isIO = s => /\{\{c\d+(?:,\d+)*::image-occlusion:/.test(String(s || ""));
  // The Occlusion field -> [{ords, kind, left, top, width, height, rx, ry, points, oi}], numbers as written (fractions, or pixels in old notes)
  function ioShapes(field){
    const out = [], s = String(field || "").replace(/<br\s*\/?>/gi, "");
    let m; IO_RE.lastIndex = 0;
    while ((m = IO_RE.exec(s))) {
      const o = {ords: m[1].split(",").map(Number), kind: m[2].toLowerCase()};
      m[3].replace(/\\:/g, "\u0000").split(":").forEach(kv => { const i = kv.indexOf("="); if (i > 0) { const k = kv.slice(0, i).trim(), val = decodeEnt(kv.slice(i + 1).replace(/\u0000/g, ":")); o[k] = k === "points" || k === "text" ? val : Number(val); } });
      out.push(o);
    }
    return out;
  }
  // A shape -> [x, y, w, h] and, for an oval or polygon, Studyboard's shape code ("e", or "p" and points from 0 to 100 inside the box)
  function maskOf(x, y, w, h, kind, pts){
    if (!(w > 0 && h > 0)) return null;
    const X = r4(x), Y = r4(y), m = [X, Y, r4(Math.min(w, 1 - X)), r4(Math.min(h, 1 - Y))];
    if (!(m[2] > 0 && m[3] > 0)) return null;
    if (kind === "e") m.push("e");
    else if (pts && pts.length >= 3) m.push("p" + pts.map(p => [(p[0] - x) / w, (p[1] - y) / h].map(v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10).join(",")).join(" "));
    return m;
  }
  const ptsList = s => String(s || "").trim().split(/\s+/).map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(isFinite));
  // Anki's shapes -> masks, given the picture's size (to tell pixels from fractions)
  function ioMasks(shapes, W, H){
    const occ = shapes.filter(s => s.kind === "rect" || s.kind === "ellipse" || s.kind === "polygon");
    const nums = occ.flatMap(s => [s.left, s.top, s.width, s.height, s.rx * 2, s.ry * 2].concat(ptsList(s.points).flat())).filter(v => isFinite(v));
    const px = nums.some(v => v > 1.5), sx = px ? 1 / (W || 1) : 1, sy = px ? 1 / (H || 1) : 1;
    return occ.map(s => {
      let x = (s.left || 0) * sx, y = (s.top || 0) * sy;
      if (s.kind === "rect") return {s, m: maskOf(x, y, (s.width || 0) * sx, (s.height || 0) * sy)};
      if (s.kind === "ellipse") return {s, m: maskOf(x, y, (s.rx || 0) * 2 * sx, (s.ry || 0) * 2 * sy, "e")};
      let pts = ptsList(s.points).map(p => [p[0] * sx, p[1] * sy]); if (pts.length < 3) return {s, m: null};
      const x0 = Math.min(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1]));
      // points are where the shape is; if they were written from its corner instead, move them there
      if (isFinite(s.left) && isFinite(s.top) && (Math.abs(x0 - x) > 0.01 || Math.abs(y0 - y) > 0.01) && x0 < 0.01 && y0 < 0.01) pts = pts.map(p => [p[0] + x - x0, p[1] + y - y0]);
      x = Math.min(...pts.map(p => p[0])); y = Math.min(...pts.map(p => p[1]));
      return {s, m: maskOf(x, y, Math.max(...pts.map(p => p[0])) - x, Math.max(...pts.map(p => p[1])) - y, "p", pts)};
    }).filter(o => o.m);
  }
  // One card of a built-in image occlusion note -> picture card fields (the picture's key is added on import)
  function ioCard(field, ord, W, H){
    const all = ioMasks(ioShapes(field), W, H), own = [];
    all.forEach((o, j) => { if (o.s.ords.includes(ord)) own.push(j); });
    if (!own.length) return null;
    const img = {w: W, h: H, m: all.map(o => o.m), i: own[0], mode: all.some(o => o.s.oi === 1) ? "all" : "one", nl: 1};
    if (own.length > 1) img.g = own;
    return img;
  }
  // An Image Occlusion Enhanced mask (SVG) -> {w, h, shapes: [{x, y, w, h, kind, pts, q, grp}]}; q marks the card's own shape
  function svgShapes(svg){
    const s = String(svg || ""), at = (a, k) => { const m = new RegExp("(?:^|\\s)" + k + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)')", "i").exec(a); return m ? (m[2] != null ? m[2] : m[3]) : null; };
    const num = (a, k) => { const v = parseFloat(at(a, k)); return isFinite(v) ? v : 0; };
    const root = /<svg\b([^>]*)>/i.exec(s), ra = root ? root[1] : "", vb = String(at(ra, "viewBox") || "").trim().split(/[\s,]+/).map(Number);
    const W = num(ra, "width") || (vb.length === 4 ? vb[2] : 0), H = num(ra, "height") || (vb.length === 4 ? vb[3] : 0);
    const isQ = a => /\bqshape\b/i.test(at(a, "class") || "") || /^#?ff7e7e$/i.test(String(at(a, "fill") || "").trim()) || /fill\s*:\s*#ff7e7e/i.test(at(a, "style") || "");
    const out = [], stack = []; let gn = 0;
    const re = /<(\/?)(g|rect|ellipse|circle|polygon)\b([^>]*?)(\/?)>/gi; let m;
    while ((m = re.exec(s))) {
      const tag = m[2].toLowerCase(), a = m[3];
      if (tag === "g") { if (m[1]) stack.pop(); else if (!m[4]) stack.push({id: "g" + (++gn), q: isQ(a)}); continue; }
      if (m[1]) continue;
      // the outer <g> is the layer; a <g> inside it is a group of shapes that make one card
      const grp = stack.length >= 2 ? stack[1].id : "", q = isQ(a) || stack.slice(1).some(g => g.q);
      let sh = null;
      if (tag === "rect") sh = {x: num(a, "x"), y: num(a, "y"), w: num(a, "width"), h: num(a, "height"), kind: ""};
      else if (tag === "ellipse" || tag === "circle") { const rx = tag === "circle" ? num(a, "r") : num(a, "rx"), ry = tag === "circle" ? num(a, "r") : num(a, "ry"); sh = {x: num(a, "cx") - rx, y: num(a, "cy") - ry, w: rx * 2, h: ry * 2, kind: "e"}; }
      else { const pts = ptsList(at(a, "points")); if (pts.length >= 3) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); sh = {x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, kind: "p", pts}; } }
      if (sh && sh.w > 0 && sh.h > 0) out.push(Object.assign(sh, {q, grp}));
    }
    return {w: W, h: H, shapes: out};
  }
  // One Image Occlusion Enhanced note -> picture card fields, from its question mask and the set's original mask
  function ioeCard(qSvg, oSvg, id, W, H){
    const q = svgShapes(qSvg), o = oSvg ? svgShapes(oSvg) : null, base = o && o.shapes.length ? o : q;
    const sw = base.w || W || 1, sh = base.h || H || 1, qw = q.w || sw, qh = q.h || sh;
    const masks = base.shapes.map(x => maskOf(x.x / sw, x.y / sh, x.w / sw, x.h / sh, x.kind, x.pts && x.pts.map(p => [p[0] / sw, p[1] / sh])));
    const own = new Set();
    q.shapes.filter(x => x.q).forEach(x => {
      if (base === q) { own.add(q.shapes.indexOf(x)); return; }
      let best = -1, bd = Infinity;
      base.shapes.forEach((b, j) => { const d = Math.abs(b.x / sw - x.x / qw) + Math.abs(b.y / sh - x.y / qh) + Math.abs(b.w / sw - x.w / qw) + Math.abs(b.h / sh - x.h / qh); if (d < bd) { bd = d; best = j; } });
      if (best >= 0 && bd < 0.02) { own.add(best); const g = base.shapes[best].grp; if (g) base.shapes.forEach((b, j) => { if (b.grp === g) own.add(j); }); }
    });
    const keep = masks.map((m, j) => m ? j : -1).filter(j => j >= 0), idx = [...own].filter(j => masks[j]).sort((a, b) => a - b).map(j => keep.indexOf(j));
    if (!idx.length) return null;
    const mid = /-(ao|oa)-[^-]*$/i.exec(String(id || "")), mode = mid ? (mid[1].toLowerCase() === "ao" ? "all" : "one") : q.shapes.some(x => !x.q) ? "all" : "one";
    const img = {w: W || sw, h: H || sh, m: keep.map(j => masks[j]), i: idx[0], mode, nl: 1};
    if (idx.length > 1) img.g = idx;
    return img;
  }
  const IOE_FIELDS = ["id", "header", "image", "question mask", "footer", "remarks", "sources", "extra 1", "extra 2", "answer mask", "original mask"];
  const imgSrc = h => { const m = /<img\b[^>]*?\bsrc\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(String(h || "")); return m ? decodeEnt(m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]).trim() : ""; };

  /* Anki collection -> decks of Studyboard cards */
  const isPlaceholder = db => db.has("notes") && db.count("notes") <= 1;
  function readAnki(db, opts){
    opts = opts || {};
    const cap = opts.cap || CARD_CAP;
    const col = (db.has("col") ? db.all("col", ["crt", "models", "decks"]) : [])[0] || {};
    const crt = Number(col.crt) || 0;
    const deckName = {}, cloze = {}, stock = {}, fnames = {};
    if (db.has("decks")) db.each("decks", r => { deckName[r.id] = String(r.name || "").split("\u001f").join("::"); }, ["id", "name"]);
    if (typeof col.decks === "string" && col.decks.length > 2) { try { Object.values(JSON.parse(col.decks)).forEach(d => { if (d && d.id != null && !deckName[d.id]) deckName[d.id] = String(d.name || ""); }); } catch (e) { } }
    if (typeof col.models === "string" && col.models.length > 2) {
      try { Object.values(JSON.parse(col.models)).forEach(m => { if (m && m.id != null) { cloze[m.id] = m.type === 1; stock[m.id] = Number(m.originalStockKind) || 0; if (Array.isArray(m.flds)) fnames[m.id] = m.flds.slice().sort((a, b) => (a.ord | 0) - (b.ord | 0)).map(x => String(x && x.name || "").trim().toLowerCase()); } }); } catch (e) { }
    }
    if (db.has("notetypes")) db.each("notetypes", r => { cloze[r.id] = pbKind(r.config) === 1; stock[r.id] = pbInt(r.config, 9); }, ["id", "config"]);
    if (db.has("fields")) db.each("fields", r => { (fnames[r.ntid] = fnames[r.ntid] || [])[r.ord | 0] = String(r.name || "").trim().toLowerCase(); }, ["ntid", "ord", "name"]);
    // image occlusion: "io" (Anki's own, stock kind 6) or "ioe" (the Image Occlusion Enhanced add-on)
    const ioKind = n => {
      if (n.io != null) return n.io;
      const nm = fnames[n.mid] || [];
      const ioe = nm.includes("question mask") && nm.includes("original mask") && nm.includes("image") || n.flds.some(x => /-Q\.svg$/i.test(imgSrc(x))) && n.flds.some(x => /-O\.svg$/i.test(imgSrc(x)));
      return (n.io = ioe ? "ioe" : stock[n.mid] === 6 || n.flds.some(isIO) ? "io" : "");
    };
    const fieldAt = (n, name, i) => { const nm = fnames[n.mid] || [], k = nm.indexOf(name); return k >= 0 ? n.flds[k] || "" : nm.length ? "" : n.flds[i] || ""; };
    const notes = new Map();
    db.each("notes", r => { notes.set(r.id, {mid: r.mid, flds: String(r.flds == null ? "" : r.flds).split("\u001f"), used: false}); }, ["id", "mid", "flds"]);
    const lastRev = new Map();
    if (db.has("revlog")) db.each("revlog", r => { const t = Number(r.id) || 0; if (t > (lastRev.get(r.cid) || 0)) lastRev.set(r.cid, t); }, ["id", "cid"]);
    const raw = [];
    db.each("cards", r => raw.push(r), ["id", "nid", "did", "ord", "type", "queue", "due", "ivl", "factor", "reps", "lapses", "odue", "odid", "data"]);
    const dayDate = due => isoLocal((crt + due * 86400) * 1000);
    const count = {pics: 0, sounds: 0}, groups = new Map();
    let skipped = 0, suspended = 0;
    // the schedule Anki kept for a card
    const sched = (c, card, dueRaw) => {
      const reps = Math.max(0, c.reps | 0), lapses = Math.max(0, c.lapses | 0);
      if (c.type === 0) return;
      let data = null; try { data = c.data && String(c.data).trim().startsWith("{") ? JSON.parse(c.data) : null; } catch (e) { data = null; }
      const ivl = c.ivl > 0 ? c.ivl : 0;
      const due = Number(dueRaw) > 1e8 ? isoLocal(Number(dueRaw) * 1000) : dayDate(Number(dueRaw) || 0);
      card.seen = Math.max(1, reps); card.wrong = Math.min(lapses, card.seen); card.right = Math.max(0, card.seen - card.wrong);
      card.due = due; card.box = boxFor(ivl);
      const lr = lastRev.get(c.id), lrt = data && Number(data.lrt) > 0 ? Number(data.lrt) * 1000 : 0;
      card.last = lr ? isoLocal(lr) : lrt ? isoLocal(lrt) : ivl ? addDaysISO(due, -ivl) : due;
      if (data && Number(data.s) > 0 && Number(data.d) > 0) card.fs = {s: Math.round(Number(data.s) * 1000) / 1000, d: Math.round(Math.min(10, Math.max(1, Number(data.d))) * 1000) / 1000};
      else {
        const fac = Number(c.factor) || 2500;
        card.fs = {s: Math.max(0.5, ivl), d: Math.round(Math.min(10, Math.max(1, 5 + (2500 - fac) / 200)) * 100) / 100};
      }
    };
    const put = (did, card) => { if (!groups.has(did)) groups.set(did, []); groups.get(did).push(card); };
    const txt = h => htmlText(h);
    let pictures = 0;
    raw.sort((a, b) => a.nid - b.nid || a.ord - b.ord);
    for (const c of raw) {
      const n = notes.get(c.nid); if (!n) { skipped++; continue; }
      // a card suspended in Anki (usually a leech) comes in suspended: kept, with its history, but out of reviews until unsuspended
      const sus = Number(c.queue) === -1;
      const did = c.odid ? c.odid : c.did, dueRaw = c.odid && c.odue ? c.odue : c.due;
      const io = ioKind(n);
      if (io) {
        // a picture card: its picture and masks are read from the package's media when the file is opened
        n.used = true;
        let pic = null, front = "";
        if (io === "io") {
          const occ = n.flds.find(isIO) || fieldAt(n, "occlusion", 0), ord = (c.ord | 0) + 1;
          if (ioShapes(occ).some(x => x.kind !== "text" && x.ords.includes(ord))) pic = {kind: "io", media: imgSrc(fieldAt(n, "image", 1)) || imgSrc(n.flds.find(x => /<img\b/i.test(x))), occ, ord, set: "io:" + c.nid, x: [txt(fieldAt(n, "back extra", 3)), txt(fieldAt(n, "comments", 4))]};
          front = txt(fieldAt(n, "header", 2));
        } else {
          // by name, or where the add-on puts each field
          const nm = fnames[n.mid] || [], F = k => { const i = nm.indexOf(k); return i >= 0 ? n.flds[i] || "" : nm.includes("image") ? "" : n.flds[IOE_FIELDS.indexOf(k)] || ""; };
          const svg = re => imgSrc(n.flds.find(x => re.test(imgSrc(x)))), id = txt(F("id")) || txt(n.flds[0]);
          pic = {kind: "ioe", media: imgSrc(F("image")), q: imgSrc(F("question mask")) || svg(/-Q\.svg$/i), o: imgSrc(F("original mask")) || svg(/-O\.svg$/i), id, set: "ioe:" + (id.replace(/-[^-]*$/, "") || c.nid), x: ["footer", "remarks", "sources", "extra 1", "extra 2"].map(k => txt(F(k)))};
          front = txt(F("header"));
          if (!pic.q) pic = null;
        }
        if (!pic || !pic.media) { skipped++; continue; }
        pic.x = clip(pic.x.filter(Boolean).join("\n\n"), 2000);
        const card = {front: clip(front || "Name the hidden label", TEXT_CAP), back: "", box: 0, due: "", seen: 0, right: 0, wrong: 0, pic};
        sched(c, card, dueRaw); if (sus) { card.suspended = true; suspended++; } put(did, card); pictures++;
        continue;
      }
      const pc = {pics: 0, sounds: 0}, f = n.flds.map(x => htmlText(x, pc));
      let fb = null;
      const zi = f.findIndex(hasCloze);
      if (cloze[n.mid] || (cloze[n.mid] == null && zi >= 0)) {
        const z = zi >= 0 ? zi : 0, card = clozeCard(f[z], (c.ord | 0) + 1);
        if (card) { const extra = f.filter((x, i) => i !== z && x).join("\n"); fb = {front: card.front, back: card.back + (extra ? "\n\n" + extra : "")}; }
      } else if ((c.ord | 0) >= 1 && f.length >= 2) fb = {front: f[Math.min(c.ord | 0, f.length - 1)], back: f[0]};
      // every field after the front goes on the back, one per line (a Kanji note's readings and its meaning; a vocab note's meaning and reading)
      else fb = {front: f[0] || "", back: f.slice(1).filter(x => x && x.trim()).join("\n")};
      if (!fb || !fb.front.trim() || !fb.back.trim()) { skipped++; if (!n.used) { count.pics += pc.pics; count.sounds += pc.sounds; n.used = true; } continue; }
      if (!n.used) { count.pics += pc.pics; count.sounds += pc.sounds; n.used = true; }
      const card = {front: clip(fb.front, TEXT_CAP), back: clip(fb.back, TEXT_CAP), box: 0, due: "", seen: 0, right: 0, wrong: 0};
      sched(c, card, dueRaw); if (sus) { card.suspended = true; suspended++; } put(did, card);
    }
    const paths = [...groups.keys()].map(did => ({did, path: deckName[did] || "Anki Deck"})).sort((a, b) => a.path.localeCompare(b.path));
    const short = p => p.split("::").pop().trim() || p;
    const clash = new Map(); paths.forEach(x => clash.set(short(x.path).toLowerCase(), (clash.get(short(x.path).toLowerCase()) || 0) + 1));
    let left = cap, found = 0;
    const decks = [];
    for (const x of paths) {
      const all = groups.get(x.did); found += all.length;
      const cards = all.slice(0, Math.max(0, left)); left -= cards.length;
      if (!cards.length) continue;
      const name = clash.get(short(x.path).toLowerCase()) > 1 ? x.path.split("::").map(s => s.trim()).join(" › ") : short(x.path);
      decks.push({name: clip(name, 120), path: x.path, cards, learned: cards.filter(c => c.seen > 0).length});
    }
    const total = decks.reduce((a, d) => a + d.cards.length, 0);
    return {decks, total, found, capped: found > total, learned: decks.reduce((a, d) => a + d.learned, 0), pics: count.pics, sounds: count.sounds, skipped, suspended, pictures: decks.reduce((a, d) => a + d.cards.filter(c => c.pic).length, 0)};
  }
  // A picture card read from Anki, once its files are at hand: media maps a file name to {w, h} for a picture or the text of an SVG mask
  function picCard(pic, media){
    const im = media[pic.media]; if (!im || !(im.w > 0 && im.h > 0)) return null;
    const img = pic.kind === "io" ? ioCard(pic.occ, pic.ord, im.w, im.h) : typeof media[pic.q] === "string" ? ioeCard(media[pic.q], typeof media[pic.o] === "string" ? media[pic.o] : "", pic.id, im.w, im.h) : null;
    if (!img) return null;
    img.w = im.w; img.h = im.h; img.src = clip(String(pic.media).replace(/\.[a-z0-9]{2,5}$/i, ""), 120);
    if (pic.x) img.x = pic.x;
    return img;
  }
  // Every picture card in a deck that reads the same way: "Box 3", numbered in the order the masks are drawn
  function nameBoxes(cards){
    const by = new Map();
    cards.forEach(c => { if (!c.img) return; const k = c.pic ? c.pic.set : ""; if (!by.has(k)) by.set(k, []); by.get(k).push(c); });
    by.forEach(cs => { cs.sort((a, b) => a.img.i - b.img.i); cs.forEach((c, k) => { c.back = "Box " + (k + 1); }); });
  }

  /* CSV */
  function parseCSV(text){
    text = String(text || "").replace(/^﻿/, "");
    const first = text.slice(0, text.indexOf("\n") < 0 ? text.length : text.indexOf("\n"));
    const sep = first.indexOf(",") < 0 && first.indexOf("\t") >= 0 ? "\t" : first.indexOf(",") < 0 && first.indexOf(";") >= 0 ? ";" : ",";
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; continue; }
      if (ch === '"' && f === "") q = true;
      else if (ch === sep) { row.push(f); f = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += ch;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  /* Dates written the way people type them (Todoist, Notion) */
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const MON = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
  // -> {date: "YYYY-MM-DD", time: "HH:MM" or ""} or null
  function looseDate(s, today){
    s = String(s || "").toLowerCase().trim(); if (!s) return null;
    const [ty, tm, td] = today.split("-").map(Number);
    let time = "", m;
    if ((m = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(s))) { let h = Number(m[1]) % 12; if (m[3] === "pm") h += 12; if (h < 24 && Number(m[2] || 0) < 60) time = pad2(h) + ":" + (m[2] || "00"); }
    else if ((m = /(?:t|\s|^|at\s)([01]?\d|2[0-3]):([0-5]\d)\b/.exec(s))) time = pad2(Number(m[1])) + ":" + m[2];
    const out = d => d ? {date: d, time} : null;
    if ((m = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s))) return out(okDate(+m[1], +m[2], +m[3]));
    if ((m = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/.exec(s))) {
      // month first, unless that can't be a month (25/12/2026)
      const [mo, d] = +m[1] > 12 && +m[2] <= 12 ? [+m[2], +m[1]] : [+m[1], +m[2]];
      return out(okDate(m[3].length === 2 ? 2000 + +m[3] : +m[3], mo, d));
    }
    const withYear = (mo, d, y) => { if (y) return okDate(y, mo, d); let x = okDate(ty, mo, d); if (x && x < today) x = okDate(ty + 1, mo, d); return x; };
    if ((m = new RegExp("\\b" + MON + "\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?").exec(s))) return out(withYear(MONTHS.indexOf(m[1]) + 1, +m[2], m[3] ? +m[3] : 0));
    if ((m = new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+" + MON + "(?:,?\\s+(\\d{4}))?").exec(s))) return out(withYear(MONTHS.indexOf(m[2]) + 1, +m[1], m[3] ? +m[3] : 0));
    if (/\b(today|tod|every ?day|daily|every weekday|every workday)\b/.test(s)) return out(today);
    if (/\b(tomorrow|tom)\b/.test(s)) return out(addDaysISO(today, 1));
    // the day's name, not a word that starts like one ("every month")
    if ((m = /\b(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?)s?\b/.exec(s))) {
      const want = DAYS.indexOf(m[1].slice(0, 3)), now = new Date(ty, tm - 1, td).getDay();
      return out(addDaysISO(today, (want - now + 7) % 7));
    }
    return null;
  }

  /* Todoist */
  const tdName = n => String(n || "").split("/").pop().replace(/\.csv$/i, "").replace(/\s*\[\d+\]\s*$/, "").replace(/_/g, " ").trim() || "Todoist";
  // markdown in a task's title
  const mdInline = s => String(s || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 ($2)").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=$|[\s).,!?:;])/g, "$1$2").replace(/~~(.+?)~~/g, "$1").replace(/`([^`]+)`/g, "$1");
  // in the CSV 1 is p1, the highest, and 4 is a task with no flag (Todoist's API counts the other way)
  const TD_PRIO = {1: "urgent", 2: "high", 3: "med", 4: "med"};
  function todoist(text, fileName, today){
    const rows = parseCSV(text); if (!rows.length) return null;
    const H = rows[0].map(h => h.trim().toUpperCase()), at = k => H.indexOf(k);
    if (at("TYPE") < 0 || at("CONTENT") < 0) return null;
    const get = (r, k) => at(k) >= 0 ? String(r[at(k)] || "").trim() : "";
    const tasks = []; let section = "", parent = null, last = null, steps = 0;
    for (const r of rows.slice(1)) {
      const type = get(r, "TYPE").toLowerCase(), content = mdInline(get(r, "CONTENT")).trim();
      if (!content && type !== "note") continue;
      if (type === "section") { section = content; parent = null; continue; }
      if (type === "note") { if (last && content) last.notes = (last.notes ? last.notes + "\n\n" : "") + content; continue; }
      if (type !== "task") continue;
      const indent = Math.max(1, Number(get(r, "INDENT")) || 1);
      // @labels: kept out of the title, and used to find the course ("Problem Set @macro")
      const labels = [], text = content.replace(/(^|\s)@([\p{L}\p{N}_-]+)/gu, (m, sp, l) => { labels.push(l); return sp; }).replace(/\s+/g, " ").trim() || content;
      const rawDate = get(r, "DATE"), date = looseDate(rawDate, today), dl = looseDate(get(r, "DEADLINE"), today);
      // a sub-task with a date of its own is its own task (an outline's due dates matter); without one it's a step
      if (indent > 1 && parent && !date && !dl) { parent.checklist.push(clip(text, 400)); steps++; last = parent; continue; }
      const t = {title: clip(text, 200), notes: [get(r, "DESCRIPTION"), section ? "Section: " + section : "", indent > 1 && parent ? `Part of “${parent.title}”` : ""].filter(Boolean).join("\n\n"),
        priority: TD_PRIO[Number(get(r, "PRIORITY"))] || "med", due: "", start: "", time: "", checklist: [], labels};
      // "every friday at 11:59pm": a repeating task (made into a series on import)
      if (!dl && /^\s*(every|each)\b/i.test(rawDate)) t.repeat = rawDate.trim().slice(0, 80);
      if (dl) { t.due = dl.date; if (date && date.date <= dl.date) t.start = date.date; t.time = dl.time || ""; }
      else if (date) { t.due = date.date; t.time = date.time; }
      tasks.push(t); if (indent <= 1 || !parent) parent = t; last = t;
    }
    return {name: tdName(fileName), tasks, steps};
  }

  /* Notion */
  const ID32 = /\s+[0-9a-f]{32}$/i;
  const notionTitle = n => { let b = String(n || "").split("/").pop().replace(/\.(md|csv)$/i, "").replace(/_all$/, ""); b = b.replace(ID32, ""); return b.trim() || "Untitled"; };
  const notionDir = n => String(n || "").split("/").slice(0, -1).map(p => p.replace(ID32, "").trim()).join("/");
  // A Notion page in Markdown -> note text
  function mdText(md, count){
    const lines = String(md || "").replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n"), out = [];
    let fence = false;
    for (let l of lines) {
      if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
      if (fence) { out.push(l); continue; }
      if (/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l) && l.indexOf("-") >= 0 && l.indexOf("|") >= 0) continue;
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { out.push(""); continue; }
      l = l.replace(/!\[[^\]]*\]\([^)]*\)/g, () => { if (count) count.pics++; return ""; }).replace(/<img\b[^>]*>/gi, () => { if (count) count.pics++; return ""; });
      l = l.replace(/<\/?(aside|details|summary|div|span|u|mark)\b[^>]*>/gi, "").replace(/<br\s*\/?>/gi, " ");
      // a link to another page of the export becomes a [[link]] to that note
      l = l.replace(/\[([^\]\n]+)\]\((?!https?:|mailto:)[^)\n]*?\.md\)/gi, (m, t) => "[[" + t.replace(/\s+[0-9a-f]{32}$/i, "").replace(/[[\]]/g, "").trim() + "]]");
      let m;
      if ((m = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(l))) { if (out.length && out[out.length - 1] !== "") out.push(""); out.push(mdInline(m[1])); continue; }
      l = l.replace(/^(\s*)[-*+]\s+\[[xX]\]\s+/, "$1☑ ").replace(/^(\s*)[-*+]\s+\[ \]\s+/, "$1☐ ").replace(/^(\s*)[-*+]\s+/, "$1• ").replace(/^\s*>\s?/, "");
      l = l.replace(/^( {2,})/, sp => " ".repeat(Math.floor(sp.length / 2)));
      out.push(decodeEnt(mdInline(l).replace(/\[([^\]]*?)\s+[0-9a-f]{32}\]/gi, "[$1]")).replace(/\s+$/, ""));
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  const HEAD = s => String(s || "").trim().toLowerCase().replace(/^﻿/, "");
  const PAIRS = [["term", "definition"], ["front", "back"], ["question", "answer"], ["word", "meaning"], ["word", "definition"], ["term", "meaning"], ["concept", "definition"], ["prompt", "answer"], ["q", "a"], ["english", "translation"], ["vocab", "definition"], ["vocabulary", "definition"], ["card front", "card back"]];
  const HEADS = new Set(PAIRS.flat());
  const DONE = /^(yes|done|complete|completed|finished|true|✅|☑|x)$/i;
  // A Notion database
  function notionTable(text, fileName, today){
    const rows = parseCSV(text).filter(r => r.some(x => String(x).trim())); if (!rows.length || (rows.length < 2 && rows[0].length !== 2)) return null;
    const H = rows[0].map(HEAD), name = notionTitle(fileName), body = rows.slice(1);
    for (const [a, b] of PAIRS) {
      const i = H.indexOf(a), j = H.indexOf(b);
      if (i >= 0 && j >= 0) { const cards = body.map(r => ({front: clip(String(r[i] || "").trim(), TEXT_CAP), back: clip(String(r[j] || "").trim(), TEXT_CAP)})).filter(c => c.front && c.back); return cards.length ? {kind: "deck", name, cards} : null; }
    }
    let dateCol = H.findIndex(h => /^(due|due date|date|deadline|due on|do date|when|due by)$/.test(h)); if (dateCol < 0) dateCol = H.findIndex(h => /\b(due|deadline)\b/.test(h));
    let nameCol = H.findIndex(h => /^(name|task|task name|title|assignment|to-?do|item|tasks)$/.test(h)); if (nameCol < 0 && dateCol > 0) nameCol = 0;
    if (dateCol >= 0 && nameCol >= 0) {
      const st = H.findIndex(h => /^(status|done|complete|completed|checkbox|finished)$/.test(h)), pr = H.indexOf("priority");
      const notesCol = H.findIndex(h => /^(notes|description|details)$/.test(h));
      const courseCol = H.findIndex(h => /^(course|class|subject|module|courses|classes)$/.test(h)), typeCol = H.findIndex(h => /^(type|kind|category|assignment type)$/.test(h));
      const weightCol = H.findIndex(h => /^(weight|worth|grade weight|% of grade|percent|points)$/.test(h));
      let done = 0; const tasks = [];
      body.forEach(r => {
        const title = String(r[nameCol] || "").trim(); if (!title) return;
        if (st >= 0 && DONE.test(String(r[st] || "").trim())) { done++; return; }
        const parts = String(r[dateCol] || "").split("→").map(x => looseDate(x, today)).filter(Boolean), d = parts[parts.length - 1];
        const p = String(pr >= 0 ? r[pr] || "" : "").toLowerCase();
        tasks.push({title: clip(title, 200), notes: notesCol >= 0 ? String(r[notesCol] || "").trim() : "", priority: /urgent|highest|p1/.test(p) ? "urgent" : /high|p2/.test(p) ? "high" : /low|p4/.test(p) ? "low" : "med",
          due: d ? d.date : "", start: parts.length > 1 && parts[0].date <= d.date ? parts[0].date : "", time: d ? d.time : "", checklist: [],
          course: courseCol >= 0 ? String(r[courseCol] || "").replace(/\s*\((?:https?:[^)]*|[^)]*\.md)\)/gi, "").trim().slice(0, 120) : "",
          kind: typeCol >= 0 ? String(r[typeCol] || "").trim().slice(0, 40) : "",
          weight: weightCol >= 0 ? (w => w > 0 && w <= 100 ? w : null)(parseFloat(String(r[weightCol] || "").replace(",", "."))) : null});
      });
      return tasks.length ? {kind: "tasks", name, tasks, done} : null;
    }
    // two columns with no header row (a plain "term,definition" list): its first row is a card too. A header names its columns,
    // as a Notion export's always does: a word from the pairs above, or a column name like "Name" or "Tags"
    if (H.length === 2) { const named = H.some(h => HEADS.has(h) || /^(name|title|tags?|notes?|side [12]|column ?[12]|col ?[12]|a|b|[12])$/.test(h)) || ID32.test(String(fileName || "").split("/").pop().replace(/\.csv$/i, "").replace(/_all$/, ""));
      const cards = (named ? body : rows).map(r => ({front: clip(String(r[0] || "").trim(), TEXT_CAP), back: clip(String(r[1] || "").trim(), TEXT_CAP)})).filter(c => c.front && c.back); return cards.length ? {kind: "deck", name, cards} : null; }
    return null;
  }

  /* Files (text) -> what the preview offers */
  function plan(files, today){
    const groups = [], count = {pics: 0, sounds: 0}; let skipped = 0, notesCut = 0, done = 0;
    const csv = files.filter(f => /\.csv$/i.test(f.name)), md = files.filter(f => /\.(md|markdown)$/i.test(f.name));
    const names = new Set(csv.map(f => f.name));
    const dbDirs = new Set();
    csv.forEach(f => {
      if (!/_all\.csv$/i.test(f.name) && names.has(f.name.replace(/\.csv$/i, "_all.csv"))) return;
      const td = todoist(f.text, f.name, today);
      if (td) { if (td.tasks.length) groups.push({kind: "tasks", app: "todoist", name: td.name, items: td.tasks, steps: td.steps}); return; }
      const nt = notionTable(f.text, f.name, today);
      if (nt) {
        dbDirs.add((notionDir(f.name) ? notionDir(f.name) + "/" : "") + notionTitle(f.name));
        done += nt.done || 0;
        groups.push(nt.kind === "deck" ? {kind: "deck", app: "notion", name: nt.name, items: nt.cards} : {kind: "tasks", app: "notion", name: nt.name, items: nt.tasks});
      } else skipped++;
    });
    const pages = [];
    md.forEach(f => {
      const dir = notionDir(f.name);
      if ([...dbDirs].some(d => dir === d || dir.startsWith(d + "/"))) return;
      const title = notionTitle(f.name), pc = {pics: 0, sounds: 0};
      let text = mdText(f.text, pc);
      const firstLine = text.split("\n")[0].trim();
      if (firstLine !== title) text = title + "\n\n" + text;
      if (!text.slice(title.length).trim()) return;
      count.pics += pc.pics;
      if (text.length > NOTE_TEXT) { text = clip(text, NOTE_TEXT); notesCut++; }
      pages.push({title, text: text.trim(), dir});
    });
    if (pages.length) {
      const over = Math.max(0, pages.length - NOTE_CAP);
      groups.push({kind: "notes", app: "notion", name: "Pages", items: pages.slice(0, NOTE_CAP), over});
    }
    return {groups, skipped, pics: count.pics, notesCut, done};
  }

  // The course a file belongs to, when its name has a course's code or name in it
  function matchCourse(name, courses){
    const words = s => " " + (String(s || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(" ") + " ", flat = s => words(s).replace(/ /g, "");
    const n = words(name), nf = flat(name); if (!nf) return "";
    let best = "", len = 0;
    (courses || []).forEach(c => [c.code, c.name].forEach(x => {
      const w = words(x), f = flat(x);
      if (f.length >= 3 && (n.includes(w) || (/\d/.test(f) && /\p{L}/u.test(f) && nf.includes(f))) && f.length > len) { best = c.id; len = f.length; }
    }));
    return best;
  }

  // Already brought in before: a deck of the same name holding most of its cards, or most of its tasks (title and due date) or notes already there.
  // have: {decks: [{name, cards: [{front}]}], tasks: [{title, due}], notes: [{text}]}
  function already(g, have){
    const k = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim(), most = (list, has) => list.length > 0 && list.filter(has).length >= Math.ceil(list.length * 0.8);
    if (g.kind === "deck") return (have.decks || []).some(d => k(d.name) === k(g.name) && (fr => most(g.items, c => fr.has(k(c.front))))(new Set((d.cards || []).map(c => k(c.front)))));
    if (g.kind === "tasks") { const ts = new Set((have.tasks || []).map(t => k(t.title) + "|" + (t.due || ""))); return most(g.items, x => ts.has(k(x.title) + "|" + (x.due || ""))); }
    if (g.kind === "notes") { const ns = new Set((have.notes || []).map(n => k(n.text).slice(0, 300))); return most(g.items, p => ns.has(k(p.text).slice(0, 300))); }
    return false;
  }

  /* zstd: a plain frame of raw blocks (for tests; Anki's real files are unpacked by fzstd) */
  function zstdRaw(data){
    const parts = [new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x00, 0x58])], B = 131072;
    for (let i = 0; i < data.length || i === 0; i += B) {
      const c = data.subarray(i, i + B), last = i + B >= data.length ? 1 : 0, h = c.length * 8 + last;
      parts.push(new Uint8Array([h & 255, (h >> 8) & 255, (h >> 16) & 255]), c);
      if (!data.length) break;
    }
    const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; });
    return out;
  }
  const isZstd = b => b && b.length > 4 && b[0] === 0x28 && b[1] === 0xb5 && b[2] === 0x2f && b[3] === 0xfd;
  const isZip = b => b && b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5);
  const isSqlite = b => b && b.length > 16 && String.fromCharCode.apply(null, b.subarray(0, 15)) === "SQLite format 3";

  return {CARD_CAP, NOTE_CAP, sqlite, readAnki, isPlaceholder, htmlText, clozeCard, pbKind, pbInt, pbMedia, isIO, ioShapes, ioMasks, ioCard, svgShapes, ioeCard, imgSrc, picCard, nameBoxes, parseCSV, looseDate, todoist, notionTitle, notionDir, mdText, notionTable, plan, matchCourse, already, zstdRaw, isZstd, isZip, isSqlite, boxFor};
})();
/*IMPORTAPPS-END*/

  /* Reading the picked file */
  const FZSTD_URL = "vendor/fzstd-0.1.1.umd.js", FZSTD_SRI = "sha384-j11FJIL1HatEZOwEloCeZcNzDESMGs1ncTc2Kt0LgG0QpBU7lZHgyGU0Mif1OHeH";
  const ANKI_MAX = 300 * 1024 * 1024, NESTED_MAX = 300 * 1024 * 1024, TEXT_TOTAL = 80 * 1024 * 1024;
  let zstdReady = null;
  const loadZstd = () => zstdReady || (zstdReady = (window.fzstd ? Promise.resolve() : loadScript(FZSTD_URL, FZSTD_SRI)).then(() => { if (!window.fzstd) throw new Error("no fzstd"); }).catch(e => { zstdReady = null; throw e; }));
  async function unzstd(bytes){
    await loadZstd();
    const parts = []; let n = 0;
    const d = new window.fzstd.Decompress(chunk => { n += chunk.length; if (n > ANKI_MAX) throw new Error("too big"); parts.push(chunk); });
    d.push(bytes, true);
    const out = new Uint8Array(n); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; });
    return out;
  }
  const oops = msg => Object.assign(new Error(msg), {friendly: true});
  async function readAnkiFile(src){
    const files = await unzipBytes(src, n => /^collection\.anki(2|21|21b)$/.test(n), {max: ANKI_MAX});
    let db = null;
    const legacy = files["collection.anki21"] || files["collection.anki2"];
    if (legacy && IA.isSqlite(legacy)) { db = IA.sqlite(legacy); if (files["collection.anki21b"] && IA.isPlaceholder(db)) db = null; }
    if (!db && files["collection.anki21b"]) {
      let b = files["collection.anki21b"];
      if (IA.isZstd(b)) { try { b = await unzstd(b); } catch (e) { throw oops(tr("ia.err.zstd", "This Anki file needs a part of Studyboard that didn't load. Check your connection and try again, or in Anki turn on “Support older Anki versions” when you export.")); } }
      db = IA.sqlite(b);
    }
    if (!db) throw oops(tr("ia.err.anki", "That doesn't look like an Anki deck file. In Anki, choose File, then Export, and pick Anki Deck Package."));
    const a = IA.readAnki(db, {cap: IA.CARD_CAP});
    if (a.pictures) await readPictures(src, a);
    return a;
  }
  /* Image occlusion cards: their pictures and masks come from the package's media */
  const PIC_MAX = 40 * 1024 * 1024, PIC_SIDE = 2000;
  const picType = n => /\.png$/i.test(n) ? "image/png" : /\.gif$/i.test(n) ? "image/gif" : /\.webp$/i.test(n) ? "image/webp" : /\.svg$/i.test(n) ? "image/svg+xml" : /\.(jpe?g)$/i.test(n) ? "image/jpeg" : "";
  // A picture -> {w, h, blob}: a JPEG on white (as picture cards keep them), at most PIC_SIDE on its long side
  async function picFrom(bytes, name){
    const url = URL.createObjectURL(new Blob([bytes], {type: picType(name) || "image/png"}));
    try {
      const im = new Image(); im.src = url; await im.decode();
      const W = im.naturalWidth, H = im.naturalHeight; if (!(W > 0 && H > 0)) return null;
      const sc = Math.min(1, PIC_SIDE / Math.max(W, H)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(W * sc)); cv.height = Math.max(1, Math.round(H * sc));
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.88));
      return blob ? {w: W, h: H, blob} : null;
    } catch (e) { return null; } finally { URL.revokeObjectURL(url); }
  }
  async function readPictures(src, a){
    const cards = a.decks.flatMap(d => d.cards.filter(c => c.pic)), want = new Set();
    cards.forEach(c => [c.pic.media, c.pic.q, c.pic.o].forEach(n => { if (n) want.add(n); }));
    // the media list: JSON in older packages, zstd-packed protobuf in newer ones; files are named 0, 1, 2…
    let zipOf = {};
    try {
      let m = (await unzipBytes(src, n => n === "media", {max: 64 * 1024 * 1024})).media;
      if (m && IA.isZstd(m)) m = await unzstd(m);
      if (m && m.length) {
        const t = m[0] === 0x7b ? new TextDecoder().decode(m) : "";
        if (t) Object.entries(JSON.parse(t)).forEach(([k, v]) => { zipOf[v] = k; });
        else IA.pbMedia(m).forEach(e => { zipOf[e.name] = e.zip; });
      }
    } catch (e) { zipOf = {}; }
    const byZip = {}; want.forEach(n => { const z = zipOf[n] != null ? zipOf[n] : zipOf[(() => { try { return decodeURIComponent(n); } catch (x) { return n; } })()]; if (z != null) byZip[z] = n; });
    let files = {};
    try { files = Object.keys(byZip).length ? await unzipBytes(src, n => n in byZip, {max: PIC_MAX}) : {}; } catch (e) { files = {}; }
    const media = {}, blobs = {};
    for (const [z, b0] of Object.entries(files)) {
      const name = byZip[z]; let b = b0;
      try { if (IA.isZstd(b)) b = await unzstd(b); } catch (e) { continue; }
      if (cards.some(c => c.pic.q === name || c.pic.o === name)) media[name] = new TextDecoder().decode(b);
      else if (cards.some(c => c.pic.media === name)) { const p = await picFrom(b, name); if (p) { media[name] = {w: p.w, h: p.h}; blobs[name] = p.blob; } }
    }
    let lost = 0;
    a.decks.forEach(d => {
      d.cards = d.cards.filter(c => {
        if (!c.pic) return true;
        const img = blobs[c.pic.media] ? IA.picCard(c.pic, media) : null;
        if (!img) { lost++; return false; }
        c.img = img; return true;
      });
      IA.nameBoxes(d.cards);
      d.learned = d.cards.filter(c => c.seen > 0).length;
    });
    a.decks = a.decks.filter(d => d.cards.length);
    a.total = a.decks.reduce((s, d) => s + d.cards.length, 0); a.learned = a.decks.reduce((s, d) => s + d.learned, 0);
    a.pictures -= lost; a.picsLost = lost; a.media = blobs;
  }
  // Every CSV and Markdown file in a ZIP, and in a ZIP inside it (Notion does that), as [{name
  async function zipTexts(src, depth, out, budget){
    const files = await unzipBytes(src, n => /\.(csv|md|markdown|zip)$/i.test(n) && !/(^|\/)__MACOSX\//.test(n), {max: NESTED_MAX, entries: 60000});
    const dec = new TextDecoder();
    for (const name of Object.keys(files)) {
      const b = files[name];
      if (/\.zip$/i.test(name)) { if (depth < 2 && IA.isZip(b)) await zipTexts(b, depth + 1, out, budget); continue; }
      if (b.length > ZIP_MAX_OUT || (budget.left -= b.length) < 0) continue;
      out.push({name, text: dec.decode(b)});
    }
    return out;
  }
  async function readFile(file){
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer()), today = todayISO();
    if (/\.(apkg|colpkg)$/i.test(file.name) || (IA.isZip(head) && /\.anki/i.test(file.name))) return {app: "anki", anki: await readAnkiFile(file)};
    if (IA.isZip(head)) {
      const names = []; await unzipBytes(file, n => { names.push(n); return false; }, {entries: 60000});
      if (names.some(n => /^collection\.anki(2|21|21b)$/.test(n))) return {app: "anki", anki: await readAnkiFile(file)};
      const texts = await zipTexts(file, 0, [], {left: TEXT_TOTAL});
      return {app: "files", plan: IA.plan(texts, today)};
    }
    if (file.size > ZIP_MAX_OUT) throw oops(tr("ia.err.big", "That file is too big to read here."));
    if (/\.(csv|md|markdown|txt)$/i.test(file.name)) return {app: "files", plan: IA.plan([{name: file.name.replace(/\.txt$/i, ".md"), text: await file.text()}], today)};
    throw oops(tr("ia.err.type", "Studyboard can read Anki files (.apkg, .colpkg), Todoist CSV or backup files, and Notion exports (.zip). Choose one of those."));
  }

  /* The sheets */
  let PV = null;
  const n0 = n => trn("ia.n", n, "{n}|{n}");
  const picsW = n => trn("ia.pics", n, "{n} picture card|{n} picture cards");
  const cardsW = n => trn("ia.cards", n, "{n} card|{n} cards"), decksW = n => trn("ia.decks", n, "{n} deck|{n} decks"), tasksW = n => trn("ia.tasks", n, "{n} task|{n} tasks"), notesW = n => trn("ia.notes", n, "{n} note|{n} notes");
  const APPS = () => [
    ["anki", "Anki", tr("ia.how.anki", "In Anki, choose File, then Export. Pick Anki Deck Package (.apkg) or Collection Package (.colpkg), keep Include Scheduling Information on, then choose the file here.")],
    ["quizlet", "Quizlet", tr("ia.how.quizlet", "In Quizlet, open the set, choose the three dots, then Export. Copy the text, then use Paste Cards here.")],
    ["knowt", "Knowt", tr("ia.how.knowt", "In Knowt, open the set, choose the three dots, then Export. Copy the text, then use Paste Cards here. A CSV file with term and definition columns can be chosen here too.")],
    ["todoist", "Todoist", tr("ia.how.todoist", "In Todoist, open a project, choose the three dots, then Export as CSV. Or download a backup ZIP from Settings, then Backups.")],
    ...(window.SBONENOTE ? [["onenote", "OneNote", tr("ia.how.onenote", "Connect OneNote and link a section to a course. Its pages come in as notes and stay up to date.")]] : []),
    ["notion", "Notion", tr("ia.how.notion", "In Notion, open the page, choose the three dots, then Export. Pick Markdown & CSV, include subpages, then choose the ZIP file here.")],
  ];
  // A file being read, or read and waiting in the preview, is set aside when you tap away and comes back here; Cancel or Import clears it
  // (OneNote is the only app with its icon, so it sits in the title's line like the emoji in Settings rows: as a column of
  // its own it pushed OneNote's name and steps further right than every other app's)
  const IKEY = "import-apps";
  let IJ = null;
  function open(){
    if (sheetResume(IKEY)) return;
    PV = null;
    openSheet(`<div class="sheet ia-sheet">${head(tr("ia.title", "Import from Another App"))}
      <div class="sheet-body">
        <p class="mini" style="margin:0 0 6px">${esc(tr("ia.intro", "Bring in your flashcards, tasks and notes. Files are read on this device and nothing is uploaded."))}</p>
        <div class="menu-list ia-apps">${APPS().map(([id, name, how]) => `<button type="button" data-act="${PASTE[id] ? "ia-paste" : id === "onenote" ? "on-open" : "ia-pick"}" data-id="${id}"><span>${id === "onenote" && window.SBONENOTE ? SBONENOTE.icon(18, "ia-ms") : ""}${esc(name)}<span class="sub">${esc(how)}</span></span></button>`).join("")}</div>
        <div class="ia-drop" id="iaDrop"><span>${esc(tr("ia.drop", "Drop an .apkg, .colpkg, .csv or .zip file here, or"))}</span> <button type="button" class="btn small" data-act="ia-pick">${esc(tr("ia.choose", "Choose a File"))}</button></div>
        <input type="file" id="iaFile" hidden>
        <p class="status-msg" id="iaMsg" aria-live="polite" style="margin:8px 0 0"></p>
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">${esc(tr("ia.cancel", "Cancel"))}</button></div></div>`);
    const inp = $("#iaFile"), drop = $("#iaDrop"), body = dlg.querySelector(".ia-sheet");
    const job = IJ = {reading: false, dropped: false, el: body};
    sheetKeep(IKEY, {name: tr("ia.title", "Import from Another App"), dirty: () => false, busy: () => job.reading, drop: () => { job.dropped = true; }});
    inp.addEventListener("change", () => { const f = inp.files && inp.files[0]; inp.value = ""; if (f) take(f); });
    body.addEventListener("dragover", e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files")) { e.preventDefault(); e.stopPropagation(); drop.classList.add("drop-on"); } });
    body.addEventListener("dragleave", e => { if (!body.contains(e.relatedTarget)) drop.classList.remove("drop-on"); });
    body.addEventListener("drop", e => { e.preventDefault(); e.stopPropagation(); drop.classList.remove("drop-on"); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) take(f); });
  }
  async function take(file){
    const job = IJ, el = (job && job.el) || dlg.querySelector(".ia-sheet"), msg = el.querySelector("#iaMsg"), say = t => { if (msg) msg.textContent = t; };
    say(tr("ia.reading", "Reading {name}…", {name: file.name}));
    el.querySelectorAll("button").forEach(b => { if (b.dataset.act !== "close") b.disabled = true; });
    if (job) job.reading = true;
    let r;
    try { r = await readFile(file); }
    catch (e) {
      console.warn("import", e);
      if (job) { job.reading = false; if (job.dropped) return; }
      el.querySelectorAll("button").forEach(b => { b.disabled = false; });
      say(e && e.friendly ? e.message : e && e.code === "big" ? e.message : tr("ia.err.read", "Studyboard couldn't read that file. Check that it's an export from Anki, Todoist or Notion and try again."));
      if (sheetKept(IKEY)) toast(tr("ia.err.away", "Studyboard couldn't read that file. Open Import from Another App again to see why."), null, {label: tr("ia.open", "Open"), fn: () => sheetResume(IKEY)}, {error: true});
      return;
    }
    if (job) { job.reading = false; if (job.dropped) return; }
    // shown now if its sheet is open, or from a toast when it was set aside
    sheetReady(IKEY, () => preview(r, file.name), tr("ia.ready", "{name} is ready to import", {name: file.name}));
  }
  function preview(r, fileName){
    const courses = coursesArr().map(c => ({id: c.id, name: c.name, code: c.code}));
    const groups = [], warn = [];
    let head1 = "", app = r.app;
    if (r.app === "anki") {
      const a = r.anki;
      a.decks.forEach(d => groups.push({kind: "deck", name: d.name, items: d.cards, on: true, courseId: matchCourseFor(d.path, courses) || scriptCourse(d.cards, courses)}));
      head1 = a.total ? tr("ia.sum.anki", "Found {decks}, {cards}", {decks: decksW(a.decks.length), cards: cardsW(a.total)}) + (a.pictures ? tr("ia.sum.pics", ", including {pics}", {pics: picsW(a.pictures)}) : "") + (a.learned ? " " + tr("ia.sum.learned", "({n} already learned, history kept)", {n: n0(a.learned)}) : "") + "." : tr("ia.sum.none", "That file has no cards to bring in.");
      if (a.capped) warn.push(tr("ia.w.cap", "This file has {found} cards. Studyboard brings in the first {cap} at once.", {found: n0(a.found), cap: n0(a.total)}));
      if (a.pics) warn.push(trn("ia.w.pics", a.pics, "{n} picture wasn't brought in.|{n} pictures weren't brought in."));
      if (a.sounds) warn.push(trn("ia.w.sounds", a.sounds, "{n} sound wasn't brought in.|{n} sounds weren't brought in."));
      if (a.picsLost) warn.push(trn("ia.w.picLost", a.picsLost, "{n} image occlusion card's picture wasn't in the file, so it was left out.|{n} image occlusion cards' pictures weren't in the file, so they were left out."));
      if (a.pictures) warn.push(window.SBPRO && SBPRO.locked && SBPRO.locked() ? tr("ia.w.picsFree", "Image occlusion notes come in as Picture Cards, with their masks and history. You can study them and edit their boxes now; Diagram Practice is part of Studyboard Pro.") : tr("ia.w.picsIn", "Image occlusion notes come in as Picture Cards, with their masks and history."));
      if (a.suspended) warn.push(trn("ia.w.susp", a.suspended, "{n} card you suspended in Anki comes in suspended: kept, but out of reviews until you unsuspend it.|{n} cards you suspended in Anki come in suspended: kept, but out of reviews until you unsuspend them."));
      if (a.skipped) warn.push(trn("ia.w.skip", a.skipped, "{n} card had nothing but pictures or sound on one side and was left out.|{n} cards had nothing but pictures or sound on one side and were left out."));
    } else {
      const p = r.plan;
      p.groups.forEach(g => groups.push(Object.assign({}, g, {on: true, courseId: g.kind === "notes" ? "" : matchCourseFor(g.name + " " + fileName, courses)})));
      app = groups.some(g => g.app === "todoist") && !groups.some(g => g.app === "notion") ? "todoist" : groups.some(g => g.app === "notion") ? "notion" : "files";
      const nd = groups.filter(g => g.kind === "deck"), nt = groups.filter(g => g.kind === "tasks"), nn = groups.filter(g => g.kind === "notes");
      const bits = [];
      if (nt.length) bits.push(tasksW(nt.reduce((a, g) => a + g.items.length, 0)));
      if (nd.length) bits.push(tr("ia.bit.deck", "{cards} in {decks}", {cards: cardsW(nd.reduce((a, g) => a + g.items.length, 0)), decks: decksW(nd.length)}));
      if (nn.length) bits.push(notesW(nn.reduce((a, g) => a + g.items.length, 0)));
      head1 = bits.length ? tr("ia.sum.found", "Found {what}.", {what: bits.join(", ")}) : tr("ia.sum.nothing", "Nothing in that file could be brought in. Studyboard reads Todoist CSV files and Notion's Markdown & CSV export.");
      const steps = nt.reduce((a, g) => a + (g.steps || 0), 0);
      if (steps) warn.push(trn("ia.w.steps", steps, "{n} sub-task becomes a checklist step.|{n} sub-tasks become checklist steps."));
      if (p.done) warn.push(trn("ia.w.done", p.done, "{n} finished task was left out.|{n} finished tasks were left out."));
      if (p.pics) warn.push(trn("ia.w.pics", p.pics, "{n} picture wasn't brought in.|{n} pictures weren't brought in."));
      if (p.notesCut) warn.push(trn("ia.w.cut", p.notesCut, "{n} long page was shortened to fit a note.|{n} long pages were shortened to fit a note."));
      nn.forEach(g => { if (g.over) warn.push(tr("ia.w.notecap", "Only the first {n} pages are brought in at once.", {n: n0(IA.NOTE_CAP)})); });
      if (p.skipped) warn.push(trn("ia.w.tables", p.skipped, "{n} table wasn't tasks or flashcards and was left out.|{n} tables weren't tasks or flashcards and were left out."));
    }
    // the same file brought in twice: what's already here starts unticked
    const have = {decks: Object.values(state.decks || {}), tasks: allTasks(), notes: Object.values(state.notes || {})};
    groups.forEach(g => { if (IA.already(g, have)) { g.on = false; g.dup = true; } });
    PV = {app, groups, media: (r.anki && r.anki.media) || {}};
    const title = {anki: tr("ia.t.anki", "Import From Anki"), todoist: tr("ia.t.todoist", "Import From Todoist"), notion: tr("ia.t.notion", "Import From Notion")}[app] || tr("ia.t.file", "Import");
    const kindW = g => g.kind === "deck" ? cardsW(g.items.length) + (g.items.some(c => c.pic) ? " · " + picsW(g.items.filter(c => c.pic).length) : "") + (g.items.some(c => c.seen > 0) ? " · " + tr("ia.learnedN", "{n} learned", {n: n0(g.items.filter(c => c.seen > 0).length)}) : "") : g.kind === "tasks" ? tasksW(g.items.length) : notesW(g.items.length);
    const opts = sel => `<option value="">${esc(tr("ia.nocourse", "No course"))}</option>` + coursesArr().map(c => `<option value="${esc(c.id)}"${c.id === sel ? " selected" : ""}>${esc(courseLabel(c))}</option>`).join("");
    const row = (g, i) => `<div class="ia-row">
        <label class="ia-on"><input type="checkbox" data-ia-on="${i}" ${g.on ? "checked" : ""}><span><b>${esc(g.kind === "notes" ? tr("ia.pages", "Pages as notes") : g.name)}</b><span class="sub">${esc((g.kind === "deck" ? tr("ia.k.deck", "Deck") : g.kind === "tasks" ? tr("ia.k.tasks", "Tasks") : tr("ia.k.notes", "Notes")) + " · " + kindW(g) + (g.dup ? " · " + tr("ia.dup", "Already imported") : ""))}</span></span></label>
        ${coursesArr().length ? `<select data-ia-course="${i}" aria-label="${esc(tr("ia.courseFor", "Course for {name}", {name: g.name}))}">${opts(g.courseId)}</select>` : ""}
      </div>`;
    openSheet(`<div class="sheet ia-sheet">${head(title)}
      <div class="sheet-body">
        <p style="margin:0 0 4px;font-weight:600" id="iaSum">${esc(head1)}</p>
        ${warn.map(w => `<p class="mini" style="margin:2px 0">${esc(w)}</p>`).join("")}
        ${groups.length ? `<div class="ia-list">${groups.map(row).join("")}</div>` : ""}
        ${groups.length ? `<p class="mini" style="margin:8px 0 0">${esc(tr("ia.undo", "Everything comes in as one change, so one Undo takes it all back out."))}</p>` : ""}
        <p class="status-msg" id="iaMsg" aria-live="polite" style="margin:6px 0 0"></p>
      </div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="ia-open">${esc(tr("ia.back", "Back"))}</button><span class="spacer"></span><button type="button" class="btn" data-act="close">${esc(tr("ia.cancel", "Cancel"))}</button>${groups.length ? `<button type="button" class="btn primary" data-act="ia-go" id="iaGo"${groups.some(g => g.on) ? "" : " disabled"}>${esc(tr("ia.import", "Import"))}</button>` : ""}</div></div>`);
    const mine = PV;
    sheetKeep(IKEY, {name: title, dirty: () => mine.groups.length > 0, resume: () => { PV = mine; }});
    dlg.querySelectorAll("[data-ia-on]").forEach(cb => cb.addEventListener("change", () => { PV.groups[+cb.dataset.iaOn].on = cb.checked; const g = $("#iaGo"); if (g) g.disabled = !PV.groups.some(x => x.on); }));

    dlg.querySelectorAll("[data-ia-course]").forEach(s => s.addEventListener("change", () => { PV.groups[+s.dataset.iaCourse].courseId = s.value; }));
  }
  const matchCourseFor = (name, courses) => IA.matchCourse(name, courses);
  // An imported task's type: its Type column (Notion), else what its title says ("Midterm", "Problem Set", "Read ch. 4"), else Other.
  // An exam then gets Exam Mode and Exam Prep, a reading its pace
  const TYPE_SYN = [[/^(assignment|homework|hw|problem set|pset|worksheet|paper|essay|discussion|response|writing)s?$/i, "Assignment"], [/^(exam|test|midterm|final|final exam)s?$/i, "Exam"], [/^quiz(zes)?$/i, "Quiz"],
    [/^(reading|readings|read)$/i, "Reading"], [/^(project|presentation|group project)s?$/i, "Project"], [/^(lab|lab report)s?$/i, "Lab"], [/^(study|review)$/i, "Study"]];
  function typeFor(x){
    const k = String(x.kind || "").trim(), hit = k && TYPE_SYN.find(([re]) => re.test(k));
    if (hit) return hit[1];
    const g = window.SBCAPTURE && SBCAPTURE.core.guessType ? SBCAPTURE.core.guessType((k ? k + " " : "") + String(x.title || "")) : "";
    return g && g !== "Study" ? g : "Other";
  }
  // A language deck named after its textbook ("Genki II Vocab"): its cards' script points to the one language course that teaches it
  const SCRIPTS = [[/[\u3040-\u30ff]/, /japan/i], [/[\uac00-\ud7af]/, /korea/i], [/[\u0400-\u04ff]/, /russia/i], [/[\u0600-\u06ff]/, /arabic/i], [/[\u0370-\u03ff]/, /greek/i], [/[\u0590-\u05ff]/, /hebrew/i], [/[\u4e00-\u9fff]/, /chinese|mandarin|cantonese/i]];
  function scriptCourse(cards, courses){
    const sample = (cards || []).slice(0, 40).map(c => (c.front || "") + " " + (c.back || "")).join(" ");
    for (const [re, name] of SCRIPTS) {
      if (!re.test(sample)) continue;
      const hit = (courses || []).filter(c => name.test((c.name || "") + " " + (c.code || "")));
      return hit.length === 1 ? hit[0].id : "";
    }
    return "";
  }

  // Pictures of image occlusion cards go where picture cards keep theirs (your account's storage, or this device)
  async function storePictures(pv){
    const cards = pv.groups.filter(g => g.on && g.kind === "deck").flatMap(g => g.items.filter(c => c.pic && !c.img.k));
    if (!cards.length) return;
    const keys = {}, sets = {}, store = window.SBPRO && SBPRO.storeImage;
    for (const c of cards) {
      const n = c.pic.media, b = pv.media[n];
      if (!(n in keys)) { keys[n] = ""; if (b && store) { try { keys[n] = await store(b, n.replace(/\.[a-z0-9]{2,5}$/i, "") + ".jpg"); } catch (e) { keys[n] = ""; } } }
      if (!sets[c.pic.set]) sets[c.pic.set] = uid();
      if (keys[n]) c.img = Object.assign({k: keys[n]}, c.img, {s: sets[c.pic.set]});
    }
  }
  // The whole import as one applyChanges
  async function commit(){
    if (!PV || PV.saving) return;
    if (PV.groups.some(g => g.on && g.kind === "deck" && g.items.some(c => c.pic && !c.img.k))) {
      const pv = PV, go = $("#iaGo"), m = $("#iaMsg"); pv.saving = true; if (go) go.disabled = true; if (m) m.textContent = tr("ia.savingPics", "Saving the pictures…");
      try { await storePictures(pv); } finally { pv.saving = false; if (go) go.disabled = false; }
      if (PV !== pv) return;
    }
    const now = Date.now(), changes = [], made = {deck: 0, card: 0, task: 0, note: 0, dup: 0}, ids = new Set();
    const courses = coursesArr(), taskKey = (title, due) => String(title || "").toLowerCase().replace(/\s+/g, " ").trim() + "|" + (due || "");
    const haveTask = new Set(tasksArr().map(t => taskKey(t.title, t.due)));
    const fresh = () => { let id; do id = uid(); while (ids.has(id)); ids.add(id); return id; };
    let firstDeck = "";
    PV.groups.filter(g => g.on).forEach((g, gi) => {
      if (g.kind === "deck") {
        // a picture card whose picture couldn't be kept is left out; the rest drop what was only needed to read them
        const items = g.items.filter(c => !c.pic || c.img.k).map(c => { const o = Object.assign({id: fresh()}, c); delete o.pic; return o; });
        if (!items.length) return;
        const d = normDeck({id: fresh(), created: now + gi, updated: now, name: g.name, courseId: g.courseId || "", cards: items});
        changes.push({kind: "deck", id: d.id, after: d}); made.deck++; made.card += d.cards.length; if (!firstDeck) firstDeck = d.id;
      } else if (g.kind === "tasks") {
        g.items.forEach((x, i) => {
          // the same task (title and due date) already here, from an earlier import of a fresher backup: left as it is
          if (haveTask.has(taskKey(x.title, x.due))) { made.dup++; return; }
          haveTask.add(taskKey(x.title, x.due));
          const courseId = (x.course && matchCourseFor(x.course, courses)) || (x.labels && x.labels.length && matchCourseFor(x.labels.join(" "), courses)) || g.courseId || "";
          const t = newTask({title: x.title, courseId, type: typeFor(x), due: x.due || "", start: x.start || "", time: x.due ? x.time || "" : "", priority: x.priority || "med", notes: clipNotes(x.notes),
            checklist: (x.checklist || []).map(s => ({id: fresh(), text: s, done: false})), weight: x.weight || null});
          t.order += i; t.id = fresh();
          changes.push({kind: "task", id: t.id, after: t}); made.task++;
          // a repeating Todoist task comes in as a series, the way "every friday" typed in quick add does
          const rule = x.repeat && t.due && window.SBCAPTURE ? (SBCAPTURE.core.readRepeat(x.repeat, todayISO()) || {}).rule : null;
          if (rule && typeof ruleCopies === "function") { t.seriesId = uid(); const r = ruleCopies(t, rule); r.copies.forEach(c => { changes.push(c); made.task++; }); }
        });
      } else if (g.kind === "notes") {
        const live = notesArr().filter(n => !n.archived && !noteBoardOf(n));
        const top = live.reduce((m, n) => Math.max(m, (n.y || 0) + 280), 40);
        let z = notesArr().reduce((m, n) => Math.max(m, n.z || 0), 0);
        g.items.forEach((p, i) => {
          // a page nested under a course's page ("PSYC 301 Research Methods/Lecture 2") belongs to that course
          const courseId = g.courseId || (p.dir && matchCourseFor(p.dir, courses)) || "";
          const n = normNote({id: fresh(), text: p.text, color: "yellow", x: 40 + (i % 4) * (NOTE_W() + 24), y: top + Math.floor(i / 4) * 300, z: ++z, rot: 0, courseId, board: "", created: now + i});
          changes.push({kind: "note", id: n.id, after: n}); made.note++;
        });
      }
    });
    if (!changes.length) return;
    try {
      const have = (localStorage.getItem(LS2) || "").length, adding = JSON.stringify(changes.map(c => c.after)).length;
      if (!spillOk() && have + adding > 4.6e6) { const m = $("#iaMsg"); if (m) m.textContent = tr("ia.err.space", "That's more than Studyboard can keep on this device at once. Untick a few decks and import the rest afterwards."); return; }
    } catch (e) { }
    const what = [made.deck ? decksW(made.deck) + " (" + cardsW(made.card) + ")" : "", made.task ? tasksW(made.task) : "", made.note ? notesW(made.note) : ""].filter(Boolean).join(", ")
      + (made.dup ? trn("ia.dupTasks", made.dup, " ({n} task was already here and was left as it is)| ({n} tasks were already here and were left as they are)") : "");
    dlg.close();
    const tab = made.deck ? "flashcards" : made.task ? "board" : "notes";
    ui.tab = tab; if (tab === "flashcards") { ui.fc = null; ui.deckId = made.deck === 1 ? firstDeck : null; }
    if (tab === "notes") ui.noteBoard = "";
    applyChanges(changes, tr("ia.done", "Imported {what}", {what}));
    PV = null;
    window.scrollTo(0, 0);
  }
  const clipNotes = s => { s = String(s || ""); return s.length > 5000 ? s.slice(0, 4999) + "…" : s; };

  // Quizlet and Knowt sets come in as copied text, through Paste Cards
  const PASTE = {
    quizlet: () => [tr("ia.qz.name", "Quizlet Set"), tr("ia.qz.made", "Made a new deck for your Quizlet set. Rename it with Edit Deck.")],
    knowt: () => [tr("ia.kn.name", "Knowt Set"), tr("ia.kn.made", "Made a new deck for your Knowt set. Rename it with Edit Deck.")],
  };
  function pasteSet(app){
    const cur = ui.deckId && state.decks[ui.deckId];
    if (cur) { bulkSheet(cur); return; }
    const [name, made] = (PASTE[app] || PASTE.quizlet)();
    const d = normDeck({id: uid(), created: Date.now(), name, courseId: ui.filter && ui.filter !== "all" ? ui.filter : ""});
    ui.tab = "flashcards"; ui.fc = null; ui.deckId = d.id;
    saveDeck(d, made);
    bulkSheet(state.decks[d.id]);
  }

  const css = document.createElement("style");
  css.textContent = `.ia-apps button .sub{white-space:normal}
.ia-apps .ia-ms{margin-right:10px;align-self:center}
.ia-drop{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin-top:12px;padding:16px 12px;border:2px dashed var(--line);border-radius:14px;color:var(--muted);text-align:center;font-size:.9rem}
.ia-list{display:flex;flex-direction:column;margin-top:10px;border-top:1px solid var(--line)}
.ia-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 2px;border-bottom:1px solid var(--line)}
.ia-on{display:flex;align-items:flex-start;gap:10px;flex:1 1 200px;min-width:0;cursor:pointer}
.ia-on input{margin-top:3px;flex:none}
.ia-on b{display:block;overflow-wrap:anywhere}
.ia-on .sub{display:block;color:var(--muted);font-size:.85rem}
.ia-row select{flex:0 1 180px;min-width:0;max-width:100%}
@media (max-width:480px){.ia-row select{flex:1 1 100%}}`;
  document.head.appendChild(css);

  hook("act", (a, el) => {
    if (a === "ia-open") { open(); return true; }
    if (a === "ia-pick") { const i = $("#iaFile"); if (i) i.click(); else open(); return true; }
    if (a === "ia-paste" || a === "ia-quizlet") { pasteSet(a === "ia-quizlet" ? "quizlet" : el && el.dataset.id); return true; }
    if (a === "ia-go") { commit(); return true; }
    return false;
  });
  window.SBIMPORT = {open, readFile, preview: () => PV, IA, state: () => state};
})();

