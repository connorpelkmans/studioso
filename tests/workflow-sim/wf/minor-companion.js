// The under-18 path for a signed-out 16-year-old on her phone: is she ever asked her age, which features change for a minor
// (AI, buying Pro, Ask a Parent), and the companion with study rewards (credits from studying, buying an accessory with them).
// Signed out, the app has no birthday (my_age comes from an account), so the under-18 rules only apply once she has an account;
// sign-in needs the network, which the harness blocks. To look at Ask a Parent, the module also looks at the Pro sheet with a
// stand-in signed-in minor (sbUser + studyboard:u18 = {uid, v: true}, the way 10-plan.js stores it) and says so.
"use strict";
const WF = "minor-companion";

async function bal(S){ return S.app(() => { try { return typeof SBSC !== "undefined" && SBSC.balance ? SBSC.balance() : null; } catch (e) { return null; } }); }

module.exports = {
  id: WF,
  async init(S){
    const st = S.store(WF);
    // 1. Was she asked her age anywhere? (first-run dialogs, Settings > Account)
    await S.act("menu"); await S.sleep(350);
    const acct = await S.page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d ? d.innerText.replace(/\s+/g, " ").slice(0, 400) : ""; });
    await S.clear("settings");
    const ageAsked = /birthday|how old|your age|date of birth/i.test(acct);
    S.metric(WF, "ageAskedSignedOut", ageAsked ? 1 : 0, "set");
    // 2. AI for a minor: the companion's chat and Set Up AI
    const flags = await S.app(() => ({gem: typeof aiGemAllowed === "function" ? aiGemAllowed() : null, ready: typeof aiReady === "function" ? aiReady() : null, adult: !!window.__SB_ADULT}));
    await S.act("ai-setup"); await S.sleep(500);
    const ai = await S.page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d ? {head: (d.querySelector("h2") || {}).innerText || "", text: d.innerText.replace(/\s+/g, " ").slice(0, 600), btns: [...d.querySelectorAll("button")].map(b => b.innerText.trim()).filter(Boolean).slice(0, 12)} : null; });
    await S.clear("ai setup");
    st.ai = ai; S.metric(WF, "aiSetup", {flags, head: ai && ai.head, btns: ai && ai.btns, text: ai && ai.text.slice(0, 300)}, "set");
    S.journal(WF, `Tapped Set Up AI: "${ai ? ai.text.slice(0, 160) : "nothing opened"}"`);
    if (ai && /gemini|api key|own key/i.test(ai.text) && !/18|adult|older/i.test(ai.text)) S.metric(WF, "aiKeyOfferedWithoutAgeNote", 1, "set");
    // 3. The Pro sheet signed out: how would a 16-year-old without a card get Pro?
    await S.act("plan-open"); await S.sleep(500);
    const pro = await S.page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d ? {text: d.innerText.replace(/\s+/g, " ").slice(0, 500), parent: /ask a parent/i.test(d.innerText), btns: [...d.querySelectorAll("button")].map(b => b.innerText.trim()).filter(Boolean).slice(0, 10)} : null; });
    await S.clear("pro");
    S.metric(WF, "proSheetSignedOut", pro, "set");
    // 4. Stand-in signed-in minor: does Ask a Parent show, and what happens offline?
    const u18 = await S.app(() => {
      try {
        const real = (0, eval)("typeof sbUser !== 'undefined' ? sbUser : undefined");
        (0, eval)("sbUser = {id: 'u-wsim-minor', email: 'teen@example.com', is_anonymous: false, user_metadata: {}}");
        localStorage.setItem("studyboard:u18", JSON.stringify({uid: "u-wsim-minor", v: true, at: Date.now()}));
        const hasSb = (0, eval)("typeof sb !== 'undefined' && !!sb");
        return {ok: true, hadUser: !!real, hasSb};
      } catch (e) { return {ok: false, err: String(e.message || e)}; }
    });
    if (u18.ok) {
      await S.act("plan-open"); await S.sleep(500);
      const p2 = await S.page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d ? {parent: /ask a parent/i.test(d.innerText), text: d.innerText.replace(/\s+/g, " ").slice(0, 300)} : null; });
      await S.clear("pro2");
      S.metric(WF, "proSheetStandInMinor", Object.assign({hasSb: u18.hasSb}, p2 || {}), "set");
    } else S.metric(WF, "proSheetStandInMinor", u18, "set");
    await S.reopen();   // drop the stand-in user
    // 5. Pick a companion (Settings > Appearance > Companion)
    await S.act("comp-open"); await S.sleep(500);
    const picked = await S.page.locator('dialog[open] [data-act="comp-pick"]').count();
    if (picked) { await S.page.locator('dialog[open] [data-act="comp-pick"]').first().click().catch(() => {}); await S.sleep(400); }
    await S.clear("companion");
    const on = await S.app(A => { const s = A.state.settings || {}; return Object.keys(s).filter(k => /comp/i.test(k)).map(k => k + ':' + JSON.stringify(s[k]).slice(0, 80)); });
    S.metric(WF, "companion", {choices: picked, cfg: on}, "set");
    st.bal0 = await bal(S); st.first = null;
    S.journal(WF, `Picked a study buddy (${picked} to choose from). Credits: ${st.bal0}.`);
  },
  async day(S){
    const st = S.store(WF), b = await bal(S);
    if (b == null) return;
    S.metric(WF, "creditsMax", b, "max");
    if (S.dow() === 7) S.metric(WF, "creditsByWeek", `${S.iso()}:${b}`, "push");
    // the cheapest accessory (Common: 100 credits): bought as soon as she can, from the companion's wardrobe
    if (!st.first && b >= 100) {
      await S.act("comp-open"); await S.sleep(400);
      const btn = S.page.locator('dialog[open] [data-act="comp-wear"]');
      let bought = false;
      const n = await btn.count();
      for (let i = 0; i < Math.min(n, 4) && !bought; i++) {
        await btn.nth(i).click().catch(() => {}); await S.sleep(350);
        const go = S.page.locator('dialog[open] [data-act="comp-buy"]');
        if (await go.count()) { await go.first().click().catch(() => {}); await S.sleep(400); bought = (await bal(S)) < b; }
      }
      await S.clear("wardrobe");
      if (bought) { st.first = S.d; S.metric(WF, "firstPropDay", S.d, "set"); S.journal(WF, `Bought my first accessory for my buddy with ${b} credits from studying.`); }
      else if (!st.tried) { st.tried = 1; S.metric(WF, "buyFailed", {d: S.d, bal: b, wearBtns: n}, "set"); }
    }
  },
  summary(S){ const st = S.store(WF); return {firstPropDay: st.first}; },
};
