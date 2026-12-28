/* ===== module: 99-replay.js: Lecture Replay, notes and transcript linked to the recording ===== */
/* Lecture Replay (Pro, like Record a Lecture). A saved lecture's recording plays from any moment: tap a transcript paragraph, a ★ mark,
   a line of your notes, a slide of the deck you added, or a point in the summary, and it plays from just before it. While it plays, the
   line being said lights up in the transcript and in your notes, so you see what you wrote while the lecturer was speaking.
   - Timings. While recording, every caption piece has its time; when the lecture is saved, f.tr.tAt keeps anchors into the transcript text
     ([[charIndex, ms], ...]). AI transcription keeps one anchor per 5-minute part. Between anchors the time is interpolated by characters,
     and an older lecture with no anchors is spread evenly over its length (shown as estimated).
   - Notes typed while recording. The recorder has a Notes box under the captions; each line keeps the time it was started, and the lines
     are saved as a note with the lecture (n.rp = {f: lecture id, k: {lineKey: ms}}). A typed line is placed where its words were said
     in the minute and a half before it was typed (people write after hearing), else a few seconds before it was typed.
   - Notes and slides added afterwards. Any note or file on the lecture (Slides and Notes) or on its class page is matched to the
     recording on this device, without AI: each line of a note, or each page of a PDF or slide deck, is placed where its words were said
     (weighted word overlap, kept roughly in the order of the lecture). Lines that can't be placed stay untimed.
   - Fix Times. In a note's or file's replay view, Fix Times sets a line or page to the moment playing now (f.lec.pins = {itemId:
     {lineKey or "p3": ms}}), for handwriting or scans whose text can't be read, or a line that was placed wrong. One Undo.
   - Hear It. A card made from a lecture (c.from.k === "lecture") shows Hear It after its answer: 30 seconds of the lecture from where
     the card's words were said (c.from.t, kept when the card is made, or found when it is first played).
   - One player. The lecture sheet and the class page show the same small player (play, back and forward 10 seconds, a slider and the
     speed, 0.75x to 2x, remembered). When the sheet closes while it plays, a small pill keeps it going until you stop it.
   The pure part (timings, matching) is between REPLAY-START and REPLAY-END and is unit tested in tests/replay.test.js. */
