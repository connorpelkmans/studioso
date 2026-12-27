// node tests/calls-quiet.e2e.js      (QUIET_REPORT=1 prints every sound's numbers; QUIET_SOFT=1 reports failures without stopping;
//                                      QUIET='{"pre":1}' tries other settings of CALLS.QUIET)
// Calls send (almost) nothing while it's quiet (the quiet gate, CALLS.quietGate in src/js/98-calls.js), and no word is cut off by it.
// Real WebRTC in Chromium, with the mic the way the app opens it: Chrome's fake microphone plays a recording through getUserMedia with
// the app's echo cancellation, noise suppression and gain control. That one mic is sent down two connections at once, one with the
// gate attached exactly the way the app attaches it (prepared, then attached right after addTransceiver) and one without, so both
// carry exactly the same sound at the same moment.
// The recording is speech (synthesized by ffmpeg's flite where this machine has it) and the hard cases for anything that stops
// sending in silence: a soft "s" starting a word after a long silence, a short "p", a word that fades out, a whisper-quiet talker,
// a short "mm" between silences, and a quiet sentence. Checked, comparing what arrives through the gate to what arrives without, 10 ms at a time:
//   - every sound starts and ends at the same moment (within 20 ms, allowing for how a fading one is measured), and every audible part of it arrives at the same loudness;
//   - while it's quiet, the gated connection sends a few packets a second instead of 50, and far fewer bytes over the whole recording.
// In a quiet room, and in a room with a fan running.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), cp = require("child_process"), os = require("os");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const REPORT = !!process.env.QUIET_REPORT, SOFT = !!process.env.QUIET_SOFT;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c && SOFT) { bad++; console.log("NOT OK -", m); return; } assert(c, m); console.log("ok -", m); };

const src = fs.readFileSync(path.join(root, "src", "js", "98-calls.js"), "utf8");
const callsPart = src.slice(src.indexOf("/*CALLS-START*/"), src.indexOf("/*CALLS-END*/"));
const SR = 48000, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sb-quiet-"));

// two sentences of speech (ffmpeg + flite) as 48 kHz samples, or none: the made-up sounds below still run
function speech(){
  const lines = [["slt", "So for the poster, we still need the results graphs. Sure, I will build them by Friday."], ["kal", "Hey, she said fifteen. Should we start the slides, then?"]];
  try {
    return lines.map(([voice, text], i) => {
      const f = path.join(tmp, `s${i}.raw`);
      cp.execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", `flite=text='${text}':voice=${voice}`, "-ar", String(SR), "-ac", "1", "-f", "f32le", f], {stdio: "ignore", timeout: 30000});
      const b = fs.readFileSync(f); return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice();
    });
  } catch (e) { console.log("# no ffmpeg with flite here: made-up sounds only"); return []; }
}

