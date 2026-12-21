// Whiteboards per project: a mood board for each big project (pictures, typed notes, a [[link]] to the project), then finding it
// again from search and from the project's task (Linked row).
// wfp: {perProject: n, images: bool}
"use strict";
const fs = require("fs"), path = require("path");
const U = require("./D-lib/util");
const ID = "whiteboard";
async function picFile(S, n){
  const f = path.join(S.OUT, "shots", `${S.p.id}-moodpic-${n}.png`); fs.mkdirSync(path.dirname(f), {recursive: true});
  if (!fs.existsSync(f)) await S.page.screenshot({path: f, clip: {x: 0, y: 0, width: 320, height: 220}});
  return f;
}
const boards = S => S.page.evaluate(() => Object.values(window.__sbApp.state.notes).filter(n => n.wb).map(n => ({id: n.id, name: String(n.text || "").split("\n")[0], courseId: n.courseId, taskId: n.taskId || "", items: (n.wbItems || []).length, pics: (n.wbItems || []).filter(i => i.k === "i").length, texts: (n.wbItems || []).filter(i => i.k === "t").map(i => i.s)})));
async function typeOnBoard(S, text, x, y){
  if (!(await S.page.locator('.wb-tray [data-wb="tool"][data-id="text"]').first().click({timeout: 1500}).then(() => true, () => false))) await S.page.keyboard.press("t").catch(() => {});
  await U.sleep(200);
  const fr = await S.page.evaluate(() => { const f = document.querySelector(".wb-frame, .wb-stage, canvas.wb-front, .wb-wrap"); if (!f) return null; const r = f.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; });
  if (!fr) return false;
  await S.page.mouse.click(fr.x + fr.w * x, fr.y + fr.h * y); await U.sleep(250);
  if (!(await S.page.locator("#wbTa").count())) return false;
  await S.page.keyboard.type(text); await S.page.keyboard.press("Escape"); await U.sleep(250); return true;
}
module.exports = {
  id: ID,
  async day(S){
    const st = S.store(ID); st.made = st.made || {};
    const p = S.wfp(ID);
    const proj = U.bigItems(S, {types: ["Project"]}).filter(s => s.appId && !s.markedDone && s.due - S.d <= 28 && s.due >= S.d + 3 && !st.made[s.key]);
    if (proj.length) {
      const s = proj[0], c = S.courseByCode.get(s.it.course) || {}, name = `${s.it.title} mood board`;
      st.made[s.key] = {at: S.d};
      await U.goTab(S, "notes"); await S.act("nv-view", "wb"); await U.sleep(300);
      await S.act("wb-new"); await U.sleep(300);
      await S.page.fill('dialog[open] input[name="name"]', name).catch(() => {});
      const cid = S.courseId(s.it.course); if (cid) await S.page.selectOption('dialog[open] select[name="courseId"]', cid).catch(() => {});
      const hasTask = await S.page.locator('dialog[open] select[name="taskId"], dialog[open] [name*="task"]').count();
      await U.saveForm(S); await S.clear(); await U.sleep(300);
      if (!hasTask) S.finding(ID, "integration", 2, "a whiteboard can't be attached to a project task, only to a course", `New Whiteboard (and its options sheet) offers Name and Course only (newSheet/optsSheet in src/js/99-whiteboard.js:1336-1365). The "${name}" board never shows on "${s.it.title}"'s Linked row, and the project's Today's Plan rows can't open it. Notes have taskId (99-linked.js idx byTask) but boards never get one.`);
      // typed notes and a [[link]] to the project, as she'd do on paper
      const t2 = await typeOnBoard(S, `Palette: warm neutrals + one accent`, 0.6, 0.55);
      const t1 = await typeOnBoard(S, `See [[${s.it.title}]]`, 0.3, 0.3);
      S.metric(ID, "typed", `${t2}/${t1}`, "set");
      if (!t1 && !t2) S.finding(ID, "ux", 1, "couldn't place text on the whiteboard with the T key and a click", name);
      // pictures (Pro): the Add a Picture tool, through the file chooser
      if (p.images !== false) for (let i = 0; i < 3; i++) {
        const f = await picFile(S, i);
        const fc = S.page.waitForEvent("filechooser", {timeout: 3000}).catch(() => null);
        await S.click('.wb-tray [data-wb="pic"], [data-wb="pic"]', ID, "Add a Picture on the whiteboard");
        const ch = await fc; if (ch) { await ch.setFiles(f).catch(() => {}); await U.sleep(1500); } else { S.metric(ID, "noFileChooser", 1); S.metric(ID, "picDialogs", JSON.stringify(await S.dialogs()).slice(0, 300), "set"); break; }
        if (!i) S.metric(ID, "afterPic", JSON.stringify({t: await U.toastFull(S), d: await S.dialogs()}).slice(0, 300), "set");
        await S.clear();
      }
      const b = (await boards(S)).find(x => x.name === name);
      if (b && t1 && !b.texts.some(x => /\[\[/.test(x))) S.metric(ID, "linkTextLost", 1);
      S.metric(ID, "boards", 1); if (b) { S.metric(ID, "pictures", b.pics); S.metric(ID, "texts", b.texts.length); S.metric(ID, "textsTyped", b.texts.join(" / ").slice(0, 160), "set"); }
      S.journal(ID, `Made "${name}": ${b ? b.pics + " pictures, " + b.texts.length + " text notes" : "not saved"}.`);
      if (b) st.made[s.key].id = b.id;
      // the project's sheet: does the board show up in its Linked row (it has a [[link]] to the project)?
      await U.openEdit(S, s.appId);
      const lk = await S.page.locator("dialog[open] .lk-row .k-board, dialog[open] .lk-row [data-k=board]").count(), lkt = await U.visibleText(S, "dialog[open] .lk-row");
      await S.clear();
      S.metric(ID, "boardOnTaskLinkedRow", lk || lkt.includes(name) ? 1 : 0);
      if (!lk && !lkt.includes(name) && t1) S.finding(ID, "integration", 2, "a [[link]] typed on a whiteboard doesn't link the board to that task", `The board's text says [[${s.it.title}]], but the task's Linked row doesn't list the board: 99-linked.js idx() only parses [[links]] in a note's own text (n.text, which for a board is its name), never the board's text items (wbItems).`);
    }
    // later: find the board again from search, a week on
    for (const [key, rec] of Object.entries(st.made)) {
      if (!rec.id || rec.found != null || S.d - rec.at < 5) continue;
      const s = S.byKey.get(key);
      await S.page.keyboard.press("Control+k").catch(() => {}); await U.sleep(400);
      const inp = (await S.page.locator("#searchInput:visible").count()) ? "#searchInput" : "dialog[open] input[type=search], dialog[open] input[type=text]";
      await S.page.fill(inp, "warm neutrals").catch(() => {}); await U.sleep(900);
      const r = await S.page.evaluate(() => ((document.querySelector("dialog[open]") || document.querySelector("#view")) || {}).innerText || "").catch(() => "");
      rec.found = r.includes(s.it.title + " mood board") ? 1 : 0;
      S.metric(ID, "foundBySearch", rec.found);
      if (!rec.found) S.metric(ID, "searchMiss", r.replace(/\s+/g, " ").slice(200, 600), "push");
      await S.clear(); await S.page.keyboard.press("Escape").catch(() => {});
    }
  },
};
