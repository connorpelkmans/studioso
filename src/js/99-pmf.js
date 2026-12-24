/* ===== module: 99-pmf.js ===== */
/* "How would you feel if you could no longer use Studyboard?" (Sean Ellis's product-market-fit question), asked once per account.
   Who: signed in (not a guest account), the account at least 14 days old, and Studyboard opened on 3 or more different days on
   this device. When: a quiet moment (no sheet open, no onboarding, the page visible), at least a minute into a visit, and never in
   the same visit as What's New. "Not Now" asks once more, a week later; after that, never. The answer goes to
   studyboard_pmf_submit (supabase-launch.sql section 4); the server keeps the first answer only and refuses accounts under 14
   days. The stats page shows the totals. See LAUNCH-STATS.md. */
(() => {
  const KEY = "studyboard:pmf", MIN_AGE = 14 * 864e5, MIN_DAYS = 3, SNOOZE = 7 * 864e5;
  const ls = {json: () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } },
    set: v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }};
  const today = () => { try { return todayISO(); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  const user = () => { try { return typeof sb !== "undefined" && sb && typeof sbUser !== "undefined" && sbUser && !sbUser.is_anonymous ? sbUser : null; } catch (e) { return null; } };
  // the days Studyboard was opened on this device: only the first few are kept, as that's all the rule needs
  function noteDay(){
    const s = ls.json(), d = today(), days = Array.isArray(s.days) ? s.days : [];
    if (!days.includes(d) && days.length < MIN_DAYS) { s.days = days.concat(d); ls.set(s); }
  }
  // the rule, without the server's "already answered" check
  function due(now = Date.now()){
    const s = ls.json(), u = user();
    if (s.done || !u) return false;
    if (s.uid && s.uid !== u.id) return false;   // asked as another account on this device: the server keeps track for this one
    const made = Date.parse(u.created_at || ""); if (!made || now - made < MIN_AGE) return false;
    if ((s.days || []).length < MIN_DAYS) return false;
    if (s.snoozed && (s.asks || 0) >= 2) return false;
    if (s.snoozed && now - s.snoozed < SNOOZE) return false;
    return true;
  }
  const ANSWERS = [["very", "Very disappointed"], ["somewhat", "Somewhat disappointed"], ["not", "Not disappointed (it isn't really that useful)"], ["na", "I don't use Studyboard anymore"]];
  function ask(){
    const s = ls.json(), u = user(); if (!u) return;
    ls.set(Object.assign(s, {uid: u.id, asks: (s.asks || 0) + 1, snoozed: Date.now()}));   // counted as "Not Now" until it's sent
    openSheet(`<form class="sheet pmf-sheet" aria-labelledby="pmfQ">${head("Quick Question")}<div class="sheet-body">
      <fieldset class="pmf-q"><legend id="pmfQ">How would you feel if you could no longer use Studyboard?</legend>
        ${ANSWERS.map(([v, t]) => `<label class="pmf-opt"><input type="radio" name="answer" value="${v}" required><span>${esc(t)}</span></label>`).join("")}</fieldset>
      <label class="f"><span>What's the main benefit you get from Studyboard? <span class="mini">(optional)</span></span><textarea name="benefit" rows="2" maxlength="500"></textarea></label>
      <label class="f"><span>What would make it better for you? <span class="mini">(optional)</span></span><textarea name="missing" rows="2" maxlength="500"></textarea></label>
      <label class="pmf-call"><input type="checkbox" name="call"><span>I'm happy to do a 15-minute call about how I use Studyboard. You can email me at the address on my account.</span></label>
      <p class="mini">One question, asked once. Your answer helps decide what gets built next.</p>
      </div><div class="sheet-foot"><button type="button" class="btn" data-act="close">Not Now</button><span class="spacer"></span><button type="submit" class="btn primary" data-submit>Send</button></div></form>`, fd => {
      const answer = String(fd.get("answer") || ""); if (!ANSWERS.some(a => a[0] === answer)) return false;
      send({answer, benefit: String(fd.get("benefit") || "").trim(), missing: String(fd.get("missing") || "").trim(), call: fd.get("call") === "on"});
      return true;
    });
  }
  async function send(a){
    const s = ls.json(); ls.set(Object.assign(s, {done: true, snoozed: 0}));
    try {
      const {data, error} = await sb.rpc("studyboard_pmf_submit", {p_answer: a.answer, p_benefit: a.benefit || null, p_missing: a.missing || null, p_call: !!a.call});
      if (error) throw error;
      if (data === "too_new" || data === "signed_out") { ls.set(Object.assign(ls.json(), {done: false, snoozed: Date.now()})); return; }   // asked too early: the rule asks again later
      toast(a.call ? "Thanks! You may get a short email about a call." : "Thanks, that really helps.");
    } catch (e) {
      // offline or the server isn't ready: ask again another day, once
      ls.set(Object.assign(ls.json(), {done: false, snoozed: Date.now()}));
      toast("Couldn't send that just now. We'll ask another day.");
    }
  }
  let tries = 0, started = Date.now(), checked = false;
  async function maybe(){
    if (((window.__SB_TEST || navigator.webdriver) && !window.__SB_PMF_TEST)) return;
    if (!due()) return;
    const busy = document.hidden || document.querySelector("dialog[open]") || document.querySelector(".ob-wrap, .tour-pop, #sbUpd");
    let shownNew = false; try { shownNew = !!window.__sbWhatsNewShown; } catch (e) {}
    if (busy || shownNew || Date.now() - started < 60000) { if (++tries < 20) setTimeout(maybe, 30000); return; }
    // answered on another device: the server knows
    if (!checked) {
      checked = true;
      try { const {data, error} = await sb.rpc("studyboard_pmf_done"); if (!error && data === true) { ls.set(Object.assign(ls.json(), {done: true})); return; } if (error) return; } catch (e) { return; }
    }
    if (due()) ask();
  }
  noteDay();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) noteDay(); });
  setTimeout(maybe, 60000);
  if (window.__SB_TEST) window.__sbPmf = {due, ask, maybe, noteDay, KEY, reset: () => { started = 0; tries = 0; checked = false; }};
})();
