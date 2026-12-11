#!/usr/bin/env node
// node scripts/upload-theme-packs.mjs [--dry-run]
// Uploads the Pro content packs (theme-packs/, made by `node scripts/theme-packs.js` or `node scripts/csp.js`) to the private
// Storage bucket "theme-packs" that the theme-pack edge function hands out short-lived links to (THEME-PACKS.md). Run it each time
// you publish a new version of the app, BEFORE the new app goes out: the new app asks for its packs by their SHA-256.
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment (the service role key: keep it out of the repo and the app).
// Makes the bucket (private) if it isn't there. Packs already uploaded are left as they are (a pack's name is its SHA-256, so it
// never changes); older versions stay, so an app that hasn't updated yet still gets its own. manifest.json is replaced.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "theme-packs"), BUCKET = "theme-packs";
const dry = process.argv.includes("--dry-run");
const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!fs.existsSync(path.join(dir, "manifest.json"))) { console.error("theme-packs/manifest.json is missing: run node scripts/theme-packs.js first"); process.exit(1); }
if (!dry && (!/^https:\/\//.test(url) || !key)) { console.error("Set SUPABASE_URL (https://<project>.supabase.co) and SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const H = { apikey: key, Authorization: `Bearer ${key}` };
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
const files = Object.entries(manifest.packs).map(([id, p]) => `${id}/${p.sha}.json`);

async function main(){
  if (dry) { console.log(`would upload ${files.length} packs and manifest.json to the private bucket "${BUCKET}"`); return; }
  // the bucket, private
  const b = await fetch(`${url}/storage/v1/bucket/${BUCKET}`, { headers: H });
  if (b.status === 404 || b.status === 400) {
    const r = await fetch(`${url}/storage/v1/bucket`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 20 * 1024 * 1024, allowed_mime_types: ["application/json"] }) });
    if (!r.ok) throw new Error(`couldn't make the bucket: ${r.status} ${await r.text()}`);
    console.log(`made the private bucket "${BUCKET}"`);
  } else if (b.ok) {
    const info = await b.json();
    if (info.public) throw new Error(`the bucket "${BUCKET}" is public: make it private in the dashboard (Storage) first`);
  } else throw new Error(`couldn't read the bucket: ${b.status}`);
  let up = 0, had = 0;
  for (const f of files) {
    const body = fs.readFileSync(path.join(dir, f));
    const r = await fetch(`${url}/storage/v1/object/${BUCKET}/${f}`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "false", "cache-control": "max-age=31536000, immutable" }, body });
    if (r.ok) up++;
    else if (r.status === 409 || /already exists|Duplicate/i.test(await r.text().catch(() => ""))) had++;
    else throw new Error(`upload of ${f} failed: ${r.status}`);
  }
  const m = await fetch(`${url}/storage/v1/object/${BUCKET}/manifest.json`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true", "cache-control": "no-cache" }, body: fs.readFileSync(path.join(dir, "manifest.json")) });
  if (!m.ok) throw new Error(`upload of manifest.json failed: ${m.status}`);
  console.log(`theme packs: ${up} uploaded, ${had} already there, manifest.json updated (${files.length} packs in this version)`);
}
main().catch(e => { console.error(e.message || e); process.exit(1); });
