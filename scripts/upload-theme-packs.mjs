#!/usr/bin/env node
// node scripts/upload-theme-packs.mjs [--dry-run]
// Uploads the Pro content packs (theme-packs/, made by `node scripts/theme-packs.js` or `node scripts/csp.js`) to the private
// Storage bucket "theme-packs" that the theme-pack edge function hands out short-lived links to (THEME-PACKS.md). Run it each time
// you publish a new version of the app, BEFORE the new app goes out: the new app asks for its packs by their SHA-256.
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment (the service role key: keep it out of the repo and the app).
// Makes the bucket (private) if it isn't there. Packs already uploaded are left as they are (a pack's name is its SHA-256, so it
// never changes); older versions stay, so an app that hasn't updated yet still gets its own. manifest.json is replaced.
//
// Built to survive a bad moment at Supabase or Cloudflare (a 520, a 503, a dropped connection, a stalled request):
//  - every request has a time limit and is tried again with growing waits on a network error, a timeout, 408, 425, 429 or any 5xx;
//  - it first lists what the bucket already holds, so a normal run sends only the new packs, not all 14 MB again;
//  - after uploading it lists the bucket again and checks every pack is there at the right size, re-sending any that isn't;
//  - manifest.json goes up last, only once every pack it names is confirmed, and is read back to check it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = process.env.THEME_PACKS_DIR || path.join(root, "theme-packs"), BUCKET = "theme-packs";
const dry = process.argv.includes("--dry-run");
const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
// tunable for tests
const TRIES = Number(process.env.THEME_PACKS_TRIES || 7), WAIT_MS = Number(process.env.THEME_PACKS_WAIT_MS || 2000);
const TIMEOUT_MS = Number(process.env.THEME_PACKS_TIMEOUT_MS || 60000), PARALLEL = 4;
if (!fs.existsSync(path.join(dir, "manifest.json"))) { console.error("theme-packs/manifest.json is missing: run node scripts/theme-packs.js first"); process.exit(1); }
if (!dry && (!/^https?:\/\//.test(url) || !key)) { console.error("Set SUPABASE_URL (https://<project>.supabase.co) and SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const H = { apikey: key, Authorization: `Bearer ${key}` };
const manifestBytes = fs.readFileSync(path.join(dir, "manifest.json"));
const manifest = JSON.parse(manifestBytes.toString("utf8"));
const packs = Object.entries(manifest.packs).map(([id, p]) => {
  const f = `${id}/${p.sha}.json`;
  return { id, f, body: fs.readFileSync(path.join(dir, f)) };
});

const sleep = ms => new Promise(r => setTimeout(r, ms));
const passing = s => s === 408 || s === 425 || s === 429 || s >= 500;
// fetch, tried again on anything that may pass by itself; answers the last response (or throws the last network error)
async function call(label, u, opts = {}) {
  let last;
  for (let i = 1; i <= TRIES; i++) {
    try {
      const r = await fetch(u, { ...opts, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!passing(r.status) || i === TRIES) return r;
      last = new Error(`${label}: ${r.status}`);
      await r.arrayBuffer().catch(() => {});
    } catch (e) {
      last = new Error(`${label}: ${e.name === "TimeoutError" ? "timed out" : e.cause?.code || e.message}`);
      if (i === TRIES) throw last;
    }
    const wait = Math.min(WAIT_MS * 2 ** (i - 1), 60000) * (0.75 + Math.random() / 2);
    console.log(`  ${last.message}; trying again in ${Math.round(wait / 100) / 10}s (${i}/${TRIES - 1})`);
    await sleep(wait);
  }
  throw last;
}
// run fn over items, a few at a time
async function each(items, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, async () => { while (next < items.length) await fn(items[next++]); }));
}

// every object in one pack's folder: name -> size
async function folder(id) {
  const out = new Map();
  for (let offset = 0; ; offset += 1000) {
    const r = await call(`listing ${id}/`, `${url}/storage/v1/object/list/${BUCKET}`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: id, limit: 1000, offset }) });
    if (!r.ok) throw new Error(`couldn't list ${id}/: ${r.status} ${(await r.text().catch(() => "")).slice(0, 200)}`);
    const rows = await r.json();
    for (const o of rows) if (o && o.id && o.name) out.set(`${id}/${o.name}`, Number(o.metadata?.size ?? o.metadata?.contentLength ?? -1));
    if (rows.length < 1000) return out;
  }
}
async function inBucket() {
  const all = new Map();
  await each([...new Set(packs.map(p => p.id))], async id => { for (const [k, v] of await folder(id)) all.set(k, v); });
  return all;
}
async function put(p, upsert) {
  const r = await call(`upload of ${p.f}`, `${url}/storage/v1/object/${BUCKET}/${p.f}`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": upsert ? "true" : "false", "cache-control": "max-age=31536000, immutable" }, body: p.body });
  if (r.ok) return "up";
  const text = await r.text().catch(() => "");
  if (r.status === 409 || /already exists|Duplicate/i.test(text)) return "had";   // a try that timed out may have landed after all
  throw new Error(`upload of ${p.f} failed: ${r.status} ${text.slice(0, 200)}`);
}

async function main(){
  if (dry) { console.log(`would upload ${packs.length} packs and manifest.json to the private bucket "${BUCKET}"`); return; }
  // the bucket, private
  const b = await call("reading the bucket", `${url}/storage/v1/bucket/${BUCKET}`, { headers: H });
  if (b.status === 404 || b.status === 400) {
    const r = await call("making the bucket", `${url}/storage/v1/bucket`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 20 * 1024 * 1024, allowed_mime_types: ["application/json"] }) });
    if (!r.ok && r.status !== 409) throw new Error(`couldn't make the bucket: ${r.status} ${await r.text()}`);
    console.log(`made the private bucket "${BUCKET}"`);
  } else if (b.ok) {
    const info = await b.json();
    if (info.public) throw new Error(`the bucket "${BUCKET}" is public: make it private in the dashboard (Storage) first`);
  } else throw new Error(`couldn't read the bucket: ${b.status}`);

  // send only what isn't there yet
  const have = await inBucket();
  const todo = packs.filter(p => have.get(p.f) !== p.body.length);
  let up = 0;
  await each(todo, async p => { if (await put(p, have.has(p.f)) === "up") up++; });

  // check every pack the manifest will name is really there, at its size; re-send any that isn't, then check again
  for (let round = 1; ; round++) {
    const now = await inBucket();
    const bad = packs.filter(p => now.get(p.f) !== p.body.length);
    if (!bad.length) break;
    if (round === 3) throw new Error(`still missing or the wrong size after uploading: ${bad.map(p => p.f).join(", ")}`);
    console.log(`  ${bad.length} pack(s) not confirmed yet, sending again: ${bad.map(p => p.f).join(", ")}`);
    await each(bad, p => put(p, true));
    await sleep(WAIT_MS);
  }

  // the manifest last, then read it back
  const m = await call("upload of manifest.json", `${url}/storage/v1/object/${BUCKET}/manifest.json`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true", "cache-control": "no-cache" }, body: manifestBytes });
  if (!m.ok) throw new Error(`upload of manifest.json failed: ${m.status} ${(await m.text().catch(() => "")).slice(0, 200)}`);
  const back = await call("reading manifest.json back", `${url}/storage/v1/object/authenticated/${BUCKET}/manifest.json`, { headers: { ...H, "cache-control": "no-cache" } });
  if (!back.ok || !Buffer.from(await back.arrayBuffer()).equals(manifestBytes)) throw new Error(`manifest.json in the bucket doesn't match this build (${back.status})`);
  console.log(`theme packs: ${up} uploaded, ${packs.length - todo.length} already there, all ${packs.length} confirmed in the bucket, manifest.json updated and checked`);
}
main().catch(e => { console.error(e.message || e); process.exit(1); });
