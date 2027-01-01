// Studyboard offline support
const CACHE = "studyboard-v9";
// CORE must exist for the app to work offline
const CORE = ["./", "./index.html"];
const OPTIONAL = ["./manifest.webmanifest", "./today.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png",
  "./icon-192.png", "./icon-512.png", "./maskable-512.png", "./apple-touch-icon.png",
  "./vendor/supabase-js-2.117.2.umd.js", "./vendor/fonts.css",
  "./vendor/fonts/lexend-latin-400-normal.woff2", "./vendor/fonts/lexend-latin-500-normal.woff2", "./vendor/fonts/lexend-latin-600-normal.woff2",
  "./vendor/fonts/lexend-latin-700-normal.woff2", "./vendor/fonts/lexend-latin-800-normal.woff2",
  "./vendor/fonts/atkinson-hyperlegible-next-latin-400-normal.woff2", "./vendor/fonts/atkinson-hyperlegible-next-latin-500-normal.woff2",
  "./vendor/fonts/atkinson-hyperlegible-next-latin-700-normal.woff2",
  "./vendor/fonts/atkinson-hyperlegible-latin-400-normal.woff2", "./vendor/fonts/atkinson-hyperlegible-latin-700-normal.woff2",
  "./vendor/fonts/permanent-marker-latin-400-normal.woff2", "./vendor/fonts/patrick-hand-latin-400-normal.woff2", "./vendor/fonts/caveat-latin-400-normal.woff2", "./vendor/fonts/kalam-latin-400-normal.woff2", "./vendor/fonts/gochi-hand-latin-400-normal.woff2"];
// PDF.js (same-origin, ES modules) is saved too so a PDF can be imported offline
OPTIONAL.push("./vendor/pdfjs/pdf.min.mjs", "./vendor/pdfjs/pdf.worker.min.mjs", "./vendor/pdflib/pdf-lib.min.js", "./vendor/pdflib/fontkit.umd.min.js", "./vendor/pdflib/pdf-lib-crypt.min.js",
  "./vendor/pdffonts/sb-sans.ttf", "./vendor/pdffonts/sb-serif.ttf", "./vendor/pdffonts/sb-symbols.ttf", "./locales/es.json");
// fzstd unpacks newer Anki files (Import From Another App)
OPTIONAL.push("./vendor/fzstd-0.1.1.umd.js");
// math.js does the calculator's arithmetic offline
OPTIONAL.push("./vendor/mathjs-15.1.1/math.js");
// citeproc-js makes Writing Studio citations offline, with the styles and locales that come with the app
OPTIONAL.push("./vendor/citeproc-2.4.63/citeproc.js", "./vendor/citeproc-2.4.63/locales/locales-en-US.xml", "./vendor/citeproc-2.4.63/locales/locales-en-GB.xml",
  ...["apa", "modern-language-association", "chicago-author-date", "chicago-notes-bibliography", "ieee", "harvard-cite-them-right", "american-medical-association", "american-sociological-association"].map(s => `./vendor/citeproc-2.4.63/styles/${s}.csl`));
// KaTeX draws math and chemistry offline: the script, its chemistry add-on, styles and the fonts most formulas use
OPTIONAL.push("./vendor/katex-0.18.11/katex.min.js", "./vendor/katex-0.18.11/contrib/mhchem.min.js", "./vendor/katex-0.18.11/katex.min.css",
  ...["Main-Regular", "Main-Bold", "Main-Italic", "Math-Italic", "Size1-Regular", "Size2-Regular", "Size3-Regular", "Size4-Regular", "AMS-Regular"].map(f => `./vendor/katex-0.18.11/fonts/KaTeX_${f}.woff2`));
