// node tests/upload-theme-packs.test.js
// The theme-pack uploader against a fake Storage server that misbehaves the way Supabase/Cloudflare do on a bad day:
// 520s and 503s, a dropped connection, a request that stalls, an upload that says "done" but doesn't land. Every pack must end
// up in the bucket at the right size, manifest.json last, and a run that can't get there must fail loudly.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http"), assert = require("assert");
const { spawn } = require("child_process");
const SCRIPT = path.join(__dirname, "..", "scripts", "upload-theme-packs.mjs");

function packsDir(n) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "packs-")), packs = {};
  for (let i = 0; i < n; i++) {
    const id = `p${i}`, sha = String(i).padStart(64, "a");
    fs.mkdirSync(path.join(d, id));
    fs.writeFileSync(path.join(d, id, `${sha}.json`), JSON.stringify({ id, art: "x".repeat(100 + i * 37) }));
    packs[id] = { sha };
  }
  fs.writeFileSync(path.join(d, "manifest.json"), JSON.stringify({ v: 1, packs }));
  return d;
}

// a fake Storage API; `trouble(req, kind, name)` may answer "520", "503", "drop", "stall", "lose" (say ok, store nothing) or nothing
function fakeStorage(trouble, start = new Map()) {
  const objects = new Map(start), log = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", c => chunks.push(c)).on("end", () => {
      const body = Buffer.concat(chunks), u = new URL(req.url, "http://x");
      let kind = "", name = "";
      if (u.pathname === "/storage/v1/bucket/theme-packs") kind = "bucket";
      else if (u.pathname === "/storage/v1/object/list/theme-packs") { kind = "list"; name = JSON.parse(body).prefix; }
      else if (u.pathname.startsWith("/storage/v1/object/authenticated/theme-packs/")) { kind = "get"; name = u.pathname.slice(45); }
      else if (u.pathname.startsWith("/storage/v1/object/theme-packs/")) { kind = "put"; name = u.pathname.slice(31); }
      log.push(`${kind} ${name}`);
      const t = trouble(req, kind, name);
      if (t === "520" || t === "503") { res.writeHead(Number(t)); return res.end("<html>cloudflare</html>"); }
      if (t === "drop") return req.socket.destroy();
      if (t === "stall") return;   // never answers; the client's time limit has to end it
      const json = (s, o) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
      if (kind === "bucket") return json(200, { id: "theme-packs", public: false });
      if (kind === "list") {
        const rows = [...objects].filter(([k]) => k.startsWith(name + "/")).map(([k, v]) => ({ name: k.slice(name.length + 1), id: "u-" + k, metadata: { size: v.length } }));
        return json(200, rows);
      }
      if (kind === "put") {
        if (objects.has(name) && req.headers["x-upsert"] !== "true") return json(409, { error: "Duplicate", message: "The resource already exists" });
        if (t !== "lose") objects.set(name, body);
        return json(200, { Key: "theme-packs/" + name });
      }
      if (kind === "get") { if (!objects.has(name)) return json(404, {}); res.writeHead(200); return res.end(objects.get(name)); }
      json(404, {});
    });
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r({ server, objects, log, url: `http://127.0.0.1:${server.address().port}` })));
}

function run(url, dir) {
  return new Promise(r => {
    const p = spawn(process.execPath, [SCRIPT], { env: { ...process.env, SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: "k", THEME_PACKS_DIR: dir, THEME_PACKS_WAIT_MS: "5", THEME_PACKS_TIMEOUT_MS: "300", THEME_PACKS_TRIES: "5" } });
    let out = ""; p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d);
    p.on("close", code => r({ code, out }));
  });
}
const allThere = (dir, objects) => {
  const m = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json")));
  for (const [id, p] of Object.entries(m.packs)) { const f = `${id}/${p.sha}.json`; assert(objects.get(f)?.equals(fs.readFileSync(path.join(dir, f))), `${f} not in the bucket intact`); }
  assert(objects.get("manifest.json")?.equals(fs.readFileSync(path.join(dir, "manifest.json"))), "manifest.json not in the bucket");
};

let n = 0;
const t = async (name, fn) => { await fn(); n++; console.log("ok -", name); };
(async () => {
  await t("a clean run uploads every pack, then the manifest last", async () => {
    const dir = packsDir(12), s = await fakeStorage(() => null);
    const r = await run(s.url, dir); s.server.close();
    assert.strictEqual(r.code, 0, r.out); allThere(dir, s.objects);
    const puts = s.log.filter(l => l.startsWith("put "));
    assert.strictEqual(puts[puts.length - 1], "put manifest.json", "manifest.json must be the last upload");
    assert.match(r.out, /12 uploaded, 0 already there, all 12 confirmed/);
  });

  await t("packs already in the bucket aren't sent again", async () => {
    const dir = packsDir(6), s0 = await fakeStorage(() => null);
    await run(s0.url, dir); s0.server.close();
    const s = await fakeStorage(() => null, s0.objects);
    const r = await run(s.url, dir); s.server.close();
    assert.strictEqual(r.code, 0, r.out);
    assert.deepStrictEqual(s.log.filter(l => l.startsWith("put ")), ["put manifest.json"]);
    assert.match(r.out, /0 uploaded, 6 already there/);
  });

  await t("520s, 503s, dropped connections and stalls on every kind of request are ridden out", async () => {
    const dir = packsDir(15), seen = new Map();
    // the first two tries of every request go wrong, each in a different way
    const s = await fakeStorage((req, kind, name) => { const k = kind + name, c = (seen.get(k) || 0) + 1; seen.set(k, c); return c > 2 ? null : ["520", "503", "drop", "stall"][(c + name.length) % 4]; });
    const r = await run(s.url, dir); s.server.close();
    assert.strictEqual(r.code, 0, r.out); allThere(dir, s.objects);
    assert.match(r.out, /trying again/);
  });

  await t("an upload that answers 'ok' but doesn't land is caught by the check and sent again", async () => {
    const dir = packsDir(5); let lost = 0;
    const s = await fakeStorage((req, kind, name) => kind === "put" && name === "p3/" + "3".padStart(64, "a") + ".json" && lost++ === 0 ? "lose" : null);
    const r = await run(s.url, dir); s.server.close();
    assert.strictEqual(r.code, 0, r.out); allThere(dir, s.objects);
    assert.match(r.out, /not confirmed yet, sending again: p3\//);
  });

  await t("a pack stored at the wrong size is replaced", async () => {
    const dir = packsDir(3), f = "p1/" + "1".padStart(64, "a") + ".json";
    const s = await fakeStorage(() => null, new Map([[f, Buffer.from("{broken")]]));
    const r = await run(s.url, dir); s.server.close();
    assert.strictEqual(r.code, 0, r.out); allThere(dir, s.objects);
  });

  await t("a server that never recovers fails the run, and the manifest is never replaced", async () => {
    const dir = packsDir(4), s = await fakeStorage((req, kind, name) => kind === "put" && name.startsWith("p2/") ? "520" : null);
    const r = await run(s.url, dir); s.server.close();
    assert.notStrictEqual(r.code, 0, "the run should fail");
    assert.match(r.out, /p2\/.*520/);
    assert(!s.objects.has("manifest.json"), "manifest.json must not go up while a pack is missing");
  });
  console.log(`${n} theme-pack upload checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
