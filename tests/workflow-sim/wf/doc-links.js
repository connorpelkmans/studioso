// Document links: the student pastes Share links (Google Docs/Slides/Sheets, GitHub, Figma, Canva, OneDrive) into each project's
// Documents section, then opens them from the Board row, Today's Plan, the Linked row, and from milestones.
// wfp: {kinds: ["docs", "slides", "sheets", "github", "figma", "canva", "word"]}
"use strict";
const U = require("./D-lib/util");
const ID = "doc-links";
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
const URLS = {
  docs: (t, n) => [`https://docs.google.com/document/d/1${n}Xq9${slug(t).replace(/-/g, "")}/edit?usp=sharing`, "gdoc"],
  slides: (t, n) => [`https://docs.google.com/presentation/d/1${n}Sl${slug(t).replace(/-/g, "")}/edit?usp=sharing`, "gslides"],
  sheets: (t, n) => [`https://docs.google.com/spreadsheets/d/1${n}Sh${slug(t).replace(/-/g, "")}/edit?usp=sharing`, "gsheet"],
  github: t => [`https://github.com/uni-students/${slug(t)}`, "github"],
  figma: t => [`https://www.figma.com/design/Fg${slug(t).replace(/-/g, "")}/${slug(t)}?node-id=0-1&t=abc`, "figma"],
  canva: t => [`https://www.canva.com/design/DAF${slug(t).replace(/-/g, "").slice(0, 8)}/view`, "canva"],
  word: t => [`https://contoso-my.sharepoint.com/:w:/g/personal/me/E${slug(t).replace(/-/g, "")}?e=x1`, "word"],
};
async function stubOpen(S){ await S.page.evaluate(() => { window.__opened = window.__opened || []; window.open = u => { window.__opened.push(String(u)); return null; }; }); }
const lastOpened = S => S.page.evaluate(() => (window.__opened || []).slice(-1)[0] || "");

module.exports = {
  id: ID,
  async init(S){ S.store(ID).linked = {}; },
  async day(S){
    const st = S.store(ID); st.linked = st.linked || {};
    const kinds = S.wfp(ID).kinds || ["docs"];
    const projects = U.bigItems(S, {types: ["Project", "Assignment"]}).filter(s => s.appId && !s.markedDone && (s.it.E || 0) >= 6 && s.due - S.d <= 30 && s.due >= S.d);
    const s = projects.find(x => !st.linked[x.key]);
    if (s) {
      st.linked[s.key] = {at: S.d};
      if (!(await U.openEdit(S, s.appId))) return;
      if (!(await S.page.locator("dialog[open] #dlNew").count())) { S.finding(ID, "bug", 3, "no Documents section in the task sheet", s.it.title); await S.clear(); return; }
      const got = [];
      for (const [i, k] of kinds.entries()) {
        const mk = URLS[k]; if (!mk) continue;
        const [url, want] = mk(s.it.title, i);
        await S.page.fill("dialog[open] #dlNew", url); await S.page.press("dialog[open] #dlNew", "Enter"); await U.sleep(150);
        const msg = await U.visibleText(S, "dialog[open] #dlMsg");
        const app = /Added (.*)\./.test(msg) ? ({"Google Doc": "gdoc", "Google Slides": "gslides", "Google Sheet": "gsheet", "Canva Design": "canva", "Word Document": "word", "Web Page": "web"}[/Added (.*)\./.exec(msg)[1]] || /Added (.*)\./.exec(msg)[1]) : "?";
        got.push({k, app, msg});
        if (app !== want && !["github", "figma"].includes(k)) S.finding(ID, "bug", 2, `a ${k} share link isn't recognized`, `${url}: "${msg}"`);
        if (["github", "figma"].includes(k) && app === "web") S.finding(ID, "missing", 2, `${k === "github" ? "GitHub" : "Figma"} links aren't recognized: shown as a plain "Web Page"`, `Pasting ${url} says "${msg}" and shows a blank badge named after the host. DOCLINK.APPS (src/js/01-doclinks.js:8) only knows Google, Microsoft and Canva; the section's hint says "Google Docs, Microsoft 365, OneNote, Canva". ${S.p.name} keeps every project in ${k === "github" ? "GitHub" : "Figma"}.`, {url, msg});
      }
      await U.saveForm(S); await S.clear();
      const t = await U.task(S, s.appId);
      S.metric(ID, "linksSaved", (t.docs || []).length); S.metric(ID, "linksPasted", got.length);
      S.journal(ID, `Linked ${got.map(g => g.k + "=" + g.app).join(", ")} to "${s.it.title}".`);
      st.linked[s.key].n = (t.docs || []).length;
    }
    // open a project's docs where the student works: Board row, Today's Plan row, and the task's Linked row (every few days)
    if (S.d % 3 !== 0) return;
    const withDocs = (await U.allTasks(S)).filter(t => (t.docs || []).length && t.status !== "done");
    if (!withDocs.length) return;
    await stubOpen(S);
    const t = withDocs[0];
    await U.goTab(S, "board");
    const board = await S.page.evaluate(id => { const b = [...document.querySelectorAll(`[data-act="dl-go"][data-id="${id}"]`)]; return {n: b.length, vis: b.filter(x => x.offsetParent && x.getBoundingClientRect().width > 0).length, none: b.filter(x => getComputedStyle(x).display === "none").length}; }, t.id);
    S.metric(ID, "boardRowButtonVisible", board.vis ? 1 : 0, "set"); S.metric(ID, "boardRowButtons", board.n, "max");
    if (board.n && !board.vis && board.none) S.finding(ID, "ux", 2, "the open-document button is hidden on task rows on a phone", `On a ${S.p.device} (390px) the Board/Today row's documents button exists but is display:none: @media (max-width:639px){.card-foot .dl-go,.plan-side .dl-go{display:none}} in src/js/01-doclinks.js. The student has to open the task, then its sheet, to reach the Google Doc.`, {task: t.title});
    // the milestones of a broken-down project: do they carry the links?
    const kids = (await U.allTasks(S)).filter(k => k.breakdownOf === t.id);
    if (kids.length) { const n = kids.filter(k => (k.docs || []).length).length; S.metric(ID, "milestonesWithDocs", `${n}/${kids.length}`, "set"); if (!n) S.finding(ID, "integration", 2, "milestones of a project don't show its document links", `"${t.title}" has ${t.docs.length} linked document(s); none of its ${kids.length} milestones has any, so Today's Plan rows (which list milestones, not the parent) have no document button. milestoneTask() in src/js/97-breakdown.js:477 copies link but not docs.`); }
    // Linked row in the sheet
    await U.openEdit(S, t.id);
    const chips = await S.page.locator("dialog[open] .lk-row .k-doc").count();
    S.metric(ID, "linkedRowChips", chips, "max");
    if (chips) { await S.page.locator("dialog[open] .lk-row .k-doc").first().click().catch(() => {}); await U.sleep(200); const u = await lastOpened(S); S.metric(ID, "openedFromLinkedRow", u ? 1 : 0); }
    await S.clear();
  },
};
