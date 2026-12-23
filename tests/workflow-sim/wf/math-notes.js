// Formula-heavy notes and cards (Jamal): a note per lecture with formulas typed through the equation editor (Alt+= / the toolbar),
// LaTeX cards (Add Card and Paste Cards), and the calculator for homework. Checks: formulas render (KaTeX), the text round-trips
// unchanged through editing, Paste Cards splits a formula card at the right place, cards show math in Study, the calculator's answers.
"use strict";
const ST = require("./B-lib/study"), C = require("./B-lib/content");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "math-notes";

async function eqInsert(S, tex){
  // the toolbar's equation button, else Alt+=
  const btn = S.page.locator('.rb-bar [data-rb="eq"]').filter({visible: true});
  if (await btn.count()) await btn.first().click().catch(() => {}); else await S.page.keyboard.press("Alt+Equal");
  if (!(await S.page.waitForSelector(".rb-eq .rb-eq-in", {timeout: 3000}).then(() => true, () => false))) { S.finding(WF, "bug", 2, "the equation editor didn't open", ""); return false; }
  await S.page.fill(".rb-eq .rb-eq-in", tex); await sleep(150);
  const prev = await S.page.evaluate(() => { const p = document.querySelector(".rb-eq .rb-eq-pv, .rb-eq [class*=prev]"); return p ? {k: !!p.querySelector(".katex"), err: /not finished|error/i.test(p.textContent)} : null; });
  if (prev && !prev.k) S.metric(WF, "previewNoKatex", 1);
  await S.page.click('.rb-eq [data-eqa="ok"]').catch(() => {}); await sleep(150);
  return true;
}

async function lectureNote(S, st, course, week){
  const b = C.bank(course.code, course.name), k = (week * 2) % b.length, pair = [b[k], b[(k + 1) % b.length]];
  await S.app(A => { A.ui.tab = "notes"; A.ui.noteBoard = ""; A.render(); }); await sleep(250);
  const before = await S.app(A => Object.values(A.state.notes || {}).map(n => n.id));
  await S.act("note-new"); await sleep(400);
  if (!(await S.page.locator("#noteText").count())) { S.finding(WF, "bug", 2, "New Note didn't open the editor", ""); return; }
  const text0 = `# ${course.code} lecture ${week}\n${pair[0][0]}: `;
  await S.page.fill("#noteText", text0); await S.page.focus("#noteText");
  await S.page.evaluate(() => { const t = document.querySelector("#noteText"); t.selectionStart = t.selectionEnd = t.value.length; });
  const tex1 = (/\$([^$]+)\$/.exec(pair[0][1]) || [])[1] || "x^2";
  await eqInsert(S, tex1);
  await S.page.type("#noteText", `\nand ${pair[1][0]} (display):\n`);
  const tex2 = (/\$([^$]+)\$/.exec(pair[1][1]) || [])[1] || "\\frac{a}{b}";
  await S.page.type("#noteText", "$$" + tex2 + "$$\nCheck units; ", {delay: 0});
  if (course.code === "PHYS 241") await S.page.type("#noteText", "\\ce{H2O} isn't chem class but fine", {delay: 0});
  const typed = await S.page.inputValue("#noteText");
  // close the editor (click away)
  await S.page.keyboard.press("Escape"); await sleep(300); await S.clear("note");
  const n = await S.app((A, ids) => { const n = Object.values(A.state.notes || {}).find(x => !ids.includes(x.id)); return n ? {id: n.id, text: n.text} : null; }, before);
  if (!n) { S.finding(WF, "bug", 2, "a note typed with the equation editor wasn't saved", typed.slice(0, 120)); return; }
  st.notes.push(n.id); S.metric(WF, "notes", 1);
  if (!n.text.includes("$" + tex1 + "$")) S.finding(WF, "bug", 2, "the equation editor didn't put $...$ into the note", `inserted ${tex1}; note: ${n.text.slice(0, 160)}`);
  if (n.text !== typed) S.finding(WF, "bug", 1, "a formula note's text changed on save", `typed ${JSON.stringify(typed).slice(0, 160)} saved ${JSON.stringify(n.text).slice(0, 160)}`);
  await sleep(600);
  const r = await S.page.evaluate(id => { const el = document.querySelector(`.note[data-note="${id}"]`); return el ? {katex: el.querySelectorAll(".katex").length, err: el.querySelectorAll(".katex-error, .mth-bad").length, raw: /\$\$|\\frac|\\int/.test(el.innerText), hn: !!el.querySelector(".nh")} : null; }, n.id);
  S.metric(WF, "noteRender", JSON.stringify(r), "set");
  if (r && !r.katex) S.finding(WF, "bug", 2, "formulas in a note show as raw LaTeX", JSON.stringify(r));
  if (r && r.err) S.finding(WF, "bug", 2, "a formula in a note failed to render", JSON.stringify(r) + " " + n.text.slice(0, 120));
}

