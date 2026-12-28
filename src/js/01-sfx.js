/* ===== module: 01-sfx.js ===== */
/* Sound effects for rewarding moments: coins counting up, chests opening, the prize wheel, buying and unlocking accessories, holiday
   presents, a quiz, Learn or Match answer right (and, softly, wrong), a daily goal reached, Bucks bought, a passed or perfect quiz, a good flashcard session, a presentation on time or mastered, a streak milestone and
   the credits for a finished task. They are real recordings (coins, a lockbox and a creaking lid, wrapping paper, sleigh bells, a music box, a
   metallophone, a glockenspiel, a shop's counter bell), cut, tuned and mixed into short files in sounds/ (all public domain, CC0:
   sounds/CREDITS.md says where each came from, and tools/make-sounds.py rebuilds them). They load once, a few seconds after the app
   opens, and are kept for offline use. The prize wheel's whoosh and ticks are still made here with Web Audio, and the Web Audio
   versions of the others stand in when a recording can't be loaded (offline before it was ever saved).
   SFX.play(name, opts) plays one now; SFX.render(name, opts) makes it as a WAV (for previews). Off in Settings (Sound Effects), and
   never while the app is in the background. SFX.load(file) and SFX.buffer(file) also give the Focus timer its alarm recordings.
   Places that call it: 98-0study-credits.js (rewards, chests, the wheel, the readiness chime), 98-companion.js (buying, reveals,
   presents), 99-review-streaks.js (milestones), 97-learn.js (a good session), 01-focus.js (alarms) */
