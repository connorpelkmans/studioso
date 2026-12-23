// Store-readiness guards (static checks, no browser)
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };

/* 1. deletion coverage */
const sqlFiles = fs.readdirSync(root).filter(f => /^supabase-.*\.sql$/.test(f) && !/selftest/.test(f));
const lean = read("supabase-lean.sql");
const worker = lean.slice(lean.indexOf("function public.studyboard_delete_user_data"), lean.indexOf("create or replace function public.studyboard_delete_my_account"));
const tables = {};
for (const f of sqlFiles) {
  const s = read(f);
  // a table's body never runs into the next table (a one-line table such as studyboard_trial_blocked_domains has no "\n);" of its own)
  for (const m of s.matchAll(/create table if not exists public\.(\w+)\s*\(((?:(?!create table)[\s\S])*?)\n\);/g)) {
    const t = tables[m[1]] = tables[m[1]] || {cascade: new Set(), setnull: new Set(), plain: new Set()};
    for (const line of m[2].split("\n")) {
      const c = line.match(/^\s*(\w+)\s+uuid\b/);
      if (!c) continue;
      if (/references auth\.users\s*\(id\) on delete cascade/.test(line)) t.cascade.add(c[1]);
      else if (/references auth\.users\s*\(id\) on delete set null/.test(line)) t.setnull.add(c[1]);
      else if (/^(user_id|owner_id|created_by|started_by|uid|reporter_id|reported_user_id|blocker_id|blocked_id)$/.test(c[1])) t.plain.add(c[1]);
    }
  }
}
const mentioned = t => new RegExp(`\\['${t}'`).test(worker) || new RegExp(`public\\.${t}\\b`).test(worker);
ok(Object.keys(tables).length > 25, "found the tables");
for (const [t, v] of Object.entries(tables)) {
  for (const c of v.plain) ok(mentioned(t), `${t}.${c} holds a user id with no foreign key: the delete worker must handle it`);
  // (studyboard_free_runs: a deleted account's free uses stay counted under its email hash, so deleting it gives no fresh set)
  for (const c of v.setnull) ok(mentioned(t) || t === "group_reports" || t === "copyright_takedowns" || t === "studyboard_free_runs", `${t}.${c} is set null by the foreign key: confirm that is the intended rule`);
  // cascade tables are removed with the auth row
  for (const c of v.cascade) ok(mentioned(t) || t === "study_groups", `${t}.${c} cascades from auth.users but is not in the worker list (add it so the Edge Function path deletes it before the auth row goes)`);
}
// client_errors (crash reports) has no user id by design
ok(!/client_errors[\s\S]*?user_id/.test(read("supabase-error-reports.sql").match(/create table if not exists public\.client_errors[\s\S]*?\n\);/)[0]) && /anon_id\s+text/.test(read("supabase-error-reports.sql")), "client_errors holds no user id (random anon_id only), so deletion has nothing to unlink");
ok(mentioned("capture_inbox") && mentioned("capture_tokens") && mentioned("group_tasks"), "worker covers capture tables and group tasks");
ok(/split_part\(name, '\/', 1\) = p_uid::text/.test(worker) && /delete from storage\.objects/.test(worker), "worker sweeps storage rows it is allowed to");
ok(/studyboard_pro_grants[\s\S]*email = null/.test(worker) && /studyboard_billing_events[\s\S]*user_id = null/.test(worker), "grants and billing events are anonymized");
ok(/revoke all on function public\.studyboard_delete_user_data\(uuid\) from public, anon, authenticated/.test(lean), "worker is service-role only");
const fn = read("supabase-functions/delete-account/index.ts");
ok(/storage\/v1\/object\/\$\{BUCKET\}/.test(fn) && /admin\/users/.test(fn) && /studyboard_delete_user_data/.test(fn) && /api\.stripe\.com\/v1\/subscriptions/.test(fn), "edge function removes files, DB rows, Stripe subs and the auth user");
ok(/const BUCKET = "studioso-files"/.test(fn), "bucket name matches");