async function formulaCards(S, st, course, week){
  const cid = S.courseId(course.code);
  let deck = st.decks[cid];
  if (!deck) { deck = await ST.newDeck(S, WF, `${course.code} formulas`, cid); st.decks[cid] = deck; }
  if (!deck) return;
  const b = C.bank(course.code, course.name), k = st.added[course.code] || 0, pairs = b.slice(k, k + 3);
  if (!pairs.length) return;
  st.added[course.code] = k + pairs.length;
  // Paste Cards with " = " between term and formula, the way he keeps them in a doc
  const lines = pairs.map(([f, x]) => `${f} = ${x}`);
  const r = await ST.pasteCards(S, WF, deck, lines);
  const got = await S.app((A, a) => A.state.decks[a.d].cards.slice(-a.n).map(c => ({front: c.front, back: c.back})), {d: deck, n: Math.max(1, r.added)});
  const bad = got.filter(c => !pairs.some(([f, x]) => c.front === f && c.back === x));
  S.metric(WF, "formulaCardsPasted", r.added);
  if (bad.length) {
    S.finding(WF, "bug", 2, "Paste Cards splits a formula card in the wrong place", `pasted ${JSON.stringify(lines[0])}; got ${bad.slice(0, 2).map(c => JSON.stringify(c)).join(" ; ")}. parseCards (01-flashcards.js) takes the first " - " / ": " / " = " anywhere, including inside $...$`);
    // he fixes them by hand (Edit Card), which also checks the round trip
    for (const c of bad.slice(0, 2)) {
      const want = pairs.find(([f]) => c.front.startsWith(f) || f.startsWith(c.front)) || pairs[0];
      const id = await S.app((A, a) => (A.state.decks[a.d].cards.find(x => x.front === a.f) || {}).id, {d: deck, f: c.front});
      if (!id) continue;
      await ST.openDeck(S, deck); await S.act("fc-card", id); await sleep(300);
      await S.page.fill('dialog[open] textarea[name="front"]', want[0]).catch(() => {}); await S.page.fill('dialog[open] textarea[name="back"]', want[1]).catch(() => {});
      await S.page.click("dialog[open] [data-submit]").catch(() => {}); await sleep(250); await S.clear("edit card");
      S.metric(WF, "cardsFixedByHand", 1);
    }
  }
  // one card typed with the equation editor in Add Card
  const extra = b[(k + 3) % b.length];
  await ST.openDeck(S, deck); await S.act("fc-add", deck); await sleep(300);
  await S.page.fill("#fcFront", extra[0]).catch(() => {});
  await S.page.focus("#fcBack").catch(() => {});
  const tex = (/\$([^$]+)\$/.exec(extra[1]) || [])[1];
  if (tex) await eqInsert(S, tex); else await S.page.fill("#fcBack", extra[1]).catch(() => {});
  const back = await S.page.inputValue("#fcBack").catch(() => "");
  await S.page.click('#fcAdd button[type="submit"]').catch(() => {}); await sleep(300); await S.clear("add card");
  const saved = await S.app((A, d) => A.state.decks[d].cards.slice(-1)[0], deck);
  if (tex && saved && saved.back !== "$" + tex + "$") S.finding(WF, "bug", 1, "a card's formula from the equation editor isn't what was typed", `${back} -> ${saved.back}`);
  // the deck page draws the math
  await ST.openDeck(S, deck); await sleep(700);
  const rend = await S.page.evaluate(() => ({k: document.querySelectorAll("#view .fc-back .katex, #view .fc-front .katex").length, raw: [...document.querySelectorAll("#view .fc-back")].filter(e => /\$[^$]+\$|\\frac|\\int/.test(e.innerText)).length}));
  S.metric(WF, "deckKatex", rend.k, "max");
  if (rend.raw) S.finding(WF, "bug", 2, "formula cards show raw LaTeX on the deck page", JSON.stringify(rend));
}

