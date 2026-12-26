// Study groups and a group presentation while signed out (the sim has no network): what does the student see in Groups, can they
// start a group or Project Tasks, is the dead end explained; then rehearsing the group presentation with Present (Rehearse),
// starting from the Google Slides link already on the task.
"use strict";
const path = require("path");
const U = require("./D-lib/util");
const ID = "groups-present";
const FX = path.join(__dirname, "..", "..", "fixtures");

module.exports = {
  id: ID,
  async day(S){
    const st = S.store(ID);
    // first week: try study groups (twice: day 0 and again a week later)
    if (!st.g || (st.g === 1 && S.d >= 7)) {
      st.g = (st.g || 0) + 1;
      await U.goTab(S, "groups"); await U.sleep(500);
      const view = await U.visibleText(S, "#view");
      const btns = await S.page.$$eval("#view button", bs => bs.filter(b => b.offsetParent).map(b => (b.innerText || b.getAttribute("aria-label") || "").trim()).filter(Boolean).slice(0, 12)).catch(() => []);
      S.metric(ID, "groupsViewChars", view.length, "set");
      S.journal(ID, `Opened Groups (signed out): "${view.slice(0, 220)}" Buttons: ${btns.join(" | ")}`);
      const signIn = /sign in|log in|account/i.test(view);
      // try to start a group for the strategy project
      const create = S.page.locator("#view button", {hasText: /Create|New Group|Start a Group/i}).first();
      if (await create.count()) {
        await create.click().catch(() => {}); await U.sleep(600);
        const ds = await S.dialogs(), tt = await U.toastFull(S);
        const what = ds.map(d => d.head + ": " + d.text.slice(0, 160)).join(" | ") || (tt && tt.text) || "nothing";
        S.metric(ID, "createGroupResult", what.slice(0, 160), "set");
        S.journal(ID, `Tapped ${(await create.innerText().catch(() => "Create")).trim()}: ${what.slice(0, 240)}`);
        // fill a name and go, if a form appears
        const nm = S.page.locator("dialog[open] input[type=text]").first();
        if (await nm.count()) { await nm.fill("BUS 401 Strategy Team").catch(() => {}); await S.page.click("dialog[open] [data-submit], dialog[open] .btn.primary").catch(() => {}); await U.sleep(800);
          const after = (await S.dialogs()).map(d => d.text.slice(0, 160)).join(" | "), t2 = await U.toastFull(S);
          S.metric(ID, "afterCreate", (after || (t2 && t2.text) || "nothing").slice(0, 200), "set");
          if (!after && !t2) S.finding(ID, "ux", 2, "creating a study group while signed out fails silently", "Create, name, submit: no message, no group");
        }
        await S.clear();
      } else S.metric(ID, "noCreateButton", 1, "set");
      if (!signIn && !st.flag) { st.flag = 1; S.finding(ID, "ux", 2, "the Groups page doesn't say groups need an account when signed out", view.slice(0, 200)); }
    }
    // the group presentation: a week before, rehearse it from its task
    const pres = S.sts.find(s => s.appId && /presentation/i.test(s.it.title) && !s.markedDone && s.due - S.d <= 7 && s.due > S.d);
    if (pres && !st.p) {
      st.p = 1;
      const t = await U.task(S, pres.appId);
      await U.openView(S, pres.appId);
      const reh = await S.page.locator('dialog[open] [data-act="pr-rehearse"]').count();
      S.metric(ID, "rehearseOnTask", reh ? 1 : 0, "set");
      if (!reh) { S.finding(ID, "missing", 2, "no Rehearse on the group presentation's task", pres.it.title); await S.clear(); return; }
      await S.page.locator('dialog[open] [data-act="pr-rehearse"]').first().click().catch(() => {}); await U.sleep(800);
      const setup = await U.visibleText(S, "dialog[open], #view");
      const gs = /Connect Drive in Settings first/.test(setup), hasLink = (t.docs || []).some(d => d.app === "gslides");
      S.metric(ID, "slidesLinkOnTask", hasLink ? 1 : 0, "set"); S.metric(ID, "googleSlidesNeedsDrive", gs ? 1 : 0, "set");
      if (hasLink && !/Google Slides/.test(setup.split("Upload")[0] || "") ) S.metric(ID, "slidesLinkNotOffered", 1, "set");
      if (hasLink) S.finding(ID, "integration", 2, "Rehearse ignores the Google Slides link already on the presentation's task", `"${pres.it.title}" has its team deck linked in Documents (${t.docs.find(d => d.app === "gslides").url.slice(0, 60)}...), but Rehearse's setup offers Upload / Google Slides ("${gs ? "Connect Drive in Settings first" : "Pick from your Drive"}") / Canva / From a Course and never the linked deck (99-present.js:769-773 doesn't read task.docs). Signed out on a phone, ${S.p.name} can't get the deck in without downloading a PPTX.`);
      // the realistic way round: download the deck as PowerPoint and upload it
      const fc = S.page.waitForEvent("filechooser", {timeout: 3000}).catch(() => null);
      await S.page.locator("label.pr-srcb:has(#prFile)").first().click().catch(() => {});
      const ch = await fc; if (ch) { await ch.setFiles(path.join(FX, "present-deck.pptx")).catch(() => {}); } else await S.page.setInputFiles("#prFile", path.join(FX, "present-deck.pptx")).catch(e => S.fail(ID, "pptx", e));
      await S.page.waitForSelector(".pr-picked", {timeout: 15000}).catch(() => {});
      const picked = await U.visibleText(S, ".pr-picked");
      S.metric(ID, "deckLoaded", picked ? 1 : 0, "set");
      S.journal(ID, `Rehearse for "${pres.it.title}": ${gs ? "Google Slides needs Drive connected; " : ""}downloaded the deck as PPTX and uploaded it: ${picked.slice(0, 120) || "didn't load"}.`);
      await S.clear();
      await S.page.keyboard.press("Escape").catch(() => {});
    }
  },
};
