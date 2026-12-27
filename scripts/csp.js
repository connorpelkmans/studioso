#!/usr/bin/env node
// Keeps the page's Content-Security-Policy strict
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const MARK = "/*CSP-HASHES*/";
// The browser turns every CRLF (and lone CR) into LF before it hashes a script
const sha = s => "'sha256-" + crypto.createHash("sha256").update(String(s).replace(/\r\n?/g, "\n"), "utf8").digest("base64") + "'";

// The Pro theme packs' scripts (scripts/theme-packs.js): the app runs one as an inline script once it has checked it, so the policy
// names each one's hash, as index.html's start-up script lists them (/*SCENE-IDS*/"id.sha.js ...")
function packHashes(html){
  const list = (/\/\*SCENE-IDS\*\/"([^"]*)"/.exec(String(html)) || [])[1] || "";
  return list.split(" ").map(e => e.split(".")[2] || "").filter(h => /^[A-Za-z0-9+/]{43}=$/.test(h)).map(h => "'sha256-" + h + "'");
}
function apply(html){
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (scripts.length < 2) throw new Error("csp: expected the policy script plus at least one more inline script");
  const first = scripts[0][1];
  if (!first.includes('cm.httpEquiv="Content-Security-Policy"') || !first.includes(MARK)) throw new Error("csp: the first inline script must be the policy injector with " + MARK);
  const hashes = scripts.slice(1).map(m => sha(m[1])).concat(packHashes(html)).join(" ");
  // The hash list sits between the marker comment and the closing quote of the H variable: var H=/*CSP-HASHES*/"...";
  const re = new RegExp(MARK.replace(/[*/]/g, "\\$&") + '"[^"]*"');
  const next = first.replace(re, MARK + '"' + hashes + '"');
  return html.replace(first, () => next);
}

// The website's header policy for the app page (scripts/build-site.js): _headers' script-src with 'unsafe-inline' swapped for the
// page's inline script hashes, and blob: for the Pro theme packs' scripts (20-packs.js runs each from a blob: address once it has
// checked it; one hash per pack wouldn't fit Cloudflare's 2,000-character line). The browser applies it as well as the page's own.
function strictHeaders(html, base){
  const all = [...String(html).matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => sha(m[1]));
  const out = base.replace(/script-src 'self' 'unsafe-inline'(?: https:\/\/cdn\.jsdelivr\.net)?/, "script-src 'self' blob: " + all.join(" "));
  if (out === base) throw new Error("csp: couldn't find script-src in _headers");
  const long = out.split("\n").find(l => l.length > 2000);
  if (long) throw new Error("csp: a line of _headers is over Cloudflare's 2,000 characters: " + long.slice(0, 60));
  return out;
}
// The app page's Content-Security-Policy from those headers (the first rule's)
const appPolicy = h => (/Content-Security-Policy:\s*(.+)/.exec(h) || [])[1] || "";
function stale(html){ return apply(html) !== html; }

module.exports = {apply, stale, packHashes, strictHeaders, appPolicy};

if (require.main === module) {
  // index.html loads the app's code and styles from bundle/
  const AF = require("./app-files");
  const file = path.join(__dirname, "..", "index.html");
  const html = fs.readFileSync(file, "utf8");
  if (process.argv.includes("--check")) {
    if (stale(html)) { console.error("csp: index.html's script hashes are stale. Run: node scripts/csp.js"); process.exit(1); }
    const p = AF.problems(html); if (p.length) { console.error("csp: " + p.join("; ").replace("node scripts/app-files.js", "node scripts/csp.js")); process.exit(1); }
    console.log("csp: script hashes are current");
  } else {
    require("./founder-scenes").write();   // (the Founder themes' scenes, drawn into the scene library before the packs are made from it)
    const built = AF.build();
    if (built.length) console.log("csp: built bundle/" + built.join(", bundle/"));
    const out = apply(AF.stamp(html));
    if (out === html) console.log("csp: already current");
    else { fs.writeFileSync(file, out); console.log("csp: updated index.html"); }
  }
}
