// node tests/calls-howl.e2e.js
// Feedback (the screech between devices close together) is caught, and speech never is: CALLS.howl in src/js/98-calls.js, on the mic
// the way the app opens it (Chromium's fake microphone through getUserMedia with echo cancellation, noise suppression and gain
// control, and an AnalyserNode as browserPeer reads it every 250 ms). The recording: three sentences of speech (ffmpeg's flite), a
// sung note with vibrato, then a howl that grows from quiet to loud as feedback does.
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const {chromium, executablePath} = require("./pw");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "98-calls.js"), "utf8");
const part = src.slice(src.indexOf("/*CALLS-START*/"), src.indexOf("/*CALLS-END*/"));
const SR = 48000, S = fs.mkdtempSync(path.join(os.tmpdir(), "sb-howl-"));
const raw = f => { const b = fs.readFileSync(f); return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice(); };
const lines = [["slt", "So for the poster, we still need the results graphs. Sure, I will build them by Friday. Okay, sounds good to me."], ["kal", "Hey, she said fifteen. Should we start the slides, then? Hmm, I think so. Let's go."], ["awb", "Wait, what was the answer to number four? Oooh, right, the mitochondria."]];
let sp; try { sp = lines.map(([v, t], i) => { const f = path.join(S, `h${i}.raw`); cp.execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", `flite=text='${t}':voice=${v}`, "-ar", String(SR), "-ac", "1", "-f", "f32le", f]); return raw(f); }); } catch (e) { console.log("# no ffmpeg with flite here: skipped"); process.exit(0); }
const parts = []; let at = 0; const marks = {};
const gap = s => { parts.push(new Float32Array(Math.round(s * SR))); at += s; };
gap(2); marks.speechFrom = at; sp.forEach(x => { parts.push(x.map(v => v * 1.4)); at += x.length / SR; gap(0.4); }); marks.speechTo = at;
// singing-ish held vowel 1.5 s at 220 Hz with vibrato
{ const N = 1.5 * SR, a = new Float32Array(N); for (let i = 0; i < N; i++) { const t = i / SR, f = 220 * (1 + 0.02 * Math.sin(2 * Math.PI * 5.5 * t)); let v = 0; for (let h = 1; h <= 10; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; a[i] = 0.12 * v * Math.min(1, t / 0.05, (1.5 - t) / 0.05); } parts.push(a); at += 1.5; }
marks.sungTo = at; gap(2);
// feedback: a 2.6 kHz howl growing from quiet to loud over 2 s, then held 2 s
marks.howlFrom = at; { const N = 4 * SR, a = new Float32Array(N); for (let i = 0; i < N; i++) { const t = i / SR; a[i] = Math.min(0.6, 0.01 * Math.exp(t * 2.2)) * Math.sin(2 * Math.PI * 2600 * t * (1 + 0.001 * Math.sin(2 * Math.PI * 0.5 * t))); } parts.push(a); at += 4; }
gap(2); const total = at;
const all = new Float32Array(parts.reduce((s, x) => s + x.length, 0)); let o = 0; parts.forEach(x => { all.set(x, o); o += x.length; });
const f = path.join(S, "howl.wav"), b = Buffer.alloc(44 + all.length * 2);
b.write("RIFF", 0); b.writeUInt32LE(36 + all.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(all.length * 2, 40);
for (let i = 0; i < all.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(all[i] * 32767))), 44 + i * 2);
fs.writeFileSync(f, b);
(async () => {
  const br = await chromium.launch({executablePath, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + f, "--autoplay-policy=no-user-gesture-required"]});
  const page = await (await br.newContext({permissions: ["microphone"]})).newPage();
  await page.route("https://h.test/", x => x.fulfill({status: 200, contentType: "text/html", body: "<!doctype html><title>h</title>"}));
  await page.goto("https://h.test/");
  const r = await page.evaluate(async ({part, secs}) => {
    const CALLS = new Function(part + "\nreturn CALLS;")();
    const st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
    const ctx = new AudioContext(); await ctx.resume(); const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0;
    ctx.createMediaStreamSource(st).connect(an); const spec = new Float32Array(an.frequencyBinCount), buf = new Float32Array(1024), h = CALLS.howl();
    const out = []; const t0 = performance.now();
    while (performance.now() - t0 < secs * 1000) { an.getFloatFrequencyData(spec); an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; out.push([(performance.now() - t0) / 1000, h(spec, ctx.sampleRate), 10 * Math.log10(s / 1024 + 1e-12)]); await new Promise(r => setTimeout(r, 250)); }
    return out;
  }, {part, secs: total + 1});
  await br.close();
  fs.rmSync(S, {recursive: true, force: true});
  // where the howl is: the last loud stretch (the recording ends quiet)
  let end = r.length - 1; while (end > 0 && r[end][2] < -40) end--;
  let start = end; while (start > 0 && r[start - 1][2] >= -45) start--;
  const first = r.findIndex(x => x[1]), spoke = r.filter((x, i) => i < start && x[2] > -40).length;
  ok(spoke >= 30, `the speech arrived (${spoke} loud reads before the howl)`);
  ok(first >= start, `speech and a sung note (${(start * 0.25).toFixed(0)} s) are never taken for a howl${first >= 0 && first < start ? `: flagged at ${r[first][0].toFixed(2)} s` : ""}`);
  ok(first >= 0 && first - start <= 8, `the howl is caught within 2 s of starting (${first >= 0 ? ((first - start) * 0.25).toFixed(2) + " s, at " + r[first][2].toFixed(0) + " dBFS" : "never"})`);
  console.log(`calls-howl e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
