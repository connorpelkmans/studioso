/* ===== module: 99-exam-sheet.js ===== */
/* Last Look (SBLOOK, Studyboard Pro; free on the exam the free Exam Day Forecast is used on): for one exam, "the N things most likely
   to cost you marks", built only from the student's own data: the cards they keep missing in the decks linked to the exam's topics
   (Weak Spots), the questions they missed in a Mock Exam or Quick Check (the exam's practice pool), and the formulas and definitions
   in the linked decks and notes. Shaky and unchecked topics first, grouped by topic, at most 20, each with its question and answer.
   On screen it's a list, or one at a time (Step Through: Show Answer, then Got It or Still Shaky, by tap, key or swipe); the day's
   answers re-order the list (studyboard:look). It prints through Print and PDF (its "Last Look" layout, the path the Formula and
   Diagram Sheet it replaces used). It opens from the exam's final recap sessions (SBPREP.launchOf), a row in the Prep Plan from 2 days
   before the exam, and a card at the top of Today's Plan on the day. Nothing is saved but the day's Got It / Still Shaky marks.
   The pure parts are unit tested: finding formulas and definitions (EXAMSHEET, tests/exam-sheet.test.js) and choosing and ordering
   the items (LASTLOOK, tests/last-look.test.js). */
(() => {
/*EXAMSHEET-START*/
const EXAMSHEET = (() => {
  const str = v => String(v == null ? "" : v);
  const flat = s => str(s).replace(/ /g, " ").replace(/[ \t]+/g, " ").trim();
  const h = s => str(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
  const BULLET = /^\s*(?:[-*•▪●‣◦·–—>]|\d{1,3}[.)]|[a-z][.)]|\[[ xX]\])\s+(?=\S)/;
  const unMd = s => flat(str(s).replace(BULLET, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/^#{1,6}\s+/, ""));

  /* formulas */
  const TEX_DELIM = /\$[^$\n]{1,200}\$|\\\(.{1,200}?\\\)|\\\[.{1,200}?\\\]/;
  const TEX_CMD = /\\(?:d?frac|sqrt|sum|int|oint|prod|lim|alpha|beta|gamma|delta|Delta|theta|lambda|mu|pi|sigma|Sigma|omega|Omega|rho|phi|epsilon|varepsilon|eta|tau|cdot|times|div|pm|mp|leq?|geq?|neq|approx|propto|infty|partial|nabla|vec|hat|bar|overline|log|ln|sin|cos|tan|exp|rightarrow|Rightarrow|to|left|right|mathrm|text)(?![A-Za-z])/;
  const DATEISH = /\b\d{1,2}:\d{2}\b|\b\d{1,2}\s*(?:am|pm)\b|\b(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d/i;
  const FN = new Set("sin cos tan sec csc cot log ln exp sqrt lim max min mod abs det arcsin arccos arctan sinh cosh tanh".split(" "));
  const OPS = /[+*/^×·÷√∑∫∆ΔΣΩΦΨΓΛΘΠ²³⁴⁻¹½¼πθλμσωρφεη∞∂∇−±_]|\s-\s|\(\s*[A-Za-z0-9]/;
  const CHEM = /(?:[A-Z][a-z]?\d*){1,6}\s*(?:\+\s*(?:\d*(?:[A-Z][a-z]?\d*){1,6})\s*)*(?:→|->|⇌|<->)\s*\d*(?:[A-Z][a-z]?\d*){1,6}/;
  const longWords = s => str(s).split(/[^A-Za-z]+/).filter(w => w.length >= 4 && !FN.has(w.toLowerCase()));
  const wordsIn = s => str(s).split(/[^A-Za-z']+/).filter(w => w.replace(/'/g, "").length >= 2);
  // One line is a formula: LaTeX, a short equation with math on its right, or a chemical equation. Ordinary sentences with "=" are not.
  function isFormula(s){
    s = flat(s); if (!s || s.length > 160 || /https?:|www\./i.test(s)) return false;
    if (TEX_DELIM.test(s) || TEX_CMD.test(s)) return true;
    if (CHEM.test(s) && /\d|\+/.test(s) && longWords(s).length <= 2) return true;
    const m = /^(.{1,48}?)\s*(=|≈|≤|≥|≠|∝)\s*(.+)$/.exec(s); if (!m) return false;
    const lhs = m[1].trim(), rhs = m[3].trim();
    if (!lhs || !rhs || /^[=>]/.test(rhs) || /[<>!]$/.test(lhs)) return false;
    if (wordsIn(lhs).length > 4 || DATEISH.test(s)) return false;
    const lw = longWords(rhs);
    if (lw.length > 3 || (/[.!?]$/.test(rhs) && lw.length >= 2)) return false;
    if (/^[\d.,\s%$€£]+$/.test(rhs)) return false;
    if (/=/.test(rhs) && !/[A-Za-zα-ω]/.test(rhs.replace(/\b[A-Za-z]{1,3}\s*$/, ""))) return false;
    const compact = /^[A-Za-zα-ωΑ-Ω]{1,3}[²³]?$/.test(rhs) && /^[A-Za-zα-ωΑ-ΩΔ]/.test(lhs) && lhs.replace(/\s/g, "").length <= 4;
    return OPS.test(rhs) || compact;
  }
  const LEAD = /^(?:what\s+is\s+(?:the\s+)?(?:formula|equation|expression)\s+(?:for|of)\s+|(?:the\s+)?(?:formula|equation)\s+(?:for|of)\s+|formula:\s*|equation:\s*)/i;
  const tidyLabel = s => flat(str(s).replace(LEAD, "").replace(/[?:.\s]+$/, "")).slice(0, 90);
  // A formula in a piece of text (a card side or a note line): {expr, label}
  function formulaIn(text){
    const lines = str(text).split(/\r?\n/).map(unMd).filter(Boolean);
    for (const l of lines) {
      const m = /^([^:=$\\]{2,60}?)(?::\s+|\s+[–—]\s+)(.+)$/.exec(l);
      if (m && LABEL.test(flat(m[1]))) continue;
      if (m && isFormula(m[2]) && !isFormula(m[1])) return {expr: flat(m[2]), label: tidyLabel(m[1])};
      if (isFormula(l)) return {expr: l, label: ""};
    }
    return null;
  }
  const exprKey = e => flat(e).replace(/^\$+|\$+$/g, "").replace(/\\[()[\]]/g, "").replace(/\\[,;!]/g, "").replace(/[\s{}]/g, "").replace(/[.;,]+$/, "").replace(/−/g, "-").replace(/\*\*/g, "^").replace(/[·*×]/g, "").replace(/²/g, "^2").replace(/³/g, "^3");

  /* LaTeX-ish to readable HTML (the app has no math renderer) */
  const SYM = {alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", epsilon: "ε", varepsilon: "ε", eta: "η", theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ", sigma: "σ", Sigma: "Σ", tau: "τ", phi: "φ", omega: "ω", Omega: "Ω",
    cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", approx: "≈", propto: "∝", infty: "∞", partial: "∂", nabla: "∇", rightarrow: "→", Rightarrow: "⇒", to: "→", sum: "∑", int: "∫", oint: "∮", prod: "∏",
    sin: "sin", cos: "cos", tan: "tan", log: "log", ln: "ln", exp: "exp", lim: "lim", left: "", right: ""};
  function pretty(expr){
    let s = flat(expr).replace(/^\$\$?|\$\$?$/g, "").replace(/\$/g, "").replace(/\\\(|\\\)|\\\[|\\\]/g, "");
    s = s.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, "$1").replace(/\\[,;!:]/g, " ").replace(/\\ /g, " ");
    for (let i = 0; i < 3; i++) s = s.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, a, b) => `${/^\w+$/.test(a) ? a : "(" + a + ")"}/${/^\w+$/.test(b) ? b : "(" + b + ")"}`);
    s = s.replace(/\\sqrt\{([^{}]*)\}/g, "√($1)").replace(/\\sqrt\s*(\w)/g, "√$1");
    s = s.replace(/\\vec\{([^{}]*)\}/g, "$1⃗").replace(/\\(?:bar|overline)\{([^{}]*)\}/g, "$1̄").replace(/\\hat\{([^{}]*)\}/g, "$1̂");
    s = s.replace(/\\([A-Za-z]+)/g, (m, w) => SYM[w] != null ? SYM[w] : w);
    // escape, then raise and lower
    let o = h(s);
    o = o.replace(/\^\{([^{}]{1,16})\}/g, "<sup>$1</sup>").replace(/\^(-?[A-Za-z0-9α-ω]+)/g, "<sup>$1</sup>").replace(/\*\*(-?[A-Za-z0-9]+)/g, "<sup>$1</sup>");
    o = o.replace(/_\{([^{}]{1,16})\}/g, "<sub>$1</sub>").replace(/_([A-Za-z0-9α-ω]{1,3})/g, "<sub>$1</sub>");
    return o.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
  }

  /* definitions */
  // admin lines ("Due: Friday", "Room: 4B", "Chapter 3: Cells") are not definitions
  const LABEL = /^(?:due|date|dates|when|where|who|room|location|deadline|deadlines|todo|to do|note|notes|reminder|reminders|email|phone|page|pages|slides?|instructor|professor|prof|ta|tutor|homework|hw|quiz|exam|test|midterm|final|reading|readings|read|assignment|link|url|grades?|worth|examples?|e\.?g|ex|tips?|hint|q|a|question|answer|summary|remember|important|warning|see|ref|sources?|subject|fyi|update|agenda|contact|website|bring|materials|ps|nb|key points?|objectives?|topics?|section|part|step|class|speaker|teacher|time|times)$|^(?:due|office hours|exam|midterm|final exam|quiz|lecture|chapter|ch\.?|week|unit|module|page|pages|homework|hw|assignment|reading list|room|deadline|instructor|professor|prof|email|phone|contact|note|notes|reminder|todo|example|e\.?g)\b/i;
  const VERBY = /\b(?:is|are|was|were|has|have|had|will|must|should|can|do|does|did|because|which|that|i|we|you|my|our)\b/i;
  const QWORD = /^(?:why|how|which|when|where|who|whom|list|name|explain|describe|compare|contrast|give|state|calculate|find|solve|true or false|t\/f)\b/i;
  function termOK(term){
    const w = term.split(/\s+/).filter(Boolean);
    if (!w.length || w.length > 5 || term.length < 2 || term.length > 48) return false;
    if (!/^[A-Za-zÀ-ɏα-ωΑ-Ω]/.test(term) || /[.!?;=$\\]|_{3,}|https?:/i.test(term) || /\d{1,2}:\d{2}/.test(term)) return false;
    if (LABEL.test(term) || QWORD.test(term)) return false;
    if (w.length >= 3 && VERBY.test(term)) return false;
    return true;
  }
  function defOK(def){
    const w = wordsIn(def);
    if (w.length < 3 || def.length > 320 || /^https?:/i.test(def)) return false;
    if (DATEISH.test(def) && w.length < 6) return false;
    if (/_{3,}/.test(def)) return false;
    return true;
  }
  // "Term: definition", "Term — definition", "Term - definition" on one note line
  function defLine(line){
    const l = unMd(line); if (!l || l.length > 360) return null;
    const m = /^(.{2,50}?)(?:\s*:\s+|\s+[–—]\s+|\s+-\s+)(.+)$/.exec(l); if (!m) return null;
    const term = flat(m[1]).replace(/^["“]|["”]$/g, ""), def = flat(m[2]).replace(/\s*[;,]$/, "");
    if (!termOK(term) || !defOK(def) || isFormula(def) || isFormula(term)) return null;
    if (term.toLowerCase() === def.toLowerCase()) return null;
    return {term, def};
  }
  // A card that is a term on the front and its meaning on the back
  function defCard(front, back){
    let f = flat(front), b = flat(back);
    if (!f || !b || /\n/.test(str(front).trim()) || f.length > 70) return null;
    f = f.replace(/^(?:what\s+(?:is|are)\s+(?:an?\s+|the\s+)?|define\s+(?:an?\s+|the\s+)?|definition\s+of\s+(?:an?\s+|the\s+)?|meaning\s+of\s+)/i, "").replace(/^what\s+does\s+(.+?)\s+mean\??$/i, "$1").replace(/[?:]\s*$/, "").trim();
    if (!termOK(f) || !defOK(b) || isFormula(b) || isFormula(f)) return null;
    return {term: f.charAt(0).toUpperCase() + f.slice(1), def: b.replace(/\s*\n\s*/g, " ").slice(0, 320)};
  }
  const termKey = t => flat(t).toLowerCase().replace(/^(?:an?|the)\s+/, "").replace(/[^a-z0-9α-ω]+/g, " ").trim();

  /* picture cards: one entry per picture, its labels numbered by mask */
  const masksOf = im => im && Array.isArray(im.m) ? im.m : [];
  const okBox = b => Array.isArray(b) && b.length >= 4 && b.slice(0, 4).every(v => typeof v === "number" && isFinite(v));
  const setOf = c => c && c.img ? (c.img.s ? "s:" + c.img.s : "k:" + c.img.k + "|" + JSON.stringify(masksOf(c.img).map(b => Array.isArray(b) ? b.slice(0, 4) : b))) : "";
  const idxOf = c => { const im = c.img || {}, n = masksOf(im).length, g = Array.isArray(im.g) ? im.g.map(Number).filter(j => Number.isInteger(j) && j >= 0 && j < n) : []; return g.length ? [...new Set(g)] : [Math.max(0, Number(im.i) || 0)]; };
  function pictures(cards){
    const by = new Map();
    (cards || []).forEach(c => { if (!c || !c.img || !c.img.k || c.draft || c.suspended) return; const k = setOf(c); if (!by.has(k)) by.set(k, []); by.get(k).push(c); });
    return [...by.entries()].map(([key, cs]) => {
      const im = cs[0].img, m = masksOf(im), lab = [];
      cs.forEach(c => idxOf(c).forEach(j => { if (lab[j] == null && flat(c.back)) lab[j] = flat(c.back).slice(0, 80); }));
      const labels = [], seen = new Set();
      m.forEach((b, j) => { if (!okBox(b) || lab[j] == null) return; const t = lab[j], k = t.toLowerCase(); const first = !seen.has(k); seen.add(k); labels.push({n: 0, j, text: t, x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, first}); });
      let n = 0; const num = {}; labels.forEach(l => { const k = l.text.toLowerCase(); if (!num[k]) num[k] = ++n; l.n = num[k]; });
      return {key, img: im.k, w: im.w || 4, h: im.h || 3, title: flat(im.src || "").slice(0, 80), labels, ids: cs.map(c => c.id)};
    }).filter(p => p.labels.length || p.img);
  }

  /* everything, grouped: sections = [{name, cards: [{...card, deckId}], notes: [{id, title, text}]}] */
  function collect(sections){
    const fKeys = new Set(), dKeys = new Set(), pKeys = new Set(), out = [];
    (sections || []).forEach(sec => {
      const S = {name: flat(sec.name) || "Other", formulas: [], defs: [], pictures: []}; if (sec.id) S.id = sec.id;
      const addF = (f, src) => { if (!f) return; const k = exprKey(f.expr); if (!k || fKeys.has(k)) return; fKeys.add(k); S.formulas.push({expr: f.expr, label: f.label, src}); };
      const addD = (d, src) => { if (!d) return; const k = termKey(d.term); if (!k || dKeys.has(k)) return; dKeys.add(k); S.defs.push({term: d.term, def: d.def, src}); };
      (sec.cards || []).forEach(c => {
        if (!c || c.draft || c.suspended || c.img) return;
        const src = {k: "card", id: c.id, deckId: c.deckId || ""};
        const fb = formulaIn(c.back), ff = fb ? null : formulaIn(c.front);
        if (fb) addF({expr: fb.expr, label: fb.label || (formulaIn(c.front) ? "" : tidyLabel(c.front))}, src);
        else if (ff) addF({expr: ff.expr, label: ff.label || (flat(c.back).length <= 90 ? tidyLabel(c.back) : "")}, src);
        else addD(defCard(c.front, c.back), src);
      });
      pictures((sec.cards || []).filter(c => c && c.img)).forEach(p => { if (pKeys.has(p.key)) return; pKeys.add(p.key); S.pictures.push(p); });
      (sec.notes || []).forEach(n => {
        const src = {k: "note", id: n.id};
        str(n.text).split(/\r?\n/).forEach(line => {
          const l = unMd(line); if (!l) return;
          const f = formulaIn(l); if (f) { addF(f, src); return; }
          addD(defLine(l), src);
        });
      });
      if (S.formulas.length || S.defs.length || S.pictures.length) out.push(S);
    });
    const n = k => out.reduce((a, s) => a + s[k].length, 0);
    return {sections: out, counts: {formulas: n("formulas"), defs: n("defs"), pictures: n("pictures")}};
  }
  return {isFormula, formulaIn, pretty, defLine, defCard, pictures, collect, exprKey, termKey, h};
})();
/*EXAMSHEET-END*/
/*LASTLOOK-START*/
/* Last Look's list: "the N things most likely to cost you marks", from the student's own data only:
   - questions they missed (the exam's practice pool: Mock Exam and Quick Check misses), newest first;
   - their Weak Spots: cards linked to the exam's topics that they've got wrong, the most-missed first;
   - the formulas and definitions in the topics' linked decks and notes (EXAMSHEET.collect), as the old sheet found them.
   Topics come Shaky and Not checked first, then OK (and anything not under a topic), then Strong only while the list is short.
   Within those tiers the topics take turns, so every Shaky topic is on it. At most `max` (20) items; Strong tops it up to 12. */
const LASTLOOK = (() => {
  const LV_ORDER = {weak: 0, none: 1, ok: 2, strong: 3};
  const flat = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const key = s => flat(s).toLowerCase().replace(/[^a-z0-9α-ω]+/g, " ").trim();
  const tierOf = lvl => lvl === "weak" || lvl === "none" ? 0 : lvl === "strong" ? 2 : 1;
  // inp: {topics: [{id, name, lvl}], cards: [{topicId, deckId, id, front, back, wrong, right, img, draft}], pool: [{id, q, a, topicId, missed, src, at}],
  //       sheet: EXAMSHEET.collect(...) (sections carry the topic's id), max}
  function build(inp){
    inp = inp || {}; const max = Math.max(1, Number(inp.max) || 20), fill = Math.min(max, 12);
    const topics = (inp.topics || []).filter(t => t && t.id).map((t, i) => ({id: t.id, name: flat(t.name) || "Topic", lvl: LV_ORDER[t.lvl] != null ? t.lvl : "none", i}))
      .sort((a, b) => LV_ORDER[a.lvl] - LV_ORDER[b.lvl] || a.i - b.i);
    const meta = new Map(topics.map(t => [t.id, t])), cand = new Map(), seen = new Set(), cardSeen = new Set();
    const groupOf = (id, name) => { if (!meta.has(id)) meta.set(id, {id, name: name || "Other questions", lvl: "", i: 1e6 + meta.size}); return id; };
    const put = (tid, it) => {
      it.q = flat(it.q); it.a = flat(it.a); if (!it.q || !it.a) return;
      const k = key(it.q) + "|" + key(it.a); if (seen.has(k)) return; seen.add(k);
      if (!cand.has(tid)) cand.set(tid, []); cand.get(tid).push(Object.assign(it, {topicId: tid}));
    };
    // 1. questions missed elsewhere (Mock Exam, Quick Check), newest first
    (inp.pool || []).filter(p => p && p.missed && p.q).slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0))
      .forEach(p => put(groupOf(meta.has(p.topicId) ? p.topicId : "", ""), {kind: "missed", id: "p:" + p.id, q: p.q, a: p.a, src: p.src || ""}));
    // 2. Weak Spots: the cards they keep missing (a card linked to two topics goes under the first one listed for it)
    const weak = [];
    (inp.cards || []).filter(c => c && !c.draft && !c.suspended && (!c.img || c.pic) && (Number(c.wrong) || 0) > 0 && meta.has(c.topicId))
      .slice().sort((a, b) => (Number(b.wrong) || 0) - (Number(a.wrong) || 0) || (Number(a.right) || 0) - (Number(b.right) || 0))
      .forEach(c => { const ck = c.deckId + "|" + c.id; if (cardSeen.has(ck)) return; cardSeen.add(ck); weak.push(c); });
    // (a diagram's labels are one line together, where the one missed most would be: a list of "Name the hidden label" says nothing)
    const pics = new Map();
    weak.forEach(c => { if (!c.pic) return; const k = c.topicId + "|" + c.deckId + "|" + c.pic.key, l = flat(c.back); if (!pics.has(k)) pics.set(k, []); if (l && !pics.get(k).includes(l)) pics.get(k).push(l); });
    weak.forEach(c => {
      if (!c.pic) { put(c.topicId, {kind: "card", id: "c:" + c.deckId + "|" + c.id, q: c.front, a: c.back, wrong: Number(c.wrong) || 0, deckId: c.deckId, cardId: c.id}); return; }
      const k = c.topicId + "|" + c.deckId + "|" + c.pic.key, ls = pics.get(k); if (!ls || !ls.length) return; pics.delete(k);
      put(c.topicId, {kind: "picture", id: "i:" + key(c.deckId + " " + c.pic.key), q: `${c.pic.name}: ${ls.length === 1 ? "a label" : ls.length + " labels"} you keep missing`, a: ls.join(", "), n: ls.length, deckId: c.deckId, pic: c.pic.key, can: !!c.pic.can});
    });
    // 3. formulas and definitions from the linked material
    ((inp.sheet && inp.sheet.sections) || []).forEach(sec => {
      const tid = sec.id && meta.has(sec.id) ? sec.id : groupOf("x:" + key(sec.name), sec.name);
      const fromCard = s => s && s.k === "card" && cardSeen.has(s.deckId + "|" + s.id);
      (sec.formulas || []).forEach(f => { if (!fromCard(f.src)) put(tid, {kind: "formula", id: "f:" + key(f.expr), q: f.label || "Formula", a: f.expr}); });
      (sec.defs || []).forEach(d => { if (!fromCard(d.src)) put(tid, {kind: "def", id: "d:" + key(d.term), q: d.term, a: d.def}); });
    });
    // take turns within each tier, up to the cap
    const order = [...meta.values()].sort((a, b) => (tierOf(a.lvl) - tierOf(b.lvl)) || LV_ORDER[a.lvl || "ok"] - LV_ORDER[b.lvl || "ok"] || a.i - b.i);
    const picked = new Map(); let n = 0;
    [0, 1, 2].forEach(tier => {
      const cap = tier === 2 ? fill : max, list = order.filter(t => tierOf(t.lvl) === tier && cand.has(t.id)), at = new Map(list.map(t => [t.id, 0]));
      let more = true;
      while (more && n < cap) {
        more = false;
        for (const t of list) { if (n >= cap) break; const c = cand.get(t.id), k = at.get(t.id); if (k >= c.length) continue; more = true; at.set(t.id, k + 1); if (!picked.has(t.id)) picked.set(t.id, []); picked.get(t.id).push(c[k]); n++; }
      }
    });
    const groups = order.filter(t => picked.has(t.id)).map(t => ({id: t.id, name: t.name, lvl: t.lvl, items: picked.get(t.id)}));
    const all = [...cand.values()].reduce((a, l) => a + l.length, 0), kinds = {missed: 0, card: 0, picture: 0, formula: 0, def: 0};
    groups.forEach(g => g.items.forEach(x => { kinds[x.kind]++; }));
    return {groups, n, left: all - n, kinds};
  }
  /* stepping through, one round at a time: each item in the round gets one answer. Got It takes it off; Still Shaky keeps it for
     the next round (Go Through Again) and at the top of the list. st: {queue: [id], got: [id], shaky: [id], seen: [id]} -> a new st */
  function answer(st, id, got){
    const s = Object.assign({}, st, {queue: st.queue.filter(x => x !== id), seen: st.seen.includes(id) ? st.seen : st.seen.concat(id)});
    if (got) return Object.assign(s, {got: st.got.includes(id) ? st.got : st.got.concat(id), shaky: st.shaky.filter(x => x !== id)});
    return Object.assign(s, {shaky: st.shaky.includes(id) ? st.shaky : st.shaky.concat(id), got: st.got.filter(x => x !== id)});
  }
  // the list's order after some were answered: still shaky first, then not looked at yet, then the ones they've got (each group keeps its order)
  const rank = (st, id) => st.shaky.includes(id) ? 0 : st.got.includes(id) ? 2 : 1;
  return {build, answer, rank};
})();
/*LASTLOOK-END*/