// Sound effects and Focus timer alarms (sounds/), so they play offline (Pro themes' sounds come in their packs, 20-packs.js, which
// keeps them itself; the still pictures of Pro themes and companions, stills/, are kept here once shown)
OPTIONAL.push(...["alarm-bell", "alarm-bowl", "alarm-chime", "alarm-clock", "alarm-gentle", "alarm-musicbox", "alarm-windchimes", "buy", "chest-common", "chest-exotic", "chest-legendary", "chest-rare", "chest-uncommon", "coin1", "coin2", "coin3", "coin4", "coin5", "coin6", "coin7", "coin8", "coinLand", "correct", "wrong", "present", "ready", "reveal1", "reveal2", "reveal3", "reward1", "reward2", "reward3", "streak", "unwrap", "fw-launch1", "fw-launch2", "fw-pop1", "fw-pop2", "fw-pop3", "confetti", "comp-tap1", "comp-tap2", "comp-tap3", "comp-tap4", "comp-loved", "comp-lift", "comp-drop"].map(n => `./sounds/${n}.mp3`));
// Same-origin vendored libraries and fonts are precached
const LIB_HOSTS = ["cdn.jsdelivr.net"];

// The app page loads its code and styles from bundle/
const PART = /bundle\/[^"'?\s]+\?v=[0-9a-f]+/g;
const partsOf = html => [...new Set(String(html).match(PART) || [])].map(p => "./" + p);
const isPart = url => url.origin === location.origin && /\?v=[0-9a-f]+$/.test(url.search) && /\/bundle\/[^/]+$/.test(url.pathname);
// A school's filter or a Wi-Fi sign-in page can answer for the site with a web page of its own (and say all is well): one kept as the
// app's code would leave Studyboard blank from then on, so only real code is kept
const isCode = async r => r.ok && !/html/i.test(r.headers.get("content-type") || "") && !/^\s*</.test(await r.clone().text().then(t => t.slice(0, 200)));
async function savePart(c, u){
  if (await c.match(u)) return;
  const r = await fetch(u); if (!(await isCode(r))) throw new Error("sw: " + u + " " + r.status);
  await c.put(u, r);
}
async function savePage(c, res){
  const html = await res.text(), want = partsOf(html);
  if (!want.length) throw new Error("sw: not the app's page");
  await Promise.all(want.map(u => savePart(c, u)));
  const old = await c.match("./index.html"), was = old ? partsOf(await old.text()) : [], keep = new Set(want.concat(was).map(u => new URL(u, location.href).href));
  await c.put("./index.html", new Response(html, {status: res.status, statusText: res.statusText, headers: res.headers}));
  for (const k of await c.keys()) { const u = new URL(k.url); if (isPart(u) && !keep.has(u.href)) await c.delete(k); }
  // A new release is saved: open pages offer to reload (each page checks whether it already runs it)
  if (old && want.length && (want.length !== was.length || want.some(u => !was.includes(u)))) {
    const parts = want.map(u => new URL(u, location.href).href);
    for (const w of await self.clients.matchAll({type: "window"})) { try { w.postMessage({type: "sb-new-version", parts}); } catch (err) {} }
  }
}
// A response that came through a redirect (the site sends /index.html to /) can't answer a page load: the browser shows
// "This site can't be reached" (ERR_FAILED). Pages are kept and served as clean copies instead.
const unredirect = async r => r && r.redirected ? new Response(await r.blob(), {status: r.status, statusText: r.statusText, headers: r.headers}) : r;
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // the new page is saved last, once all it needs is here: the version already on this device goes on opening offline until then
    const pages = await Promise.all(CORE.map(async u => { const r = await fetch(u, {cache: "reload"}); if (!r.ok) throw new Error("sw: " + u + " " + r.status); return [u, await unredirect(r)]; }));
    const want = await Promise.all(pages.map(async ([u, r]) => partsOf(await r.clone().text())));
    if (want.some(w => !w.length)) throw new Error("sw: not the app's page");
    await Promise.all([...new Set([].concat(...want))].map(u => savePart(c, u)));
    for (const [u, r] of pages) await c.put(u, r);
    await Promise.all(OPTIONAL.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    // only the app's own old caches go: the downloaded AI models (WebLLM's webllm/*, Gemma 4 E4B's studyboard-ai-*) are gigabytes the
    // student agreed to download once, and an update must never throw them away
    for (const k of await caches.keys()) if (k !== CACHE && /^(studyboard|studioso)-v\d+$/.test(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === "POST" && url.origin === location.origin && /\/share-target$/.test(url.pathname)) { e.respondWith(sbcShare(req)); return; }
  if (req.method !== "GET" || !/^https?:$/.test(url.protocol)) return;
  if (req.headers.has("range") || req.headers.has("authorization")) return;
  const scope = new URL("./", location.href).pathname;
  const isApp = url.origin === location.origin && (url.pathname === scope || url.pathname === scope + "index.html");
  if (url.origin === location.origin && url.pathname.startsWith(scope + "website/")) return;
  // the Shop's recorded theme loops (stills/loop/*.mp4) stream from the network: a player asks for parts of them, which a kept copy can't answer
  if (url.origin === location.origin && url.pathname.startsWith(scope + "stills/loop/")) return;
  if (req.mode === "navigate" && url.origin === location.origin && !isApp) return;
  if (isApp || req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = isApp ? await unredirect(await c.match("./index.html")) : null;
      let saving = null;
      const net = fetch(req).then(r => { if (r.ok && r.type === "basic" && isApp) saving = savePage(c, r.clone()).catch(() => {}); return r; });
      e.waitUntil(net.then(() => saving, () => null));
      if (hit) return hit;
      try { return await unredirect(await timeout(net, 5000)); }
      catch (err) { return (await unredirect(await c.match("./index.html"))) || (await unredirect(await c.match("./"))) || Response.error(); }
    })());
    return;
  }
  if (isPart(url)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok && r.type === "basic") { const k = r.clone(); e.waitUntil((async () => { if (await isCode(k)) await c.put(req, k); })().catch(() => {})); }
      return r;
    })());
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok && r.type === "basic") c.put(req, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || Response.error();
    })());
    return;
  }
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
  }
});

