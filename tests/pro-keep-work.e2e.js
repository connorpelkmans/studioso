// node tests/pro-keep-work.e2e.js
/* Work that finishes late, or while something else is going on, never takes the student's own work with it: Undo in the reader, a class
   renamed while its summary is written, a photo still uploading when the page is left, slides kept with a class, files from a folder that
   isn't watched any more, a recorder closed while the microphone is being asked for. And uploads to Google Drive and OneDrive, a
   linked calendar that never changes, printing a later week, and an emptied list of sites to block. */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const A = "u/test/slides.pdf", PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const TEXT = "Osmosis moves water across the membrane. ".repeat(20), AT = Date.parse("2026-10-05T14:00:00Z");
const pdf = (id, name, courseId, more) => Object.assign({id, name, courseId, folderId: "notes", kind: "file", taskIds: [], desc: "", url: "", created: 1, updated: 1, revs: [{assetId: A, size: 9000, type: "application/pdf", at: 1, name}]}, more);
const lec = (id, name, sum, more) => Object.assign({id, name, courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", created: AT, updated: 1, dur: 600, revs: [], tr: {text: TEXT, at: 1}, lec: {sum}}, more);
const watched = (id, more) => Object.assign({id, name: id + ".pdf", courseId: "c1", folderId: "notes", kind: "cloud", taskIds: [], desc: "", url: "https://1drv.ms/" + id, created: 1, updated: 1, revs: [], cloud: {p: "microsoft", id: "it" + id, name: id + ".pdf", url: "https://1drv.ms/" + id, w: "wf1", path: ""}}, more);
const pic = (id, back, i) => ({id, front: "", back, box: 0, due: "", seen: 0, right: 0, wrong: 0, img: {k: "i:pic1", m: [[0.1, 0.1, 0.1, 0.1], [0.5, 0.5, 0.1, 0.1], [0.8, 0.1, 0.1, 0.1]], i, w: 100, h: 100, src: "Heart"}});
const SEED = {v: 2, updated: 1, notes: [], decks: [{id: "d1", name: "Heart", courseId: "c1", created: 1, cards: [pic("k1", "Pulmonary vein", 0), pic("k2", "Pulmonary vein", 1), pic("k3", "Aorta", 2)]}],
  tasks: [{id: "t1", title: "Essay", type: "Assignment", due: "2026-10-22", courseId: "c1", status: "todo", created: 1}],
  courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}, {id: "c2", name: "Chemistry", code: "CHEM101", color: "#c2410c"}],
  settings: {capacity: 15, cloud: {save: "microsoft", watch: [{id: "wf1", name: "School", item: "f1"}]}},
  files: [pdf("S1", "Membranes.pdf", "c1", {xp: [{id: "x1", a: A, p: 1001, after: 1, kind: "blank"}]}), pdf("F1", "Reading.pdf", "c1"), pdf("F2", "Chem Reading.pdf", "c2"),
    lec("L1", "Lecture 1", "", {lec: {sum: "", att: [{k: "file", id: "F1"}, {k: "file", id: "F2"}]}}), lec("L2", "Lecture 2", "SUMMARY OF TWO"),
    watched("W1", {hl: [{id: "h1", a: "itW1", p: 1, m: "", r: [[0.1, 0.1, 0.2, 0.02]], t: "Osmosis", cm: "my comment", c: "yellow", at: 5}]}), watched("W2")]};

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    const mk = await browser.newPage();
    await mk.setContent(["Osmosis and Tonicity explain water", "Diffusion and carrier proteins"].map(t => `<div style="page-break-after:always;font:28px sans-serif">${t}</div>`).join(""));
    const PDF = (await mk.pdf({format: "A5", landscape: true})).toString("base64"); await mk.close();
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, timezoneId: "America/New_York", locale: "en-US", permissions: ["microphone"], serviceWorkers: "block"});
    await ctx.route(u => !/^http:\/\/127\.0\.0\.1/.test(u.href) && !/^(blob|data):/.test(u.href), r => r.abort());
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studioso:tour", "done"); } } catch (e) {}
      const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { const b = new Blob([Uint8Array.from(atob(seed.pdf), c => c.charCodeAt(0))], {type: "application/pdf"}); r.result.transaction("f", "readwrite").objectStore("f").put({blob: b, size: b.size, type: b.type, at: Date.now()}, "u/test/slides.pdf"); };
    }, Object.assign({}, SEED, {pdf: PDF}));
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.clock.install({time: new Date("2026-10-06T10:00:00-04:00")});
    const ready = async () => { await page.waitForFunction(() => window.__sbAvail && document.readyState === "complete", null, {timeout: 20000}); await page.waitForTimeout(600); };
    await page.goto(base); await ready();
    const act = (a, id, ds) => page.evaluate(([a, id, ds]) => { const b = document.createElement("button"); b.dataset.act = a; if (id != null) b.dataset.id = id; Object.assign(b.dataset, ds || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, id, ds]);
    const file = id => page.evaluate(id => window.__sbProStudy.state().files[id] || null, id), toasts = () => page.evaluate(() => [...document.querySelectorAll(".toast")].map(x => x.textContent).join(" | "));
    const shut = async () => { await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(250); };

    /* The reader: Undo takes back the highlight, not the comment written after it */
    await page.evaluate(() => window.SBPRO.openReader("S1", 1, {pageView: true}));
    await page.waitForSelector(".pdr-page .textLayer span", {timeout: 15000}); await page.waitForTimeout(500);
    await page.evaluate(() => { const sp = document.querySelector(".pdr-page .textLayer span"), r = document.createRange(); r.selectNodeContents(sp); const s = getSelection(); s.removeAllRanges(); s.addRange(r); sp.dispatchEvent(new MouseEvent("mouseup", {bubbles: true})); });
    await page.click('.pdr-pop [data-act="pdr-hl-add"]'); await page.waitForTimeout(200);
    await page.click("#pdrCmBtn"); const b = await page.locator(".pdr-page").first().boundingBox(); await page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.5);
    await page.fill("#pdrCm", "Ask about this one"); await page.click('.pdr-cmf button[type="submit"]'); await page.waitForTimeout(300);
    await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press("Control+z"); await page.waitForTimeout(300);
    let hl = (await file("S1")).hl; ok(hl.length === 1 && hl[0].cm === "Ask about this one", "Undo takes the highlight back and leaves the comment written after it");
    await page.click("#pdrSideBtn"); await page.click('.pdr-list li [data-act="pdr-hl-note"]'); await page.waitForTimeout(300);
    const nt = await page.evaluate(() => Object.values(window.__sbProStudy.state().notes).map(x => x.text)); ok(nt.length === 1 && /^Ask about this one\n/.test(nt[0]), "a note made from a comment has the comment in it: " + JSON.stringify(nt));
    await shut();

    /* A class: renamed while its summary is written, its files picked again, its slides opened, another class open when it's done */
    await act("lec-view", "L1"); await page.waitForSelector(".lec-view"); await act("lec-ren", "L1"); await page.waitForTimeout(400);
    await page.evaluate(() => { const P = window.__sbProStudy, f = P.state().files.L1; P.applyChanges([{kind: "file", id: "L1", after: Object.assign(P.clone(f), {lec: Object.assign({}, f.lec, {sum: "THE SUMMARY", note: "nX"})})}], ""); });
    await page.locator("input:visible").last().fill("Osmosis Class"); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    let L = await file("L1"); ok(L.name === "Osmosis Class" && L.lec.sum === "THE SUMMARY" && L.lec.note === "nX", "a class renamed while its summary was being written keeps the summary and its notes");
    await act("lec-att-pick", "L1"); await page.waitForSelector("#lecAttOk"); const offered = await page.$$eval("[data-att]", x => x.map(i => i.dataset.att));
    await page.click("#lecAttOk"); await page.waitForTimeout(400);
    ok(!offered.includes("file:F2") && (await file("L1")).lec.att.map(a => a.id).join() === "F1,F2", "Done on Files for This Class keeps the ones it didn't list");
    await shut(); await act("lec-view", "L2"); await page.waitForSelector(".lec-view"); await page.evaluate(() => window.SBLEC.redraw("L1"));
    ok(await page.evaluate(() => document.querySelector(".lec-view").dataset.id) === "L2", "work finishing for one class doesn't draw over another one that's open");
    await shut(); await act("lec-mine-slides", "S1"); await page.waitForSelector(".pdr-page canvas", {timeout: 15000});
    ok(await page.evaluate(() => window.__sbProStudy.reader().deck) === true, "a class's slides open as slides, with the pages added to them"); await shut();

    /* The recorder closed while the microphone is being asked for */
    await page.evaluate(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__ms = []; navigator.mediaDevices.getUserMedia = async c => { await new Promise(r => { window.__mic = r; }); const s = await g(c); window.__ms.push(s); return s; }; });
    const recorder = async () => { await act("lec-open", null, {go: "rec", course: "c1"}); await page.waitForSelector('[data-act="lec-start"]'); await page.uncheck("#lecCap").catch(() => {}); };
    await recorder(); await page.click('[data-act="lec-start"]'); await page.waitForFunction(() => window.__mic); await page.click('.lec-foot [data-act="close"]'); await page.waitForTimeout(300);
    await recorder(); await page.evaluate(() => window.__mic()); await page.waitForFunction(() => window.__ms.length === 1); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__sbProStudy.rec().view === "setup" && window.__ms[0].getTracks().every(t => t.readyState === "ended")), "Cancel while the microphone is asked for: nothing records, and the microphone is off again"); await shut();

    /* Take Notes: photos kept in OneDrive */
    const cloud = () => page.evaluate(() => { const C = window.__sbCloud; let k = 0; window.__urls = []; window.__go = null;
      C.T.transport = async b => ({ok: true, status: 200, data: b.action === "token" ? {access: "a", expires_in: 3000} : {accounts: [{provider: "microsoft", status: "ok", account: "x"}, {provider: "google", status: "ok", account: "g"}], providers: {microsoft: 1, google: 1}}});
      C.T.fetch = async (u, o) => { const m = (o && o.method) || "GET"; window.__urls.push(m + " " + decodeURIComponent(u)); const J = (j, st) => new Response(JSON.stringify(j), {status: st || 200, headers: {"content-type": "application/json"}});
        if (/googleapis/.test(u)) { if (m === "GET") return J({files: []}); if (!/upload/.test(u)) return J({id: "folder" + ++k});
          const p = (/"parents":\["([^"]+)"\]/.exec(await o.body.text()) || [])[1]; return (window.__dead || []).includes(p) ? J({error: {message: "not found"}}, 404) : J({id: "g" + ++k, name: "x"}); }
        if (m !== "GET" && window.__hold) await new Promise(r => { window.__go = r; });
        if (/content/.test(u) && m === "GET") return new Response(Uint8Array.from(atob(window.__png), c => c.charCodeAt(0)), {status: 200});
        return J({id: "ph" + ++k, name: "Board photo.jpg", size: 500, file: {mimeType: "image/jpeg"}, webUrl: "https://1drv.ms/i"}); };
      C.setCache({accounts: [{provider: "microsoft", status: "ok", account: "x"}, {provider: "google", status: "ok", account: "g"}], providers: {microsoft: 1, google: 1}}); });
    const boot = async () => { await page.evaluate(p => { window.__png = p; }, PNG.toString("base64")); await cloud(); };
    await boot();
    const photo = () => page.setInputFiles("#lnPhoto", {name: "board.png", mimeType: "image/png", buffer: PNG}), noteDoc = () => page.evaluate(() => { const x = Object.values(window.__sbProStudy.state().notes).find(x => x.doc); return x ? {id: x.id, doc: x.doc} : null; });
    await page.evaluate(() => window.SBLNOTES.open({newIn: "c1", title: "My page"})); await page.waitForSelector("#lnDoc"); await page.waitForTimeout(300); await page.click("#lnDoc"); await page.keyboard.type("Heart cycle");
    await page.evaluate(() => { window.__hold = true; }); await photo(); await page.waitForFunction(() => window.__go); await page.click('[data-act="ln-done"]'); await page.waitForTimeout(400);
    await page.evaluate(() => { window.__hold = false; window.__go(); }); await page.waitForTimeout(700);
    let N = await noteDoc(); ok(N && /Heart cycle/.test(N.doc) && (N.doc.match(/data-file/g) || []).length === 1, "a photo still uploading when Done is pressed goes at the end of the page it was for");
    await page.reload(); await ready(); await boot();
    await page.evaluate(id => window.SBLNOTES.open({noteId: id}), N.id); await page.waitForSelector("#lnDoc");
    await page.waitForFunction(() => { const i = document.querySelector("#lnDoc img[data-file]"); return i && i.naturalWidth > 0; }, null, {timeout: 8000}).catch(() => {});
    ok(await page.evaluate(() => { const i = document.querySelector("#lnDoc img[data-file]"), f = i && i.closest("figure"); return !!i && i.naturalWidth > 0 && !!f.querySelector(".ln-fig-x") && f.querySelector("figcaption").isContentEditable; }), "opened again later, a photo kept in OneDrive shows, with Remove and a caption to type in");
    await page.click('[data-act="ln-done"]'); await page.waitForTimeout(300); await shut();

    /* OneDrive and Google Drive */
    const up = (p, name) => page.evaluate(async ([p, name]) => { window.__urls = []; try { await window.SBCLOUD.saveBlob(p, new Blob(["hello"]), name, {courseId: "c1", folderId: "notes"}); } catch (e) { return "error: " + e.message; } return window.__urls; }, [p, name]);
    const od = await up("microsoft", "Chapter 3 - The Structure and Function of Large Biological Molecules, Lecture Slides Fall 2026.pdf");
    ok(/\/Chapter 3 - The Structure[^/]*\.pdf:/.test(String(od)), "a long file name keeps its .pdf in OneDrive");
    await up("google", "a.txt"); await page.evaluate(() => { window.__dead = ["folder1", "folder2", "folder3", "folder4", "folder5", "folder6"].filter(x => JSON.stringify(localStorage).includes(x)); });
    const dead = await page.evaluate(() => window.__dead.length), again = await up("google", "b.txt");
    ok(dead > 0 && Array.isArray(again), "a Studyboard folder deleted in Google Drive is made again, and the file is saved: " + again);

    /* Stop Watching: a file worked on stays */
    await act("cl-unwatch", "wf1"); await page.waitForTimeout(400);
    const W = await file("W1"); ok(W && W.hl[0].cm === "my comment" && !(await file("W2")) && /The file you've worked on stays here\./.test(await toasts()), "Stop Watching keeps the file with a comment on it, and says so: " + await toasts());

    /* Label practice: two spots with the same label */
    await act("pro-dp-open", "d1"); await page.click('#dlg [data-dp-lab="k1"]'); await page.click('#dlg [data-dp-spot="k2"]'); await page.waitForTimeout(200);
    ok(/^Right/.test((await page.textContent("#dlg .dp-msg")).trim()), "the same label twice on a picture is right on either spot"); await shut();
    /* A picture with a see-through background */
    const px = await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 300; c.height = 200; c.getContext("2d").fillText("Mitochondria", 50, 100); const it = await window.SBPRO.scanImage(await new Promise(r => c.toBlob(r, "image/png")), "x"), bm = await createImageBitmap(it.blob), d = document.createElement("canvas"); d.width = bm.width; d.height = bm.height; const y = d.getContext("2d"); y.drawImage(bm, 0, 0); return [...y.getImageData(5, 5, 1, 1).data]; });
    ok(px.slice(0, 3).every(v => v > 245), "a see-through picture is on white, not black");

    /* An emptied list of sites */
    const sites = async set => { await act("pro-blk-sites"); await page.waitForSelector('#dlg textarea[name="sites"]'); const v = await page.inputValue('#dlg textarea[name="sites"]');
      if (set != null) { await page.fill('#dlg textarea[name="sites"]', set); await page.click("#dlg [data-submit]"); await page.waitForTimeout(300); } await shut(); return v.split("\n").filter(Boolean).length; };
    const first = await sites(""), then = await sites("example.com"), last = await sites();
    ok(first > 1 && then === 0 && last === 1, `a list never set has the suggested sites, and one that's emptied stays empty: ${first}, ${then}, ${last}`);

    /* Two weeks on: Print starts at this week, and a linked calendar that never changes still has its events */
    await act("pro-pr-open", "week"); await page.waitForSelector(".pr-body"); await page.waitForTimeout(300); await page.evaluate(() => { window.print = () => {}; }); await page.click('[data-act="pro-pr-go"]'); await page.waitForTimeout(1200); await shut();
    await page.evaluate(async () => {
      const C = window.__sbProStudy.calsync, ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:Work\r\nBEGIN:VEVENT\r\nUID:w1\r\nDTSTART:20261007T170000\r\nDTEND:20261007T210000\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:Shift\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
      window.__asked = []; C.LN.fetcher = async (u, memo) => { window.__asked.push(!!memo); return memo && memo.hash === "h1" ? {unchanged: true} : {text: ics, hash: "h1", etag: ""}; }; });
    await act("cal-sync"); await page.waitForTimeout(400); await page.click('[data-cs-app="icloud"]'); await page.waitForTimeout(300); await page.fill("#clUrl", "https://calendar.example.com/work.ics"); await page.keyboard.press("Enter"); await page.waitForTimeout(700); await shut();
    const shifts = from => page.evaluate(from => Object.values(window.__sbProStudy.state().events || {}).filter(e => /Shift/.test(e.title) && e.date >= from).length, from);
    ok(await shifts("2026-10-06") >= 6, "six weeks of a weekly shift come in");
    await page.clock.setSystemTime(new Date("2026-12-01T10:00:00-05:00")); await page.evaluate(() => window.__sbProStudy.calsync.linkSync({quiet: true})); await page.waitForTimeout(300);
    ok(await shifts("2026-12-01") >= 6, "eight weeks later the calendar hasn't changed, and the next six weeks are there");
    await page.evaluate(() => { window.__asked = []; return window.__sbProStudy.calsync.linkSync({quiet: true}); }); ok((await page.evaluate(() => window.__asked)).every(x => x), "read again the same day, it only asks whether it changed");
    await act("pro-pr-open", "week"); await page.waitForSelector(".pr-body"); await page.waitForTimeout(300);
    const wk = await page.evaluate(() => [...document.querySelectorAll(".pr-body select")].map(s => s.selectedOptions[0] && s.selectedOptions[0].text).join()); ok(/Nov 30 to Dec 6/.test(wk), "Print opens on this week, not the one printed last: " + wk);
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`pro-keep-work.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
