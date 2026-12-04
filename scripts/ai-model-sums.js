#!/usr/bin/env node
// node scripts/ai-model-sums.js [--e4b]: the SHA-256 tables src/js/01-ai-device.js checks the on-device AI's downloads against.
// Run it when a model is updated, and paste what it prints over WEB_SUMS (and, with --e4b, E4B.parts).
// - WebLLM models: every file of each model at the commit named in WEB_PIN (the weight shards' hashes come from Hugging Face's
//   own records; the small files are downloaded and hashed), plus the engine in vendor/webllm-*/libs.
// - --e4b: streams the whole E4B file (3.3 GB, nothing kept on disk), hashes each 64 MiB part, and stops if the whole file's hash
//   isn't the one the app expects (E4B.sha256), so the parts can only come from that exact file.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const SRC = fs.readFileSync(path.join(__dirname, "..", "src/js/01-ai-device.js"), "utf8");
const WEB_PIN = {
  "gemma-4-E2B-it-q4f16_1-MLC": "633df598b7a473759367855273c63912c9e2bc9a",
  "gemma-4-E2B-it-q4f32_1-MLC": "db5bcb53aa58acb27777ba02a891ff5c95d26ccf",
  "gemma3-1b-it-q4f16_1-MLC": "0f6103ed635931ff91a95db543365f0a77cbfb7d",
};
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const get = async (u, how = "json") => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return how === "json" ? r.json() : Buffer.from(await r.arrayBuffer()); };

async function webllm(){
  const dir = /WEBLLM_DIR = "([^"]+)"/.exec(SRC)[1], out = [];
  for (const [id, rev] of Object.entries(WEB_PIN)) {
    const lib = new RegExp(`id: "${id}", lib: "([^"]+)"`).exec(SRC)[1];
    const tree = await get(`https://huggingface.co/api/models/mlc-ai/${id}/tree/${rev}`), files = {}, shards = [];
    for (const x of tree) {
      if (x.type !== "file" || [".gitattributes", "README.md", "LICENSE"].includes(x.path)) continue;
      const h = x.lfs ? x.lfs.oid : sha(await get(`https://huggingface.co/mlc-ai/${id}/resolve/${rev}/${x.path}`, "buf"));
      const m = /^params_shard_(\d+)\.bin$/.exec(x.path); if (m) shards[+m[1]] = h; else files[x.path] = h;
    }
    if (shards.some(h => !h) || shards.length !== Object.keys(shards).length) throw new Error(id + ": a shard is missing");
    out.push(`  ${JSON.stringify(id)}: {rev: "${rev}", lib: "${sha(fs.readFileSync(path.join(__dirname, "..", dir, "libs", lib)))}",\n    files: ${JSON.stringify(files).replace(/,"/g, ", \"")},\n    shards: "${shards.join("")}"}`);
  }
  console.log("const WEB_SUMS = {\n" + out.join(",\n") + "\n};");
}

async function e4b(){
  const url = /url: "([^"]+\.litertlm)"/.exec(SRC)[1], want = /sha256: "([0-9a-f]{64})"/.exec(SRC)[1], PART = 64 * 1024 * 1024;
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
  const whole = crypto.createHash("sha256"), parts = []; let part = crypto.createHash("sha256"), n = 0;
  for await (let b of r.body) {
    b = Buffer.from(b); whole.update(b);
    while (b.length) { const k = Math.min(b.length, PART - n); part.update(b.subarray(0, k)); n += k; b = b.subarray(k); if (n === PART) { parts.push(part.digest("hex")); part = crypto.createHash("sha256"); n = 0; } }
  }
  if (n) parts.push(part.digest("hex"));
  const got = whole.digest("hex"); if (got !== want) throw new Error(`E4B's whole-file hash is ${got}, not the published ${want}: not using it`);
  console.log(`  parts: "${parts.join("")}",`);
}

(process.argv.includes("--e4b") ? e4b() : webllm()).catch(e => { console.error(e.message || e); process.exit(1); });
