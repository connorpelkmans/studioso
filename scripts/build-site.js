#!/usr/bin/env node
// Builds site/ — the folder you upload as the Studyboard web app
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.join(__dirname, "..");
const check = process.argv.includes("--check");
const OUT = check ? fs.mkdtempSync(path.join(os.tmpdir(), "sbsite-")) : path.join(ROOT, "site");

const ICONS = ["icon-192.png", "icon-512.png", "maskable-192.png", "maskable-512.png", "apple-touch-icon.png",
  "shortcut-add.png", "shortcut-today.png", "shortcut-focus.png", "shortcut-search.png"];
const WIDGETS = ["today-data.json", "today-template.json", "today-screenshot.png"];
const TOP = ["index.html", "drive-picker.html", "drive-picker.js", "present-remote.html", "present-remote.js", "yt-embed.html", "yt-embed.js", "human.html", "human.js", "sw.js", "manifest.webmanifest", "today.webmanifest", "robots.txt", "sitemap.xml"];

function copy(rel, to){
  const src = path.join(ROOT, rel), dst = path.join(OUT, to || rel);
  if (!fs.existsSync(src)) throw new Error("missing in the repository: " + rel);
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  if (fs.statSync(src).isDirectory()) fs.cpSync(src, dst, {recursive: true});
  else fs.copyFileSync(src, dst);
}

if (!check && fs.existsSync(OUT)) fs.rmSync(OUT, {recursive: true, force: true});
fs.mkdirSync(OUT, {recursive: true});
TOP.forEach(f => copy(f));
// The page's code and styles, slimmed for the download: no comments or indentation, every line where it was (scripts/slim.js)
copy("bundle");
for (const n of fs.readdirSync(path.join(OUT, "bundle"))) {
  const f = path.join(OUT, "bundle", n), text = fs.readFileSync(f, "utf8"), slim = require("./slim").slim(n, text);
  if (slim !== text) fs.writeFileSync(f, slim);
}
copy("vendor");
copy("locales");
// Sound effects and timer alarms (public-domain recordings, sounds/CREDITS.md)
copy("sounds");
// Still pictures of the Pro themes and companions (scripts/theme-stills.js): their packs come from the server (THEME-PACKS.md)
copy("stills");
// The website, minus its notes and the copy of the headers kept for other hosts
fs.cpSync(path.join(ROOT, "website"), path.join(OUT, "website"), {recursive: true,
  filter: src => !/\.md$/i.test(src) && path.relative(path.join(ROOT, "website"), src) !== "_headers"});
if (fs.existsSync(path.join(ROOT, ".well-known"))) copy(".well-known");
// Icons go in icons/ and also stay next to index.html
ICONS.forEach(f => { copy(f, "icons/" + f); copy(f); });
WIDGETS.forEach(f => copy(f, "widgets/" + f));
// The favicon search engines and browsers look for at the root (16 to 256 px inside)
copy("icon.ico", "favicon.ico");
// iPhone: Safari's Smart App Banner on the web app and the website ("Open" with the app installed, "Get" otherwise), once the
// App Store ID is in website/config.js (DOWNLOADS.ios.appId). It only shows in Safari, never inside the app itself.
{
  const m = /ios:\s*\{[^}]*appId:\s*"([^"]*)"/.exec(fs.readFileSync(path.join(ROOT, "website", "config.js"), "utf8"));
  const id = m ? m[1].trim() : "";
  if (id && !/^\d{6,12}$/.test(id)) throw new Error("build-site: DOWNLOADS.ios.appId in website/config.js must be the app's Apple ID, digits only");
  if (id) {
    const pages = ["index.html", ...fs.readdirSync(path.join(OUT, "website")).filter(f => f.endsWith(".html")).map(f => "website/" + f), "website/account/index.html"];
    for (const rel of pages) {
      const file = path.join(OUT, rel); if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, "utf8"); if (html.includes('name="apple-itunes-app"')) continue;
      // the app opens on the same page (the web app's own links, like a shared deck, carry over through the app's link handling)
      const arg = rel === "index.html" ? "https://studyboardapp.com/" : "https://studyboardapp.com/" + rel.replace(/index\.html$/, "");
      const tag = `<meta name="apple-itunes-app" content="app-id=${id}, app-argument=${arg}">`;
      const at = html.search(/<meta name="viewport"[^>]*>/i);
      if (at < 0) throw new Error("build-site: no viewport meta in " + rel);
      const end = html.indexOf(">", at) + 1;
      fs.writeFileSync(file, html.slice(0, end) + "\n" + tag + html.slice(end));
    }
    console.log("build-site: Smart App Banner on for App Store app " + id);
  }
}
// Fresh script hashes in the page's own policy
{
  const file = path.join(OUT, "index.html");
  // (the ?v= of each bundle/ file is of what's really served, so a change to the slimming reaches everyone too)
  const html = require("./csp").apply(require("./app-files").stamp(fs.readFileSync(file, "utf8"), p => fs.readFileSync(path.join(OUT, p), "utf8")));
  fs.writeFileSync(file, html);
  const strict = require("./csp").strictHeaders(html, fs.readFileSync(path.join(ROOT, "_headers"), "utf8"));
  fs.writeFileSync(path.join(OUT, "_headers"), strict);
}

// Every local path the manifests and the service worker name must now exist
const missing = [];
const local = u => typeof u === "string" && !/^[a-z]+:/i.test(u) && !u.startsWith("//") && u !== "url";
for (const m of ["manifest.webmanifest", "today.webmanifest"]) {
  const j = JSON.parse(fs.readFileSync(path.join(OUT, m), "utf8"));
  const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) { if ((k === "src" || k === "data" || k === "ms_ac_template") && local(v)) { const p = v.replace(/^\.\//, "").split(/[?#]/)[0]; if (p && !fs.existsSync(path.join(OUT, p))) missing.push(`${m}: ${v}`); } else walk(v); } };
  walk(j);
}
// Every code and style file the page loads must be there
for (const n of require("./app-files").refs(fs.readFileSync(path.join(OUT, "index.html"), "utf8"))) if (!fs.existsSync(path.join(OUT, "bundle", n))) missing.push("index.html: bundle/" + n);
const sw = fs.readFileSync(path.join(OUT, "sw.js"), "utf8");
for (const m of sw.matchAll(/"\.\/((?:icons|widgets|vendor|sounds)\/[^"]+)"/g)) if (!fs.existsSync(path.join(OUT, m[1]))) missing.push("sw.js: ./" + m[1]);
for (const m of sw.matchAll(/sbwUrl\("([^"]+)"\)/g)) if (!fs.existsSync(path.join(OUT, m[1]))) missing.push("sw.js: " + m[1]);

// No secret key may ship in the web app (only the Supabase publishable key belongs here)
try { require("./check-secrets").assertClean([OUT], "build-site"); }
catch (e) { fs.rmSync(OUT, {recursive: true, force: true}); console.error(e.message); process.exit(1); }

if (check) fs.rmSync(OUT, {recursive: true, force: true});
if (missing.length) { console.error("build-site: missing files\n  " + missing.join("\n  ")); process.exit(1); }
console.log(check ? "build-site: every manifest and service-worker path resolves" : `build-site: wrote ${path.relative(ROOT, OUT)}/ (upload this folder)`);