async function calculator(S, st){
  const probs = [["sqrt(3^2+4^2)", "5"], ["sin(30)", "0.5"], ["(2.5*10^3)/(4*pi*8.85*10^-12)", ""], ["e^(-2)*100", "13.53352832"]];
  const [ex, want] = probs[st.calc++ % probs.length];
  const btn = S.page.locator(".nav-tool.calc-btn").filter({visible: true});
  if (await btn.count()) await btn.first().click().catch(() => {}); else { S.finding(WF, "ux", 1, "no visible Calculator button", S.p.device); return; }
  if (!(await S.page.waitForSelector("#calc:not([hidden])", {timeout: 5000}).then(() => true, () => false))) { S.finding(WF, "bug", 2, "the calculator didn't open", ""); return; }
  await sleep(300);
  await S.page.keyboard.type(ex); await S.page.keyboard.press("Enter"); await sleep(250);
  const res = await S.page.evaluate(() => (document.querySelector("#calc .cx-res") || {}).textContent || "");
  S.metric(WF, "calcUses", 1);
  if (want && res.replace(/\s/g, "") !== want) S.finding(WF, "bug", 2, "the calculator gave a different answer", `${ex} = ${res} (expected ${want})`);
  if (!res) S.finding(WF, "bug", 2, "the calculator showed no answer", ex);
  await S.page.keyboard.press("Escape"); await S.page.keyboard.press("Escape"); await sleep(150);
  st.lastCalc = `${ex} = ${res}`;
}

module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF); st.notes = st.notes || []; st.decks = st.decks || {}; st.added = st.added || {}; st.calc = st.calc || 0; st.wk = st.wk || {};
    const p = S.wfp(WF), week = Math.floor(S.d / 7) + 1;
    // a lecture day: a note and a few cards for the course that met today
    const met = S.p.courses.filter(c => (c.meet[0] || []).includes(S.dow()));
    for (const c of met.slice(0, 1)) {
      const k = c.code + week; if (st.wk[k]) continue; st.wk[k] = 1;
      try { await lectureNote(S, st, c, week); } catch (e) { S.fail(WF, "note", e); await S.clear("note fail"); }
      if (p.latexCards) { try { await formulaCards(S, st, c, week); } catch (e) { S.fail(WF, "cards", e); await S.clear("cards fail"); } }
    }
    if (p.calculator && S.R() < 0.6) { try { await calculator(S, st); } catch (e) { S.fail(WF, "calc", e); } }
    // the study view of a formula card: drawn as math
    if (S.d % 5 === 4) {
      const d = Object.values(st.decks)[0];
      if (d) { await S.act("fc-study", d); await sleep(400); await S.page.click('#view [data-act="fc-flip"]').catch(() => {}); await sleep(700);
        const k = await S.page.evaluate(() => ({k: document.querySelectorAll("#view .flip .katex").length, raw: /\$[^$]+\$/.test((document.querySelector("#view .flip") || {}).innerText || "")}));
        S.metric(WF, "studyKatexChecks", 1); if (!k.k || k.raw) S.finding(WF, "bug", 2, "a formula card shows raw LaTeX in Study", JSON.stringify(k));
        await S.act("fc-exit"); await sleep(150); }
    }
  },
};
