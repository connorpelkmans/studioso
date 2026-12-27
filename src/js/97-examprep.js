/* ===== module: 97-examprep.js ===== */
/* Exam Prep Planner */
(() => {
/*EXAMPREP-START*/
// The Exam Prep planner's engine
const EXAMPREP = (() => {
  const dn = s => { const [y, m, d] = String(s).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const fromDn = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (s, n) => fromDn(dn(s) + n);
  const diff = (a, b) => dn(b) - dn(a);
  const dow = s => new Date(dn(s) * 864e5).getUTCDay();
  const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromDn(dn(s)) === s;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const r5 = v => Math.round(v / 5) * 5;
  const num = v => v !== null && v !== "" && v !== undefined && Number.isFinite(Number(v));
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const fmtMin = m => { m = Math.round(m / 15) * 15; const h = Math.floor(m / 60), mm = m % 60; return h && mm ? `${h}h ${mm}m` : h ? `${h}h` : `${mm}m`; };

  const SHAKY = {weak: 1, ok: 0.35, strong: 0};
  const REVIEWS = {weak: 3, ok: 2, strong: 1};
  const GAPS = [1, 3, 6];
  const TOPIC_CAP = {weak: 150, ok: 100, strong: 60};
  const INTENSITY = {light: 45, normal: 90, intense: 120};
  const HORIZON = 21, HORIZON_EARLY = 28, LEARN_BY = 3, LEARN_BY_EARLY = 5, MAX_TOPICS = 3, MIN_SESSION = 10;
  const KIND_LABEL = {learn: "Learn", cards: "Flashcards", questions: "Practice questions", teach: "Teach-back", recall: "Recall", recap: "Final recap", past: "Timed practice", light: "Light review"};
  const KIND_RANK = {cards: 0, recap: 1, recall: 2, learn: 3, teach: 4, questions: 5, past: 6, light: 7};
  const STYLES = [["mc", "Multiple Choice"], ["short", "Short Answer"], ["calc", "Calculation"], ["essay", "Essay"], ["practical", "Practical"]];

  /* words: normalise, light stemming, aliases */
  const STOP = new Set("a an the of and or to in on for with from by at as is are be vs about this that my your our review study studying exam exams midterm midterms final finals quiz quizzes test tests notes note lecture lectures lec slides slide deck decks flashcards flashcard cards card pdf docx pptx txt copy draft part".split(" "));
  const ALIAS_GROUPS = [["cardiac", "cardio", "heart", "cardiovascular"], ["renal", "kidney", "nephron", "nephro"], ["respiratory", "lung", "pulmonary", "breathing", "resp"], ["nervous", "neuro", "neural", "brain"], ["skeletal", "skeleton", "bone", "osseous", "osteo"], ["muscular", "muscle", "myo"], ["endocrine", "hormone", "hormonal"], ["immune", "immunity", "immunology"], ["integumentary", "skin"], ["lymphatic", "lymph"],
    ["digestive", "gastro", "gi", "gut", "gastrointestinal"], ["derivative", "differentiation", "differentiate"], ["integral", "integration", "integrate"], ["econ", "economic", "economics"], ["psych", "psychology", "psychological"],
    ["bio", "biology", "biological"], ["chem", "chemistry", "chemical"], ["stat", "statistic", "statistics", "stats"], ["chapter", "ch", "chap"], ["photosynthesis", "photosynthetic"], ["respiration", "cellular respiration"],
    ["pharm", "pharmacology", "pharmacologic"], ["anat", "anatomy", "anatomical"], ["physio", "physiology", "physiological"], ["calc", "calculus"], ["alg", "algebra"], ["geo", "geometry"]];
  const ALIAS = {};
  ALIAS_GROUPS.forEach(g => g.forEach(w => { ALIAS[w] = g[0]; }));
  function stem(w){
    if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + "y";
    else if (w.length > 4 && /(sses|xes|ches|shes)$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
    if (w.length > 6 && /ing$/.test(w)) w = w.slice(0, -3);
    else if (w.length > 5 && /ed$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 6 && /ly$/.test(w)) w = w.slice(0, -2);
    return ALIAS[w] || w;
  }
  const strip = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const TOK = new Map();
  function tokens(s, extra){
    const ck = extra ? null : String(s == null ? "" : s);
    if (ck !== null && TOK.has(ck)) return TOK.get(ck).slice();
    const out = [], seen = new Set();
    strip(s).replace(/[^\p{L}\p{N}]+/gu, " ").split(" ").forEach(w => {
      if (!w || STOP.has(w) || (w.length < 2 && !/\d/.test(w))) return;
      let t = stem(w); if (extra && extra[t]) t = extra[t];
      if (!seen.has(t)) { seen.add(t); out.push(t); }
    });
    if (ck !== null) { if (TOK.size > 6000) TOK.clear(); TOK.set(ck, out.slice()); }
    return out;
  }
  const keyOf = s => tokens(s).sort().join(" ") || strip(s).replace(/\s+/g, " ").trim();

  /* topics: parse a pasted list, chapters named in notes */
  function parseTopics(text){
    const seen = new Set(), out = [];
    String(text == null ? "" : text).split(/\r?\n|;|•|·|,/).forEach(line => {
      let s = line.replace(/^\s*(?:[-*–—>]+|\d{1,2}[.)])\s*/, "").replace(/\s+/g, " ").trim();
      s = s.replace(/[<>]/g, "").slice(0, 80).trim();
      if (s.length < 2) return;
      const k = keyOf(s); if (seen.has(k)) return; seen.add(k); out.push(s);
    });
    return out.slice(0, 60);
  }
  function chaptersIn(text){
    const out = [], seen = new Set(), rx = /\b(chapters?|ch\.?|units?|modules?|weeks?|lectures?)\s*(\d{1,2})(?:\s*(?:-|–|—|to|through|&|and)\s*(\d{1,2}))?/gi;
    let m;
    while ((m = rx.exec(String(text || "")))) {
      const word = /^ch/i.test(m[1]) ? "Chapter" : m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase().replace(/s$/, "");
      const a = Number(m[2]), b = m[3] ? Number(m[3]) : a;
      if (b < a || b - a > 14) { const k = word + " " + a; if (!seen.has(k)) { seen.add(k); out.push(k); } continue; }
      for (let n = a; n <= b; n++) { const k = word + " " + n; if (!seen.has(k)) { seen.add(k); out.push(k); } }
    }
    return out.slice(0, 20);
  }
  const cleanName = s => String(s == null ? "" : s).replace(/\.(pdf|docx?|pptx?|txt|md|png|jpe?g|webp|key|pages)$/i, "").replace(/[_]+/g, " ").replace(/^\s*(week|wk|lecture|lec|l)\s*\d+\s*[-:.]*\s*/i, "").replace(/\s+/g, " ").trim().slice(0, 80);
  function headingsOf(text){
    const out = [];
    String(text || "").split(/\r?\n/).slice(0, 80).forEach((l, i) => {
      const s = l.trim(); if (!s) return;
      if (/^#{1,4}\s+\S/.test(s)) out.push(s.replace(/^#+\s*/, ""));
      else if (i === 0 && s.length <= 70) out.push(s);
      else if (s.length <= 60 && s.length > 3 && (/:$/.test(s) || (s === s.toUpperCase() && /[A-Z]{3}/.test(s)))) out.push(s.replace(/:$/, ""));
    });
    return out.slice(0, 12);
  }
  // Topic ideas from what the course already has (no AI)
  function suggestTopics(m){
    m = m || {}; const out = [], seen = new Set();
    // A title is a topic only if it names something to study: not the exam or course itself, not a question to self
    const selfKeys = new Set([m.examTitle, m.courseName, m.courseCode].map(x => keyOf(String(x || ""))).filter(Boolean));
    const NOT_TOPIC = /\?\?|\b(ask|email|whats|what's|idk|tbd|todo|misc|untitled|random|stuff)\b|^(?:my\s+)?(?:[\w&]+\s+){0,2}(exam|midterm|final|quiz)\s*#?\d*$|\btest\s*#?\d+$|^(notes?|new note|study guide|review|cheat ?sheet|formula sheet|slides?|lecture notes?|class notes?)\s*#?\d*$/i;
    const put = (name, src) => { name = cleanName(name).replace(/\s*[!?]{2,}\s*$/, "").replace(/\s+[-–—:]\s*$/, "").trim(); if (name.length < 3) return;
      if (src !== "earlier plan" && src !== "learning objective" && src !== "exam checklist" && (NOT_TOPIC.test(name) || selfKeys.has(keyOf(name)) || ((src === "file" || src === "note" || src === "deck") && /\b(study guide|review sheet|review guide|cheat ?sheet|formula sheet|midterm|final exam|practice (exam|test)|past paper)\b/i.test(name)))) return; const k = keyOf(name); if (!k || seen.has(k)) return; seen.add(k); out.push({name, src}); };
    (m.prior || []).forEach(n => put(n, "earlier plan"));
    (m.objectives || []).forEach(n => put(n, "learning objective"));
    (m.checklist || []).forEach(n => put(n, "exam checklist"));
    chaptersIn(m.examNotes).concat(chaptersIn(m.reading)).forEach(n => put(n, "exam notes"));
    // A one-line reminder ("Ask about…", "Bring calculator…") isn't something to study
    const REMIND = /^(ask|email|e-mail|bring|remember|call|buy|print|submit|pick up|text|message|book|check if|find out|reply|don'?t forget|todo|to do)\b/i;
    // Nor is a word about the exam itself ("Cumulative.", "Closed book"), or a sentence naming chapters (already listed above)
    const ABOUT = /^(non-?)?(cumulative|comprehensive|open[- ]?book|closed[- ]?book|open[- ]?notes?|closed[- ]?notes?|in[- ]?class|in[- ]?person|online|take[- ]?home|multiple[- ]choice|no calculators?|calculators? allowed|(\d+\s*)?(min(ute)?s?|hours?|hrs?|questions?|pages?)( long)?|(\d+\s*)?(mc|mcq|mcqs|saq|saqs|frq|frqs|dbq|leq|t\/f|true\/false|short answers?|essays?|multiple[- ]choice|free[- ]response|problems?)(\s*(\+|and|,|&)\s*\d+\s*[a-z\/ -]+)*)$/i;
    // the exam's notes, one sentence or line at a time ("Cumulative. Ch. 1-11. Bring model kit." is three)
    // (a full stop after a short form such as "Ch." or "Dr." doesn't end a sentence)
    String(m.examNotes || "").replace(/\b(ch|chs|chap|pp|pg|vs|dr|prof|fig|eq|sec|no|approx|e\.g|i\.e)\.(?=\s)/gi, "$1\u0001").split(/\n|;|•|\.\s+(?=[A-Z\d])/)
      .map(s => s.replace(/\u0001/g, ".").replace(/^[\s\-*\d.)]+/, "").replace(/[.!]+$/, "").trim())
      .filter(s => s.length > 2 && s.length < 70 && !chaptersIn(s).length && !REMIND.test(s) && !ABOUT.test(s)).forEach(n => put(n, "exam notes"));
    const studyNote = n => { const lines = String(n.text || "").split("\n").map(l => l.trim()).filter(Boolean); return lines.length > 1 || !(REMIND.test(lines[0] || "") || /\?\s*$/.test(lines[0] || "")); };
    const notes = (m.notes || []).filter(studyNote);
    // A deck a suggested note already links ([[Heart Terms]]) is that note's material, not a topic of its own
    const linked = new Set(); notes.forEach(n => { if (headingsOf(n.text)[0]) (String(n.text || "").match(/\[\[([^\]]+)\]\]/g) || []).forEach(x => linked.add(keyOf(x.slice(2, -2)))); });
    (m.decks || []).filter(d => !linked.has(keyOf(String(d.name || "")))).forEach(d => { put(String(d.name || "").replace(/\b(deck|flashcards?|cards)\b/gi, ""), "deck"); const tagc = {}; (d.tags || []).forEach(t => { tagc[t] = (tagc[t] || 0) + 1; }); (d.cards || []).forEach(c => (c.tags || []).forEach(t => { tagc[t] = (tagc[t] || 0) + 1; })); Object.keys(tagc).sort((a, b) => tagc[b] - tagc[a]).slice(0, 6).forEach(t => put(t, "deck tag")); });
    notes.forEach(n => { const h = headingsOf(n.text); if (h[0]) put(h[0], "note"); });
    (m.files || []).forEach(f => put(f.name, "file"));
    return out.slice(0, 24);
  }

  /* matching material to a topic */
  // a document's words, and the first 6 letters of its long words, so a word near another ("skeletal", "skeleton") still finds it
  const P6 = set => { const p = new Set(); set.forEach(w => { if (w.length >= 7) p.add(w.slice(0, 6)); }); return p; };
  function mkDoc(title, body, extra){ const t = new Set(tokens(title + " " + (extra || ""), null)), b = new Set(tokens(body || "", null)); return {t, b, tp: P6(t), bp: P6(b)}; }
  const inT = (d, w) => d.t.has(w) || (w.length >= 7 && !!d.tp && d.tp.has(w.slice(0, 6)));
  const inD = (d, w) => inT(d, w) || d.b.has(w) || (w.length >= 7 && !!d.bp && d.bp.has(w.slice(0, 6)));
  // words that many topics share ("Reproductive system", "Urinary system"): on their own they never make a match, so a topic
  // needs at least one of its own words in the material (unless it has none, like "Systems")
  const GENERIC = new Set("system systems unit units chapter chapters balance function functions structure structures process processes basic basics intro introduction overview part parts type types concept concepts principle principles theory section sections module modules topic topics week weeks control regulation disorder disorders".split(" ").map(w => stem(w)));
  const core = T => T.filter(w => !GENERIC.has(w));
  function scoreDoc(T, d){
    if (!T.length) return 0;
    const C = core(T); if (C.length && !C.some(w => inD(d, w))) return 0;
    let ti = 0, bi = 0; T.forEach(w => { if (inT(d, w)) ti++; if (inD(d, w)) bi++; });
    const tS = ti / T.length, bS = bi / T.length;
    return tS + 0.5 * bS + (T.length >= 2 && bS === 1 ? 0.2 : 0);
  }
  const SCORE_OK = 0.6;
  // courseId scoping
  const scoped = (cid, courseId, score) => (cid || "") === (courseId || "") ? score >= SCORE_OK : !cid ? score >= 1.2 : false;
  function matchTopic(name, mat, courseId){
    const T = tokens(name), out = {decks: [], notes: [], quizzes: [], files: []};
    if (!T.length || !mat) return out;
    (mat.decks || []).forEach(d => {
      const cards = d.cards || [], nameDoc = mkDoc(d.name, "", (d.tags || []).join(" "));
      let s = scoreDoc(T, nameDoc), cardIds = null;
      const need = Math.max(1, Math.ceil(T.length / 2));
      const C = core(T);
      const hit = cards.filter(c => { const cd = mkDoc((c.front || "") + " " + (c.tags || []).join(" "), c.back || ""); if (C.length && !C.some(w => inD(cd, w))) return false; let n = 0; T.forEach(w => { if (inD(cd, w)) n++; }); return n >= need && (T.length < 2 || n >= 2 || cd.t.size <= 2 || T.length === 2); });
      if (s < SCORE_OK && cards.length && (hit.length >= 3 || hit.length / cards.length >= 0.25)) { s = 0.7 + Math.min(0.3, hit.length / cards.length / 2); cardIds = hit.map(c => c.id).slice(0, 300); }
      if (scoped(d.courseId, courseId, s)) out.decks.push({k: "deck", id: d.id, title: d.name, total: cardIds ? cardIds.length : cards.length, cardIds, score: Math.round(s * 100) / 100});
      (d.quizzes || []).forEach(q => { const qs = scoreDoc(T, mkDoc(q.title || d.name, "", "")); const sc = Math.max(qs, s >= SCORE_OK && !cardIds ? s * 0.8 : 0); if (scoped(d.courseId, courseId, sc)) out.quizzes.push({k: "quiz", id: q.id, deckId: d.id, title: q.title || d.name, score: Math.round(sc * 100) / 100}); });
    });
    (mat.notes || []).forEach(n => {
      const hs = headingsOf(n.text), s = scoreDoc(T, mkDoc(hs.join(" "), String(n.text || "").slice(0, 3000), ""));
      if (scoped(n.courseId, courseId, s)) out.notes.push({k: "note", id: n.id, title: (hs[0] || String(n.text || "").split("\n")[0] || "Note").slice(0, 60), score: Math.round(s * 100) / 100});
    });
    (mat.files || []).forEach(f => {
      const s = scoreDoc(T, mkDoc(cleanName(f.name), "", ""));
      if (scoped(f.courseId, courseId, s)) out.files.push({k: "file", id: f.id, title: f.name, score: Math.round(s * 100) / 100});
    });
    const own = new Set([].concat((mat.decks || []), (mat.notes || []), (mat.files || [])).filter(x => (x.courseId || "") === (courseId || "")).map(x => x.id));
    ["decks", "notes", "quizzes", "files"].forEach(k => out[k].sort((a, b) => (b.score + (own.has(b.deckId || b.id) ? 0.1 : 0)) - (a.score + (own.has(a.deckId || a.id) ? 0.1 : 0)) || String(a.title).localeCompare(String(b.title))));
    out.decks = out.decks.slice(0, 2); out.notes = out.notes.slice(0, 3); out.quizzes = out.quizzes.slice(0, 2); out.files = out.files.slice(0, 2);
    return out;
  }
  const flatLinks = m => m.decks.concat(m.notes, m.quizzes, m.files);
  /* Is a text about a topic? One of the topic's own words (not the ones many topics share, like "system"; a topic of only shared
     words keeps them), or a near or alias form of it, is in the text. The one test Teach It Back and the Prep Plan share. */
  function about(name){
    const T = tokens(name), C = core(T), W = C.length ? C : T;
    return text => { if (!W.length) return false; const d = mkDoc(String(text == null ? "" : text).slice(0, 6000), "", ""); return W.some(w => inT(d, w)); };
  }

  /* instruction lines */
  const has = (style, k) => (style || []).includes(k);
  function questionLine(t, style){
    if (has(style, "calc")) return `Work 6 practice problems on ${t} without notes, then check every step.`;
    if (has(style, "essay")) return `Plan two essay answers on ${t}: a thesis and three supporting points each, then check against your notes.`;
    if (has(style, "practical")) return `Talk through the practical steps for ${t} from memory, then check the details.`;
    if (has(style, "short")) return `Write short answers to 5 questions on ${t} from memory, then mark them against your notes.`;
    return `Do 15 multiple-choice questions on ${t} without notes, 5 at a time, then review every miss.`;
  }
  const pick = (links, k) => (links || []).find(l => l.k === k);
  function textFor(kind, t, o){
    const name = t ? t.name : "", L = (t && t.links) || [], deck = pick(L, "deck"), note = pick(L, "note"), quiz = pick(L, "quiz"), file = pick(L, "file");
    switch (kind) {
      case "learn": return note ? `Read your note “${note.title}” on ${name}, then close it and write what you remember.` : file ? `Read ${file.title} for ${name}, then write the key points from memory.` : `Go through your notes and slides on ${name}, then write the key points from memory.`;
      case "cards": return deck ? `Review deck ${deck.title}: ${o.n ? (o.dueToday ? o.n + " card" + (o.n === 1 ? "" : "s") + " due" : "about " + plural(o.n, "card")) : "all the cards"}.` : `Quiz yourself on ${name} with flashcards.`;
      case "questions": return quiz ? `Take the quiz “${quiz.title}” on ${name}, then review every miss.` : questionLine(name, o.style);
      case "teach": return has(o.style, "essay") ? `Outline an essay answer on ${name} from memory, then fix the gaps.` : `Teach ${name} out loud, or fill a one-page summary sheet, as if explaining it to a friend.`;
      case "recall": return `Without notes, write everything you remember about ${name}, then check and fix the gaps.`;
      case "recap": return deck ? `Quick pass through deck ${deck.title} on ${name}, then say the key points aloud.` : `Skim your summary of ${name} and recite the key points from memory.`;
      case "past": return has(o.style, "calc") ? "Timed practice: work a full past paper or problem set in the exam time limit, then mark it." : has(o.style, "essay") ? "Timed practice: write one full essay answer in the exam time limit, then check it against your notes." : "Timed practice: do a past paper or mock test in the exam time limit, without notes, then mark it.";
      case "light": return `Light review only: skim your summary${o.names && o.names.length ? " of " + o.names.join(", ") : ""}, then stop early and get a good night’s sleep. No new material.`;
    }
    return "";
  }
  const matOf = (kind, t) => {
    const L = (t && t.links) || [], deck = pick(L, "deck"), note = pick(L, "note"), quiz = pick(L, "quiz"), file = pick(L, "file");
    if (kind === "cards") return deck || null;
    if (kind === "questions") return quiz || deck || null;
    if (kind === "learn") return note || file || deck || null;
    if (kind === "recap") return deck || note || null;
    if (kind === "teach" || kind === "recall") return note || deck || null;
    return null;
  };

  /* the plan */
  function simplePlace(windows, items){
    const slots = []; let wi = 0, cur = windows.length ? windows[0].s : 0;
    items.forEach(it => {
      while (wi < windows.length && windows[wi].e - Math.max(cur, windows[wi].s) < Math.min(15, it.min)) { wi++; cur = wi < windows.length ? windows[wi].s : 0; }
      if (wi >= windows.length) return;
      const s = Math.max(cur, windows[wi].s), e = Math.min(windows[wi].e, s + it.min);
      slots.push({id: it.id, s, e, min: e - s}); cur = e + 5;
    });
    return {slots};
  }
  function plan(inp){
    inp = inp || {};
    const today = inp.today, due = inp.due, warnings = [];
    const empty = (err, w) => ({sessions: [], dropped: [], warnings: w ? [w] : [], err, crash: false, offers: [], summary: {days: 0, minutes: 0, topics: 0}});
    if (!isDate(today) || !isDate(due)) return empty("date", "Pick the exam date first.");
    if (due <= today) return empty("past", due === today ? "The exam is today, so there's no day left to plan before it." : "That exam date has passed.");
    const intensity = clamp(Math.round(num(inp.intensity) ? Number(inp.intensity) : INTENSITY.normal), 15, 300), style = Array.isArray(inp.style) ? inp.style : [];
    // inp.early: front-load (a longer horizon, and every topic first learned 5+ days out); inp.favor "questions": more practice questions
    const early = !!inp.early, favorQ = inp.favor === "questions";
    const last = add(due, -1), horizon = inp.horizon || (early ? HORIZON_EARLY : HORIZON);
    let start = inp.start && isDate(inp.start) && inp.start > today ? inp.start : today;
    if (!(inp.start && isDate(inp.start)) && diff(start, due) > horizon) start = add(due, -horizon);
    if (start > last) start = last;
    const stats = {blocked: 0, heavy: 0, pref: 0};
    const buildDays = usePref => {
      const out = [], pd = usePref && Array.isArray(inp.days) && inp.days.length && inp.days.length < 7 ? inp.days : null;
      stats.blocked = stats.heavy = stats.pref = 0;
      for (let d = start; d <= last; d = add(d, 1)) {
        const info = (inp.dayInfo && inp.dayInfo(d)) || {};
        if (pd && !pd.includes(dow(d))) { stats.pref++; continue; }
        let cap = info.cap == null ? intensity : Math.min(intensity, Math.floor(Number(info.cap)));
        if (info.blocked || !(cap >= 15)) { stats.blocked++; continue; }
        const heavy = !!info.crunch || (Number(info.load) || 0) >= 4;
        let free = info.cap == null ? Math.max(intensity, 240) : Math.floor(Number(info.cap));
        if (heavy) { cap = Math.max(20, Math.round(cap * 0.6)); free = Math.max(cap, Math.round(free * 0.6)); stats.heavy++; }
        out.push({date: d, cap, free, heavy, windows: info.windows || null, used: 0, topics: [], items: []});
      }
      return out;
    };
    let days = buildDays(true);
    if (!days.length && Array.isArray(inp.days) && inp.days.length) { days = buildDays(false); if (days.length) warnings.push("None of your chosen study days is free before the exam, so other days are used."); }
    if (!days.length) return empty("nodays", "Every day before the exam is blocked or has less than 15 minutes free. Free up some time, or lower the intensity.");

    let lightDay = null, restDay = false;
    if (inp.rest && days.length >= 4 && days[days.length - 1].date === last) { days.pop(); restDay = true; }
    // only the day before the exam (or before the rest day): "stop early and get a good night's sleep" four days out is a study day lost
    if (inp.light !== false && days.length >= 3 && days[days.length - 1].date === (restDay ? add(last, -1) : last)) lightDay = days[days.length - 1];
    const reg = days.filter(d => d !== lightDay);
    // (with one study day left, every topic has to fit on it: as many as hold a 20-minute session each)
    const maxT = reg.length === 1 ? Math.max(MAX_TOPICS, Math.floor(reg[0].cap / (MIN_SESSION * 2))) : intensity <= 60 ? 2 : MAX_TOPICS;
    /* inp.need: the minutes of study this exam still needs (the planner's own estimate, less sessions already done). When the
       chosen intensity can't hold it, the days take more of their free time, up to what each has, so a 22% final needing
       10 hours doesn't get a 5-hour plan; and each topic's share grows to match (below). */
    const need = num(inp.need) && Number(inp.need) > 0 ? Number(inp.need) : 0;
    if (need) for (let pass = 0; pass < 3; pass++) {
      const have = reg.reduce((s2, d) => s2 + d.cap, 0) * 0.92, short = need - have, open = reg.filter(d => d.free > d.cap);
      if (short <= 5 || !open.length) break;
      const each = short / 0.92 / open.length;
      open.forEach(d => { d.cap = Math.min(d.free, Math.max(d.cap, r5(d.cap + each))); });
    }

    const doneL = Array.isArray(inp.done) ? inp.done : [];
    const T0 = (inp.topics || []).filter(t => t && String(t.name || "").trim()).map((t, i) => {
      const id = t.id || "t" + i, mine = doneL.filter(x => x.topicId === id);
      return {id, name: String(t.name).trim(), conf: SHAKY[t.conf] != null ? t.conf : "ok", w: num(t.weight) && Number(t.weight) > 0 ? Number(t.weight) : null, pri: t.pri === "high" ? 1.3 : t.pri === "low" ? 0.75 : 1, links: Array.isArray(t.links) ? t.links : [], i,
        learned: !!t.done || mine.some(x => x.kind === "learn"), revs: mine.filter(x => ["cards", "recall", "questions", "teach"].includes(x.kind)).length, doneMin: mine.reduce((s, x) => s + (Number(x.min) || 0), 0), lastDone: mine.map(x => x.date).sort().pop() || ""};
    });
    if (!T0.length) T0.push({id: "t0", name: inp.examTitle || "the exam", conf: "ok", w: null, pri: 1, links: [], i: 0, learned: false, revs: 0, doneMin: 0, lastDone: ""});
    const known = T0.filter(t => t.w); const meanW = known.length ? known.reduce((s, t) => s + t.w, 0) / known.length : 1;
    T0.forEach(t => {
      // no weight given: how heavily the material seems to test it (found by AI) counts instead
      const w = t.w || meanW * t.pri;
      t.score = w * (1 + SHAKY[t.conf]) * (t.learned ? 0.6 : 1) * Math.max(0.2, 1 - t.doneMin / 120);
      t.cap = TOPIC_CAP[t.conf] * clamp(w / meanW, 0.7, 1.6) * (t.learned ? 0.6 : 1);
      t.mv = t.learned ? 20 : 30;
    });

    /* The Mock Exam is booked: an exam 6 or more days away always gets one timed practice run (a Mock Exam), about 5 days before
       it, so there's time to work on what it shows; a final or an exam worth 25% or more (inp.mock2) gets a second one 2 days before.
       The day nearest the target with room for it is taken (4 or 6 days before when the 5th is blocked or full, then 3 or 7).
       A closer exam keeps the old rule: one run 3 to 5 days out when there are enough days and topics. */
    let paper = null, paper2 = null;
    const paperMin = d => Math.min(d.cap - d.used, clamp(r5(0.75 * intensity), 45, 90));
    const book = (target, near, not) => {
      const cand = reg.filter(d => d !== not && Math.abs(diff(d.date, due) - target) <= near && paperMin(d) >= 40)
        .sort((a, b) => Math.abs(diff(a.date, due) - target) - Math.abs(diff(b.date, due) - target) || (a.heavy - b.heavy) || (diff(b.date, due) - diff(a.date, due)))[0];
      if (!cand) return null;
      const min = paperMin(cand); cand.used += min; cand.items.push({kind: "past", min, topics: [], text: textFor("past", null, {style}), mat: null});
      return {day: cand, min};
    };
    // a timed run already done counts: a re-plan doesn't book it again
    const pastDone = doneL.filter(x => x.kind === "past").length;
    if (inp.paper !== false && diff(today, due) >= 6) {
      if (!pastDone) paper = book(5, 1, null) || book(5, 2, null);
      if (inp.mock2 && pastDone < 2) paper2 = book(2, 0, paper && paper.day) || book(2, 1, paper && paper.day);
    } else if (inp.paper !== false && !pastDone && inp.hadPast) {
      // the plan had a timed run that was missed: it's booked again, as close as the exam now is
      paper = book(3, 1, null) || book(2, 1, null);
    } else if ((favorQ ? reg.length >= 3 : reg.length >= 5 && T0.length >= 2) && inp.paper !== false && !pastDone) {
      const cand = reg.filter(d => diff(d.date, due) >= 3 && diff(d.date, due) <= 5).sort((a, b) => (a.heavy - b.heavy) || (b.cap - a.cap) || (a.date < b.date ? 1 : -1))[0];
      const min = cand ? Math.min(cand.cap, clamp(r5(0.75 * intensity), 45, 90)) : 0;
      if (cand && min >= 40) { paper = {day: cand, min}; cand.used += min; cand.items.push({kind: "past", min, topics: [], text: textFor("past", null, {style}), mat: null}); }
    }
    let lightMin = 0;
    if (lightDay) lightMin = Math.min(lightDay.cap, clamp(r5(0.4 * intensity), 15, 30));

    const B = reg.reduce((s, d) => s + d.cap, 0) - (paper ? paper.min : 0) - (paper2 ? paper2.min : 0);
    const TB = Math.max(0, B * 0.92);
    let active = T0.slice(), dropped = [];
    while (active.length > 1 && active.reduce((s, t) => s + t.mv, 0) > TB) {
      const lo = active.slice().sort((a, b) => a.score - b.score || b.i - a.i)[0];
      active = active.filter(t => t !== lo); dropped.push({id: lo.id, name: lo.name, reason: "time"});
    }
    const sumScore = active.reduce((s, t) => s + t.score, 0) || 1;
    // (the topics' share of what the exam needs, less the timed runs and the light day: more minutes for each when needed)
    const topicNeed = need - (paper ? paper.min : 0) - (paper2 ? paper2.min : 0) - lightMin, capSum = active.reduce((s2, t) => s2 + t.cap, 0) || 1;
    const stretch = need ? clamp(topicNeed / capSum, 1, 2.5) : 1;
    if (stretch > 1) active.forEach(t => { t.cap *= stretch; });
    active.forEach(t => { t.min = clamp(r5(t.score / sumScore * TB), t.mv, Math.max(t.mv, r5(t.cap))); });
    const nDays = reg.length + (lightDay ? 1 : 0);
    const crash = nDays <= 3 || dropped.length > 0;

    active.forEach(t => {
      const deck = pick(t.links, "deck"), quiz = pick(t.links, "quiz");
      let learnMin = t.learned ? 0 : clamp(r5(t.min * 0.4), 20, r5(60 * Math.min(stretch, 1.5))), recapMin = clamp(r5(t.min * 0.12), 10, 20);
      if (t.min < learnMin + recapMin) { learnMin = t.learned ? 0 : Math.max(15, t.min - 10); recapMin = Math.max(10, Math.min(recapMin, t.min - learnMin)); }
      const restM = t.min - learnMin - recapMin;
      const revMax = r5(40 * Math.min(stretch, 1.75));
      // (a stretched plan adds a review when the time won't fit in the usual ones, as long as the days can hold it)
      // (reviews already done count: a re-plan adds the ones still to come, not all of them again)
      let nRev = Math.max(0, REVIEWS[t.conf] - t.revs);
      if (stretch > 1 && restM > nRev * revMax) nRev = Math.min(nRev + 2, Math.ceil(restM / revMax), Math.max(nRev, reg.length - 2), GAPS.length);
      while (nRev > 0 && (restM / nRev < 10 || nRev > Math.floor(restM / 10))) nRev--;
      const revMin = nRev ? clamp(r5(restM / nRev), 10, revMax) : 0;
      const seq = t.conf === "strong" ? [quiz || favorQ ? "questions" : deck ? "cards" : "recall"] : [deck ? "cards" : "recall", "questions", favorQ ? "questions" : "teach"];
      t.touches = {learn: learnMin, recap: recapMin, reviews: Array.from({length: nRev}, (_, k) => ({kind: seq[(k + t.revs) % seq.length], min: revMin}))};
    });

    const fit = (d, t, min, floor) => {
      if (d.topics.includes(t.id) || d.topics.length >= maxT) return 0;
      const room = d.cap - d.used; if (room < Math.max(MIN_SESSION, floor || MIN_SESSION)) return 0;
      return Math.min(min, Math.floor(room / 5) * 5 || room);
    };
    const putIn = (d, t, kind, min) => {
      const n = (kind === "cards" || kind === "recap") && pick(t.links, "deck") ? cardsFor(t, d.date) : null;
      const s = {kind, min, topics: [t.id], text: textFor(kind, t, {n: n && n.n, dueToday: n && n.dueToday, style}), mat: matOf(kind, t), n: n ? n.n : 0};
      if (kind === "cards" && n && n.n) { const want = clamp(r5(n.n * 0.5), 10, 40); s.min = Math.min(s.min, Math.max(10, want)); }
      d.used += s.min; d.topics.push(t.id); d.items.push(s); return s;
    };
    const cardsFor = (t, date) => {
      const deck = pick(t.links, "deck"); if (!deck) return null;
      const total = num(deck.total) ? Number(deck.total) : 0, due = num(deck.due) ? Number(deck.due) : 0;
      const dueToday = date === today && due > 0;
      return {n: dueToday ? due : Math.max(due, Math.min(60, Math.ceil(total * 0.4))), dueToday};
    };
    const byOrder = (arr, pred) => [arr.filter(d => !d.heavy && pred(d)), arr.filter(d => d.heavy && pred(d))];
    const firstFit = (cands, t, min, floor) => { for (const g of cands) for (const d of g) { const m = fit(d, t, min, floor); if (m) return {d, m}; } return null; };

    const order = active.slice().sort((a, b) => b.score - a.score || a.i - b.i);
    const learnDate = {}, lastTouch = {};
    const nL = Math.max(1, Math.ceil(reg.length * 0.55));
    const learnEarly = early ? reg.filter(d => diff(d.date, due) >= LEARN_BY_EARLY) : [];
    const learnLimit = reg.filter(d => diff(d.date, due) >= LEARN_BY);
    const learnPool = learnEarly.length >= 2 ? learnEarly : learnLimit.length ? learnLimit : reg;
    const noRoom = [];
    order.forEach((t, i) => {
      if (t.learned) { lastTouch[t.id] = t.lastDone && t.lastDone >= start ? t.lastDone : add(start, -1); return; }
      const target = Math.min(learnPool.length - 1, Math.floor(i * Math.min(nL, learnPool.length) / order.length));
      const idxs = learnPool.map((d, k) => k).sort((a, b) => (Math.abs(a - target) - Math.abs(b - target)) || a - b).sort((a, b) => (a < target) - (b < target));
      const ordered = idxs.map(k => learnPool[k]);
      const hit = firstFit([ordered.filter(d => !d.heavy), ordered.filter(d => d.heavy)], t, t.touches.learn, 15);
      if (!hit) { noRoom.push(t); return; }
      putIn(hit.d, t, "learn", hit.m); learnDate[t.id] = hit.d.date; lastTouch[t.id] = hit.d.date;
    });
    noRoom.forEach(t => { active = active.filter(x => x !== t); dropped.push({id: t.id, name: t.name, reason: "room"}); });
    order.filter(t => active.includes(t)).forEach(t => {
      let anchor = learnDate[t.id] || lastTouch[t.id];
      t.touches.reviews.forEach((rv, k) => {
        const target = add(anchor, GAPS[k]);
        const after = d => d.date > lastTouch[t.id];
        const fwd = reg.filter(d => d.date >= target && after(d)), back = reg.filter(d => d.date < target && after(d)).reverse();
        const near = fwd.filter(d => diff(target, d.date) <= 2);
        const hit = firstFit([near.filter(d => !d.heavy), fwd.filter(d => !d.heavy), near, fwd, back], t, rv.min, MIN_SESSION);
        if (!hit) return;
        putIn(hit.d, t, rv.kind, hit.m); lastTouch[t.id] = hit.d.date;
      });
    });
    const recapPool = reg.filter(d => diff(d.date, due) <= 3).length ? reg.filter(d => diff(d.date, due) <= 3) : reg.slice(-2);
    order.filter(t => active.includes(t)).forEach(t => {
      const after = d => d.date > (lastTouch[t.id] || "");
      const late = recapPool.filter(after).slice().reverse(), any = reg.filter(after).slice().reverse();
      const hit = firstFit([late.filter(d => !d.heavy), late, any], t, t.touches.recap, MIN_SESSION);
      if (hit) { putIn(hit.d, t, "recap", hit.m); lastTouch[t.id] = hit.d.date; }
    });
    /* What a topic's sessions couldn't place (its reviews need a later day, and an exam a day or two away has none) goes into
       that topic's own sessions where their day still has room, latest first. Without it a close exam got a fraction of the
       free time it has ("1h of study, needs 9h 45m" with hours free today). Card sessions keep their size (it's the cards due). */
    order.filter(t => active.includes(t)).forEach(t => {
      const mine = []; let placed = 0;
      reg.forEach(d => d.items.forEach(it => { if ((it.topics || [])[0] === t.id) { placed += it.min; if (it.kind !== "cards") mine.push({d, it}); } }));
      let miss = r5(t.min - placed);
      for (const {d, it} of mine.reverse()) {
        if (miss < 5) break;
        // (a last look stays short once the topic's reviews are done: an hour of "skim your summary" helps nobody)
        const add = Math.min(miss, Math.floor((d.cap - d.used) / 5) * 5, it.kind === "recap" && t.revs >= REVIEWS[t.conf] ? 20 - it.min : miss); if (add <= 0) continue;
        it.min += add; d.used += add; miss -= add;
      }
    });
    if (lightDay && lightMin) {
      const top = active.slice().sort((a, b) => b.score - a.score).slice(0, 3).map(t => t.name);
      lightDay.items.push({kind: "light", names: top, min: lightMin, topics: active.slice().sort((a, b) => b.score - a.score).slice(0, 3).map(t => t.id), text: textFor("light", null, {names: top}), mat: null});
      lightDay.used += lightMin;
    }

    const sessions = [], tById = {}; T0.forEach(t => { tById[t.id] = t; });
    days.forEach(d => {
      d.items.sort((a, b) => (KIND_RANK[a.kind] - KIND_RANK[b.kind]) || (tById[(b.topics || [])[0]] ? tById[b.topics[0]].score : 0) - (tById[(a.topics || [])[0]] ? tById[a.topics[0]].score : 0));
      let slots = null;
      if (d.windows && d.windows.length) {
        const items = d.items.map((s, i) => ({id: i, min: s.min})), res = (inp.place || simplePlace)(d.windows, items);
        slots = {}; (res.slots || []).forEach(x => { const c = slots[x.id]; if (!c) slots[x.id] = {s: x.s, e: x.e}; else c.e = Math.max(c.e, x.e); });
      }
      d.items.forEach((s, i) => {
        const t = s.topics && s.topics[0] ? tById[s.topics[0]] : null;
        sessions.push({id: d.date + "|" + (s.topics || []).join("+") + "|" + s.kind, date: d.date, kind: s.kind, min: s.min, topicIds: s.topics || [], topic: s.kind === "light" ? (s.names || []).join(", ") : t ? t.name : "", text: s.text, mat: s.mat || null, n: s.n || 0,
          gen: s.kind === "questions" && !(s.mat && s.mat.k === "quiz"), slot: slots && slots[i] ? slots[i] : null});
      });
    });
    sessions.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const dropNames = dropped.map(x => x.name);
    if (dropped.length) warnings.unshift(`Not enough time to cover everything. Dropped: ${dropNames.join(", ")}.`);
    if (crash && diff(today, due) <= 3) warnings.push(`The exam is ${diff(today, due) === 1 ? "tomorrow" : "in " + diff(today, due) + " days"}, so this is a crash plan: shaky and high-weight topics first.`);
    if (stats.blocked) warnings.push(`${plural(stats.blocked, "day")} before the exam ${stats.blocked === 1 ? "is" : "are"} blocked or too full, so no sessions there.`);
    if (stats.heavy) warnings.push(`${plural(stats.heavy, "busy day")} got shorter sessions because of other deadlines.`);
    if (restDay) warnings.push("The day before the exam is kept free as a rest day.");
    { const got = sessions.reduce((s2, x) => s2 + x.min, 0); if (need && got < need * 0.8) warnings.push(`This plan has ${fmtMin(got)} of study, and this exam needs about ${fmtMin(need)}. There isn't more free time before it: start sooner, or free up some time.`); }
    const per = {}; sessions.forEach(s => s.topicIds.forEach(id => { const p = per[id] = per[id] || {min: 0, n: 0}; p.min += s.min; p.n++; }));
    const offers = active.filter(t => !t.links.length).map(t => ({topicId: t.id, name: t.name, text: `No material for ${t.name}: make flashcards from your notes`}));
    return {sessions, dropped, warnings, crash, offers, err: "", summary: {days: new Set(sessions.map(s => s.date)).size, minutes: sessions.reduce((s, x) => s + x.min, 0), topics: active.length, perTopic: per, restDay, light: !!lightDay, paper: paper ? paper.day.date : "", paper2: paper2 ? paper2.day.date : ""}};
  }

  /* progress: coverage and readiness */
  function readiness(o){
    o = o || {}; const topics = o.topics || [], sess = o.sessions || [], decks = o.decks || {}, quiz = o.quiz || {}, checks = o.checks || {}, size = num(o.size) ? clamp(Number(o.size), 0, 1) : 1;
    const prior = {weak: 0.1, ok: 0.2, strong: 0.35};
    const doneS = sess.filter(s => s.done || Number(s.part) >= 5), ev = {sessions: doneS.length, cards: 0, quizzes: 0, checks: 0};
    const byTopic = {}; let wsum = 0, rsum = 0;
    topics.forEach(t => {
      // a session counts in full once it's done; before that, the time actually focused on it counts, up to its length
      const mine = sess.filter(s => (s.topicIds || []).includes(t.id)), planned = mine.reduce((a, s) => a + (s.min || 0), 0), got = mine.reduce((a, s) => a + (s.done ? (s.min || 0) : Math.min(s.min || 0, Math.max(0, Number(s.part) || 0))), 0);
      // o.size: how much of the study the exam needs the plan holds (1 when it's enough), so all of a short plan isn't all of the work
      const cov = t.done && !planned ? 1 : planned ? Math.min(1, got / planned) * size : 0;
      const links = t.links || [], ds = links.filter(l => l.k === "deck" && decks[l.id] && decks[l.id].mastery > 0), qs = links.filter(l => l.k === "quiz" && quiz[l.id] != null);
      const mastery = ds.length ? ds.reduce((a, l) => a + decks[l.id].mastery, 0) / ds.length : null, qz = qs.length ? qs.reduce((a, l) => a + quiz[l.id], 0) / qs.length / 100 : null;
      // a check of the topic itself (Quick Check, Teach It Back, Listen, solved problems): o.checks[topic id], 0 to 100
      const ck = num(checks[t.id]) ? clamp(Number(checks[t.id]), 0, 100) / 100 : null;
      if (mastery != null) ev.cards++; if (qz != null) ev.quizzes++; if (ck != null) ev.checks++;
      let parts = [[cov, 0.5]]; if (mastery != null) parts.push([mastery, 0.3]); if (qz != null) parts.push([qz, 0.2]); if (ck != null) parts.push([ck, 0.25]);
      // evidence that isn't there yet (no flashcards, no quiz) holds half its share back: doing the sessions shows the work, not
      // what you can recall, so sessions alone top out in the mid-70s and the rest is shown with cards and quizzes
      const missing = (mastery == null ? 0.3 : 0) + (qz == null ? 0.2 : 0);
      const ws = parts.reduce((a, p) => a + p[1], 0) + missing / 2, r0 = parts.reduce((a, p) => a + p[0] * p[1], 0) / ws;
      const base = t.done ? 0.6 : prior[t.conf] != null ? prior[t.conf] : 0.2;
      const r = clamp(base + (1 - base) * r0, 0, 1);
      byTopic[t.id] = {cov: Math.round(cov * 100), pct: Math.round(r * 100), mastery: mastery == null ? null : Math.round(mastery * 100), quiz: qz == null ? null : Math.round(qz * 100), check: ck == null ? null : Math.round(ck * 100)};
      const w = num(t.weight) && Number(t.weight) > 0 ? Number(t.weight) : 1; wsum += w; rsum += w * r;
    });
    const gate = ev.sessions > 0 || ev.cards > 0 || ev.quizzes > 0 || ev.checks > 0 || topics.some(t => t.done);
    return {pct: gate && wsum ? Math.round(rsum / wsum * 100) : null, gate, evidence: ev, byTopic};
  }

  /* From readiness to a predicted mark. Readiness above is mostly effort (sessions done), so on its own it can't tell a student who
     knows the topic from one who doesn't. Questions actually answered on a topic (practice quizzes, a Mock Exam, Quick Checks) are a
     direct measure on the exam's own scale, so where there are some they lead: each topic's figure is their share right, plus half
     the remaining gap for each topic's study done after them (by minutes, "full" counts the rest of the plan as done), blended with
     readiness as if readiness were worth PRIOR_N questions. A topic with no answers keeps its readiness.
     o.measured: {topicId: [{right, total, date}]} (each source's latest result); o.sessions as readiness's, with date.
     o.size: as readiness's. o.shift: points to move the effort-based part by (how far this student's past forecasts were off, see calibrate). */
  const PRIOR_N = 6, AFTER_GAIN = 0.5;
  function predict(o){
    o = o || {}; const topics = o.topics || [], sess = o.sessions || [], meas = o.measured || {}, R = o.ready || {byTopic: {}}, shift = num(o.shift) ? Number(o.shift) / 100 : 0, size = num(o.size) ? clamp(Number(o.size), 0, 1) : 1;
    let wsum = 0, psum = 0, nAll = 0; const byTopic = {};
    topics.forEach(t => {
      const b = R.byTopic[t.id]; if (!b) return;
      const r = clamp(b.pct / 100 + shift, 0, 1), ms = (meas[t.id] || []).filter(m => Number(m.total) > 0);
      let p = r, n = 0;
      if (ms.length) {
        n = ms.reduce((a, m) => a + Number(m.total), 0); const right = ms.reduce((a, m) => a + clamp(Number(m.right) || 0, 0, Number(m.total)), 0), m0 = right / n;
        const since = ms.map(m => m.date || "").sort().pop() || "";
        const mine = sess.filter(s => (s.topicIds || []).includes(t.id)), all = mine.reduce((a, s) => a + (s.min || 0), 0);
        const after = all ? mine.filter(s => s.done && s.date && s.date > since).reduce((a, s) => a + (s.min || 0), 0) / all * size : 0;
        const proj = m0 + (1 - m0) * AFTER_GAIN * after;
        p = (n * proj + PRIOR_N * r) / (n + PRIOR_N);
      }
      nAll += n; byTopic[t.id] = {pct: Math.round(p * 100), measured: n};
      const w = num(t.weight) && Number(t.weight) > 0 ? Number(t.weight) : 1; wsum += w; psum += w * p;
    });
    // questions answered are evidence on their own, so they give a figure even before readiness has one
    return {pct: (R.pct == null && !nAll) || !wsum ? null : Math.round(psum / wsum * 100), byTopic, measured: nAll};
  }
  /* How far this student's forecasts have been off: past exams' [forecast, mark] pairs, newest first (up to 3). The mean miss, shrunk
     toward none while there are few (one exam moves it by half), and never more than 25 points. */
  function calibrate(pairs){
    const ps = (pairs || []).filter(p => num(p.forecast) && num(p.got)).slice(0, 3); if (!ps.length) return 0;
    const miss = ps.reduce((a, p) => a + (Number(p.got) - Number(p.forecast)), 0) / ps.length;
    return Math.round(clamp(miss * ps.length / (ps.length + 1), -25, 25));
  }

  /* What the last exam reflection changes in the next plan's defaults (see 97-exam-wrapper.js for what a reflection holds).
     early: started 1-2 days before, the night before, or crammed, and it didn't go as well as hoped: learn new material sooner.
     shaky: felt 15+ points more ready than the mark: new topics start at Shaky, so they get more reviews.
     questions: practice questions worked (70%+ and no overconfidence), or the cards said 15+ points more than the mark (a format gap). */
  function lessonOf(w){
    if (!w || typeof w !== "object") return null;
    const pct = v => num(v) ? Number(v) : null, felt = pct(w.felt), measured = pct(w.measured), mark = pct(w.mark);
    const ms = Array.isArray(w.methods) ? w.methods : [], has = k => ms.includes(k);
    const over = felt != null && mark != null && felt - mark >= 15;
    const late = w.start === "short" || w.start === "night" || (has("cram") && !has("spaced"));
    const out = {};
    if (late && (mark == null || mark < 80 || over)) out.early = w.start === "night" || w.start === "short" ? w.start : "cram";
    if (over) out.shaky = {felt, mark};
    if (measured != null && mark != null && measured - mark >= 15) out.questions = {why: "format", measured, mark};
    else if (has("practice") && mark != null && mark >= 70 && !over) out.questions = {why: "worked", mark};
    return Object.keys(out).length ? out : null;
  }

  return {plan, lessonOf, readiness, predict, calibrate, matchTopic, scoreDoc, mkDoc, core, about, flatLinks, suggestTopics, parseTopics, chaptersIn, tokens, keyOf, cleanName, headingsOf, textFor, matOf, KIND_LABEL, STYLES, INTENSITY, HORIZON, SHAKY, GAPS, add, diff, dow, isDate, simplePlace};
})();
/*EXAMPREP-END*/

// the app side
const PPK = "studyboard:prep";
const ppLoad = () => { try { const o = JSON.parse(localStorage.getItem(PPK) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
const ppSave = o => { try { localStorage.setItem(PPK, JSON.stringify(o)); } catch (e) {} };
const DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CONF3 = [["weak", "Shaky"], ["ok", "OK"], ["strong", "Strong"]];
const INT3 = [[45, "Light", "45 min"], [90, "Normal", "90 min"], [120, "Intense", "2 h"]];
const KLOW = {learn: "learn", cards: "flashcards", questions: "practice questions", teach: "teach-back", recall: "recall", recap: "final recap", past: "timed practice", light: "light review"};
const runAct = (act, data) => {
  const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = act;
  Object.entries(data || {}).forEach(([k, v]) => { b.dataset[k] = v; });
  document.body.appendChild(b); b.click(); b.remove();
};
const intensityDefault = () => { const h = dailyHours(); return h <= 1.25 ? 45 : h <= 3.5 ? 90 : 120; };
const examName = ex => { const c = courseOf(ex.courseId), code = c ? courseLabel(c) : ""; return (code && !String(ex.title).toLowerCase().includes(code.toLowerCase()) ? code + " " : "") + ex.title; };
const minOf = t => Math.round((Number(t.hours) || 0) * 60);
const sessionsOf = id => allTasks().filter(t => t.prepFor === id && t.type === "Study").sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || String(a.slot || "").localeCompare(String(b.slot || "")) || (a.order || 0) - (b.order || 0));
const hasPlan = ex => !!ex && sessionsOf(ex.id).length > 0;
const upcoming = () => tasksArr().filter(t => MILESTONE(t.type) && t.status !== "done" && t.due && t.due >= todayISO()).sort(sortTasks);
const hmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

/* material in the app */
function materialFor(){
  return {
    decks: decksArr().map(d => ({id: d.id, name: d.name, courseId: d.courseId || "", cards: d.cards.slice(0, 400).map(c => ({id: c.id, front: c.front, back: c.back})), quizzes: (d.aiQuizzes || []).map(q => ({id: q.id, title: q.title}))})),
    notes: notesArr().filter(n => !n.archived && String(n.text || "").trim()).map(n => ({id: n.id, courseId: n.courseId || "", text: n.text})),
    files: Object.values(state.files || {}).filter(f => f.kind === "file" || f.kind === "link" || f.kind === "cloud").map(f => ({id: f.id, name: f.name, courseId: f.courseId || ""}))
  };
}
// a topic's material found by its words, without what the student took off it (t.unlinked: "deck:id", "note:id"…)
function autoLinksFor(name, courseId, mat, unlinked){ const off = new Set(unlinked || []); return EXAMPREP.flatLinks(EXAMPREP.matchTopic(name, mat || materialFor(), courseId)).filter(l => !off.has(l.k + ":" + l.id)).map(l => ({k: l.k, id: l.id, title: l.title, deckId: l.deckId, cardIds: l.cardIds || null, total: l.total})); }
// What a link points at today (a deck can have lost cards, a note can be gone)
function liveLinks(links){
  const out = [];
  (links || []).forEach(l => {
    if (l.k === "deck") { const d = state.decks[l.id]; if (!d) return; const cs = l.cardIds && l.cardIds.length ? d.cards.filter(c => l.cardIds.includes(c.id)) : d.cards; out.push(Object.assign({}, l, {title: d.name, total: cs.length, due: cs.filter(cardDue).length})); }
    else if (l.k === "note") { const n = state.notes[l.id]; if (!n || n.archived) return; out.push(Object.assign({}, l, {title: EXAMPREP.headingsOf(n.text)[0] || l.title || "Note"})); }
    else if (l.k === "quiz") { const d = state.decks[l.deckId], q = d && (d.aiQuizzes || []).find(x => x.id === l.id); if (q) out.push(Object.assign({}, l, {title: q.title})); }
    else if (l.k === "file") { const f = state.files[l.id]; if (f) out.push(Object.assign({}, l, {title: f.name})); }
  });
  return out;
}
function suggestFor(ex, courseId){
  const mat = materialFor(), cid = courseId || "";
  const inC = x => (x.courseId || "") === cid;
  const co = courseId ? state.courses[courseId] : null;
  return EXAMPREP.suggestTopics({examTitle: ex.title, courseName: co ? co.name : "", courseCode: co ? co.code : "", decks: mat.decks.filter(inC), notes: mat.notes.filter(inC), files: mat.files.filter(inC), examNotes: ex.notes, reading: ex.reading, checklist: (ex.checklist || []).map(i => i.text), prior: (ex.planTopics || []).map(t => t.name), objectives: window.SBOBJ ? SBOBJ.topicNames(cid) : []});
}

/* the plan saved on the exam */
function prepOf(ex){
  const p = ex.prep && typeof ex.prep === "object" ? ex.prep : {};
  const topics = (Array.isArray(p.topics) && p.topics.length ? p.topics : (ex.planTopics || []).map(t => ({name: t.name, conf: t.conf}))).map(t => ({id: t.id || uid(), name: t.name, conf: t.conf || "ok", weight: t.weight == null ? null : t.weight, pri: t.pri || "", done: !!t.done, links: t.links || [], edited: !!t.edited, unlinked: Array.isArray(t.unlinked) ? t.unlinked.slice(-40) : []}));
  return {topics, intensity: p.intensity || intensityDefault(), style: p.style || [], styleText: p.styleText || "", days: p.days || null, rest: !!p.rest, light: p.light !== false, start: p.start || "", ai: p.ai !== false, examDue: p.examDue || "", createdAt: p.createdAt || 0,
    lesson: p.lesson || null, manual: !!p.manual};
}
/* The last exam reflection, turned into this plan's defaults (EXAMPREP.lessonOf): only for a plan that doesn't exist yet,
   and only from a reflection in the last year. Same course first, any course otherwise (SBWRAP.lastWrap). */
function lessonFor(ex){
  try {
    const prev = window.SBWRAP && SBWRAP.lastWrap(ex);
    if (!prev || !prev.wrap || Date.now() - Number(prev.wrap.at) > 365 * 864e5) return null;
    const L = EXAMPREP.lessonOf(prev.wrap); if (!L) return null;
    return Object.assign({from: prev.id, title: prev.title}, L);
  } catch (e) { return null; }
}
function dayInfoFn(ex, from, to){
  const today = todayISO(), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes(), act = availActive();
  let ext = null; try { ext = act ? availExtMap(from, to) : null; } catch (e) {}
  let bd = {m: {}}; try { bd = busyDays(from, to); } catch (e) {}
  const per = workloadByDay(tasksArr().filter(t => t.status !== "done" && t.id !== ex.id && t.prepFor !== ex.id));
  let cr = null; try { cr = window.SBCRUNCH && SBCRUNCH.model(); } catch (e) {}
  const crunchDay = {}; if (cr && cr.days) cr.days.forEach(D => { if (D.levelIdx >= 4) crunchDay[D.date] = true; });
  const dh = dailyHours();
  return date => {
    const isToday = date === today, o = {load: per[date] || 0, crunch: !!crunchDay[date]};
    if (act) { const f = availFreeDay(date, isToday ? nowMin : null, ext); o.cap = Math.floor(f.total * 0.85); o.windows = f.windows.map(w => ({s: w.s, e: w.e})); if (f.none) o.blocked = true; }
    else { o.cap = Math.floor(dh * 60 * busyFactor((bd.m && bd.m[date]) || 0)); if (isToday) o.cap = Math.min(o.cap, Math.floor((1320 - nowMin) * 0.6)); }
    if (dayIsOff(date)) { o.cap = 0; o.blocked = true; }
    return o;
  };
}
// a final, or an exam worth 25% or more of its course, gets a second Mock Exam 2 days before (the planner's inp.mock2)
const mockTwice = ex => /\bfinals?\b/i.test(String(ex.title || "")) || (isNum(ex.weight) && Number(ex.weight) >= 25);
/* The minutes of study the plan aims for: the exam's study estimate (Today's Plan's, from its kind, weight and difficulty),
   less the sessions already done. Only at the usual intensity or more: a student who chose a lighter plan keeps it. */
function needMinFor(ex, P, done){
  try {
    if (!(typeof effortOf === "function") || Number(P.intensity) < intensityDefault()) return 0;
    const e = effortOf(Object.assign({}, ex, {status: "todo"})) * 60, got = (done || []).reduce((s, x) => s + (Number(x.min) || 0), 0);
    return Math.max(0, Math.round(e - got));
  } catch (e) { return 0; }
}
/* How big the plan is beside the study the exam needs: k is 1 when the plan holds enough (80% of the estimate, where its own
   "exam needs about" warning stops) or there is no estimate, less for a shorter plan. Finishing 2 of the 9 hours an exam needs
   isn't being ready, so readiness counts a short plan's sessions at this share. */
function planSize(ex, P){
  const need = needMinFor(ex, P, []), got = sessionsOf(ex.id).reduce((a, s) => a + minOf(s), 0);
  return {need, got, k: need && got ? Math.min(1, got / (need * 0.8)) : 1};
}
function inputFor(ex, P, topics, due){
  const today = todayISO(), all = sessionsOf(ex.id), done = all.filter(t => t.status === "done").map(t => ({topicId: t.topicId, kind: t.kind, min: minOf(t), date: t.due}));
  // what's been done today already comes off today's share of the daily minutes
  const info = dayInfoFn(ex, today, due), did = done.filter(x => x.date === today).reduce((s, x) => s + (Number(x.min) || 0), 0), most = Number(P.intensity) || intensityDefault();
  const dayInfo = d => { const o = info(d); return d === today && did > 0 ? Object.assign({}, o, {cap: Math.max(0, Math.min(o.cap == null ? most : o.cap, most - did))}) : o; };
  return {today, hadPast: all.some(t => t.kind === "past"), due, topics: topics.map(t => ({id: t.id, name: t.name, conf: t.conf, weight: t.weight, pri: t.pri || "", done: t.done, links: liveLinks(t.links)})), intensity: P.intensity, style: P.style,
    days: P.days, rest: P.rest, light: P.light, start: P.start || "", done, examTitle: ex.title, need: needMinFor(ex, P, done), early: !!(P.lesson && P.lesson.early), favor: P.lesson && P.lesson.questions ? "questions" : "", mock2: mockTwice(ex), dayInfo,
    place: (w, items) => { try { return AVAIL.place(w, items, {cfg: availCfg()}); } catch (e) { return EXAMPREP.simplePlace(w, items); } }};
}
// doneOf (optional): whether to count a session as done, for the exam-day forecast's "what if" (default: whether it is done)
// The topics readiness is measured over: the plan's own, or, for a plan made without named topics, the exam itself (the planner
// puts its sessions on topic "t0", the exam's name), so those plans get a readiness too
function readyTopics(ex, P){
  if (P.topics.length) return P.topics;
  return sessionsOf(ex.id).some(s => s.topicId === "t0") ? [{id: "t0", name: ex.title || "the exam", conf: "ok", weight: null, done: false, links: [], edited: false}] : [];
}
function readyFor(ex, doneOf, opts){
  const P = prepOf(ex), ss = sessionsOf(ex.id), decks = {}, quiz = {};
  // a Mock Exam's score on a topic counts as a quiz on it (99-mock-exam.js); the topic's own links are left as they are
  const mock = window.SBMOCK ? SBMOCK.topicScores(ex) : null;
  const topics = readyTopics(ex, P).map(t => {
    // a Practice Quiz taken on a deck the topic links counts for the topic, though the quiz was made after the plan (its latest two).
    // A Mock Exam saved on the deck covers every topic: it counts by topic below, not with its overall score
    const links = t.links || [];
    if (links.some(l => l.k === "quiz")) return t;
    const add = [];
    links.forEach(l => { const d = l.k === "deck" && state.decks[l.id]; if (d) (d.aiQuizzes || []).forEach(q => { if (q && q.kind !== "mock" && (q.results || []).length) add.push({k: "quiz", id: q.id, deckId: d.id}); }); });
    return add.length ? Object.assign({}, t, {links: links.concat(add.slice(-2))}) : t;
  }).map(t => { if (!mock || mock[t.id] == null) return t; quiz["mock:" + t.id] = Number(mock[t.id]) || 0; return Object.assign({}, t, {links: (t.links || []).concat({k: "quiz", id: "mock:" + t.id})}); });
  topics.forEach(t => (t.links || []).forEach(l => {
    // a linked deck: how well its cards are known now, with forgetting (DR, the same score as everywhere else), not just its boxes
    if (l.k === "deck" && state.decks[l.id] && !decks[l.id]) decks[l.id] = {mastery: deckStats(state.decks[l.id]).ready / 100};
    if (l.k === "quiz") { const d = state.decks[l.deckId], q = d && (d.aiQuizzes || []).find(x => x.id === l.id), r = q && (q.results || []).slice(-1)[0]; if (r && r.total) quiz[l.id] = Math.round(r.score / r.total * 100); }
  }));
  // every check of the topic itself (Teach It Back, Quick Check, Listen, solved problems): one figure a topic (checkPct)
  const checks = {}; topics.forEach(t => { const v = checkPct(ex, t); if (v != null) checks[t.id] = v; });
  const sessions = ss.map(s => ({topicIds: s.topicId ? [s.topicId] : [], min: minOf(s), part: Number(s.focusMin) || 0, done: doneOf ? !!doneOf(s) : s.status === "done", kind: s.kind, date: s.due || ""}));
  const size = planSize(ex, P).k, R = EXAMPREP.readiness({topics, sessions, decks, quiz, checks, size});
  // what a topic's quiz score is from, in the words the topic map shows
  topics.forEach(t => { const b = R.byTopic[t.id], m = mock && mock[t.id] != null; if (b && b.quiz != null) b.quizBy = !m ? "quiz" : (t.links || []).some(l => l.k === "quiz" && quiz[l.id] != null && !String(l.id).startsWith("mock:")) ? "quizzes and Mock Exam" : "Mock Exam"; });
  // questions actually answered on each topic lead where there are some (EXAMPREP.predict): each linked quiz's latest result, the
  // latest Quick Check and the Mock Exam's questions on the topic
  const dayOf = at => Number(at) > 0 ? iso(new Date(Number(at))) : "";
  const measured = {}; topics.forEach(t => {
    const m = [];
    (t.links || []).forEach(l => { if (l.k !== "quiz" || String(l.id).startsWith("mock:")) return; const d = state.decks[l.deckId], q = d && (d.aiQuizzes || []).find(x => x.id === l.id), r = q && (q.results || []).slice(-1)[0]; if (r && r.total) m.push({right: r.score, total: r.total, date: dayOf(r.at)}); });
    // questions answered cold: a Quick Check and the Mock Exam's part (not Listen, the student's own say, nor problems worked with help)
    const all = ex.checks && typeof ex.checks === "object" ? ex.checks[t.id] : null;
    if (all && typeof all === "object") ["quick", "mock"].forEach(k => { const c = all[k]; if (c && Number(c.total) > 0) m.push({right: clamp(Number(c.right) || 0, 0, Number(c.total)), total: Number(c.total), date: dayOf(c.at)}); });
    if (m.length) measured[t.id] = m;
  });
  const pr = EXAMPREP.predict({topics, ready: R, sessions, measured, size, shift: (opts && opts.shift) || 0});
  const byTopic = {}; Object.keys(R.byTopic).forEach(id => { byTopic[id] = Object.assign({}, R.byTopic[id], {effort: R.byTopic[id].pct, pct: pr.byTopic[id] ? pr.byTopic[id].pct : R.byTopic[id].pct, answered: pr.byTopic[id] ? pr.byTopic[id].measured : 0}); });
  return Object.assign({}, R, {pct: pr.pct, effort: R.pct, answered: pr.measured, byTopic});
}
/* Exam Day Forecast (Pro): where readiness is heading by the exam, worked out with the plan's own readiness math (sessions done, linked
   flashcard mastery, quiz scores, and each topic's confidence, which Teach It Back sets), never a guess:
   - if you do every session: every session not done yet counted as done, slipped ones too (that's what Catch Up is for)
   - at your pace: today's readiness moved toward that by the share of sessions due so far that got done
     (only once at least one session has come due). A missed session that was moved to a later day (t.planDue, its first day) still
     counts as one that came due, until it's done: moving it isn't doing it
   - a plan much shorter than the study the exam needs counts for that share of it (planSize), and the card says so
   - the topic to work on next: the one still lowest if every session gets done, with Teach It Back (or a quiz, once it's Strong) */
function forecastOf(ex){
  if (!ex || !hasPlan(ex)) return null;
  const today = todayISO(); if (!ex.due || ex.due < today) return null;
  const P = prepOf(ex), ss = sessionsOf(ex.id).slice().sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
  const now = readyMemo(ex), dueSoFar = ss.filter(s => (s.planDue || s.due) < today), doneSoFar = dueSoFar.filter(s => s.status === "done").length;
  const left = ss.filter(s => s.status !== "done" && s.due >= today), rate = dueSoFar.length ? doneSoFar / dueSoFar.length : null;
  // the exam-day figures carry how far this student's past forecasts were off (EXAMPREP.calibrate); today's figure doesn't
  const shift = shiftFor(ex), nowS = shift ? readyFor(ex, null, {shift}) : now;
  const full = readyFor(ex, () => true, {shift}), missed = dueSoFar.filter(s => s.status !== "done"), slipped = missed.filter(s => s.due < today).length;
  // at your pace: as far from today's readiness toward finishing the plan as the share of sessions done so far
  const pace = rate == null || nowS.pct == null || full.pct == null ? null : Math.round(nowS.pct + rate * (full.pct - nowS.pct));
  const topics = readyTopics(ex, P).map(t => ({id: t.id, name: t.name, conf: t.conf || "ok", now: (now.byTopic[t.id] || {}).pct || 0, full: (full.byTopic[t.id] || {}).pct || 0}));
  const weakest = topics.slice().sort((a, b) => a.full - b.full || a.now - b.now)[0] || null;
  const days = Math.max(0, Math.round((parse(ex.due) - parse(today)) / 864e5));
  // a forecast never promises a sure thing: doing every session is at most 95%, and the pace never beats it
  const cap = v => v == null ? null : Math.min(95, v), ev = full.evidence || {};
  // answered: questions answered on the exam's topics (quizzes, Quick Checks, a Mock Exam). With none, the forecast is only how much
  // of the plan gets done, and says so
  return {now: now.pct, pace: cap(pace), full: cap(full.pct), thin: !(ev.cards || ev.quizzes), answered: now.answered || 0, shift, slipped, moved: missed.length - slipped, rate, dueSoFar: dueSoFar.length, doneSoFar, left: left.length, days, topics, weakest, size: planSize(ex, P)};
}
const FC_WHY = "The Exam Day Forecast is part of Studyboard Pro: where your readiness is heading by exam day, and the topic to work on next.";
/* The three figures on one line: ready today, on exam day at your pace, and if you finish the plan. A figure that can't be worked
   out yet is left out and the line says why (no pace before a session has come due); none is made up. Then the best next move:
   the topic map's Do Next, with its own button. Free plan: today's figure is free, the exam-day ones are Pro (blurred). */
function figsOf(F){
  const out = [];
  if (F.now != null) out.push({k: "now", label: "Today", v: F.now, aria: `Ready today: ${F.now} percent`});
  if (F.pace != null) out.push({k: "pace", label: "At your pace", v: F.pace, aria: `On exam day at your pace: about ${F.pace} percent`, day: true});
  if (F.full != null) out.push({k: "full", label: "If you finish the plan", v: F.full, aria: `If you finish the plan: about ${F.full} percent`, day: F.pace == null});
  return out;
}
function forecastHtml(ex){
  const F = forecastOf(ex); if (!F || F.full == null) return "";
  // free plan: open on the term's free exam (PLAN.unlocked: "one of each", 10-plan.js), else the locked look
  const P0 = typeof PLAN !== "undefined" && PLAN ? PLAN : null, freeHere = !!(P0 && P0.freeOn && P0.freeOn(ex.id));
  const locked = !!(window.SBPRO && SBPRO.locked()) && !(P0 && P0.unlocked && P0.unlocked(ex.id));
  // on the day itself there's no plan left to finish: today's readiness, and what still helps
  if (F.days === 0) return `<div class="pp-fc pp-fc-dday"><div class="pp-fc-h"><b>Exam Day</b><span class="mini">Today</span></div>${F.now == null ? "" : `<p class="pp-fc-today">Ready today: <b>${F.now}%</b></p>`}
    <p class="pp-fc-why">${window.SBLOOK ? "Open Last Look for a quick pass over what's most likely to cost you marks." : ""}${F.slipped ? " Sessions you missed don't matter now." : ""}</p></div>`;
  const left = F.left + F.slipped;
  const when = F.days === 1 ? "Tomorrow" : `In ${F.days} days`;
  const figs = figsOf(F), noPace = F.pace == null ? (F.rate == null ? "Your pace shows once a session has come due." : "") : "";
  const fig = f => `<span class="pp-fc-n${f.day ? " pp-fc-day" : ""} pp-fc-${f.k}"><small>${esc(f.label)}</small>${f.k === "now" ? "" : "~"}${f.v}%</span>`;
  /* Free plan: the shared locked look (SBPRO.lockedLook) over the student's real exam-day figures. Today's readiness is free (it's on
     the plan's summary too) and stays clear above it; the rest is drawn but blurred, hidden from screen readers and unselectable. */
  if (locked) {
    const now = figs.find(f => f.k === "now"), day = figs.filter(f => f.k !== "now");
    const look = window.SBPRO && SBPRO.lockedLook ? SBPRO.lockedLook(`<div class="pp-fc-big">${day.map(fig).join("")}</div>`, {taskId: ex.id, feature: "forecast", why: FC_WHY, say: `Your forecast for ${fmtDate(ex.due)} is ready: where you'll be on the day at your pace, and if you finish the plan.`}) : "";
    // (the PRO badge is the locked look's own, so the header carries none; while this term's free exam is unused it says so)
    const can = !!(P0 && P0.canUnlock && P0.canUnlock(ex.id));
    return `<div class="pp-fc pp-fc-lock"><div class="pp-fc-h"><b>Exam Day Forecast</b>${can ? ` <span class="mini free-tag">Free on 1 Exam a Term</span>` : ""}<span class="mini">${esc(when)}</span></div>
    ${now ? `<p class="pp-fc-today" aria-label="${esc(now.aria)}">Ready today: <b>${now.v}%</b></p>` : ""}${look}</div>`;
  }
  const day = F.pace != null ? F.pace : F.full;
  const why = F.pace != null ? `At your pace: you've done ${F.doneSoFar} of the ${F.dueSoFar} session${F.dueSoFar === 1 ? "" : "s"} so far${F.moved ? ` (${F.moved === F.dueSoFar ? "" : F.moved + " "}moved to later days)` : ""}.`
    : F.rate != null ? "You haven't done a session yet, so your pace is if you start with today's."
    : `${noPace} If you do all ${left} session${left === 1 ? "" : "s"} in your plan, you reach about ${F.full}%.`;
  const tip = F.pace != null && left && F.full - day >= 5
    ? `Do ${left === 1 ? "the last session" : `all ${left} sessions left`}${F.slipped ? `, including ${F.slipped === 1 ? "the one that slipped" : `the ${F.slipped} that slipped`},` : ""} to reach about <b>${F.full}%</b>.` : "";
  // the best next move: the topic map's Do Next, with its own step (the sheet's main button; your own plan has Add Sessions as its)
  const M = mapOf(ex), nx = M.next, st = nx ? stepBtn(ex, nx, {cls: prepOf(ex).manual ? "btn small" : "btn small primary", label: (stepFor(ex, nx) || {}).kind === "teach" ? "Teach It Back" : "Start Quick Check"}) : "";
  const nextH = nx && st ? `<div class="pp-fc-next"><span>Do Next: <b>${esc(nx.t.name)}</b> <span class="mini">${esc(LV[nx.lvl])}</span></span>${st}</div>` : "";
  // what it rests on: with no questions answered on the exam's topics it's only the plan's progress, so it says how to make it real
  const sizeT = F.size.k < 1 ? `Your plan has ${fmtMins(F.size.got)} of study and this exam needs about ${fmtMins(Math.round(F.size.need / 30) * 30)}, so finishing it counts for part of that.` : "";
  const basisT = (!F.answered ? "So far this is from your plan's progress alone. Answer some questions (a Quick Check, a practice quiz or a Mock Exam) and the forecast follows how you actually do. " : "")
    + (F.shift ? `Moved ${F.shift > 0 ? "up" : "down"} ${Math.abs(F.shift)} point${Math.abs(F.shift) === 1 ? "" : "s"} for how your last forecasts compared with your marks.` : "");
  const basis = basisT ? `<p class="mini pp-fc-basis">${esc(basisT.trim())}</p>` : "";
  return `<div class="pp-fc"><div class="pp-fc-h"><b>Exam Day Forecast</b>${freeHere && window.SBPRO && SBPRO.locked() ? `<span class="pill">Free on This Exam</span>` : ""}<span class="mini">${esc(when)}</span></div>
    <div class="pp-fc-big" role="img" aria-label="${esc(figs.map(f => f.aria).join(". "))}">${figs.map(fig).join("")}</div>
    <p class="pp-fc-why">${esc(why)}</p>${sizeT ? `<p class="mini pp-fc-size">${esc(sizeT)}</p>` : ""}${tip ? `<p class="pp-fc-tip">${tip}</p>` : ""}${basis}${nextH}</div>`;
}
/* The need line: the mark this exam needs for the course's goal (SBNEED.for, the Grades tab's own maths), beside the forecast.
   The gap is said only where the forecast is shown (Pro, or the free forecast on this exam). */
function needHtml(ex){
  let N = null; try { N = window.SBNEED ? SBNEED.for(ex.id) : null; } catch (e) { N = null; } if (!N) return "";
  const c = courseOf(N.courseId), F = forecastOf(ex), day = F ? (F.pace != null ? F.pace : F.full) : null;
  const P0 = typeof PLAN !== "undefined" && PLAN ? PLAN : null, open = !(window.SBPRO && SBPRO.locked()) || !!(P0 && P0.unlocked && P0.unlocked(ex.id));
  // "clears it" only once questions have been answered: a forecast from the plan's progress alone can't say that
  const need = Math.ceil(N.need - 0.05), gap = day == null || !open ? "" : day >= need ? (F.answered ? "Your forecast clears it." : "A Mock Exam will show if you're on track.") : `Your forecast is ${Math.round(need - day)} point${Math.round(need - day) === 1 ? "" : "s"} short.`;
  const what = N.reach === false ? `Even full marks on this leave you under your ${esc(N.goalLabel)} goal in ${esc(c ? courseLabel(c) : "this course")}.` : `You need ${esc(String(need))}% on this for your ${esc(N.goalLabel)} in ${esc(c ? courseLabel(c) : "this course")}.`;
  return `<p class="pp-need"><b>${what}</b>${gap ? ` <span>${esc(gap)}</span>` : ""}</p>`;
}
/* Forecast against result. When an exam is marked done its readiness is kept beside it (t.readySnap, 01-undo.js), with the Exam
   Day Forecast it had then (forecast: the exam-day figure, at your pace or if you finish the plan). SBPREP.proof() lists every
   exam with a forecast and a mark; the next Prep Plan in the same course shows the last one. */
const markOfT = t => t && t.mark && Number(t.mark.outOf) > 0 && isNum(t.mark.got) ? Math.round(Number(t.mark.got) / Number(t.mark.outOf) * 100) : null;
const fcOfT = t => { const v = t && t.readySnap && isNum(t.readySnap.forecast) ? t.readySnap.forecast : t && t.wrap && isNum(t.wrap.forecast) ? t.wrap.forecast : null; return v == null ? null : Math.round(Number(v)); };
function proof(){
  // every exam, archived ones too: finished work is archived after 14 days (autoArchived), and the next exam is usually later than that
  return allTasks().filter(t => MILESTONE(t.type) && !t.prepFor && fcOfT(t) != null && markOfT(t) != null)
    .map(t => ({examId: t.id, title: t.title, courseId: t.courseId || "", forecast: fcOfT(t), got: markOfT(t), shift: t.readySnap && isNum(t.readySnap.shift) ? Number(t.readySnap.shift) : 0, at: (t.readySnap && t.readySnap.at) || (t.wrap && t.wrap.at) || 0}))
    .sort((a, b) => b.at - a.at);
}
/* How far this student's forecasts have been off, from their last 3 exams with a forecast and a mark (proof(), the same course first):
   each forecast less the shift it already carried, so a correction isn't counted twice */
function shiftFor(ex){
  try {
    const all = proof().filter(p => p.examId !== (ex && ex.id)), same = all.filter(p => p.courseId && p.courseId === ((ex && ex.courseId) || ""));
    const pick = same.concat(all.filter(p => !same.includes(p))).slice(0, 3);
    return EXAMPREP.calibrate(pick.map(p => ({forecast: p.forecast - (p.shift || 0), got: p.got})));
  } catch (e) { return 0; }
}
// the exam-day figure for the snapshot taken when an exam is marked done (01-undo.js): what the forecast said then
function shiftNow(ex){ try { const t = ex && Object.assign({}, ex, {status: "todo"}); return t && hasPlan(t) && forecastOf(t) ? shiftFor(t) : 0; } catch (e) { return 0; } }
function forecastNow(ex){
  try {
    const t = ex && Object.assign({}, ex, {status: "todo"}); if (!t || !hasPlan(t)) return null;
    const F = forecastOf(t); if (F) return F.pace != null ? F.pace : F.full;
    const r = readyFor(t); return r.pct;
  } catch (e) { return null; }
}
function lastTimeHtml(ex){
  const p = proof().find(x => x.examId !== ex.id && x.courseId && x.courseId === (ex.courseId || "")); if (!p) return "";
  return `<p class="mini pp-last">Last time${p.title ? ` (${esc(p.title)})` : ""}: forecast ${p.forecast}%, you got ${p.got}%.</p>`;
}
/* The readiness chip, on an exam's row in Today's Plan and in its course's exam list: today's readiness, free for everyone */
function chipHtml(ex){
  if (!ex || !MILESTONE(ex.type) || ex.prepFor || ex.status === "done") return "";
  const v = pctOf(ex); if (v == null) return "";
  return `<span class="pr-chip pp-chip" title="Readiness from your checks, sessions and cards">${v}% ready</span>`;
}
let PCACHE = {k: "", v: {}};
function readyMemo(ex){
  const k = (state.updated || 0) + "|" + todayISO(); if (PCACHE.k !== k) PCACHE = {k, v: {}};
  return PCACHE.v[ex.id] || (PCACHE.v[ex.id] = readyFor(ex));
}
// Used by the app's own progress bar
function pctOf(ex){ if (!ex || !ex.prep || !hasPlan(ex)) return null; try { return readyMemo(ex).pct; } catch (e) { return null; } }
function summaryOf(ex){
  const ss = sessionsOf(ex.id); if (!ss.length) return null;
  const done = ss.filter(s => s.status === "done").length, r = readyMemo(ex), today = todayISO();
  // (on the exam's own day there's nowhere left to move one, so none are asked about)
  const missed = ex.due === today ? 0 : ss.filter(s => s.status !== "done" && s.due < today).length;
  return {total: ss.length, done, missed, pct: r.pct, gate: r.gate, line: `${done} of ${ss.length} sessions done${r.pct != null ? ` · readiness ${r.pct}%` : ""}`, moved: !!(ex.prep && ex.prep.examDue && ex.prep.examDue !== ex.due)};
}

/* opening material */
function openNoteById(id){
  const n = state.notes[id]; if (!n) { toast("That note is gone"); return; }
  if (dlg.open) dlg.close();
  ui.tab = "notes"; ui.courseId = null; render(); window.scrollTo(0, 0);
  const el = document.querySelector(`.note[data-note="${CSS.escape(id)}"]`), sc = $("#nbScroll");
  if (el && sc) nbFocusNote(id);
}
function openMaterial(t){
  if (!t) return;
  if (dlg.open) dlg.close();
  const k = t.matKind, id = t.matId;
  if (k === "deck" && state.decks[id]) {
    const d = state.decks[id], lk = ((state.tasks[t.prepFor] || {}).prep || {}).topics; const link = (lk || []).filter(x => x.id === t.topicId).flatMap(x => x.links || []).find(l => l.k === "deck" && l.id === id);
    const only = link && link.cardIds && link.cardIds.length ? link.cardIds.filter(c => d.cards.some(x => x.id === c)) : null;
    startStudy([id], only && only.length ? only : null); return;
  }
  if (k === "quiz" && state.decks[t.matDeck] && (state.decks[t.matDeck].aiQuizzes || []).some(q => q.id === id)) { startAiQuiz(t.matDeck, id); return; }
  if (k === "note" && state.notes[id]) { openNoteById(id); return; }
  if (k === "file" && state.files[id]) { runAct("f-open", {id}); return; }
  if (t.kind === "questions" || t.kind === "cards" || t.kind === "learn") { if (window.SBCARDS && SBCARDS.make && t.prepFor) { SBCARDS.make({courseId: t.courseId || "", examId: t.prepFor, topicId: t.topicId || ""}); return; } ui.tab = "flashcards"; ui.fc = null; ui.deckId = null; render(); runAct("fc-ai"); return; }
  toast("There's no linked material for this session. Open Prep Plan to link some.");
}
const matLabel = t => !t || !t.matKind ? "" : t.matKind === "deck" ? "Open Deck" : t.matKind === "quiz" ? "Open Quiz" : t.matKind === "note" ? "Open Note" : "Open File";
/* Sessions are launchers: a Prep Plan study session's Start opens the tool for it, and its label says what will open
   (SBPREP.start, the session's button in the Prep Plan and on its row in Today's Plan):
   learn: the topic's reading (the file in the Reader, or the note); flashcards: the topic's own cards; questions: Quick Check;
   teach and recall: Teach It Back; past: Mock Exam; recap: Last Look when there is one, else the topic's cards; light: the
   exam's Weak Spots (the cards missed most, about 10 minutes of them). Finishing the tool marks the session done, with Undo,
   unless the student left early (Quick Check and Teach It Back do it themselves; study and the Mock Exam are watched below). */
const WEAK_N = 12;
// the cards a session is about: its topic's linked cards (a link can name some of a deck's cards), else the session's decks
function sessCards(s){
  const ex = state.tasks[s.prepFor], P = ex ? prepOf(ex) : null, t = P && s.topicId ? P.topics.find(x => x.id === s.topicId) : null, out = [];
  const add = (d, ids) => { if (!d || !d.cards) return; d.cards.forEach(c => { if (!c.draft && !c.suspended && (!ids || ids.includes(c.id))) out.push({deckId: d.id, c}); }); };
  if (t) liveLinks(t.links).filter(l => l.k === "deck").forEach(l => add(state.decks[l.id], l.cardIds && l.cardIds.length ? l.cardIds : null));
  else if (s.kind === "light" || s.kind === "recap") (P ? P.topics : []).forEach(x => liveLinks(x.links).filter(l => l.k === "deck").forEach(l => add(state.decks[l.id], l.cardIds && l.cardIds.length ? l.cardIds : null)));
  if (!out.length) (s.studyDecks || []).forEach(id => add(state.decks[id], null));
  if (!out.length && s.matKind === "deck") add(state.decks[s.matId], null);
  const seen = new Set(); return out.filter(x => !seen.has(x.deckId + "|" + x.c.id) && seen.add(x.deckId + "|" + x.c.id));
}
// how many cards a study round on them takes: the due and new ones (as Study picks them), else all of them, at most STUDY_MAX
const roundOf = cs => { const due = cs.filter(x => cardDue(x.c) || cardNew(x.c)); return Math.min(typeof STUDY_MAX === "number" ? STUDY_MAX : 60, (due.length || cs.length)); };
// a session's own words, without the card count its plan guessed on the day it was made (its Study button has today's count)
const sessSay = s => s.kind === "cards" ? s.notes.replace(/: (?:about )?\d+ cards?(?: due)?\.$/, ".") : s.notes;
const weakOf = cs => cs.filter(x => (Number(x.c.wrong) || 0) > 0).sort((a, b) => (b.c.wrong || 0) - (a.c.wrong || 0) || (a.c.box || 0) - (b.c.box || 0)).slice(0, WEAK_N);
const fileOf = s => { if (s.matKind === "file" && state.files[s.matId]) return s.matId; const ex = state.tasks[s.prepFor], t = ex && s.topicId ? prepOf(ex).topics.find(x => x.id === s.topicId) : null, l = t ? liveLinks(t.links).find(x => x.k === "file") : null; return l ? l.id : ""; };
const noteOf = s => { if (s.matKind === "note" && state.notes[s.matId]) return s.matId; const ex = state.tasks[s.prepFor], t = ex && s.topicId ? prepOf(ex).topics.find(x => x.id === s.topicId) : null, l = t ? liveLinks(t.links).find(x => x.k === "note") : null; return l ? l.id : ""; };
// {label, kind, run} for a session still to do, or null when nothing can open for it
function launchOf(s){
  if (!s || !s.prepFor || s.type !== "Study" || s.status === "done") return null;
  const ex = state.tasks[s.prepFor]; if (!ex || !MILESTONE(ex.type)) return null;
  const open = ex.status !== "done" && ex.due && ex.due >= todayISO(), tp = s.topicId ? prepOf(ex).topics.find(x => x.id === s.topicId) : null;
  const study = (cs, label, k) => cs.length ? {kind: k || "cards", label, cards: cs, run: () => { const decks = [...new Set(cs.map(x => x.deckId))]; startStudy(decks, cs.map(x => x.c.id)); watchStudy(s.id); }} : null;
  const k = s.kind;
  if (k === "past" && window.SBMOCK && open) return {kind: "mock", label: "Start Mock Exam", run: () => { watchMock(s.id, ex.id); SBMOCK.open(ex.id); }};
  if ((k === "teach" || k === "recall") && window.SBTEACH && open && tp) return {kind: "teach", label: "Start Teach It Back", run: () => SBTEACH.open(ex.id, tp.id, tp.name, s.id)};
  if (k === "questions" && window.SBQUICK && open && tp) return {kind: "quick", label: "Start Quick Check", run: () => SBQUICK.open(ex.id, tp.id, {sess: s.id})};
  if (k === "recap" && window.SBLOOK && SBLOOK.open && open) return {kind: "look", label: "Start Last Look", run: () => SBLOOK.open(ex.id, s.id)};
  if (k === "light") { const cs = sessCards(s), w = weakOf(cs); if (w.length) return study(w, "Review Weak Spots", "weak"); const n = roundOf(cs); return n ? study(cs, `Study ${n} Card${n === 1 ? "" : "s"}`) : null; }
  if (k === "learn") {
    const f = fileOf(s); if (f) return {kind: "read", label: "Open Reading", run: () => runAct("f-open", {id: f})};
    const n = noteOf(s); if (n) return {kind: "note", label: "Open Note", run: () => openNoteById(n)};
  }
  if (s.matKind === "quiz" && state.decks[s.matDeck] && (state.decks[s.matDeck].aiQuizzes || []).some(q => q.id === s.matId)) return {kind: "quiz", label: "Open Quiz", run: () => startAiQuiz(s.matDeck, s.matId)};
  if (k === "cards" || k === "recap" || k === "questions" || k === "learn" || k === "teach" || k === "recall") { const cs = sessCards(s), n = roundOf(cs); if (n) return study(cs, `Study ${n} Card${n === 1 ? "" : "s"}`); }
  if (s.matKind === "note" && state.notes[s.matId]) return {kind: "note", label: "Open Note", run: () => openNoteById(s.matId)};
  if (s.matKind === "file" && state.files[s.matId]) return {kind: "read", label: "Open Reading", run: () => runAct("f-open", {id: s.matId})};
  return null;
}
/* Finishing: a study round started from a session marks it done when its last card is rated (Session Done), not when it's left
   early; a Mock Exam started from one marks it done once the mock is handed in (the exam's ex.mock is newer than the start). */
let WATCH = null;
function watchStudy(id){ WATCH = {id, kind: "study", fc: ui.fc || null, at: Date.now()}; }
function watchMock(id, exId){ WATCH = {id, kind: "mock", exId, at: Date.now()}; }
function sessDone(id){
  const s = state.tasks[id]; WATCH = null; if (!s || s.status === "done" || typeof toggleTask !== "function") return;
  setTimeout(() => { const cur = state.tasks[id]; if (cur && cur.status !== "done") toggleTask(id); }, 0);
}
hook("render", () => {
  const w = WATCH; if (!w || w.kind !== "study") return;
  const f = ui.fc; if (!f || f !== w.fc) { if (!f || (f.mode !== "study")) WATCH = null; return; }
  if (f.q && f.i >= f.q.length) sessDone(w.id);
});
hook("changed", changes => {
  const w = WATCH; if (!w || w.kind !== "mock") return;
  (changes || []).forEach(c => { if (c.kind === "task" && c.id === w.exId && c.after && c.after.mock && Math.max(Number(c.after.mock.at) || 0, Number((c.after.mock.re || {}).at) || 0) >= w.at) sessDone(w.id); });
});
function start(id){
  const s = state.tasks[id], L = launchOf(s);
  if (!L) { if (s && s.prepFor) openMaterial(s); return false; }
  if (dlg.open && !(L.kind === "teach" || L.kind === "quick" || L.kind === "mock" || L.kind === "look")) dlg.close();
  L.run(); return true;
}
function matBtn(t){
  if (!t || !t.prepFor || t.status === "done") return "";
  const L = launchOf(t);
  if (L && L.kind === "teach" && window.SBTEACH && SBTEACH.sessionBtn) { const tb = SBTEACH.sessionBtn(t); if (tb) return tb; }
  if (L) return `<button type="button" class="btn small pp-open pp-start" data-act="prep-start" data-id="${esc(t.id)}" data-kind="${esc(L.kind)}">${esc(L.label)}${L.kind === "quick" && window.SBQUICK && SBQUICK.badge ? SBQUICK.badge() : ""}</button>`;
  if (!t.matKind) return "";
  const ok = t.matKind === "deck" ? state.decks[t.matId] : t.matKind === "quiz" ? state.decks[t.matDeck] : t.matKind === "note" ? state.notes[t.matId] : state.files[t.matId];
  return ok ? `<button type="button" class="btn small pp-open" data-act="prep-open-mat" data-id="${esc(t.id)}">${matLabel(t)}</button>` : "";
}

/* turn a plan into Study tasks (one undoable batch) */
function taskFields(ex, s, topic, all){
  const mat = s.mat || null, name = examName(ex), kl = KLOW[s.kind];
  const title = (s.kind === "past" ? `${name}: Timed practice` : s.kind === "light" ? `${name}: Light review + sleep` : `${name}: ${s.topic} (${kl})`).slice(0, 190);
  const f = {title, type: "Study", courseId: ex.courseId || "", start: s.date, due: s.date, hours: Math.round(s.min / 60 * 100) / 100, priority: s.kind === "past" || s.kind === "light" ? "high" : "med",
    prepFor: ex.id, kind: s.kind, topic: s.topic || "", topicId: s.kind === "past" || s.kind === "light" ? "" : s.topicIds && s.topicIds[0] || "", studyKind: s.kind === "past" ? "practice" : s.kind, notes: s.text, slot: s.slot ? hmm(s.slot.s) : "",
    matKind: mat ? mat.k : "", matId: mat ? mat.id : "", matDeck: mat && mat.k === "quiz" ? mat.deckId || "" : "", matTitle: mat ? mat.title : ""};
  const decks = [...new Set((topic ? liveLinks(topic.links) : s.kind === "past" ? (all || []).flatMap(t => liveLinks(t.links)) : []).filter(l => l.k === "deck").map(l => l.id))];
  f.studyDecks = s.kind === "cards" || s.kind === "questions" || s.kind === "recap" || s.kind === "past" ? decks : [];
  if (s.gen) f.gen = true;
  return f;
}
// the first day planned for a session that was missed (its own, or the one it was moved from before), or ""
const missDay = t => t.planDue || (t.due && t.due < todayISO() ? t.due : "");
function applyPlan(ex0, P, topics, due, time, out, opts){
  opts = opts || {};
  const ex = opts.courseId != null ? Object.assign({}, ex0, {courseId: opts.courseId}) : ex0;
  const olds = sessionsOf(ex.id).filter(t => t.status !== "done"), used = new Set(), changes = [];
  let order = nextOrder("todo");
  const tById = {}; topics.forEach(t => { tById[t.id] = t; });
  out.sessions.forEach(s => {
    const f = taskFields(ex, s, tById[s.topicIds && s.topicIds[0]], topics);
    const old = olds.find(o => !used.has(o.id) && o.topicId === f.topicId && o.kind === f.kind);
    if (old) { used.add(old.id); const n = Object.assign(clone(old), f, {doneAt: null}); if (missDay(old)) n.planDue = missDay(old); if (!f.slot) n.slot = ""; changes.push({kind: "task", id: old.id, after: normTask(n)}); }
    else { const t = newTask(Object.assign({}, f, {order, status: "todo"})); order += 10; changes.push({kind: "task", id: t.id, after: t}); }
  });
  const gone = olds.filter(o => !used.has(o.id)); gone.forEach(o => changes.push({kind: "task", id: o.id, after: null}));
  // a missed session this plan drops was still missed: its day goes to the first of the new ones, which stand in for it
  const lost = gone.map(missDay).filter(Boolean).sort();
  changes.filter(c => c.after && !olds.some(o => o.id === c.id)).sort((a, b) => a.after.due < b.after.due ? -1 : 1).slice(0, lost.length).forEach((c, i) => { c.after.planDue = lost[i]; });
  const prep = {v: 1, topics: topics.map(t => ({id: t.id, name: t.name, conf: t.conf, weight: t.weight, pri: t.pri || "", done: !!t.done, links: (t.links || []).slice(0, 8).map(l => ({k: l.k, id: l.id, title: l.title, deckId: l.deckId || "", cardIds: l.cardIds || null, total: l.total || 0})), edited: !!t.edited, unlinked: Array.isArray(t.unlinked) ? t.unlinked.slice(-40) : []})),
    intensity: P.intensity, style: P.style, styleText: P.styleText || "", days: P.days, rest: !!P.rest, light: P.light !== false, start: P.start || "", ai: !!P.ai, lesson: P.lesson || null, examDue: due, createdAt: (ex.prep && ex.prep.createdAt) || Date.now(), updatedAt: Date.now()};
  const ne = Object.assign(clone(state.tasks[ex.id]), {courseId: ex.courseId || "", prep, due, time: time == null ? ex.time : time, planTopics: topics.map(t => ({name: t.name, conf: t.conf})), planPerDay: P.intensity, planStyle: [P.style.map(k => (EXAMPREP.STYLES.find(x => x[0] === k) || [0, k])[1]).join(", "), P.styleText].filter(Boolean).join("; "), planAt: Date.now()});
  if (ne.start && ne.start > ne.due) ne.start = ne.due;
  changes.push({kind: "task", id: ex.id, after: normTask(ne)});
  const n = out.sessions.length;
  if (opts.dry) return {changes, n};
  applyChanges(changes, opts.label || (opts.replan ? `Re-planned ${n} prep session${n === 1 ? "" : "s"} for ${ex.title}` : `Added ${n} prep session${n === 1 ? "" : "s"} for ${ex.title}`));
  // then sort the course's material into the topics by meaning, in the background (nothing to wait for)
  setTimeout(() => { sortMaterial(ex.id).catch(() => {}); }, 1500);
  return n;
}

/* AI wording (optional) */
const PREP_SCHEMA = {type: "OBJECT", properties: {sessions: {type: "ARRAY", items: {type: "OBJECT", properties: {id: {type: "STRING"}, text: {type: "STRING", description: "One concrete instruction for this study session, under 160 characters"}}, required: ["id", "text"]}}}, required: ["sessions"]};
async function aiWords(ex, out, P, status){
  if (!aiReady("exam") || !out.sessions.length) return 0;
  const c = courseOf(ex.courseId), list = out.sessions.slice(0, 40);
  const r = await aiCall({task: "examplan", tool: "exam", item: ex.id, itemDue: ex.due, maxTokens: 6000, schema: PREP_SCHEMA, onStatus: m => { if (status) status(m); },
    parts: [{text: `Course: ${c ? c.name : "not given"}\nExam: ${ex.title}\nFormat: ${[P.style.join(", "), P.styleText].filter(Boolean).join("; ") || "not given"}\nWhat it covers (student's notes): ${ex.notes || "not given"}\nSessions (id | kind | topic | minutes | material):\n${list.map((s, i) => `S${i + 1} | ${s.kind} | ${s.topic || "all topics"} | ${s.min}m | ${s.mat ? s.mat.title : "none"}`).join("\n")}`}],
    system: "You word one-line instructions for a student's exam study sessions. The app already chose every date, length and material; never change them. For each session id, write one concrete active-learning instruction (draw it from memory, work problems, teach it aloud, compare similar ideas; never just 'reread'), specific to the topic and the named material when there is one, under 160 characters, plain text. Use only the topics given. Return JSON only."});
  // (each session goes to the AI as a short id, S1, S2…: the app's own ids hold "|", the column mark, so the AI's copy of
  // one could come back cut, and its instruction was then dropped. Its own id is still taken if it sends that back)
  const ok = new Map(list.flatMap((s, i) => [["S" + (i + 1), s], [s.id, s]])); let n = 0;
  // the AI on this device: an instruction naming something that isn't in the exam's material (a topic it made up) is left out
  const known = aiOnDevice() ? [ex.title, ex.notes, (c || {}).name, P.styleText].concat(list.map(s => JSON.stringify(s))).join(" ").toLowerCase() : "";
  ((r.data || {}).sessions || []).forEach(x => { const s = ok.get(String(x.id || "").trim().toUpperCase().replace(/^S(?=\d)/, "S")) || ok.get(String(x.id || "").trim()); if (!s) return; const t = AINS.clean(x.text, 170);
    if (known && (t.match(/(?<=[a-z,;:] )[A-Z][\p{L}'-]{3,}/gu) || []).some(nm => !known.includes(nm.toLowerCase().slice(0, 5)))) return; if (t.length < 15 || AINS.generic(t) || /^(re-?read|review|study|go over|look over)\b[^,.;:]{0,30}$/i.test(t)) return; s.text = t; n++; });
  return n;
}

/* the planner sheet */
let S = null, SEQ = 0, FORM = null;
const topicOpt = (id, k) => (S.topics.find(t => t.id === id) || {})[k];
function stateFor(ex, P){
  const today = todayISO(), act = availActive();
  let days = P.days;
  if (!days) { days = [0, 1, 2, 3, 4, 5, 6]; if (act) { try { const ext = availExtMap(today, addDays(today, 13)), ok = new Set(); for (let i = 0; i < 14; i++) { const d = addDays(today, i); if (availFreeDay(d, null, ext).total >= 30) ok.add(parse(d).getDay()); } if (ok.size >= 3) days = [...ok].sort(); } catch (e) {} } }
  return {exId: ex.id, step: "plan", topics: P.topics, intensity: P.intensity, style: P.style.slice(), styleText: P.styleText, days, rest: P.rest, light: P.light, start: P.start, ai: P.ai && aiReady("exam"), lesson: P.lesson ? clone(P.lesson) : ex.prep ? null : lessonFor(ex), due: ex.due, time: ex.time || "", courseId: ex.courseId || "", msg: "", busy: false, out: null, open: {}, replan: false};
}
const exOf = () => S && state.tasks[S.exId];
function readForm(){
  if (!S || S.step !== "plan") return;
  const g = id => document.getElementById(id);
  const due = g("ppDue"); if (due && isDate(due.value)) S.due = due.value;
  const tm = g("ppTime"); if (tm) S.time = tm.value;
  const st = g("ppStart"); if (st) S.start = isDate(st.value) ? st.value : "";
  const ta = g("ppAdd"); if (ta) S.addText = ta.value;
  const sx = g("ppStyleText"); if (sx) S.styleText = sx.value.trim().slice(0, 200);
  const cs = g("ppCourse"); if (cs) S.courseId = cs.value;
  dlg.querySelectorAll("[data-pn]").forEach(i => { const t = S.topics.find(x => x.id === i.dataset.pn); if (!t) return; const v = i.value.trim().slice(0, 80); if (v && v !== t.name) { t.name = v; if (!t.edited) t.links = autoLinksFor(v, S.courseId, null, t.unlinked); } });
  dlg.querySelectorAll("[data-pw]").forEach(i => { const t = S.topics.find(x => x.id === i.dataset.pw); if (t) t.weight = i.value === "" ? null : clamp(Number(i.value) || 0, 0, 100) || null; });
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function curP(){ return {intensity: S.intensity, style: S.style, styleText: S.styleText, days: S.days.length === 7 ? null : S.days, rest: S.rest, light: S.light, start: S.start, ai: S.ai, lesson: S.lesson}; }
function compute(){
  const ex = exOf(); if (!ex) return null;
  const due = S.due; if (!isDate(due)) { S.out = null; return null; }
  const P = curP(); S.out = EXAMPREP.plan(inputFor(ex, P, S.topics, due)); return S.out;
}
// "Dosage calculations" and "Dosage calc practice" are one topic: the shorter name's own words all start words of the longer
const TOPIC_FILL = new Set(["practice", "review", "problem", "basic", "intro", "introduction", "overview", "note", "concept"]);
function sameTopic(a, b){
  const A = EXAMPREP.core(EXAMPREP.tokens(a)).filter(w => !TOPIC_FILL.has(w)), B = EXAMPREP.core(EXAMPREP.tokens(b)).filter(w => !TOPIC_FILL.has(w));
  if (!A.length || !B.length) return false;
  const [x, y] = A.length <= B.length ? [A, B] : [B, A];
  if (y.length - x.length > 1) return false;
  const like = (p, q) => p === q || (Math.min(p.length, q.length) >= 4 && (p.startsWith(q) || q.startsWith(p)));
  return x.every(p => y.some(q => like(p, q)));
}
function addTopics(names, src){
  const have = new Set(S.topics.map(t => EXAMPREP.keyOf(t.name))); let n = 0; const mat = materialFor();
  names.forEach(nm => { const name = String(nm).trim().slice(0, 80), k = EXAMPREP.keyOf(name); if (!name || have.has(k) || S.topics.length >= 40 || S.topics.some(t => sameTopic(t.name, name))) return; have.add(k); n++; S.topics.push({seed: src === "seed",id: uid(), name, conf: S.lesson && S.lesson.shaky ? "weak" : "ok", lessonConf: !!(S.lesson && S.lesson.shaky), weight: null, done: false, links: autoLinksFor(name, S.courseId, mat), edited: false}); });
  return n;
}
function allMaterialOptions(t){
  const mat = materialFor(), cid = S.courseId || "", has = new Set((t.links || []).map(l => l.k + ":" + l.id)), out = [];
  mat.decks.filter(d => (d.courseId || "") === cid || !d.courseId).forEach(d => { if (!has.has("deck:" + d.id)) out.push(["deck:" + d.id, "Deck: " + d.name]); d.quizzes.forEach(q => { if (!has.has("quiz:" + q.id)) out.push(["quiz:" + d.id + ":" + q.id, "Quiz: " + q.title]); }); });
  mat.notes.filter(n => (n.courseId || "") === cid || !n.courseId).forEach(n => { if (!has.has("note:" + n.id)) out.push(["note:" + n.id, "Note: " + (EXAMPREP.headingsOf(n.text)[0] || "Note").slice(0, 50)]); });
  mat.files.filter(f => (f.courseId || "") === cid).forEach(f => { if (!has.has("file:" + f.id)) out.push(["file:" + f.id, "File: " + f.name]); });
  return out;
}
const linkIcon = k => ({deck: "Deck", note: "Note", quiz: "Quiz", file: "File"})[k] || "";
function topicLi(t){
  const links = liveLinks(t.links), open = !!S.open[t.id], opts = open ? allMaterialOptions(t) : [];
  const dead = (t.links || []).length - links.length;
  return `<li class="pp-topic" data-tid="${esc(t.id)}">
    <div class="ep-topic"><input type="text" data-pn="${esc(t.id)}" value="${esc(t.name)}" aria-label="Topic" maxlength="80">
      <div class="segb" role="group" aria-label="How well you know it">${CONF3.map(([k, l]) => `<button type="button" data-pp="conf" data-id="${esc(t.id)}" data-v="${k}" data-conf="${k}" aria-pressed="${t.conf === k}">${l}</button>`).join("")}</div>
      <label class="pp-wl" title="How much of the exam this topic is worth (optional)"><input type="number" class="pp-w" data-pw="${esc(t.id)}" min="0" max="100" step="1" inputmode="numeric" value="${t.weight == null ? "" : esc(t.weight)}" aria-label="Weight, percent of the exam (optional)"><span aria-hidden="true">% of exam</span></label>
      <label class="pp-done"><input type="checkbox" data-pp="done" data-id="${esc(t.id)}" ${t.done ? "checked" : ""}> Studied</label>
      <button type="button" class="x-btn" data-pp="rm" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.name)}">${CLOSE}</button></div>
    <button type="button" class="link-btn pp-mat-t" data-pp="mat" data-id="${esc(t.id)}" aria-expanded="${open}">${links.length ? `Linked material (${links.length})` : "No linked material"}</button>
    ${links.length && !open ? `<span class="mini pp-mat-s">${esc(links.slice(0, 3).map(l => linkIcon(l.k) + ": " + l.title).join(" · "))}</span>` : ""}
    ${open ? `<div class="pp-mat">${links.length ? `<ul>${links.map((l, i) => `<li><span class="pp-lk">${linkIcon(l.k)}</span> ${esc(l.title)}${l.k === "deck" ? ` <span class="mini">${l.cardIds ? l.total + " matching cards" : l.total + " cards"}${l.due ? `, ${l.due} due` : ""}</span>` : ""}<button type="button" class="x-btn" data-pp="unlink" data-id="${esc(t.id)}" data-i="${i}" aria-label="Remove link to ${esc(l.title)}">${CLOSE}</button></li>`).join("")}</ul>` : `<p class="mini" style="margin:0">Nothing matched this topic in this course.</p>`}
      <div class="cl-new"><select data-pp-add="${esc(t.id)}" aria-label="Link a deck, note, quiz or file"><option value="">Link something…</option>${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select><button type="button" class="btn small" data-pp="rematch" data-id="${esc(t.id)}">Re-match</button></div>
      ${!links.length ? `<p class="mini pp-gen">No material for ${esc(t.name)}: <button type="button" class="link-btn" data-pp="gen" data-topic="${esc(t.id)}">Make Cards for ${esc(t.name)}</button></p>` : ""}</div>` : ""}
    ${dead ? `<span class="mini">${dead} linked item${dead === 1 ? " is" : "s are"} gone and will be skipped.</span>` : ""}
  </li>`;
}
function drawPlan(){
  const ex = exOf(); if (!ex) { dlg.close(); return; }
  const body = $("#ppBody"), foot = $("#ppFoot"); if (!body) return;
  const out = compute(), today = todayISO();
  const days = isDate(S.due) ? dayDiff(today, S.due) : 0, exams = upcoming(), have = sessionsOf(ex.id), done = have.filter(t => t.status === "done").length;
  const bits = [];
  if (out && !out.err) {
    const s = out.summary;
    bits.push(`<p class="pp-sum"><b>${out.sessions.length}</b> session${out.sessions.length === 1 ? "" : "s"} over <b>${s.days}</b> day${s.days === 1 ? "" : "s"}, <b>${fmtHM(s.minutes / 60)}</b> in all, across <b>${s.topics}</b> topic${s.topics === 1 ? "" : "s"}${out.crash ? ". <b>Crash plan</b>" : ""}.${have.length ? ` Your ${done} finished session${done === 1 ? "" : "s"} stay${done === 1 ? "s" : ""}; the rest are re-spread.` : ""}</p>`);
    if (out.warnings.length) bits.push(`<ul class="ep-warn">${out.warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>`);
    if (out.offers.length) bits.push(`<p class="mini pp-offer">${out.offers.slice(0, 3).map(o => esc(o.text)).join(". ")}. <button type="button" class="link-btn" data-pp="gen">Open the Card Maker</button></p>`);
    const byDate = {}; out.sessions.forEach(x => { (byDate[x.date] = byDate[x.date] || []).push(x); });
    bits.push(`<details class="pp-prev" ${S.open.prev ? "open" : ""}><summary>Preview the Days</summary><ol class="ep-days-list">${Object.keys(byDate).sort().map(d => `<li class="ep-day"><div class="ep-day-head"><b>${esc(fmtDate(d))}</b><span class="mini">${fmtHM(byDate[d].reduce((a, x) => a + x.min, 0) / 60)}</span></div><ul>${byDate[d].map(x => `<li class="ep-b k-${x.kind === "cards" ? "cards" : x.kind === "past" ? "practice" : x.kind === "light" ? "final" : x.kind === "recap" ? "final" : x.kind === "questions" ? "mistakes" : x.kind === "learn" ? "learn" : "recall"}"><span class="ep-k">${esc(x.kind === "past" || x.kind === "light" ? EXAMPREP.KIND_LABEL[x.kind] : x.topic + ": " + KLOW[x.kind])}</span><span class="mini">${x.min}m${x.slot ? " · " + esc(fmtTime(hmm(x.slot.s))) : ""}</span><span class="ep-t">${esc(x.text)}</span></li>`).join("")}</ul></li>`).join("")}</ol></details>`);
  } else bits.push(`<p class="ep-warn pp-err" role="status" style="margin:0;padding:8px 12px">${esc((out && out.warnings[0]) || "Pick the exam date to see the plan.")}</p>`);
  body.innerHTML = `
    ${exams.length > 1 || !exams.some(e => e.id === ex.id) ? `<label class="f"><span class="lh">Exam</span><select id="ppExam">${exams.concat(exams.some(e => e.id === ex.id) ? [] : [ex]).map(e => `<option value="${esc(e.id)}" ${e.id === ex.id ? "selected" : ""}>${esc(e.title)}${courseOf(e.courseId) ? " · " + esc(courseLabel(courseOf(e.courseId))) : ""} · ${esc(fmtDate(e.due))}</option>`).join("")}</select></label>` : `<p class="pp-exam"><b>${esc(examName(ex))}</b></p>`}
    <div class="two"><label class="f">Exam Date<input type="date" id="ppDue" value="${esc(S.due)}" min="${esc(addDays(today, 1))}"></label>
      <label class="f"><span class="lh">Time <span class="hint">optional</span></span><input type="time" id="ppTime" value="${esc(S.time)}"></label></div>
    <p class="mini" style="margin:0">${isDate(S.due) ? `${days} day${days === 1 ? "" : "s"} to go.` : ""}${have.length ? ` This exam already has a plan: ${done} of ${have.length} sessions done.` : ""}</p>
    ${lessonHtml(out)}
    <label class="f"><span class="lh">Course <span class="hint">material is matched within it</span></span><select id="ppCourse"><option value="">No course</option>${coursesArr().map(c => `<option value="${esc(c.id)}" ${c.id === S.courseId ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
    <fieldset><legend>What It Covers</legend>
      ${window.SBLC ? SBLC.prepHtml(ex) : ""}<ul class="ep-topics pp-topics">${S.topics.map(topicLi).join("")}</ul>
      <textarea id="ppAdd" rows="2" placeholder="Type or paste topics: one per line, or separated by commas" aria-label="Add topics" maxlength="3000">${esc(S.addText || "")}</textarea>
      <div class="ep-find"><button type="button" class="btn small" data-pp="add">Add Topics</button><button type="button" class="btn small" data-pp="suggest">Suggest Topics</button>${aiReady("exam") ? `<button type="button" class="btn small ai-btn" data-pp="aifind">${AI_ICON} Find in My Files</button>` : ""}<span class="mini" id="ppFindMsg" aria-live="polite">${esc(S.msg)}</span></div>
      <p class="mini" style="margin:6px 0 0">Mark how well you know each one. Shaky topics get more time and come back more often.</p>
    </fieldset>
    <fieldset><legend>Exam Format <span class="hint">optional</span></legend>
      <div class="ep-days" role="group" aria-label="Exam format">${EXAMPREP.STYLES.map(([k, l]) => `<button type="button" data-pp="style" data-v="${k}" aria-pressed="${S.style.includes(k)}">${l}</button>`).join("")}</div>
      <input type="text" id="ppStyleText" value="${esc(S.styleText)}" maxlength="200" placeholder="e.g. 60 questions, 2 hours" aria-label="Format details" style="margin-top:8px"></fieldset>
    <fieldset><legend>Your Time</legend>
      <div class="segb" role="group" aria-label="Study intensity">${INT3.map(([m, l, d]) => `<button type="button" data-pp="int" data-v="${m}" aria-pressed="${S.intensity === m}">${l} <span class="mini">${d}</span></button>`).join("")}</div>
      <p class="mini" style="margin:6px 0 0">Study time a day. ${availActive() ? "Sessions go in your free time, skipping classes, work and shifts." : `Based on your ${fmtHM(dailyHours())} a day.`}</p>
      <div class="ep-days" role="group" aria-label="Study days">${DAYN.map((l, k) => `<button type="button" data-pp="day" data-v="${k}" aria-pressed="${S.days.includes(k)}">${l}</button>`).join("")}</div>
      <label class="f" style="margin-top:8px"><span class="lh">Start <span class="hint">optional; defaults to today, or ${S.lesson && S.lesson.early ? 4 : 3} weeks before a far-off exam</span></span><input type="date" id="ppStart" value="${esc(S.start)}" min="${esc(today)}"></label>
      <label class="mi-check"><input type="checkbox" data-pp="light" ${S.light ? "checked" : ""}> Light review the day before (no new material)</label>
      <label class="mi-check"><input type="checkbox" data-pp="rest" ${S.rest ? "checked" : ""}> Keep the day before the exam free as a rest day</label>
      ${aiReady("exam") ? `<label class="mi-check"><input type="checkbox" data-pp="ai" ${S.ai ? "checked" : ""}> ${AI_ICON} Word each session’s instruction with AI <span class="mini">(dates and minutes stay exact)</span></label>${aiModelBar()}${typeof aiStarterLineHtml === "function" ? aiStarterLineHtml("exam") : ""}` : ""}
    </fieldset>
    ${bits.join("")}
    <p class="status-msg" id="ppStatus" style="margin:0" aria-live="polite"></p>`;
  const n = out && !out.err ? out.sessions.length : 0;
  foot.innerHTML = `${have.length && !S.replan ? `<button type="button" class="btn" data-pp="view">Back to Plan</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="ppCreate" data-pp="create" ${n ? "" : "disabled"}>${have.length ? `Re-plan ${n} Session${n === 1 ? "" : "s"}` : `Create Plan (${n} Session${n === 1 ? "" : "s"})`}</button>`;
  const t = $("#ppTitle"); if (t) t.textContent = have.length ? "Re-Plan Exam Prep" : "Exam Prep";
}
/* What the last reflection changed, one line each, each with its own Undo */
const LATE = {night: "last time you started the night before", short: "last time you started 1 or 2 days before", cram: "last time it came down to one long session the night before"};
function lessonHtml(out){
  const L = S.lesson; if (!L) return "";
  const lines = [], first = out && !out.err && out.sessions.length ? out.sessions[0].date : "";
  const undo = k => ` <button type="button" class="link-btn" data-pp="lesson" data-k="${k}">Undo</button>`;
  if (L.early) {
    const n = first && isDate(S.due) ? dayDiff(first, S.due) : 0;
    lines.push((first ? `Starts ${fmtDate(first)}, ${n} day${n === 1 ? "" : "s"} out, with new material first so the last days are for review` : "New material comes first, so the last days are for review") + `: ${LATE[L.early] || LATE.short}.` + undo("early"));
  }
  if (L.shaky) lines.push(`Topics start at Shaky: last time you felt ${L.shaky.felt}% ready and got ${L.shaky.mark}%. Mark the ones you know as OK or Strong.` + undo("shaky"));
  if (L.questions) {
    const what = `More practice questions${out && !out.err && out.summary.paper ? ", plus a timed practice run" : ""}`;
    lines.push((L.questions.why === "format" ? `${what}: last time your flashcards and quizzes said ${L.questions.measured}%, but the exam gave ${L.questions.mark}%.` : `${what}: they worked for you last time (${L.questions.mark}%).`) + undo("questions"));
  }
  if (!lines.length) return "";
  return `<div class="pp-lesson" role="note"><b>From your reflection on ${esc(L.title || "your last exam")}</b><ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul></div>`;
}
/* the Prep plan view, top to bottom the way a student reads it: which exam and how far along you are, where you're
   heading (the forecast), your sessions day by day with the next one marked, extra practice, then your topics */
const WK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/* The topic map: every topic on the exam, one rating each, worked out from evidence, never from a guess.
   Evidence: recall on the topic's flashcards, its quiz and mock exam scores, and its last Teach It Back check (weighted most: it's
   the student explaining it). With none, the topic is "Not checked", and the student's own guess is shown as just that.
   The rows are in the order to work on them (Shaky, Not checked, OK, Strong), each with the one thing to do next. */
const LV = {weak: "Shaky", none: "Not checked", ok: "OK", strong: "Strong"}, LV_ORDER = {weak: 0, none: 1, ok: 2, strong: 3};
/* One readiness record. Every check of a topic is kept on the exam and read here, and nowhere else:
   - Teach It Back in ex.tbChecks[topic id] (99-teach-back.js);
   - the others in ex.checks[topic id][src] = {at, right, total} (SBPREP.record): "quick" a Quick Check, "listen" the cards known
     in a Listen session, "solve" practice problems solved, "mock" a Mock Exam's questions on the topic (left out when the mock's
     own result, ex.mock, already counts as the topic's quiz score);
   - solved problems saved to the exam's practice pool (ex.pool, src "solve") count as "solve" when nothing was recorded for it.
   Each is a signal {w, v, txt}: a weight, a score out of 100 and the plain words shown after "Based on". A short check counts for
   less than its raw score says (2 questions at the middle mark are added, so 1 of 1 isn't 100%), and Listen (the student's own
   "I wasn't sure") and solved problems (worked with help) weigh less than questions answered cold. */
const CHECKS = {
  quick: {w: 1.3, txt: (c, d) => `Quick Check on ${d} (${c.right} of ${c.total}${c.general ? ", general knowledge" : ""})`},
  mock: {w: 1.2, txt: (c, d) => `Mock Exam on ${d} (${c.right} of ${c.total})`},
  solve: {w: 0.8, txt: c => `${c.right} of ${c.total} practice problem${c.total === 1 ? "" : "s"} solved`},
  listen: {w: 0.6, txt: (c, d) => `Listen on ${d} (${c.right} of ${c.total} cards known)`}};
const CHECK_SRC = Object.keys(CHECKS);
const TB_V = {weak: 40, ok: 68, strong: 90};
const shrunk = (right, total) => Math.round((right + 1.2) / (total + 2) * 100);
const dayTxt = at => { try { return fmtDate(iso(new Date(Number(at)))); } catch (e) { return ""; } };
function checksOf(ex, t){
  const out = {}, all = ex && ex.checks && typeof ex.checks === "object" ? ex.checks[t.id] : null;
  if (all && typeof all === "object") CHECK_SRC.forEach(k => { const c = all[k]; if (c && Number(c.total) > 0) out[k] = {at: Number(c.at) || 0, right: clamp(Number(c.right) || 0, 0, Number(c.total)), total: Number(c.total), general: !!c.general}; });
  if (!out.solve) { const ps = poolOf(ex).filter(x => x.src === "solve" && x.topicId === t.id); if (ps.length) out.solve = {at: Math.max(...ps.map(x => Number(x.at) || 0)), right: ps.filter(x => !x.missed).length, total: ps.length}; }
  // a Mock Exam's by-topic score is already this topic's quiz score (readyFor): its questions aren't counted twice
  if (out.mock && ex.mock && ex.mock.byTopic && ex.mock.byTopic[t.id] != null) delete out.mock;
  return out;
}
function checkSignals(ex, t){
  const sig = [], tb = ex && ex.tbChecks && typeof ex.tbChecks === "object" ? ex.tbChecks[t.id] : null;
  // Teach It Back counts at the level the check gave (it weighs which points matter), its points otherwise
  if (tb && Number(tb.total) > 0) sig.push({k: "teach", w: 1.5, v: TB_V[tb.conf] || Math.round(Number(tb.right) / Number(tb.total) * 100), txt: `Teach It Back on ${dayTxt(tb.at)} (${tb.right} of ${tb.total} points)`});
  const cs = checksOf(ex, t);
  CHECK_SRC.forEach(k => { const c = cs[k]; if (c) sig.push({k, w: CHECKS[k].w, v: shrunk(c.right, c.total), txt: CHECKS[k].txt(c, dayTxt(c.at))}); });
  return sig;
}
const wMean = sig => sig.length ? Math.round(sig.reduce((a, x) => a + x.w * x.v, 0) / sig.reduce((a, x) => a + x.w, 0)) : null;
// one topic's signals as one score. Listen alone stops short of Strong: a card not marked is the student's own say, with nothing answered
const scoreOf = sig => { const v = wMean(sig); return v != null && sig.every(x => x.k === "listen") ? Math.min(v, 79) : v; };
// the checks of one topic as one figure, for the readiness percentage (readyFor)
const checkPct = (ex, t) => scoreOf(checkSignals(ex, t));
const levelOf = score => score == null ? "none" : score >= 80 ? "strong" : score >= 55 ? "ok" : "weak";
function verdicts(ex){
  if (typeof ex === "string") ex = state.tasks[ex]; if (!ex) return [];
  const P = prepOf(ex), r = readyMemo(ex);
  return P.topics.map((t, i) => {
    const b = r.byTopic[t.id] || {}, sig = checkSignals(ex, t), tb = ex.tbChecks && typeof ex.tbChecks === "object" ? ex.tbChecks[t.id] : null;
    if (b.quiz != null) sig.push({k: "quiz", w: 1.2, v: b.quiz, txt: `${b.quizBy || "quiz"} ${b.quiz}%`});
    if (b.mastery != null) sig.push({k: "cards", w: 1, v: b.mastery, txt: `flashcards ${b.mastery}% known`});
    const score = scoreOf(sig);
    return {t, i, lvl: levelOf(score), score, basis: sig.map(x => x.txt), guess: t.conf || "ok", links: liveLinks(t.links), cov: b.cov || 0, pct: b.pct == null ? null : b.pct, tb: tb || null};
  });
}
// the order to work on topics: Shaky, then not checked (the ones you said are Shaky first), then OK, then Strong
const GUESS = {weak: 0, ok: 1, strong: 2};
const byNeed = (a, b) => LV_ORDER[a.lvl] - LV_ORDER[b.lvl] || (a.lvl === "none" ? (GUESS[a.guess] ?? 1) - (GUESS[b.guess] ?? 1) : 0) || a.i - b.i;
function mapOf(ex){
  if (typeof ex === "string") ex = state.tasks[ex];
  if (!ex) return {V: [], total: 0, checked: 0, weak: 0, none: 0, ok: 0, strong: 0, pct: null, next: null, from: "plan"};
  const V = verdicts(ex), n = k => V.filter(v => v.lvl === k).length, r = readyMemo(ex);
  return {V, total: V.length, checked: V.length - n("none"), weak: n("weak"), none: n("none"), ok: n("ok"), strong: n("strong"),
    // the exam's readiness today, from the same record (null until there is evidence)
    pct: hasPlan(ex) ? r.pct : null,
    next: V.slice().sort(byNeed).find(v => v.lvl !== "strong") || null,
    from: ex.scope && ex.scope.guide ? "guide" : ex.scope && ex.scope.at ? "confirmed" : "plan"};
}
function mapLine(M){ return M.total ? `${M.checked} of ${M.total} topics checked${M.weak ? ` · ${M.weak} Shaky` : ""}${M.strong ? ` · ${M.strong} Strong` : ""}` : ""; }
function mapBar(M, cls){ return `<div class="tm-bar${cls ? " " + cls : ""}" role="img" aria-label="${esc(mapLine(M))}">${M.V.map(v => `<i class="l-${v.lvl}" title="${esc(v.t.name + ": " + LV[v.lvl])}"></i>`).join("")}</div>`; }
/* Which check a topic gets, one rule everywhere (the topic map, the forecast's next move, Quick Check's last screen, the free
   offers): a Shaky topic (or one not checked yet that the student marked Shaky) gets Teach It Back, the deeper check that finds
   the gaps; every other topic gets a Quick Check, five questions. */
const CHECK_RULE = "Shaky topics get Teach It Back, the deeper check. The rest get a Quick Check: 5 questions.";
const deep = v => !!v && (v.lvl === "weak" || (v.lvl === "none" && v.guess === "weak"));
const examOpen = ex => !!ex && ex.status !== "done" && !!ex.due && ex.due >= todayISO();
// {kind: "teach" | "quick", label} for a topic of an exam still to come, else null
function stepFor(ex, v){
  if (!v || !examOpen(ex)) return null;
  if (deep(v) || !window.SBQUICK) return window.SBTEACH ? {kind: "teach", label: !deep(v) && v.lvl === "none" ? "Check It" : v.lvl === "strong" ? "Check Again" : "Teach It Back"} : null;
  return {kind: "quick", label: v.lvl === "none" ? "Check It" : "Check Again"};
}
// that step as a button: a link on a topic row; o.cls "btn small primary" where it's the screen's next move
function stepBtn(ex, v, o){
  const st = stepFor(ex, v); if (!st) return "";
  o = o || {}; const label = o.label || st.label;
  if (st.kind === "teach") return SBTEACH.btn ? SBTEACH.btn(ex, v.t, label, o.cls) : "";
  return SBQUICK.btn ? SBQUICK.btn(ex, v.t, label, o.cls) : "";
}
// the one thing to do next on a topic, then what else helps
function nextStep(ex, v){
  const st = stepFor(ex, v), main = stepBtn(ex, v), deck = v.links.find(l => l.k === "deck");
  // Teach It Back stays within reach on an OK topic, as the deeper check
  const tb = st && st.kind === "quick" && v.lvl === "ok" && window.SBTEACH && SBTEACH.btn ? SBTEACH.btn(ex, v.t, "Teach It Back") : "";
  const cards = deck ? `<button type="button" class="link-btn" data-pp="deck" data-deck="${esc(deck.id)}">Review ${esc(deck.title)}</button>` : "";
  const make = v.links.length ? "" : `<button type="button" class="link-btn" data-pp="gen" data-topic="${esc(v.t.id)}" aria-label="Make cards for ${esc(v.t.name)}">Make Cards</button>`;
  if (v.lvl === "weak") return [main, cards, make].filter(Boolean).join("");
  if (v.lvl === "none") return [main, make].filter(Boolean).join("");
  if (v.lvl === "ok") return [main, tb, cards].filter(Boolean).join("");
  return main;
}
const basisLine = v => v.basis.length ? "Based on " + v.basis.join(", ") : `No checks yet${v.guess !== "ok" ? ` · you said ${LV[v.guess]}` : ""}${v.links.length ? "" : " · nothing to study it with yet"}`;
/* List or Map (the student's choice, kept on this device: studyboard:prep tmView). The list is the rows above; the map draws the
   same topics as nodes around the exam, coloured by level, with each topic's linked decks, notes, classes and files as small
   satellites. Tapping a topic shows its basis line and its next step under the map (the Do Next topic to start with). */
const TMSEL = {};
const tmView = () => ppLoad().tmView === "map" ? "map" : "list";
function topicMapHtml(ex){
  const M = mapOf(ex); if (!M.total) return "";
  const from = M.from === "guide" ? "From your study guide." : M.from === "confirmed" ? "The topics you confirmed." : "From your Prep Plan. Add the study guide so nothing on the exam is missing.";
  const view = tmView();
  const rows = M.V.slice().sort(byNeed).map(v => `<li class="tm-row l-${v.lvl}${M.next && v === M.next ? " is-next" : ""}">
      <div class="tm-top"><b class="tm-name">${esc(v.t.name)}</b><span class="tm-lvl l-${v.lvl}">${esc(LV[v.lvl])}</span>${M.next && v === M.next ? `<span class="tm-nexttag">Do Next</span>` : ""}</div>
      <p class="tm-basis mini">${esc(basisLine(v))}</p>
      <div class="tm-acts">${nextStep(ex, v)}</div></li>`).join("");
  const sw = `<div class="segb tm-sw" role="group" aria-label="Show the topics as"><button type="button" data-pp="tm-view" data-v="list" aria-pressed="${view === "list"}">List</button><button type="button" data-pp="tm-view" data-v="map" aria-pressed="${view === "map"}">Map</button></div>`;
  return `<section class="tm" aria-labelledby="tmH"><div class="tm-head"><h3 class="fsec pp-sec" id="tmH">What's on Your ${esc(ex.title)}</h3><span class="mini tm-sum">${esc(mapLine(M))}</span>${sw}</div>
    ${mapBar(M)}
    <p class="mini tm-from">${esc(from)} <button type="button" class="link-btn" data-pp="scope">${M.from === "plan" ? "Add Study Guide" : "Change What's On It"}</button></p>
    ${examOpen(ex) && window.SBQUICK && window.SBTEACH ? `<p class="mini tm-rule">${esc(CHECK_RULE)}</p>` : ""}
    ${view === "map" ? mapSvgHtml(ex, M) : `<ul class="tm-list">${rows}</ul>`}</section>`;
}
// a topic's satellites: its linked decks, notes (a class's notes count as the class), files and quizzes
function satsOf(v){
  return v.links.map(l => {
    const n = l.k === "note" ? state.notes[l.id] : null, cls = !!(n && (n.lecAt || n.lec || n.lecId));
    const k = l.k === "deck" ? "deck" : l.k === "quiz" ? "quiz" : l.k === "file" ? "file" : cls ? "class" : "note";
    return {k, title: l.title || ({deck: "Deck", quiz: "Quiz", file: "File", class: "Class", note: "Note"})[k]};
  });
}
const SAT_L = {deck: "D", note: "N", class: "C", file: "F", quiz: "Q"}, SAT_N = {deck: "Deck", note: "Note", class: "Class", file: "File", quiz: "Quiz"};
function wrap2(name, n){
  const w = String(name).split(/\s+/), out = [""];
  w.forEach(x => { const cur = out[out.length - 1]; if (!cur || (cur + " " + x).length <= n) out[out.length - 1] = cur ? cur + " " + x : x; else out.push(x); });
  if (out.length > 2) { out.length = 2; out[1] = out[1].slice(0, n - 1) + "…"; }
  return out.map(x => x.length > n + 2 ? x.slice(0, n) + "…" : x);
}
function mapSvgHtml(ex, M){
  const V = M.V.slice().sort(byNeed), n = V.length, W = 400, H = n > 6 ? 380 : 340, cx = W / 2, cy = H / 2;
  const sel = V.find(v => v.t.id === TMSEL[ex.id]) || M.next || V[0];
  const r = n > 8 ? 17 : n > 5 ? 21 : 25, rx = n > 1 ? 140 : 0, ry = n > 1 ? (H / 2 - 52) : 0;
  // topics round the exam, from the top, the order to work on them going clockwise
  const pos = V.map((v, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, n); return {v, a, x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a)}; });
  const name = ex.title.length > 16 ? ex.title.slice(0, 15) + "…" : ex.title;
  const lines = pos.map(p => `<line class="tm-edge" x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}"/>`).join("");
  const nodes = pos.map(p => {
    const v = p.v, sats = satsOf(v), on = v === sel, out = {x: Math.cos(p.a), y: Math.sin(p.a)};
    // satellites fan out on the outer side of the topic
    const shown = sats.slice(0, 4), more = sats.length - shown.length;
    const satH = shown.map((s, k) => { const sp = 0.62, a = p.a + (k - (shown.length - 1) / 2) * sp, d = r + 13, x = p.x + d * Math.cos(a), y = p.y + d * Math.sin(a) * 0.9;
      return `<g class="tm-sat k-${s.k}"><title>${esc(SAT_N[s.k] + ": " + s.title)}</title><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5"/><text x="${x.toFixed(1)}" y="${(y + 3.2).toFixed(1)}">${SAT_L[s.k]}</text></g>`; }).join("")
      + (more > 0 ? `<text class="tm-more" x="${(p.x + (r + 26) * out.x).toFixed(1)}" y="${(p.y + (r + 26) * out.y * 0.9 + 3).toFixed(1)}">+${more}</text>` : "");
    // the label sits under the node, or above it for the topics in the top half; it moves past the satellites when they fan out on its
    // side (a topic at 4 or 8 o'clock had its "N" badge drawn over its name), with a little more room above where the badge sat on the name
    const lab = wrap2(v.t.name, n > 8 ? 12 : 15), below = p.y >= cy - 4 || n === 1, ly = below ? p.y + r + 13 + (sats.length && out.y > 0.25 ? 12 : 0) : p.y - r - 8 - (lab.length - 1) * 12 - (sats.length && out.y < -0.25 ? 16 : 0);
    const label = `<text class="tm-lab" x="${p.x.toFixed(1)}" y="${ly.toFixed(1)}">${lab.map((t, k) => `<tspan x="${p.x.toFixed(1)}" dy="${k ? 12 : 0}">${esc(t)}</tspan>`).join("")}</text>`;
    return `<g class="tm-node l-${v.lvl}${on ? " is-on" : ""}${M.next && v === M.next ? " is-next" : ""}" role="button" tabindex="0" data-pp="tm-pick" data-topic="${esc(v.t.id)}" aria-pressed="${on}" aria-label="${esc(`${v.t.name}: ${LV[v.lvl]}${M.next && v === M.next ? ", do next" : ""}. ${sats.length} linked`)}">
      ${satH}<circle class="tm-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}"/>${M.next && v === M.next ? `<circle class="tm-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r + 4}"/>` : ""}<text class="tm-in" x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}">${v.lvl === "none" ? "?" : ""}</text>${label}</g>`;
  }).join("");
  // fit the height to what is drawn (three topics leave the bottom of the ellipse empty); the top topic's name gets room above it,
  // so it doesn't press against the line of text over the map (it was clipped to the top of the drawing, y 0)
  const ys = pos.map(p => p.y).concat([cy]), y0 = Math.floor(Math.min(...ys) - r - 50), y1 = Math.min(H, Math.ceil(Math.max(...ys) + r + 46));
  const svg = `<svg class="tm-svg" viewBox="0 ${y0} ${W} ${y1 - y0}" role="group" aria-label="${esc(`Map of the ${n} topics on ${ex.title}. ${mapLine(M)}`)}">${lines}
    <g class="tm-exam"><circle cx="${cx}" cy="${cy}" r="34"/><text x="${cx}" y="${cy - 2}">${esc(name)}</text><text class="tm-exam-d" x="${cx}" y="${cy + 12}">${esc(fmtShort(ex.due))}</text></g>${nodes}</svg>`;
  const key = `<p class="tm-key mini" aria-hidden="true">${["weak", "ok", "strong", "none"].map(k => `<span><i class="l-${k}"></i>${LV[k]}</span>`).join("")}<span class="tm-key-s">D Deck · N Note · C Class · F File</span></p>`;
  const det = sel ? `<div class="tm-row tm-pick l-${sel.lvl}${M.next && sel === M.next ? " is-next" : ""}" aria-live="polite"><div class="tm-top"><b class="tm-name">${esc(sel.t.name)}</b><span class="tm-lvl l-${sel.lvl}">${esc(LV[sel.lvl])}</span>${M.next && sel === M.next ? `<span class="tm-nexttag">Do Next</span>` : ""}</div>
      <p class="tm-basis mini">${esc(basisLine(sel))}</p>${sel.links.length ? `<p class="tm-links mini">${satsOf(sel).map(s => `<span class="tm-lk k-${s.k}">${esc(SAT_N[s.k])}: ${esc(s.title)}</span>`).join("")}</p>` : ""}
      <div class="tm-acts">${nextStep(ex, sel)}</div></div>` : "";
  return `<div class="tm-map">${svg}${key}${det}</div>`;
}
/* One offer per exam (the free plan's automatic offers): the exam's weakest topic decides which free check is offered for it on a
   given day, never both: a Shaky topic gets Teach It Back's free check (99-teach-back.js offerHtml), any other gets the free Quick
   Check (99-offers.js). When the free one it would get is used up, the other is offered instead. -> {kind: "teach" | "quick", v} or null */
function offerFor(ex){
  if (typeof ex === "string") ex = state.tasks[ex];
  if (!ex || !examOpen(ex) || !prepOf(ex).topics.length) return null;
  const P0 = typeof PLAN !== "undefined" && PLAN ? PLAN : null, M = mapOf(ex), V = M.V.slice().sort(byNeed).filter(v => v.lvl !== "strong"); if (!V.length) return null;
  const tLeft = !!(P0 && P0.runsLeft && P0.runsLeft("teach", ex.id) > 0 && window.SBTEACH), qLeft = !!(P0 && P0.runsLeft && P0.runsLeft("quiz") > 0 && window.SBQUICK);
  const v = V[0], want = deep(v) ? "teach" : "quick";
  if (want === "teach" && tLeft) return {kind: "teach", v};
  if (want === "quick" && qLeft) return {kind: "quick", v};
  if (qLeft) return {kind: "quick", v}; if (tLeft) return {kind: "teach", v};
  return null;
}
/* The exam's practice pool (ex.pool, on the exam so it syncs): questions the student met somewhere else and should meet again
   before the exam: problems worked in Stuck?, and questions missed in a Quick Check or a Mock Exam. Quick Check asks from it,
   and Last Look lists the missed ones. At most 60, the newest kept; the same question added again replaces the earlier one.
   A question with choices keeps them (type, options, correct), so it's asked again the way it was. */
const POOL_MAX = 60;
const poolOf = ex => ex && Array.isArray(ex.pool) ? ex.pool.filter(x => x && typeof x.q === "string" && x.q) : [];
const pool = examId => poolOf(state.tasks[examId]).map(x => Object.assign({}, x));
const qKey = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// o: one question {q, a, topicId, src, missed}, or a list of them (added in one change)
// got: questions answered right, to stop counting as missed, in the same change
function poolAdd(examId, o, got){
  const ex = examId && state.tasks[examId]; if (!ex || !MILESTONE(ex.type) || ex.prepFor || !o) return false;
  const ne = clone(ex), g = got ? poolGot(ne, got) : 0; if (!poolPut(ne, o) && !g) return false;
  applyChanges([{kind: "task", id: examId, after: normTask(ne)}], "", null, {quiet: true});
  return true;
}
// the same, onto a copy of the exam that is saved with other changes (a Mock Exam's result): how many were added
const tidy = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n), tidyQ = q => tidy(q, 600);
function poolPut(ne, o){
  const known = new Set((ne.prep && Array.isArray(ne.prep.topics) ? ne.prep.topics : []).map(t => t.id));
  let list = poolOf(ne), n = 0;
  (Array.isArray(o) ? o : [o]).forEach(x => {
    if (!x) return; const q = tidyQ(x.q), a = tidy(x.a, 800); if (q.length < 3) return;
    const it = {id: uid(), q, a, topicId: x.topicId && known.has(x.topicId) ? x.topicId : topicFor(ne.id, q + " " + a), src: tidy(x.src, 20), missed: !!x.missed, at: Date.now()};
    const os = (Array.isArray(x.options) ? x.options : []).slice(0, 8).map(o => tidy(typeof o === "string" ? o : o && o.text, 300)), k = Array.isArray(x.correct) && x.correct.length === 1 ? Number(x.correct[0]) : -1;
    if (x.type === "short" && a) it.type = "short";
    else if ((x.type === "single" || x.type === "truefalse") && os.length > 1 && os[k]) Object.assign(it, {type: x.type, options: os, correct: [k]});
    list = list.filter(y => qKey(y.q) !== qKey(q)).concat(it); n++;
  });
  if (n) ne.pool = list.slice(-POOL_MAX);
  return n;
}
// questions answered right this time stop counting as missed (they stay in the pool, and out of Last Look)
function poolGot(ne, qs){
  const got = new Set((qs || []).map(q => qKey(tidyQ(q))).filter(Boolean)); let n = 0;
  poolOf(ne).forEach(x => { if (x.missed && got.has(qKey(x.q))) { x.missed = false; n++; } });
  return n;
}
/* A check's result, kept on the exam (see "One readiness record" above). The topic's own confidence follows its new level, as it
   does after Teach It Back, so the plan gives a Shaky topic more time. One step, with Undo in the toast (o.quiet: no toast).
   o.miss: the questions missed, for the practice pool (poolPut); o.got: the ones answered right (poolGot), in the same step.
   Returns {was, lvl, pooled} (the topic's level before and after, how many went to the pool), or null when there was nothing to store it on. */
function record(examId, topicId, o){
  const ex = examId && state.tasks[examId], t = ex && ex.prep && Array.isArray(ex.prep.topics) ? ex.prep.topics.find(x => x.id === topicId) : null;
  if (!t || !o || !CHECKS[o.src]) return null;
  const total = Math.round(Number(o.total)), right = clamp(Math.round(Number(o.right) || 0), 0, total); if (!(total > 0)) return null;
  const before = verdicts(ex).find(v => v.t.id === topicId), was = before ? before.lvl : "none";
  const ne = clone(ex), rec = {at: Date.now(), right, total}; if (o.general) rec.general = true;
  ne.checks = Object.assign({}, ne.checks && typeof ne.checks === "object" ? ne.checks : {});
  ne.checks[topicId] = Object.assign({}, ne.checks[topicId] || {}, {[o.src]: rec});
  // the level this gives, worked out on the exam as it will be
  const lvlOf = e => { const b = readyFor(e).byTopic[topicId] || {}, sig = checkSignals(e, t); if (b.quiz != null) sig.push({w: 1.2, v: b.quiz}); if (b.mastery != null) sig.push({w: 1, v: b.mastery}); return levelOf(scoreOf(sig)); };
  const lvl = lvlOf(ne), nt = ne.prep.topics.find(x => x.id === topicId);
  if (lvl !== "none" && nt.conf !== lvl) { nt.conf = lvl; if (Array.isArray(ne.planTopics)) ne.planTopics = ne.prep.topics.map(x => ({name: x.name, conf: x.conf})); }
  if (o.got) poolGot(ne, o.got);
  const pooled = o.miss && o.miss.length ? poolPut(ne, o.miss) : 0;
  applyChanges([{kind: "task", id: examId, after: normTask(ne)}], `${t.name}: ${LV[lvl]} on your ${ex.title} topics`, null, o.quiet ? {quiet: true} : undefined);
  return {was, lvl, pooled};
}
// the next exam or quiz still to come in a course, on or after a day: its id, or ""
function examFor(courseId, dateISO){
  const from = isDate(dateISO) ? dateISO : todayISO(); if (!courseId) return "";
  const ex = tasksArr().filter(t => MILESTONE(t.type) && !t.prepFor && t.status !== "done" && (t.courseId || "") === courseId && t.due && t.due >= from).sort((a, b) => a.due.localeCompare(b.due) || String(a.time || "").localeCompare(String(b.time || "")))[0];
  return ex ? ex.id : "";
}
/* The exam topic a piece of text is about: its id, or "". First by name (the topic's own words in the text, as material is
   matched to a topic); failing that, by the words the text shares with the topic's linked cards and notes (2 or more, and more
   than any other topic), so "Why does a satellite stay in orbit?" finds Circular Motion through its deck. */
let TF_CACHE = {k: "", m: {}};
function topicWords(ex, t){
  const k = (state.updated || 0) + "|" + ex.id; if (TF_CACHE.k !== k) TF_CACHE = {k, m: {}};
  if (TF_CACHE.m[t.id]) return TF_CACHE.m[t.id];
  let text = "";
  (t.links || []).forEach(l => {
    if (l.k === "deck" && state.decks[l.id]) { const ids = l.cardIds && l.cardIds.length ? new Set(l.cardIds) : null; state.decks[l.id].cards.filter(c => !c.draft && !c.suspended && (!ids || ids.has(c.id))).slice(0, 200).forEach(c => { text += ` ${c.front || ""} ${c.back || ""}`; }); }
    else if (l.k === "note" && state.notes[l.id] && !state.notes[l.id].archived) text += " " + String(state.notes[l.id].text || "").slice(0, 4000);
  });
  return (TF_CACHE.m[t.id] = new Set(EXAMPREP.core(EXAMPREP.tokens(text.slice(0, 30000)))));
}
function topicFor(examId, text){
  const ex = examId && state.tasks[examId], topics = ex && ex.prep && Array.isArray(ex.prep.topics) ? ex.prep.topics.filter(t => t && t.id && t.name) : [];
  text = String(text == null ? "" : text).slice(0, 4000); if (!topics.length || !text.trim()) return "";
  const doc = EXAMPREP.mkDoc(text.slice(0, 160), text, "");
  const named = topics.map(t => ({t, s: EXAMPREP.scoreDoc(EXAMPREP.tokens(t.name), doc)})).filter(x => x.s >= 0.6).sort((a, b) => b.s - a.s || b.t.name.length - a.t.name.length)[0];
  if (named) return named.t.id;
  const W = EXAMPREP.core(EXAMPREP.tokens(text)); if (W.length < 2) return "";
  const hits = topics.map(t => { const set = topicWords(ex, t); return {t, n: W.filter(w => set.has(w)).length}; }).sort((a, b) => b.n - a.n);
  return hits[0].n >= 2 && hits[0].n >= Math.ceil(W.length * 0.34) && (!hits[1] || hits[0].n > hits[1].n) ? hits[0].t.id : "";
}
/* Sorting an exam's material into its topics by meaning, with the search-by-meaning model Studyboard already has (Studyboard AI
   Pro, the student's own key, or the small model on this device; none set up: the word matching alone). Each card, note and file
   of the exam's course goes to the one topic it is clearly closest to: closer to it than to any other topic by a margin, and not
   among the least related fifth of the material. A deck then links to a topic whole (most of its cards went there) or by its cards.
   The result is saved in the topics' own links, the one place the Prep Plan, Teach It Back and Mock Exam all read, merged with
   what the topic's words find. Topics the student edited keep their links, and material taken off a topic (t.unlinked) never goes
   back. Sorted again only when the topics or the material change (prep.sorted.sig). */
const SORTED = {busy: new Map(), vec: new Map()};
const cosine = (a, b) => { let d = 0, x = 0, y = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return x && y ? d / Math.sqrt(x * y) : 0; };
async function sortVecs(texts){
  const todo = [...new Set(texts.filter(t => !SORTED.vec.has(t)))];
  for (let i = 0; i < todo.length; i += 96) {
    const part = todo.slice(i, i + 96), v = await SBSEARCH.embedTexts(part, false);
    if (!v || v.length !== part.length) return null;
    part.forEach((t, j) => SORTED.vec.set(t, v[j]));
  }
  if (SORTED.vec.size > 3000) [...SORTED.vec.keys()].slice(0, SORTED.vec.size - 3000).forEach(k => SORTED.vec.delete(k));
  return texts.map(t => SORTED.vec.get(t));
}
// the exam's material that can be sorted: its course's cards (up to 120 a deck, 400 in all), notes and files, without what isn't on it
function sortItems(ex){
  const cid = ex.courseId || "", off = new Set(ex.scope && Array.isArray(ex.scope.off) ? ex.scope.off : []), out = [];
  decksArr().filter(d => (d.courseId || "") === cid && !d.archived && !off.has("deck:" + d.id)).forEach(d => (d.cards || []).filter(c => !c.draft && !c.suspended && String(c.front || "").trim()).slice(0, 120).forEach(c => {
    if (out.length < 400) out.push({k: "card", deck: d.id, id: c.id, text: `${String(c.front || "").slice(0, 200)} - ${String(c.back || "").slice(0, 300)}`});
  }));
  notesArr().filter(n => (n.courseId || "") === cid && !n.archived && String(n.text || "").trim().length > 40 && !off.has("note:" + n.id)).slice(0, 60).forEach(n => {
    const h = EXAMPREP.headingsOf(n.text); out.push({k: "note", id: n.id, title: (h[0] || String(n.text).split("\n")[0] || "Note").slice(0, 60), text: `${h.join(". ")}\n${String(n.text).replace(/\[\[|\]\]/g, "").slice(0, 700)}`});
  });
  Object.values(state.files || {}).filter(f => (f.courseId || "") === cid && !off.has("file:" + f.id) && (f.kind === "file" || f.kind === "link" || f.kind === "cloud")).slice(0, 40).forEach(f => {
    const nm = EXAMPREP.cleanName(f.name || ""); if (nm.length >= 4) out.push({k: "file", id: f.id, title: f.name, text: nm});
  });
  return out;
}
const sortSig = (ex, items) => { const P = prepOf(ex); let h = 0; const s = P.topics.map(t => t.name + (t.edited ? "!" : "") + (t.unlinked || []).join(",")).join("|") + "#" + items.map(i => i.id).join(","); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
// a topic's links: what its words find (without what the student took off), then what the meaning sort found, merged deck by deck
function mergeLinks(word, found){
  const out = word.map(l => Object.assign({}, l));
  found.forEach(l => {
    const had = out.find(x => x.k === l.k && x.id === l.id);
    if (!had) { out.push(l); return; }
    if (l.k === "deck" && had.cardIds) { if (!l.cardIds) { had.cardIds = null; had.total = l.total; } else { had.cardIds = [...new Set(had.cardIds.concat(l.cardIds))].slice(0, 300); had.total = had.cardIds.length; } }
  });
  return out.slice(0, 8);
}
async function sortMaterial(exId, o){
  o = o || {};
  const ex = state.tasks[exId]; if (!ex || !ex.prep || !window.SBSEARCH || !SBSEARCH.embedTexts) return false;
  if (SORTED.busy.has(exId)) return SORTED.busy.get(exId);
  const run = (async () => {
    // nothing to sort with fewer than two topics, or when the student set every topic's material by hand
    const P = prepOf(ex), topics = P.topics.filter(t => t.name && String(t.name).trim()); if (topics.length < 2 || topics.every(t => t.edited)) return false;
    const items = sortItems(ex); if (!items.length) return false;
    const sig = sortSig(ex, items); if (!o.force && ex.prep.sorted && ex.prep.sorted.sig === sig) return false;
    const c = ex.courseId && state.courses[ex.courseId], subj = c ? `${c.name}: ` : "";
    let tv, iv;
    try { tv = await sortVecs(topics.map(t => `${subj}${t.name}`)); iv = tv ? await sortVecs(items.map(i => i.text)) : null; } catch (e) { return false; }
    if (!tv || !iv) return false;
    // each item's closest topic, kept only when it is clearly closest and the item is about one of the topics at all
    const best = items.map((it, i) => { const sims = tv.map(v => cosine(iv[i], v)); let b = 0; sims.forEach((x, j) => { if (x > sims[b]) b = j; }); const s2 = Math.max(...sims.filter((_, j) => j !== b)); return {it, t: b, b: sims[b], gap: sims[b] - s2}; });
    const bs = best.map(x => x.b).sort((a, b) => a - b), floor = bs.length >= 8 ? bs[Math.floor(bs.length * 0.2)] : 0;
    const kept = best.filter(x => x.b >= floor && x.gap >= (x.it.k === "card" ? 0.02 : 0.04));
    const now = state.tasks[exId]; if (!now || !now.prep) return false;
    const ne = clone(now), NP = ne.prep, mat = materialFor(); let moved = 0;
    (NP.topics || []).forEach(nt => {
      const i = topics.findIndex(t => t.id === nt.id); if (i < 0 || nt.edited) return;
      const off = new Set(nt.unlinked || []), mine = kept.filter(x => x.t === i), found = [];
      const byDeck = new Map(); mine.filter(x => x.it.k === "card").forEach(x => { if (!byDeck.has(x.it.deck)) byDeck.set(x.it.deck, []); byDeck.get(x.it.deck).push(x.it.id); });
      [...byDeck.entries()].sort((a, b) => b[1].length - a[1].length).forEach(([did, ids]) => {
        const d = state.decks[did]; if (!d || off.has("deck:" + did)) return;
        const n = items.filter(x => x.k === "card" && x.deck === did).length;
        if (ids.length / Math.max(1, n) >= 0.7) found.push({k: "deck", id: did, title: d.name, deckId: "", cardIds: null, total: (d.cards || []).filter(c => !c.draft && !c.suspended).length});
        else if (ids.length >= 2 || n <= 3) found.push({k: "deck", id: did, title: d.name, deckId: "", cardIds: ids.slice(0, 300), total: ids.length});
      });
      mine.filter(x => x.it.k !== "card" && !off.has(x.it.k + ":" + x.it.id)).forEach(x => found.push({k: x.it.k, id: x.it.id, title: x.it.title, deckId: "", cardIds: null, total: 0}));
      const next = mergeLinks(autoLinksFor(nt.name, ne.courseId || "", mat, nt.unlinked), found);
      const key = ls => (ls || []).map(l => l.k + ":" + l.id + ":" + (l.cardIds ? l.cardIds.length : "all")).sort().join("|");
      if (key(next) !== key(nt.links)) { nt.links = next; moved++; }
    });
    NP.sorted = {at: Date.now(), sig, by: "meaning"};
    applyChanges([{kind: "task", id: exId, after: normTask(ne)}], null);
    return moved > 0;
  })();
  SORTED.busy.set(exId, run);
  try { return await run; } finally { SORTED.busy.delete(exId); }
}
// topics the student says are on the exam (the study guide, "What's on your exam?"), added to the plan with their material
function addToPlan(id, names){
  const ex = state.tasks[id]; if (!ex || !ex.prep) return 0;
  const ne = clone(ex), have = new Set((ne.prep.topics || []).map(t => EXAMPREP.keyOf(t.name))), mat = materialFor(); let n = 0;
  names.map(x => EXAMPREP.cleanName(x)).filter(x => x && x.length >= 3).forEach(name => { const k = EXAMPREP.keyOf(name); if (have.has(k)) return; have.add(k); n++;
    ne.prep.topics.push({id: uid(), name: name.slice(0, 80), conf: "ok", weight: null, done: false, edited: true, links: autoLinksFor(name, ex.courseId || "", mat)}); });
  if (!n) return 0;
  if (Array.isArray(ne.planTopics)) ne.planTopics = ne.prep.topics.map(x => ({name: x.name, conf: x.conf}));
  applyChanges([{kind: "task", id, after: normTask(ne)}], `Added ${n} topic${n === 1 ? "" : "s"} to ${ex.title}`);
  return n;
}
/* "Plan <Topic>" (a Mock Exam's results): a study session on the topic on the next day with room before the exam, and a re-check
   two days after it (Teach It Back for a Shaky topic, else a Quick Check, as the topic map decides), in one undoable batch.
   -> {study, check, studyKind, checkKind} (check is "" when the exam is too close for one), or null */
function planTopic(examId, topicId){
  const ex = state.tasks[examId]; if (!examOpen(ex) || ex.prepFor) return null;
  const P = prepOf(ex), t = P.topics.find(x => x.id === topicId); if (!t) return null;
  const today = todayISO(), last = addDays(ex.due, -1); if (last < today) return null;
  const lt = Object.assign({}, t, {links: liveLinks(t.links)}), info = dayInfoFn(ex, today, ex.due);
  const min = clamp(Math.round((Number(P.intensity) || 90) * 0.4 / 5) * 5, 25, 45);
  const studyKind = lt.links.some(l => l.k === "deck") ? "cards" : lt.links.some(l => l.k === "note" || l.k === "file") ? "learn" : "recall";
  const v = verdicts(ex).find(x => x.t.id === topicId), checkKind = deep(v) || !window.SBQUICK ? "teach" : "questions";
  const booked = d => allTasks().filter(x => x.type === "Study" && x.status !== "done" && x.due === d).reduce((a, x) => a + minOf(x), 0);
  const free = d => { const o = info(d) || {}; return o.blocked ? -1 : (o.cap == null ? 120 : o.cap) - booked(d); };
  // the next free day: from tomorrow (today when tomorrow is the exam), the first with room; else the one with the most room
  const from = addDays(today, 1) <= last ? addDays(today, 1) : today, days = [];
  for (let d = from; d <= last; d = addDays(d, 1)) days.push(d);
  const study = days.find(d => free(d) >= min) || days.slice().sort((a, b) => free(b) - free(a) || a.localeCompare(b))[0];
  // the re-check: two days later, or the next day after that which isn't a day off (else the last one before the exam)
  const later = days.filter(d => d > study && !(info(d) || {}).blocked), check = later.find(d => d >= addDays(study, 2)) || later[later.length - 1] || "";
  const mk = (kind, date) => taskFields(ex, {kind, date, min: kind === "cards" || kind === "learn" || kind === "recall" ? min : 20, topic: t.name, topicIds: [t.id], text: EXAMPREP.textFor(kind, lt, {style: P.style}), mat: EXAMPREP.matOf(kind, lt)}, lt, P.topics);
  let order = nextOrder("todo"); const changes = [];
  [[studyKind, study], [checkKind, check]].forEach(([k, d]) => { if (!d) return; const n = newTask(Object.assign({}, mk(k, d), {order, status: "todo"})); order += 10; changes.push({kind: "task", id: n.id, after: n}); });
  const what = d => d === today ? "today" : d === addDays(today, 1) ? "tomorrow" : fmtShort(d);
  applyChanges(changes, `Planned ${t.name}: ${KLOW[studyKind]} ${what(study)}${check ? `, re-check ${what(check)}` : ""}`);
  return {study, check, studyKind, checkKind};
}
/* Book a Mock Exam into a plan that has none still to do (a plan made by hand, or before the booking rule): a timed practice session
   5 days before the exam, or the nearest day to that with the most room, from tomorrow. -> its date, or "" */
function bookMock(examId){
  const ex = state.tasks[examId]; if (!examOpen(ex) || ex.prepFor) return "";
  const today = todayISO(), last = addDays(ex.due, -1); if (last < today) return "";
  const P = prepOf(ex), info = dayInfoFn(ex, today, ex.due), min = clamp(Math.round((Number(P.intensity) || 90) * 0.75 / 5) * 5, 45, 90);
  const booked = d => allTasks().filter(x => x.type === "Study" && x.status !== "done" && x.due === d).reduce((a, x) => a + minOf(x), 0);
  const free = d => { const o = info(d) || {}; return o.blocked ? -1 : (o.cap == null ? 120 : o.cap) - booked(d); };
  const from = addDays(today, 1) <= last ? addDays(today, 1) : today, days = [];
  for (let d = from; d <= last; d = addDays(d, 1)) days.push(d);
  const target = addDays(ex.due, -5), dist = d => Math.abs(dayDiff(d, target));
  const date = days.filter(d => free(d) >= 40).sort((a, b) => dist(a) - dist(b) || b.localeCompare(a))[0] || days.slice().sort((a, b) => free(b) - free(a) || dist(a) - dist(b))[0];
  if (!date) return "";
  const n = newTask(Object.assign({}, taskFields(ex, {kind: "past", date, min, topic: "", topicIds: [], text: EXAMPREP.textFor("past", null, {style: P.style}), mat: null}, null, P.topics), {order: nextOrder("todo"), status: "todo"}));
  applyChanges([{kind: "task", id: n.id, after: n}], `Mock Exam booked for ${fmtShort(date)}`);
  return date;
}
function drawView(){
  const ex = exOf(); if (!ex) { dlg.close(); return; }
  const body = $("#ppBody"), foot = $("#ppFoot"); if (!body) return;
  const today = todayISO(), ss = sessionsOf(ex.id), sm = summaryOf(ex), r = readyMemo(ex), P = prepOf(ex);
  const past = ex.due < today, byDate = {}; ss.forEach(s => { (byDate[s.due] = byDate[s.due] || []).push(s); });
  const ev = r.evidence, evTxt = [ev.sessions ? `${ev.sessions} finished session${ev.sessions === 1 ? "" : "s"}` : "", ev.cards ? `flashcard mastery in ${ev.cards} topic${ev.cards === 1 ? "" : "s"}` : "", ev.quizzes ? `${ev.quizzes} ${ex.mock ? "quiz or mock" : "quiz"} score${ev.quizzes === 1 ? "" : "s"}` : "", ev.checks ? `checks in ${ev.checks} topic${ev.checks === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
  const order = ss.slice().sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : String(a.slot || "").localeCompare(String(b.slot || "")));
  const next = past ? null : order.find(s => s.status !== "done" && s.due >= today);
  const days = dayDiff(today, ex.due), when = past ? "Done" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
  const c = courseOf(ex.courseId), col = colorOf(ex.courseId);
  // the hero: the exam, when it is, and one bar with a piece for every session
  const segs = order.map(s => `<i class="${s.status === "done" ? "done" : s.due < today ? "missed" : s === next ? "next" : ""}"></i>`).join("");
  const hero = `<div class="pp-hero" style="--c:${esc(col)}">
      <div class="pp-hero-top">${c ? `<span class="pp-hero-c">${esc(courseLabel(c))}</span>` : ""}<span class="pp-when${past ? " past" : days <= 3 ? " soon" : ""}">${esc(when)}</span></div>
      <h3 class="pp-hero-t">${esc(ex.title)}</h3>
      <p class="pp-hero-d">${esc(fmtDate(ex.due))}${ex.time ? ` at ${esc(fmtTime(ex.time))}` : ""}</p>
      ${(ul => ul ? `<p class="pp-unlocked free-unlocked" role="note">${esc(ul)}</p>` : "")(typeof PLAN !== "undefined" && PLAN && PLAN.unlockLine ? PLAN.unlockLine(ex.id) : "")}
      <div class="pp-head"><p class="pp-line"><b>${esc(sm.line)}</b></p>
        <div class="pp-segs" role="img" aria-label="${esc(sm.line)}">${segs}</div>
        ${r.gate ? `<p class="mini pp-ready">Readiness is worked out from ${esc(evTxt)}. ${esc(mapLine(mapOf(ex)))}.</p>` : `<p class="mini pp-ready">Check a topic, finish a session or review a linked deck, and your readiness shows here.</p>`}
        ${past ? "" : needHtml(ex)}${past ? "" : lastTimeHtml(ex)}</div>
    </div>`;
  const notes = [
    sm.moved && !past ? `<p class="pp-note"><b>The exam date changed</b> (${esc(fmtDate(P.examDue))} to ${esc(fmtDate(ex.due))}). <button type="button" class="link-btn" data-pp="catch">Re-Plan to the New Date</button></p>` : "",
    sm.missed && !past ? `<p class="pp-note"><b>${sm.missed} session${sm.missed === 1 ? "" : "s"} slipped.</b> ${P.manual ? "Move them to the days that are left, as you planned them." : "No problem: spread them over the days that are left."} <button type="button" class="link-btn" data-pp="catch">Catch Up</button></p>` : "",
    past ? `<p class="pp-note"><b>${esc(ex.title)} was on ${esc(fmtDate(ex.due))}.</b> How did it go? <button type="button" class="link-btn" data-pp="wrap">Add My Mark and Wrap Up</button></p>` : ""].join("");
  // sessions: a date column on the left, the day's sessions on the right, the next one marked Up Next
  const agenda = Object.keys(byDate).sort().map(d => { const D = parse(d), mins = byDate[d].reduce((a, x) => a + minOf(x), 0) / 60;
    return `<li class="pp-day${d === today ? " is-today" : ""}${d < today ? " is-past" : ""}" ${d === today ? 'aria-current="date"' : ""}>
      <div class="ep-day-head"><span class="pp-dcol" aria-hidden="true"><small>${WK[D.getDay()]}</small><span>${D.getDate()}</span></span><b class="pp-dlabel">${esc(fmtDate(d))}</b>${d === today ? `<span class="pp-badge">Today</span>` : ""}<span class="mini pp-dmin">${fmtHM(mins)}</span></div>
      <ul>${byDate[d].map(s => `<li class="pp-sess${s.status === "done" ? " is-done" : ""}${s.status !== "done" && d < today ? " is-missed" : ""}${s === next ? " is-next" : ""}" style="--c:${esc(col)}">
        ${s === next ? `<span class="pp-next-tag">Up Next</span>` : ""}
        <div class="pp-sess-top"><button type="button" class="check pp-check" data-act="prep-done" data-id="${esc(s.id)}" aria-label="${s.status === "done" ? "Mark not done" : "Mark done"}: ${esc(s.title)}">${CHECK}</button>
          <span class="pp-sess-t"><b>${esc(s.kind === "past" && window.SBMOCK ? "Mock Exam" : s.kind === "past" || s.kind === "light" ? EXAMPREP.KIND_LABEL[s.kind] : (s.topic || "Topic") + ": " + (KLOW[s.kind] || s.kind))}</b><span class="mini">${minOf(s)} min${s.slot ? " · " + esc(fmtTime(s.slot)) : ""}${s.status !== "done" && d < today ? " · missed" : ""}${s.notes ? " · " + esc(sessSay(s)) : ""}</span></span></div>
        <button type="button" class="link-btn pp-edit" data-act="edit-task" data-edit="1" data-id="${esc(s.id)}" aria-label="Edit ${esc(s.title)}">Edit</button><div class="pp-sess-acts">${matBtn(s)}</div></li>`).join("")}</ul></li>`; }).join("");
  // under the forecast: the Mock Exam (booked, done, its score), then Last Look from 2 days before the exam
  const mockH = past || !window.SBMOCK ? "" : SBMOCK.planHtml(ex), lookH = past || !window.SBLOOK ? "" : SBLOOK.planHtml(ex);
  // extra practice: the concept map, and Last Look before its row shows
  const extra = "";
  const extraBtns = [!lookH && !past && window.SBLOOK ? SBLOOK.btn(ex) : "", window.SBCMAP ? SBCMAP.examBtn(ex) : ""].filter(Boolean).join("");
  const M = mapOf(ex), bare = M.V.filter(v => !ss.some(x => x.topicId === v.t.id) && !v.t.done).length;
  const notes2 = bare && !past && days && !P.manual ? `<p class="pp-note"><b>${bare === 1 ? "1 topic has" : bare + " topics have"} no sessions yet.</b> <button type="button" class="link-btn" data-pp="replan">Re-Plan to Fit ${bare === 1 ? "It" : "Them"} In</button></p>` : "";
  body.innerHTML = `${hero}${notes}${notes2}
    ${topicMapHtml(ex)}
    ${past ? "" : forecastHtml(ex)}${mockH}${lookH}
    <h3 class="fsec pp-sec${!past && ss.length && window.SBPRO && SBPRO.printBtn ? " pp-sec-print" : ""}">Your Sessions${!past && ss.length && window.SBPRO && SBPRO.printBtn ? SBPRO.printBtn("prep", ex.id) : ""}</h3><ol class="pp-agenda">${agenda}</ol>
    ${extra || extraBtns ? `<h3 class="fsec pp-sec">Extra Practice</h3><div class="pp-extra">${extra}${extraBtns ? `<div class="pp-extra-btns">${extraBtns}</div>` : ""}</div>` : ""}`;
  // the × in the header closes; the footer holds what changes the plan
  foot.innerHTML = `${P.manual ? "" : `<button type="button" class="btn" data-pp="edit">Edit Plan</button>`}${sm.missed && !past ? `<button type="button" class="btn" data-pp="catch">Catch Up</button>` : ""}${P.manual ? `<button type="button" class="btn" data-pp="replan">Let Studyboard Plan It</button><button type="button" class="btn primary" data-pp="manual">Add Sessions</button>` : `<button type="button" class="btn" data-pp="replan">Re-Plan</button>`}`;
  const t = $("#ppTitle"); if (t) t.textContent = "Prep Plan";
}
/* First, for an exam with no plan yet: Studyboard plans it, or the student makes their own */
function drawChoose(){
  const ex = exOf(); if (!ex) { dlg.close(); return; }
  const body = $("#ppBody"), foot = $("#ppFoot"); if (!body) return;
  const days = dayDiff(todayISO(), ex.due);
  body.innerHTML = `<p class="pp-exam"><b>${esc(examName(ex))}</b><span class="mini"> · ${esc(fmtDate(ex.due))}, ${days} day${days === 1 ? "" : "s"} to go</span></p>
    <p style="margin:0">How do you want to plan your studying?</p>
    <div class="pp-pick" role="group" aria-label="How to plan">
      <button type="button" class="pp-pick-o" data-pp="pick-auto"><b>Plan It for Me</b><span>Tell Studyboard the topics and how much time you have. It spreads study sessions over the days before the exam, with your decks and notes, and moves them if you fall behind.</span></button>
      <button type="button" class="pp-pick-o" data-pp="pick-manual"><b>I'll Make My Own</b><span>Add your own study sessions: pick the day, the topic, what kind of studying and how long. They show up in Today's Plan like any task.</span></button>
    </div>`;
  // (Cancel on the right, where every other sheet keeps it, not alone at the left edge)
  foot.innerHTML = `<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button>`;
  const t = $("#ppTitle"); if (t) t.textContent = "Exam Prep";
}
/* Making your own plan: add sessions one at a time, then create them all */
const MKINDS = ["learn", "cards", "questions", "teach", "recall", "recap", "past", "light"];
const noTopic = k => k === "past" || k === "light";
function lastDay(ex){ const d = addDays(ex.due, -1), t = todayISO(); return d < t ? t : d; }
function manualState(ex){
  const t = todayISO(), last = lastDay(ex), have = sessionsOf(ex.id).filter(s => s.due >= t).map(s => s.due).sort();
  const next = have.length ? addDays(have[have.length - 1], 1) : t;
  return {rows: [], date: next > last ? last : next, topic: "", kind: "learn", min: 30, note: "", msg: ""};
}
function readManual(){
  const M = S && S.m; if (!M) return;
  const g = id => document.getElementById(id);
  const d = g("ppmDate"); if (d && isDate(d.value)) M.date = d.value;
  const tp = g("ppmTopic"); if (tp) M.topic = tp.value.trim().slice(0, 80);
  const mn = g("ppmMin"); if (mn) M.min = clamp(Math.round(Number(mn.value) || 0), 0, 600);
  const nt = g("ppmNote"); if (nt) M.note = nt.value.trim().slice(0, 300);
}
function manualTopicNames(ex){
  const seen = new Set(), out = [], put = n => { n = String(n || "").trim(); const k = n.toLowerCase(); if (n && !seen.has(k)) { seen.add(k); out.push(n); } };
  prepOf(ex).topics.forEach(t => put(t.name)); S.m.rows.forEach(r => put(r.topic));
  try { suggestFor(ex, ex.courseId || "").forEach(x => put(x.name)); } catch (e) {}
  return out.slice(0, 40);
}
const kindName = k => EXAMPREP.KIND_LABEL[k] || k;
function rowLabel(r){ return noTopic(r.kind) ? kindName(r.kind) : `${r.topic}: ${KLOW[r.kind] || r.kind}`; }
function drawManual(){
  const ex = exOf(); if (!ex) { dlg.close(); return; }
  const body = $("#ppBody"), foot = $("#ppFoot"); if (!body) return;
  const M = S.m, today = todayISO(), last = lastDay(ex), names = manualTopicNames(ex), have = sessionsOf(ex.id).length;
  const byDate = {}; M.rows.forEach((r, i) => { (byDate[r.date] = byDate[r.date] || []).push([r, i]); });
  const list = M.rows.length ? `<ol class="pp-agenda">${Object.keys(byDate).sort().map(d => `<li class="pp-day"><div class="ep-day-head"><b>${esc(fmtDate(d))}</b><span class="mini">${fmtHM(byDate[d].reduce((a, [r]) => a + r.min, 0) / 60)}</span></div>
      <ul>${byDate[d].map(([r, i]) => `<li class="pp-sess" style="--c:${esc(colorOf(ex.courseId))}"><div class="pp-sess-top"><span class="pp-sess-t"><b>${esc(rowLabel(r))}</b><span class="mini">${r.min} min</span></span><button type="button" class="x-btn" data-pp="mrm" data-i="${i}" aria-label="Remove ${esc(rowLabel(r))} on ${esc(fmtDate(d))}">${CLOSE}</button></div>${r.note ? `<p class="pp-sess-x">${esc(r.note)}</p>` : ""}</li>`).join("")}</ul></li>`).join("")}</ol>`
    : `<p class="mini pp-m-empty">No sessions yet. Add your first one above.</p>`;
  body.innerHTML = `<p class="pp-exam"><b>${esc(examName(ex))}</b><span class="mini"> · ${esc(fmtDate(ex.due))}${have ? ` · ${have} session${have === 1 ? "" : "s"} already planned` : ""}</span></p>
    <fieldset class="pp-m-add"><legend>Add a Study Session</legend>
      <div class="two"><label class="f">Day<input type="date" id="ppmDate" value="${esc(M.date)}" min="${esc(today)}" max="${esc(last)}"></label>
        <label class="f">Minutes<input type="number" id="ppmMin" value="${esc(String(M.min))}" min="5" max="600" step="5" inputmode="numeric"></label></div>
      <div><span class="lh">What Kind</span><div class="ep-days pp-m-kinds" role="group" aria-label="What kind of studying">${MKINDS.map(k => `<button type="button" data-pp="mkind" data-v="${k}" aria-pressed="${M.kind === k}">${esc(kindName(k))}</button>`).join("")}</div></div>
      ${noTopic(M.kind) ? "" : `<label class="f">Topic<input type="text" id="ppmTopic" value="${esc(M.topic)}" maxlength="80" list="ppmTopics" placeholder="e.g. Kinematics" autocomplete="off"><datalist id="ppmTopics">${names.map(n => `<option value="${esc(n)}"></option>`).join("")}</datalist></label>`}
      <label class="f"><span class="lh">Note <span class="hint">optional</span></span><input type="text" id="ppmNote" value="${esc(M.note)}" maxlength="300" placeholder="What you'll do, e.g. chapter 4 problems 1 to 10"></label>
      <div class="ep-find"><button type="button" class="btn small primary" data-pp="madd">Add Session</button><span class="mini" id="ppmMsg" role="status" aria-live="polite">${esc(M.msg)}</span></div>
    </fieldset>
    <h3 class="fsec">Your Sessions${M.rows.length ? ` <span class="mini">${M.rows.length} · ${fmtHM(M.rows.reduce((a, r) => a + r.min, 0) / 60)}</span>` : ""}</h3>${list}`;
  const n = M.rows.length;
  foot.innerHTML = `<button type="button" class="btn" data-pp="${have ? "view" : "choose"}">Back</button><span class="spacer"></span><button type="button" class="btn primary" id="ppmCreate" data-pp="mcreate" ${n ? "" : "disabled"}>${have ? `Add ${n || ""} Session${n === 1 ? "" : "s"}` : `Create Plan${n ? ` (${n} Session${n === 1 ? "" : "s"})` : ""}`}</button>`;
  const t = $("#ppTitle"); if (t) t.textContent = have ? "Add Sessions" : "Make Your Own Plan";
}
function manualAdd(ex){
  readManual(); const M = S.m;
  if (!isDate(M.date) || M.date < todayISO() || M.date > lastDay(ex)) { M.msg = `Pick a day before the exam (${fmtDate(ex.due)}).`; return; }
  if (!noTopic(M.kind) && !M.topic) { M.msg = "Type a topic, or pick one from the list."; return; }
  if (!(M.min >= 5)) { M.msg = "Give it at least 5 minutes."; return; }
  const row = {date: M.date, kind: M.kind, topic: noTopic(M.kind) ? "" : M.topic, min: M.min, note: M.note};
  M.rows.push(row); M.rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  M.msg = `Added ${rowLabel(row)} on ${fmtDate(row.date)}.`;
  // ready for the next one: the next day, the same kind of session
  const nx = addDays(M.date, 1); if (nx <= lastDay(ex)) M.date = nx;
  M.topic = ""; M.note = "";
}
function manualCreate(ex){
  readManual(); const M = S.m; if (!M.rows.length) return;
  const P = prepOf(ex), topics = P.topics.slice(), byKey = new Map(topics.map(t => [t.name.toLowerCase(), t])), courseId = ex.courseId || "";
  M.rows.forEach(r => { if (noTopic(r.kind)) return; const k = r.topic.toLowerCase(); if (!byKey.has(k)) { const t = {id: uid(), name: r.topic, conf: "ok", weight: null, done: false, links: autoLinksFor(r.topic, courseId), edited: false}; topics.push(t); byKey.set(k, t); } });
  let order = nextOrder("todo");
  const changes = M.rows.map(r => {
    const tp = noTopic(r.kind) ? null : byKey.get(r.topic.toLowerCase()), live = tp ? Object.assign({}, tp, {links: liveLinks(tp.links)}) : null;
    let text = r.note; if (!text) { try { text = EXAMPREP.textFor(r.kind, live, {style: P.style || [], names: topics.map(t => t.name).slice(0, 3)}); } catch (e) { text = ""; } }
    const s = {date: r.date, min: r.min, kind: r.kind, topic: tp ? tp.name : "", topicIds: tp ? [tp.id] : [], text: text || "", mat: live ? EXAMPREP.matOf(r.kind, live) : null};
    const t = newTask(Object.assign({}, taskFields(ex, s, tp, topics), {order, status: "todo"})); order += 10;
    return {kind: "task", id: t.id, after: t};
  });
  const old = ex.prep && typeof ex.prep === "object" ? ex.prep : null;
  const prep = Object.assign({v: 1, intensity: P.intensity, style: P.style, styleText: P.styleText, days: P.days, rest: P.rest, light: false, start: "", ai: false, lesson: null, examDue: ex.due, createdAt: Date.now()}, old || {}, {
    topics: topics.map(t => ({id: t.id, name: t.name, conf: t.conf, weight: t.weight, pri: t.pri || "", done: !!t.done, links: (t.links || []).slice(0, 8).map(l => ({k: l.k, id: l.id, title: l.title, deckId: l.deckId || "", cardIds: l.cardIds || null, total: l.total || 0})), edited: !!t.edited, unlinked: Array.isArray(t.unlinked) ? t.unlinked.slice(-40) : []})),
    manual: old ? !!old.manual || !hasPlan(ex) : true, examDue: ex.due, updatedAt: Date.now()});
  const ne = Object.assign(clone(state.tasks[ex.id]), {prep, planTopics: topics.map(t => ({name: t.name, conf: t.conf})), planAt: Date.now()});
  changes.push({kind: "task", id: ex.id, after: normTask(ne)});
  const n = M.rows.length;
  applyChanges(changes, `Added ${n} prep session${n === 1 ? "" : "s"} for ${ex.title}`);
  S.m = null; S.step = "view"; draw();
}
function draw(){ if (!S) return; { const f = $("#ppFoot"); if (f) f.classList.toggle("pp-foot", S.step === "view"); } if (S.step === "view") drawView(); else if (S.step === "choose") drawChoose(); else if (S.step === "manual") drawManual(); else drawPlan(); }
function sheet(){
  openSheet(`<form class="sheet ai-sheet ep pp"><div class="sheet-head"><h2 id="ppTitle">Exam Prep</h2><button type="button" class="icon-btn" data-act="close" aria-label="Close">${CLOSE}</button></div><div class="sheet-body" id="ppBody"></div><div class="sheet-foot" id="ppFoot"></div></form>`);
  const form = dlg.querySelector("form");
  form.addEventListener("click", onClick); form.addEventListener("change", onChange);
  form.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest('[data-pp="tm-pick"]')) { e.preventDefault(); onClick(e); return; }
    if (e.key === "Enter" && /^ppm(Topic|Note|Min|Date)$/.test(e.target.id)) { e.preventDefault(); onClick({target: {closest: () => ({dataset: {pp: "madd"}})}}); return; }
    if (e.key === "Enter" && e.target.id === "ppAdd" && !e.shiftKey) { e.preventDefault(); onClick({target: {closest: () => ({dataset: {pp: "add"}})}}); } });
  // a plan you've started editing (or AI still finding topics or wording it) is set aside when you tap away; Cancel or Create clears it
  form.addEventListener("input", () => { if (S && S.step === "plan") S.touched = true; });
  form.addEventListener("click", e => { if (S && S.step === "plan" && e.target.closest && e.target.closest("[data-pp]:not([data-pp=view]):not([data-pp=create])")) S.touched = true; }, true);
  // (only the sheet that's in use lets go of the plan: one another sheet took the place of is still waiting for its close event)
  const arm = () => { FORM = form; sheetGone(form, () => { if (FORM === form) { FORM = null; S = null; } }); };
  arm();
  let held = null;
  sheetKeep("prep:" + S.exId, {name: "Exam Prep", dirty: () => { held = S; return !!S && ((S.step === "plan" && !!S.touched) || (S.step === "manual" && !!S.m && S.m.rows.length > 0)); }, busy: () => { held = held || S; return !!(S && S.busy); },
    drop: () => { const h = held || S; if (h) h.dropped = true; }, resume: () => { if (held) S = held; arm(); draw(); }});
}
function onChange(e){
  if (!S || S.step !== "plan") return;
  const t = e.target;
  if (t.id === "ppExam") { readForm(); const ex = state.tasks[t.value]; if (ex) { S = stateFor(ex, prepOf(ex)); autoSeed(ex); draw(); } return; }
  if (t.id === "ppCourse") { readForm(); S.topics.forEach(x => { if (!x.edited) x.links = autoLinksFor(x.name, S.courseId, null, x.unlinked); }); draw(); return; }
  if (t.dataset && t.dataset.ppAdd !== undefined) { const tp = S.topics.find(x => x.id === t.dataset.ppAdd), v = t.value; if (!tp || !v) return; readForm(); const [k, a, b] = v.split(":"), mat = materialFor();
    let l = null; if (k === "deck") { const d = mat.decks.find(x => x.id === a); if (d) l = {k, id: a, title: d.name, total: d.cards.length, cardIds: null}; } else if (k === "quiz") { const d = mat.decks.find(x => x.id === a), q = d && d.quizzes.find(x => x.id === b); if (q) l = {k, id: b, deckId: a, title: q.title}; } else if (k === "note") { const n = mat.notes.find(x => x.id === a); if (n) l = {k, id: a, title: EXAMPREP.headingsOf(n.text)[0] || "Note"}; } else if (k === "file") { const f = mat.files.find(x => x.id === a); if (f) l = {k, id: a, title: f.name}; }
    if (l) { tp.links = (tp.links || []).concat(l); tp.edited = true; tp.unlinked = (tp.unlinked || []).filter(x => x !== l.k + ":" + l.id); } draw(); return; }
  if (t.dataset && t.dataset.pp) return;
  if (t.dataset && (t.dataset.pn !== undefined || t.dataset.pw !== undefined)) { readForm(); return; }
  if (t.id === "ppDue" || t.id === "ppStart") { readForm(); draw(); }
}
function autoSeed(ex){
  if (S.topics.length) return;
  const sug = suggestFor(ex, S.courseId), n = addTopics(sug.map(x => x.name), "seed");
  S.msg = n ? `Suggested ${n} topic${n === 1 ? "" : "s"} from this course's decks, notes and files. Edit freely.` : "";
}
async function onClick(e){
  const b = e.target.closest && e.target.closest("[data-pp]"); if (!b || !S) return;
  const a = b.dataset.pp, id = b.dataset.id, ex = exOf(); if (!ex) return;
  if (a === "view") { S.step = "view"; draw(); return; }
  if (a === "choose") { S.m = null; S.step = "choose"; draw(); return; }
  if (a === "pick-auto") { S.step = "plan"; autoSeed(ex); draw(); return; }
  if (a === "pick-manual" || a === "manual") { S.m = manualState(ex); S.step = "manual"; draw(); const f = $("#ppmTopic") || $("#ppmDate"); if (f && a === "pick-manual") f.focus(); return; }
  if (S.step === "manual") {
    if (a === "mkind") { readManual(); S.m.kind = b.dataset.v; S.m.msg = ""; draw(); return; }
    if (a === "madd") { manualAdd(ex); draw(); const f = $("#ppmTopic") || $("#ppmDate"); if (f && !/^Pick|^Type|^Give/.test(S.m.msg)) f.focus(); return; }
    if (a === "mrm") { readManual(); S.m.rows.splice(Number(b.dataset.i), 1); S.m.msg = ""; draw(); return; }
    if (a === "mcreate") { manualCreate(ex); return; }
    return;
  }
  if (a === "edit") { S = Object.assign(stateFor(ex, prepOf(ex)), {replan: false}); autoSeed(ex); draw(); return; }
  if (a === "replan") { S = Object.assign(stateFor(ex, prepOf(ex)), {replan: true}); autoSeed(ex); draw(); return; }
  if (a === "catch") { catchUp(ex.id); return; }
  if (a === "wrap") { wrapUp(ex.id); return; }
  if (a === "tm-view") { const o = ppLoad(); o.tmView = b.dataset.v === "map" ? "map" : "list"; ppSave(o); draw(); return; }
  if (a === "tm-pick") { TMSEL[ex.id] = b.dataset.topic; draw(); const g = document.querySelector(`#ppBody [data-pp="tm-pick"][data-topic="${CSS.escape(b.dataset.topic)}"]`); if (g && e.type === "keydown") g.focus(); return; }
  if (a === "deck") { if (dlg.open) dlg.close(); ui.tab = "flashcards"; ui.fc = null; ui.deckId = b.dataset.deck; render(); window.scrollTo(0, 0); return; }
  if (a === "scope") { const id = ex.id; if (window.SBTEACH && SBTEACH.scopeSheet) SBTEACH.scopeSheet(id, () => open(id), !(ex.scope && ex.scope.guide)); return; }
  if (a === "gen") { if (dlg.open) dlg.close(); if (window.SBCARDS && SBCARDS.make) { SBCARDS.make({courseId: ex.courseId || "", examId: ex.id, topicId: b.dataset.topic || ""}); return; } ui.tab = "flashcards"; ui.fc = null; ui.deckId = null; render(); runAct("fc-ai"); return; }
  if (S.step !== "plan") return;
  readForm();
  const tp = S.topics.find(x => x.id === id);
  switch (a) {
    case "conf": if (tp) { tp.conf = b.dataset.v; delete tp.lessonConf; } break;
    case "lesson": if (S.lesson) {
      const k = b.dataset.k; delete S.lesson[k];
      if (k === "shaky") S.topics.forEach(x => { if (x.lessonConf) { x.conf = "ok"; delete x.lessonConf; } });
      if (!S.lesson.early && !S.lesson.shaky && !S.lesson.questions) S.lesson = null;
    } break;
    case "rm": S.topics = S.topics.filter(x => x.id !== id); break;
    case "mat": S.open[id] = !S.open[id]; break;
    case "unlink": if (tp) { const ls = liveLinks(tp.links), gone = ls.splice(Number(b.dataset.i), 1)[0]; tp.links = ls; tp.edited = true; if (gone) tp.unlinked = [...new Set((tp.unlinked || []).concat(gone.k + ":" + gone.id))].slice(-40); } break;
    case "rematch": if (tp) { tp.unlinked = []; tp.links = autoLinksFor(tp.name, S.courseId); tp.edited = false; } break;  // starting over: what was taken off comes back
    case "add": { const ta = $("#ppAdd"), names = EXAMPREP.parseTopics(ta ? ta.value : ""), n = addTopics(names); S.msg = n ? `Added ${n} topic${n === 1 ? "" : "s"}.` : names.length ? "Those are already in the list." : "Type or paste some topics first."; S.addText = ""; if (ta) ta.value = ""; break; }
    case "suggest": { const sug = suggestFor(ex, S.courseId), n = addTopics(sug.map(x => x.name)); S.msg = n ? `Added ${n} suggested topic${n === 1 ? "" : "s"} from your decks, notes, files and the exam notes.` : "No new suggestions. Add topics by typing or pasting a list."; break; }
    case "style": { const v = b.dataset.v; S.style = S.style.includes(v) ? S.style.filter(x => x !== v) : S.style.concat(v); break; }
    case "int": S.intensity = Number(b.dataset.v); break;
    case "day": { const k = Number(b.dataset.v); S.days = S.days.includes(k) ? S.days.filter(x => x !== k) : S.days.concat(k).sort(); if (!S.days.length) S.days = [k]; break; }
    case "done": if (tp) tp.done = b.checked; break;
    case "light": S.light = b.checked; break;
    case "rest": S.rest = b.checked; if (S.rest) S.light = true; break;
    case "ai": S.ai = b.checked; break;
    case "aifind": { await aiFind(ex, b); return; }
    case "create": { await create(ex, b); return; }
  }
  draw();
}
async function aiFind(ex, b){
  const me = S, key = "prep:" + me.exId;
  b.disabled = true; const msg = $("#ppFindMsg"); if (msg) msg.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Reading…`;
  me.busy = true;
  // what's found goes into this plan, even if it was set aside meanwhile
  const done = text => {
    me.busy = false; if (me.dropped) return;
    me.msg = text; b.disabled = false;
    if (S === me && dlg.open && dlg.querySelector("#ppBody")) draw();
    else if (sheetKept(key)) sheetReady(key, null, text);
  };
  try {
    const parts = [], files = Object.values(state.files).filter(f => (f.courseId || "") === (S.courseId || "") && readableFile(f)).sort((a, c) => (c.updated || c.created || 0) - (a.updated || a.created || 0)).slice(0, 3);
    for (const f of files) { const bytes = await fileBytes(f); parts.push((await aiSourceFromFile(new File([bytes], fileNameOf(f), {type: fileTypeOf(f)}))).part); }
    const c = courseOf(me.courseId);
    // The course's own notes and decks are what the student has to study from, so the AI reads them too, and says
    // which of them each topic came from: that's the topic's material, even when its name shares no word with theirs
    const mat = materialFor(), inC = x => (x.courseId || "") === (me.courseId || ""), refs = {}, lines = [];
    files.forEach((f, i) => { refs["F" + (i + 1)] = {k: "file", id: f.id, title: fileNameOf(f)}; lines.push("F" + (i + 1) + " | file | " + fileNameOf(f) + " (attached above)"); });
    mat.notes.filter(inC).slice(0, 14).forEach((n, i) => { const title = (EXAMPREP.headingsOf(n.text)[0] || String(n.text || "").split("\n")[0] || "Note").slice(0, 60); refs["N" + (i + 1)] = {k: "note", id: n.id, title}; lines.push("N" + (i + 1) + " | note | " + String(n.text || "").replace(/\s+/g, " ").trim().slice(0, 1500)); });
    mat.decks.filter(inC).filter(d => d.cards.length).slice(0, 10).forEach((d, i) => { refs["D" + (i + 1)] = {k: "deck", id: d.id, title: d.name, total: d.cards.length, cardIds: null}; lines.push("D" + (i + 1) + " | flashcards | " + d.name + ": " + d.cards.slice(0, 40).map(x => String(x.front || "").replace(/\s+/g, " ").trim().slice(0, 70)).filter(Boolean).join("; ").slice(0, 1500)); });
    const FIND_SCHEMA = {type: "OBJECT", properties: {topics: {type: "ARRAY", items: {type: "OBJECT", properties: {name: {type: "STRING", description: "Short topic name, 2 to 6 words"}, weight: {type: "STRING", enum: ["high", "medium", "low"], description: "How heavily it seems to be tested"}, from: {type: "ARRAY", items: {type: "STRING"}, description: "Ids (F1, N2, D1...) of the material that covers this topic"}}, required: ["name"]}}}, required: ["topics"]};
    const r = await aiCall({task: "topics", tool: "exam", item: ex.id, itemDue: ex.due || me.due, maxTokens: 4000, schema: FIND_SCHEMA, parts: parts.concat({text: `Course: ${c ? c.name : ""}\nExam: ${ex.title} on ${me.due}\nWhat the exam covers (student's notes): ${ex.notes || "not given"}\nThe student's material for this course (id | kind | content):\n${lines.join("\n") || "none"}\nList the topics this exam will most likely test, in teaching order, 4 to 15 topics.`}),
      system: "You list the topics a course exam will cover, using the student's course material (files, notes and flashcards) and the exam notes. A topic is a subject to study (like 'Beta blockers' or 'Price elasticity of demand'), never the name of a file, note, chapter number or the exam itself. Only list topics that actually appear in that material or the exam notes; never add general topics it does not mention. When the exam notes say what is covered (chapters, dates, units), leave out material outside it. If nothing says what is covered, return fewer topics rather than guess. Merge near-duplicates into one topic. For each topic give the ids of the material that covers it, and how heavily it seems to be tested. Topic names are short (2 to 6 words), plain text, in the material's language, no repeats. Return JSON only."});
    if (me.dropped) { me.busy = false; return; }
    const found = (r.data.topics || []).map(t => ({name: String(t.name || "").trim(), pri: t.weight === "high" || t.weight === "low" ? t.weight : "", from: (Array.isArray(t.from) ? t.from : []).map(x => refs[String(x).trim().toUpperCase()]).filter(Boolean)})).filter(t => t.name);
    const prev = S; S = me; let n = 0;
    try {
      // Topics the app guessed from titles give way to the ones read from the material, unless the student has worked on them
      if (found.length >= 3) me.topics = me.topics.filter(t => !t.seed || t.edited || t.conf !== "ok" || t.weight != null || found.some(x => sameTopic(x.name, t.name)));
      found.forEach(t => {
        let tp = me.topics.find(x => EXAMPREP.keyOf(x.name) === EXAMPREP.keyOf(t.name) || sameTopic(x.name, t.name));
        if (!tp) { if (!addTopics([t.name])) return; tp = me.topics[me.topics.length - 1]; n++; }
        if (t.pri && !tp.pri) tp.pri = t.pri;
        if (tp.seed) delete tp.seed;
        t.from.forEach(l => { tp.links = tp.links || []; if (tp.links.length < 8 && !tp.links.some(x => x.k === l.k && x.id === l.id)) tp.links.push(Object.assign({}, l)); });
      });
      // in the order the material teaches them
      const at = t => { const i = found.findIndex(x => EXAMPREP.keyOf(x.name) === EXAMPREP.keyOf(t.name) || sameTopic(x.name, t.name)); return i < 0 ? 1e3 : i; };
      me.topics = me.topics.map((t, i) => ({t, i, k: at(t)})).sort((p, q) => p.k - q.k || p.i - q.i).map(x => x.t);
    } finally { S = prev; }
    done(n ? `Added ${n} topic${n === 1 ? "" : "s"} from your notes, cards and files. Mark the ones you're shaky on.` : found.length ? "Your topics already cover what your material says." : "No topics found in your material yet. Add notes or files for this course, or type the topics in.");
  } catch (err) { done((err && err.message) || "Couldn't read the files."); }
}
async function create(ex, b){
  readForm(); const out = compute(), status = $("#ppStatus"), me = S;
  if (!out || out.err || !out.sessions.length) return;
  const P = curP(), topics = me.topics.filter(t => t.name.trim());
  b.disabled = true;
  if (me.ai && aiReady("exam")) { me.busy = true; if (status) status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Wording each session…`; try { await aiWords(ex, out, P, m => { if (status) status.textContent = m; }); } catch (err) { if (status) status.textContent = `${(err && err.message) || "The AI couldn't help"}. Using the standard instructions.`; } me.busy = false; }
  if (me.dropped) return;
  const cur = state.tasks[ex.id]; if (!cur) return;
  const replan = sessionsOf(ex.id).length > 0, due = me.due, time = me.time, courseId = me.courseId;
  // the plan is made either way: close its sheet if it's showing, or let go of it if it was set aside
  if (S === me && dlg.open && dlg.querySelector("#ppBody")) { S = null; dlg.close(); } else sheetDrop("prep:" + me.exId);
  applyPlan(cur, P, topics, due, time, out, {replan, courseId});
}
/* A plan the student made by hand keeps its sessions as they are: a missed one (or one now on or after a moved exam) moves to the
   least-loaded free day left before the exam, keeping its kind, topic, minutes and note. Catch Up and Autopilot both use this. */
function manualMoves(ex){
  const today = todayISO(); if (!ex || !ex.due || ex.due < today) return {moved: [], changes: []};
  const last = lastDay(ex), open = sessionsOf(ex.id).filter(t => t.status !== "done"), late = open.filter(t => t.due < today || t.due > last);
  const off = d => { try { return typeof dayIsOff === "function" && dayIsOff(d); } catch (e) { return false; } };
  const load = {}; for (let d = today, i = 0; d <= last && i < 400; d = addDays(d, 1), i++) if (!off(d)) load[d] = 0;
  if (!Object.keys(load).length) load[last] = 0;
  open.forEach(t => { if (!late.includes(t) && load[t.due] != null) load[t.due] += minOf(t); });
  const days = Object.keys(load).sort(), moved = [], changes = [];
  late.slice().sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0)).forEach(t => {
    let best = days[0]; days.forEach(d => { if (load[d] < load[best]) best = d; });
    load[best] += minOf(t); moved.push({id: t.id, from: t.due, to: best});
    changes.push({kind: "task", id: t.id, after: normTask(Object.assign(clone(t), {due: best, start: best, slot: ""}, missDay(t) ? {planDue: missDay(t)} : {}))});
  });
  // the plan now matches the exam's date, so it stops asking to re-plan
  if (ex.prep && ex.prep.examDue !== ex.due) changes.push({kind: "task", id: ex.id, after: normTask(Object.assign(clone(ex), {prep: Object.assign({}, ex.prep, {examDue: ex.due, updatedAt: Date.now()})}))});
  return {moved, changes};
}
function catchUp(id){
  const ex = state.tasks[id]; if (!ex) return;
  if (prepOf(ex).manual) {
    const r = manualMoves(ex);
    if (!r.changes.length) { toast("Nothing to move: your sessions are all still ahead."); return; }
    const n = r.moved.length;
    applyChanges(r.changes, n ? `Caught up: moved ${n} session${n === 1 ? "" : "s"} to the days left, as you planned ${n === 1 ? "it" : "them"}` : `${ex.title}'s plan now matches its date`);
    if (dlg.open && S && S.step === "view") draw();
    return;
  }
  const P = prepOf(ex), topics = P.topics; if (!topics.length) { open(id, {edit: true}); return; }
  const out = EXAMPREP.plan(inputFor(ex, P, topics, ex.due));
  if (out.err || !out.sessions.length) { toast((out.warnings && out.warnings[0]) || "There's no room left before the exam."); return; }
  const kept = sessionsOf(id).filter(t => t.status === "done").length;
  applyPlan(ex, Object.assign({}, P, {style: P.style, ai: false}), topics, ex.due, ex.time, out, {replan: true, label: `Caught up: ${out.sessions.length} session${out.sessions.length === 1 ? "" : "s"} spread over the days left${kept ? ` (${kept} done kept)` : ""}`});
  if (dlg.open && S && S.step === "view") { S.step = "view"; draw(); }
}
// The same re-spread as Catch Up, worked out without applying it (Autopilot puts it in its own batch)
function replanChanges(id){
  const ex = state.tasks[id]; if (!ex || !ex.due) return null;
  const P = prepOf(ex);
  if (P.manual) { const r = manualMoves(ex); return {out: {sessions: r.moved, warnings: []}, changes: r.changes}; }
  const topics = P.topics; if (!topics.length) return null;
  const out = EXAMPREP.plan(inputFor(ex, P, topics, ex.due));
  if (out.err || !out.sessions.length) return {out, changes: []};
  return {out, changes: applyPlan(ex, Object.assign({}, P, {ai: false}), topics, ex.due, ex.time, out, {replan: true, dry: true}).changes};
}
function wrapUp(id){
  const ex = state.tasks[id]; if (!ex) return;
  const open = sessionsOf(id).filter(t => t.status !== "done"), changes = open.map(t => ({kind: "task", id: t.id, after: null}));
  const n = Object.assign(clone(ex), {status: "done", doneAt: Date.now(), order: nextOrder("done"), pct: 100}); n.prep = Object.assign({}, n.prep || {}, {archived: true});
  changes.push({kind: "task", id, after: n});
  if (dlg.open) dlg.close();
  applyChanges(changes, `${ex.title} wrapped up${open.length ? `, ${open.length} unused session${open.length === 1 ? "" : "s"} removed` : ""}`);
  setTimeout(() => runAct("g-mark", {id}), 60);
}
/* entry points */
function open(id, o){
  o = o || {};
  let ex = id && state.tasks[id];
  if (!ex || !MILESTONE(ex.type)) { const list = upcoming(); ex = list[0] || null; }
  if (!ex) { toast("Add an exam or quiz with a date first"); return; }
  if (!ex.due) { toast("Give this exam a date first, then plan your prep"); return; }
  if (sheetResume("prep:" + ex.id)) return;
  const P = prepOf(ex), have = hasPlan(ex);
  S = stateFor(ex, P);

  if (ex.due <= todayISO() && !have) { toast("That exam is today or has passed, so there's nothing left to plan before it."); S = null; return; }
  sheet();
  // through draw(), so the footer gets its plan-view layout (buttons at the right, filling the width on a phone) from the first look
  if (have && !o.edit) { S.step = "view"; draw(); }
  else if (!have && !o.edit) { S.step = "choose"; drawChoose(); }
  else { if (have) S.replan = true; autoSeed(ex); drawPlan(); }
}

/* Today: a few quiet lines, never a wall */
const trayShows = (ex, days) => { try { return !!AUTO_ON && autoFeatOn("coach") && ex.type === "Exam" && days <= 14 && !(AUTO.dis || {})["prep:" + ex.id] && !insSnoozed("prep"); } catch (e) { return false; } };
function todayItems(){
  const today = todayISO(), dis = ppLoad().dismissed || {}, out = [];
  tasksArr().filter(t => MILESTONE(t.type) && t.due).sort(sortTasks).forEach(ex => {
    const sm = summaryOf(ex), c = courseOf(ex.courseId), days = dayDiff(today, ex.due), nm = ex.title;
    if (!sm) {
      if (ex.status !== "done" && days >= 1 && days <= 21 && !dis[ex.id] && !trayShows(ex, days)) out.push({id: ex.id, kind: "offer", text: `${nm}${c ? " (" + courseLabel(c) + ")" : ""} is ${days === 1 ? "tomorrow" : "in " + days + " days"}. Spread your review across the days before it?`, btn: "Plan My Prep", act: "exam-plan"});
      return;
    }
    if (ex.status === "done") return;
    if (days < 0) { if (!(ex.prep && ex.prep.archived)) out.push({id: ex.id, kind: "passed", text: `${nm} has passed. How did it go?`, btn: "Wrap Up", act: "prep-wrap"}); return; }
    if ((sm.moved || sm.missed) && window.SBAUTOPILOT && SBAUTOPILOT.handles()) return;
    if (sm.moved) out.push({id: ex.id, kind: "moved", text: `${nm} moved to ${fmtDate(ex.due)}. Re-spread your prep sessions to match?`, btn: "Re-Plan", act: "prep-catch"});
    else if (sm.missed) out.push({id: ex.id, kind: "behind", text: `${sm.missed} prep session${sm.missed === 1 ? "" : "s"} for ${nm} slipped. Spread ${sm.missed === 1 ? "it" : "them"} over the days that are left?`, btn: "Catch Up", act: "prep-catch"});
  });
  return out.slice(0, 2);
}
function todayHtml(){
  let items; try { items = todayItems(); } catch (e) { console.warn("prep today", e); return ""; }
  if (!items.length) return "";
  return `<div class="pp-today" role="region" aria-label="Exam prep">${items.map(i => `<div class="pp-today-row" data-kind="${esc(i.kind)}"><span class="pp-today-t">${esc(i.text)}</span><span class="pp-today-a"><button type="button" class="btn small ${i.kind === "offer" ? "primary" : ""}" data-act="${esc(i.act)}" data-id="${esc(i.id)}">${esc(i.btn)}</button>${i.kind === "offer" ? `<button type="button" class="icon-btn sm" data-act="prep-dismiss" data-id="${esc(i.id)}" aria-label="Not Now">${CLOSE}</button>` : ""}</span></div>`).join("")}</div>`;
}
/* the exam's own detail sheet and row */
function formHtml(t){
  if (!t || !MILESTONE(t.type)) return t && window.SBTEACH ? SBTEACH.taskHtml(t) : "";
  const sm = summaryOf(t), today = todayISO(), over = t.due && t.due < today;
  if (!sm) return t.status === "done" || over ? "" : `<div class="pp-form"><div><b>Exam Prep</b><span class="mini"> Spread review sessions across the days before, with your decks and notes.</span></div><button type="button" class="btn small primary" data-act="exam-plan" data-id="${esc(t.id)}">Plan My Prep</button></div>`;
  return `<div class="pp-form"><div><b>Prep Plan</b><span class="mini"> ${esc(sm.line)}${sm.missed ? ` · ${sm.missed} slipped` : ""}${sm.moved ? " · date changed" : ""}</span><div class="pp-bar" role="img" aria-label="${sm.pct == null ? sm.done + " of " + sm.total + " sessions done" : "Readiness " + sm.pct + " percent"}"><i style="width:${sm.pct == null ? Math.round(sm.done / sm.total * 100) : sm.pct}%"></i></div></div><button type="button" class="btn small primary" data-act="exam-plan" data-id="${esc(t.id)}">Open Prep Plan</button></div>`;
}
function rowBtn(t){
  if (!t || !MILESTONE(t.type) || t.status === "done" || !t.due || t.due < todayISO()) return "";
  const sm = summaryOf(t);
  return `<button type="button" class="pp-row-btn" data-act="exam-plan" data-id="${esc(t.id)}">${sm ? "Prep Plan" : "Plan My Prep"}</button>`;
}
const rowLine = t => { if (!t || !MILESTONE(t.type) || t.status === "done") return ""; const sm = summaryOf(t); return sm ? `${sm.done}/${sm.total} sessions` : ""; };
const courseExams = c => upcoming().filter(t => t.courseId === c.id).slice(0, 3);
function courseHtml(c){
  const list = courseExams(c); if (!list.length) return "";
  return c2Box("exams", "Upcoming Exams", list.length, `<ul class="pp-exams">${list.map((t, i) => { const sm = summaryOf(t), d = dayDiff(todayISO(), t.due); const ch = chipHtml(t), ln = sm ? (ch ? sm.line.replace(/ · readiness \d+%/, "") : sm.line) : ""; return `<li><button type="button" class="pp-ex-main" data-act="edit-task" data-id="${esc(t.id)}"><b>${esc(t.title)}</b><span class="mini"><span class="pp-nw">${esc(fmtDate(t.due))}${t.time ? " at " + esc(fmtTime(t.time)) : ""}</span> <span class="pp-nw pp-rel"><span class="pp-sep">· </span>${d === 0 ? "today" : d === 1 ? "tomorrow" : d + " days"}</span>${ln ? " · " + esc(ln) : ""}</span>${ch}</button><button type="button" class="btn small ${sm || i ? "" : "primary"}" data-act="exam-plan" data-id="${esc(t.id)}">${sm ? "Prep Plan" : "Plan My Prep"}</button></li>`; }).join("")}</ul>`);
}
/* the companion */
function offer(){
  try {
    const today = todayISO(), said = ppLoad().said || {};
    if (said.day === today && (said.n || 0) >= 2) return null;
    const t = tasksArr().find(x => x.prepFor && x.type === "Study" && x.status !== "done" && x.due === today && !((said.day === today ? said.ids : null) || {})[x.id] && state.tasks[x.prepFor] && state.tasks[x.prepFor].status !== "done");
    if (!t) return null;
    const m = minOf(t), d = t.matKind === "deck" ? state.decks[t.matId] : null, due = d ? d.cards.filter(cardDue).length : 0, nm = t.topic || "Your prep";
    const text = t.kind === "cards" && due ? `${nm} flashcards today: ${due} card${due === 1 ? "" : "s"} due.` : t.kind === "past" ? `Timed practice today: ${m} minutes in exam conditions.` : t.kind === "light" ? "Light review today, then rest. No new material." : `${nm} (${KLOW[t.kind] || "study"}) is on today's plan: ${m} minutes.`;
    return {text, action: "prep", taskId: t.id, yes: t.matKind ? matLabel(t) : "Open", local: true};
  } catch (e) { return null; }
}
function offered(id){ const o = ppLoad(), today = todayISO(), s = o.said && o.said.day === today ? o.said : {day: today, n: 0, ids: {}}; s.n = (s.n || 0) + 1; s.ids = Object.assign({}, s.ids, {[id]: 1}); o.said = s; ppSave(o); }
const ideaValid = id => { const t = state.tasks[id]; return !!t && t.status !== "done" && !!t.prepFor; };
function runIdea(id){ const t = state.tasks[id]; if (!t) return; if (t.matKind) openMaterial(t); else { ui.tab = "board"; render(); taskForm(t); } }

/* actions */
// an exam unlocked for free (PLAN.unlock, from any of its locked looks): the open Prep Plan shows what's open now
hook("unlocked", id => { if (S && S.exId === id && dlg.open && dlg.querySelector("#ppBody")) draw(); });
hook("act", (act, el, id) => {
  if (act === "pp-fc-pro") { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(FC_WHY); return true; }
  // free plan: put this term's free exam on this one ("one of each", PLAN.unlock): every Pro tool for it until its date
  if (act === "pp-fc-free") {
    if (typeof PLAN === "undefined" || !PLAN) return true;
    if (PLAN.canUnlock && PLAN.canUnlock(id)) PLAN.unlock(id, {why: FC_WHY}); else PLAN.openSheet(FC_WHY);
    return true;
  }
  switch (act) {
    case "prep-plan": open(id || (upcoming()[0] || {}).id); return true;
    case "exam-plan": open(id); return true;
    case "prep-open-mat": openMaterial(state.tasks[id]); return true;
    case "prep-start": start(id); return true;
    case "prep-done": { if (state.tasks[id]) runAct("toggle", {id}); return true; }
    case "prep-catch": catchUp(id); return true;
    case "prep-wrap": wrapUp(id); return true;
    case "prep-dismiss": { const o = ppLoad(); o.dismissed = Object.assign({}, o.dismissed, {[id]: Date.now()}); ppSave(o); scheduleRender(); return true; }
  }
  return false;
});
// Keep an open Prep plan in step with what changed, and offer a re-plan when the exam moves
const MOVED_ASKED = new Set();
hook("changed", changes => {
  try {
    if (S && S.step === "view" && dlg.open && (changes || []).some(c => c.kind === "task")) drawView();
    (changes || []).forEach(c => {
      const t = c.kind === "task" && c.after; if (!t || !MILESTONE(t.type) || !t.prep || t.status === "done" || !t.prep.examDue || t.prep.examDue === t.due || t.due <= todayISO()) return;
      const k = t.id + "|" + t.due; if (MOVED_ASKED.has(k) || !hasPlan(t)) return; MOVED_ASKED.add(k);
      setTimeout(() => { const cur = state.tasks[t.id]; if (cur && cur.due === t.due && cur.prep && cur.prep.examDue !== cur.due && !(dlg.open && S)) toast(`${cur.title} moved to ${fmtShort(cur.due)}. Re-plan your prep?`, null, {label: "Re-Plan", fn: () => catchUp(t.id)}); }, 600);
    });
  } catch (e) { console.warn("prep changed", e); }
});
window.SBPREP = {sortMaterial, sortBusy: id => SORTED.busy.has(id), open, start, offerFor, launchOf, planTopic, bookMock, poolPut, poolGot, qKey, chip: chipHtml, proof, forecastNow, shiftNow, need: needHtml, forecast: forecastOf, verdicts, byNeed, mapOf, mapLine, mapBar, addToPlan, LV, record, examFor, topicFor, pool, poolAdd, stepFor, stepBtn, deep, CHECK_RULE, todayHtml, formHtml, rowBtn, rowLine, courseHtml, courseExams, matBtn, pct: pctOf, summary: summaryOf, offer, offered, ideaValid, runIdea, catchUp, replanChanges, sessions: sessionsOf, EXAMPREP, _state: () => S, _plan: id => { const ex = state.tasks[id], P = prepOf(ex); return EXAMPREP.plan(inputFor(ex, P, P.topics, ex.due)); }};
})();

