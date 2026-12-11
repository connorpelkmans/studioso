/* ===== module: 99-welcome.js ===== */
/* The welcome popups (PRO-PLANS-GUIDE.md, "Welcome popups"):
   - Founder: the gates of the City of Gold swing open on the theme with Oro, then a thank-you letter with the Founder's number,
     and what's theirs: the theme, its companions and its Mythical pieces. Shown by 99-early.js once a place is theirs.
   - Early Supporter: a simpler sister: Dragon's Peak and Atlantis come in as tiles with the number on them, then a thank-you.
   - Pro: the simplest: a PRO badge and the five things Pro is most for (the reasons the Pro sheet leads with, 99-pro.js).
   - Given Pro (a code, a friend's invite, a grant): the same without Studyboard AI Pro, which only paid Pro includes.
   Each plays once: no loop. With Animations off (data-motion "static") or reduced motion, the finished popup shows at once.
   The Pro popup shows once per account, only when this device saw the account without Pro first (someone already on Pro when
   this came out isn't welcomed), never on the free weeks (they have their own, 10-plan.js) and never to a Founder or Early
   Supporter, who get their own. */
var SBWELCOME = null;
(() => {
  const K_PRO = "studyboard:proHello";
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const pad = n => { const s = String(n == null ? "" : n).replace(/[^0-9]/g, "").slice(0, 3); return s.length < 2 ? ("0" + s).slice(-2) : s; };
  // shown after `at` seconds, coming in from `from`
  const rv = (at, from = "translateY(14px)") => `style="--wd:${at}s;--wf:${from}"`;

  /* Pictures */
  const live = id => { try { const svg = window.SBSCENE && SBSCENE.svg ? SBSCENE.svg(id, true, 1280, 800) : null; return svg ? svg.replace(/\bfd(\w{3})-/g, "fw$1-") : ""; } catch (e) { return ""; } };
  const scene = (id, cls) => { const svg = live(id); return svg ? `<div class="${cls}">${svg}</div>` : `<div class="${cls}" data-wscene="${id}"><img alt="" decoding="async" data-scn="${id}|1" src="stills/scene-big/${id}-d.webp"></div>`; };
  const pet = (id, cls, at) => `<img class="${cls} wp-in" alt="" decoding="async" draggable="false" data-cbig="${id}" src="stills/comp-big/${encodeURIComponent(id)}.webp" style="--wd:${at}s;--wf:translateY(70px)">`;
  const pyramid = (c1, c2) => `<svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><circle cx="20" cy="12" r="7" fill="${c2}" opacity=".9"/><path d="M6 34h28l-3-5H9zM9 29h22l-3-5H12zM12 24h16l-3-5h-10z" fill="${c1}"/><rect x="17.5" y="27" width="5" height="7" rx="1" fill="${c2}"/></svg>`;
  const star = c => `<svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><path d="M20 4l3.6 10.4L34 18l-10.4 3.6L20 32l-3.6-10.4L6 18l10.4-3.6z" fill="${c}"/><path d="M32 4l1.2 3.3L36.5 8.5l-3.3 1.2L32 13l-1.2-3.3L27.5 8.5l3.3-1.2z" fill="${c}" opacity=".7"/></svg>`;
  const seedling = c => `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><path d="M20 36V20" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M20 22C20 13 14 8 6 8C6 17 12 22 20 22Z" fill="${c}"/><path d="M20 19C20 11 25 6 33 6C33 14 28 19 20 19Z" fill="${c}" opacity=".75"/></svg>`;
  const gift = c => `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><rect x="6" y="16" width="28" height="20" rx="3" fill="${c}"/><rect x="4" y="11" width="32" height="7" rx="2" fill="${c}" opacity=".75"/><rect x="18" y="11" width="4" height="25" fill="#0E2A2A" opacity=".35"/><path d="M20 11C16 4 9 6 12 10ZM20 11C24 4 31 6 28 10Z" fill="none" stroke="${c}" stroke-width="2.4"/></svg>`;
  const seal = no => `<svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#FFE58A" stroke="#7A4E10" stroke-width="3"/><circle cx="50" cy="50" r="32" fill="#F2C14E"/>${Array.from({length: 12}, (_, k) => `<path d="M50 12L54 0L46 0Z" fill="#7A4E10" transform="rotate(${k * 30} 50 50)"/>`).join("")}<circle cx="50" cy="50" r="15" fill="#FFF3C4"/><text x="50" y="55.5" text-anchor="middle" font-family="Lexend,system-ui,sans-serif" font-weight="800" font-size="15" fill="#7A4E10">${esc(no)}</text></svg>`;
  const door = (side, no) => `<div class="wp-door wp-door-${side}"><i class="wp-pan wp-p1"></i><i class="wp-pan wp-p2"></i><i class="wp-pan wp-p3"></i><i class="wp-band"></i><i class="wp-studs"></i><i class="wp-ring"></i><span class="wp-sealw">${seal(no)}</span></div>`;

  // The live scene in place of the still, once its pack is here (it's theirs, so it comes): the still has a sample number in it
  function liven(root){
    root.querySelectorAll("[data-wscene]").forEach(box => {
      const id = box.dataset.wscene;
      if (!window.SBSCENE || !SBSCENE.load || !SBSCENE.svg) return;
      Promise.resolve(SBSCENE.load(id)).then(ok => {
        if (!ok || !box.isConnected) return;
        const svg = SBSCENE.svg(id, true, 1280, 800);
        // (its ids renamed: the board can be showing the same scene, and two of one id would share one gradient)
        if (svg) box.innerHTML = live(id);
      }).catch(() => {});
    });
  }
  function open(html, cls){
    if (typeof qodPop !== "function") return;
    qodPop(html, "wp-wrap " + cls);
    const w = document.getElementById("qod");
    if (!w) return;
    // (the popup itself takes the focus, not its first button: no ring on a button nobody has tabbed to; Tab still reaches them)
    const q = w.querySelector(".qod"); if (q) { q.tabIndex = -1; try { q.focus({preventScroll: true}); } catch (e) {} }
    liven(w);
  }

  /* Founder: the gates and the letter */
  function founder(d){
    const no = pad(d.founderNumber), chip = (ic, t, sub, at) => `<div class="wp-chip wp-in" ${rv(at, "translateY(12px) scale(.9)")}><span>${ic}</span><b>${esc(t)}</b><span>${esc(sub)}</span></div>`;
    open(`<div class="wp wp-f">
      <div class="wp-hero">${scene("cityofgold", "wp-scene")}${pet("cityofgold-jaguar", "wp-pet", 2)}
        <span class="wp-ribbon wp-in" ${rv(2.4, "translateY(-30px)")}>FOUNDER No. ${esc(no)}</span></div>
      <div class="wp-body">
        <p class="wp-eye wp-in" ${rv(2.6)}>The Gates Are Open</p>
        <h2 class="wp-h wp-gold wp-in" id="qodT" ${rv(2.7)}>Dear Founder No. ${esc(no)},</h2>
        <p class="wp-p wp-in" ${rv(2.9)}>You were one of the first ten people to back Studyboard with a Yearly plan. Thank you for believing in it this early. The City of Gold is Yours!</p>
        <p class="wp-sign wp-in" ${rv(3.1)}>The Studyboard Team</p>
        <div class="wp-chips">${chip(pyramid("#F2C14E", "#FFE58A"), "City of Gold", "Founders Only", 3.3)}${chip(`<img class="wp-chippet" alt="" decoding="async" draggable="false" data-cbig="cityofgold-jaguar" src="stills/comp/cityofgold-jaguar.webp">`, "3 Companions", "Oro, Ruby, Lucky", 3.45)}${chip(star("#F2C14E"), "5 Mythical Pieces", "Founders Only", 3.6)}</div>
        <div class="wp-foot wp-in" ${rv(3.8, "translateY(10px)")}><button type="button" class="wp-btn" data-qod-close data-act="early-wear" data-id="cityofgold">Put On City of Gold</button><button type="button" class="wp-later" data-qod-close>Later</button></div>
      </div>
      <div class="wp-flood" aria-hidden="true"></div>
      <div class="wp-doors" aria-hidden="true">${door("l", no)}${door("r", no)}<i class="wp-seam"></i></div>
    </div>`, "wp-fw");
  }

  /* Early Supporter: two tiles and a thank-you */
  function early(d){
    const no = pad(d.number), codes = Array.isArray(d.codes) ? d.codes.length : 0;
    const tile = (id, petId, name, at, tilt) => `<div class="wp-tile wp-in" style="--wd:${at}s;--wf:translateY(60px) rotate(${tilt * 3}deg) scale(.8);--wt:rotate(${tilt}deg)">${scene(id, "wp-tscene")}
      <img class="wp-tpet" alt="" decoding="async" draggable="false" data-cbig="${petId}" src="stills/comp-big/${encodeURIComponent(petId)}.webp">
      <span class="wp-tname">${esc(name)}</span><span class="wp-tno">No. ${esc(no)} <i>/ 100</i></span></div>`;
    const pill = (ic, t, at) => `<div class="wp-pill wp-in" ${rv(at, "translateY(10px)")}><span>${ic}</span><b>${esc(t)}</b></div>`;
    open(`<div class="wp wp-e"><div class="wp-sp" aria-hidden="true">${Array.from({length: 14}, (_, i) => `<i style="left:${(i * 43 + 9) % 100}%;top:${(i * 29 + 4) % 90}%;animation-delay:-${((i * .41) % 3).toFixed(1)}s"></i>`).join("")}</div>
      <p class="wp-eye wp-in" ${rv(.3)}>${seedling("#7FE0C4")}<span>Early Supporter</span></p>
      <div class="wp-tiles">${tile("dragonpeak", "dragonpeak-hatchling", "Dragon's Peak", .7, -4)}${tile("atlantis", "atlantis-seabunny", "Atlantis", 1.1, 4)}</div>
      <h2 class="wp-h wp-jade wp-in" id="qodT" ${rv(1.8)}>Thank You, Early Supporter No. ${esc(no)}</h2>
      <p class="wp-p wp-in" ${rv(2)}>You're one of Studyboard's first 100 Pro members! Dragon's Peak and Atlantis are yours for good, with your number in each.</p>
      <div class="wp-pills">${pill(seedling("#7FE0C4"), "Early Supporter Badge", 2.3)}${codes ? pill(gift("#7FE0C4"), `${codes} Pro Month${codes === 1 ? "" : "s"} for Friends`, 2.45) : ""}</div>
      <div class="wp-foot wp-in" ${rv(2.7, "translateY(10px)")}><button type="button" class="wp-btn wp-btn-jade" data-qod-close data-act="early-wear" data-id="dragonpeak">Put On Dragon's Peak</button><button type="button" class="wp-later" data-qod-close>Later</button></div>
    </div>`, "wp-ew");
  }
  // The scenes with the member's own number in them come with the theme's pack: the popup waits a few seconds for them (they're
  // the member's, so they come), and only then falls back to the still, whose plaque is blank
  const member = d => {
    if (!d) return;
    const ids = d.founder ? ["cityofgold"] : ["dragonpeak", "atlantis"];
    let done = false;
    const go = () => { if (done) return; done = true; if (d.founder) founder(d); else early(d); };
    setTimeout(go, 5000);
    try { Promise.all(ids.map(id => window.SBSCENE && SBSCENE.load ? Promise.resolve(SBSCENE.load(id)).catch(() => false) : false)).then(go, go); } catch (e) { go(); }
  };

  /* Pro, paid or given */
  const pic = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="url(#wpProG)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PERKS = [["ai", pic('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'), "Studyboard AI Pro", "Cards, Quizzes and Answers From Your Own Notes"],
    ["exam", pic('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'), "Exam Day Forecast and Autopilot", "A Forecast for Every Exam; Missed Study Re-Planned"],
    ["pdf", pic('<path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z"/><path d="M8 8h6M8 12h6"/>'), "PDFs and Lectures", "Edit PDFs, Record Lectures With a Transcript"],
    ["cal", pic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15.5l2 2 4-4"/>'), "Two-Way Calendar Sync", "Google Calendar or Outlook, Kept in Step"],
    ["style", pic('<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>'), "Every Theme and Style", "The whole Style Shop is yours"]];
  function pro(given, ai){
    const perks = PERKS.filter(p => p[0] !== "ai" || (ai && !given));
    const confetti = Array.from({length: 18}, (_, i) => { const a = i / 18 * Math.PI * 2, r = 70 + (i * 17) % 40;
      return `<i class="wp-cf" style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * .8)}px;--r:${i * 40}deg;background:${["#FFB443", "#FF5C8A", "#FFD36E", "#FF8A5C", "#FF9CC0"][i % 5]}${i % 3 ? "" : ";border-radius:50%"}"></i>`; }).join("");
    open(`<div class="wp wp-pr"><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="wpProG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9A2E"/><stop offset="1" stop-color="#FF4F7E"/></linearGradient></defs></svg>
      <div class="wp-badgebox" aria-hidden="true">${confetti}<i class="wp-pring"></i><div class="wp-pbadge">PRO</div></div>
      <h2 class="wp-h wp-pro wp-in" id="qodT" ${rv(1.2)}>Welcome to Studyboard Pro</h2>
      <p class="wp-p wp-in" ${rv(1.4)}>${given ? "You've been given Pro. Here's what matters most:" : "Thanks for joining! Everything is unlocked. Here's what matters most:"}</p>
      <div class="wp-rows">${perks.map(([, ic, t, sub], i) => `<div class="wp-row wp-in" ${rv(1.6 + i * .12, "translateY(8px)")}><span>${ic}</span><span><b>${esc(t)}</b><span>${esc(sub)}</span></span></div>`).join("")}</div>
      <div class="wp-foot wp-in" ${rv(2.3, "translateY(8px)")}><button type="button" class="wp-btn wp-btn-pro" data-qod-close>Let's Go</button></div>
    </div>`, "wp-pw");
  }

  /* When to welcome someone to Pro */
  const PAID_FROM = ["stripe", "apple", "google"];
  let proT = 0;
  const later = ms => { clearTimeout(proT); proT = setTimeout(proCheck, ms); };
  function proCheck(){
    if (typeof PLAN === "undefined" || !PLAN || !PLAN.paywall || !PLAN.paywall() || !PLAN.settled()) return;
    const uid = typeof sbUser !== "undefined" && sbUser ? sbUser.id : null;
    if (!uid || (typeof inPreview === "function" && inPreview())) return;
    const e = (PLAN.entitlement && PLAN.entitlement()) || {}, seen = read(K_PRO) || {}, me = seen[uid];
    const save = v => { seen[uid] = v; write(K_PRO, seen); };
    // the free weeks have their own welcome, and end: they count as not on Pro here
    const on = PLAN.isPro() && e.source !== "welcome";
    if (!on) { if (!me) save({free: Date.now()}); return; }
    if (!me) { save({shown: "before"}); return; }
    if (me.shown) return;
    // a Founder or Early Supporter gets their own popup (99-early.js): wait for its answer
    if (!window.SBEARLY || !SBEARLY.ready || !SBEARLY.ready()) { later(3000); return; }
    if (SBEARLY.kind()) { save(Object.assign(me, {shown: "member"})); return; }
    if (dlg.open || document.getElementById("qod") || document.hidden || (window.SBOB && SBOB.pending && SBOB.pending())) { later(4000); return; }
    save(Object.assign(me, {shown: Date.now()}));
    const given = !PAID_FROM.includes(e.source), ai = !!(PLAN.aiIncluded && PLAN.aiIncluded());
    setTimeout(() => pro(given, ai), 900);
  }
  hook("plan-changed", () => later(1500));
  hook("early-changed", () => later(1500));
  hook("boot", () => later(4000));

  SBWELCOME = {founder, early, member, pro, proCheck};
  window.SBWELCOME = SBWELCOME;
})();
