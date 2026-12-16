/* The phone remote for presentation practice (99-present.js). The laptop shows a QR code for present-remote.html#<code>. The code
   names an encrypted live channel: both sides derive the channel's name and an AES-GCM key from it, so only someone holding the code
   can read or send on it, and the code never leaves this page (it's after the #, so it isn't sent to any server).
     laptop -> phone  "s": the clock, the slide, your notes, the next slide, pace and speaker
     phone -> laptop  "c": {cmd: "next" | "prev" | "pp" | "vplay" | "vskip" | "hello" | "hi", who}
   This phone as the microphone (the laptop has none, or you'd rather): when the laptop asks ("s" with mic: 1), the phone records
   while the run is going, and sends
     phone -> laptop  "m": {on, start, sr, err}  the mic is on (start: the recording has just begun), whether it makes a transcript
                      "a": {q, d, mime, last}     the recording, a piece a second (q counts them; "need" in "s" asks for any missed)
                      "w": {t, e, s, i}           what was said, in ms of recording (i: still being heard)
   Rehearse With a Friend uses the same page with a short code (8 letters and numbers, typed in or from a link): the friend also
   gets the slide itself ("i": a PDF slide's picture; a PowerPoint's words come in "s") and says who they are. No account needed. */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var code = String(location.hash || "").slice(1).replace(/[\s-]/g, ""), key = null, ch = null, last = 0, lastBuzz = "", friend = /^[A-HJ-NP-Z2-9]{8}$/i.test(code), who = "";
  if (friend) code = code.toUpperCase();
  function fmt(ms){ var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function say(t){ $("msg").hidden = false; $("ui").hidden = true; $("msg").textContent = t; }
  // no code yet: type the one your friend sent (and your name, so they know who joined)
  function askCode(err){
    $("msg").hidden = true; $("ui").hidden = true; $("join").hidden = false; $("jerr").textContent = err || "";
    try { $("jname").value = localStorage.getItem("sbfr:name") || ""; } catch (e) {}
    $("join").onsubmit = function(e){ e.preventDefault(); var c = String($("jcode").value || "").replace(/[\s-]/g, "").toUpperCase(), n = String($("jname").value || "").trim().slice(0, 40);
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(c)) { $("jerr").textContent = "That code should be 8 letters and numbers, like K7QM 4PXA."; return; }
      try { localStorage.setItem("sbfr:name", n); } catch (e2) {} location.hash = c; location.reload(); };
    $("jcode").focus();
  }
  if (!friend && !/^[A-Za-z0-9_-]{20,40}$/.test(code)) { askCode(code ? "That link isn't complete. Type the code instead." : ""); return; }
  if (friend) { try { who = localStorage.getItem("sbfr:name") || ""; } catch (e) {} if (!who) { askCode(""); $("jcode").value = code; $("jname").focus(); return; } $("join").hidden = true; document.body.classList.add("friend"); }
  if (!window.crypto || !crypto.subtle || !window.supabase) { say("This browser can't open a secure link. Try your phone's main browser."); return; }
  var te = new TextEncoder();
  function b64u(u8){ return btoa(String.fromCharCode.apply(null, Array.from(u8))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s){ return Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), function(c){ return c.charCodeAt(0); }); }
  function hex(b){ return Array.from(new Uint8Array(b)).map(function(x){ return x.toString(16).padStart(2, "0"); }).join(""); }
  function seal(obj){ var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, key, te.encode(JSON.stringify(obj))).then(function(ct){ return {iv: b64u(iv), ct: b64u(new Uint8Array(ct))}; }); }
  function unseal(m){ return crypto.subtle.decrypt({name: "AES-GCM", iv: unb64u(m.iv)}, key, unb64u(m.ct)).then(function(pt){ return JSON.parse(new TextDecoder().decode(pt)); }).catch(function(){ return null; }); }
  function send(cmd){ if (!ch) return; var m = {cmd: cmd}; if (friend) m.who = who || "A friend"; seal(m).then(function(p){ ch.send({type: "broadcast", event: "c", payload: p}); }); }
  function buzz(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var wl = null; function wake(){ try { if (navigator.wakeLock && !wl) navigator.wakeLock.request("screen").then(function(l){ wl = l; l.addEventListener("release", function(){ wl = null; }); }).catch(function(){}); } catch (e) {} }
  // play and pause: a round button with a pause sign or a play sign, so it never looks like Back
  var PP = {pause: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8a1 1 0 0 0 1.5.86l10-6.4a1 1 0 0 0 0-1.72l-10-6.4a1 1 0 0 0-1.5.86z"/></svg>'}, ppWas = null;
  function ppIcon(run){
    if (ppWas === run) return; ppWas = run;
    var b = $("pp"); b.innerHTML = "<i>" + (run ? PP.pause : PP.play) + "</i>"; b.classList.toggle("paused", !run); b.setAttribute("aria-label", run ? "Pause" : "Resume");
  }
  ppIcon(true);
  // the clock keeps counting between the laptop's updates (about one a second), from the latest time it sent
  var base = null, pic = null, lastS = null;
  function clockNow(){ return base ? base.el + (base.run ? performance.now() - base.at : 0) : 0; }
  function slideNow(){ return base ? base.st + (base.run ? performance.now() - base.at : 0) : 0; }
  function paintClock(){
    if (!base) return;
    $("clock").textContent = fmt(clockNow());
    if (!base.qa && base.sb != null) {
      var st = slideNow(), r = base.sb ? st / base.sb : 0, b = $("bar");
      $("st").textContent = fmt(st) + " of " + fmt(base.sb);
      b.style.width = Math.min(100, r * 100) + "%"; b.className = r > 1 ? "over" : r >= 0.8 ? "warn" : "";
      document.body.classList.toggle("long", base.go && r > 1 && r <= 1.5); document.body.classList.toggle("vlong", base.go && r > 1.5);
    }
  }
  setInterval(paintClock, 200);
  function show(s){
    last = Date.now(); $("dot").classList.add("on");
    if (s.done) { say(friend ? "That run is over. The results are on " + (s.host || "your friend") + "'s screen." : "That run is over. Your results are on the laptop."); return; }
    if (s.n == null) return;
    $("msg").hidden = true; $("ui").hidden = false;
    $("name").textContent = (s.name || "Presentation") + (s.fr && s.host ? " · with " + s.host : "");
    // a friend sees the slide: its picture (a PDF), or its words (a PowerPoint)
    if (s.fr && !s.qa) {
      var have = pic && String(pic.k).split(":")[0] === String(s.i);
      $("pic").hidden = !have; if (have && $("picImg").getAttribute("src") !== pic.img) $("picImg").setAttribute("src", pic.img);
      var tx = Array.isArray(s.tx) ? s.tx : [], tb = $("txt"); tb.hidden = have || !tx.length;
      if (!have) { tb.innerHTML = ""; tx.forEach(function(line, k){ var el = document.createElement(k ? "p" : "b"); el.textContent = line; tb.appendChild(el); }); }
    } else { $("pic").hidden = true; $("txt").hidden = true; }
    $("cnt").hidden = false; $("cnt").textContent = s.qa ? "Q&A" : (s.i + 1) + " / " + s.n + (s.kn ? " · click " + (s.k || 0) + "/" + s.kn : "");
    base = {el: Number(s.el) || 0, st: Number(s.st) || 0, sb: s.sb, at: performance.now(), run: !!(s.run && s.go && !s.qa), go: !!s.go, qa: !!s.qa};
    $("tgt").textContent = "of " + fmt(s.tg);
    var pc = $("pace"); pc.hidden = !s.go || !s.pace; pc.className = "chip " + (s.pc || ""); pc.textContent = s.pace || "";
    var sp = $("sp"); sp.hidden = !s.sp || !!s.qa; if (s.sp) { sp.style.setProperty("--spc", s.spc || "#fff"); sp.lastChild.textContent = s.sp; }
    if (s.qa) { $("title").textContent = "Question"; $("st").textContent = ""; $("notes").textContent = s.qa; $("notes").classList.add("qa"); $("next").textContent = ""; $("nextb").textContent = "Next ▶"; }
    else {
      $("notes").classList.remove("qa");
      $("title").textContent = s.t || "";
      $("notes").textContent = s.nt || "";
      $("next").innerHTML = ""; var lb = document.createTextNode("Next: "), nb = document.createElement("b"); nb.textContent = s.nx || ""; $("next").appendChild(lb); $("next").appendChild(nb);
      $("nextb").textContent = !s.go ? "Start ▶" : s.kn && (s.k || 0) < s.kn ? "Click ▶" : "Next ▶";
    }
    // a video on this slide: play it on the laptop, or skip it (its length still counts)
    var vr = $("vrow"), has = !s.qa && s.vd != null && s.vs !== "done";
    vr.hidden = !has && !(s.vs === "done" && !s.qa);
    if (s.vs === "done") { $("vtxt").textContent = "✓ Video counted"; $("vplay").hidden = true; $("vskip").hidden = true; }
    else if (has) {
      $("vtxt").textContent = s.vs === "play" ? "Video playing" : "Video" + (s.vd ? " · " + fmt(s.vd) : "");
      $("vplay").hidden = !s.vp || s.vs === "play"; $("vskip").hidden = !s.go || (!s.vd && s.vs !== "play");
      $("vskip").textContent = s.vs === "play" ? "Skip the Rest" : "Skip" + (s.vd ? " · adds " + fmt(s.vd) : "");
    }
    paintClock();
    ppIcon(!!s.run);
    if (s.buzz && s.buzz !== lastBuzz) buzz(s.buzz === "vlong" ? [120, 80, 120] : s.buzz === "wrap" ? [60, 60, 60, 60, 60] : [90]);
    lastBuzz = s.buzz || "";
  }
  /* ---------- this phone as the microphone ---------- */
  var MIC = {want: false, stream: null, mr: null, parts: [], q: 0, mime: "", acc: 0, t0: 0, run: false, sr: null, srOk: !!(window.SpeechRecognition || window.webkitSpeechRecognition), heard: null, done: false, err: ""};
  function sendEv(ev, obj){ if (!ch) return Promise.resolve(); return seal(obj).then(function(p){ ch.send({type: "broadcast", event: ev, payload: p}); }); }
  function recMs(){ return MIC.acc + (MIC.run ? performance.now() - MIC.t0 : 0); }
  function b64(blob){ return blob.arrayBuffer().then(function(b){ var u = new Uint8Array(b), s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }); }
  function micPaint(){
    var box = $("mic"); box.hidden = !MIC.want && !MIC.stream; if (box.hidden) return;
    var on = !!MIC.mr && MIC.run, t = $("mict"), b = $("micb");
    box.classList.toggle("on", on); box.classList.toggle("paused", !!MIC.mr && !MIC.run && !MIC.done);
    b.hidden = !!MIC.stream || !MIC.want;
    t.innerHTML = ""; var h = document.createElement("b"), sub = document.createTextNode("");
    if (MIC.err) { h.textContent = "The mic didn't turn on"; sub.textContent = MIC.err; b.hidden = false; b.textContent = "Try Again"; }
    else if (!MIC.stream) { h.textContent = "Use this phone as the mic"; sub.textContent = "Your laptop is recording through this phone. Keep it near you while you talk."; b.textContent = "Turn On the Mic"; }
    else if (MIC.done) { h.textContent = "Recording sent"; sub.textContent = "It's on your laptop with the run."; }
    else if (on) { h.textContent = "Recording on this phone"; sub.textContent = MIC.srOk ? "Your words go to the laptop too." : "Audio only: this browser can't make a transcript."; }
    else { h.textContent = "Mic ready"; sub.textContent = MIC.mr ? "Paused with the run." : "It starts recording when you start the run."; }
    t.appendChild(h); t.appendChild(sub);
  }
  function micOn(){
    MIC.err = ""; micPaint();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { MIC.err = "This browser can't record. Try your phone's main browser."; micPaint(); return; }
    // the voice-call clean-up is off: it muffles a voice held away from the phone and, on an iPhone, puts the mic in phone-call mode
    navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1}}).then(function(st){
      MIC.stream = st; wake(); sendEv("m", {on: true, sr: MIC.srOk}); micPaint(); if (lastS) micFollow(lastS);
    }).catch(function(e){ MIC.err = e && e.name === "NotAllowedError" ? "Allow the microphone for this page in your browser's settings, then try again." : "Couldn't start this phone's microphone."; micPaint(); sendEv("m", {on: false, err: MIC.err}); });
  }
  $("micb").addEventListener("click", micOn);
  function srGo(){
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || !MIC.srOk || MIC.sr || !MIC.run) return;
    var sr; try { sr = new SR(); } catch (e) { MIC.srOk = false; return; }
    sr.continuous = true; sr.interimResults = true; sr.lang = navigator.language || "en-US";
    var at = null;
    sr.onresult = function(ev){
      for (var k = ev.resultIndex; k < ev.results.length; k++) {
        var x = ev.results[k], s = String(x[0].transcript || "").trim(); if (at == null) at = recMs();
        if (x.isFinal) { if (s) sendEv("w", {t: Math.round(at), e: Math.round(recMs()), s: s.slice(0, 600)}); at = null; }
        else if (s) sendEv("w", {i: 1, s: s.slice(0, 300)});
      }
    };
    sr.onerror = function(e){ if (/not-allowed|service-not-allowed|language-not-supported/.test(String(e && e.error))) MIC.srOk = false; };
    sr.onend = function(){ if (MIC.sr === sr) MIC.sr = null; if (MIC.run && MIC.srOk) setTimeout(srGo, 300); };
    MIC.sr = sr; try { sr.start(); } catch (e) { MIC.sr = null; }
  }
  function srHalt(){ var sr = MIC.sr; MIC.sr = null; if (sr) try { sr.stop(); } catch (e) {} }
  function micStart(){
    var mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].filter(function(m){ try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } })[0] || "";
    var mr; try { mr = new MediaRecorder(MIC.stream, mime ? {mimeType: mime, audioBitsPerSecond: /mp4/.test(mime) ? 96000 : 48000} : {audioBitsPerSecond: 48000}); } catch (e) { MIC.err = "This phone couldn't start recording."; micPaint(); return; }
    MIC.mr = mr; MIC.mime = mr.mimeType || mime || "audio/webm"; MIC.parts = []; MIC.q = 0; MIC.acc = 0; MIC.done = false;
    mr.ondataavailable = function(e){
      if (!e.data || !e.data.size) return; var q = MIC.q++, last = mr.state === "inactive";
      MIC.parts[q] = e.data; b64(e.data).then(function(d){ sendEv("a", {q: q, d: d, mime: MIC.mime, last: last}); });
    };
    mr.onstop = function(){ setTimeout(function(){ sendEv("a", {q: MIC.q, d: "", mime: MIC.mime, last: true}); }, 400); };
    mr.start(1000); MIC.run = true; MIC.t0 = performance.now();
    sendEv("m", {on: true, start: true, sr: MIC.srOk}); srGo(); micPaint();
  }
  // follows the run on the laptop: records while it's going, pauses with it, and finishes when it ends
  function micFollow(s){
    MIC.want = !!s.mic;
    if (MIC.stream && MIC.mr && Array.isArray(s.need)) s.need.slice(0, 200).forEach(function(q){ var b = MIC.parts[q]; if (b) b64(b).then(function(d){ sendEv("a", {q: q, d: d, mime: MIC.mime, again: true}); }); });
    if (!MIC.stream) { micPaint(); return; }
    var go = !!(s.mic && s.go && s.run && !s.done);
    if (s.done || (!s.mic && MIC.mr)) { if (MIC.mr && MIC.mr.state !== "inactive") { MIC.acc = recMs(); MIC.run = false; srHalt(); MIC.done = true; try { MIC.mr.stop(); } catch (e) {} } micPaint(); return; }
    if (go && !MIC.mr) micStart();
    else if (go && MIC.mr && !MIC.run) { try { MIC.mr.resume(); } catch (e) {} MIC.run = true; MIC.t0 = performance.now(); srGo(); }
    else if (!go && MIC.mr && MIC.run && MIC.mr.state === "recording") { MIC.acc = recMs(); MIC.run = false; srHalt(); try { MIC.mr.pause(); } catch (e) {} }
    micPaint();
  }
  $("nextb").addEventListener("click", function(){ send("next"); wake(); });
  $("prev").addEventListener("click", function(){ send("prev"); });
  $("pp").addEventListener("click", function(){ send("pp"); });
  $("vplay").addEventListener("click", function(){ send("vplay"); });
  $("vskip").addEventListener("click", function(){ send("vskip"); });
  setInterval(function(){ if (last && Date.now() - last > 6000) { $("dot").classList.remove("on"); } }, 2000);
  Promise.all([crypto.subtle.digest("SHA-256", te.encode("sb-pres-id:" + code)), crypto.subtle.digest("SHA-256", te.encode("sb-pres-key:" + code))]).then(function(h){
    return crypto.subtle.importKey("raw", h[1], "AES-GCM", false, ["encrypt", "decrypt"]).then(function(k){
      key = k;
      var cfg = window.STUDYBOARD_SITE || {};
      var cli = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "sb-present-remote"}});
      ch = cli.channel("sbpres-" + hex(h[0]).slice(0, 40), {config: {broadcast: {self: false, ack: false}}});
      ch.on("broadcast", {event: "s"}, function(m){ unseal((m && m.payload) || {}).then(function(s){ if (s) { lastS = s; if (!friend) micFollow(s); show(s); } }); });
      ch.on("broadcast", {event: "i"}, function(m){ unseal((m && m.payload) || {}).then(function(x){ if (x && typeof x.img === "string" && /^data:image\/jpeg;base64,/.test(x.img)) { pic = x; if (lastS) show(lastS); } }); });
      ch.subscribe(function(st){
        if (st === "SUBSCRIBED") { say(friend ? "Connected. Waiting for your friend's slides…" : "Connected. Waiting for your laptop…"); send("hello"); wake(); if (friend) setInterval(function(){ send("hi"); }, 5000); }
        else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") say("Couldn't connect. Check your connection, then scan the code again.");
      });
    });
  }).catch(function(){ say("Couldn't connect. Scan the code again."); });
})();
