// node tests/account-plan.test.js
// What the website's account page says about a plan (website/account/account.js describe), and which columns it asks for.
"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const src = fs.readFileSync(path.join(__dirname, "../website/account/account.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, "found " + a); return src.slice(i, j); };
const GRACE = Number(/GRACE_DAYS\s*=\s*(\d+)/.exec(src)[1]);
const describe = new Function("GRACE_DAYS", cut("function fmt(iso)", "// Calling the Edge Functions") + "; return describe;")(GRACE);
const at = days => new Date(Date.now() + days * 864e5).toISOString();
const day = days => new Date(at(days)).toLocaleDateString(undefined, {year: "numeric", month: "long", day: "numeric"});

// a code or an invite reward is Pro too
let d = describe({plan: "free", source: null, promo_until: at(20), will_renew: false});
ok(d.pro && d.detail.includes(day(20)) && !d.subscribed, "a free month from a code: Pro until that day, and a plan can still be bought");
d = describe({plan: "free", promo_lifetime: true});
ok(d.pro && /no end date/.test(d.detail) && !d.subscribed, "a lifetime code: Pro with no end date");
d = describe({plan: "free", promo_until: at(-1), promo_lifetime: false});
ok(!d.pro && d.tag === "Free", "a code that has run out: the free plan");
d = describe({plan: "free", grant_until: at(5), promo_until: at(40)});
ok(d.detail.includes(day(40)), "a gift and a code: the later end");
d = describe({plan: "free", source: "welcome", trial_until: at(12), promo_until: at(3)});
ok(d.tag === "Two free weeks of Pro" && d.detail.includes(day(12)), "the free weeks, when they run longer than the code");

// paid during the two free weeks: trial_until is still ahead, but this is a paid plan
for (const [name, len] of [["monthly", 30], ["quarterly", 91], ["yearly", 365]]) {
  d = describe({plan: "pro", source: "stripe", pro_until: at(len + GRACE), trial_until: at(13), will_renew: true});
  ok(d.tag === "Pro" && d.detail.includes(day(len)) && d.cancel && d.manage, `a ${name} plan bought in the free weeks: renews at the end of what was paid for`);
}
d = describe({plan: "pro", source: "stripe", pro_until: at(365 + GRACE), promo_until: at(9), promo_lifetime: true, will_renew: true});
ok(d.tag === "Pro" && d.subscribed && d.cancel, "a paid plan on top of a code: the paid plan");
// a plan's own free trial, and the rest, are as before
d = describe({plan: "pro", source: "stripe", pro_until: at(7 + GRACE), trial_until: at(7), will_renew: true});
ok(d.tag === "Pro trial" && d.detail.includes(day(7)) && /then your plan renews/.test(d.detail), "a checkout trial is still a trial");
ok(/It will not renew/.test(describe({plan: "pro", source: "stripe", pro_until: at(7 + GRACE), trial_until: at(7), will_renew: false}).detail), "a cancelled trial");
ok(describe({plan: "free", source: "welcome", trial_until: at(9)}).tag === "Two free weeks of Pro", "the two free weeks");
ok(describe({plan: "free", source: "promo", grant_until: at(9)}).detail.includes(day(9)), "a gift");
ok(describe({plan: "lifetime"}).tag === "Pro for good" && describe({plan: "free", grant_lifetime: true}).subscribed, "Pro for good");
ok(describe(null).tag === "Free" && describe({plan: "pro", source: "stripe", pro_until: at(-1), will_renew: true}).tag === "Free", "no plan, and one that ran out");

// asks for the code's columns, and again without them on a database that has none
(async () => {
  const run = async answers => {
    const asked = [], state = {session: {user: {id: "u"}}, sb: {from: () => ({select: c => { asked.push(c); return {eq: () => ({maybeSingle: async () => answers.shift()})}; }})}};
    const r = await new Function("state", cut("function readPlan()", "// Read the plan again") + "; return readPlan();")(state);
    return {asked, r};
  };
  let x = await run([{data: {plan: "free", promo_until: "x"}}]);
  ok(x.asked.length === 1 && /promo_until,promo_lifetime/.test(x.asked[0]) && x.r.data.promo_until === "x", "asks for promo_until and promo_lifetime");
  x = await run([{data: null, error: {message: "column studyboard_entitlements.promo_until does not exist"}}, {data: {plan: "pro"}}]);
  ok(x.asked.length === 2 && !/promo/.test(x.asked[1]) && x.r.data.plan === "pro", "an older database: asked again without them");
  x = await run([{data: null, error: {message: "JWT expired"}}]);
  ok(x.asked.length === 1, "any other error isn't asked twice");
  console.log(`account-plan: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