// The recording: the room's noise all through, a first word (Opus starts its quiet mode only once someone has talked, as in any
// call), then each sound with 2 s of quiet around it. Returns the samples with the noise, the clean ones (where the sounds are), and the sounds.
function recording(voices, noise){
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 * 2 - 1; };
  const db = d => Math.pow(10, d / 20), parts = [], segs = []; let at = 0;
  const gap = s => { parts.push(new Float32Array(Math.round(s * SR))); at += s; };
  const add = (name, a, check = true) => { if (check) segs.push({name, start: at, end: at + a.length / SR}); parts.push(a); at += a.length / SR; };
  // a voiced sound: a voice with its harmonics and a little vibrato, rising in 'att' s and falling in 'rel' s
  const voiced = (secs, level, f0, att = 0.02, rel = 0.03) => { const N = Math.round(secs * SR), a = new Float32Array(N);
    for (let i = 0; i < N; i++) { const t = i / SR, f = f0 * (1 + 0.05 * Math.sin(2 * Math.PI * 4 * t)), env = Math.min(1, t / att, (secs - t) / rel);
      let v = 0; for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; a[i] = db(level) * 0.45 * v * Math.max(0, env); } return a; };
  // a hiss: high noise (an "s" or an "f")
  const hiss = (secs, level) => { const N = Math.round(secs * SR), a = new Float32Array(N); let p = 0;
    for (let i = 0; i < N; i++) { const w = rnd(), hp = w - p; p = w; const t = i / SR, env = Math.min(1, t / 0.015, (secs - t) / 0.015); a[i] = db(level) * 0.7 * hp * env; } return a; };
  const cat = (...xs) => { const N = xs.reduce((s, x) => s + x.length, 0), a = new Float32Array(N); let o = 0; xs.forEach(x => { a.set(x, o); o += x.length; }); return a; };
  const fade = (a, secs) => { const N = Math.round(secs * SR); for (let i = 0; i < N && i < a.length; i++) a[a.length - 1 - i] *= i / N; return a; };

  gap(3.0); add("first word", voiced(0.5, -14, 140), false); gap(3.5);
  if (voices[0]) { add("a sentence", voices[0]); gap(2.0); }
  add("soft 's' starting a word after silence", cat(hiss(0.14, -34), voiced(0.35, -22, 150))); gap(2.0);
  add("short 'p'", cat(hiss(0.025, -20), voiced(0.25, -16, 130))); gap(2.0);
  add("a word that fades out", fade(voiced(0.8, -14, 180, 0.02, 0.02), 0.5)); gap(2.0);
  add("a whisper-quiet talker", cat(hiss(0.08, -42), voiced(0.6, -40, 200))); gap(2.0);
  add("a short 'mm'", voiced(0.12, -26, 140, 0.01, 0.01)); gap(2.0);
  if (voices[1]) { add("a quiet sentence", voices[1].map(x => x * db(-12))); gap(2.0); }
  add("loud speech", voiced(0.7, -6, 120)); gap(3.0);
  const clean = cat(...parts), all = clean.slice();
  // the room: a fan is a steady low rumble and hiss
  let lp = 0; for (let i = 0; i < all.length; i++) { const w = rnd(); lp = 0.97 * lp + 0.03 * w; all[i] += db(noise) * (0.6 * w + 4 * lp); }
  return {all, clean, segs, total: all.length / SR};
}
function wav(a, f){
  const b = Buffer.alloc(44 + a.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + a.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(a[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(f, b);
}

// In the page: open the mic as the app does, send it down both connections, record what arrives, and count what was sent
async function run({callsPart, secs, quiet}){
  const CALLS = new Function(callsPart + "\nreturn CALLS;")();
  const mic = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
  const track = mic.getAudioTracks()[0];
  const sr = 48000, ctx = new AudioContext({sampleRate: sr}); await ctx.resume();
  const mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
  async function pair(on){
    const a = new RTCPeerConnection(), b = new RTCPeerConnection();
    a.onicecandidate = e => { if (e.candidate) b.addIceCandidate(e.candidate).catch(() => {}); };
    b.onicecandidate = e => { if (e.candidate) a.addIceCandidate(e.candidate).catch(() => {}); };
    // as the app does it (browserPeer.addMic): the quiet gate made ready, then put on the mic's sender as soon as it's made
    const g = on ? await CALLS.quietGate(mic, ctx, quiet) : null;
    if (on && !g) throw new Error("the quiet gate didn't start");
    const tx = a.addTransceiver(track, {direction: "sendonly"});
    if (on && !(window.__gates = (window.__gates || []).concat(g.attach(tx.sender)))[0]) throw new Error("the quiet gate didn't go on");
    const got = new Promise(r => { b.ontrack = e => r(e.track); });
    const o = await a.createOffer(); await a.setLocalDescription(o); await b.setRemoteDescription(o);
    const ans = await b.createAnswer(); await b.setLocalDescription(ans); await a.setRemoteDescription(ans);
    const t = await got;
    // Chrome plays a remote track into Web Audio only while a media element plays it too
    const el = new Audio(); el.muted = true; el.srcObject = new MediaStream([t]); el.play().catch(() => {});
    const rec = [], sp = ctx.createScriptProcessor(2048, 1, 1);
    ctx.createMediaStreamSource(new MediaStream([t])).connect(sp); sp.connect(mute);
    sp.onaudioprocess = e => { if (rec.t0 == null) rec.t0 = e.playbackTime; rec.push(e.inputBuffer.getChannelData(0).slice()); };
    await new Promise((r, j) => { const t0 = Date.now(); const k = () => a.connectionState === "connected" ? r() : Date.now() - t0 > 10000 ? j(new Error("no connection")) : setTimeout(k, 50); k(); });
    return {a, b, rec, sent: []};
  }
  const P = {gated: await pair(true), plain: await pair(false)};
  const end = ctx.currentTime + secs;
  while (ctx.currentTime < end) {
    for (const k of Object.keys(P)) (await P[k].a.getStats()).forEach(r => { if (r.type === "outbound-rtp" && r.kind === "audio") P[k].sent.push([ctx.currentTime, r.packetsSent, r.bytesSent]); });
    await new Promise(r => setTimeout(r, 100));
  }
  // 10 ms loudness (RMS) of what arrived, from one moment for both (the later of the two recordings' starts)
  const t0 = Math.max(P.gated.rec.t0, P.plain.rec.t0), res = {t0};
  for (const k of Object.keys(P)) {
    const x = P[k], flat = new Float32Array(x.rec.reduce((s, c) => s + c.length, 0)); let o = 0; x.rec.forEach(c => { flat.set(c, o); o += c.length; });
    const F = sr / 100, env = []; for (let i = Math.round((t0 - x.rec.t0) * sr); i + F <= flat.length; i += F) { let s = 0; for (let j = 0; j < F; j++) s += flat[i + j] * flat[i + j]; env.push(Math.sqrt(s / F)); }
    res[k] = {env, sent: x.sent.map(([t, p, b]) => [t - t0, p, b])};
    (await x.b.getStats()).forEach(r => { if (r.type === "inbound-rtp" && r.kind === "audio") res[k].jb = r.jitterBufferEmittedCount ? 1000 * r.jitterBufferDelay / r.jitterBufferEmittedCount : 0; });
    x.a.close(); x.b.close();
  }
  track.stop(); await ctx.close();
  return res;
}

const WOBBLE = 4;   // dB two separately coded copies of a fading sound may differ by
const dB = x => 20 * Math.log10(Math.max(x, 1e-7));
const envOf = a => { const F = SR / 100, out = []; for (let i = 0; i + F <= a.length; i += F) { let s = 0; for (let j = 0; j < F; j++) s += a[i + j] * a[i + j]; out.push(Math.sqrt(s / F)); } return out; };
// where the recording is in what arrived (the fake mic started playing it before the connections were up): the shift that best
// lines up where there's sound in the clean recording with where there's sound in what arrived
function lag(clean, got, lo, hi){
  const on = clean.map(x => dB(x) > -50 ? 1 : -0.3); let best = lo, bv = -Infinity;
  const g = got.map(x => Math.max(0, dB(x) + 75));
  for (let L = lo; L <= hi; L++) { let s = 0; for (let i = 0; i < on.length; i++) { const j = i + L; if (j >= 0 && j < g.length) s += on[i] * g[j]; } if (s > bv) { bv = s; best = L; } }
  return best;
}
const rate = (sent, from, to) => { const xs = sent.filter(x => x[0] >= from && x[0] <= to); if (xs.length < 2) return null; const p = xs[xs.length - 1], q = xs[0]; return {pps: (p[1] - q[1]) / (p[0] - q[0]), bps: 8 * (p[2] - q[2]) / (p[0] - q[0])}; };

async function room(name, noise, voices){
  const R = recording(voices, noise), f = path.join(tmp, `${-noise}.wav`); wav(R.all, f);
  const browser = await chromium.launch({executablePath, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + f, "--autoplay-policy=no-user-gesture-required"]});
  let r;
  try {
    const page = await (await browser.newContext({permissions: ["microphone"]})).newPage();
    await page.route("https://quiet.test/", x => x.fulfill({status: 200, contentType: "text/html", body: "<!doctype html><title>quiet</title>"}));
    await page.goto("https://quiet.test/");
    r = await page.evaluate(run, {callsPart, secs: R.total + 1, quiet: process.env.QUIET ? JSON.parse(process.env.QUIET) : undefined});
  } finally { await browser.close(); }
  // line both up with the recording: the plain one by its sound, the gated one with the plain one (it only differs where it's quiet)
  const ce = envOf(R.clean), Lp = lag(ce, r.plain.env, -Math.round(R.total * 100), 300);
  const Ld = Lp + [-3, -2, -1, 0, 1, 2, 3].map(d => { let s = 0; for (let i = 0; i < ce.length; i++) { const a = r.plain.env[i + Lp], b = r.gated.env[i + Lp + d]; if (a && b && dB(ce[i]) > -50) s -= Math.abs(dB(a) - dB(b)); } return [s, d]; }).sort((x, y) => y[0] - x[0])[0][1];
  const at = (e, L) => i => e[i + L] || 0, ep0 = at(r.plain.env, Lp), ed0 = at(r.gated.env, Ld);
  const first = R.segs[0].start * 100 + Lp;
  ok(first > 50 && R.total * 100 + Lp < r.plain.env.length, `${name}: the whole recording arrived (from ${(first / 100).toFixed(1)} s)`);
  // heard: louder than the room between sounds (on either connection) by 10 dB
  const pauses = R.segs.map((s, i) => [s.end, i + 1 < R.segs.length ? R.segs[i + 1].start : R.total]);
  const quiet = e => { const xs = pauses.flatMap(([a, b]) => { const o = []; for (let i = Math.ceil(a * 100) + 40; i < b * 100 - 10; i++) o.push(dB(e(i))); return o; }).sort((x, y) => x - y); return xs[Math.floor(xs.length * 0.95)]; };
  const th = Math.max(quiet(ep0), quiet(ed0)) + 10;
  if (REPORT) console.log(`# ${name}: delay ${Lp}/${Ld - Lp} (x10 ms), the room ${quiet(ep0).toFixed(1)} / ${quiet(ed0).toFixed(1)} dBFS (plain / gated), heard above ${th.toFixed(1)} dBFS`);
  for (const s of R.segs) {
    const a0 = Math.floor(s.start * 100) - 10, b0 = Math.ceil(s.end * 100) + 25;
    // the two listeners' jitter buffers drift apart over a call (each speeds up or slows down on its own, by 10 or 20 ms at a time),
    // so each moment is lined up again on its own: the shift (up to 60 ms) at which the 300 ms around it match best
    const shiftAt = i => { let best = 0, bv = -Infinity; for (let d = -6; d <= 6; d++) { let v = 0; for (let j = i - 15; j <= i + 15; j++) if (dB(ep0(j)) > th) v -= Math.abs(dB(ep0(j)) - dB(ed0(j + d))) + Math.abs(d) * 0.01; if (v > bv) { bv = v; best = d; } } return best; };
    const sh = new Map(); for (let i = a0 - 3; i < b0 + 3; i++) sh.set(i, shiftAt(i));
    const best = sh.get(Math.round((a0 + b0) / 2));
    const ep = ep0, ed = i => ed0(i + (sh.has(i) ? sh.get(i) : best));
    const edge = (e, over = th) => { let f = -1, l = -1; for (let i = a0; i < b0; i++) if (dB(e(i)) > over) { if (f < 0) f = i; l = i; } return [f, l]; };
    const [pa, pb] = edge(ep), [da, db] = edge(ed);
    // Most sounds die away in an echo that loses 1 to 3 dB every 10 ms, so one exact loudness can't say when they end: the two are coded
    // separately and differ by a dB or two, which alone moves that moment by 20 or 30 ms. So the gated one has to end between where
    // the plain one falls through WOBBLE dB above that loudness and WOBBLE dB below it, give or take 20 ms. A sound that stops at once
    // falls through all three together, so it's held to the 20 ms alone, and what's cut off a fading one shows in 'lost' below.
    const near = edge(ep, th + WOBBLE)[1], eb0 = near < 0 ? pb : near, eb1 = edge(ep, th - WOBBLE)[1];
    // every 10 ms that's heard on the plain one, on the gated one too, as loud (give or take 10 ms)
    let lost = 0, worst = 0, sp = 0, sd = 0; const miss = [];
    for (let i = a0; i < b0; i++) {
      sp += ep(i) ** 2; sd += ed(i) ** 2;
      if (dB(ep(i)) <= th) continue;
      const d = dB(Math.max(ed(i - 1), ed(i), ed(i + 1))) - dB(ep(i));
      worst = Math.min(worst, d); if (d < -6) { lost++; miss.push(`${(i - a0 - 10) * 10} ms: ${dB(ep(i)).toFixed(0)} vs ${dB(ed(i)).toFixed(0)}`); }
    }
    const eDiff = 10 * Math.log10(sd / sp);
    if (REPORT) console.log(`#   ${s.name} (lined up ${best * 10} ms): plain ${(pa - a0 - 10) * 10}..${(pb - a0 - 10) * 10} ms, gated ${(da - a0 - 10) * 10}..${(db - a0 - 10) * 10} ms, energy ${eDiff.toFixed(2)} dB, worst 10 ms ${worst.toFixed(1)} dB${miss.length ? "; quieter at " + miss.join(", ") : ""}`);
    ok(pa >= 0 && da >= 0, `${name}: ${s.name}: arrives`);
    ok(Math.abs(da - pa) <= 2 && db >= eb0 - 2 && db <= eb1 + 2, `${name}: ${s.name}: starts and ends at the same moment through the gate (${(da - pa) * 10} ms, ${(db - pb) * 10} ms)`);
    ok(Math.abs(eDiff) <= 1 && lost === 0, `${name}: ${s.name}: every part of it arrives as loud (${eDiff >= 0 ? "+" : ""}${eDiff.toFixed(2)} dB over the sound, the quietest 10 ms ${worst.toFixed(1)} dB)`);
  }
  // what was sent in the pauses (from 400 ms after a sound) and over the whole recording
  const T = i => i / 100;
  const pr = k => { let p = 0, t = 0, b = 0; pauses.forEach(([a, c]) => { const x = rate(r[k].sent, T(a * 100 + Lp) + 0.4, T(c * 100 + Lp) - 0.05); if (x) { const w = c - a - 0.45; p += x.pps * w; b += x.bps * w; t += w; } }); return {pps: p / t, bps: b / t}; };
  const whole = k => rate(r[k].sent, T(first), T(R.total * 100 + Lp));
  const q = {qd: pr("gated"), qp: pr("plain"), wd: whole("gated"), wp: whole("plain")};
  console.log(`# ${name}: the listener's jitter buffer holds ${r.gated.jb.toFixed(0)} ms on average with the gate, ${r.plain.jb.toFixed(0)} ms without`);
  console.log(`# ${name}: in the pauses ${q.qd.pps.toFixed(1)} packets/s, ${(q.qd.bps / 1000).toFixed(1)} kbit/s through the gate; ${q.qp.pps.toFixed(1)} packets/s, ${(q.qp.bps / 1000).toFixed(1)} kbit/s without. Over the whole recording: ${(q.wd.bps / 1000).toFixed(1)} vs ${(q.wp.bps / 1000).toFixed(1)} kbit/s (${Math.round(100 - 100 * q.wd.bps / q.wp.bps)}% less)`);
  return q;
}

(async () => {
  try {
    const voices = speech();
    const q = await room("quiet room", -70, voices);
    ok(q.qd.pps <= 8 && q.qp.pps >= 45, `quiet room: while it's quiet, the gate sends ${q.qd.pps.toFixed(1)} packets a second instead of ${q.qp.pps.toFixed(1)}`);
    ok(q.qd.bps <= q.qp.bps * 0.15, "... and under a seventh of the bytes");
    ok(q.wd.bps <= q.wp.bps * 0.8, "... and over the whole recording (half of it talking) at least a fifth less");
    const f = await room("room with a fan", -46, voices);
    ok(f.wd.bps <= f.wp.bps * 1.02, "room with a fan: the gate never sends more than without it");
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  console.log(`calls-quiet e2e: ${n} checks passed${bad ? `, ${bad} NOT OK` : ""}`);
  if (bad) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
