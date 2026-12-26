// Content-Security-Policy and site-layout checks
const fs = require("fs"), path = require("path"), assert = require("assert"), crypto = require("crypto"), {execFileSync} = require("child_process");
const ROOT = path.join(__dirname, ".."), csp = require("../scripts/csp");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), AF = require("../scripts/app-files"), app = AF.source();
ok(AF.refs(html).includes("app.js") && AF.refs(html).includes("app.css") && !AF.problems(html).length, "index.html loads bundle/app.js and bundle/app.css, built from src/ and current, with current ?v= hashes");
ok(!/<script>(?![\s\S]{0,8000}?<\/script>)/.test(html.replace(/\/\*(CSP-HASHES|SCENE-IDS)\*\/"[^"]*"/g, "\"\"")) && [...html.matchAll(/<script>/g)].length === 4, "only the four small start-up scripts (policy, text size and theme, launch screen, the message if the app can't start) are inline; the app's code is bundle/app.js (allowed by script-src 'self')");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const first = scripts[0];
ok(/cm\.httpEquiv="Content-Security-Policy"/.test(first), "the first inline script installs the policy");
ok(!csp.stale(html), "script hashes in index.html are current (run `node scripts/csp.js` after editing an inline script)");
const H = (first.match(/\/\*CSP-HASHES\*\/"([^"]*)"/) || [])[1] || "";
const want = scripts.slice(1).map(s => "'sha256-" + crypto.createHash("sha256").update(s, "utf8").digest("base64") + "'");
const packs = csp.packHashes(html);
ok(H === want.concat(packs).join(" "), `every inline script after the injector is hashed (${want.length}), followed by the Pro pack hashes (${packs.length})`);
ok(packs.length > 50 && packs.every(h => /^'sha256-[A-Za-z0-9+/]{43}='$/.test(h)), "the Pro pack hashes come from the manifest stamped into index.html");
ok(/script-src 'self' blob: "\+\(lax\?"'unsafe-inline'":H\)\+"; style-src/.test(first), "script-src uses the hashes (and blob: for the checked Pro packs); 'unsafe-inline' only in the preview host");
ok(!/script-src[^;]*jsdelivr/.test(first), "no CDN in script-src: anyone can publish a script there, so injected markup could have loaded one (supabase-js comes from vendor/)");
ok(/lax=!H\|\|\/\(\^\|\\\.\)claudeusercontent\\\.com\$\/\.test\(location\.hostname\)/.test(first), "the lax case is limited to *.claudeusercontent.com (or no hashes at all)");
ok(/SBJS_SRI/.test(app) && /loadScript\(src, SBJS_SRI\)/.test(app) && !/cdn\.jsdelivr\.net\/npm\/@supabase/.test(app), "supabase-js is loaded only from vendor/, with its pinned SRI hash (no CDN fallback the policy would block)");
for (const d of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "default-src 'self'"]) ok(first.includes(d), "policy keeps " + d);
const fr = (first.match(/frame-src ([^;"]+)/) || [])[1] || "";
ok(fr && fr.split(/\s+/).every(x => /^https:\/\/[a-z0-9.-]+$/.test(x)), "frames: only exact https hosts, no wildcards or 'self' (" + fr.split(/\s+/).length + " embed sites)");
ok(!/\son[a-z]+\s*=\s*["']/i.test(html.replace(/<script>[\s\S]*?<\/script>/g, "")), "no inline event handler attributes in the page markup (they would be blocked)");

// apply() is idempotent and updates a changed script
ok(csp.apply(html) === html, "apply() leaves a current page unchanged");
const edited = html.replace("<script>try{var ts=", "<script>/*x*/try{var ts=");
ok(csp.stale(edited) && !csp.stale(csp.apply(edited)), "apply() refreshes the hashes after a script changes");

// The deployable site layout
const out = execFileSync(process.execPath, [path.join(ROOT, "scripts", "build-site.js"), "--check"], {encoding: "utf8"});
ok(/every manifest and service-worker path resolves/.test(out), "site/ layout: every manifest and service-worker path resolves");
// the website's header policy (the browser applies it as well as the page's): the page's inline scripts by hash, the Pro packs by
// blob: (20-packs.js runs each from a blob: address after checking its SHA-256), never 'unsafe-inline', every line within Cloudflare's 2,000
{ const hp = csp.appPolicy(csp.strictHeaders(html, fs.readFileSync(path.join(ROOT, "_headers"), "utf8")));
  ok(/script-src 'self' blob: 'sha256-/.test(hp) && !/script-src[^;]*'unsafe-inline'/.test(hp), "the website's header lets the checked Pro packs run (blob:) and nothing inline but the page's own scripts");
  ok(/runBlob/.test(app) && /createObjectURL\(new Blob\(\[js\]/.test(app), "the app runs a pack's script from a blob: address, after its SHA-256 check"); }

console.log(`\ncsp: ${n} checks passed`);