/* the app side */
const H = EXAMSHEET.h;
// A formula written in LaTeX is drawn as math (module 01-math.js); others keep the readable form
const xsMath = e => { const parts = typeof mathSplit === "function" ? mathSplit(e) : [], m = parts.filter(p => p.m);
  if (m.length === 1 && parts.every(p => p.m || !p.s.trim())) return mathHtml(m[0].s, false, EXAMSHEET.pretty(e));
  if (typeof mathHtml === "function" && !m.length && /\\[A-Za-z]+|\^\{|_\{/.test(e)) return mathHtml(String(e).trim(), false, EXAMSHEET.pretty(e));
  return EXAMSHEET.pretty(e); };
const rich = s => { try { return mathSplit(String(s || "")).map(p => p.m ? mathHtml(p.s, p.d) : H(p.s)).join(""); } catch (e) { return H(String(s || "")); } };
const topicsOf = ex => { const p = ex && ex.prep && typeof ex.prep === "object" ? ex.prep : {}; return Array.isArray(p.topics) && p.topics.length ? p.topics : (ex && ex.planTopics || []).map(t => ({name: t.name, links: []})); };
const noteName = n => { try { return SBPREP.EXAMPREP.headingsOf(n.text)[0] || ""; } catch (e) { return ""; } };
const WHY = "Last Look is part of Studyboard Pro: for each exam, the things most likely to cost you marks, from the cards you miss and the questions you got wrong.";

/* Free plan: open on the term's free exam ("one of each", PLAN.unlocked in 10-plan.js: it can be put on this exam from here);
   Pro: every exam. Elsewhere the first 3 show and the rest are under the shared locked look (SBPRO.lockedLook). */
const locked = () => { try { return !!(window.SBPRO && SBPRO.locked()); } catch (e) { return false; } };
const P0 = () => typeof PLAN !== "undefined" && PLAN ? PLAN : null;
const openFor = exId => !locked() || !!(P0() && P0().unlocked && P0().unlocked(exId));
const canFree = exId => { try { return !!(P0() && P0().canUnlock && P0().canUnlock(exId)); } catch (e) { return false; } };

// What is linked to each topic (with the topic's id), and the lecture cards Exam Prep pulls in by date that no topic has yet
function sectionsFor(ex){
  const out = [], used = new Set();
  topicsOf(ex).forEach(t => {
    const sec = {id: t.id || "", name: t.name, cards: [], notes: []};
    (t.links || []).forEach(l => {
      if (l.k === "deck") { const d = state.decks[l.id]; if (!d) return; const only = l.cardIds && l.cardIds.length ? new Set(l.cardIds) : null; d.cards.forEach(c => { if (!c.draft && !c.suspended && (!only || only.has(c.id))) { sec.cards.push(Object.assign({}, c, {deckId: d.id})); used.add(d.id + "|" + c.id); } }); }
      else if (l.k === "note") { const n = state.notes[l.id]; if (n && !n.archived) sec.notes.push({id: n.id, title: noteName(n), text: n.text}); }
    });
    out.push(sec);
  });
  try {
    if (window.SBLC && ex.courseId && ex.due) SBLC.gather(ex).groups.forEach(g => {
      const sec = {name: g.name || "From your classes", cards: [], notes: []};
      Object.keys(g.decks).forEach(did => { const d = state.decks[did]; if (!d) return; const ids = new Set(g.decks[did]); d.cards.forEach(c => { if (ids.has(c.id) && !c.draft && !c.suspended && !used.has(did + "|" + c.id)) sec.cards.push(Object.assign({}, c, {deckId: did})); }); });
      if (g.noteId && state.notes[g.noteId] && !topicsOf(ex).some(t => (t.links || []).some(l => l.k === "note" && l.id === g.noteId))) { const n = state.notes[g.noteId]; sec.notes.push({id: n.id, title: noteName(n), text: n.text}); }
      if (sec.cards.length || sec.notes.length) out.push(sec);
    });
  } catch (e) { console.warn("last look: classes", e); }
  return out;
}
// the topics with their level (the topic map's verdicts), in the order to work on them
function levels(ex){
  try { if (window.SBPREP && SBPREP.verdicts) return SBPREP.verdicts(ex).map(v => ({id: v.t.id, name: v.t.name, lvl: v.lvl})); } catch (e) {}
  return topicsOf(ex).filter(t => t.id).map(t => ({id: t.id, name: t.name, lvl: "none"}));
}
// the cards linked to each topic: a link naming some of a deck's cards comes before a whole deck, so a card goes to its own topic
function linkedCards(ex){
  const out = [], specific = [], whole = [];
  topicsOf(ex).forEach(t => (t.links || []).forEach(l => { if (l.k === "deck" && state.decks[l.id]) (l.cardIds && l.cardIds.length ? specific : whole).push({t, l}); }));
  specific.concat(whole).forEach(({t, l}) => { const d = state.decks[l.id], only = l.cardIds && l.cardIds.length ? new Set(l.cardIds) : null, pics = d.cards.some(c => c.img) && window.SBPRO && SBPRO.picturesOf ? SBPRO.picturesOf(d) : {}; d.cards.forEach(c => { if (!only || only.has(c.id)) out.push(Object.assign({}, c, {deckId: d.id, topicId: t.id, pic: pics[c.id]})); }); });
  return out;
}
function modelOf(ex){
  const sections = sectionsFor(ex), lv = levels(ex);
  // the formulas and definitions are found in Shaky topics first, so one shared by two topics sits under the shakier one
  const rankOf = id => { const i = lv.findIndex(x => x.id === id); return i < 0 ? 99 : ({weak: 0, none: 1, ok: 2, strong: 3}[lv[i].lvl] || 0) * 100 + i; };
  const sheet = EXAMSHEET.collect(sections.slice().sort((a, b) => (a.id ? rankOf(a.id) : 500) - (b.id ? rankOf(b.id) : 500)));
  let pool = []; try { pool = window.SBPREP && SBPREP.pool ? SBPREP.pool(ex.id) : []; } catch (e) { pool = []; }
  return LASTLOOK.build({topics: lv, cards: linkedCards(ex), pool, sheet, max: 20});
}
const linked = ex => topicsOf(ex).some(t => (t.links || []).some(l => (l.k === "deck" && state.decks[l.id]) || (l.k === "note" && state.notes[l.id])));
// Upcoming exams with topics (the ones Last Look can be made for)
const exams = () => tasksArr().filter(t => MILESTONE(t.type) && !t.prepFor && t.status !== "done" && t.due && t.due >= todayISO() && topicsOf(t).length).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);

/* where they are: today's round, kept for the day (studyboard:look {exId: {day, got, shaky, seen}}) */
const LS = "studyboard:look";
const lsAll = () => { try { const o = JSON.parse(localStorage.getItem(LS) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
function marksOf(exId){ const r = lsAll()[exId]; return r && r.day === todayISO() ? {got: r.got || [], shaky: r.shaky || [], seen: r.seen || []} : {got: [], shaky: [], seen: []}; }
function saveMarks(exId, st){ const o = lsAll(); Object.keys(o).forEach(k => { if (!o[k] || o[k].day !== todayISO()) delete o[k]; }); o[exId] = {day: todayISO(), got: st.got, shaky: st.shaky, seen: st.seen}; try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} }

const KIND = {missed: src => src === "mock" ? "Missed in a Mock Exam" : src === "quick" ? "Missed in a Quick Check" : src === "teach" ? "Missed in Teach It Back" : "A question you missed", card: w => `Card you've missed ${w === 1 ? "once" : w === 2 ? "twice" : w + " times"}`, picture: () => "Diagram", formula: () => "Formula", def: () => "Definition"};
const kindLine = x => x.kind === "missed" ? KIND.missed(x.src) : x.kind === "card" ? KIND.card(x.wrong) : KIND[x.kind]();
const ansHtml = x => x.kind === "formula" ? `<span class="xs-x">${xsMath(x.a)}</span>` : rich(x.a);
const picBtn = x => x.kind === "picture" && x.can && !locked() ? `<button type="button" class="btn small lk-dp" data-act="pro-dp-open" data-id="${H(x.deckId + "|" + x.pic)}">Practice Diagram</button>` : "";
const LVN = {weak: "Shaky", none: "Not checked", ok: "OK", strong: "Strong"};
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="currentColor" fill-opacity=".12"/><circle cx="12" cy="12" r="3"/></svg>';

/* the sheet: the list, grouped by topic (question and answer on each), or one at a time (Step Through, Got It / Still Shaky) */
let L = null;
function open(exId, sessId, o){
  const ex = state.tasks[exId]; if (!ex) { toast("That exam is gone."); return; }
  o = o || {};
  const M = modelOf(ex), all = M.groups.flatMap(g => g.items), marks = marksOf(exId);
  const ids = new Set(all.map(x => x.id)), keep = a => a.filter(id => ids.has(id));
  L = {exId, sessId: sessId || L && L.exId === exId && L.sessId || "", M, all, mode: o.step ? "step" : "list", topic: o.topicId || "", st: {queue: [], got: keep(marks.got), shaky: keep(marks.shaky), seen: keep(marks.seen)}, shown: false, open: openFor(exId)};
  const c = courseOf(ex.courseId), days = dayDiff(todayISO(), ex.due);
  const when = days === 0 ? "today" : days === 1 ? "tomorrow" : days > 1 ? `in ${days} days` : "";
  const sub = [c ? courseLabel(c) : "", `${ex.title}${when ? " " + when : ""}`].filter(Boolean).map(H).join(" · ");
  openSheet(`<div class="sheet lk-sheet">${bandHead("Last Look", ICON, (c && c.color) || "var(--accent)", sub)}<div class="sheet-body" id="lkBody"></div><div class="sheet-foot" id="lkFoot"></div></div>`);
  const sh = dlg.querySelector(".lk-sheet"); if (!sh) return;
  sh.addEventListener("click", onClick);
  sh.addEventListener("keydown", e => { if (!L || L.mode !== "step" || e.target.closest("input,textarea,select")) return;
    if (e.key === " " && !L.shown) { e.preventDefault(); reveal(); } else if (L.shown && e.key === "ArrowRight") { e.preventDefault(); mark(true); } else if (L.shown && e.key === "ArrowLeft") { e.preventDefault(); mark(false); } });
  swipe(sh);
  draw();
}
function orderedGroups(){
  const g = L.M.groups.map(x => Object.assign({}, x, {items: x.items.map((it, i) => ({it, i})).sort((a, b) => LASTLOOK.rank(L.st, a.it.id) - LASTLOOK.rank(L.st, b.it.id) || a.i - b.i).map(y => y.it)}));
  // opened from a topic's final recap: that topic first
  if (L.topic) g.sort((a, b) => (b.id === L.topic) - (a.id === L.topic));
  return g;
}
function emptyHtml(ex){
  const why = !topicsOf(ex).length ? "This exam has no topics yet. Open its Prep Plan and add the topics it covers."
    : "There isn't enough yet to know what's most likely to cost you marks.";
  return `<div class="lk-empty"><p><b>${H(why)}</b></p><p>Last Look fills itself from your own work for ${H(ex.title)}:</p>
    <ul><li>cards you get wrong in the decks linked to its topics</li><li>questions you miss in a Quick Check, Teach It Back or a Mock Exam</li><li>formulas and definitions in its linked notes and decks, like “F = ma” or “Term: meaning”</li></ul>
    <p class="mini">${linked(ex) ? "Study the linked decks or check a topic, and it fills in." : "Nothing is linked to its topics yet. In its Prep Plan, choose Edit Plan and link the decks and notes for each topic."}</p></div>`;
}
function draw(){
  const ex = state.tasks[L.exId], body = dlg.querySelector("#lkBody"), foot = dlg.querySelector("#lkFoot"); if (!ex || !body || !foot) return;
  if (L.mode === "step") { drawStep(ex, body, foot); return; }
  const n = L.M.n, print = window.SBPRO && SBPRO.printBtn ? SBPRO.printBtn("sheet", ex.id) : "";
  if (!n) { body.innerHTML = emptyHtml(ex); foot.innerHTML = `<span class="spacer"></span><button type="button" class="btn primary" data-lk="plan">Open Prep Plan</button>`; return; }
  const k = L.M.kinds, from = [k.card ? `${k.card} card${k.card === 1 ? "" : "s"} you keep missing` : "", k.picture ? `${k.picture} diagram${k.picture === 1 ? "" : "s"}` : "", k.missed ? `${k.missed} question${k.missed === 1 ? "" : "s"} you got wrong` : "", k.formula + k.def ? `${k.formula + k.def} formula${k.formula + k.def === 1 ? "" : "s"} and term${k.formula + k.def === 1 ? "" : "s"}` : ""].filter(Boolean);
  const got = L.st.got.length, shaky = L.st.shaky.length;
  let shownN = 0; const FREE_N = 3;
  const item = x => { const hide = !L.open && shownN++ >= FREE_N; const st = L.st.got.includes(x.id) ? "got" : L.st.shaky.includes(x.id) ? "shaky" : "";
    return `<li class="lk-it${st ? " is-" + st : ""}${hide ? " lk-hid" : ""}"${hide ? ' aria-hidden="true"' : ""}><span class="lk-k">${H(kindLine(x))}${st ? ` · <b>${st === "got" ? "Got it" : "Still shaky"}</b>` : ""}</span><div class="lk-q">${rich(x.q)}</div><div class="lk-a">${ansHtml(x)}</div>${hide ? "" : picBtn(x)}</li>`; };
  const grp = (g, items) => `<section class="lk-grp${g.lvl ? " l-" + g.lvl : ""}"><h3 class="lk-gh"><span>${H(g.name)}</span>${g.lvl ? `<span class="tm-lvl l-${g.lvl}">${H(LVN[g.lvl])}</span>` : ""}<span class="mini">${g.items.length}</span></h3><ol class="lk-list">${items.map(item).join("")}</ol></section>`;
  const OG = orderedGroups();
  // free, not open here: the first FREE_N in the clear, the rest under the shared locked look
  let seen = 0; const clearG = [], hidG = [];
  OG.forEach(g => { const a = [], b = []; g.items.forEach(x => (seen++ < FREE_N ? a : b).push(x)); if (a.length) clearG.push([g, a]); if (b.length) hidG.push([g, b]); });
  const groups = L.open ? OG.map(g => grp(g, g.items)).join("") : clearG.map(([g, a]) => grp(g, a)).join("");
  const hidden = L.open || !hidG.length ? "" : window.SBPRO && SBPRO.lockedLook ? SBPRO.lockedLook(`<div class="lk-groups lk-locked">${hidG.map(([g, b]) => grp(g, b)).join("")}</div>`,
    {taskId: L.exId, feature: "lastlook", primary: true, why: WHY, say: `${n - Math.min(FREE_N, n)} more thing${n - FREE_N === 1 ? "" : "s"} most likely to cost you marks in ${ex.title}, from your own cards and checks.`}) : "";
  const lock = L.open ? "" : `<div class="lk-lock"><p><b>Your Last Look for ${H(ex.title)} is ready: ${n} things.</b> The first ${Math.min(FREE_N, n)} are below. The rest come with Pro${canFree(L.exId) ? ", or free on one exam a term" : ""}.</p></div>`;
  body.innerHTML = `<div class="lk-head"><p class="lk-title">The ${n} thing${n === 1 ? "" : "s"} most likely to cost you marks</p>
      <p class="mini">From ${H(from.join(", "))}${L.M.groups.some(g => g.lvl === "weak" || g.lvl === "none") ? ", Shaky and unchecked topics first" : ""}.${n < 5 ? " It fills in as you study and check topics." : ""}</p>
      ${got || shaky ? `<p class="mini lk-prog" role="status">Today: ${got} got, ${shaky} still shaky.</p>` : ""}</div>
    ${lock}<div class="lk-groups">${groups}</div>${hidden}`;
  try { mathPending(body); } catch (e) {}
  const left = L.all.filter(x => !L.st.got.includes(x.id)).length;
  foot.innerHTML = `${L.open ? print : ""}<span class="spacer"></span>${L.open ? `<button type="button" class="btn primary" data-lk="step">${left && left < n ? `Go Through the ${left} Left` : `Step Through ${n}`}</button>` : `<button type="button" class="btn" data-act="close">Close</button>`}`;
}
function drawStep(ex, body, foot){
  if (!L.st.queue.length) {
    const sh = L.st.shaky.length, n = L.all.length;
    // a full round is done: the session it came from is done (Undo in the toast)
    if (L.round && !L.doneMarked) { L.doneMarked = true; finishSession(); }
    body.innerHTML = `<div class="lk-end" role="status"><p class="lk-title">${sh ? `${n - sh} got, ${sh} still shaky` : `All ${n} got`}</p><p>${sh ? `Go through the ${sh === 1 ? "one" : sh} you're shaky on once more, or stop here. ${sh === 1 ? "It's" : "They're"} at the top of the list.` : `That's your Last Look for ${H(ex.title)}. Good luck.`}</p></div>`;
    foot.innerHTML = `<button type="button" class="btn" data-lk="list">See the List</button><span class="spacer"></span>${sh ? `<button type="button" class="btn primary" data-lk="again">Go Through the ${sh} Again</button>` : `<button type="button" class="btn primary" data-act="close">Done</button>`}`;
    return;
  }
  const x = L.all.find(y => y.id === L.st.queue[0]), g = L.M.groups.find(y => y.id === x.topicId) || {}, pos = L.total - L.st.queue.length + 1;
  body.innerHTML = `<p class="lk-step-top"><span>${pos} of ${L.total}</span><span class="mini">${H(g.name || "")}${g.lvl ? ` · ${H(LVN[g.lvl])}` : ""}</span></p>
    <div class="lk-card${L.shown ? " is-shown" : ""}" tabindex="0" aria-live="polite"><span class="lk-k">${H(kindLine(x))}</span><div class="lk-q">${rich(x.q)}</div>
      ${L.shown ? `<div class="lk-a">${ansHtml(x)}</div>${picBtn(x)}` : ""}</div>
    ${L.shown ? `<p class="mini lk-hint">Swipe right for Got It, left for Still Shaky.</p>` : ""}`;
  try { mathPending(body); } catch (e) {}
  foot.innerHTML = L.shown ? `<button type="button" class="btn" data-lk="list">List</button><span class="spacer"></span><button type="button" class="btn" data-lk="shaky">Still Shaky</button><button type="button" class="btn primary" data-lk="got">Got It</button>`
    : `<button type="button" class="btn" data-lk="list">List</button><span class="spacer"></span><button type="button" class="btn primary" data-lk="show">Show Answer</button>`;
  const b = foot.querySelector(".btn.primary"); if (b && L.focus) { L.focus = false; try { b.focus({preventScroll: true}); } catch (e) {} }
}
function startRound(ids){ L.st = Object.assign({}, L.st, {queue: ids}); L.total = ids.length; L.mode = "step"; L.shown = false; L.round = true; L.focus = true; draw(); }
function reveal(){ if (!L || L.mode !== "step" || L.shown || !L.st.queue.length) return; L.shown = true; L.focus = true; draw(); }
function mark(got){
  if (!L || L.mode !== "step" || !L.shown || !L.st.queue.length) return;
  const id = L.st.queue[0]; L.st = LASTLOOK.answer(L.st, id, got);
  saveMarks(L.exId, L.st); L.shown = false; L.focus = true; draw();
}
function finishSession(){
  const s = L.sessId && state.tasks[L.sessId];
  if (s && s.status !== "done" && typeof toggleTask === "function") setTimeout(() => { const cur = state.tasks[L.sessId]; if (cur && cur.status !== "done") toggleTask(cur.id); }, 0);
}
function unlock(){
  const ex = state.tasks[L.exId], P = P0(); if (!ex || !P) return;
  if (!canFree(ex.id)) { P.openSheet(WHY); return; }
  const exId = ex.id, sess = L.sessId;
  P.unlock(exId, {why: WHY}).then(ok => { if (ok && dlg.open && dlg.querySelector(".lk-sheet")) open(exId, sess); });
}
// unlocked from another of its locked looks while Last Look is open
hook("unlocked", id => { if (L && L.exId === id && dlg.open && dlg.querySelector(".lk-sheet")) open(id, L.sessId); });
function onClick(e){
  const b = e.target.closest("[data-lk]"); if (!b || !L) { const card = e.target.closest(".lk-card"); if (card && L && !L.shown) reveal(); return; }
  const a = b.dataset.lk;
  if (a === "step") { const ids = orderedGroups().flatMap(g => g.items).filter(x => !L.st.got.includes(x.id)).map(x => x.id); startRound(ids.length ? ids : L.all.map(x => x.id)); return; }
  if (a === "again") { startRound(L.all.filter(x => L.st.shaky.includes(x.id)).map(x => x.id)); return; }
  if (a === "show") { reveal(); return; }
  if (a === "got" || a === "shaky") { mark(a === "got"); return; }
  if (a === "list") { L.mode = "list"; draw(); return; }
  if (a === "unlock") { unlock(); return; }
  if (a === "plan") { if (window.SBPREP) SBPREP.open(L.exId); return; }
}
// swipe the shown card: right is Got It, left is Still Shaky
function swipe(root){
  let x0 = null, y0 = 0, card = null;
  root.addEventListener("pointerdown", e => { card = e.target.closest(".lk-card.is-shown"); if (!card || e.pointerType === "mouse") { card = null; return; } x0 = e.clientX; y0 = e.clientY; });
  root.addEventListener("pointermove", e => { if (!card || x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > Math.abs(e.clientY - y0)) card.style.transform = `translateX(${Math.max(-120, Math.min(120, dx))}px)`; });
  const end = e => { if (!card || x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; card.style.transform = ""; const c = card; card = null; x0 = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && c.isConnected) mark(dx > 0); };
  root.addEventListener("pointerup", end); root.addEventListener("pointercancel", () => { if (card) card.style.transform = ""; card = null; x0 = null; });
}

/* where it lives: the Prep Plan (a row from 2 days before the exam; a quiet link before then), the Final recap sessions' Start
   (SBPREP.launchOf), and a card at the top of Today's Plan on the exam's day */
const tag = exId => locked() && !openFor(exId) ? (canFree(exId) ? ` <span class="mini free-tag">Free on 1 exam</span>` : " " + (typeof PRO_BADGE === "string" ? PRO_BADGE : "")) : "";
function planHtml(ex){
  if (!ex || ex.status === "done" || !ex.due || !topicsOf(ex).length) return "";
  const days = dayDiff(todayISO(), ex.due); if (days < 0 || days > 2) return "";
  const n = modelOf(ex).n;
  return `<section class="pp-look" aria-label="Last Look"><div class="pp-look-t"><b>Last Look</b>${tag(ex.id)}<span class="mini">${n ? `The ${n} thing${n === 1 ? "" : "s"} most likely to cost you marks, from your own cards and checks.` : "The things most likely to cost you marks. It fills in as you study and check topics."}</span></div><button type="button" class="btn small" data-act="look-open" data-id="${H(ex.id)}">Open Last Look</button></section>`;
}
function btn(ex){
  if (!ex || ex.status === "done" || !ex.due || ex.due < todayISO() || !topicsOf(ex).length) return "";
  return `<button type="button" class="btn small lk-go" data-act="look-open" data-id="${H(ex.id)}">${ICON.replace("<svg ", '<svg width="16" height="16" aria-hidden="true" ')} Last Look${tag(ex.id)}</button>`;
}
function todayHtml(){
  const today = todayISO(), ex = tasksArr().filter(t => MILESTONE(t.type) && !t.prepFor && t.status !== "done" && t.due === today && topicsOf(t).length).sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")))[0];
  if (!ex) return "";
  let n = 0; try { n = modelOf(ex).n; } catch (e) { n = 0; } if (!n) return "";
  const c = courseOf(ex.courseId);
  return `<div class="lk-today" role="region" aria-label="Last Look"><span class="lk-today-ic" aria-hidden="true">${ICON}</span><div class="lk-today-t"><b>${H(ex.title)}${ex.time ? ` at ${H(fmtTime(ex.time))}` : ""}: your Last Look</b><span class="mini">${c ? H(courseLabel(c)) + " · " : ""}The ${n} thing${n === 1 ? "" : "s"} most likely to cost you marks.${tag(ex.id) ? " " + tag(ex.id) : ""}</span></div><button type="button" class="btn small" data-act="look-open" data-id="${H(ex.id)}">Open Last Look</button></div>`;
}

/* Print: the same list, dense, in columns (Print and PDF's "Last Look" layout, the old Formula and Diagram Sheet's print path) */
function html(exId){
  const ex = state.tasks[exId];
  if (!ex) return `<div class="pp-page xs-page"><p>Choose an exam with topics. Open an exam and choose Plan My Prep to add them.</p></div>`;
  const c = courseOf(ex.courseId), M = modelOf(ex);
  const sub = [parse(ex.due).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}) + (ex.time ? " · " + fmtTime(ex.time) : ""), c ? courseLabel(c) : "", M.n ? `${M.n} thing${M.n === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ");
  const body = !openFor(exId) ? `<p class="xs-empty">${H(WHY)} It's also free on the one exam a term you unlock for free.</p>`
    : !M.n ? `<p class="xs-empty">${!topicsOf(ex).length ? "This exam has no topics yet. Open it, choose Plan My Prep and add the topics it covers." : !linked(ex) ? "Nothing is linked to this exam's topics yet, and no questions have been missed. In its Prep Plan, link the decks and notes for each topic." : "Nothing yet: Last Look fills from the cards you miss, the questions you get wrong, and formulas and definitions in your linked notes and decks."}</p>`
    : `<div class="xs-cols">${M.groups.map(g => `<section class="xs-sec"><h2>${H(g.name)}${g.lvl ? ` <span class="xs-lv">${H(LVN[g.lvl])}</span>` : ""}</h2>${g.items.map(x => `<div class="xs-it"><div class="xs-q">${rich(x.q)}</div><div class="xs-a">${ansHtml(x)}</div></div>`).join("")}</section>`).join("")}</div>`;
  return `<div class="pp-page xs-page"><div class="xs-head"><h1>${H(ex.title)}: Last Look</h1><p>${H(sub)}</p><p class="xs-src">The things most likely to cost you marks, from your own cards, checks and notes.</p></div>${body}</div>`;
}
function printControls(PR){
  const list = exams();
  if (!list.some(t => t.id === PR.exam)) PR.exam = list[0] ? list[0].id : "";
  return list.length ? `<label class="f">Exam<select data-pr-exam>${list.map(t => { const c = courseOf(t.courseId); return `<option value="${H(t.id)}"${PR.exam === t.id ? " selected" : ""}>${H([t.title, c ? courseLabel(c) : "", fmtShort(t.due)].filter(Boolean).join(" · "))}</option>`; }).join("")}</select></label><p class="mini" style="margin:0">Small type in columns, grouped by topic, Shaky topics first.</p>`
    : `<p class="mini" style="margin:0">No upcoming exam has topics yet. Open an exam and choose Plan My Prep to add them.</p>`;
}

hook("act", (act, el, id) => {
  if (act !== "look-open" && act !== "xs-open") return false;
  open(id || ((exams()[0] || {}).id), el && el.dataset ? el.dataset.sess || "" : "");
  return true;
});
if (window.SBPRO) SBPRO.addFeature({id: "lastlook", name: "Last Look", free: "On your free forecast exam", pro: "Every exam", where: "In an exam's Prep Plan from 2 days before, on its final recap sessions, and in Today's Plan on exam day: the things most likely to cost you marks", icon: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'});
window.SBLOOK = {open, planHtml, btn, todayHtml, model: id => state.tasks[id] ? modelOf(state.tasks[id]) : null, LASTLOOK};
// a page worth printing: an exam picked, open on this plan, with something on it (else the page only says why it's empty)
const printable = exId => { const ex = state.tasks[exId]; if (!ex || !openFor(exId)) return false; try { return !!modelOf(ex).n; } catch (e) { return false; } };
window.SBEXAMSHEET = {html, printControls, printable, open, btn, exams, model: id => state.tasks[id] ? modelOf(state.tasks[id]) : null, EXAMSHEET};

const css = document.createElement("style");
css.textContent = `
.lk-sheet .sheet-body{display:flex;flex-direction:column;gap:12px}
.lk-head p{margin:0}
.lk-title{font:800 1.15rem/1.3 var(--display);margin:0}
.lk-head .mini{margin-top:4px}
.lk-prog{color:var(--accent)}
.lk-groups{display:flex;flex-direction:column;gap:14px}
.lk-gh{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:700 .98rem/1.3 var(--display)}
.lk-gh .mini{margin-left:auto}
/* ol: Last Look's list is an <ol>; the task sheet's Linked row (99-linked.js) is a <ul> with the same class, which these rules
   used to stack into a column and box in */
ol.lk-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
#dlg ol.lk-list > li{display:block;border:1px solid var(--line);border-left:4px solid var(--line);padding:10px 12px}
.lk-it{border-radius:12px;background:var(--surface);overflow-wrap:anywhere}
.lk-grp.l-weak .lk-it{border-left-color:var(--warn)!important}
.lk-grp.l-ok .lk-it{border-left-color:color-mix(in srgb,var(--accent) 55%,var(--line))!important}
.lk-grp.l-strong .lk-it{border-left-color:var(--leaf)!important}
.lk-it.is-got{opacity:.6}
.lk-k{display:block;font-size:.72rem;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--muted);margin-bottom:3px}
.lk-it.is-shaky .lk-k b{color:var(--warn)}
.lk-q{font-weight:650;line-height:1.4}
.lk-dp{margin-top:8px}
.lk-a{margin-top:4px;line-height:1.45;color:var(--ink)}
.lk-a .xs-x{font-family:"Cambria Math","STIX Two Math",Cambria,"Times New Roman",serif;font-size:1.05em}
.lk-locked .lk-hid{filter:blur(6px);user-select:none;-webkit-user-select:none;pointer-events:none}
.lk-lock{padding:12px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:color-mix(in srgb,var(--accent) 7%,var(--surface));display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.lk-lock p{margin:0;line-height:1.45}
.lk-empty p{margin:0 0 8px;line-height:1.45}.lk-empty ul{margin:0 0 8px;padding-left:1.2em;line-height:1.6}
#dlg .lk-empty li{border:0;padding:0}
.lk-step-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0;font-weight:700}
.lk-card{min-height:min(46vh,320px);display:flex;flex-direction:column;justify-content:center;gap:8px;padding:22px 20px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:0 2px 10px rgba(0,0,0,.06);cursor:pointer;touch-action:pan-y;transition:transform .15s ease-out;overflow-wrap:anywhere}
.lk-card:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.lk-card .lk-q{font-size:1.15rem}
.lk-card .lk-a{font-size:1.05rem;padding-top:10px;border-top:1px dashed var(--line)}
.lk-card.is-shown{cursor:grab}
.lk-hint{margin:0;text-align:center}
.lk-end{padding:18px 4px;text-align:center}.lk-end p{margin:0 0 6px}
.pp-look{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:10px 0 0;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));border-radius:12px;background:color-mix(in srgb,var(--accent) 6%,var(--surface))}
.pp-look-t{flex:1;min-width:12em;line-height:1.35}.pp-look-t .mini{display:block}
.lk-go svg{vertical-align:-3px}
.lk-today{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px;padding:12px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--accent) 35%,var(--line));background:color-mix(in srgb,var(--accent) 8%,var(--surface))}
.lk-today-ic{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:color-mix(in srgb,var(--accent) 16%,var(--surface));color:var(--accent)}
.lk-today-ic svg{width:20px;height:20px}
.lk-today-t{flex:1;min-width:12em;line-height:1.35}.lk-today-t .mini{display:block}
@media (prefers-reduced-motion:reduce){.lk-card{transition:none}}
.pp-page.xs-page{display:block;font-size:9.5px;line-height:1.28;padding:26px 30px}
.xs-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;border-bottom:1.5px solid #0F1F3D;padding-bottom:4px;margin-bottom:6px}
.xs-page .xs-head h1{font:700 15px/1.15 Lexend,system-ui,sans-serif;margin:0}
.xs-head p{margin:0;color:#4A576E;font-size:9.5px}
.xs-cols{column-count:3;column-gap:14px;column-rule:1px solid #C6CEDB;column-fill:balance}
.xs-sec{margin:0 0 6px}
.xs-page .xs-sec h2{font:600 10.5px/1.2 Lexend,system-ui,sans-serif;margin:0 0 2px;padding:2px 4px;background:#EEF2F8;border-left:3px solid #0F1F3D;break-after:avoid}
.xs-lv{font-weight:500;font-size:8px;color:#4A576E}
.xs-it{break-inside:avoid;margin:0 0 4px;overflow-wrap:anywhere}
.xs-q{font-weight:700}
.xs-a{color:#1F2A3D}
.xs-x{font-family:"Cambria Math","STIX Two Math",Cambria,"Times New Roman",serif;font-size:10.5px}
.xs-x sup,.xs-x sub{font-size:.72em;line-height:0}
.xs-empty{font-size:12px;max-width:560px}
.xs-head .xs-src{flex-basis:100%;font-size:8px}
.pr-scale .pp-page.xs-page{min-height:1000px}
@media print{#sbPrint .pp-page.xs-page{min-height:0;padding:0}}
`;
document.head.appendChild(css);
})();