// Reminders (Studyboard 1.11)
const SBR_ICON = "./icons/icon-192.png";
function sbrData(d) {
  d = d && typeof d === "object" ? d : {};
  const s = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
  return {sbRem: 1, rid: s(d.rid || d.tag, 200), taskId: s(d.taskId, 200), title: s(d.title, 200) || "Studyboard", body: s(d.body, 1000),
    url: s(d.url, 500), tok: s(d.tok, 100), api: s(d.api, 300), k: s(d.k, 1000)};
}
const sbrCheckin = d => /^r:k:/.test((d && d.rid) || "");
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {title: "Studyboard", body: e.data ? e.data.text() : ""}; }
  const data = sbrData(d);
  // A check-in after a planned block ("Did you get to …?", id r:k:…) carries its own answers
  const actions = sbrCheckin(data) ? [{action: "some", title: "Did Some"}, {action: "done", title: "Done"}] : [{action: "snooze", title: sbrSnoozeLabel(sbrSnoozeMin(data))}].concat(data.taskId ? [{action: "done", title: "Mark Done"}] : []);
  e.waitUntil(self.registration.showNotification(data.title, {body: data.body, tag: data.rid || undefined, data, icon: SBR_ICON, badge: SBR_ICON, actions, timestamp: Date.now()}));
});
// The browser renewed this device's subscription
self.addEventListener("pushsubscriptionchange", e => {
  const key = e.oldSubscription && e.oldSubscription.options && e.oldSubscription.options.applicationServerKey;
  if (!key) return;
  e.waitUntil(self.registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: key}).catch(() => {}));
});
async function sbrServer(d, action) {
  if (!d.api || !d.tok || !/^https:\/\//.test(d.api)) return false;
  const headers = {"Content-Type": "application/json"};
  if (d.k) { headers.apikey = d.k; if (/^eyJ/.test(d.k)) headers.Authorization = "Bearer " + d.k; }
  try {
    const r = await fetch(d.api, {method: "POST", headers, body: JSON.stringify({action, id: d.rid, tok: d.tok, minutes: sbrSnoozeMin(d)})});
    return r.ok;
  } catch (err) { return false; }
}
// How long Snooze waits: chosen in Reminders settings, carried in the reminder (or its link, for reminders sent by push)
function sbrSnoozeMin(d){
  let m = Number(d && d.sn);
  if (!(m > 0)) { try { m = Number(new URL(d.url).searchParams.get("sbsn")); } catch (err) { m = 0; } }
  return m >= 5 && m <= 1440 ? Math.round(m) : 60;
}
function sbrSnoozeLabel(m){ return m % 60 === 0 ? `Snooze ${m / 60} Hour${m === 60 ? "" : "s"}` : `Snooze ${m} Min`; }
self.addEventListener("notificationclick", e => {
  const n = e.notification, d = n.data || {};
  if (!d.sbRem) return;
  const act = e.action === "snooze" || e.action === "done" || e.action === "some" ? e.action : "open";
  n.close();
  e.waitUntil((async () => {
    const scope = self.registration.scope;
    const wins = (await self.clients.matchAll({type: "window", includeUncontrolled: true})).filter(c => c.url.startsWith(scope));
    const msg = {type: "sb-reminder", action: act, rid: d.rid, taskId: d.taskId, title: d.title, body: d.body, minutes: sbrSnoozeMin(d)};
    if (act !== "open") {
      // (Did Some is logged by the page: the server only knows Mark Done and Snooze)
      if (act !== "some" && await sbrServer(d, act)) {
        try {
          await self.registration.showNotification(act === "done" ? "Marked Done" : sbrSnoozeLabel(sbrSnoozeMin(d)).replace(/^Snooze/, "Snoozed for"), {body: d.title, tag: "sbr-ack", icon: SBR_ICON, silent: true});
          await new Promise(r => setTimeout(r, 4000));
          (await self.registration.getNotifications({tag: "sbr-ack"})).forEach(x => x.close());
        } catch (err) {}
        return;
      }
      if (wins.length) { wins[0].postMessage(msg); return; }
    } else if (wins.length) {
      const w = wins.find(c => c.focused) || wins[0];
      try { await w.focus(); } catch (err) {}
      w.postMessage(msg);
      return;
    }
    const url = new URL(scope);
    if (d.taskId) url.searchParams.set("sbtask", d.taskId);
    if (act !== "open") { url.searchParams.set("sbrem", act); if (d.rid) url.searchParams.set("sbrid", d.rid); }
    else if (sbrCheckin(d)) url.searchParams.set("sbrid", d.rid);
    await self.clients.openWindow(url.href);
  })());
});

// Windows 11 Widgets board
const SBW_TAG = "today";
const SBW_CACHE = typeof CACHE === "string" ? CACHE : "studyboard-v1";
const sbwUrl = rel => new URL(rel, self.registration.scope).href;
const SBW_DATA = sbwUrl("widgets/today-data.json"), SBW_TEMPLATE = sbwUrl("widgets/today-template.json");

async function sbwText(url, preferCache){
  const c = await caches.open(SBW_CACHE);
  if (preferCache) { const hit = await c.match(url); if (hit) return hit.text(); }
  try { const r = await fetch(url, {cache: "no-store"}); if (r.ok) { if (!preferCache) c.put(url, r.clone()); return r.text(); } } catch (e) {}
  const hit = await c.match(url);
  return hit ? hit.text() : "{}";
}
// Template from the network when possible (so updates arrive)
async function sbwPayload(def){
  const template = await sbwText((def && def.msAcTemplate) || SBW_TEMPLATE, false);
  const data = await sbwText(SBW_DATA, true);
  return {template, data};
}
async function sbwRender(widget){
  if (!self.widgets || !widget) return;
  await self.widgets.updateByTag(widget.definition.tag, await sbwPayload(widget.definition));
}
async function sbwRenderAll(){
  if (!self.widgets) return;
  const w = await self.widgets.getByTag(SBW_TAG);
  if (w && (!w.instances || w.instances.length)) await sbwRender(w);
}

if (self.widgets) {
  self.addEventListener("widgetinstall", e => e.waitUntil(sbwRender(e.widget)));
  self.addEventListener("widgetresume", e => e.waitUntil(sbwRender(e.widget)));
  self.addEventListener("widgetuninstall", () => {});
  self.addEventListener("activate", e => e.waitUntil(sbwRenderAll().catch(() => {})));
  self.addEventListener("widgetclick", e => {
    const verb = e.action || "open";
    let data = e.data;
    try { if (typeof data === "string") data = JSON.parse(data); } catch (err) { data = null; }
    const id = data && typeof data.id === "string" ? data.id.slice(0, 200) : "";
    e.waitUntil(sbwClick(verb, id));
  });
}
// Buttons on the widget
async function sbwClick(verb, id){
  const ok = ["open", "quickadd", "task", "done"].includes(verb) ? verb : "open";
  const wins = await self.clients.matchAll({type: "window", includeUncontrolled: false});
  const app = wins.find(c => !/[?&]widget=today/.test(c.url)) || wins[0];
  if (app && ok !== "open") { app.postMessage({type: "sb-widget-click", verb: ok, id}); if (ok !== "done" && app.focus) try { await app.focus(); } catch (e) {} return; }
  if (app && app.focus) { try { await app.focus(); return; } catch (e) {} }
  const q = ok === "quickadd" ? "?action=quickadd" : ok === "task" && id ? "?task=" + encodeURIComponent(id) : ok === "done" && id ? "?action=done&task=" + encodeURIComponent(id) : "?action=today";
  try { await self.clients.openWindow(sbwUrl("./") + q); } catch (e) {}
}
// Crash reports (ERROR-REPORTING.md)
self.addEventListener("message", e => {
  const m = e.data;
  if (m && m.type === "sb-sw-ping" && e.source && typeof e.source.postMessage === "function") { try { e.source.postMessage({type: "sb-sw-info", v: CACHE}); } catch (err) {} }
});
async function sbTell(err) {
  try {
    const cs = await self.clients.matchAll({type: "window"});
    const m = {type: "sb-sw-error", name: String((err && err.name) || "Error").slice(0, 40), msg: String((err && err.message) || err || "").slice(0, 200), stack: String((err && err.stack) || "").slice(0, 2000)};
    if (cs[0]) cs[0].postMessage(m);
  } catch (e) {}
}
self.addEventListener("error", e => { sbTell(e.error || e.message); });
self.addEventListener("unhandledrejection", e => { sbTell(e.reason); });
// The page's latest Today data (see modules/70-widgets.js)
self.addEventListener("message", e => {
  const m = e.data;
  if (!e.source || typeof e.source.url !== "string" || !e.source.url.startsWith(self.registration.scope)) return;
  if (!m || m.type !== "sb-widget-data" || !m.data || typeof m.data !== "object") return;
  let text; try { text = JSON.stringify(m.data); } catch (err) { return; }
  if (text.length > 100000) return;
  e.waitUntil((async () => {
    const c = await caches.open(SBW_CACHE);
    await c.put(SBW_DATA, new Response(text, {headers: {"Content-Type": "application/json"}}));
    await sbwRenderAll();
  })().catch(() => {}));
});

// Quick capture
const SBC_STAGE = "sb-capture-stage", SBC_FILES = 10, SBC_BYTES = 15 * 1048576, SBC_TTL = 10 * 60 * 1000, SBC_IMG = /^image\/(png|jpe?g|webp|gif|heic|heif|avif|bmp)$/i;
async function sbcSweep(c) {
  const now = Date.now();
  for (const k of await c.keys()) {
    const m = k.url.match(/__share\/([a-z0-9]+)\//);
    if (m && now - parseInt(m[1].slice(0, 8), 36) > SBC_TTL) await c.delete(k);
  }
}
async function sbcShare(req) {
  const base = new URL("./", self.registration.scope).href;
  const go = q => Response.redirect(base + "?share=1" + q, 303);
  try {
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return go("&err=type");
    if (Number(req.headers.get("content-length") || 0) > SBC_FILES * SBC_BYTES + 1048576) return go("&err=big");
    const fd = await req.formData();
    const str = (k, n) => { const v = fd.get(k); return typeof v === "string" ? v.slice(0, n) : ""; };
    const all = fd.getAll("files").filter(f => f && typeof f === "object" && typeof f.size === "number");
    if (all.length > SBC_FILES) return go("&err=many");
    if (all.some(f => f.size > SBC_BYTES)) return go("&err=big");
    const files = all.filter(f => SBC_IMG.test(f.type || ""));
    const id = Date.now().toString(36).padStart(8, "0") + Math.random().toString(36).slice(2, 8);
    const c = await caches.open(SBC_STAGE);
    await sbcSweep(c);
    await c.put(base + "__share/" + id + "/meta", new Response(JSON.stringify({title: str("title", 300), text: str("text", 4000), url: str("url", 500), n: files.length, skipped: all.length - files.length}), {headers: {"content-type": "application/json"}}));
    for (let i = 0; i < files.length; i++) {
      await c.put(base + "__share/" + id + "/f" + i, new Response(files[i], {headers: {"content-type": files[i].type, "x-name": encodeURIComponent(String(files[i].name || "shared").slice(0, 120))}}));
    }
    return go("&sw=" + id);
  } catch (err) { return go("&err=fail"); }
}

/* Gemma 4 E4B, the stronger on-device AI (src/js/01-ai-device.js): downloaded by the browser itself with Background Fetch in Chrome
   and Edge, so it carries on after the tab is closed and resumes after a lost connection. The model file comes in 64 MB parts
   (Range requests); each part is stored in the "studyboard-ai-e4b" cache under its own key (<url>?studyboard-part=N), where the page reads it. Parts already
   stored are kept if the rest fails, and the page fetches whatever is missing next time. */
const E4B_CACHE = "studyboard-ai-e4b", E4B_PART = 64 * 1024 * 1024;
async function e4bStore(reg){
  const cache = await caches.open(E4B_CACHE), recs = await reg.matchAll();
  for (const rec of recs) {
    try {
      const res = await rec.responseReady, m = /bytes=(\d+)-(\d+)/.exec(rec.request.headers.get("Range") || "");
      if (!m || !(res.status === 206 || res.status === 200)) continue;
      const a = Number(m[1]), b = Number(m[2]), blob = await res.blob();
      if (blob.size !== b - a + 1) continue;
      const url = rec.request.url.split(/[?#]/)[0];
      await cache.put(new Request(url + "?studyboard-part=" + Math.floor(a / E4B_PART)), new Response(blob, {headers: {"Content-Length": String(blob.size)}}));
    } catch (e) {}
  }
}
self.addEventListener("backgroundfetchsuccess", e => { if (e.registration.id !== "studyboard-ai-e4b") return; e.waitUntil((async () => { await e4bStore(e.registration); try { await e.updateUI({title: "Studyboard's free AI is downloaded"}); } catch (x) {} })()); });
self.addEventListener("backgroundfetchfail", e => { if (e.registration.id !== "studyboard-ai-e4b") return; e.waitUntil(e4bStore(e.registration)); });
self.addEventListener("backgroundfetchclick", e => { if (e.registration.id !== "studyboard-ai-e4b") return; e.waitUntil(self.clients.openWindow("./")); });