/*REPLAY-START*/
const RPLAY = (() => {
  const STOP = new Set(("a an the of to in on for and or is are was were be been being it its it's this that these those with by as at from into than then " +
    "there their they them he she we you your i me my our not no but if so do does did done can could may might will would should shall also just very really " +
    "about like okay ok um uh yeah yes right now well here what which who whom how why when where all any some each every more most other such only own same " +
    "too one get got go going gonna want let lets say said says thing things kind sort lot lots there's that's we're you're i'm don't doesn't can't won't " +
    "isn't aren't wasn't let's gonna wanna kinda basically actually").split(" "));
  const norm = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const stem = w => w.length > 5 ? w.replace(/ies$/, "y").replace(/(ing|ed|es|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w;
  // The words that carry meaning, as stems
  const toks = s => norm(s).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter(w => w && (w.length > 1 || /\d/.test(w)) && !STOP.has(w)).map(stem);
  const clock = ms => { const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); };
  const parseClock = s => { const m = /^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$/.exec(String(s || "")); if (!m) return null; return (m[3] != null ? (+m[1] * 3600 + +m[2] * 60 + +m[3]) : (+m[1] * 60 + +m[2])) * 1000; };
  const MARK = /^\s*★\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*$/;
  // A short, stable key for a line of a note, so its time survives other lines being added or moved
  function lineKey(s){ const t = norm(s).replace(/\s+/g, " ").trim(); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0; return h.toString(36); }
  const okMs = v => Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 864e5;

  /* Timings */
  // Where each timed piece of text landed in the transcript: [[charIndex, ms], ...], in order. Pieces that were edited away are skipped.
  // live: the pieces are browser captions, timed when the phrase ended, so each starts a little earlier (about 0.38 s a word)
  function anchorsFor(text, pieces, o){
    o = o || {};
    const low = String(text || "").toLowerCase(), out = []; let at = 0, last = 0;
    (Array.isArray(pieces) ? pieces : []).filter(p => p && okMs(p.t) && String(p.s || "").trim()).slice().sort((a, b) => a.t - b.t).forEach(p => {
      const s = String(p.s).trim().toLowerCase(), probe = s.slice(0, 120), i = low.indexOf(probe, at);
      if (i < 0 || (at && i - at > 6000)) return;
      let t = Math.round(Number(p.t));
      if (o.live) t = Math.max(last, t - Math.min(8000, s.split(/\s+/).length * 380));
      if (t < last) t = last;
      out.push([i, t]); last = t; at = i + probe.length;
    });
    return thin(out, 1500);
  }
  const thin = (a, max) => { if (a.length <= max) return a; const k = a.length / max, out = []; for (let i = 0; i < max - 1; i++) out.push(a[Math.floor(i * k)]); out.push(a[a.length - 1]); return out; };
  // Clean anchors read from a saved lecture (synced data): pairs of whole numbers, in order, inside the text
  function cleanAt(at, len){
    const out = []; let li = -1, lt = -1;
    (Array.isArray(at) ? at : []).slice(0, 3000).forEach(p => { if (!Array.isArray(p) || p.length !== 2) return; const i = Math.round(Number(p[0])), t = Math.round(Number(p[1]));
      if (!(i >= 0 && i <= len && okMs(t)) || i <= li || t < lt) return; out.push([i, t]); li = i; lt = t; });
    return out;
  }
  // Anchors closer in time than anyone can speak their text (live captions from before each part kept its own time were all
  // stamped when a minute-long result ended: a whole minute of talk at one moment) are spread back at a speaking pace from the
  // anchor after them, never before the anchor before them. Anchors at a believable pace are left as they are.
  const PACE = {fast: 25, talk: 15, slow: 6};
  function paced(A){
    const orig = A.map(x => x[1]);
    for (let k = A.length - 1; k > 0; k--) {
      const di = A[k][0] - A[k - 1][0];
      if ((orig[k] - orig[k - 1]) * PACE.fast / 1000 >= di) continue;
      A[k - 1] = [A[k - 1][0], Math.max(0, Math.min(orig[k - 1], Math.round(A[k][1] - di / PACE.talk * 1000)))];
    }
    for (let k = 1; k < A.length; k++) if (A[k][1] < A[k - 1][1]) A[k] = [A[k][0], A[k - 1][1]];
    return A;
  }
  // A function from a character position in the transcript to its time in the recording (ms)
  function mapper(at, len, dur){
    const A = cleanAt(at, len), real = A.length >= 3 && A[A.length - 1][1] / A.length < 30000;
    if (!A.length || A[0][0] > 0) A.unshift([0, 0]);
    paced(A);
    const D = okMs(dur) ? Number(dur) : 0, end = A[A.length - 1];
    // with captions timed every few seconds, the text after the last anchor is one caption: it runs at most at a slow speaking
    // pace, not to the end of the recording (live captions that stopped early would otherwise stretch their last line over the
    // rest of the class). An AI transcript timed once a part runs to the end, as its part does.
    if (D > end[1] && len > end[0]) A.push([len, real ? Math.min(D, end[1] + Math.max(30000, (len - end[0]) / PACE.slow * 1000)) : D]);
    return i => {
      if (i <= 0) return A[0][1];
      let lo = 0, hi = A.length - 1;
      if (i >= A[hi][0]) return A[hi][1];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m][0] <= i) lo = m; else hi = m; }
      const a = A[lo], b = A[hi]; return Math.round(a[1] + (b[1] - a[1]) * (i - a[0]) / Math.max(1, b[0] - a[0]));
    };
  }
  // Transcribed parts joined into one text, with an anchor where each part starts: parts = [[text, startMs], ...]
  function joinParts(parts, sep){
    const keep = (parts || []).filter(p => p && String(p[0] || "").trim());
    let text = "", at = [];
    keep.forEach((p, k) => { if (k) text += sep; at.push([text.length, Math.round(Number(p[1]) || 0)]); text += String(p[0]); });
    return {text, at};
  }

  /* The transcript as timed sentences, grouped into overlapping windows of about 20 seconds of speech */
  function units(text, at, dur){
    const T = String(text || ""), map = mapper(at, T.length, dur), out = [];
    const re = /[^\n.!?]+[.!?]*/g; let m;
    while ((m = re.exec(T))) {
      const s = m[0].trim(); if (!s || MARK.test(s) || /^\[part \d+ couldn/i.test(s)) continue;
      const k = toks(s); if (!k.length) continue;
      // live captions have no full stops: a long run of words is cut into parts of about 12, each at its own time (its
      // place in the text, between the caption pieces' times), so no part spans a minute of the lecture
      const ws = s.split(/\s+/);
      if (ws.length <= 24) { out.push({i: m.index, t: map(m.index), s, k}); continue; }
      const lead = m[0].length - m[0].trimStart().length; let off = 0;
      for (let a = 0; a < ws.length; a += 12) {
        const part = ws.slice(a, a + 12 + (ws.length - a - 12 < 6 ? 6 : 0)).join(" "), at = s.indexOf(part.split(" ")[0], off);
        if (ws.length - a - 12 < 6) a = ws.length;
        const pos = m.index + lead + Math.max(0, at); off = Math.max(off, at + 1);
        const pk = toks(part); if (pk.length) out.push({i: pos, t: map(pos), s: part, k: pk});
      }
    }
    return out;
  }
  const W_TOK = 24;
  function index(us){
    const wins = [];
    for (let a = 0; a < us.length;) {
      let n = 0, b = a; const bag = new Map();
      for (; b < us.length && n < W_TOK; b++) { us[b].k.forEach(w => bag.set(w, (bag.get(w) || 0) + 1)); n += us[b].k.length; }
      wins.push({a, b: b - 1, t: us[a].t, bag, bi: bigrams(us.slice(a, b).flatMap(u => u.k))});
      // the next window starts about half way into this one
      let h = 0, c = a; while (c < b - 1 && h < W_TOK / 2) { h += us[c].k.length; c++; }
      if (b >= us.length) break;
      a = Math.max(a + 1, c);
    }
    const df = new Map(); wins.forEach(w => w.bag.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)));
    const N = Math.max(1, wins.length), idf = new Map(); df.forEach((d, k) => idf.set(k, Math.log(1 + N / d)));
    let tot = 0; idf.forEach(v => { tot += v; });
    wins.forEach(w => { let s = 0; w.bag.forEach((_, k) => { s += idf.get(k) || 0; }); w.sum = s; });
    return {us, wins, idf, mean: idf.size ? tot / idf.size : 1};
  }
  const bigrams = k => { const s = new Set(); for (let i = 1; i < k.length; i++) s.add(k[i - 1] + " " + k[i]); return s; };
  function prep(IX, text){
    const k = [...new Set(toks(text))], all = toks(text);
    let known = 0, unknown = 0; k.forEach(w => { if (IX.idf.has(w)) known += IX.idf.get(w); else unknown++; });
    const bi = bigrams(all);
    return {k, bi, n: k.filter(w => IX.idf.has(w)).length, sum: known + 0.25 * unknown * IX.mean};
  }
  // How well a window holds a line's words: shared words weighted by rarity, plus a bonus for shared word pairs
  function score(IX, P, w){
    if (!P.n) return 0;
    let hit = 0, hits = 0;
    P.k.forEach(x => { if (w.bag.has(x)) { hit += IX.idf.get(x) || 0; hits++; } });
    if (!hits) return 0;
    let bh = 0; P.bi.forEach(b => { if (w.bi.has(b)) { const [x, y] = b.split(" "); bh += ((IX.idf.get(x) || 0) + (IX.idf.get(y) || 0)) / 2; } });
    // words said all through the lecture ("membrane", "transport") carry little: a match of only those counts for less
    const s = (hit + 0.5 * bh) / Math.max(1e-6, Math.min(P.sum, w.sum) + 0.25 * bh) * Math.min(1, hit / (1.6 * IX.mean));
    // one shared word means little unless it is the line's only word, and rare
    if (hits < 2 && !(P.n === 1 && (IX.idf.get(P.k.find(x => w.bag.has(x))) || 0) > Math.log(1 + 4))) return Math.min(s, 0.2);
    return Math.min(1, s);
  }
  // The first sentence in a window that matches the line nearly as well as the best one: where it starts being said
  function bestUnit(IX, P, w){
    const K = new Set(P.k), sc = [], cov = [];
    for (let u = w.a; u <= w.b; u++) { let s = 0, h = 0; const uk = IX.us[u].k; uk.forEach(x => { if (K.has(x)) { s += IX.idf.get(x) || 0; h++; } }); sc.push(s); cov.push(uk.length ? h / uk.length : 0); }
    // a long text (a paragraph, a page) starts at the first sentence it holds nearly all of
    const top = Math.max(...sc), long = P.k.length >= 12, k = sc.findIndex((s, i) => s > 0 && (s >= 0.6 * top || (long && cov[i] >= 0.7)));
    return IX.us[w.a + Math.max(0, k)].t;
  }
  const THR = 0.3, BACK = 2, LAMBDA = 0.35;
  /* Each text segment's time in the lecture, or null. order: segments mostly follow the lecture (notes, a tidied transcript, slides),
     so going back more than a moment costs a little; without it each segment is placed on its own (summary points, a card). */
  function align(IX, segs, o){
    o = o || {};
    const n = segs.length, m = IX.wins.length, out = segs.map(() => ({t: null, sc: 0}));
    if (!n || !m) return out;
    const P = segs.map(s => prep(IX, s)), S = P.map(p => IX.wins.map(w => score(IX, p, w)));
    let pick = new Array(n).fill(-1);
    if (o.order === false) pick = S.map(row => { let j = -1, b = THR; row.forEach((v, k) => { if (v > b + 1e-9) { b = v; j = k; } }); return j; });
    else {
      let prev = new Float64Array(m); const from = [], kind = [];
      for (let i = 0; i < n; i++) {
        const pre = new Float64Array(m), suf = new Float64Array(m + 1), preI = new Int32Array(m), sufI = new Int32Array(m + 1);
        for (let j = 0; j < m; j++) { if (j && pre[j - 1] >= prev[j]) { pre[j] = pre[j - 1]; preI[j] = preI[j - 1]; } else { pre[j] = prev[j]; preI[j] = j; } }
        suf[m] = -Infinity; sufI[m] = -1; for (let j = m - 1; j >= 0; j--) { if (suf[j + 1] > prev[j]) { suf[j] = suf[j + 1]; sufI[j] = sufI[j + 1]; } else { suf[j] = prev[j]; sufI[j] = j; } }
        const cur = new Float64Array(m), fr = new Int32Array(m), kd = new Uint8Array(m);
        for (let j = 0; j < m; j++) {
          cur[j] = prev[j]; fr[j] = j; kd[j] = 0;
          const s = S[i][j]; if (s < THR) continue;
          const lim = Math.min(m - 1, j + BACK); let b = pre[lim], bj = preI[lim];
          if (lim + 1 < m && suf[lim + 1] - LAMBDA > b) { b = suf[lim + 1] - LAMBDA; bj = sufI[lim + 1]; }
          // a tiny lean toward the earlier of two equal places: where a thing is first said
          const v = b + (s - THR) - j * 1e-7;
          if (v > cur[j] + 1e-9) { cur[j] = v; fr[j] = bj; kd[j] = 1; }
        }
        from.push(fr); kind.push(kd); prev = cur;
      }
      let j = 0; for (let k = 1; k < m; k++) if (prev[k] > prev[j] + 1e-9) j = k;
      for (let i = n - 1; i >= 0; i--) { if (kind[i][j]) pick[i] = j; j = from[i][j]; }
    }
    let lastJ = -1;
    pick.forEach((j, i) => {
      if (j < 0) return;
      // move back to where it starts being said, while the earlier windows match nearly as well
      let a = j; while (a > 0 && a - 1 > lastJ && S[i][a - 1] >= 0.8 * S[i][j]) a--;
      out[i] = {t: bestUnit(IX, P[i], IX.wins[a]), sc: Math.round(S[i][j] * 100) / 100};
      if (o.order !== false) lastJ = a;
    });
    return out;
  }
  // A line typed while recording: placed where its words were said in the 90 seconds before it was typed, else a few seconds before
  function refineTyped(IX, text, typedAt){
    const P = prep(IX, text); let best = -1, bs = THR;
    IX.wins.forEach((w, j) => { if (w.t > typedAt + 5000 || w.t < typedAt - 90000) return; const s = score(IX, P, w); if (s > bs + 1e-9) { bs = s; best = j; } });
    return best >= 0 ? Math.min(typedAt, bestUnit(IX, P, IX.wins[best])) : Math.max(0, typedAt - 4000);
  }

  /* What gets a time */
  // A note's lines: every line with words (bullets and markup taken off), with its key; a heading or title is a line too
  function noteSegs(text){
    const seen = new Map(), out = [];
    const lines = String(text || "").split("\n"), first = lines.findIndex(l => l.trim()), more = lines.filter(l => l.trim()).length > 1;
    lines.forEach((raw, li) => {
      // a title (a short first line of a longer note) or a heading: it takes the time of what's under it
      const head = /^\s*#{1,6}\s/.test(raw) || (li === first && more && !/^\s*(?:[-*•▪●‣◦·–—]|\d{1,3}[.)])\s/.test(raw) && raw.trim().split(/\s+/).length <= 6);
      const shown = raw.replace(/^\s*(?:[-*•▪●‣◦·–—]|\d{1,3}[.)]|#{1,6}|>|\[[ xX]\])\s*/, "").replace(/\[\[([^\]|]*)(?:\|[^\]]*)?\]\]/g, "$1").trim();
      const s = shown.replace(/\*\*|__|~~|==|`|\$/g, "").trim();
      if (!s) return;
      let k = lineKey(s); const c = seen.get(k) || 0; seen.set(k, c + 1); if (c) k += "." + c;
      out.push({li, key: k, s, shown, head, words: toks(s).length});
    });
    return out;
  }
  // A transcript or summary as blocks to show: headings, paragraphs and bullet points, each with its own text and any ★ mark's time
  function docBlocks(text){
    const out = []; let para = [];
    const flush = () => { if (para.length) { out.push({k: "p", s: para.join(" ")}); para = []; } };
    String(text || "").split("\n").forEach(l => { const t = l.trim();
      if (!t) { flush(); return; }
      const mk = MARK.exec(t); if (mk) { flush(); out.push({k: "mark", s: t, mark: parseClock(mk[1])}); return; }
      if (/^#{1,3}\s/.test(t)) { flush(); out.push({k: "h", s: t.replace(/^#+\s*/, "")}); return; }
      if (/^[•\-*]\s/.test(t)) { flush(); out.push({k: "li", s: t.replace(/^[•\-*]\s*/, "")}); return; }
      para.push(t); });
    flush(); return out;
  }
  // Each block's time: marks keep their own; a heading takes the time of the text under it
  function timeBlocks(IX, blocks, o){
    const idx = [], segs = [];
    blocks.forEach((b, i) => { if (b.k !== "mark" && b.k !== "h") { idx.push(i); segs.push(b.s); } });
    const al = align(IX, segs, o), out = blocks.map(b => ({t: b.k === "mark" ? b.mark : null, sc: b.k === "mark" ? 1 : 0}));
    idx.forEach((bi, k) => { out[bi] = al[k]; });
    for (let i = blocks.length - 1; i >= 0; i--) if (blocks[i].k === "h") { const nx = out.slice(i + 1).find(x => x.t != null); if (nx) out[i] = {t: nx.t, sc: nx.sc}; }
    return out;
  }
  // A note's lines with their times (null where nothing matched): titles and headings take the time of the first line under them
  function timeLines(IX, segs){
    const body = segs.map((s, i) => s.head ? -1 : i).filter(i => i >= 0), al = align(IX, body.map(i => segs[i].s));
    const out = segs.map(() => ({t: null, sc: 0})); body.forEach((i, k) => { out[i] = al[k]; });
    for (let i = segs.length - 1; i >= 0; i--) if (segs[i].head) { const nx = out.slice(i + 1).find((x, k) => x.t != null && !segs[i + 1 + k].head); if (nx) out[i] = {t: nx.t, sc: nx.sc, head: true}; }
    return out;
  }
  // A file's pages or slides, from the reader's text ("[Slide 3] text" per line)
  function pageSegs(text){
    const out = []; let cur = null;
    String(text || "").split("\n").forEach(l => {
      const m = /^\[(Page|Slide|Sheet)\s+(\d{1,5})\]\s?(.*)$/.exec(l);
      if (m) { cur = {key: "p" + m[2], label: m[1] + " " + m[2], s: m[3] || ""}; out.push(cur); return; }
      if (!cur) { cur = {key: "p1", label: "Page 1", s: ""}; out.push(cur); }
      cur.s += (cur.s ? "\n" : "") + l;
    });
    return out.filter(p => p.s.trim() || p.key);
  }
  /* Slides to the lecture: which slide was being talked about when, as spans of time (a slide gone back to has more than one).
     The lecture's ~20-second windows are walked in order, each given to one slide (a Viterbi path): staying on a slide is free,
     the next slide costs a little, skipping ahead costs more for each slide skipped, and going back costs most, so a slide
     changes only where the words say so. A window that matches nothing stays with the slide before it (the lecturer is
     still on it, telling a story or taking a question). Each change is then placed at the sentence where the new slide's words
     start. Times set by hand (pins: {slide index: ms}) are kept as they are and the path goes through them.
     Slides with no words to match (a picture, a chart) and slides the path skipped get an estimated share at the end of the
     slide before them, so playing through the deck still turns every page; they're marked estimated (how: "est").
     Out: per slide {spans: [[from, to], ...] (ms), t (first from, or null), conf (0 to 1), how ("words", "pin", "est" or "")},
     and the order the lecture went through them: [{i, a, b}, ...]. */
  const SL = {next: 0.3, skip: 0.35, back: 1.1, start: 0.35};
  // The sentence (between units lo and hi) where talk moves from one slide's words to the next's: the split that best puts the
  // sentences leaning to the old slide before it and those leaning to the new one after; sentences that lean neither way stay
  // with the old one, so the change comes where the new slide's words start
  function changeAt(IX, Pold, Pnew, lo, hi){
    const kn = new Set(Pnew.k), ko = new Set(Pold ? Pold.k : []), d = [];
    for (let u = lo; u <= hi; u++) { let a = 0, b = 0; new Set(IX.us[u].k).forEach(x => { const w = IX.idf.get(x) || 0; if (kn.has(x)) a += w; if (ko.has(x)) b += w; }); d.push(a - b); }
    // gain of starting at lo + k: the new slide's lean from k on (the sum of what's before is the same for every k, so leaving it out keeps the order)
    let best = 0, bk = d.length - 1, run = 0;
    for (let k = d.length - 1; k >= 0; k--) { run += d[k]; if (run > best + 1e-9) { best = run; bk = k; } }
    return lo + (best > 0 ? bk : d.findIndex(x => x > 0) >= 0 ? d.findIndex(x => x > 0) : d.length - 1);
  }
  // a stretch of sentences (units a..b) as a window, to score slides against
  function winOf(IX, a, b){
    const bag = new Map(), us = IX.us.slice(a, b + 1); us.forEach(u => u.k.forEach(w => bag.set(w, (bag.get(w) || 0) + 1)));
    let sum = 0; bag.forEach((_, k) => { sum += IX.idf.get(k) || 0; });
    return {a, b, t: us[0].t, bag, bi: bigrams(us.flatMap(u => u.k)), sum};
  }
  // how much a sentence leans to slide p over slide q (rarity-weighted shared words)
  const lean = (IX, p, q, u) => { const kp = new Set(p.k), kq = new Set(q ? q.k : []); let d = 0;
    new Set(IX.us[u].k).forEach(x => { const w = IX.idf.get(x) || 0; if (kp.has(x)) d += w; if (kq.has(x)) d -= w; }); return d; };
  const DET = {min: 0.5, lead: 0.3};
  function slideSpans(IX, texts, o){
    o = o || {};
    const n = texts.length, W = IX.wins, m = W.length, dur = Math.max(Number(o.dur) || 0, m ? W[m - 1].t + 1000 : 0);
    const P = texts.map(s => prep(IX, s)), has = P.map(p => p.n > 0);
    const pins = {}; Object.keys(o.pins || {}).forEach(k => { const i = Number(k), v = Number(o.pins[k]); if (Number.isInteger(i) && i >= 0 && i < n && okMs(v)) pins[i] = v; });
    const empty = {slides: texts.map(() => ({spans: [], t: null, conf: 0, how: ""})), order: []};
    if (!n) return empty;
    // the windows a pin falls in are its slide's, whatever the words say
    const force = new Int32Array(m).fill(-1);
    const fj = {};
    Object.keys(pins).forEach(k => { const t = pins[k]; let j = 0; while (j + 1 < m && W[j + 1].t <= t) j++; if (m) { force[j] = Number(k); fj[k] = j; } });
    let order = [];
    if (m) {
      const S = P.map(p => W.map(w => p.n ? score(IX, p, w) : 0));
      let prev = new Float64Array(n); const from = [];
      for (let s = 0; s < n; s++) prev[s] = S[s][0] - SL.start * s - (force[0] >= 0 && force[0] !== s ? 1e9 : 0);
      for (let j = 1; j < m; j++) {
        const cur = new Float64Array(n), fr = new Int32Array(n);
        // the best way into each slide from further back (F, skipping ahead) and from further on (B, going back)
        let F = -Infinity, Fi = -1; const B = new Float64Array(n + 1), Bi = new Int32Array(n + 1); B[n] = -Infinity; Bi[n] = -1;
        for (let s = n - 1; s >= 0; s--) { if (B[s + 1] >= prev[s]) { B[s] = B[s + 1]; Bi[s] = Bi[s + 1]; } else { B[s] = prev[s]; Bi[s] = s; } }
        for (let s = 0; s < n; s++) {
          if (s >= 2) { const c = prev[s - 2] - SL.skip; if (F - SL.skip >= c) F -= SL.skip; else { F = c; Fi = s - 2; } }
          let v = prev[s], k = s;
          if (s >= 1 && prev[s - 1] - SL.next > v) { v = prev[s - 1] - SL.next; k = s - 1; }
          if (s >= 2 && F - SL.next > v) { v = F - SL.next; k = Fi; }
          if (s + 1 < n && B[s + 1] - SL.back > v) { v = B[s + 1] - SL.back; k = Bi[s + 1]; }
          cur[s] = v + S[s][j] - (force[j] >= 0 && force[j] !== s ? 1e9 : 0); fr[s] = k;
        }
        from.push(fr); prev = cur;
      }
      let s = 0; for (let k = 1; k < n; k++) if (prev[k] > prev[s] + 1e-9) s = k;
      const path = new Int32Array(m); path[m - 1] = s;
      for (let j = m - 1; j > 0; j--) { s = from[j - 1][s]; path[j - 1] = s; }
      // runs of the same slide, each change placed at the sentence where the new slide's words start
      for (let j = 0; j < m; j++) {
        const i = path[j];
        if (order.length && order[order.length - 1].i === i) { order[order.length - 1].j1 = j; continue; }
        let t = j ? W[j].t : 0;
        if (j && pins[i] == null && has[i] && (S[i][j] > 0 || S[i][j - 1] > 0)) {
          // between the sentences that lean to the slide before and those that lean to this one, which can be part way into
          // the window before (windows overlap by half)
          const pv = order.length ? order[order.length - 1] : null, lo = Math.max(W[j - 1].a, pv ? pv.u + 1 : 0);
          const u = changeAt(IX, pv && has[pv.i] ? P[pv.i] : null, P[i], lo, W[j].b);
          t = Math.max(pv ? pv.a + 1000 : 0, IX.us[u].t);
          order.push({i, a: t, j0: j, j1: j, u}); continue;
        }
        let u = W[j].a; while (u + 1 < IX.us.length && IX.us[u].t < t) u++;
        order.push({i, a: t, j0: j, j1: j, u});
      }
      // a time set by hand starts the stretch of its slide that holds it (its other stretches keep their own times)
      Object.keys(pins).forEach(k => { const i = Number(k), x = order.find(r => r.i === i && r.j0 <= fj[i] && fj[i] <= r.j1); if (x) x.a = Math.max(x.a, pins[i]); });
      order.forEach((x, k) => { if (k && x.a <= order[k - 1].a) x.a = order[k - 1].a + 1; });
      // A short look back (the lecturer goes back to an earlier slide for a moment, then carries on): a few sentences inside a
      // slide's run that fit an earlier slide clearly better become a span of that slide. (The path can't afford these: coming
      // back counts as skipping every slide in between, and a look back is often shorter than a window.)
      const det = [], NU = IX.us.length;
      order.forEach((x, k) => {
        if (pins[x.i] != null) return;
        const u1 = k + 1 < order.length ? order[k + 1].u - 1 : NU - 1;
        for (let a = x.u + 1; a <= u1; a++) {
          let hit = null;
          for (let L = 2; L <= 4 && a + L - 1 <= u1; L++) {
            const w = winOf(IX, a, a + L - 1), here = has[x.i] ? score(IX, P[x.i], w) : 0;
            for (let s = 0; s < x.i; s++) {
              if (!has[s]) continue;
              const v = score(IX, P[s], w);
              if (v >= DET.min && v - here >= DET.lead && (!hit || v - here > hit.gain)) hit = {i: s, ua: a, ub: a + L - 1, gain: v - here, peak: v};
            }
          }
          if (!hit) continue;
          // grow it while the next sentence still leans to the earlier slide
          while (hit.ub < u1 && lean(IX, P[hit.i], has[x.i] ? P[x.i] : null, hit.ub + 1) > 0) hit.ub++;
          if (hit.ub < u1 || k + 1 < order.length) { det.push(Object.assign(hit, {in: x})); a = hit.ub; }
        }
        // the same for the next slide or two at the end of a run (a slide talked about for less than a window): it runs to the end
        const nx = order[k + 1], top = Math.min(n - 1, x.i + 3, nx ? nx.i - 1 : n - 1);
        if (top <= x.i) return;
        let hit = null;
        for (let a = Math.max(x.u + 2, u1 - 3); a < u1; a++) {
          const w = winOf(IX, a, u1), here = has[x.i] ? score(IX, P[x.i], w) : 0;
          for (let s = x.i + 1; s <= top; s++) {
            if (!has[s]) continue;
            const v = score(IX, P[s], w);
            if (v >= DET.min && v - here >= DET.lead && (!hit || v - here > hit.gain)) hit = {i: s, ua: a, ub: u1, gain: v - here, peak: v, tail: true};
          }
        }
        if (hit && !det.some(d => d.in === x && d.ub >= hit.ua)) det.push(Object.assign(hit, {in: x}));
      });
      if (det.length) {
        const out = [];
        order.forEach((x, k) => {
          const end = k + 1 < order.length ? order[k + 1].a : dur; let cur = x;
          det.filter(d => d.in === x).forEach(d => {
            const t0 = IX.us[d.ua].t, t1 = d.ub + 1 < NU ? IX.us[d.ub + 1].t : end;
            if (t0 <= cur.a + 1000) return;
            out.push(cur, {i: d.i, a: t0, u: d.ua, peak: d.peak});
            cur = d.tail ? {a: end} : Object.assign({}, x, {a: t1, u: d.ub + 1});
          });
          if (cur.a < end) out.push(cur);
        });
        order = out;
      }
      // how well each run's words matched at best (its confidence)
      order.forEach(x => { if (x.j0 == null) return; x.peak = 0; for (let j = x.j0; j <= x.j1; j++) x.peak = Math.max(x.peak, S[x.i][j]); });
    } else {
      // no transcript to match: the pins alone, in time order
      order = Object.keys(pins).map(k => ({i: Number(k), a: pins[k], peak: 0})).sort((x, y) => x.a - y.a);
    }
    order.forEach((x, k) => { x.b = k + 1 < order.length ? order[k + 1].a : dur; });
    // a slide the lecture passed by without a match (no words, or not said) gets a share of the time before the next one
    // (and the slides before the first one reached, at its start; those after the last, at its end)
    const seen = new Set(order.map(x => x.i)), est = [];
    const carve = (x, lo, hi, atStart) => {
      const miss = []; for (let i = lo; i < hi; i++) if (!seen.has(i)) miss.push(i);
      if (!miss.length) return;
      // a slide set by hand starts where it was set: the slides before it share the time before that, not its own
      if (atStart && pins[x.i] != null) {
        const share = Math.min(45000, x.a / miss.length); if (share < 1000) return;
        let t = x.a - share * miss.length; miss.forEach(i => { est.push({i, a: t, b: t + share, peak: 0, est: true}); seen.add(i); t += share; }); return;
      }
      const len = x.b - x.a, share = Math.min(45000, len * 0.4 / miss.length);
      if (share < 3000) return;
      let t = atStart ? x.a : x.b - share * miss.length;
      if (atStart) x.a += share * miss.length; else x.b = t;
      miss.forEach(i => { est.push({i, a: t, b: t + share, peak: 0, est: true}); seen.add(i); t += share; });
    };
    if (order.length) carve(order[0], 0, order[0].i, true);
    for (let k = 0; k < order.length; k++) { const x = order[k], nx = order[k + 1]; if (nx && nx.i > x.i + 1) carve(x, x.i + 1, nx.i, false); }
    if (order.length) { const L = order.reduce((a, x) => x.i > a.i ? x : a, order[0]); if (L === order[order.length - 1]) carve(L, L.i + 1, n, false); }
    order = order.concat(est).sort((x, y) => x.a - y.a);
    const slides = empty.slides;
    order.forEach(x => {
      const sl = slides[x.i]; sl.spans.push([Math.round(x.a), Math.round(x.b)]);
      if (sl.t == null) sl.t = Math.round(x.a);
      sl.conf = Math.max(sl.conf, x.est ? 0.1 : Math.min(1, Math.round(x.peak / 0.6 * 100) / 100));
      sl.how = pins[x.i] != null ? "pin" : sl.how === "words" || (!x.est && x.peak >= THR * 0.5) ? "words" : sl.how || "est";
    });
    // any slide still without a time (its part squeezed out between others): an estimate beside the slides around it, so every
    // page plays something (it isn't added to the order, which stays one slide at a time)
    if (order.length) slides.forEach((sl, i) => {
      if (sl.t != null || pins[i] != null) return;
      let nx = null; for (let k = i + 1; k < n && !nx; k++) if (slides[k].spans.length) nx = slides[k].spans[0];
      let pv = null; for (let k = i - 1; k >= 0 && !pv; k--) if (slides[k].spans.length) pv = slides[k].spans[0];
      const sp = nx || pv; if (!sp) return;
      const a = nx ? Math.max(0, sp[0] - 1) : sp[0], b = Math.max(a + 1, Math.min(nx ? sp[1] : sp[1], a + 20000));
      sl.spans.push([Math.round(a), Math.round(b)]); sl.t = Math.round(a); sl.conf = 0.1; sl.how = "est";
    });
    // a pinned slide always starts where it was set
    Object.keys(pins).forEach(k => { const sl = slides[k]; if (sl.t == null) { sl.spans.push([pins[k], pins[k]]); sl.t = pins[k]; } sl.how = "pin"; sl.conf = 1; });
    return {slides, order: order.map(x => ({i: x.i, a: Math.round(x.a), b: Math.round(x.b)}))};
  }
  // Slides from a record of the pages shown while recording: [[ms, slide index], ...] in time order (exact, nothing to match)
  function turnSpans(turns, n, dur){
    const ok = (Array.isArray(turns) ? turns : []).filter(x => Array.isArray(x) && okMs(x[0]) && Number.isInteger(x[1]) && x[1] >= 0 && x[1] < n).sort((a, b) => a[0] - b[0]);
    const order = []; let from = null;
    ok.forEach((x, k) => { const nx = ok[k + 1], b = nx ? nx[0] : Math.max(Number(dur) || 0, x[0]);
      // a page shown for under 3 seconds was passed on the way to another: the page it led to starts when the paging did
      if (b - x[0] < 3000 && nx) { if (from == null) from = x[0]; return; }
      const a = from != null ? from : x[0]; from = null;
      if (order.length && order[order.length - 1].i === x[1]) { order[order.length - 1].b = b; return; }
      order.push({i: x[1], a, b}); });
    for (let k = 0; k + 1 < order.length; k++) order[k].b = order[k + 1].a;
    // what was said before the first page was opened (in the first two minutes) goes with it
    if (order.length && order[0].a < 120000) order[0].a = 0;
    const slides = Array.from({length: n}, () => ({spans: [], t: null, conf: 0, how: ""}));
    order.forEach(x => { const sl = slides[x.i]; sl.spans.push([Math.round(x.a), Math.round(x.b)]); if (sl.t == null) sl.t = Math.round(x.a); sl.conf = 1; sl.how = "shown"; });
    return {slides, order: order.map(x => ({i: x.i, a: Math.round(x.a), b: Math.round(x.b)}))};
  }
  /* Pages turned while following along (the slides open in the reader while recording, on the slides or not) are exact while the
     student follows: inside those stretches (win: [[from ms, to ms], ...]) the slides come from the turns, each turn moved back to
     where its slide's words start when that is just before it (students turn a few seconds after the lecturer); outside them
     (before the slides were opened, after they were closed, or a stretch they weren't open) the slides come from the words, as
     with no turns. words: slideSpans' answer (with the turned slides' times as pins), shown: turnSpans'. Old lectures kept turns
     but not when the slides were open: then the stretch is from the first turn to the last, and on until the words put the
     lecture on a later slide (at most 3 minutes) */
  function followWins(turns, words, dur){
    let ok = (Array.isArray(turns) ? turns : []).filter(x => Array.isArray(x) && okMs(x[0])).sort((a, b) => a[0] - b[0]);
    // (the page a file opened on, left within 15 seconds for the one being talked about, wasn't followed)
    if (ok.length > 1 && ok[1][0] - ok[0][0] < 15000) ok = ok.slice(1);
    // a look at a page or two isn't following along
    if (ok.length < 3 || new Set(ok.map(x => x[1])).size < 2) return [];
    const a = ok[0][0], last = ok[ok.length - 1], cap = Math.min(Number(dur) || Infinity, last[0] + 180000);
    const nx = ((words && words.order) || []).find(x => x.a > last[0] + 3000 && x.i > last[1]);
    return [[a, Math.max(last[0] + 1000, Math.min(cap, nx ? nx.a : cap))]];
  }
  function mixSpans(words, shown, win, n, dur){
    dur = Math.max(Number(dur) || 0, 1);
    const W = (Array.isArray(win) ? win : []).filter(w => Array.isArray(w) && okMs(w[0])).map(w => [Math.max(0, w[0]), Math.min(dur, okMs(w[1]) ? w[1] : dur)]).filter(w => w[1] > w[0]).sort((a, b) => a[0] - b[0]);
    const wins = []; W.forEach(w => { const l = wins[wins.length - 1]; if (l && w[0] <= l[1] + 1000) l[1] = Math.max(l[1], w[1]); else wins.push(w.slice()); });
    if (!wins.length) return words;
    // Students turn a few seconds after the lecturer: each turn is moved back to where the words put its slide's start when that's
    // up to 30 seconds before (and after the turn before it); the others back by the usual delay of those that matched
    const ws = {}; ((words && words.order) || []).forEach(x => { (ws[x.i] = ws[x.i] || []).push(x.a); });
    const so = ((shown && shown.order) || []).map(x => Object.assign({}, x)), lags = [];
    so.forEach((x, k) => { const prev = k ? so[k - 1].a + 3000 : 0, c = (ws[x.i] || []).filter(t => t <= x.a + 5000 && t >= x.a - 30000 && t > prev).sort((p, q) => Math.abs(x.a - 8000 - p) - Math.abs(x.a - 8000 - q))[0];
      if (c != null) { lags.push(x.a - c); x.snap = c; } });
    const lag = lags.length >= 3 ? Math.max(0, Math.min(15000, lags.sort((a, b) => a - b)[lags.length >> 1])) : 6000;
    so.forEach((x, k) => { const prev = k ? so[k - 1].a + 3000 : 0, to = x.snap != null ? x.snap : Math.max(prev, x.a - lag); if (k && to < x.a) so[k - 1].b = Math.min(so[k - 1].b, to); x.a = Math.max(prev, Math.min(x.a, to)); });
    // a slide passed over (the student went from 4 to 6): where the words put it between the two turns, it's there
    const wo0 = ((words && words.order) || []);
    for (let k = so.length - 2; k >= 0; k--) { const p = so[k], q = so[k + 1]; if (q.i - p.i < 2) continue;
      const mid = wo0.filter(x => x.i > p.i && x.i < q.i && x.a > p.a + 3000 && x.a < q.a - 3000).sort((a, b) => a.a - b.a);
      const add = []; mid.forEach(x => { if (!add.length || x.i > add[add.length - 1].i) add.push({i: x.i, a: x.a, b: q.a}); });
      add.forEach((x, j) => { if (add[j + 1]) x.b = add[j + 1].a; });
      if (add.length) { p.b = add[0].a; so.splice(k + 1, 0, ...add); } }
    const clip = (list, inside) => { const out = [];
      list.forEach(x => { let segs = [[x.a, x.b]];
        if (inside) segs = wins.map(w => [Math.max(x.a, w[0]), Math.min(x.b, w[1])]).filter(s => s[1] > s[0]);
        else wins.forEach(w => { segs = segs.flatMap(s => s[1] <= w[0] || s[0] >= w[1] ? [s] : [[s[0], w[0]], [w[1], s[1]]].filter(z => z[1] > z[0])); });
        segs.forEach(s => out.push({i: x.i, a: s[0], b: s[1], how: inside ? "shown" : ""})); });
      return out; };
    // inside a window before its first turn: the slide it was opened on (the first turn's) from the window's start
    const firstIn = wins.map(w => { const f = so.find(x => x.b > w[0] && x.a < w[1]); return f && f.a > w[0] ? {i: f.i, a: w[0], b: f.a, how: "shown"} : null; }).filter(Boolean);
    const wo = ((words && words.order) || []).map(x => Object.assign({}, x));
    // the words' slides keep how each was found
    const howW = i => (words.slides[i] || {}).how || "words";
    const inside = clip(so, true).concat(firstIn).sort((p, q) => p.a - q.a);
    // next to a stretch followed, the words don't go back before the slide the student was on (after it), or past the one they
    // opened on (before it)
    const atEdge = (t, end) => { const xs = inside.filter(x => end ? x.b <= t + 1 : x.a >= t - 1); return xs.length ? (end ? xs[xs.length - 1].i : xs[0].i) : null; };
    const outside = clip(wo, false).map(x => {
      // (only right beside it: further away the lecture may well have gone back)
      const pw = wins.filter(w => w[1] <= x.a + 1 && x.a - w[1] < 60000).pop(), nw = wins.find(w => w[0] >= x.b - 1 && w[0] - x.b < 60000);
      const lo = pw ? atEdge(pw[1], true) : null, hi = nw ? atEdge(nw[0], false) : null;
      if (lo != null && x.i < lo) return Object.assign(x, {i: lo, how: "shown"});
      if (hi != null && x.i > hi && (lo == null || hi >= lo)) return Object.assign(x, {i: hi, how: "shown"});
      return Object.assign(x, {how: howW(x.i)}); });
    const order = inside.concat(outside).filter(x => x.b - x.a >= 500).sort((p, q) => p.a - q.a);
    const merged = []; order.forEach(x => { const l = merged[merged.length - 1]; if (l && l.i === x.i && x.a - l.b < 1500) { l.b = Math.max(l.b, x.b); if (x.how === "shown") l.how = "shown"; } else merged.push(x); });
    const slides = Array.from({length: n}, () => ({spans: [], t: null, conf: 0, how: ""}));
    merged.forEach(x => { const sl = slides[x.i]; if (!sl) return; sl.spans.push([Math.round(x.a), Math.round(x.b)]); if (sl.t == null) sl.t = Math.round(x.a);
      const w = words.slides[x.i] || {}; if (x.how === "shown") { sl.how = "shown"; sl.conf = 1; } else if (sl.how !== "shown") { sl.how = w.how || "words"; sl.conf = Math.max(sl.conf, w.conf || 0); } });
    // slides the words placed but that fall wholly inside a window the student skipped: still findable by their words
    (words.slides || []).forEach((w, i) => { const sl = slides[i]; if (sl && sl.t == null && w && w.t != null && (w.how === "pin" || w.how === "ai")) { sl.spans = w.spans.slice(); sl.t = w.t; sl.how = w.how; sl.conf = w.how === "pin" ? 1 : 0.8; } });
    return {slides, order: merged.map(x => ({i: x.i, a: Math.round(x.a), b: Math.round(x.b)})), wins};
  }
  // Which slide is on at a moment (ms), from the order: the slide whose span holds it
  const slideAt = (order, ms) => { let hit = null; (order || []).forEach(x => { if (x.a <= ms && ms < x.b) hit = x; }); return hit; };
  const cleanPins = (o, max) => { const out = {}; if (!o || typeof o !== "object") return out; let n = 0;
    for (const k of Object.keys(o)) { if (n >= (max || 600)) break; if (/^[\w.:-]{1,24}$/.test(k) && okMs(o[k])) { out[k] = Math.round(Number(o[k])); n++; } } return out; };

  return {toks, clock, parseClock, lineKey, anchorsFor, cleanAt, mapper, joinParts, units, index, align, refineTyped, noteSegs, timeLines, docBlocks, timeBlocks, pageSegs, cleanPins, THR, slideSpans, turnSpans, followWins, mixSpans, slideAt, SL};
})();
/*REPLAY-END*/
var SBREPLAY = null;
(() => {
  const R = RPLAY, P = () => window.SBPRO;
  const locked = () => { try { return !!(P() && P().locked()); } catch (e) { return false; } };
  // Lecture Replay and the slides with a lecture are part of Capture This Class: Pro, or a lecture made with one of the free plan's
  // free captures (lec.taste), which keeps all of it, as the rest of its class chain does
  // A class a friend sent (lec.from) plays its slide sync on the free plan too: the times came with it, worked out on their side,
  // so following along costs nothing and doesn't use up a free capture. Changing the times (Fix Times, Set This Slide Here) is
  // the part that stays Pro, as it is for the student's own lectures.
  const lockedFor = f => locked() && !(f && f.lec && (f.lec.taste || f.lec.from));
  const fixLocked = f => locked() && !(f && f.lec && f.lec.taste);
  const FIX_WHY = "Setting slide times yourself is part of Studyboard Pro. This class came with its times from your friend, so it plays along with the slides as it is.";
  const SLIDES_WHY = "Lecture Replay and slides with the lecture are part of Capture This Class: turn a slide and hear what was said about it. Pro captures every class.";
  const proWhy = why => { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(why); };
  const SV = (p, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
  const IC = {
    play: s => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>`,
    pause: s => `<svg viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" aria-hidden="true" focusable="false"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>`,
    back: s => SV('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text>', s),
    fwd: s => SV('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text>', s),
    ear: s => SV('<path d="M6 9a6 6 0 1 1 12 0c0 3-2 4.5-3 5.5s-1 2.5-1 3.5a3 3 0 0 1-6 0"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-1.5 2-1.5 3"/>', s),
    pin: s => SV('<path d="M12 22v-7"/><path d="M8 3h8l-1 5 3 4H6l3-4z"/>', s),
    note: s => SV('<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>', s),
    file: s => SV('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', s)
  };
  const clock = R.clock;
  // Beta: the BETA pill beside the player, the recorder's notes, a note's replay and Hear It. Set to false to take it off everywhere.
  const BETA = false; // out of beta
  const beta = () => BETA ? `<span class="beta-pill" title="Beta: still being improved">Beta</span>` : "";
  const hasAudio = f => !!f && f.folderId === "lectures" && ((Array.isArray(f.revs) && f.revs.length) || !!f.cloud);
  const durOf = f => f && Number(f.dur) > 0 ? Math.round(Number(f.dur) * 1000) : 0;

  /* ---------- The timeline of a lecture (kept while the transcript doesn't change) ---------- */
  const IXC = new Map();
  function timeline(f){
    const text = String((f && f.tr && f.tr.text) || ""); if (!text.trim()) return null;
    const tAt = R.cleanAt(f.tr.tAt, text.length), key = [f.id, text.length, tAt.length, durOf(f)].join("|");
    let x = IXC.get(f.id);
    if (!x || x.key !== key) { x = {key, IX: R.index(R.units(text, tAt, durOf(f))), est: !tAt.length, map: R.mapper(tAt, text.length, durOf(f))}; IXC.set(f.id, x); }
    return x;
  }
  const canTime = f => { const x = timeline(f); return !!(x && x.IX.wins.length && (!x.est || durOf(f))); };
  const timeOf = (fid, text) => { const f = state.files[fid]; if (!f || !canTime(f)) return null; const a = R.align(timeline(f).IX, [String(text || "")], {order: false})[0]; return a && a.t != null ? a.t : null; };

  /* ---------- The player: one recording at a time ---------- */
  const RATE_LS = "studyboard:replayRate", RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
  const rate = () => { let v = 1; try { v = Number(localStorage.getItem(RATE_LS)) || 1; } catch (e) {} return RATES.includes(v) ? v : 1; };
  const PL = {fid: "", url: "", a: null, loading: null, loadFid: "", my: 0, clipEnd: 0, err: ""};
  const CANT = "This recording can't be played here. Try it on another device or browser.";
  // The last recording asked for has the player: one still loading from before is let go, so it can't take over when it arrives
  const claim = () => { PL.loading = null; PL.loadFid = ""; return ++PL.my; };
  const claimFor = fid => { if (PL.loadFid && PL.loadFid !== fid) claim(); };
  function el(){
    if (PL.a) return PL.a;
    const a = PL.a = new Audio(); a.preload = "auto";
    ["timeupdate", "play", "pause", "ended", "loadedmetadata", "durationchange", "seeked"].forEach(ev => a.addEventListener(ev, () => {
      if (ev === "timeupdate" && PL.clipEnd && a.currentTime >= PL.clipEnd) { PL.clipEnd = 0; a.pause(); }
      paint(ev === "timeupdate");
    }));
    return a;
  }
  // A recording made in the browser has no length written in it until it is read to the end: read it once so the slider and seeking work
  // still: whether the player still has this recording in it
  const fixLength = (a, still) => new Promise(res => {
    if (isFinite(a.duration) && a.duration > 0) { res(); return; }
    let done = false; const end = () => { if (done) return; done = true; a.removeEventListener("durationchange", on); if (still()) try { a.currentTime = 0; } catch (e) {} res(); };
    const on = () => { if (isFinite(a.duration)) end(); };
    a.addEventListener("durationchange", on); setTimeout(end, 4000);
    try { a.currentTime = 1e101; } catch (e) { end(); }
  });
  async function load(fid){
    if (PL.fid === fid && PL.url) { claimFor(fid); return true; }
    if (PL.loading && PL.loadFid === fid) return PL.loading;
    const f = state.files[fid]; if (!hasAudio(f)) return false;
    const my = claim(), still = () => PL.my === my;
    PL.loadFid = fid; PL.err = ""; paint();
    PL.loading = (async () => {
      try {
        const bytes = await fileBytes(f); if (!still()) return false;
        const url = URL.createObjectURL(new Blob([bytes], {type: fileTypeOf(f) || "audio/webm"})), a = el();
        a.pause(); if (PL.url) URL.revokeObjectURL(PL.url);
        PL.url = url; PL.fid = fid; PL.clipEnd = 0;
        a.src = url; a.playbackRate = rate();
        await new Promise(res => { if (a.readyState >= 1) res(); else { a.addEventListener("loadedmetadata", res, {once: true}); a.addEventListener("error", res, {once: true}); setTimeout(res, 8000); } });
        if (!still()) return false;
        if (a.error) { stopAll(); PL.err = CANT; return false; }   // (said when Play is pressed: a class being opened loads it too)
        await fixLength(a, still);
        return still();
      } catch (e) {
        if (!still()) return false;
        PL.err = f.cloud ? `Couldn't load the recording here. It can be played in ${CLOUD_NAMES[f.cloud.p] || "the cloud"}.` : "Couldn't load the recording. Check your connection and try again.";
        toast(PL.err); return false;
      } finally { if (still()) { PL.loading = null; PL.loadFid = ""; } paint(); }
    })();
    return PL.loading;
  }
  const lenOf = fid => { const a = PL.a; if (a && PL.fid === fid && isFinite(a.duration) && a.duration > 0) return a.duration * 1000; return durOf(state.files[fid]); };
  const nowOf = fid => PL.a && PL.fid === fid ? PL.a.currentTime * 1000 : 0;
  const playing = fid => !!(PL.a && PL.fid === fid && !PL.a.paused);
  async function seek(fid, ms, o){
    o = o || {};
    if (!(await load(fid))) { if (PL.err === CANT) toast(CANT); return; }
    const a = el(), lead = o.lead == null ? 5000 : o.lead, at = Math.max(0, (Number(ms) || 0) - lead);
    try { a.currentTime = at / 1000; } catch (e) {}
    PL.clipEnd = o.clip ? (at + o.clip) / 1000 : 0;
    a.playbackRate = rate();
    try { await a.play(); } catch (e) {}
    PL.follow = Date.now();
    paint();
  }
  async function toggle(fid){
    if (PL.fid !== fid || !PL.url) { await seek(fid, 0, {lead: 0}); return; }
    const a = el(); PL.clipEnd = 0;
    if (a.paused) { claimFor(fid); try { await a.play(); } catch (e) {} } else a.pause();
  }
  function skip(fid, d){ if (PL.fid !== fid || !PL.a) return; const a = PL.a; a.currentTime = Math.max(0, Math.min(a.duration || 1e9, a.currentTime + d)); PL.clipEnd = 0; paint(); }
  function cycleRate(){ const v = RATES[(RATES.indexOf(rate()) + 1) % RATES.length]; try { localStorage.setItem(RATE_LS, String(v)); } catch (e) {} if (PL.a) PL.a.playbackRate = v; paint(); }
  function stopAll(){ claim(); if (PL.a) PL.a.pause(); PL.clipEnd = 0; if (PL.url) URL.revokeObjectURL(PL.url); if (PL.a) PL.a.removeAttribute("src"); PL.url = ""; PL.fid = ""; paint(); }

  /* ---------- Drawing the player ---------- */
  function dockHtml(fid, o){
    o = o || {};
    const f = state.files[fid]; if (!hasAudio(f)) return "";
    const len = lenOf(fid), now = nowOf(fid);
    return `<div class="rp-dock${o.compact ? " compact" : ""}" data-rp-dock="${esc(fid)}" role="group" aria-label="Recording player">
      <button type="button" class="rp-btn rp-main" data-act="rp-toggle" data-id="${esc(fid)}" aria-label="${playing(fid) ? "Pause" : "Play"}">${playing(fid) ? IC.pause() : IC.play()}</button>
      <button type="button" class="rp-btn" data-act="rp-skip" data-id="${esc(fid)}" data-d="-10" aria-label="Back 10 seconds">${IC.back(20)}</button>
      <div class="rp-bar"><input type="range" class="rp-seek" data-id="${esc(fid)}" min="0" max="${Math.max(1, Math.round(len / 1000))}" step="1" value="${Math.round(now / 1000)}" aria-label="Position in the recording" aria-valuetext="${clock(now)} of ${clock(len)}">
        <span class="rp-time mini"><span class="rp-now">${clock(now)}</span> / <span class="rp-len">${len ? clock(len) : "–:––"}</span>${beta()}</span></div>
      <button type="button" class="rp-btn" data-act="rp-skip" data-id="${esc(fid)}" data-d="10" aria-label="Forward 10 seconds">${IC.fwd(20)}</button>
      <button type="button" class="rp-rate" data-act="rp-rate" aria-label="Playback speed ${rate()} times">${rate()}×</button>
    </div>`;
  }
  // Every player on screen, the line playing now in each replay list, and the small pill when no player is on screen
  const lists = new WeakMap();
  let lastPaint = 0;
  function paint(tick){
    const t = Date.now(); if (tick && t - lastPaint < 200) return; lastPaint = t;
    document.querySelectorAll(".rp-dock").forEach(d => {
      const fid = d.dataset.rpDock, on = playing(fid), now = nowOf(fid), len = lenOf(fid), busy = PL.loadFid === fid;
      const b = d.querySelector(".rp-main"); if (b) { const want = busy ? "busy" : on ? "pause" : "play"; if (b.dataset.st !== want) { b.dataset.st = want; b.innerHTML = busy ? `<span class="ai-spin" aria-hidden="true"></span>` : on ? IC.pause() : IC.play(); b.setAttribute("aria-label", busy ? "Loading the recording" : on ? "Pause" : "Play"); } }
      const s = d.querySelector(".rp-seek"); if (s && !s.matches(":active")) { s.max = String(Math.max(1, Math.round(len / 1000))); s.value = String(Math.round(now / 1000)); s.setAttribute("aria-valuetext", `${clock(now)} of ${clock(len)}`); s.style.setProperty("--p", len ? (now / len * 100).toFixed(2) + "%" : "0%"); }
      const n = d.querySelector(".rp-now"); if (n) n.textContent = clock(now);
      const l = d.querySelector(".rp-len"); if (l && len) l.textContent = clock(len);
      const r = d.querySelector(".rp-rate"); if (r) { r.textContent = rate() + "×"; r.setAttribute("aria-label", `Playback speed ${rate()} times`); }
    });
    // the line being said lights up
    document.querySelectorAll("[data-rp-f]").forEach(box => {
      const fid = box.dataset.rpF, now = PL.fid === fid && PL.url ? nowOf(fid) : -1;
      let L = lists.get(box); const cnt = box.querySelectorAll("[data-rp-t]").length;
      if (!L || L.n !== cnt) { L = {n: cnt, items: [...box.querySelectorAll("[data-rp-t]")].map(e => [Number(e.dataset.rpT), e]).filter(x => Number.isFinite(x[0])), cur: null}; lists.set(box, L); }
      let hit = null; if (now >= 0 && (playing(fid) || now > 0)) L.items.forEach(([tt, e]) => { if (tt <= now + 600 && (!hit || tt >= hit[0])) hit = [tt, e]; });
      const e = hit && hit[1];
      if (L.cur !== e) {
        if (L.cur) L.cur.classList.remove("rp-on");
        if (e) { e.classList.add("rp-on"); if (playing(fid) && Date.now() - (PL.scrolled || 0) > 4000) { try { e.scrollIntoView({block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); } catch (x) {} } }
        L.cur = e;
      }
    });
    pill();
    if (RB.fid) { rbTick(); if (!tick) status(); }
    if (SS.lid) ssTick();
  }
  function pill(){
    let p = document.getElementById("rpPill");
    // a player on screen (a closed sheet keeps its content in the page, so it doesn't count)
    const onScreen = [...document.querySelectorAll(`.rp-dock[data-rp-dock="${CSS.escape(PL.fid)}"]`)].some(d => !d.closest("dialog:not([open])") && d.getClientRects().length > 0);
    const show = PL.url && PL.a && (!PL.a.paused || p) && !onScreen;
    if (!show) { if (p) p.remove(); return; }
    const f = state.files[PL.fid]; if (!f) { stopAll(); return; }
    if (!p) { p = document.createElement("div"); p.id = "rpPill"; p.className = "rp-pill"; p.setAttribute("role", "group"); p.setAttribute("aria-label", "Lecture playing"); document.body.appendChild(p); }
    const on = !PL.a.paused, sig = [on, f.name, clock(nowOf(PL.fid))].join("|"); if (p.dataset.sig === sig) return; p.dataset.sig = sig;
    p.innerHTML = `<button type="button" class="rp-btn" data-act="rp-toggle" data-id="${esc(f.id)}" aria-label="${on ? "Pause" : "Play"}">${on ? IC.pause(18) : IC.play(18)}</button>
      <button type="button" class="rp-pill-t" data-act="lec-view" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span class="mini">${clock(nowOf(PL.fid))}</span></button>
      <button type="button" class="x-btn" data-act="rp-stop" aria-label="Stop playing">${CLOSE}</button>`;
  }
  document.addEventListener("wheel", e => { if (e.target && e.target.closest && e.target.closest(".sheet-body")) PL.scrolled = Date.now(); }, {passive: true});
  document.addEventListener("touchmove", e => { if (e.target && e.target.closest && e.target.closest(".sheet-body")) PL.scrolled = Date.now(); }, {passive: true});
  document.addEventListener("keydown", e => { const s = e.target; if ((e.key === "Enter" || e.key === " ") && s && s.classList && s.classList.contains("rp-sent")) { e.preventDefault(); s.click(); } });
  document.addEventListener("input", e => { const s = e.target; if (!s || !s.classList || !s.classList.contains("rp-seek")) return; const fid = s.dataset.id; const n = s.closest(".rp-dock").querySelector(".rp-now"); if (n) n.textContent = clock(Number(s.value) * 1000); s.style.setProperty("--p", (Number(s.value) / Math.max(1, Number(s.max)) * 100).toFixed(2) + "%"); void fid; });
  document.addEventListener("change", async e => { const s = e.target; if (!s || !s.classList || !s.classList.contains("rp-seek")) return; const fid = s.dataset.id, v = Number(s.value) * 1000;
    if (PL.fid === fid && PL.url) { PL.a.currentTime = v / 1000; PL.clipEnd = 0; paint(); } else await seek(fid, v, {lead: 0}); });

  /* ---------- What can be replayed with a lecture: its notes and files ---------- */
  const noteName = n => (String(n.text || "").split("\n").map(l => l.replace(/\[\[|\]\]/g, "").trim()).find(Boolean) || "Note").slice(0, 80);
  function items(f){
    const out = [], seen = new Set(), add = (k, id, why) => { const key = k + ":" + id; if (seen.has(key)) return; const x = k === "note" ? state.notes[id] : state.files[id];
      if (!x || x.archived || (k === "note" && x.wb) || (k === "file" && (x.folderId === "lectures" || x.kind === "link"))) return; seen.add(key); out.push({k, id, why}); };
    ((f.lec && Array.isArray(f.lec.att)) ? f.lec.att : []).forEach(a => a && add(a.k, a.id, "att"));
    Object.values(state.notes || {}).forEach(n => { if (n && n.rp && n.rp.f === f.id) add("note", n.id, "typed"); });
    if (f.lec && f.lec.note) add("note", f.lec.note, "study");
    try { if (window.SBCLS) { const key = SBCLS.recKeyOf(f); if (key) { const I = SBCLS.itemsOf(f.courseId, key); I.notes.forEach(n => add("note", n.id, "class")); I.files.forEach(x => add("file", x.id, "class")); } } } catch (e) {}
    return out;
  }
  const pinsOf = (f, id) => R.cleanPins(f && f.lec && f.lec.pins && f.lec.pins[id]);
  // A note's lines with their times: pinned by hand, typed while recording (placed by their words just before), or placed by their words
  function noteTimes(f, n){
    const segs = R.noteSegs(n.text), pins = pinsOf(f, n.id), X = canTime(f) ? timeline(f) : null;
    const typed = n.rp && n.rp.f === f.id ? R.cleanPins(n.rp.k, 2000) : {};
    const al = X ? R.timeLines(X.IX, segs) : segs.map(() => ({t: null, sc: 0}));
    return segs.map((s, i) => {
      if (pins[s.key] != null) return Object.assign({}, s, {t: pins[s.key], how: "pin"});
      if (typed[s.key] != null) return Object.assign({}, s, {t: X ? R.refineTyped(X.IX, s.s, typed[s.key]) : Math.max(0, typed[s.key] - 4000), how: "typed"});
      return Object.assign({}, s, {t: al[i].t, how: al[i].t != null ? "words" : ""});
    });
  }
  /* ---------- Slides and the lecture: the part of the recording that goes with each page ---------- */
  // Pages shown while recording (lec.turns[file id]: [[ms, page index], ...]) are exact; otherwise each page is found by its words
  // in the transcript (RPLAY.slideSpans), with the times set by hand kept. Kept per lecture and file while nothing changes.
  const SMC = new Map();
  const turnsOf = (f, id) => { const T = f && f.lec && f.lec.turns && f.lec.turns[id]; return Array.isArray(T) ? T : []; };
  // when the slides were open in the reader while recording (lec.follow[file id]: [[from ms, to ms], ...])
  const followOf = (f, id) => { const T = f && f.lec && f.lec.follow && f.lec.follow[id]; return Array.isArray(T) ? T.filter(w => Array.isArray(w) && Number.isFinite(w[0])).slice(0, 200) : []; };
  async function slideMap(f, x, nPages){
    let text = ""; try { text = window.SBFILETEXT ? await SBFILETEXT(x.id, 400000) : ""; } catch (e) {}
    const pg = R.pageSegs(text), num = p => Number(String(p.key).slice(1)) || 1;
    const n = Math.min(2000, Math.max(Number(nPages) || 0, pg.reduce((m, p) => Math.max(m, num(p)), 0)));
    const texts = Array.from({length: n}, () => ""), labels = Array.from({length: n}, (_, i) => "Page " + (i + 1));
    pg.forEach(p => { const i = num(p) - 1; if (i < n) { texts[i] = p.s; labels[i] = p.label; } });
    const pins = pinsOf(f, x.id), pinAt = {}; Object.keys(pins).forEach(k => { const i = Number(k.slice(1)) - 1; if (/^p\d+$/.test(k) && i >= 0 && i < n) pinAt[i] = pins[k]; });
    const X = canTime(f) ? timeline(f) : null, turns = turnsOf(f, x.id), dur = durOf(f) || lenOf(f.id);
    // where Studyboard AI Pro placed the slides the word match was unsure of (kept with the lecture; times set by hand win)
    const AIs = aiSlidesOf(f, x.id, X, text), aiAt = {};
    if (AIs) Object.keys(AIs.at).forEach(i => { if (Number(i) < n && pinAt[i] == null) aiAt[i] = AIs.at[i]; });
    const key = [X ? X.key : "", text.length, n, JSON.stringify(pinAt), JSON.stringify(aiAt), turns.length, JSON.stringify(followOf(f, x.id)), dur].join("|"), ck = f.id + "|" + x.id, had = SMC.get(ck);
    if (had && had.key === key) return had.map;
    let m;
    if (turns.length) {
      // the pages turned while the slides were open, and the words for the rest of the lecture (see RPLAY.mixSpans)
      const shown = R.turnSpans(turns, n, dur), W = X && texts.some(t => t.trim()), tp = {};
      shown.order.forEach(o => { if (tp[o.i] == null) tp[o.i] = o.a; });
      // (the words alone, with the times set by hand and placed by AI: a turn is a student's, a few seconds late, so not a pin)
      const words = R.slideSpans(W ? X.IX : R.index([]), texts, {dur, pins: W ? Object.assign({}, aiAt, pinAt) : Object.assign({}, aiAt, tp, pinAt)});
      if (!W) Object.keys(tp).forEach(i => { const sl = words.slides[i]; if (sl && pinAt[i] == null && aiAt[i] == null && sl.how === "pin") { sl.how = "shown"; sl.conf = 1; } });
      Object.keys(aiAt).forEach(i => { const sl = words.slides[i]; if (sl && tp[i] == null && sl.how === "pin") { sl.how = "ai"; sl.conf = 0.8; } });
      // (with no words to match, the pages turned are all there is)
      const win = followOf(f, x.id).length ? followOf(f, x.id) : R.followWins(turns, words, dur);
      m = W ? R.mixSpans(words, shown, win, n, dur) : shown;
      // a time set by hand wins over the record of the pages shown
      Object.keys(pinAt).forEach(i => { m.slides[i] = {spans: [[pinAt[i], pinAt[i]]], t: pinAt[i], conf: 1, how: "pin"}; });
      m.how = W ? "shown+words" : "shown";
    } else {
      // (no words on the slides to match, say a scanned deck: only the times set by hand)
      const W = X && texts.some(t => t.trim());
      m = R.slideSpans(W ? X.IX : R.index([]), texts, {dur, pins: Object.assign({}, aiAt, pinAt)}); m.how = W ? "words" : "pins";
      Object.keys(aiAt).forEach(i => { const sl = m.slides[i]; if (sl && sl.how === "pin") { sl.how = "ai"; sl.conf = 0.8; } });
    }
    // where the transcript stops (live captions that stopped part way): slides after it can't be found by their words
    const us = X ? X.IX.us : []; m.trEnd = us.length ? us[us.length - 1].t : 0; m.dur = dur;
    m.n = n; m.texts = texts; m.labels = labels; m.words = texts.some(t => t.trim()); m.aiKey = aiKeyOf(X, text); m.aiDone = !!AIs;
    SMC.set(ck, {key, map: m});
    return m;
  }
  // Studyboard AI Pro, only where the free match is unsure: slides with words that were skipped, or matched weakly. One small
  // text-only request per lecture and file (only those slides, and the stretch of transcript between the sure slides around them),
  // kept with the lecture so it never runs again unless the transcript changes. Picture-only slides stay estimated.
  const aiKeyOf = (X, text) => X ? (X.key.split("|").slice(1).join("|") + "|" + String(text || "").length) : "";
  function aiSlidesOf(f, id, X, text){
    const a = f && f.lec && f.lec.aiSlides && f.lec.aiSlides[id]; if (!a || !X || a.k !== aiKeyOf(X, text)) return null;
    const at = {}; Object.keys(a.at || {}).forEach(i => { const v = Number(a.at[i]); if (/^\d{1,4}$/.test(i) && Number.isFinite(v) && v >= 0) at[i] = v; }); return {at};
  }
  const AIRUN = new Set();
  const unsureOf = m => !/words/.test(m.how || "") ? [] : m.slides.map((sl, i) => i).filter(i => m.texts[i].trim().length >= 12 && m.slides[i].how !== "pin" && m.slides[i].how !== "shown" && (m.slides[i].how === "est" || m.slides[i].conf < 0.5));
  async function aiRefine(f, x, m){
    const X = canTime(f) ? timeline(f) : null;
    // (tests stand in for Studyboard AI Pro with window.__sbReplayAi)
    const hook = window.__SB_TEST && typeof window.__sbReplayAi === "function" ? window.__sbReplayAi : null;
    if (!X || !m || m.aiDone || !(hook || (typeof aiProAvail === "function" && aiProAvail() && typeof aiCall === "function"))) return false;
    const want = unsureOf(m); if (!want.length) return false;
    const rk = f.id + "|" + x.id + "|" + m.aiKey; if (AIRUN.has(rk)) return false; AIRUN.add(rk);
    const us = X.IX.us, sure = m.slides.map((sl, i) => i).filter(i => !want.includes(i) && m.slides[i].t != null && m.slides[i].how !== "est");
    // for each unsure slide: from the start of the sure slide before it to the end of the sure slide after it
    const uAt = ms => { let u = 0; while (u + 1 < us.length && us[u + 1].t <= ms) u++; return u; };
    const keep = new Set();
    // a short stretch is sent whole; in a long one, the sentences around each unsure slide's current guess and either end of it
    // (a run of unsure slides between the same two sure ones shares one stretch, so it must not be cut to its first sentences)
    const lim = {};
    want.slice(0, 30).forEach(i => {
      const pv = sure.filter(j => j < i).pop(), nx = sure.find(j => j > i);
      const a = pv != null ? uAt(m.slides[pv].t) : 0, b = nx != null ? uAt((m.slides[nx].spans[0] || [0, 0])[1] || m.slides[nx].t) : us.length - 1;
      lim[i] = [a, Math.max(a, b)];
      if (b - a <= 120) { for (let u = a; u <= b; u++) keep.add(u); return; }
      const g = m.slides[i].t != null ? uAt(m.slides[i].t) : a;
      [[a, a + 12], [g - 30, g + 30], [b - 12, b]].forEach(([p, q]) => { for (let u = Math.max(a, p); u <= Math.min(b, q); u++) keep.add(u); });
    });
    const lines = [...keep].sort((p, q) => p - q).slice(0, 600);
    let said = "", last = -2; lines.forEach(u => { if (u !== last + 1) said += "…\n"; said += `${u}. [${clock(us[u].t)}] ${us[u].s.slice(0, 300)}\n`; last = u; });
    const slidesTxt = want.slice(0, 30).map(i => `Slide ${i + 1}: ${m.texts[i].replace(/\s+/g, " ").trim().slice(0, 500)}`).join("\n");
    const ctx = sure.map(i => `Slide ${i + 1} starts at sentence ${uAt(m.slides[i].t)}`).join("; ");
    let r = null;
    try {
      r = await (hook || aiCall)({task: "slidemap", auto: false, fast: true, maxTokens: 3000, temperature: 0, timeout: 60000,
        system: "You match lecture slides to a lecture's transcript. For each slide listed, give the number of the sentence where the lecturer starts talking about that slide's content, or -1 if it is never talked about. Slides are usually shown in order. Answer only from the transcript given.",
        schema: {type: "OBJECT", properties: {slides: {type: "ARRAY", items: {type: "OBJECT", properties: {slide: {type: "INTEGER"}, sentence: {type: "INTEGER"}}, required: ["slide", "sentence"]}}}, required: ["slides"]},
        parts: [{text: `Slides to place:\n${slidesTxt}\n\nAlready placed: ${ctx || "none"}\n\nTranscript (numbered sentences, with times):\n${said}`}]});
    } catch (e) { console.warn("replay: AI slides", e && e.message); return false; }
    const got = r && r.data, list = got && Array.isArray(got.slides) ? got.slides : [];
    const at = {}; list.forEach(o => { const i = Number(o && o.slide) - 1, u = o && o.sentence; if (want.includes(i) && Number.isInteger(u) && keep.has(u) && lines.includes(u) && lim[i] && u >= lim[i][0] && u <= lim[i][1]) at[i] = Math.round(us[u].t); });
    // answers must keep the slides in order among themselves (an outlier between two agreeing neighbours is dropped)
    const ks = Object.keys(at).map(Number).sort((p, q) => p - q);
    ks.forEach((i, k) => { const pv = ks[k - 1], nx = ks[k + 1];
      if (pv != null && nx != null && at[pv] <= at[nx] && (at[i] < at[pv] || at[i] > at[nx])) delete at[i]; });
    const cur = state.files[f.id]; if (!cur) return false;
    const L = Object.assign({}, cur.lec || {}), all = Object.assign({}, L.aiSlides || {}); all[x.id] = {k: m.aiKey, at, on: Date.now()};
    Object.keys(all).sort((p, q) => (all[q].on || 0) - (all[p].on || 0)).slice(20).forEach(k => { delete all[k]; });
    L.aiSlides = all;
    applyChanges([{kind: "file", id: f.id, after: Object.assign(clone(cur), {updated: Date.now(), lec: L})}], "Slides matched with Studyboard AI Pro", null, {quiet: true});
    return true;
  }
  const pdfOf = x => !!x && Array.isArray(x.revs) && x.revs.length && /\.pdf$/i.test((x.revs[x.revs.length - 1] || {}).name || x.name || "");
  async function pageTimes(f, x){
    let nP = 0; if (pdfOf(x) && P() && P().pageCount) { try { nP = await P().pageCount(x.id); } catch (e) {} }
    const m = await slideMap(f, x, nP);
    if (!m.n) {
      const pins = pinsOf(f, x.id);
      return [Object.assign({key: "p1", label: /^image\//.test(fileTypeOf(x)) ? "Picture" : "Whole File", s: "", none: true}, pins.p1 != null ? {t: pins.p1, how: "pin"} : {t: null, how: ""})];
    }
    return m.texts.map((s, i) => { const sl = m.slides[i];
      return {key: "p" + (i + 1), label: m.labels[i], s, t: sl.t, how: sl.how, spans: sl.spans, conf: sl.conf}; });
  }

  /* ---------- In the lecture's sheet ---------- */
  // Under the Transcript and Summary buttons: the ★ marks, to play from each
  function mainHtml(f){
    if (!hasAudio(f)) return "";
    // a mark with a kind (Exam Hint, Confusing, Assignment) is under Moments You Marked instead, with what was said
    const kinded = new Set(((f.lec && Array.isArray(f.lec.mk)) ? f.lec.mk : []).map(m => Math.round(m.t)));
    const marks = ((f.lec && Array.isArray(f.lec.marks)) ? f.lec.marks : []).filter(t => Number.isFinite(Number(t)) && t >= 0 && !kinded.has(Math.round(t))).slice(0, 60);
    const X = timeline(f);
    return `${marks.length ? `<div class="rp-marks" data-rp-f="${esc(f.id)}"><span class="mini">Your marks</span>${marks.map(t => `<button type="button" class="rp-chip" data-act="rp-at" data-id="${esc(f.id)}" data-t="${Math.round(t)}" data-rp-t="${Math.round(t)}" aria-label="Play from your mark at ${clock(t)}">★ ${clock(t)}</button>`).join("")}</div>` : ""}
      ${X && X.est && durOf(f) ? `<p class="mini rp-est">This lecture was saved before times were kept, so its times are estimated from the transcript's length.</p>` : ""}`;
  }
  // A replay button on each row of Slides and Notes
  const rowBtn = (f, a) => hasAudio(f) ? `<button type="button" class="btn small rp-row" data-act="rp-item" data-id="${esc(f.id)}" data-k="${esc(a.k)}" data-a="${esc(a.id)}" aria-label="${a.k === "note" ? "Replay the lecture with this note" : "Go over these slides with the lecture"}">${IC.play(14)}${a.k === "note" ? "Replay" : "Review"}${lockedFor(f) ? ` <span class="pro-badge">Pro</span>` : ""}</button>` : "";
  // Notes and files that belong with the lecture without being added to it (typed while recording, its class page, its study notes)
  const extraItems = f => items(f).filter(x => x.why !== "att");
  const chip = (fid, t, how, label) => t == null ? `<span class="rp-chip none" aria-hidden="true">–:––</span>`
    : `<button type="button" class="rp-chip${how === "pin" ? " pinned" : how === "est" ? " est" : ""}" data-act="rp-at" data-id="${esc(fid)}" data-t="${Math.round(t)}" aria-label="Play from ${how === "est" ? "about " : ""}${clock(t)}${label ? ": " + esc(label) : ""}"${how === "est" ? ` title="Estimated: nothing said matched this page"` : ""}>${how === "pin" ? IC.pin(12) : how === "est" ? "≈" : ""}${clock(t)}</button>`;
  // The transcript or summary with a time on each paragraph and point
  // a summary's "Q: … A: …" line: question and answer each on a line of its own
  const qaHtml = s => { const m = /^Q:\s*(.+?)\s+A:\s+(.+)$/.exec(String(s || "")); return m ? `<span class="lec-q"><b>Q</b> ${esc(m[1])}</span><span class="lec-a"><b>A</b> ${esc(m[2])}</span>` : esc(s); };
  function docHtml(f, doc, text){
    const X = canTime(f) ? timeline(f) : null, bl = R.docBlocks(text);
    if (!X || !hasAudio(f)) return null;
    let times, sentT = null;
    // In the transcript each sentence plays from its own moment (tap it), not only the paragraph's time chip
    const split = s => String(s || "").match(/[^.!?]+(?:[.!?]+["”’)]*|$)\s*/g) || [String(s || "")];
    if (doc === "sum") times = R.timeBlocks(X.IX, bl, {order: false});
    else if (!(f.lec && f.lec.org) || text === f.tr.text) { let at = 0; const T = String(f.tr.text || ""); times = bl.map(b => { if (b.k === "mark") return {t: b.mark}; const i = T.indexOf(b.s.slice(0, 60), at); if (i < 0) return {t: null}; at = i + 1; return {t: X.map(i)}; });
      let c = 0; sentT = bl.map(b => b.k === "p" ? split(b.s).map(x => { const j = T.indexOf(x.trim().slice(0, 40), c); if (j < 0) return null; c = j + 1; return X.map(j); }) : null); }
    else { times = R.timeBlocks(X.IX, bl); sentT = bl.map(b => b.k === "p" ? R.align(X.IX, split(b.s).map(x => x.trim())).map(a => a && a.t != null ? a.t : null) : null); }
    // your ★ marks, in the transcript where they fall (unless the transcript already carries them)
    const marks = doc === "sum" || bl.some(b => b.k === "mark") ? [] : ((f.lec && Array.isArray(f.lec.marks)) ? f.lec.marks : []).map(Number).filter(t => Number.isFinite(t) && t >= 0).sort((a, b) => a - b);
    const star = t => `<button type="button" class="rp-chip rp-star" data-act="rp-at" data-id="${esc(f.id)}" data-t="${Math.round(t)}" aria-label="Your mark at ${clock(t)}: play from it">★ ${clock(t)}</button> `;
    const starsBefore = t => { let o = ""; while (marks.length && t != null && marks[0] <= t) o += star(marks.shift()); return o; };
    let h = "", ul = false;
    const endUl = () => { if (ul) { h += "</ul>"; ul = false; } };
    bl.forEach((b, i) => {
      const t = times[i] && times[i].t, on = t != null ? ` data-rp-t="${Math.round(t)}"` : "";
      if (b.k === "li") { if (!ul) { h += "<ul>"; ul = true; } h += `<li${on}>${t != null ? chip(f.id, t, "", "") + " " : ""}${qaHtml(b.s)}</li>`; return; }
      endUl();
      if (b.k === "h") h += `<h4${on}>${esc(b.s)}</h4>`;
      else if (b.k === "mark") h += `<p class="lec-mk"${on}>${t != null ? chip(f.id, t, "", "your mark") : ""} <span>★ Marked</span></p>`;
      else if (sentT && sentT[i]) { const ss = split(b.s);
        h += `<p class="rp-para">${t != null ? chip(f.id, t, "", "") + " " : ""}${ss.map((x, j) => { const st = sentT[i][j]; return st == null ? esc(x) : `${starsBefore(st)}<span class="rp-sent" role="button" tabindex="0" data-act="rp-at" data-id="${esc(f.id)}" data-t="${Math.round(st)}" data-rp-t="${Math.round(st)}">${esc(x)}</span>`; }).join("")}</p>`; }
      else h += `<p class="rp-para"${on}>${t != null ? chip(f.id, t, "", "") + " " : ""}${esc(b.s)}</p>`;
    });
    endUl();
    if (marks.length) h += `<p class="rp-para">${marks.map(star).join("")}</p>`;
    return `<div class="rp-doc" data-rp-f="${esc(f.id)}">${h}</div>${X.est ? `<p class="mini rp-est">Times are estimated: this lecture was saved before times were kept.</p>` : ""}`;
  }

  /* A note's or file's replay view: every line or page with its time, lighting up as the lecture plays */
  const VIEW = {fix: false};
  // a page gone back to later in the lecture: its other times
  const also = (fid, r) => r.spans && r.spans.length > 1 ? ` <span class="rp-also mini">Also at ${r.spans.slice(1, 6).map(sp => chip(fid, sp[0], "", r.label)).join(" ")}</span>` : "";
  async function drawItem(fid, k, id){
    const f = state.files[fid], b = dlg.querySelector(".lec-view"), ft = dlg.querySelector(".lec-vfoot"); if (!f || !b || !ft) return;
    if (lockedFor(f)) { proWhy(SLIDES_WHY); return; }
    const x = k === "note" ? state.notes[id] : state.files[id];
    if (!x) { toast("That's not here any more."); window.SBLEC && SBLEC.redraw(fid); return; }
    b.dataset.id = fid; b.dataset.rpItem = k + ":" + id;
    const name = k === "note" ? noteName(x) : x.name, X = canTime(f) ? timeline(f) : null;
    const top = `<div class="lec-doc-head"><button type="button" class="link-btn" data-act="lec-doc" data-id="${esc(fid)}" data-doc="">‹ ${esc(f.name)}</button><h3>${k === "note" ? IC.note(16) : IC.file(16)} ${esc(name)}${beta()}</h3></div>`;
    let rows = [];
    if (k === "note") rows = noteTimes(f, x);
    else { b.innerHTML = `${top}<p class="lec-busy"><span class="ai-spin" aria-hidden="true"></span> Reading the file…</p>`; rows = await pageTimes(f, x); if (b.dataset.rpItem !== k + ":" + id) return;
      // the pages the words couldn't place: Studyboard AI Pro has a look once, then this view is drawn again
      slideMap(f, x).then(m => aiRefine(f, x, m)).then(did => { if (did && b.dataset.rpItem === k + ":" + id && !VIEW.fix) drawItem(fid, k, id); }).catch(() => {}); }
    const timed = rows.filter(r => r.t != null && r.how !== "est").length, words = rows.filter(r => k === "file" ? !r.none : r.words).length;
    const fix = VIEW.fix, nowT = nowOf(fid);
    const why = !X ? "This lecture has no transcript, so lines can't be matched by their words. Play the recording and use Fix Times to set them."
      : k === "file" && rows[0] && (rows[0].none || (!rows.some(r => r.s.trim()) && !rows.some(r => r.how === "shown"))) ? "Studyboard can't read the words in this file, so it can't match it to the lecture. Play the recording and use Fix Times to set when you were on it."
      : k === "file" && rows.some(r => r.how === "shown") ? "These times are from the pages you had open while recording."
      : timed ? `${timed} of ${rows.length} ${k === "note" ? "lines" : "pages"} matched to the lecture${rows.some(r => r.how === "est") ? ` (≈ marks a time estimated for a picture or a page that wasn't talked about)` : ""}${timed < words ? ". Fix Times sets the rest" : ""}.` : `None of this matched what was said. Use Fix Times to set the times while you listen.`;
    const row = (r, i) => {
      const label = k === "note" ? (r.shown || r.s) : `${r.label}${r.s.trim() ? ": " + r.s.replace(/\s+/g, " ").trim().slice(0, 140) : ""}`;
      if (fix) return `<li class="rp-line fix"><button type="button" class="rp-set" data-act="rp-pin" data-id="${esc(fid)}" data-k="${esc(k)}" data-a="${esc(id)}" data-key="${esc(r.key)}" aria-label="Set “${esc(label.slice(0, 60))}” to the moment playing now">${IC.pin(14)}<span class="rp-set-t">Set to <b class="rp-now">${clock(nowT)}</b></span></button><span class="rp-txt">${r.t != null ? `<span class="mini">${clock(r.t)}${r.how === "pin" ? " (set by you)" : ""}</span> ` : ""}${esc(label)}</span>${r.how === "pin" ? `<button type="button" class="link-btn mini" data-act="rp-unpin" data-id="${esc(fid)}" data-a="${esc(id)}" data-key="${esc(r.key)}">Clear</button>` : ""}</li>`;
      if (k === "file" && !r.none) return slideRow(f, x, r, i);
      return `<li class="rp-line${r.t == null ? " untimed" : ""}${k === "file" ? " page" : ""}"${r.t != null ? ` data-rp-t="${Math.round(r.t)}"` : ""}>${chip(fid, r.t, r.how, label.slice(0, 60))}<span class="rp-txt">${k === "file" ? `<b>${esc(r.label)}</b> ` : ""}${esc(k === "note" ? r.shown || r.s : r.s.replace(/\s+/g, " ").trim().slice(0, 220))}${also(fid, r)}</span></li>`;
    };
    b.innerHTML = `${top}<div class="rp-ihead"><p class="mini">${esc(why)}</p>${k === "file" && !fix && pdfOf(x) ? `<button type="button" class="btn small primary" data-act="rp-show" data-id="${esc(fid)}" data-a="${esc(id)}" data-p="1">${IC.play(14)}Slideshow</button>` : ""}<button type="button" class="btn small${fix ? " primary" : ""}" data-act="rp-fix" data-id="${esc(fid)}" data-k="${esc(k)}" data-a="${esc(id)}" aria-pressed="${fix}">${IC.pin(14)}${fix ? "Done Fixing" : "Fix Times"}${fixLocked(f) ? ` <span class="pro-badge">Pro</span>` : ""}</button></div>
      ${fix ? `<p class="mini rp-fixhint">Play the recording to the moment you want, then tap a ${k === "note" ? "line" : "page"} to set it there.</p>` : ""}
      <ol class="rp-lines${k === "file" && !fix && rows[0] && !rows[0].none ? " rp-slides" : ""}" data-rp-f="${esc(fid)}">${rows.map(row).join("")}</ol>`;
    ft.innerHTML = `${k === "note" ? `<button type="button" class="btn" data-act="rp-open-note" data-id="${esc(id)}">Open Note</button>` : canRead(x) ? `<button type="button" class="btn" data-act="rp-annot" data-id="${esc(fid)}" data-a="${esc(id)}" data-p="1">Open Slides</button>` : `<a class="btn" href="${esc(fileHref(x))}" ${typeof fileAttr === "function" ? fileAttr(x) : ""} target="_blank" rel="noopener noreferrer">Open File</a>`}<span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button>`;
    paint(); thumbs(b);
  }
  /* The slides beside the lecture, to go over them: each with its picture, its part of the lecture, what's marked on it in the
     reader, and notes of the student's own, kept on the slide itself (a comment on its page, so the reader shows them too) */
  const canRead = x => { try { return !!(P() && P().canRead && P().canRead(x)); } catch (e) { return false; } };
  const revOf = x => (x && Array.isArray(x.revs) && x.revs.length ? x.revs[x.revs.length - 1].assetId : "");
  const marksOn = (x, p) => (Array.isArray(x.hl) ? x.hl : []).filter(h => h && h.a === revOf(x) && h.p === p);
  const noteOn = (x, p, lid) => marksOn(x, p).find(h => h.m === "n" && h.lec === lid);
  function slideRow(f, x, r, i){
    const p = i + 1, mine = noteOn(x, p, f.id), marks = marksOn(x, p).filter(h => h !== mine && (h.t || h.cm)).slice(0, 12);
    const MC = {yellow: "#F7D046", green: "#7BD389", blue: "#7DB7F5", pink: "#F59BC6"};
    return `<li class="rp-line page rp-slide${r.t == null ? " untimed" : ""}"${r.t != null ? ` data-rp-t="${Math.round(r.t)}"` : ""}>
      ${pdfOf(x) ? `<button type="button" class="rp-thumb" ${r.t != null ? `data-act="rp-at" data-id="${esc(f.id)}" data-t="${Math.round(r.t)}" aria-label="Play from ${clock(r.t)}: ${esc(r.label)}"` : `data-act="rp-annot" data-id="${esc(f.id)}" data-a="${esc(x.id)}" data-p="${p}" aria-label="Open ${esc(r.label)}"`}><img alt="" data-rp-thumb="${esc(x.id)}" data-p="${p}" decoding="async"></button>` : ""}
      <div class="rp-sbody">
        <div class="rp-shead">${chip(f.id, r.t, r.how, r.label)}<b>${esc(r.label)}</b>${also(f.id, r)}</div>
        ${r.s.trim() ? `<p class="rp-txt mini">${esc(r.s.replace(/\s+/g, " ").trim().slice(0, 200))}</p>` : ""}
        ${marks.length ? `<ul class="rp-marks-on">${marks.map(h => `<li${h.m === "n" ? ` class="cm"` : ""} style="--m:${h.m === "n" ? "#E8B92E" : h.m === "u" ? "#2457C5" : h.m === "s" ? "#C0262D" : MC[h.c] || MC.yellow}">${h.t ? `<q>${esc(String(h.t).slice(0, 160))}</q>` : ""}${h.cm ? `<span>${esc(String(h.cm).slice(0, 300))}</span>` : ""}</li>`).join("")}</ul>` : ""}
        <label class="rp-snote"><span class="sr">Your notes on ${esc(r.label)}</span><textarea class="rp-snote-ta" rows="${mine && mine.cm ? Math.min(6, String(mine.cm).split("\n").length + 1) : 1}" maxlength="2000" data-lec="${esc(f.id)}" data-f="${esc(x.id)}" data-p="${p}" placeholder="Notes on this slide…">${esc(mine ? mine.cm || "" : "")}</textarea></label>
        ${canRead(x) ? `<button type="button" class="link-btn mini rp-annot" data-act="rp-annot" data-id="${esc(f.id)}" data-a="${esc(x.id)}" data-p="${p}">Highlight and Draw on It</button>` : ""}
      </div></li>`;
  }
  // a note on a slide: a comment at the top right corner of its page, kept with the file (the reader shows it there)
  function slideNote(lid, xid, p, text){
    const x = state.files[xid]; if (!x || !revOf(x)) return;
    text = String(text || "").trim().slice(0, 2000);
    const all = Array.isArray(x.hl) ? x.hl.slice() : [], at = all.findIndex(h => h && h.a === revOf(x) && h.p === p && h.m === "n" && h.lec === lid);
    if (at >= 0 && (all[at].cm || "") === text) return;
    if (!text) { if (at < 0) return; all.splice(at, 1); }
    else if (at >= 0) all[at] = Object.assign({}, all[at], {cm: text});
    else { if (all.filter(h => h && h.a === revOf(x)).length >= 400) { toast("This file can hold 400 highlights and comments."); return; }
      all.push({id: uid(), a: revOf(x), p, m: "n", r: [[0.955, 0.012, 0.022, 0.022]], t: "", cm: text, c: "yellow", at: Date.now(), lec: lid}); }
    applyChanges([{kind: "file", id: xid, after: Object.assign(clone(x), {hl: all, updated: Date.now()})}], text ? "Slide note saved" : "Slide note removed", null, {quiet: true});
  }
  const noteT = new WeakMap();
  document.addEventListener("input", e => { const t = e.target; if (!t || !t.classList || !t.classList.contains("rp-snote-ta")) return;
    t.rows = Math.min(8, Math.max(1, t.value.split("\n").length + (t.value ? 1 : 0)));
    clearTimeout(noteT.get(t)); noteT.set(t, setTimeout(() => slideNote(t.dataset.lec, t.dataset.f, Number(t.dataset.p), t.value), 900)); });
  document.addEventListener("change", e => { const t = e.target; if (!t || !t.classList || !t.classList.contains("rp-snote-ta")) return;
    clearTimeout(noteT.get(t)); slideNote(t.dataset.lec, t.dataset.f, Number(t.dataset.p), t.value); });
  // the pictures of the slides, drawn as they come into view
  let thumbIO = null;
  function thumbs(box){
    const imgs = [...box.querySelectorAll("img[data-rp-thumb]:not([src])")]; if (!imgs.length || !P() || !P().pageImage) return;
    const draw = img => { if (img.dataset.busy) return; img.dataset.busy = "1"; P().pageImage(img.dataset.rpThumb, Number(img.dataset.p), 180).then(u => { if (u) img.src = u; else img.closest(".rp-thumb").classList.add("none"); }).catch(() => {}); };
    if (typeof IntersectionObserver !== "function") { imgs.forEach(draw); return; }
    if (thumbIO) thumbIO.disconnect();
    thumbIO = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { thumbIO.unobserve(en.target); draw(en.target); } }), {root: box.closest(".sheet-body") || null, rootMargin: "600px"});
    imgs.forEach(i => thumbIO.observe(i));
  }
  // Highlight and Draw on It: the slides in the reader, at that page, with this lecture's bar (and back to the lecture from there)
  function annotate(lid, xid, p){
    const slideFlush = dlg.querySelector(".rp-snote-ta:focus"); if (slideFlush) slideNote(slideFlush.dataset.lec, slideFlush.dataset.f, Number(slideFlush.dataset.p), slideFlush.value);
    if (!P() || !P().openReader) return;
    RB.lid = lid; RB.back = {lid, fid: xid};
    if (dlg.open) dlg.close();
    setTimeout(() => P().openReader(xid, p), 0);
  }
  function setPin(fid, id, key, ms){
    const cur = state.files[fid]; if (!cur) return;
    const L = Object.assign({}, cur.lec || {}), pins = Object.assign({}, L.pins || {}), mine = R.cleanPins(pins[id]);
    if (ms == null) delete mine[key]; else mine[key] = Math.round(ms);
    if (Object.keys(mine).length) pins[id] = mine; else delete pins[id];
    // at most 40 notes and files keep times set by hand on one lecture
    Object.keys(pins).slice(40).forEach(k => { delete pins[k]; });
    L.pins = pins;
    applyChanges([{kind: "file", id: fid, after: Object.assign(clone(cur), {updated: Date.now(), lec: L})}], ms == null ? "Time cleared" : `Set to ${clock(ms)}`);
  }

  /* ---------- Notes typed while recording ---------- */
  // Which lines are new: a line kept, or being edited in place, keeps its time; a new line gets the time it was started
  function trackLines(prev, text, now){
    prev = Array.isArray(prev) ? prev : [];
    const used = new Set(), close = (a, b) => { if (!a || !b) return !a || !b; let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++; let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++; return p + q >= Math.min(a.length, b.length) * 0.6; };
    return String(text || "").split("\n").map((s, i) => {
      let was = null; const same = prev[i];
      if (same && same.s === s) { was = same; used.add(i); }
      else { const k = prev.findIndex((p, j) => !used.has(j) && p.s === s && s.trim()); if (k >= 0) { was = prev[k]; used.add(k); } else if (same && !used.has(i) && close(same.s.trim(), s.trim())) { was = same; used.add(i); } }
      let t = was ? was.t : null;
      // (now is null once the recording has stopped: a line added then has no moment to play, and doesn't get one if it goes on)
      if (t == null && now != null && s.trim() && !(was && String(was.s).trim())) t = Math.round(now);
      return {s, t: s.trim() ? t : null};
    }).slice(0, 2000);
  }
  function recNotesHtml(REC, review){
    const lines = Array.isArray(REC.typed) ? REC.typed : [];
    if (review && !lines.some(l => l && String(l.s || "").trim())) return "";
    return `<label class="f rp-recnotes"><span class="lh">Your Notes${beta()}<span class="mini"> ${review ? "Saved as a note with the lecture. Each line plays the moment you wrote it." : "Each line remembers when you wrote it, so you can play that moment later."}</span></span>
      <textarea id="rpRecNotes" rows="${review ? 5 : 4}" maxlength="8000" placeholder="Type notes as the lecture goes. A new line for each point." spellcheck="true">${esc(lines.map(l => l.s).join("\n"))}</textarea></label>`;
  }
  function recNotesWire(REC, elapsed, onChange){
    const ta = document.getElementById("rpRecNotes"); if (!ta) return;
    ta.addEventListener("input", () => { REC.typed = trackLines(REC.typed, ta.value, REC.view === "rec" ? elapsed() : null); if (onChange) onChange(); });
  }
  function placeNote(cid){
    const b = cid && noteBoards().find(x => x.courseId === cid), board = b ? b.id : "";
    const on = notesArr().filter(n => !n.archived && (n.board || "") === board), z = notesArr().reduce((m, n) => Math.max(m, n.z || 0), 0) + 1;
    return {board, z, x: 40 + (on.length % 4) * (NOTE_W() + 30), y: 40 + Math.floor(on.length / 4) * 260};
  }
  // The typed notes become a note filed with the lecture, each line keeping when it was written
  // ln: the notes page written while recording (Take Notes, 99-lecture-notes.js): its title, and the page itself kept with the
  // note (doc) to open again. Its paragraphs are the lines.
  function typedNote(REC, fid, cid, ln){
    const lines = (Array.isArray(REC.typed) ? REC.typed : []).filter(l => l && typeof l.s === "string");
    if (!lines.some(l => l.s.trim()) && !(ln && ln.doc)) return null;
    const title = (ln && String(ln.title || "").trim()) || `${REC.title || "Lecture"}: My Notes`, text = [title].concat(lines.map(l => l.s)).join("\n").slice(0, 8000);
    const segs = R.noteSegs(text), k = {};
    // segment line li is lines[li - 1] (the title is line 0)
    segs.forEach(s => { const l = lines[s.li - 1]; if (l && Number.isFinite(l.t)) k[s.key] = Math.round(l.t); });
    const pl = placeNote(cid);
    return normNote(Object.assign({id: uid(), text, color: "blue", x: pl.x, y: pl.y, z: pl.z, rot: 0, courseId: cid || "", board: pl.board, created: Date.now(), rp: {f: fid, k}}, ln && ln.doc ? {doc: String(ln.doc).slice(0, 300000)} : {}));
  }
  // a notes page written without a recording (Lecture Capture, Take Notes): a note like any other, that opens as its page
  function pageNote(cid, S){
    const title = String(S.title || "Notes").trim() || "Notes", text = [title].concat((S.lines || []).map(l => l.s)).join("\n").slice(0, 8000), pl = placeNote(cid);
    return normNote({id: uid(), text, color: "blue", x: pl.x, y: pl.y, z: pl.z, rot: 0, courseId: cid || "", board: pl.board, created: Date.now(), doc: String(S.html || "").slice(0, 300000)});
  }
  // a recording that becomes a class's: its typed notes go with it
  hook("changed", changes => {
    if (!Array.isArray(changes)) return;
    changes.forEach(c => { if (!c || c.kind !== "file" || !c.after || !c.after.cls || c.after.folderId !== "lectures") return;
      const fid = c.id, key = c.after.cls;
      const ns = Object.values(state.notes || {}).filter(n => n && n.rp && n.rp.f === fid && !n.cls);
      if (ns.length) setTimeout(() => { const ch = ns.filter(n => state.notes[n.id] && !state.notes[n.id].cls).map(n => ({kind: "note", id: n.id, after: Object.assign(clone(state.notes[n.id]), {cls: key})})); if (ch.length) applyChanges(ch, ""); }, 0); });
  });

  /* ---------- Hear It on a card ---------- */
  const TC = new Map();
  function cardLecture(c){
    const fr = c && c.from; if (!fr) return null;
    if (fr.k === "lecture") { const f = state.files[fr.id]; return hasAudio(f) ? f : null; }
    if (fr.k === "note") { const n = state.notes[fr.id]; const fid = n && ((n.rp && n.rp.f) || n.lec); const f = fid && state.files[fid]; return hasAudio(f) ? f : null; }
    return null;
  }
  function cardHtml(d, c){
    const f = cardLecture(c); if (!f || !d) return "";
    const t = c.from && Number.isFinite(c.from.t) ? c.from.t : TC.get(c.id);
    return `<div class="rp-hear-row"><button type="button" class="btn small rp-hear" data-act="rp-card" data-deck="${esc(d.id)}" data-id="${esc(c.id)}">${IC.ear(16)}Hear It${beta()}${lockedFor(f) ? ` <span class="pro-badge">Pro</span>` : ""}</button><span class="mini">${esc(f.name)}${t != null ? ` · ${clock(t)}` : ""}</span></div>`;
  }
  async function hearCard(deckId, cardId){
    const d = state.decks[deckId], c = d && (d.cards || []).find(x => x.id === cardId), f = cardLecture(c); if (!f) return;
    if (lockedFor(f)) { proWhy("Hear It is part of Studyboard Pro: hear the 30 seconds of the lecture where a card's answer was taught."); return; }
    let t = Number.isFinite(c.from && c.from.t) ? c.from.t : TC.get(c.id);
    if (t == null) { t = timeOf(f.id, `${c.front || ""} ${c.back || ""}`); if (t != null) TC.set(c.id, t); }
    if (t == null) { toast("Couldn't find where this was said. Playing the lecture from the start."); t = 0; }
    await seek(f.id, t, {clip: 30000, lead: t ? 5000 : 0});
  }

  /* ---------- In the reader: the lecture's audio with the slides ---------- */
  // A file opened in the reader that goes with a recorded lecture gets a bar: once the student plays it, turning to a slide plays
  // what was said about it; with Turn With Lecture on, the lecture plays on and the slides turn as it goes.
  const RB = {fid: "", lid: "", map: null, armed: false, follow: false, auto: null, turnT: 0, page: 0, my: 0};
  const lecturesFor = fid => Object.values(state.files || {}).filter(f => f && !f.archived && hasAudio(f) && items(f).some(x => x.k === "file" && x.id === fid))
    .sort((a, b) => (b.created || 0) - (a.created || 0));
  const rd = () => { try { return P() && P().reader ? P().reader() : null; } catch (e) { return null; } };
  function readerBar(fid){
    RB.fid = ""; RB.map = null; RB.armed = false; RB.auto = null; RB.my++;
    const all = lecturesFor(fid); if (!all.length) return "";
    // on the free plan, only the lectures made with a free capture; the others offer Pro
    const L = all.filter(f => !lockedFor(f));
    if (!L.length) return `<div class="rp-rbar locked" role="group" aria-label="Lecture audio with the slides"><button type="button" class="btn small" data-act="rp-rb-pro">${IC.play(14)}Hear the Lecture With These Slides <span class="pro-badge">Pro</span></button><span class="rp-rb-st mini">${esc(all[0].name)}</span></div>`;
    Object.assign(RB, {fid, lid: L.some(f => f.id === RB.lid) ? RB.lid : L[0].id, page: 0});
    const f = state.files[RB.lid], my = RB.my;
    setTimeout(() => { if (RB.my === my) loadMap(); }, 0);
    return `<div class="rp-rbar" id="rpRBar" role="group" aria-label="Lecture audio with the slides">
      ${L.length > 1 ? `<label class="rp-rb-lec"><span class="sr">Lecture</span><select class="rp-rb-sel" aria-label="Lecture">${L.map(x => `<option value="${esc(x.id)}"${x.id === RB.lid ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>` : `<b class="rp-rb-name">${esc(f.name)}</b>`}
      <button type="button" class="btn small primary rp-rb-play" data-act="rp-rb-slide">${IC.play(14)}Play This Slide</button>
      <button type="button" class="btn small rp-rb-follow" data-act="rp-rb-follow" aria-pressed="${RB.follow}">Turn With Lecture</button>
      ${pdfOf(state.files[fid]) ? `<button type="button" class="btn small rp-rb-show" data-act="rp-show" data-id="${esc(RB.lid)}" data-a="${esc(fid)}">Slideshow</button>` : ""}
      <span class="rp-rb-st mini" aria-live="polite">Matching the slides to the lecture…</span>
      <button type="button" class="link-btn mini rp-rb-set" data-act="rp-rb-set" hidden>Set This Slide Here</button>
      ${RB.back && RB.back.fid === fid && RB.back.lid === RB.lid ? `<button type="button" class="link-btn mini rp-rb-back" data-act="rp-rb-back">‹ Back to the Lecture</button>` : ""}
      ${dockHtml(RB.lid, {compact: true})}
    </div>`;
  }
  async function loadMap(){
    const f = state.files[RB.lid], x = state.files[RB.fid], r = rd(), my = RB.my; if (!f || !x) return;
    try { const m = await slideMap(f, x, r && r.doc ? r.doc.numPages : 0); if (RB.my !== my) return; RB.map = m; } catch (e) { console.warn("replay: slides", e); RB.map = null; }
    status();
    if (RB.map && unsureOf(RB.map).length && !RB.map.aiDone) {
      if (await aiRefine(state.files[RB.lid], state.files[RB.fid], RB.map) && RB.my === my) { RB.map = await slideMap(state.files[RB.lid], state.files[RB.fid], r && r.doc ? r.doc.numPages : 0); status(); }
    }
  }
  const pageNow = () => { const r = rd(); return r && r.fid === RB.fid ? r.cur || 1 : 0; };
  function status(){
    const b = document.getElementById("rpRBar"); if (!b) return;
    const st = b.querySelector(".rp-rb-st"), m = RB.map, n = pageNow(), sl = m && n ? m.slides[n - 1] : null;
    const set = b.querySelector(".rp-rb-set"); if (set) set.hidden = !(PL.fid === RB.lid && PL.url) || fixLocked(state.files[RB.lid]);
    if (!st) return;
    let t = "";
    if (!m) t = "Matching the slides to the lecture…";
    else if (!m.words && m.how === "words") t = "Studyboard can't read the words on these slides. Play the lecture and use Set This Slide Here.";
    else if (m.how === "pins" && (!sl || !sl.spans.length)) t = "This lecture has no transcript to match the slides with. Play it and use Set This Slide Here.";
    else if (!sl || !sl.spans.length) t = `Nothing in the lecture matched slide ${n}.`;
    else { const sp = sl.spans, x = sp[0];
      t = `Slide ${n}: ${sl.how === "est" ? "about " : ""}${clock(x[0])}–${clock(x[1])}${sl.how === "pin" ? " (set by you)" : sl.how === "est" ? " (estimated)" : sl.how === "ai" ? " (placed by Studyboard AI Pro)" : ""}${sp.length > 1 ? `, and again at ${sp.slice(1, 4).map(y => clock(y[0])).join(", ")}` : ""}`; }
    if (m && m.how === "words" && sl && sl.how === "est" && m.trEnd && m.dur - m.trEnd > 45000) t += `. The transcript stops at ${clock(m.trEnd)}: in the lecture, More, Transcribe with AI covers the rest`;
    if (st.textContent !== t) st.textContent = t;
  }
  // the clip for a slide: its span holding the moment playing now, else its first
  function clipFor(n){
    const m = RB.map, sl = m && m.slides[n - 1]; if (!sl || !sl.spans.length) return null;
    const now = PL.fid === RB.lid ? nowOf(RB.lid) : -1;
    return sl.spans.find(sp => sp[0] <= now && now < sp[1]) || sl.spans[0];
  }
  async function playSlide(n, from){
    const sp = clipFor(n); if (!sp) { status(); toast(`Nothing in the lecture matched slide ${n}.`); return; }
    RB.armed = true;
    const at = from != null ? from : sp[0], lead = from != null ? 0 : sp[0] ? 1500 : 0;
    await seek(RB.lid, at, RB.follow ? {lead} : {lead, clip: Math.max(3000, sp[1] - at + lead)});
    status();
  }
  // The reader turned to page n (the student, or Turn With Lecture)
  function readerPage(fid, n){
    if (fid !== RB.fid || !RB.lid) return;
    if (RB.auto && RB.auto.n === n && Date.now() < RB.auto.until) { RB.page = n; status(); return; }
    if (n === RB.page) return;
    RB.page = n; status();
    if (!RB.armed) return;
    // scrolling past pages: play the one it stops on
    clearTimeout(RB.turnT); RB.turnT = setTimeout(() => { if (RB.page === n && pageNow() === n) { const sp = clipFor(n), now = nowOf(RB.lid);
      // already in this slide's part (the lecture turned it, or it's still on it): keep playing
      if (sp && PL.fid === RB.lid && playing(RB.lid) && now >= sp[0] - 2000 && now < sp[1]) return;
      playSlide(n); } }, 450);
  }
  // Turn With Lecture: the slide being talked about is the one shown
  function rbTick(){
    if (!RB.fid || !RB.follow || !RB.map || PL.fid !== RB.lid || !playing(RB.lid)) return;
    const r = rd(); if (!r || r.fid !== RB.fid || !document.getElementById("rpRBar")) return;
    const at = R.slideAt(RB.map.order, nowOf(RB.lid) + 400); if (!at) return;
    const n = at.i + 1; if (n === r.cur || (RB.auto && RB.auto.n === n && Date.now() < RB.auto.until)) return;
    RB.auto = {n, until: Date.now() + 2500}; RB.page = n;
    try { P().readerGo(n); } catch (e) {}
    status();
  }
  function rbSet(){
    const n = pageNow(); if (!n || PL.fid !== RB.lid || !PL.url) { toast("Play the lecture to the moment this slide starts first."); return; }
    const ms = Math.max(0, nowOf(RB.lid) - 500);
    setPin(RB.lid, RB.fid, "p" + n, ms);
    // the lecture keeps this file with it, so the times set show in its Slides too
    const cur = state.files[RB.lid], att = (cur.lec && Array.isArray(cur.lec.att)) ? cur.lec.att : [];
    if (!att.some(a => a && a.k === "file" && a.id === RB.fid)) applyChanges([{kind: "file", id: RB.lid, after: Object.assign(clone(cur), {updated: Date.now(), lec: Object.assign({}, cur.lec || {}, {att: att.concat([{k: "file", id: RB.fid}]).slice(0, 20)})})}], "Slides kept with the lecture", null, {quiet: true});
    RB.map = null; loadMap();
  }
  document.addEventListener("change", e => { const s = e.target; if (!s || !s.matches || !s.matches(".rp-rb-sel")) return;
    RB.lid = s.value; RB.armed = false; const b = document.getElementById("rpRBar"), d = b && b.querySelector(".rp-dock");
    if (d) d.outerHTML = dockHtml(RB.lid, {compact: true}); const sb = b && b.querySelector(".rp-rb-show"); if (sb) sb.dataset.id = RB.lid; RB.map = null; RB.my++; status(); loadMap(); });

  /* ---------- Slideshow: the slides full screen, one at a time, with the lecture playing ---------- */
  // The lecture plays on and the slides turn with it (Turn With Lecture, on to start). Going to another slide (arrows, swipe, a tap
  // at the side, the buttons) takes the lecture there and keeps it playing, so you can skip ahead or go back and still listen.
  const SS = {lid: "", fid: "", n: 1, total: 0, map: null, follow: true, pics: new Map(), my: 0, notes: false, auto: 0};
  const ssOpen = () => { const d = document.getElementById("rpShow"); return d && d.open ? d : null; };
  async function slideshow(lid, fid, n){
    const f = state.files[lid], x = state.files[fid]; if (!f || !x) return;
    if (lockedFor(f)) { proWhy(SLIDES_WHY); return; }
    if (!pdfOf(x) || !P() || !P().pageImage) { toast("The slideshow works with PDF slides."); return; }
    const my = ++SS.my;
    Object.assign(SS, {lid, fid, n: Math.max(1, n || 1), total: 0, map: null, pics: new Map(), auto: 0});
    let d = document.getElementById("rpShow");
    if (!d) { d = document.createElement("dialog"); d.id = "rpShow"; d.className = "rp-show"; d.setAttribute("aria-label", "Slideshow"); document.body.appendChild(d);
      d.addEventListener("close", () => { SS.my++; SS.pics.clear(); try { if (document.fullscreenElement === d) document.exitFullscreen(); } catch (e) {} d.innerHTML = ""; }); }
    d.innerHTML = `<div class="rp-show-top"><b class="rp-show-name">${esc(x.name)}</b><span class="rp-show-n mini" aria-live="polite"></span><span class="spacer"></span>
        <button type="button" class="rp-show-tg" data-act="rp-ss-follow" aria-pressed="${SS.follow}">Turn With Lecture</button>
        <button type="button" class="rp-show-tg" data-act="rp-ss-notes" aria-pressed="${SS.notes}">My Notes</button>
        ${document.fullscreenEnabled ? `<button type="button" class="rp-show-ic" data-act="rp-ss-full" aria-label="Full screen">${SV('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 18)}</button>` : ""}
        <button type="button" class="rp-show-ic" data-act="rp-ss-close" aria-label="Close the slideshow">${SV('<path d="M6 6l12 12M18 6L6 18"/>', 20)}</button></div>
      <div class="rp-show-stage">
        <button type="button" class="rp-show-side prev" data-act="rp-ss-go" data-d="-1" aria-label="Previous slide">${SV('<path d="M15 6l-6 6 6 6"/>', 28)}</button>
        <div class="rp-show-pic"><img alt=""><span class="ai-spin" aria-hidden="true"></span></div>
        <button type="button" class="rp-show-side next" data-act="rp-ss-go" data-d="1" aria-label="Next slide">${SV('<path d="M9 6l6 6-6 6"/>', 28)}</button>
      </div>
      <div class="rp-show-note" hidden></div>
      <div class="rp-show-bot"><span class="rp-show-st mini"></span>${dockHtml(lid, {compact: true})}</div>`;
    if (!d.open) d.showModal();
    wireSwipe(d.querySelector(".rp-show-stage"));
    let total = 0; try { total = await P().pageCount(fid); } catch (e) {}
    if (SS.my !== my) return;
    SS.total = total || 1; SS.n = Math.min(SS.n, SS.total);
    try { SS.map = await slideMap(f, x, SS.total); } catch (e) { SS.map = null; }
    if (SS.my !== my) return;
    ssDraw();
    // the lecture plays from this slide (or keeps playing where it is, if it's already on it)
    const sp = ssSpan(SS.n), now = PL.fid === lid ? nowOf(lid) : -1;
    if (!(playing(lid) && sp && now >= sp[0] - 2000 && now < sp[1])) await seek(lid, sp ? sp[0] : 0, {lead: sp && sp[0] ? 1500 : 0});
    else { PL.clipEnd = 0; }
    ssDraw();
  }
  const ssSpan = n => { const sl = SS.map && SS.map.slides[n - 1]; if (!sl || !sl.spans.length) return null; const now = PL.fid === SS.lid ? nowOf(SS.lid) : -1; return sl.spans.find(sp => sp[0] <= now && now < sp[1]) || sl.spans[0]; };
  function ssPic(n){
    if (SS.pics.has(n)) return SS.pics.get(n);
    const w = Math.min(2200, Math.max(900, Math.round((window.innerWidth || 1200) * 0.9)));
    const p = P().pageImage(SS.fid, n, w).catch(() => "");
    SS.pics.set(n, p);
    // keep a few around: this one and its neighbours
    if (SS.pics.size > 8) [...SS.pics.keys()].filter(k => Math.abs(k - n) > 2).slice(0, SS.pics.size - 8).forEach(k => SS.pics.delete(k));
    return p;
  }
  async function ssDraw(){
    const d = ssOpen(); if (!d) return;
    const n = SS.n, my = SS.my, img = d.querySelector(".rp-show-pic img"), box = d.querySelector(".rp-show-pic");
    const lab = d.querySelector(".rp-show-n"); if (lab) lab.textContent = `Slide ${n} of ${SS.total || "…"}`;
    d.querySelector(".rp-show-side.prev").disabled = n <= 1; d.querySelector(".rp-show-side.next").disabled = !!SS.total && n >= SS.total;
    ssStatus(); ssNote();
    box.classList.add("busy");
    const u = await ssPic(n); if (SS.my !== my || SS.n !== n) return;
    if (u) { img.src = u; img.alt = `Slide ${n}`; } box.classList.remove("busy");
    // the next slide, ready before it's needed
    if (SS.total && n < SS.total) ssPic(n + 1); if (n > 1) ssPic(n - 1);
  }
  function ssStatus(){
    const d = ssOpen(); if (!d) return; const st = d.querySelector(".rp-show-st"); if (!st) return;
    const sl = SS.map && SS.map.slides[SS.n - 1];
    const t = !SS.map ? "" : !sl || !sl.spans.length ? "Nothing in the lecture matched this slide." : `${sl.how === "est" ? "About " : ""}${clock(sl.spans[0][0])}–${clock(sl.spans[0][1])}${sl.spans.length > 1 ? `, and again at ${sl.spans.slice(1, 4).map(y => clock(y[0])).join(", ")}` : ""}`;
    if (st.textContent !== t) st.textContent = t;
  }
  // My Notes: what's written on this slide (the notes box from the lecture's slides), to read or add to while listening
  function ssNote(){
    const d = ssOpen(); if (!d) return; const box = d.querySelector(".rp-show-note"); if (!box) return;
    box.hidden = !SS.notes; if (!SS.notes) return;
    const x = state.files[SS.fid]; if (!x) return;
    const mine = noteOn(x, SS.n, SS.lid), marks = marksOn(x, SS.n).filter(h => h !== mine && (h.t || h.cm)).slice(0, 8);
    const ta = box.querySelector(".rp-snote-ta");
    if (ta && Number(ta.dataset.p) === SS.n && ta === document.activeElement) return;
    box.innerHTML = `${marks.length ? `<ul class="rp-marks-on">${marks.map(h => `<li style="--m:${h.m === "n" ? "#E8B92E" : "#F7D046"}">${h.t ? `<q>${esc(String(h.t).slice(0, 160))}</q>` : ""}${h.cm ? `<span>${esc(String(h.cm).slice(0, 300))}</span>` : ""}</li>`).join("")}</ul>` : ""}
      <label><span class="sr">Your notes on slide ${SS.n}</span><textarea class="rp-snote-ta" rows="2" maxlength="2000" data-lec="${esc(SS.lid)}" data-f="${esc(SS.fid)}" data-p="${SS.n}" placeholder="Notes on this slide…">${esc(mine ? mine.cm || "" : "")}</textarea></label>`;
  }
  // to another slide: by the student (the lecture goes there and plays on), or by the lecture (Turn With Lecture)
  function ssGo(n, byLecture){
    if (!ssOpen()) return;
    n = Math.max(1, Math.min(SS.total || n, n)); if (n === SS.n) return;
    const flush = document.querySelector("#rpShow .rp-snote-ta"); if (flush) slideNote(flush.dataset.lec, flush.dataset.f, Number(flush.dataset.p), flush.value);
    SS.n = n; ssDraw();
    if (byLecture) return;
    SS.auto = Date.now() + 1500;
    const sp = ssSpan(n); if (!sp) return;
    const was = PL.fid === SS.lid && PL.a && !PL.a.paused;
    if (was || PL.fid !== SS.lid) seek(SS.lid, sp[0], {lead: sp[0] ? 1500 : 0});
    else { try { PL.a.currentTime = Math.max(0, sp[0] - 1500) / 1000; } catch (e) {} PL.clipEnd = 0; paint(); }
  }
  function ssTick(){
    if (!ssOpen() || !SS.follow || !SS.map || PL.fid !== SS.lid || !playing(SS.lid) || Date.now() < SS.auto) return;
    const at = R.slideAt(SS.map.order, nowOf(SS.lid) + 400); if (at && at.i + 1 !== SS.n) ssGo(at.i + 1, true);
    ssStatus();
  }
  function wireSwipe(el){
    if (!el) return; let x0 = null, y0 = 0;
    el.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") return; x0 = e.clientX; y0 = e.clientY; });
    el.addEventListener("pointerup", e => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = Date.now(); ssGo(SS.n + (dx < 0 ? 1 : -1)); } });
    el.addEventListener("pointercancel", () => { x0 = null; });
    // a tap on the slide: its left third goes back, the rest goes on
    let swiped = 0;
    el.querySelector(".rp-show-pic").addEventListener("click", e => { if (Date.now() - swiped < 500) return; const b = e.currentTarget.getBoundingClientRect(); ssGo(SS.n + (e.clientX - b.left < b.width / 3 ? -1 : 1)); });
  }
  document.addEventListener("keydown", e => {
    if (!ssOpen()) return; const t = e.target, typing = t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT");
    if (typing) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); ssGo(SS.n + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ssGo(SS.n - 1); }
    else if (e.key === " " && !(t && t.tagName === "BUTTON")) { e.preventDefault(); toggle(SS.lid); }
    else if (e.key === "Home") { e.preventDefault(); ssGo(1); }
    else if (e.key === "End" && SS.total) { e.preventDefault(); ssGo(SS.total); }
  });

  /* ---------- Actions ---------- */
  hook("act", (act, el, id) => {
    switch (act) {
      case "rp-toggle": toggle(id); return true;
      case "rp-skip": skip(id, Number(el.dataset.d) || 0); return true;
      case "rp-rate": cycleRate(); return true;
      case "rp-stop": stopAll(); return true;
      case "rp-at": seek(id, Number(el.dataset.t) || 0, {lead: el.closest(".rp-doc") ? 1500 : 5000}); return true;
      case "rp-card": hearCard(el.dataset.deck, id); return true;
      case "rp-rb-slide": { const n = pageNow(); if (n) playSlide(n); return true; }
      case "rp-rb-follow": RB.follow = !RB.follow; el.setAttribute("aria-pressed", String(RB.follow));
        if (RB.follow) { RB.armed = true; PL.clipEnd = 0; if (PL.fid === RB.lid && playing(RB.lid)) rbTick(); else { const n = pageNow(); if (n) playSlide(n); } }
        return true;
      case "rp-rb-set": if (fixLocked(state.files[RB.lid])) { proWhy(FIX_WHY); return true; } rbSet(); return true;
      case "rp-rb-pro": proWhy(SLIDES_WHY); return true;
      case "rp-show": { const r = rd(); slideshow(id, el.dataset.a, Number(el.dataset.p) || (r && r.fid === el.dataset.a ? r.cur : 1)); return true; }
      case "rp-ss-go": ssGo(SS.n + (Number(el.dataset.d) || 1)); return true;
      case "rp-ss-close": { const d = ssOpen(); if (d) d.close(); return true; }
      case "rp-ss-follow": SS.follow = !SS.follow; el.setAttribute("aria-pressed", String(SS.follow)); if (SS.follow) { SS.auto = 0; ssTick(); } return true;
      case "rp-ss-notes": SS.notes = !SS.notes; el.setAttribute("aria-pressed", String(SS.notes)); ssNote(); return true;
      case "rp-ss-full": { const d = ssOpen(); if (!d) return true; try { if (document.fullscreenElement) document.exitFullscreen(); else d.requestFullscreen(); } catch (e) {} return true; }
      case "rp-annot": annotate(id, el.dataset.a, Number(el.dataset.p) || 1); return true;
      case "rp-rb-back": { const B = RB.back; if (!B || !window.SBLEC || !SBLEC.open) return true; RB.back = null; VIEW.fix = false; SBLEC.open(B.lid, () => drawItem(B.lid, "file", B.fid)); return true; }
      case "rp-item": VIEW.fix = false; if (!dlg.open || !dlg.querySelector(".lec-view")) { if (window.SBLEC && SBLEC.open) SBLEC.open(id, () => drawItem(id, el.dataset.k, el.dataset.a)); } else drawItem(id, el.dataset.k, el.dataset.a); return true;
      case "rp-fix": if (fixLocked(state.files[id])) { proWhy(FIX_WHY); return true; } VIEW.fix = !VIEW.fix; drawItem(id, el.dataset.k, el.dataset.a); return true;
      case "rp-pin": { if (fixLocked(state.files[id])) { proWhy(FIX_WHY); return true; }
        if (PL.fid !== id || !PL.url) { toast("Play the recording to the moment you want first."); toggle(id); return true; }
        setPin(id, el.dataset.a, el.dataset.key, nowOf(id) + 1000); drawItem(id, el.dataset.k, el.dataset.a); return true; }
      case "rp-unpin": { if (fixLocked(state.files[id])) { proWhy(FIX_WHY); return true; } const k = state.notes[el.dataset.a] ? "note" : "file"; setPin(id, el.dataset.a, el.dataset.key, null); drawItem(id, k, el.dataset.a); return true; }
      case "rp-open-note": { if (!state.notes[id]) return true; if (dlg.open) dlg.close(); if (P() && P().openLink) P().openLink({kind: "note", id}, 0); else { ui.tab = "notes"; render(); } return true; }
    }
    return false;
  });
  // the "Set to" buttons follow the player
  setInterval(() => { if (!VIEW.fix || !PL.url) return; document.querySelectorAll(".rp-set .rp-now").forEach(b => { b.textContent = clock(nowOf(PL.fid)); }); }, 500);

  SBREPLAY = window.SBREPLAY = {
    anchors: (text, pieces, live) => { try { return R.anchorsFor(text, pieces, {live: !!live}); } catch (e) { return []; } },
    typedNote, pageNote, recNotesHtml, recNotesWire, trackLines, dockHtml, mainHtml, rowBtn, extraItems, docHtml, drawItem, cardHtml, hasAudio,
    readerBar, readerPage, slideMap, cleanAt: R.cleanAt,
    prime: fid => { const f = state.files[fid]; if (hasAudio(f) && PL.fid !== fid && !PL.loading && !(PL.a && !PL.a.paused)) load(fid); },
    timeOf, seek, paint, stop: stopAll, state: () => ({fid: PL.fid, playing: playing(PL.fid), now: nowOf(PL.fid), clipEnd: PL.clipEnd})
  };
})();