/* 2. privacy policy sync */
const app = require("../scripts/app-files").source();
const appPrivacy = app.slice(app.indexOf("const PRIVACY = () =>"), app.indexOf("const TERMS = () =>")).replace(/`;\s*$/, "");
const web = read("website/privacy.html");
const webPrivacy = web.slice(web.indexOf("<h1>Privacy Policy</h1>"), web.indexOf("</div></section>", web.indexOf("<h1>Privacy Policy</h1>")));
const norm = h => h.replace(/<!--[\s\S]*?-->/g, "").replace(/\$\{[^}]*\}/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").toLowerCase();
const heads = h => [...h.matchAll(/<h[23]>(.*?)<\/h[23]>/g)].map(m => m[1].trim().toLowerCase());
const hApp = heads(appPrivacy), hWeb = heads(webPrivacy);
ok(hApp.length >= 16, "in-app policy has its sections");
assert.deepStrictEqual(hApp, hWeb, "in-app and website privacy sections must be the same, in the same order");
const dateApp = (app.match(/const UPDATED = "([^"]+)"/) || [])[1], dateWeb = (webPrivacy.match(/Effective: ([A-Za-z]+ \d+, \d{4})/) || [])[1];
ok(dateApp && dateApp === dateWeb, `effective date must match (app ${dateApp}, website ${dateWeb})`);
const FACTS = [/supabase auth/, /salted hash/, /gemini/, /anthropic/, /openai/, /your own key/, /improve its products/, /not pass through our servers|does not pass through/, /anonymous crash report/, /send anonymous crash reports/, /not linked to you/, /export my data/, /recently deleted/, /capture token/,
  /bug report/, /stays on your device/, /stripe/, /app store/, /only your plan status|we receive only your plan status/, /email delivery provider/, /support@your-domain|support@studyboardapp\.com|your-domain/, /45 days/, /30 days/, /13 and over/, /up to 16/, /international transfers/, /standard contractual clauses/,
  /delete my account and data/, /export a backup file/, /cancel/, /no ads, no tracking/, /no third-party analytics/, /daily version check/, /does not keep your ip address/, /only the totals are kept/, /your rights/, /turnstile privacy addendum/];
// Cloudflare requires its Turnstile Privacy Addendum to be referenced (with a link) wherever Turnstile runs invisibly
ok(/href="https:\/\/www\.cloudflare\.com\/turnstile-privacy-policy\/"/.test(appPrivacy) && /href="https:\/\/www\.cloudflare\.com\/turnstile-privacy-policy\/"/.test(webPrivacy), "both privacy policies link Cloudflare's Turnstile Privacy Addendum");
// The terms: same sections and date in the app and on the website, with the copyright rules
{
  const appTerms = app.slice(app.indexOf("const TERMS = () =>"), app.indexOf("const ABOUT = () =>"));
  const webT = read("website/terms.html"), webTerms = webT.slice(webT.indexOf("<h1>Terms of Service</h1>"), webT.indexOf("</div></section>", webT.indexOf("<h1>Terms of Service</h1>")));
  assert.deepStrictEqual(heads(appTerms), heads(webTerms), "in-app and website terms sections must be the same, in the same order");
  const tApp = (app.match(/TERMS_UPDATED = "([^"]+)"/) || [])[1], tWeb = (webTerms.match(/Effective: ([A-Za-z]+ \d+, \d{4})/) || [])[1];
  ok(tApp && tApp === tWeb, `terms effective date must match (app ${tApp}, website ${tWeb})`);
  for (const re of [/course materials and copyright/, /you made it or have the right to share it/, /questions from your instructor's tests or quizzes/, /copyright complaints/, /without notice/, /repeatedly share content/, /in its own words/, /picture cards, including ones made from your slides or pdfs, stay in your own decks unless you share them \(with pro\)/, /designated copyright agent: copyright agent, studyboard, 1780 iowa st unit #2200, bellingham, wa 98229/, /dmca@studyboardapp\.com/, /\(971\) 361-6892/, /when you publish something, to anyone/, /not medical, nursing, legal, financial or other professional advice/, /academic integrity/, /you agree to cover our reasonable costs/, /30 days to try to resolve it informally/, /if part of these terms can't be enforced/, /content other people share/, /you alone are responsible for having the right to upload them/, /stay private to your account/])
    { ok(re.test(norm(appTerms)), "in-app terms must say: " + re); ok(re.test(norm(webTerms)), "website terms must say: " + re); }
}
for (const re of FACTS) { ok(re.test(norm(appPrivacy)) || re.test(norm(appPrivacy.replace(/\$\{contact\(\)\}/g, "support@YOUR-DOMAIN"))), "in-app privacy must say: " + re); ok(re.test(norm(webPrivacy)), "website privacy must say: " + re); }
// paragraph text of every section matches once placeholders are neutralized
const body = h => norm(h.replace(/\$\{ph\("([^"]*)"\)\}/g, "$1").replace(/<h1>[\s\S]*?<\/h1>/, "").replace(/<p class="legal-meta">[\s\S]*?<\/p>/, "").replace(/<p class="muted">[\s\S]*?<\/p>/, "").replace(/<p class="msg">[\s\S]*?<\/p>/, "")).replace(/your name or company|your email provider|your region|support@your-domain|support@studyboardapp\.com/g, "").replace(/\s+/g, " ").trim();
const sec = (h, i) => body(h.split(/<h[23]>/)[i + 1] || "");
for (let i = 0; i < hApp.length; i++) {
  const a = sec(appPrivacy, i).replace(/^.*?<\/h[23]>/, ""), b = sec(webPrivacy, i);
  assert.strictEqual(a.replace(/\s+/g, ""), b.replace(/\s+/g, ""), `section "${hApp[i]}" text differs between the app and the website`);
}
// links
ok(/data-act="legal-privacy"/.test(app) && /SBLEGAL\.line\(\)/.test(app), "settings, sign-in and sign-up link to the privacy policy");
ok(/id="planLegal"/.test(app) && /data-act="legal-terms">Terms of Use/.test(app) && /data-act="legal-privacy">Privacy Policy/.test(app), "Pro sheet has Terms of Use and Privacy Policy links");
ok(/renews automatically unless it is cancelled at least 24 hours before the end of the current period/.test(app), "Apple auto-renewal wording present in the Pro sheet");
const site = read("website/index.html");
ok(/auto-renewing subscription/.test(site) && /href="terms(\.html)?"/.test(site) && /href="privacy(\.html)?"/.test(site), "website pricing has the renewal disclosure and links");
for (const f of ["website/index.html", "website/privacy.html", "website/terms.html", "website/account/index.html", "website/success.html", "website/cancel.html"]) ok(/href="(\.\.\/)?privacy(\.html)?"/.test(read(f)) && /href="(\.\.\/)?terms(\.html)?"/.test(read(f)), f + " footer links to privacy and terms");

/* 3. social sign-in: Google and Microsoft are only ever offered alongside Sign in with Apple (App Store Review
   Guideline 4.8), and nothing else (no Facebook or other providers, no provider SDKs loaded) */
const authFiles = [["index.html", require("../scripts/app-files").source()]].concat(["website/account/account.js", "website/account/index.html", "SETUP-GUIDE.md", "lms.js", "sw.js"].map(f => [f, read(f)]));
for (const [f, s] of authFiles) {
  ok(!/provider:\s*["'](facebook|github|twitter|discord)/i.test(s) && !/(Continue|Sign in) with (Facebook|GitHub|X|Discord)|accounts\.google\.com\/gsi|connect\.facebook\.net/i.test(s), f + ": no other social sign-in");
  if (/Sign in with (Google|Microsoft)/.test(s)) {
    // the website's Account page runs in a browser, not the iPhone app: there Apple is the provider's own web sign-in, shown on Apple devices
    if (/^website\//.test(f)) ok(/Sign in with Apple/.test(s) || /oa-apple/.test(s), f + ": Sign in with Google and Microsoft come with Sign in with Apple");
    else ok(/Sign in with Apple/.test(s) && /signInWithIdToken\(\{provider: "apple"/.test(s), f + ": Sign in with Google and Microsoft come with Sign in with Apple (native on iPhone)");
    // Apple everywhere (so an account made with Apple on the iPhone signs in on any computer), always on the iPhone and iPad app
    if (!/^website\//.test(f)) ok(/const sbAppleOk = \(\) => true;/.test(s), f + ": Sign in with Apple is offered everywhere, the iPhone and iPad app included");
    else ok(/if \(\$\("oa-apple"\)\) \$\("oa-apple"\)\.hidden = false;/.test(read("website/account/account.js")), f + ": the website offers Apple in every browser");
  }
}

/* 4. email templates */
const T = {"confirm-signup.html": ["Token", "ConfirmationURL"], "reset-password.html": ["Token", "ConfirmationURL"], "magic-link.html": ["Token", "ConfirmationURL"], "change-email.html": ["Token", "ConfirmationURL", "NewEmail"], "invite.html": ["ConfirmationURL"], "reauthentication.html": ["Token"]};
for (const [f, vars] of Object.entries(T)) {
  const s = read(f);
  for (const v of vars) ok(new RegExp(`\\{\\{ \\.${v} \\}\\}`).test(s), `${f} uses {{ .${v} }}`);
  ok(/<title>[^<]*Studyboard[^<]*<\/title>/.test(s) && />Studyboard</.test(s), f + " names the app");
  ok(/\{\{ \.SiteURL \}\}/.test(s), f + " links to the hosted site");
  if (vars.includes("ConfirmationURL")) ok(/copy this link[\s\S]*\{\{ \.ConfirmationURL \}\}/.test(s), f + " has a plain-text link fallback");
  ok(!/<script|<img|<iframe|<link|@import|url\(http|pixel|track|utm_/i.test(s), f + " has no scripts, images, trackers");
  ok(!/https?:\/\/(?!www\.w3\.org)/.test(s.replace(/\{\{[^}]*\}\}/g, "")), f + " has no hard-coded external URLs");
  ok(/color-scheme/.test(s) && /role="presentation"/.test(s), f + " is a simple table layout");
}

/* 5. restore purchases reachable */
ok((app.match(/data-act="plan-restore"/g) || []).length >= 2, "Restore Purchases in the Pro sheet and in Settings");
ok(/studyboard:purchase-result/.test(app) && /new CustomEvent\("studyboard:" \+ name, \{cancelable: true/.test(app) && /"plan-restore": userId =>/.test(app), "purchase-result receiver and cancelable events exist");
ok(/studyboard:purchase-result/.test(read("ios-wrapper/README-IOS.md")) && /studyboard:purchase-result/.test(read("ios-wrapper/native-bridge.js")), "bridge contract documented and exampled");

console.log(`store-readiness: ${n} checks passed`);
