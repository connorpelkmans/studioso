// Search Everywhere: once or twice a week the student looks something up: a case brief by its name (or a typo of it), a note by
// words inside it, a task by part of its title, a deck, a course code. Checks the thing comes up near the top and opens.
"use strict";
const U = require("./A-lib/util");
const ID = "search";

async function search(S, q){
  await S.clear("before search");
  await S.act("search"); await U.sleep(350);
  if (!(await S.page.locator("#sxQ").count())) { S.fail(ID, "open search", "no #sxQ"); return null; }
  await S.page.fill("#sxQ", q); await U.sleep(500);
  return S.page.evaluate(() => [...document.querySelectorAll("#sxList .sx-row")].map(r => ({t: (r.querySelector(".sx-t") || r).textContent.trim(), g: ((r.closest("[role=group]") || {}).getAttribute ? r.closest("[role=group]").getAttribute("aria-label") : "") || ""})).filter(x => !/^(Ask:|Filter )/.test(x.t)));
}

module.exports = {
  id: ID,
  init: async S => { S.store(ID).q = []; },
  async day(S){
    const st = S.store(ID); if (!st.q) return;
    if (!(S.dow() === 3 || S.dow() === 6) || S.d < 7) return;
    const notes = (await U.notes(S)).filter(n => !n.wb && n.text.trim());
    const tasks = await S.tasks(), decks = await U.decks(S);
    const tries = [];
    // a note by its title, and by a distinctive word from its body
    const n = notes.length ? notes[Math.floor(S.R() * notes.length)] : null;
    if (n) {
      const title = n.text.split("\n")[0].replace(/^#+\s*/, "").trim();
      tries.push({q: title.slice(0, 40), want: n.id, kind: "note", label: "note by title", match: title});
      const name = (title.match(/^([A-Z][A-Za-z.-]+)/) || [])[1];
      if (name && name.length > 5) {
        // a typo, the way people type a case name in a hurry (swap two letters)
        const i = 2, typo = name.slice(0, i) + name[i + 1] + name[i] + name.slice(i + 2);
        tries.push({q: typo.toLowerCase(), want: n.id, kind: "note", label: "note by a typo of its name", match: title});
      }
      const body = n.text.split("\n").slice(1).join(" ").match(/\b[a-z]{7,}\b/g);
      if (body && body.length) tries.push({q: body[Math.floor(S.R() * body.length)] + " " + (title.split(/\s+/)[0] || ""), want: n.id, kind: "note", label: "note by a word inside it plus its first word", match: title});
    }
    const open = tasks.filter(t => t.status !== "done" && !t.prepFor);
    if (open.length) { const t = open[Math.floor(S.R() * open.length)]; const words = t.title.replace(/[()]/g, "").split(/\s+/).filter(x => x.length > 2 || /\d/.test(x)), num = words.find(x => /\d/.test(x)), lng = words.filter(x => !/\d/.test(x)).sort((a, b) => b.length - a.length)[0] || ""; tries.push({q: (num ? lng + " " + num : words.slice(-2).join(" ")).toLowerCase(), want: t.id, kind: "task", label: "task by part of its title", match: t.title}); }
    if (decks.length) { const d = decks[Math.floor(S.R() * decks.length)]; tries.push({q: d.name.toLowerCase(), want: d.id, kind: "deck", label: "deck by name", match: d.name}); }
    for (const x of tries.slice(0, 4)) {
      const rows = await search(S, x.q);
      if (!rows) continue;
      const rank = rows.findIndex(r => r.t === x.match || r.t.replace(/^#+\s*/, "") === x.match) + 1;
      st.q.push({d: S.d, q: x.q, label: x.label, rank, n: rows.length, top: rows.slice(0, 3).map(r => r.t.slice(0, 40))});
      S.metric(ID, "searches", 1); if (rank === 1) S.metric(ID, "top1", 1); else if (rank && rank <= 3) S.metric(ID, "top3", 1); else S.metric(ID, "missed", 1);
      if (!rank || rank > 3) S.finding(ID, "usefulness", rank ? 1 : 2, `Search Everywhere didn't put a ${x.label} near the top`, `"${x.q}" -> wanted "${x.match.slice(0, 60)}"; got rank ${rank || "none"} of ${rows.length}; top: ${JSON.stringify(rows.slice(0, 3).map(r => r.t.slice(0, 40)))}`, x.label);
      // open it from the results with Enter when it's first
      if (rank === 1) {
        await S.page.press("#sxQ", "Enter"); await U.sleep(450);
        const where = await S.app(A => ({tab: A.ui.tab, dlg: !!document.querySelector("#dlg[open]"), deck: A.ui.deckId || ""}));
        const ok = x.kind === "note" ? where.tab === "notes" : x.kind === "task" ? where.dlg : where.tab === "flashcards";
        if (!ok) S.finding(ID, "bug", 2, `opening a ${x.kind} from Search didn't open it`, JSON.stringify(where));
      }
      await S.clear("after search");
    }
    await U.tab(S, "board");
  },
  summary(S){ const q = S.store(ID).q || []; return {searches: q.length, top1: q.filter(x => x.rank === 1).length, missed: q.filter(x => !x.rank || x.rank > 3).map(x => `${x.label}: "${x.q}" (rank ${x.rank || "none"})`).slice(0, 8)}; },
};