const SFX = (() => {
  const KEY = "studyboard:sfx";
  const on = () => { try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; } };
  // the volume slider (Settings, Appearance): 0 to 1 on this device, 0.6 by default (a little above the middle); the middle is the
  // level set below, and the top is twice that
  const VKEY = "studyboard:sfxvol";
  const DEF = 0.6;
  const level = () => { try { const r = localStorage.getItem(VKEY), v = Number(r); return r != null && r !== "" && isFinite(v) ? Math.max(0, Math.min(1, v)) : DEF; } catch (e) { return DEF; } };
  const gainOf = () => level() * 2;
  let masterG = null;
  let AC = null, bus = null, lastAt = {};
  // overall level (the Web Audio ones: the wheel's whoosh and ticks, and stand-ins): about 17 dB under the first level (1.7), like the recordings
  const VOL = 0.24;

  // ---- building blocks: each draws into (ctx, out) starting at time t ----
  const env = (ctx, g, t, a, peak, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(ctx, out, t, f, dur, o){
    o = o || {}; const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.detune) osc.detune.setValueAtTime(o.detune, t);
    env(ctx, g, t, o.a || 0.005, (o.gain || 0.2), dur);
    let node = osc; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = o.lp; osc.connect(fl); node = fl; }
    node.connect(g); g.connect(out); osc.start(t); osc.stop(t + dur + 0.05);
  }
  // a bell or coin: a few inharmonic partials that fade at different rates
  function bell(ctx, out, t, f, dur, gain){ [[1, 1], [2.76, .45], [5.4, .22], [8.9, .1]].forEach(([m, a], k) => tone(ctx, out, t, f * m, dur / (1 + k * 0.7), {gain: gain * a, a: 0.002})); }
  let NOISE = null;
  function noiseBuf(ctx){ if (NOISE && NOISE.sampleRate === ctx.sampleRate) return NOISE; const n = ctx.sampleRate * 1.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let s = 12345; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff) - 1; } return (NOISE = b); }
  function noise(ctx, out, t, dur, o){
    o = o || {}; const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf(ctx); f.type = o.type || "bandpass"; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); f.Q.value = o.q || 1;
    env(ctx, g, t, o.a || 0.01, o.gain || 0.15, dur);
    src.connect(f); f.connect(g); g.connect(out); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12);  // a MIDI note
  const arp = (ctx, out, t, notes, step, o) => notes.forEach((n, i) => { tone(ctx, out, t + i * step, N(n), (o && o.dur) || 0.5, Object.assign({type: "triangle", gain: 0.16}, o)); tone(ctx, out, t + i * step, N(n + 12), ((o && o.dur) || 0.5) * 0.6, {gain: 0.05}); });
  const chord = (ctx, out, t, notes, dur, gain) => notes.forEach((n, i) => { tone(ctx, out, t, N(n), dur, {type: "triangle", gain: gain || 0.09, a: 0.02, detune: (i % 2 ? 4 : -4)}); tone(ctx, out, t, N(n), dur, {type: "sawtooth", gain: (gain || 0.09) * 0.25, a: 0.03, lp: 1800}); });
  // a clean chime: in-tune partials (1, 2, 3) that fade at different rates; softer than bell()
  function chime(ctx, out, t, f, dur, gain){ [[1, 1], [2, .32], [3, .12]].forEach(([m, a], k) => tone(ctx, out, t, f * m, dur / (1 + k * 0.8), {gain: gain * a, a: 0.003})); tone(ctx, out, t, f * 1.003, dur, {gain: gain * .35, a: 0.003}); }
  const BUY_STYLE = "sparkle";
  const sparkle = (ctx, out, t, n, gain) => { const P = [84, 86, 88, 91, 93, 96, 98, 100, 103]; for (let i = 0; i < n; i++) bell(ctx, out, t + i * 0.055, N(P[i % P.length]), 0.35, (gain || 0.06) * (1 - i / (n * 1.6))); };
  const RANK = {common: 0, uncommon: 1, rare: 2, exotic: 3, legendary: 4, mythic: 5};

  // ---- the sounds: each returns how long it lasts ----
  const S = {
    // one coin landing in the pile (played many times while credits count up; o.i varies the pitch a little)
    coin: (c, o, t, x) => { const k = [0, 2, 4, 7, 9][(x.i || 0) % 5]; bell(c, o, t, N(93 + k), 0.18, 0.09); return 0.2; },
    // the total lands: a bright two-note ding
    coinLand: (c, o, t) => { bell(c, o, t, N(95), 0.5, 0.08); bell(c, o, t + 0.09, N(100), 0.8, 0.1); return 0.9; },
    // a reward screen opens: a short stinger, 1 (nice), 2 (passed, on time, a good session), 3 (perfect, mastered)
    reward: (c, o, t, x) => { const lv = x.level || 1;
      if (lv >= 3) { arp(c, o, t, [60, 64, 67, 72, 76], 0.07, {dur: 0.4}); chord(c, o, t + 0.36, [60, 64, 67, 72], 1.2, 0.08); sparkle(c, o, t + 0.4, 8, 0.05); return 1.6; }
      if (lv === 2) { arp(c, o, t, [67, 71, 74, 79], 0.075, {dur: 0.45}); chord(c, o, t + 0.3, [67, 71, 74], 0.8, 0.06); return 1.1; }
      arp(c, o, t, [72, 76, 79], 0.07, {dur: 0.35, gain: 0.12}); return 0.6; },
    // a chest opening: a wooden thunk, the lid's whoosh, then a sparkle that grows with its rarity
    chest: (c, o, t, x) => { const r = RANK[x.rarity] || 0;
      tone(c, o, t, 140, 0.18, {to: 70, gain: 0.3}); noise(c, o, t, 0.12, {type: "lowpass", f: 500, gain: 0.18});
      noise(c, o, t + 0.06, 0.35, {f: 700, to: 4200, q: 0.8, gain: 0.07});
      arp(c, o, t + 0.2, [72, 76, 79, 84, 88, 91].slice(0, 3 + r), 0.06, {dur: 0.4, gain: 0.11});
      if (r >= 2) sparkle(c, o, t + 0.35, 4 + r * 2, 0.05); if (r >= 4) chord(c, o, t + 0.55, [60, 67, 72, 76], 1.4, 0.06);
      return 0.9 + r * 0.25; },
    // the wheel starts: a rising whoosh
    whoosh: (c, o, t) => { noise(c, o, t, 0.5, {f: 400, to: 2600, q: 0.7, gain: 0.2, a: 0.12}); return 0.6; },
    // the pointer passing a slice
    tick: (c, o, t) => { noise(c, o, t, 0.025, {type: "highpass", f: 2500, gain: 0.16, a: 0.001}); tone(c, o, t, 1900, 0.03, {gain: 0.05, a: 0.001}); return 0.05; },
    // the wheel stops: coins (x.coins) or an accessory (x.rarity)
    win: (c, o, t, x) => { if (x.coins) { S.coinLand(c, o, t); for (let i = 0; i < 6; i++) S.coin(c, o, t + 0.15 + i * 0.06, {i}); return 1; }
      const r = RANK[x.rarity] || 0; S.reward(c, o, t, {level: r >= 3 ? 3 : 2}); if (r >= 2) sparkle(c, o, t + 0.5, 3 + r * 2, 0.05); return 1.7; },
    // buying an accessory: a cash register's ka-ching
    // buying an accessory. Three takes (x.v): "register" a clean cha-ching, "sparkle" a happy rising purchase jingle, "pouch" coins
    // poured into a pouch then a confirming ding. Bells here use in-tune partials (no clanky overtones) and sit an octave lower
    buy: (c, o, t, x) => { const v = x.v || BUY_STYLE;
      if (v === "register") {
        noise(c, o, t, 0.03, {f: 3800, q: 2, gain: 0.12, a: 0.001}); noise(c, o, t + 0.05, 0.035, {f: 3000, q: 2, gain: 0.1, a: 0.001});
        chime(c, o, t + 0.1, N(88), 1.1, 0.16); chime(c, o, t + 0.1, N(95), 0.9, 0.08);
        [0, 1, 2].forEach(i => S.coin(c, o, t + 0.32 + i * 0.07, {i: i + 1})); return 1.3; }
      if (v === "pouch") {
        for (let i = 0; i < 7; i++) bell(c, o, t + i * 0.045 + (i % 2) * 0.012, N(91 - i), 0.16, 0.06);
        tone(c, o, t + 0.34, 180, 0.12, {to: 110, gain: 0.12, lp: 600}); noise(c, o, t + 0.34, 0.08, {type: "lowpass", f: 700, gain: 0.08});
        chime(c, o, t + 0.45, N(84), 0.9, 0.13); chime(c, o, t + 0.53, N(88), 1.0, 0.11); return 1.5; }
      // sparkle: coins, then a bright major arpeggio that lands on a soft chord
      [0, 1, 2].forEach(i => S.coin(c, o, t + i * 0.05, {i: i + 2}));
      [76, 80, 83, 88].forEach((n, i) => { chime(c, o, t + 0.12 + i * 0.075, N(n), 0.55, 0.11); });
      chord(c, o, t + 0.42, [64, 68, 71, 76], 0.9, 0.05); sparkle(c, o, t + 0.45, 4, 0.035); return 1.4; },
    // a new accessory: a magical rise, more sparkle the rarer it is
    reveal: (c, o, t, x) => { const r = RANK[x.rarity] || 0;
      tone(c, o, t, 500, 0.6, {to: 1600, glide: 0.5, type: "sine", gain: 0.06, a: 0.1}); arp(c, o, t + 0.15, [72, 79, 84, 88, 91].slice(0, 3 + Math.min(2, r)), 0.08, {dur: 0.5, gain: 0.1});
      sparkle(c, o, t + 0.45, 3 + r * 2, 0.05); if (r >= 3) chord(c, o, t + 0.6, [65, 69, 72, 77], 1.3, 0.055); return 1.4 + r * 0.15; },
    // a holiday present appears: a few soft sleigh bells
    present: (c, o, t) => { for (let i = 0; i < 8; i++) bell(c, o, t + i * 0.07 + (i % 2) * 0.02, N(98 + (i % 3) * 2), 0.18, 0.07); return 0.8; },
    // a present opened: paper tearing, then ta-da
    unwrap: (c, o, t) => { for (let i = 0; i < 7; i++) noise(c, o, t + i * 0.035, 0.06, {f: 1800 + i * 400, q: 1.5, gain: 0.1, a: 0.003}); arp(c, o, t + 0.3, [67, 72, 76], 0.06, {dur: 0.3}); chord(c, o, t + 0.5, [67, 72, 76, 79], 1.1, 0.075); return 1.6; },
    // a quiz question right (stand-in for the recording): two quick rising bell notes
    correct: (c, o, t) => { chime(c, o, t, N(84), 0.45, 0.12); chime(c, o, t + 0.075, N(91), 0.6, 0.12); return 0.7; },
    // one wrong (stand-in): two low soft notes stepping down
    wrong: (c, o, t) => { tone(c, o, t, N(69), 0.25, {type: "triangle", gain: 0.06, lp: 1500}); tone(c, o, t + 0.085, N(65), 0.35, {type: "triangle", gain: 0.06, lp: 1300}); return 0.5; },
    // a study-streak milestone: a warm rising chord
    streak: (c, o, t) => { arp(c, o, t, [65, 69, 72, 76], 0.09, {dur: 0.7, gain: 0.11}); chord(c, o, t + 0.36, [65, 69, 72, 76], 1.4, 0.06); return 1.8; }
  };

  // In the iPhone app a running sound system makes iOS show the app as playing audio (a speaker in the Dynamic Island that
  // squeezes the Focus timer out of it), so there it's put to sleep after a few quiet seconds; the next sound wakes it (play()
  // waits for that). Elsewhere it stays on, so sounds are never held up.
  let sleepT = 0;
  const iosApp = () => { try { const C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform && C.getPlatform() === "ios"); } catch (e) { return false; } };
  function nap(){ if (!iosApp()) return; clearTimeout(sleepT); sleepT = setTimeout(() => { try { if (AC && AC.state === "running") AC.suspend().catch(() => {}); } catch (e) {} }, 6000); }
  function ctx(){
    try {
      if (AC && AC.state === "closed") AC = null;
      if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); bus = null; }
      if (AC.state !== "running") AC.resume().catch(() => {});
      nap();
      return AC;
    } catch (e) { return null; }
  }
  // The sound system woken (a promise of a running one, or null). iOS can leave it stuck, "interrupted" or suspended for good,
  // after a phone call, Siri, another app's sound or the app being in the background, and then nothing would play again until
  // the app was restarted: if it hasn't started within 0.4 s it's closed and a new one is made (the recordings stay loaded,
  // they belong to no one sound system)
  function wake(c){
    if (!c) return Promise.resolve(null);
    if (c.state === "running") return Promise.resolve(c);
    return new Promise(res => {
      let done = false; const fin = x => { if (!done) { done = true; res(x); } };
      try { c.resume().then(() => { if (c.state === "running") fin(c); }, () => {}); } catch (e) {}
      setTimeout(() => {
        if (done) return; if (c.state === "running") return fin(c);
        try { if (AC === c) { AC = null; bus = null; sbus = null; const q = c.close(); if (q && q.catch) q.catch(() => {}); } } catch (e) {}
        const n = ctx(); if (!n) return fin(null);
        if (n.state === "running") return fin(n);
        try { n.resume().then(() => fin(n.state === "running" ? n : null), () => fin(null)); } catch (e) { fin(null); }
        setTimeout(() => fin(n.state === "running" ? n : null), 700);
      }, 400);
    });
  }
  // In the iPhone app the sounds are played by the app itself (StudyboardSounds in MainViewController.swift): iOS mutes a page's
  // sound while the phone is on silent, and most students keep it there, so they were never heard. The app's own play on silent
  // too, over any music. Recordings go by name (the app has sounds/ too); a sound made here (the wheel's ticks, stand-ins) is
  // made once as a WAV and sent once, then played by its key.
  let natReg = null; const natSent = new Set(), natMaking = new Map();
  // Not while the microphone is recording (Record This Class, a presentation: window.SBMIC): the app's player moves iOS's
  // audio to playback, which takes the microphone away mid-recording. The page plays the sound instead.
  // hold(stream): a recording's microphone stream; it counts while any of its tracks is live, so nothing needs letting go
  window.SBMIC = window.SBMIC || {s: new Set(), hold(st){ if (st) this.s.add(st); }, live(){ for (const st of this.s) { try { if (st.getAudioTracks().some(t => t.readyState === "live")) return true; } catch (e) {} this.s.delete(st); } return false; }};
  function nat(){
    try {
      if (window.SBMIC.live()) return null;
      const C = window.Capacitor; if (!iosApp() || !C || (C.isPluginAvailable && !C.isPluginAvailable("StudyboardSounds"))) return null;
      if (C.Plugins && C.Plugins.StudyboardSounds) return C.Plugins.StudyboardSounds;
      if (!natReg && typeof C.registerPlugin === "function") natReg = C.registerPlugin("StudyboardSounds");
      return natReg;
    } catch (e) { return null; }
  }
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(blob); });
  // the recordings' level here matches the page's (sampleBus): about 17 dB under full, times the slider
  const natGain = g => Math.max(0, Math.min(1, 0.125 * gainOf() * (g == null ? 1 : g)));
  function natSend(P, parts){ try { const q = P.play({parts}); if (q && q.then) return q.then(r => r || {}, () => ({})); } catch (e) {} return Promise.resolve({}); }
  // a sound made here: its WAV (made once), sent the first time, then only its key
  // (prime: sent to be kept, not played, ahead of when it's needed)
  function natMade(P, name, o, prime){
    const key = name + ":" + JSON.stringify(Object.assign({}, o, {gap: undefined})).slice(0, 120);
    const send = wav => natSend(P, [Object.assign({key}, wav ? {wav} : null, prime ? {prime: true} : null)]).then(r => { if (r.missing && r.missing.length && !wav) { natSent.delete(key); return natMade(P, name, o, prime); } return r; });
    if (natSent.has(key)) return prime ? Promise.resolve({}) : send(null);
    // (one already being made: this one is left out rather than played late, as the wheel's ticks would be)
    if (natMaking.has(key)) return Promise.resolve({});
    natMaking.set(key, render(name, o).then(bl => bl ? b64(bl) : null).catch(() => null));
    return natMaking.get(key).then(wav => { natMaking.delete(key); if (!wav) return {}; natSent.add(key); return send(wav); });
  }
  function natPlay(P, name, o){
    const parts = REC[name] ? REC[name](o) : null;
    if (!parts) { natMade(P, name, o); return true; }
    natSend(P, parts.map(p => ({file: p[0], delay: p[1] || 0, gain: natGain(p[2]), rate: p[3] || 1, pan: p[4] || 0}))).then(r => {
      // a recording the app doesn't have: the Web Audio version, made here
      if (r && r.played === 0 && S[name]) natMade(P, name, o);
    });
    return true;
  }
  // one gentle compressor and a short room reverb shared by every sound
  function chain(c){
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    const master = c.createGain(); master.gain.value = VOL * gainOf(); masterG = master;
    const wet = c.createGain(); wet.gain.value = 0.16; const conv = c.createConvolver(); const n = Math.round(c.sampleRate * 0.9), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let s = 777 + ch; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = ((s / 0x3fffffff) - 1) * Math.pow(1 - i / n, 3); } }
    conv.buffer = ir; const inp = c.createGain();
    inp.connect(comp); inp.connect(conv); conv.connect(wet); wet.connect(comp); comp.connect(master); master.connect(c.destination);
    return inp;
  }
  /* ---- the recordings (sounds/*.mp3) ---- */
  const DIR = "sounds/", BUF = new Map(), LOADING = new Map();
  let DEC = null;
  // decoded with an offline context: it needs no sound output, so loading never wakes the device's audio
  const decoder = () => { if (DEC) return DEC; try { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; DEC = C ? new C(1, 1, 44100) : null; } catch (e) { DEC = null; } return DEC; };
  // A sound from a pack: the theme's own one is in the theme's pack (here whenever the theme is), the event sounds in the "sfx"
  // pack, asked for the same way the theme was (the account's own, or alongside a preview, which the server doesn't count again)
  async function packFile(name){
    const P = window.SBPACKS;
    let ab = P.file(name);
    if (!ab && /^ev\//.test(name)) {
      const r = P.rec(document.documentElement.dataset.skin || "");
      if (r) { if (r.kind === "preview") await P.preview("sfx"); else await P.want("sfx"); }
      ab = P.file(name);
    }
    if (!ab) throw new Error("sfx: no pack for " + name);
    return ab;
  }
  function load(file){
    if (BUF.has(file)) return Promise.resolve(BUF.get(file));
    if (LOADING.has(file)) return LOADING.get(file);
    // (a page opened straight from a file can't fetch anything: the Web Audio versions play there instead, with no errors)
    const d = decoder(); if (!d || typeof fetch !== "function" || location.protocol === "file:") return Promise.resolve(null);
    // a Pro theme's own sound and its animation's event sounds come in packs (20-packs.js, THEME-PACKS.md), not from sounds/
    const packed = /^(theme|ev)\//.test(file);
    if (packed && !window.SBPACKS) return Promise.resolve(null);
    const p = (packed ? packFile(file + ".mp3") : fetch(DIR + file + ".mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error("sfx " + r.status))))
      .then(ab => new Promise((res, rej) => { const q = d.decodeAudioData(ab, res, rej); if (q && typeof q.then === "function") q.then(res, rej); }))
      .then(b => { BUF.set(file, b); LOADING.delete(file); return b; }, () => { LOADING.delete(file); return null; });
    LOADING.set(file, p); return p;
  }
  const RARE = ["common", "uncommon", "rare", "exotic", "legendary"];
  // (there are chest recordings up to Legendary; anything rarer, like Mythical, gets the Legendary one)
  const rarity = x => RANK[x.rarity] == null ? "common" : RANK[x.rarity] > 4 ? "legendary" : x.rarity;
  // reveals have three sizes: Common and Uncommon, Rare, Epic and up (Legendary, Mythical)
  const tier = x => { const r = RANK[x.rarity] || 0; return r >= 3 ? 3 : r >= 2 ? 2 : 1; };
  // what each sound plays: [file, delay (s), gain, playback rate]
  const REC = {
    // eight different coins, each a little detuned, so a run of them never sounds like one sample repeating
    coin: x => { const i = Math.abs(Math.round(x.i || 0)); return [["coin" + (1 + (i * 5 + (lastCoin = (lastCoin + 3) % 8)) % 8), 0, 1, 1 + ((i * 7) % 5 - 2) * 0.018]]; },
    coinLand: () => [["coinLand"]],
    reward: x => [["reward" + Math.max(1, Math.min(3, Math.round(x.level || 1)))]],
    chest: x => [["chest-" + rarity(x)]],
    win: x => x.coins ? [["coinLand", 0], ["coin2", 0.14, 0.8], ["coin5", 0.21, 0.75, 1.03], ["coin7", 0.29, 0.7], ["coin3", 0.38, 0.6, 1.05]] : [["reveal" + tier(x)]],
    buy: () => [["buy"]],
    reveal: x => [["reveal" + tier(x)]],
    present: () => [["present"]],
    unwrap: () => [["unwrap"]],
    streak: () => [["streak"]],
    // a quiz question right: two quick rising kalimba notes
    correct: () => [["correct"]],
    // one wrong (a quiz, Learn or Match): two low, muted notes stepping down, quieter than a right one
    wrong: () => [["wrong"]],
    // a task done on a plain theme: each firework's rocket going up and its burst (two and three versions, a little detuned, so a
    // show of them never repeats one sample) and the confetti of a card dragged to Done
    fwLaunch: x => { const i = Math.abs(Math.round(x.i || 0)); return [["fw-launch" + (1 + i % 2), 0, 1, 1 + (i % 5 - 2) * 0.03]]; },
    fwPop: x => { const i = Math.abs(Math.round(x.i || 0)); return [["fw-pop" + (1 + i % 3), 0, 1, 1 + ((i * 3) % 5 - 2) * 0.025]]; },
    confetti: () => [["confetti"]],
    // a task done on a theme with its own animation: that theme's sound (sounds/theme/<id>.mp3, made to match it)
    theme: x => [["theme/" + x.id]],
    // the companion, played with: a tap (four notes of one chord, taken in turn), five taps (hearts), picked up, set down
    compTap: () => [["comp-tap" + (1 + (lastTap = (lastTap + 1 + Math.floor(Math.random() * 2)) % 4)), 0, 1, 1 + (Math.random() - 0.5) * 0.02]],
    compLoved: () => [["comp-loved"]],
    compLift: () => [["comp-lift"]],
    compDrop: () => [["comp-drop"]],
    // thrown, bumping a wall or the top of the screen: the same thud, lighter and a little higher, as hard as the hit and heard on
    // its side ({v: how hard, 0-1; x: where across the screen, 0-1})
    compBump: x => [["comp-drop", 0, Math.max(0.3, Math.min(0.85, x.v == null ? 0.6 : x.v)), 1.18 + (Math.random() - 0.5) * 0.06, isFinite(x.x) ? (x.x - 0.5) * 1.2 : 0]],
    // one event in a theme's animation (a kernel popping, a ball bouncing, a firework bursting), played on the frame it happens:
    // {n: its sound, i: which take (they come in a few), v: how hard (0-1), x: where across the screen (0-1)}
    ev: x => { const k = EVN[x.n] || 1, i = Math.abs(Math.round(x.i || 0)) % k;
      return [["ev/" + x.n + (k > 1 ? i + 1 : ""), 0, x.v == null ? 1 : Math.max(0.15, Math.min(1, x.v)), x.r || 1 + ((Math.abs(Math.round(x.i || 0)) * 7) % 5 - 2) * (x.det == null ? 0.02 : x.det), isFinite(x.x) ? (x.x - 0.5) * 1.2 : 0]]; }
  };
  // the themes that have their own completion sound (the rest get the confetti one)
  const THEMES = ("winter xmas spring summer autumn thanksgiving canada ocean sakura japan forest galaxy arctic lemonade mint lunarnewyear cafe sunset " +
    "bokeh neon candy arcade gaming music reading baking photography valentines ramadan holi stpatricks easter july4 newyear midautumn halloween " +
    "diadelosmuertos mexico brazil diwali koi jelly aquarium marinebio biology bamboo lavenderfields greenhouse rainforest nursing compsci engineering " +
    "education justice chem sketchcity volcano geology film culinary pottery campfire nighttrain hanukkah morocco egypt italy greece cityofgold dragonpeak atlantis").split(" ");
  const hasTheme = id => THEMES.indexOf(id) >= 0;
  // the event sounds (sounds/ev/) and how many takes of each
  const EVN = {acorn: 3, ball: 2, bats: 1, bee: 2, beep: 1, blip: 4, bloom: 5, bloop: 3, buzz: 2, candle: 1, chalk: 3, chip: 2, chuff: 3, clink: 3, clunk: 1, coins: 2, crack: 1, crackle: 4, crystal: 3, dip: 1, dough: 1, drip: 1, drop: 3, erupt: 1, flap: 3, ghost: 1, gull: 2, gust: 1, jingle: 1, lamp: 3, lantern: 3, lights: 1, note: 5, page: 3, paper: 2, peep: 2, peg: 3, pencil: 3, pin: 2, plop: 3, poof: 3, popcorn: 2, ring: 2, rumble: 3, shutter: 1, splash: 1, stamp: 1, swoosh: 3, tap: 2, toss: 1, whoomp: 1};
  // a theme's event sounds, loaded while it's worn so each plays on its frame
  const loadEvents = names => { if (!on()) return; (names || []).forEach(n => { const k = EVN[n] || 1; for (let i = 1; i <= k; i++) load("ev/" + n + (k > 1 ? i : "")); }); };
  // only the theme being worn is loaded (when the app warms its sounds and whenever the theme changes), so it's ready the moment
  // a task is done
  const skin = () => document.documentElement.dataset.skin || "";
  const loadTheme = () => { const id = skin(); if (hasTheme(id) && on()) load("theme/" + id); };
  let lastCoin = 0, lastTap = 0;
  const FILES = ["coin1", "coin2", "coin3", "coin4", "coin5", "coin6", "coin7", "coin8", "coinLand", "correct", "wrong", "reward1", "reward2", "reward3", "buy", "present", "unwrap", "streak",
    "reveal1", "reveal2", "reveal3", "ready", "fw-launch1", "fw-launch2", "fw-pop1", "fw-pop2", "fw-pop3", "confetti", "comp-tap1", "comp-tap2", "comp-tap3", "comp-tap4", "comp-loved", "comp-lift", "comp-drop"].concat(RARE.map(r => "chest-" + r));
  let warmed = false;
  const warm = () => { if (warmed) return; warmed = true; loadTheme(); FILES.forEach((f, i) => setTimeout(() => load(f), i * 40)); };
  try { new MutationObserver(() => { if (warmed) loadTheme(); }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-skin"]}); } catch (e) {}
  // the recordings come in a few seconds after the app opens (and are kept offline from then on); tests load them only when used
  try {
    if (!window.__SB_TEST) {
      const go = () => { if (on()) (window.requestIdleCallback || (f => setTimeout(f, 1)))(warm, {timeout: 6000}); };
      if (document.readyState === "complete") setTimeout(go, 3500); else window.addEventListener("load", () => setTimeout(go, 3500), {once: true});
    }
  } catch (e) {}
  // the recordings' own path: a soft safety limiter only (they're already mixed and levelled)
  let sbus = null;
  function sampleBus(c){
    if (sbus && sbus.context === c) return sbus;
    // the recordings' level: about 17 dB under the first level (0.9) so rewards sit softly under whatever the student is listening to
    // (the Focus timer's alarms don't go through here and stay as loud as they were)
    const g = c.createGain(); g.gain.value = 0.125 * gainOf();
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
    g.connect(lim); lim.connect(c.destination); return (sbus = g);
  }
  function voice(c, out, p, t){
    const src = c.createBufferSource(); src.buffer = BUF.get(p[0]); if (p[3]) src.playbackRate.value = p[3];
    let node = src; if (p[2] != null && p[2] !== 1) { const g = c.createGain(); g.gain.value = p[2]; src.connect(g); node = g; }
    // placed left or right (an animation's event heard where it happens on screen)
    if (p[4] && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, p[4])); node.connect(pn); node = pn; }
    node.connect(out); src.start(t + (p[1] || 0));
  }
  function synth(c, name, o){ if (!S[name]) return false; if (!bus || bus.context !== c) bus = chain(c); S[name](c, bus, c.currentTime + 0.02, o); return true; }
  // (repeats of one sound are spaced: a burst of coins can't pile up into noise)
  const GAP = {coin: 0.045, tick: 0.03, correct: 0.3, wrong: 0.3, fwLaunch: 0.09, fwPop: 0.07, ev: 0.04, compTap: 0.3, compLoved: 1.5, compLift: 0.4, compDrop: 0.4, compBump: 0.12};
  function play(name, opts){
    try {
      if (!(S[name] || REC[name]) || !on() || document.hidden || !level()) return false;
      const key = name === "ev" && opts ? "ev:" + opts.n : name;
      const now = performance.now() / 1000, gap = opts && opts.gap != null ? opts.gap : GAP[name] == null ? 0.12 : GAP[name];
      if (lastAt[key] && now - lastAt[key] < gap) return false; lastAt[key] = now;
      if (window.__SB_TEST) { const tag = opts && (opts.rarity || opts.level || opts.id || opts.n || (opts.coins && "coins")); (window.__sfxLog = window.__sfxLog || []).push(name + (tag ? ":" + tag : "")); }
      const P = nat(); if (P) return natPlay(P, name, opts || {});
      // The very first sound starts the sound system, which can take a slow computer a tenth of a second: what was just clicked is
      // drawn first (Chrome and Edge; Safari only lets a sound start in the click itself)
      if (!AC && LATER) { requestAnimationFrame(() => setTimeout(() => { try { playOn(name, opts); } catch (e) {} }, 0)); return true; }
      return playOn(name, opts);
    } catch (e) { return false; }
  }
  const LATER = (() => { try { return !!(navigator.userAgentData && navigator.userAgentData.brands.some(b => b.brand === "Chromium")); } catch (e) { return false; } })();
  function playOn(name, opts){
    try {
      const c = ctx(); if (!c) return false;
      const o = opts || {}, parts = REC[name] ? REC[name](o) : null;
      // the sound system still starting (its first sound, or after it was put to sleep): played once it runs, if that's soon
      // enough to still match what's on screen (iOS can take most of a second to start it); a wheel tick, a coin or an animation's
      // event that would come late is left out, never played behind. A recording not loaded yet loads meanwhile (its Web Audio
      // version plays if it can't be)
      if (c.state !== "running") {
        const asked = performance.now(), late = name === "tick" || name === "coin" || name === "ev" ? 150 : 1200;
        if (parts) warm();
        Promise.all([wake(c), parts ? Promise.all(parts.map(p => load(p[0]))) : null]).then(([w, bs]) => {
          if (!w || document.hidden || performance.now() - asked > late) return;
          if (!parts || !bs || bs.some(b => !b)) { synth(w, name, o); return; }
          const t = w.currentTime + 0.01; parts.forEach(p => voice(w, sampleBus(w), p, t));
        }, () => {});
        return true;
      }
      if (!parts) return synth(c, name, o);
      const go = () => { const t = c.currentTime + 0.02; parts.forEach(p => voice(c, sampleBus(c), p, t)); };
      if (parts.every(p => BUF.has(p[0]))) { go(); return true; }
      // not loaded yet: it plays as soon as it is (if that's quick enough to still belong to the moment), or the Web Audio
      // version plays when it can't be loaded at all
      warm(); const asked = performance.now();
      Promise.all(parts.map(p => load(p[0]))).then(bs => {
        if (bs.some(b => !b)) { if (performance.now() - asked < 1500) synth(c, name, o); return; }
        if (performance.now() - asked < (name === "ev" ? 90 : 700) && !document.hidden) go();
      });
      return true;
    } catch (e) { return false; }
  }
  // Plays a recording at a volume whatever the Sound Effects setting (the readiness chime has its own setting); false when it can't
  function playFile(file, vol){
    try {
      if (document.hidden) return false;
      const P = nat(); if (P) { natSend(P, [{file, gain: natGain(vol == null ? 1 : vol)}]); return true; }
      const c = ctx(); if (!c) return false;
      const go = () => voice(c, sampleBus(c), [file, 0, vol == null ? 1 : vol], c.currentTime + 0.02);
      // (still starting: once it runs, if that's soon enough; as play() does)
      if (c.state !== "running") { const asked = performance.now(); Promise.all([wake(c), load(file)]).then(([w, b]) => { if (w && b && performance.now() - asked < 1200 && !document.hidden) voice(w, sampleBus(w), [file, 0, vol == null ? 1 : vol], w.currentTime + 0.02); }, () => {}); return true; }
      if (BUF.has(file)) { go(); return true; }
      const asked = performance.now(); load(file).then(b => { if (b && performance.now() - asked < 700) go(); });
      return true;
    } catch (e) { return false; }
  }
  // a sound as a 16-bit WAV (Blob), for previews and the settings row's sample
  async function render(name, opts){
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C || !(S[name] || REC[name])) return null;
    const o = opts || {}, parts = REC[name] ? REC[name](o) : null, bufs = parts ? await Promise.all(parts.map(p => load(p[0]))) : [];
    const recorded = parts && bufs.every(Boolean), longest = recorded ? Math.max(...parts.map((p, i) => (p[1] || 0) + bufs[i].duration)) : 3;
    const sr = 44100, len = Math.ceil(sr * Math.min(8, longest + 0.2)), c = new C(2, len, sr);
    if (recorded) parts.forEach(p => voice(c, c.destination, p, 0.05)); else S[name](c, chain(c), 0.05, o);
    const buf = await c.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1); let end = len; while (end > sr * 0.3 && Math.abs(L[end - 1]) < 1e-4) end--; end = Math.min(len, end + sr * 0.15);
    const dv = new DataView(new ArrayBuffer(44 + end * 4)), w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); dv.setUint32(4, 36 + end * 4, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, end * 4, true);
    for (let i = 0; i < end; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    return new Blob([dv.buffer], {type: "audio/wav"});
  }
  // Started ahead of a moment that needs its sounds on time (the prize wheel): the sound system running and its paths built, so
  // the first sound isn't held up while it starts; with a list of sounds, their recordings loaded too
  function ready(names){
    try {
      if (!on() || !level()) return;
      // (in the iPhone app the app plays them: the wheel's ticks are made now, so the first one isn't late)
      const P = nat(); if (P) { const want = names || ["tick", "whoosh"]; ["tick", "whoosh"].filter(n => want.indexOf(n) >= 0).forEach(n => natMade(P, n, {}, true).catch(() => {})); return; }
      const c = ctx(); if (!c) return;
      if (!bus || bus.context !== c) bus = chain(c);
      sampleBus(c);
      // every version of each (reward: 1 to 3; chest: each rarity; coin: all eight; reveal: 1 to 3)
      if ((names || []).indexOf("theme") >= 0) loadTheme();
      (names || []).forEach(n => FILES.filter(f => f === n || (f.startsWith(n) && /^[\d-]/.test(f.slice(n.length)))).forEach(f => load(f)));
    } catch (e) {}
  }
  // the slider moved: what's playing and what plays next follow at once
  function setVolume(v){
    v = Math.max(0, Math.min(1, Number(v) || 0));
    try { localStorage.setItem(VKEY, String(Math.round(v * 100) / 100)); } catch (e) {}
    try { if (sbus) sbus.gain.value = 0.125 * gainOf(); if (masterG) masterG.gain.value = VOL * gainOf(); } catch (e) {}
  }
  return {play, playFile, render, load, ready, hasTheme, loadEvents, volume: level, setVolume, VKEY, buffer: f => BUF.get(f) || null, on, KEY, names: () => Object.keys(Object.assign({}, S, REC)), set: v => { try { if (v) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch (e) {} }};
})();
window.SBSFX = SFX;
