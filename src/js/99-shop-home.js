/* ===== module: 99-shop-home.js ===== */
/* The Style Shop's front: a Shop home (a featured Collection, Build Your Look, and a row of each kind of item with See All),
   Yours (what the student owns and what their board is wearing now) and Build Your Look (the student's own board in a
   theme, with a companion, a sticker pack and a flashcard style tried on, before buying or wearing it). The shop's
   category pages (Themes, Collections, Flashcards…) stay as they were and are now the See All pages, with a way back.
   Opening the shop starts on the home; a redraw while it's open (after buying or using something) stays where it was. */
(() => {
  const OURS = ["home", "yours", "look", "maps", "sets"];
  const NAMES = {sets: "Signature Sets", themes: "Themes", collections: "Collections", cards: "Flashcard Styles", notes: "Note Shapes", pins: "Pins", stickers: "Stickers", companions: "Companions", maps: "Concept Map Styles"};
  const SUBS = {sets: "Matching outfits for your companion: a hat, eyewear, neckwear and a chest piece", themes: "Plain colors, scenes and seasons for your whole board", collections: "A theme with everything that matches it", cards: "How your cards look while you study", notes: "The shape of your sticky notes", pins: "What holds your notes to the board", stickers: "Drag them onto your sticky notes", companions: "They live on your board and cheer you on", maps: "A look for your concept maps: background, boxes and lines"};
  const KEEP = {};
  let VIEW = "home", Q = "", LOOK = null, OPEN = "", LDARK = null;
  // Build Your Look: the slots whose whole list is showing (See All opens it here, so you keep your place in the look)
  const MORE = {};
  let LOOK0 = null;

  /* ---------- What's in the shop ---------- */
  const T = () => window.SBTP || null;
  const CR = () => window.SBCREDITS || null;
  const dark = () => { try { return isDark(); } catch (e) { return false; } };
  const cfg = () => styleCfg();
  const compKey = th => { try { return window.SBCOMP && SBCOMP.themes().includes(th) ? th : "plain"; } catch (e) { return "plain"; } };
  const compsOf = th => { try { return window.SBCOMP ? SBCOMP.list(compKey(th)).map(c => c.id) : []; } catch (e) { return []; } };
  const allComps = () => { try { return window.SBCOMP && SBCOMP.all ? SBCOMP.all() : []; } catch (e) { return []; } };
  const compName = id => (byId("comp").get(id) || {}).name || "";
  const curComp = () => { try { return window.SBCOMP && SBCOMP.current ? SBCOMP.current() || "" : ""; } catch (e) { return ""; } };
  const tpThemes = () => { try { return T() && T().ordered ? T().ordered() : []; } catch (e) { return []; } };
  const rec = th => { try { return T() && T().rec ? T().rec(th) : null; } catch (e) { return null; } };
  // A theme collection's piece shows only while its theme is in the shop (the same rule as the shop's own lists); a hidden
  // theme's pieces would otherwise read as free and owned
  // The shop's lists, worked out once per drawing: a page asks for a name hundreds of times, and each one built its whole list again
  // (that was most of the wait when the shop opens). Forgotten as soon as the drawing is done, and at the start of each (fresh).
  let MEMO = null;
  const fresh = () => { MEMO = null; };
  const once = (k, f) => { if (!MEMO) { MEMO = new Map(); Promise.resolve().then(fresh); } if (!MEMO.has(k)) MEMO.set(k, f()); return MEMO.get(k); };
  const listOf = kind => once("list:" + kind, () => LIST[kind] ? LIST[kind]() : []);
  const byId = kind => once("by:" + kind, () => { const m = new Map(); listOf(kind).forEach(x => { if (!m.has(x.id)) m.set(x.id, x); }); return m; });
  const shown = x => { if (!x || !x.theme) return true; try { return once("themes", () => new Set(T() && T().themes ? T().themes() : SKINS.map(s => s.id))).has(x.theme); } catch (e) { return false; } };
  const LIST = {skin: () => SKINS.filter(s => !s.photo), card: () => CARD_STYLES.filter(c => c.id !== "theme" && shown(c)), note: () => NOTE_SHAPES, pin: () => PINS.filter(shown), sticker: () => STICKER_PACKS.filter(shown), comp: () => allComps(), aset: () => setList()};
  // Signature Sets (98-comp-sets*.js through SBCOMP): each comes with the Collection of the theme it's made to match, or on its own
  const SC = () => window.SBCOMP && SBCOMP.setList ? SBCOMP : null;
  const setList = () => { try { return SC() ? once("sets", () => SC().setList()) : []; } catch (e) { return []; } };
  const setBy = id => byId("aset").get(id) || null;
  const setsFor = th => { try { return SC() ? SC().setsFor(th) : []; } catch (e) { return []; } };
  const setNow = () => { try { return SC() && SC().setNow ? SC().setNow() : ""; } catch (e) { return ""; } };
  // the theme in use's own sets first, then every other in the order they're made
  const setIds = th => { const m = setsFor(th); return m.concat(setList().map(x => x.id).filter(id => !m.includes(id))); };
  const CM = () => window.SBCMSTYLE || null;
  const cmOwns = id => !!CM() && !!(CM().owned ? CM().owned(id) : CM().free(id));
  const cmSale = () => CM() ? CM().ids().filter(id => id !== "theme" && id !== "plain") : [];
  const find = (kind, id) => byId(kind).get(id) || null;
  const nameOf = (kind, id) => kind === "cm" ? (CM() ? CM().name(id) : "") : kind === "comp" ? compName(id) : String((find(kind, id) || {}).name || "").replace(/\s*\(Default\)\s*$/i, "");
  const tierOf = (kind, id) => { try { return itemTier(kind, id); } catch (e) { return "free"; } };
  const inUse = (kind, id) => {
    const c = cfg();
    if (kind === "skin") return c.skin === id;
    if (kind === "card") return cardStyleOf(null) === id;
    if (kind === "note") return noteShapeOf(null) === id;
    if (kind === "pin") return notePinOf(null) === id;
    if (kind === "comp") return curComp() === id;
    if (kind === "cm") return !!CM() && CM().current() === id;
    if (kind === "aset") { try { return !!SC() && SC().setWorn(id); } catch (e) { return false; } }
    return false;
  };
  // "300 Bucks" (Studyboard Bucks, the green bills: what the server calls credits)
  const BK = n => { try { if (CR() && CR().bucks) return CR().bucks(n); } catch (e) {} return `${n} Bucks`; };
  const price = (kind, id) => { try { return CR() && CR().enabled && CR().enabled() ? CR().priceOf(kind, id) : 0; } catch (e) { return 0; } };
  const yours = (kind, id) => STORE.paywall ? owns(kind, id) : tierOf(kind, id) === "free";
  // The little label on a tile: In Use, Yours, Free, a price, or Pro
  const has = (kind, id) => kind === "cm" ? cmOwns(id) : owns(kind, id);
  function tag(kind, id){
    if (inUse(kind, id)) return `<em class="sbh-tag on">In Use</em>`;
    if (kind === "cm") { if (CM() && CM().free(id)) return `<em class="sbh-tag free">Free</em>`; if (STORE.paywall && cmOwns(id)) return `<em class="sbh-tag own">Yours</em>`; if (!STORE.paywall) return PRO_BADGE; const p = price("cm", id); return p ? `<em class="sbh-tag cost">${BK(p)}</em>` : PRO_BADGE; }
    const tier = tierOf(kind, id);
    if (!STORE.paywall) return tier === "pro" ? PRO_BADGE : `<em class="sbh-tag free">Free</em>`;
    if (kind === "skin" && holOnly(id)) return `<em class="sbh-tag free">${HOLIDAY_THEMES.label(id)}</em>`;
    if (owns(kind, id) && tier === "pro") return `<em class="sbh-tag own">Yours</em>`;
    if (tier !== "pro") return `<em class="sbh-tag free">Free</em>`;
    const p = price(kind, id);
    return p ? `<em class="sbh-tag cost">${BK(p)}</em>` : PRO_BADGE;
  }

  /* ---------- Pictures ---------- */
  // A companion: the cached bitmap the companion shop keeps (made in quiet moments, swapped in when ready); its
  // first drawing carries its own styles, so the eyes and lids look right even before the bitmap is made
  const compPic = (id, face, big, set) => {
    try {
      // big (the Build Your Look preview): drawn large and alive (98-companion.js stageHtml), so it's sharp and shows what it's like;
      // set: a Signature Set it's trying on (a companion whose theme pack isn't here can't wear it: its pieces show beside it)
      if (big && window.SBCOMP && SBCOMP.stageHtml) { const h = SBCOMP.stageHtml(id, set); if (h) return `<span class="sbh-comp sbh-comp-live" aria-hidden="true">${h}</span>${set && /cp-stage-img/.test(h) && SC() ? `<span class="sbh-st-set" aria-hidden="true">${SC().setIcons(set)}</span>` : ""}`; }
      if (window.SBCOMP && SBCOMP.stillHtml) { const h = SBCOMP.stillHtml(id, face ? 40 : 64); if (h) return `<span class="sbh-comp${face ? " face" : ""}" aria-hidden="true">${h}</span>`; }
    } catch (e) {}
    return `<span class="sbh-comp sbh-comp-none"></span>`;
  };
  const stkPic = keys => window.SBUI && SBUI.stkCell ? `<span class="sbh-stks">${keys.slice(0, 4).map(k => SBUI.stkCell(k)).join("")}</span>` : "";
  const cardPic = id => `<div class="cs-demo cs-${esc(id)}"><span class="face"><span class="face-label">Front</span><span class="face-text">Mitochondria</span></span></div>`;
  function pic(kind, id, i){
    if (kind === "skin") { const s = SKINS.find(x => x.id === id); return s ? skinPreview(s, dark()) : ""; }
    if (kind === "card") return cardPic(id);
    if (kind === "note") return noteDemo(id, notePinOf(null), (i || 0) + 1);
    if (kind === "pin") return noteDemo(noteShapeOf(null), id, (i || 0) + 1);
    if (kind === "sticker") { const p = STICKER_PACKS.find(x => x.id === id); return p ? stkPic(Object.keys(p.items)) : ""; }
    if (kind === "comp") return compPic(id);
    if (kind === "cm") return CM() ? `<span class="sbh-cm">${CM().pic(id, LOOK ? LOOK.skin : cfg().skin)}</span>` : "";
    // a set: the companion in use wearing all of it (its pieces in a row when there's none); "" is no set
    if (kind === "aset") { if (!id) return `<span class="sbh-noset" aria-hidden="true">—</span>`; let h = ""; try { h = SC() ? SC().setPic(id, "") : ""; } catch (e) {} return `<span class="sbh-set">${h}</span>`; }
    return "";
  }
  // A tile: tapping a theme, companion, sticker pack or flashcard style tries it on; a pin or note shape is used (or unlocked)
  const TRY = {skin: 1, comp: 1, card: 1, cm: 1, aset: 1};
  function tile(kind, id, i){
    const n = nameOf(kind, id); if (!n) return "";
    const act = TRY[kind] ? `data-act="sbh-try"` : `data-act="shop-use"`;
    return `<button type="button" class="sbh-tile sbh-k-${kind}${inUse(kind, id) ? " on" : ""}" ${act} data-kind="${kind}" data-id="${esc(id)}" aria-label="${esc(n)}${TRY[kind] ? ": try it on" : ""}">
      <span class="sbh-pic">${pic(kind, id, i)}</span><span class="sbh-meta"><b>${esc(n)}</b>${tag(kind, id)}</span></button>`;
  }

  /* ---------- Home ---------- */
  const ROWS = [
    ["collections", "skin", () => tpThemes()],
    ["sets", "aset", () => setIds(cfg().skin)],
    ["themes", "skin", () => SKINS.filter(s => !s.photo && (s.group || "plain") === "plain").map(s => s.id), "Free Themes", "Plain colors, ready to use"],
    ["stickers", "sticker", () => LIST.sticker().filter(p => !p.theme).map(p => p.id).concat(LIST.sticker().filter(p => p.theme).map(p => p.id))],
    ["cards", "card", () => LIST.card().map(c => c.id)],
    ["pins", "pin", () => LIST.pin().map(p => p.id)],
    ["notes", "note", () => NOTE_SHAPES.map(n => n.id)]
  ,
    ["maps", "cm", () => cmSale()]
  ];
  // The featured Collection changes each week, and skips ones already owned when there are others. In the week up to a holiday (and
  // on the day) it's that holiday's
  function featured(){
    const ths = tpThemes(); if (!ths.length) return "";
    const hol = typeof HOLIDAY_THEMES === "undefined" ? "" : HOLIDAY_THEMES.soon(id => ths.includes(id)); if (hol) return hol;
    const wk = Math.floor(Date.now() / (7 * 864e5)), order = ths.map((_, i) => ths[(i + wk) % ths.length]);
    return order.find(th => !STORE.paywall || !owns("skin", th)) || order[0];
  }
  // A peek at what a Collection brings: its companions' faces and a few of its stickers
  function inside(th){
    const r = rec(th), cs = compsOf(th).slice(0, 3), p = r && r.pack && STICKER_PACKS.find(x => x.id === r.pack);
    const ks = p ? Object.keys(p.items).slice(0, 4) : [];
    if (!cs.length && !ks.length) return "";
    return `<div class="sbh-inside" aria-hidden="true">${cs.map(c => compPic(c, true)).join("")}${ks.length && window.SBUI && SBUI.stkCell ? ks.map(k => SBUI.stkCell(k)).join("") : ""}</div>`;
  }
  function heroHtml(){
    const th = featured(), s = th && SKINS.find(x => x.id === th);
    const what = th && CR() && CR().contents ? CR().contents(th).slice(1).map(x => x.replace(/^Its /, "").replace(/:.*$/, "")).join(", ") : "";
    const own = !th || owns("skin", th), p = th ? price("skin", th) : 0;
    const feat = s ? `<div class="sbh-hero">
        <div class="sbh-hero-pic">${skinPreview(s, true)}</div>
        <div class="sbh-hero-t"><span class="sbh-eyebrow">Featured Collection</span><b>${esc(s.name)}</b>${what ? `<span>${esc("Comes with " + what)}</span>` : ""}
          ${inside(th)}
          <div class="sbh-hero-acts">${own ? `<button type="button" class="btn sbh-light" data-act="sbh-try" data-kind="skin" data-id="${esc(th)}">Try It On</button>${inUse("skin", th) ? `<span class="sbh-hero-p">In use</span>` : `<button type="button" class="btn sbh-ghost" data-act="shop-use" data-kind="skin" data-id="${esc(th)}">Use It</button>`}`
            : `<button type="button" class="btn sbh-gold" data-act="shop-unlock" data-kind="skin" data-id="${esc(th)}">${p ? `Get It · ${BK(p)}` : "Get It With Pro"}</button>${p && typeof PLAN !== "undefined" && PLAN && !PLAN.isPro() ? `<button type="button" class="btn sbh-pro" data-act="plan-open">Get Pro</button>` : ""}`}</div></div></div>` : "";
    const sk = SKINS.find(x => x.id === cfg().skin) || SKINS[0], cp = curComp();
    const build = `<button type="button" class="sbh-build" data-act="sbh-go" data-id="look">
        <span class="sbh-build-pics" aria-hidden="true"><span class="sbh-mini">${skinPreview(sk, dark())}</span>${cp ? compPic(cp) : ""}</span>
        <b>Build Your Look</b><span>Start from any theme, then try its companions, a flashcard style, a pin and a map style on your own board.</span>
        <em>Start Building</em></button>`;
    return `<div class="sbh-top${feat ? "" : " solo"}">${feat}${build}</div>`;
  }
  function rowHtml([tab, kind, ids, title, sub]){
    const list = []; for (const id of ids()) { if (nameOf(kind, id)) list.push(id); if (list.length === 6) break; }
    if (!list.length) return "";
    return `<section class="sbh-row" data-row="${tab}"><div class="sbh-row-h"><h3>${esc(title || NAMES[tab])}</h3><span class="mini">${esc(sub || SUBS[tab])}</span><button type="button" class="link-btn" data-act="sbh-go" data-id="${tab}">See All ›</button></div>
      <div class="sbh-grid">${list.map((id, i) => tile(kind, id, i)).join("")}</div></section>`;
  }
  const TYPES = [["themes", "Themes"], ["collections", "Collections"], ["sets", "Signature Sets"], ["stickers", "Stickers"], ["cards", "Flashcards"], ["pins", "Pins"], ["notes", "Note Shapes"], ["maps", "Map Styles"]];
  // A redraw while the student is part way down the page (they used something) draws every row, so the place holds
  let EAGER = false;
  function homeHtml(){
    return `<div class="sbh-bar"><div class="ui-shop-q" role="search"><input type="search" id="sbhQ" data-noenter placeholder="Search themes, stickers, companions…" aria-label="Search the Style Shop" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="40" value="${esc(Q)}"></div>
      <div class="sbh-types" role="group" aria-label="Browse">${TYPES.map(([k, l]) => `<button type="button" class="ui-chip" data-act="sbh-go" data-id="${k}">${l}</button>`).join("")}</div></div>
      <div class="sbh-res" id="sbhRes"${Q ? "" : " hidden"}>${Q ? resultsHtml(Q) : ""}</div>
      <div class="sbh-home"${Q ? " hidden" : ""}>${heroHtml()}${ROWS.map((r, i) => i < 1 || EAGER ? rowHtml(r) : `<section class="sbh-row sbh-wait" data-wait="${i}"></section>`).join("")}</div>`;
  }
  // Searching from the home looks through everything, by name (and a theme's group)
  function resultsHtml(q){
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), hit = t => words.every(w => t.includes(w));
    const out = [];
    [["skin", LIST.skin()], ["sticker", LIST.sticker()], ["card", LIST.card()], ["pin", LIST.pin()], ["note", NOTE_SHAPES], ["comp", LIST.comp().filter(c => c.theme === "plain" || shown(c))]].forEach(([kind, list]) => list.forEach(x => {
      const text = [x.name, x.desc, x.group, x.theme && (SKINS.find(s => s.id === x.theme) || {}).name, kind === "comp" ? "companion " + (x.kind || "") : kind === "sticker" ? "stickers" : kind === "card" ? "flashcard" : kind].join(" ").toLowerCase();
      if (hit(text)) out.push([kind, x.id]);
    }));
    setList().forEach(x => { const text = [x.name, x.blurb, x.cat, x.pieces.join(" "), x.skins.map(th => (SKINS.find(s => s.id === th) || {}).name).join(" "), "set signature sets companion outfit accessories"].join(" ").toLowerCase(); if (hit(text)) out.push(["aset", x.id]); });
    if (!out.length) return `<p class="ui-none">Nothing matches “${esc(q.slice(0, 24))}”. Try another word.</p>`;
    return `<p class="mini sbh-n">${out.length} ${out.length === 1 ? "match" : "matches"}${out.length > 36 ? ", the first 36 shown" : ""}</p><div class="sbh-grid sbh-wrap">${out.slice(0, 36).map(([k, id], i) => tile(k, id, i)).join("")}</div>`;
  }

  // See All for concept map styles: they live in the concept map module, so this page is drawn here
  function mapsHtml(){
    const ids = (CM() ? ["theme", "plain"] : []).concat(cmSale());
    return `<div class="sbh-back"><button type="button" class="link-btn" data-act="sbh-go" data-id="home">‹ Shop</button><h3>${NAMES.maps}</h3><span class="mini">${SUBS.maps}. Tap one to try it on.</span></div>
      <div class="sbh-grid sbh-wrap">${ids.map((id, i) => tile("cm", id, i)).join("")}</div>`;
  }

  // See All for Signature Sets: the ones made for the theme in use first, then each kind of theme's
  function setsHtml(){
    const th = cfg().skin, mine = setsFor(th), all = setList(), cats = [...new Set(all.map(x => x.cat))];
    const sk = SKINS.find(x => x.id === th), grid = ids => `<div class="sbh-grid sbh-wrap">${ids.map((id, i) => tile("aset", id, i)).join("")}</div>`;
    const sec = (h, sub, ids) => ids.length ? `<section class="sbh-row sbh-set-sec"><div class="sbh-row-h"><h3>${esc(h)}</h3>${sub ? `<span class="mini">${esc(sub)}</span>` : ""}</div>${grid(ids)}</section>` : "";
    return `<div class="sbh-back"><button type="button" class="link-btn" data-act="sbh-go" data-id="home">‹ Shop</button><h3>${NAMES.sets}</h3><span class="mini">${SUBS.sets}. Each comes with its theme's Collection, free with Pro, or on its own. Tap one to try it on.</span></div>
      ${sec(`Made for ${sk ? sk.name : "Your Theme"}`, "Matches the theme you're using", mine)}
      ${cats.map(ct => sec(ct, "", all.filter(x => x.cat === ct && !mine.includes(x.id)).map(x => x.id))).join("")}`;
  }

  /* ---------- Yours ---------- */
  let YROWS = [];
  // a kind's tiles in Yours: the first ones now, the rest in batches just after, so a long list (every theme, on Pro) opens at once
  const YT = {}, YBATCH = 12;
  const ytile = (kind, id, i) => kind === "aset" ? tile(kind, id, i).replace(/data-act="sbh-try"/, 'data-act="sbh-set"').replace(/: try it on"/, ': wear it"') : kind === "skin" || kind === "card" ? tile(kind, id, i).replace(/data-act="sbh-try"/, 'data-act="shop-use"').replace(/: try it on"/, '"') : tile(kind, id, i);
  function ytiles(kind, ids, from){
    const end = EAGER ? ids.length : Math.min(ids.length, from + YBATCH), key = kind;
    YT[key] = {kind, ids};
    return ids.slice(from, end).map((id, k) => ytile(kind, id, from + k)).join("") + (end < ids.length ? `<span class="sbh-tw" data-wait="t${key}:${end}"></span>` : "");
  }
  function yoursHtml(){
    const c = cfg(), cp = curComp();
    const cur = {skin: c.skin, comp: cp, aset: setNow(), card: cardStyleOf(null), note: noteShapeOf(null), pin: notePinOf(null), cm: CM() ? CM().current() : ""};
    const now = SLOTS.map(([slot, k, l]) => [k, cur[slot], l]).filter(([k, id]) => id && nameOf(k, id));
    const strip = `<div class="sbh-now"><div class="sbh-now-t"><b>Your Look Now</b><span class="mini">What your board is wearing. Tap one to change it.</span></div>
      <div class="sbh-now-l">${now.map(([k, id, l], i) => { const tab = {skin: "themes", comp: "look", aset: "sets", card: "cards", note: "notes", pin: "pins", cm: "maps"}[k], inner = `<span class="sbh-pic">${pic(k, id, i)}</span><span><em>${l}</em><b>${esc(nameOf(k, id))}</b></span>`;
        return tab ? `<button type="button" class="sbh-now-i sbh-k-${k}" data-act="sbh-go" data-id="${tab}" aria-label="${esc(l)}: ${esc(nameOf(k, id))}. Change it">${inner}</button>` : `<div class="sbh-now-i sbh-k-${k}">${inner}</div>`; }).join("")}</div></div>`;
    const groups = [["themes", "skin", LIST.skin().map(s => s.id).concat(SKINS.filter(s => s.photo).map(s => s.id))], ["stickers", "sticker", LIST.sticker().map(p => p.id)], ["cards", "card", LIST.card().map(x => x.id)], ["pins", "pin", LIST.pin().map(x => x.id)], ["notes", "note", NOTE_SHAPES.map(x => x.id)], ["maps", "cm", cmSale()], ["sets", "aset", setIds(c.skin)]];
    const kindName = {sets: "Signature Sets", themes: "Themes", companions: "Companions", stickers: "Sticker Packs", cards: "Flashcard Styles", pins: "Pins", notes: "Note Shapes", maps: "Concept Map Styles"};
    YROWS = groups.map(([tab, kind, ids]) => {
      const mine = ids.filter(id => has(kind, id) && nameOf(kind, id)).sort((a, b) => (inUse(kind, b) - inUse(kind, a)) || ((tierOf(kind, b) === "pro") - (tierOf(kind, a) === "pro")));
      if (!mine.length) return null;
      return () => `<section class="sbh-row"><div class="sbh-row-h"><h3>${kindName[tab]}</h3><span class="mini">${mine.length} yours</span><button type="button" class="link-btn" data-act="sbh-go" data-id="${tab}">Shop ${kindName[tab]} ›</button></div><div class="sbh-grid sbh-wrap">${ytiles(kind, mine, 0)}</div></section>`;
    }).filter(Boolean);
    // the first two kinds now, the rest just before they scroll into view (as on the Shop page)
    const rows = YROWS.map((f, i) => i < 2 || EAGER ? f() : `<section class="sbh-row sbh-wait" data-wait="y${i}"></section>`).join("");
    return strip + (rows || `<p class="sbh-note">Nothing bought yet. Free items are always yours, and anything you get with Bucks or Pro shows up here. <button type="button" class="link-btn" data-act="sbh-go" data-id="home">Browse the Shop</button></p>`);
  }

  /* ---------- Build Your Look ---------- */
  // Starting from a theme fills in its own companion, sticker pack and flashcard style
  function matchTo(th){
    const r = rec(th), cs = compsOf(th);
    LOOK.skin = th;
    LOOK.comp = cs.includes(LOOK.comp) ? LOOK.comp : cs[0] || "";
    // the theme's own Signature Set (it comes with the Collection); a theme without one goes back to the set worn now
    const ss = setsFor(th); LOOK.aset = ss.includes(LOOK.aset) ? LOOK.aset : ss[0] || (LOOK0 ? LOOK0.aset : "") || "";
    if (r && r.card) LOOK.card = r.card;
    if (r && r.pins && r.pins.length) LOOK.pin = r.pins[0];
  }
  function startLook(kind, id){
    // as it is on the board now
    const c = cfg(), r = rec(c.skin), now = {skin: c.skin, comp: curComp(), aset: setNow(), card: cardStyleOf(null), note: noteShapeOf(null), pin: notePinOf(null), cm: CM() ? CM().current() : ""};
    if (now.card === "theme") now.card = (r && r.card) || "index";
    // A piece tapped in the Shop is tried on the board as it is now, not on a look tried earlier and left: that showed a theme they
    // don't have on, and Done would have put it on
    if (kind) LOOK = null;
    // Going back to a look begun earlier keeps the pieces picked for it; the rest follows the board, which may have changed since (another theme
    // used from Themes, or a sync), or wearing the look would put the old theme back
    if (LOOK && LOOK0) {
      const skin = LOOK.skin;
      Object.keys(now).forEach(k => { if (LOOK[k] === LOOK0[k]) LOOK[k] = now[k]; });
      if (LOOK.skin !== skin && !compsOf(LOOK.skin).includes(LOOK.comp)) LOOK.comp = now.comp;
    } else LOOK = Object.assign({}, now);
    LOOK0 = now;   // so Done only puts on what was changed
    if (kind === "skin") matchTo(id);
    else if (kind === "comp") { const c = allComps().find(x => x.id === id); if (c && c.theme && c.theme !== "plain" && SKINS.some(s => s.id === c.theme) && c.theme !== LOOK.skin) matchTo(c.theme); LOOK.comp = id; }
    else if (kind === "aset") LOOK.aset = id;
    else if (kind === "card") LOOK.card = id;
    else if (kind === "note") LOOK.note = id;
    else if (kind === "pin") LOOK.pin = id;
    else if (kind === "cm") LOOK.cm = id;
    OPEN = kind || OPEN;
  }
  // Stickers aren't a slot: any pack can go on any note, whatever the theme
  const SLOTS = [["skin", "skin", "Theme"], ["comp", "comp", "Companion"], ["aset", "aset", "Signature Set"], ["card", "card", "Flashcard Style"], ["pin", "pin", "Pin"], ["cm", "cm", "Concept Map Style"]];
  function options(slot){
    const th = LOOK.skin, r = rec(th), mine = (k, ids) => ids.filter(id => nameOf(k, id));
    const lead = (first, rest) => [...new Set(first.filter(Boolean).concat(rest))];
    if (slot === "skin") return mine("skin", lead([th, cfg().skin], tpThemes().concat(SKINS.filter(s => !s.photo).map(s => s.id))));
    if (slot === "comp") return mine("comp", compsOf(th));
    // "" first: no set (what it wears now stays on)
    if (slot === "aset") return [""].concat(mine("aset", lead([LOOK.aset], setIds(th))));
    if (slot === "note") return mine("note", lead([LOOK.note], NOTE_SHAPES.map(n => n.id)));
    if (slot === "pin") return mine("pin", lead((r && r.pins || []).concat(LOOK.pin), LIST.pin().map(p => p.id)));
    if (slot === "cm") return CM() ? lead([LOOK.cm], CM().ids()) : [];
    return mine("card", lead([r && r.card, LOOK.card], LIST.card().map(c => c.id)));
  }
  // The large preview uses the scene's own picture, not the small bitmap kept for tiles, so it stays sharp
  function sharpPrev(s, dk){
    // (a scene theme's still: the large one made for this preview, stills/scene-big, not the small one the lists use)
    const h = skinPreview(s, dk), big = (window.SBUI && SBUI.thumbOrig ? SBUI.thumbOrig(s.id, dk) : "").replace(/^stills\/scene\//, "stills/scene-big/");
    return big ? h.replace(/(<span class="sp-art[^"]*"[^>]*>\s*<img[^>]*\ssrc=")[^"]+"/, `$1${big}"`) : h;
  }
  function stageHtml(){
    const s = SKINS.find(x => x.id === LOOK.skin) || SKINS[0], dk = LDARK == null ? dark() : LDARK;
    return `<div class="sbh-stage" aria-label="Preview of your board in this look" role="img">
      <div class="sbh-stage-in">${sharpPrev(s, dk)}</div>
      <div class="sbh-st-note">${noteDemo(LOOK.note || noteShapeOf(null), LOOK.pin || notePinOf(null), 2, "")}</div>
      ${LOOK.cm && CM() ? `<div class="sbh-st-cm">${String(CM().pic(LOOK.cm, LOOK.skin)).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')}</div>` : ""}
      <div class="sbh-st-card">${cardPic(LOOK.card)}</div>
      ${LOOK.comp ? `<div class="sbh-st-comp">${compPic(LOOK.comp, false, true, LOOK.aset)}</div>` : ""}</div>`;
  }
  function lookHtml(){
    const dk = LDARK == null ? dark() : LDARK, th = LOOK.skin, ths = SKINS.find(x => x.id === th);
    const pieces = SLOTS.map(([slot, kind]) => [slot, kind, LOOK[slot]]).filter(([, k, id]) => id && nameOf(k, id));
    const need = pieces.filter(([, k, id]) => !has(k, id));
    const cost = need.reduce((n, [, k, id]) => n + price(k, id), 0);
    const col = rec(th) && !owns("skin", th) ? price("skin", th) : 0;
    const setIn = id => !!rec(th) && setsFor(th).includes(id);
    const inCol = need.filter(([, k, id]) => k === "skin" || (find(k, id) || {}).theme === th || (k === "comp" && compsOf(th).includes(id)) || (k === "aset" && setIn(id)));
    const slots = SLOTS.map(([slot, kind, label]) => {
      const id = LOOK[slot], open = OPEN === slot;
      // Companions: every one of the theme's comes with it; the pick is only which one sits on the board
      const cs = slot === "comp" ? compsOf(th).filter(c => compName(c)) : [];
      // Pins likewise: with one of the theme's own pins picked, all of its pins come with it
      const tp = slot === "pin" && rec(th) && (rec(th).pins || []).includes(id) ? rec(th).pins.filter(p => nameOf("pin", p)) : [];
      const n = cs.length > 1 ? cs.map(compName).join(", ") : tp.length > 1 ? tp.map(p => nameOf("pin", p)).join(", ") : id ? nameOf(kind, id) : slot === "aset" ? "No Set" : "";
      if (cs.length > 1) label = `All ${cs.length} Companions`;
      if (tp.length > 1) label = `All ${tp.length} Pins`;
      const themeTag = `<em class="sbh-tag theme">${esc((ths ? ths.name : "Theme") + " Theme")}</em>`;
      const opts = open ? options(slot) : [];
      return `<div class="sbh-slot${open ? " open" : ""}">
        <button type="button" class="sbh-slot-h" data-act="sbh-slot" data-id="${slot}" aria-expanded="${open}"><span class="sbh-pic sbh-k-${kind}">${id || kind === "aset" ? pic(kind, id, 1) : ""}</span><span class="sbh-slot-t"><em>${label}</em><b>${n ? esc(n) : "None"}</b></span>${!id ? "" : kind === "comp" || (tp.length && !has("pin", id)) || (kind === "aset" && setIn(id) && !has("aset", id)) ? themeTag : tag(kind, id)}</button>
        ${open && cs.length > 1 ? `<p class="mini sbh-opt-note">All ${cs.length} come with the ${esc(ths ? ths.name : "")} theme. Pick the one on your board:</p>` : ""}
        ${open && slot === "aset" ? `<p class="mini sbh-opt-note">${setsFor(th).length ? `${setsFor(th).length === 1 ? "Its own set comes" : "Its own sets come"} with the ${esc(ths ? ths.name : "")} theme. Any other set is ${has("aset", setIds(th).find(x => !setsFor(th).includes(x)) || "") ? "yours to wear" : "free with Pro, or bought on its own"}:` : `Every set is free with Pro, or bought on its own. Pick one to try it on:`}</p>` : ""}
        ${open && tp.length > 1 ? `<p class="mini sbh-opt-note">All ${tp.length} come with the ${esc(ths ? ths.name : "")} theme. Pick the one your notes use, or any other pin:</p>` : ""}
        ${open ? `<div class="sbh-opts${MORE[slot] ? " all" : ""}">${slot === "comp" && !opts.length ? `<p class="mini">This theme has no companions of its own.</p>` : ""}${opts.slice(0, MORE[slot] ? opts.length : 30).map(o => { const on = o === (id || ""), nm = o || slot !== "aset" ? nameOf(kind, o) : "No Set"; return `<button type="button" class="sbh-opt sbh-k-${kind}${on ? " on" : ""}" data-act="sbh-pick" data-slot="${slot}" data-id="${esc(o)}" aria-pressed="${on}" title="${esc(nm)}" aria-label="${esc(nm)}">${pic(kind, o, 1)}</button>`; }).join("")}</div>
          ${opts.length > 30 && slot !== "cm" ? `<button type="button" class="link-btn sbh-more" data-act="sbh-more" data-id="${slot}" aria-expanded="${!!MORE[slot]}">${MORE[slot] ? "Show Fewer" : `See All ${opts.length - (slot === "aset" ? 1 : 0)} ${esc(NAMES[({skin: "themes", card: "cards", comp: "companions", note: "notes", pin: "pins", aset: "sets"})[slot] || "themes"])}`}</button>` : ""}` : ""}
      </div>`;
    }).join("");
    // A bundle: the theme and its Collection for one Collection price, with the flashcard style, pin and map style picked
    // each taking the place of the theme's own (a true swap: the theme's own piece of that kind doesn't come with the look)
    const SELL = {card: 1, pin: 1, cm: 1};
    const credits = !!(CR() && CR().enabled && CR().enabled() && CR().buyBundle);
    const extras = need.filter(([, k, id]) => SELL[k] && !(k === "card" && rec(th) && rec(th).card === id) && !(k === "pin" && rec(th) && (rec(th).pins || []).includes(id))).slice(0, 5);
    const bundle = credits && col > 0;
    const proOnly = need.filter(([, k, id]) => !price(k, id) && k !== "skin" && k !== "comp" && !(k === "aset" && setIn(id)));
    // a Signature Set that isn't this theme's own: bought by itself (its own sheet), as the bundle is a Collection plus pieces for notes
    const setOut = need.find(([, k, id]) => k === "aset" && !setIn(id) && price(k, id));
    const setBtn = setOut ? `<button type="button" class="btn small" data-act="sbh-set" data-id="${esc(setOut[2])}">Get ${esc(nameOf("aset", setOut[2]))} Set · ${BK(price("aset", setOut[2]))}</button>` : "";
    const names = l => l.map(([, k, id]) => esc(nameOf(k, id))).join(", ");
    let sum, main = "";
    if (!need.length) sum = `<p class="sbh-sum ok">Everything here is yours. Wear it whenever you like.</p>`;
    else if (bundle) {
      // what each swapped-in piece takes the place of (nothing, for a theme with no piece of that kind of its own)
      const r0 = rec(th) || {}, pinsOwn = (r0.pins || []).filter(p => nameOf("pin", p));
      const ownOf = k => k === "card" ? (r0.card && nameOf("card", r0.card) ? `the theme's own flashcard style (${esc(nameOf("card", r0.card))})` : "") : k === "pin" ? (pinsOwn.length ? `the theme's own ${pinsOwn.length > 1 ? "pins" : "pin"} (${pinsOwn.map(p => esc(nameOf("pin", p))).join(", ")})` : "") : "the theme's own map style";
      const swaps = extras.map(([, k, id]) => [esc(nameOf(k, id)), ownOf(k)]);
      const kept = ["its companions", "its sticker pack"].concat(inCol.some(([, k]) => k === "aset") && LOOK.aset ? [`its ${esc(nameOf("aset", LOOK.aset))} Signature Set`] : [], !extras.some(([, k]) => k === "card") && r0.card ? ["its flashcard style"] : [], !extras.some(([, k]) => k === "pin") && pinsOwn.length ? ["its pins"] : []);
      sum = `<div class="sbh-sum"><div class="sbh-col"><span>This look, together</span><b>${BK(col)}</b></div>
        <p class="mini">The ${esc(ths ? ths.name : "")} theme with ${kept.slice(0, -1).join(", ")} and ${kept[kept.length - 1]}.${swaps.map(([n, o]) => o ? ` ${n} takes the place of ${o}.` : ` ${n} comes with it.`).join("")}${swaps.some(x => x[1]) ? " A piece you swap out can still be bought on its own later." : ""}${proOnly.length ? ` ${names(proOnly)} ${proOnly.length === 1 ? "comes" : "come"} with Studyboard Pro.` : ""}${setOut ? ` The ${esc(nameOf("aset", setOut[2]))} set isn't part of it: get it on its own.` : ""}</p></div>`;
      main = `<button type="button" class="btn primary sbh-buy" data-act="sbh-bundle">Get This Look · ${BK(col)}</button>${setBtn}`;
    } else {
      sum = `<div class="sbh-sum">${cost ? `<div><span>${need.length === 1 ? "The piece" : `The ${need.length} pieces`} you don't have</span><b>${BK(cost)}</b></div>` : ""}${!cost ? `<p class="mini">${names(need)} ${need.length === 1 ? "comes" : "come"} with Studyboard Pro.</p>` : ""}</div>`;
      const buyable = need.filter(([, k, id]) => price(k, id));
      main = buyable.map(([, k, id]) => k === "aset" ? `<button type="button" class="btn small" data-act="sbh-set" data-id="${esc(id)}">Get ${esc(nameOf(k, id))} Set</button>` : `<button type="button" class="btn small" data-act="shop-unlock" data-kind="${k}" data-id="${esc(id)}">Get ${esc(nameOf(k, id))}</button>`).join("");
      if (main) main = `<div class="sbh-getrow">${main}</div>`;
      if (!buyable.length && typeof PLAN !== "undefined" && PLAN && !PLAN.isPro()) main = `<button type="button" class="btn primary" data-act="plan-open">Get Studyboard Pro</button>`;
    }
    const acts = `<div class="sbh-acts">${main}
        <button type="button" class="btn${need.length ? "" : " primary"}" data-act="sbh-wear"${need.length === pieces.length ? " disabled" : ""}>${need.length ? "Wear What I Have" : "Wear This Look"}</button></div>`;
    return `<div class="sbh-look">
      <div class="sbh-look-l"><div class="sbh-look-h"><button type="button" class="link-btn" data-act="sbh-go" data-id="home">‹ Shop</button><h3>Build Your Look</h3>
        <div class="segb sbh-dk" role="group" aria-label="Preview in"><button type="button" data-act="sbh-dark" data-id="0" aria-pressed="${!dk}">Light</button><button type="button" data-act="sbh-dark" data-id="1" aria-pressed="${dk}">Dark</button></div></div>
        ${stageHtml()}<p class="mini">Your board in this look. Nothing changes until you wear it.</p></div>
      <div class="sbh-look-r">${slots}<div class="sbh-spacer"></div>${sum}${acts}</div></div>`;
  }
  // Wear: every piece the student has goes on; the rest is left as it was
  // quiet: Done in Build Your Look puts on what you built (the pieces that are yours) as it closes, with no toast or redraw when nothing changed
  function wear(quiet){
    const c = cfg(), patch = {};
    const skinOk = owns("skin", LOOK.skin);
    if (skinOk && c.skin !== LOOK.skin) patch.skin = LOOK.skin;
    if (LOOK.card && owns("card", LOOK.card)) { patch.card = LOOK.card; patch.cardAuto = false; }
    if (LOOK.note && owns("note", LOOK.note)) { patch.note = LOOK.note; patch.noteAuto = false; patch.notePicked = true; }
    if (LOOK.pin && owns("pin", LOOK.pin)) { patch.pin = LOOK.pin; patch.pinAuto = false; patch.pinPicked = true; }
    if (LOOK.cm && cmOwns(LOOK.cm)) patch.cmPack = LOOK.cm;
    if (quiet && LOOK0) { [["skin", ["skin"]], ["card", ["card", "cardAuto"]], ["note", ["note", "noteAuto", "notePicked"]], ["pin", ["pin", "pinAuto", "pinPicked"]], ["cm", ["cmPack"]]].forEach(([k, ks]) => { if (LOOK[k] === LOOK0[k]) ks.forEach(x => delete patch[x]); }); }
    const slot0 = compsOf(LOOK.skin).indexOf(LOOK.comp), compGo = skinOk && LOOK.comp && slot0 >= 0 && owns("comp", LOOK.comp) && !(quiet && LOOK0 && LOOK.comp === LOOK0.comp && LOOK.skin === LOOK0.skin);
    // the set goes on the companion that's on the board once the rest is on (only one that's theirs; "" leaves what it wears)
    const setGo = !!LOOK.aset && has("aset", LOOK.aset) && !(quiet && LOOK0 && LOOK.aset === LOOK0.aset && !compGo);
    if (quiet && !Object.keys(patch).length && !compGo && !setGo) return false;
    if (Object.keys(patch).length) { saveStyle(patch); if (patch.skin) try { applySkin(); } catch (e) {} }
    if (compGo) run("comp-theme", {skin: LOOK.skin, slot: String(slot0)});
    if (setGo) try { SC().wearSet(LOOK.aset); } catch (e) {}
    LOOK0 = Object.assign({}, LOOK);
    render(); toast("Your new look is on");
    if (!quiet) draw();
    return true;
  }
  // Done (the shop's footer button) while building a look: what you built goes on as the shop closes. The X still just closes.
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest('[data-act="close"]');
    if (!b || VIEW !== "look" || !LOOK || b.closest(".sheet-head") || !b.closest("dialog") || !b.closest("dialog").querySelector(".sbh-look-l")) return;
    try { wear(true); } catch (x) { console.warn("look", x); }
  }, true);
  const run = (act, data) => { const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = act; Object.assign(b.dataset, data || {}); document.body.appendChild(b); try { b.click(); } finally { b.remove(); } };

  /* ---------- Putting it on the sheet ---------- */
  const sheetOf = () => dlg.querySelector(".sheet.shop");
  function frame(){
    const sheet = sheetOf(); if (!sheet) return null;
    sheet.classList.add("sbh-on");
    const band = sheet.querySelector(".sheet-head");
    if (band && !band.querySelector(".sbh-seg")) {
      const h2 = band.querySelector("h2");
      const seg = `<div class="sbh-seg" role="group" aria-label="Style Shop"><button type="button" data-act="sbh-go" data-id="home">Shop</button><button type="button" data-act="sbh-go" data-id="yours">Yours</button></div>`;
      if (h2) h2.insertAdjacentHTML("afterend", seg); else band.insertAdjacentHTML("afterbegin", seg);
    }
    band && band.querySelectorAll(".sbh-seg [data-id]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === "yours" ? VIEW === "yours" : VIEW !== "yours")));
    return sheet.querySelector(".sheet-body");
  }
  // Makes the page a (shown) match b (new) with as few changes as possible: nodes that are the same are left alone
  function shopMorph(a, b, kidsOnly){
    if (a.nodeType === 1 && !kidsOnly) {
      for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) { if (at.name === "class" || at.name === "style") continue; a.removeAttribute(at.name); }
      for (const at of [...b.attributes]) {
        let v = at.value;
        // a preview's picture marked as drawn (20-scenes.js) stays marked
        if (at.name === "class" && a.classList.contains("sp-in") && !/\bsp-in\b/.test(v)) v += " sp-in";
        if (a.getAttribute(at.name) !== v) a.setAttribute(at.name, v);
      }
      if (!b.hasAttribute("class") && a.hasAttribute("class") && !a.classList.contains("sp-in")) a.removeAttribute("class");
      if (!b.hasAttribute("style") && a.hasAttribute("style")) a.removeAttribute("style");
      if (a.tagName === "INPUT" && a !== document.activeElement && a.value !== b.value) a.value = b.value;
    }
    // a theme's running scene and its recorded loop are added to the preview as it plays (fit): a redraw leaves them where they
    // are, so a pick doesn't send the animation back to its start
    const alive = nd => nd.nodeType === 1 && nd.classList && (nd.classList.contains("sc-live") || nd.classList.contains("sc-loop"));
    const ac = [...a.childNodes].filter(nd => !alive(nd)), bc = [...b.childNodes];
    for (let i = 0; i < bc.length; i++) {
      const x = ac[i], y = bc[i];
      if (!x) { a.appendChild(y); continue; }
      if (x.nodeType === 3 && y.nodeType === 3) { if (x.data !== y.data) x.data = y.data; continue; }
      if (x.nodeType === 1 && y.nodeType === 1 && x.tagName === y.tagName && (x.dataset.id || "") === (y.dataset.id || "") && !(x.tagName === "IMG" && x.getAttribute("src") && !y.getAttribute("src"))) { if (!x.isEqualNode(y)) shopMorph(x, y); continue; }
      a.replaceChild(y, x);
    }
    // (new pieces go before the live scene, which stays on top of the still)
    const lv = [...a.childNodes].filter(alive); if (lv.length) lv.forEach(nd => a.appendChild(nd));
    for (let i = bc.length; i < ac.length; i++) if (ac[i].parentNode === a) a.removeChild(ac[i]);
  }
  function draw(){
    fresh();
    const body = frame(); if (!body) return;
    const y = body.dataset.sbh === VIEW ? body.scrollTop : KEEP[VIEW] || 0;
    EAGER = y > 0;
    body.dataset.sbh = VIEW; body.dataset.uiTab = VIEW;
    body.classList.add("sbh-body");
    const html = VIEW === "yours" ? yoursHtml() : VIEW === "look" ? lookHtml() : VIEW === "maps" ? mapsHtml() : VIEW === "sets" ? setsHtml() : homeHtml();
    // The same page drawn again (a pick, a slot opened, something used): only what changed is touched, so the previews
    // that stay the same aren't made again (their pictures would blank for a moment, and the page jumped)
    if (body.dataset.sbhDrawn === VIEW && body.firstElementChild) {
      const t = document.createElement("div"); t.innerHTML = html;
      // rows already drawn further down stay drawn (not swapped back to an empty placeholder)
      let w, n = 0; while ((w = t.querySelector("[data-wait]")) && n++ < 400) { const h = fillWait(w); if (h) w.outerHTML = h; else w.remove(); }
      shopMorph(body, t, true);
    } else body.innerHTML = html;
    body.dataset.sbhDrawn = VIEW;
    lazyRows(body);
    body.scrollTop = y; requestAnimationFrame(() => { if (body.isConnected && Math.abs(body.scrollTop - y) > 2) body.scrollTop = y; });
    body.addEventListener("scroll", () => { KEEP[VIEW] = body.scrollTop; }, {passive: true});
    fit();
    const q = body.querySelector("#sbhQ");
    if (q) q.addEventListener("input", () => { Q = q.value; const r = body.querySelector("#sbhRes"), h = body.querySelector(".sbh-home"), t = Q.trim(); r.hidden = !t; h.hidden = !!t; r.innerHTML = t ? resultsHtml(t) : ""; });
  }
  // Rows further down are drawn just before they scroll into view, or in a quiet moment, so the shop opens at once
  let rowIO = null;
  function fillRow(el, any){ if ((!any && !el.isConnected) || !el.dataset.wait) return; const w = el.dataset.wait; el.removeAttribute("data-wait"); const h = fillWait(el, w); if (h) el.outerHTML = h; else el.remove(); }
  function fillWait(el, w){ w = w || el.dataset.wait; return w[0] === "t" ? (([k, n]) => YT[k] ? ytiles(YT[k].kind, YT[k].ids, +n) : "")(w.slice(1).split(":")) : w[0] === "y" ? (YROWS[+w.slice(1)] || (() => ""))() : rowHtml(ROWS[+w]); }
  function lazyRows(body){
    const waits = [...body.querySelectorAll("[data-wait]")]; if (!waits.length) return;
    if (rowIO) rowIO.disconnect();
    if (!window.IntersectionObserver) { waits.forEach(fillRow); return; }
    rowIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { rowIO.unobserve(e.target); fillRow(e.target); } }), {root: body, rootMargin: "500px 0px"});
    waits.forEach(w => rowIO.observe(w));
    const idle = window.requestIdleCallback || (f => setTimeout(() => f({timeRemaining: () => 8}), 60));
    const step = () => idle(d => { const w = body.querySelector("[data-wait]"); if (!w || !body.isConnected) return; if (d.timeRemaining() > 6) { rowIO.unobserve(w); fillRow(w); } step(); }, {timeout: 1500});
    setTimeout(step, 400);
  }
  // The board preview is drawn small and scaled up to fill its box
  function fit(){
    const st = dlg.querySelector(".sbh-stage"); if (!st) return;
    // (the board inside is drawn 320 wide, or 240 for a phone's upright screen: 99-shop-home.css)
    const w = st.clientWidth, inW = (st.querySelector(".sbh-stage-in") || {}).offsetWidth || 320; if (w) st.style.setProperty("--k", (w / inW).toFixed(3));
    // a scene theme's own animation, as it runs on the board (20-scenes.js), when its pack is here
    try { if (window.SBSCENE && SBSCENE.live && LOOK) { const box = st.querySelector(".sp-art"), dk = LDARK == null ? dark() : LDARK; if (!SBSCENE.live(box, LOOK.skin, dk)) loopFor(box, LOOK.skin, dk); } } catch (e) {}
  }
  // A theme whose pack this account can't have yet: a short recording of its animation (stills/loop/, scripts/theme-loops.js),
  // played over the still, so it's seen moving before it's bought. Muted, looped, and only while Build Your Look shows it; a theme
  // that doesn't move has none (its still stays), and with animations off it isn't played.
  let LOOP_EL = null;
  const NO_LOOP = new Set();
  function loopFor(box, id, dk){
    const drop = () => { if (LOOP_EL) { try { LOOP_EL.pause(); LOOP_EL.removeAttribute("src"); LOOP_EL.load(); } catch (e) {} LOOP_EL.remove(); LOOP_EL = null; } };
    const src = `stills/loop/${id}-${dk ? "d" : "l"}.mp4`;
    if (!box || !SBSCENE.has(id) || box.querySelector(".sc-live") || !SBSCENE.motionOK() || NO_LOOP.has(src)) { drop(); return; }
    // the preview redrawn (a pick) gives it a new box: the same video moves into it and goes on from where it was
    if (LOOP_EL && LOOP_EL.dataset.src === src) { if (LOOP_EL.parentNode !== box) box.appendChild(LOOP_EL); if (LOOP_EL.paused) LOOP_EL.play().catch(() => {}); return; }
    drop();
    const v = document.createElement("video");
    v.className = "sc-loop"; v.dataset.src = src; v.setAttribute("aria-hidden", "true");
    v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.disablePictureInPicture = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.addEventListener("playing", () => v.classList.add("on"));
    v.addEventListener("error", () => { NO_LOOP.add(src); if (LOOP_EL === v) LOOP_EL = null; v.remove(); });
    v.src = src; box.appendChild(v); LOOP_EL = v;
    v.play().catch(() => {});
  }
  // gone with Build Your Look (or the Shop): it stops loading and playing
  setInterval(() => { if (LOOP_EL && !LOOP_EL.isConnected) { try { LOOP_EL.pause(); LOOP_EL.removeAttribute("src"); LOOP_EL.load(); } catch (e) {} LOOP_EL = null; } }, 1500);
  addEventListener("resize", () => { if (VIEW === "look") fit(); });
  // A category page (See All): a way back to the Shop, with the page's name
  function dress(tab){
    const sheet = sheetOf(), body = frame(); if (!sheet || !body) return;
    body.classList.remove("sbh-body"); delete body.dataset.sbh; delete body.dataset.sbhDrawn;
    if (body.querySelector(".sbh-back")) return;
    body.insertAdjacentHTML("afterbegin", `<div class="sbh-back"><button type="button" class="link-btn" data-act="sbh-go" data-id="home">‹ Shop</button><h3>${esc(NAMES[tab] || "")}</h3><span class="mini">${esc(SUBS[tab] || "")}</span></div>`);
  }

  // The sticker pack peek: a panel over the bottom of the shop with the pack's stickers, closed with ✕, Escape or a tap outside
  let PEEK = null;
  function stkPeek(id, from){
    const sheet = sheetOf(), old = sheet && sheet.querySelector(".sbh-stkpeek");
    if (old) { old.remove(); if (PEEK && PEEK.from && PEEK.from.isConnected) try { PEEK.from.focus({preventScroll: true}); } catch (e) {} }
    PEEK = null;
    const p = id && STICKER_PACKS.find(x => x.id === id); if (!p || !sheet) return;
    const ks = Object.keys(p.items), cell = k => window.SBUI && SBUI.stkCell ? SBUI.stkCell(k) : `<span class="stk-cell">${stickerSvg(k)}</span>`;
    sheet.insertAdjacentHTML("beforeend", `<div class="sbh-stkpeek" role="dialog" aria-label="${esc(p.name)} stickers">
      <div class="sbh-stkpeek-h"><b>${esc(p.name)}</b><span class="mini">${ks.length} stickers</span><button type="button" class="icon-btn sbh-stkpeek-x" data-act="sbh-stk-x" aria-label="Close">✕</button></div>
      <div class="sbh-stkpeek-g">${ks.map(k => `<span class="sbh-stkpeek-c">${cell(k)}</span>`).join("")}</div>
      <p class="mini">Drag them onto your sticky notes from the Stickers envelope beside your Notes board.</p>
      <button type="button" class="btn small primary" data-act="sbh-stk-notes">Go to Notes</button></div>`);
    PEEK = {id, from};
    const x = sheet.querySelector(".sbh-stkpeek-x"); if (x) try { x.focus({preventScroll: true}); } catch (e) {}
  }
  document.addEventListener("pointerdown", e => { if (!PEEK) return; const pk = document.querySelector(".sbh-stkpeek"); if (!pk) { PEEK = null; return; } if (!pk.contains(e.target) && !(e.target.closest && e.target.closest('.sbh-tile.sbh-k-sticker'))) stkPeek(null); }, true);
  dlg.addEventListener("keydown", e => { if (PEEK && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stkPeek(null); } }, true);
  dlg.addEventListener("close", () => { PEEK = null; });
  const prev = styleShop;
  styleShop = function(tab){
    const open = dlg.open && !!dlg.querySelector(".sheet.shop, .sbc-sheet");
    const t = tab || (open ? VIEW : "home");
    if (!open && !tab) { Q = ""; LDARK = null; Object.keys(KEEP).forEach(k => delete KEEP[k]); }
    VIEW = t;
    if (OURS.includes(t)) {
      // already showing one of ours (Shop, Yours, Build Your Look, map styles): just redraw the body, without building the
      // whole old shop again behind it, so switching is instant
      const sh = open && sheetOf();
      if (sh && sh.classList.contains("sbh-on") && tab) { ui.shopTab = t; if (t === "look" && !LOOK) startLook("", ""); try { draw(); } catch (e) { console.warn("shop home", e); } return; }
      // a redraw of the open shop (after using or buying something) builds the sheet again for its header (the Bucks count),
      // but keeps the page that's showing, so it's updated in place rather than drawn from nothing (no flicker or jump)
      const keep = sh && sh.classList.contains("sbh-on") ? sh.querySelector(".sheet-body") : null, kTop = keep ? keep.scrollTop : 0;
      let r; shopShell = true; try { r = prev.call(this, "notes"); } finally { shopShell = false; }
      if (keep) { const nb = sheetOf() && sheetOf().querySelector(".sheet-body"); if (nb && nb !== keep) { nb.replaceWith(keep); keep.scrollTop = kTop; } }
      ui.shopTab = t;
      if (t === "look" && !LOOK) startLook("", "");
      try { draw(); } catch (e) { console.warn("shop home", e); }
      return r;
    }
    const r = prev.apply(this, arguments);
    try { dress(t); } catch (e) { console.warn("shop see all", e); }
    return r;
  };

  hook("act", (act, el) => {
    if (!el || !el.dataset) return false;
    if (act === "sbh-go") { const id = el.dataset.id; if (id !== VIEW) KEEP[id] = 0; if (id === "look" && VIEW !== "look") startLook("", ""); styleShop(id); return true; }
    if (act === "sbh-try") { startLook(el.dataset.kind, el.dataset.id); styleShop("look"); return true; }
    // A sticker pack you have: a look at every sticker in it, over the shop (nothing else is drawn again). One you don't have
    // opens its buy sheet, which shows them too.
    if (act === "shop-use" && el.dataset.kind === "sticker" && el.closest(".sheet.shop.sbh-on") && owns("sticker", el.dataset.id)) { stkPeek(el.dataset.id, el); return true; }
    if (act === "sbh-stk-x") { stkPeek(null); return true; }
    if (act === "sbh-stk-notes") { stkPeek(null); if (dlg.open) dlg.close(); ui.tab = "notes"; try { ui.envOpen = true; localStorage.setItem("studyboard:env", "1"); } catch (e) {} render(); return true; }
    // See All in Build Your Look: the whole list opens in place; Show Fewer folds it back to where the button was
    if (act === "sbh-more") { const k = el.dataset.id; MORE[k] = !MORE[k]; const top = el.getBoundingClientRect().top; draw();
      if (!MORE[k]) { const b = document.querySelector(`.sbh-more[data-id="${k}"]`); if (b) { const sc = b.closest(".sheet-body, .sbh-look-l, dialog") || document.scrollingElement; try { sc.scrollTop += b.getBoundingClientRect().top - top; } catch (e) {} } }
      return true; }
    if (act === "sbh-slot") { OPEN = OPEN === el.dataset.id ? "" : el.dataset.id; draw(); return true; }
    if (act === "sbh-pick") { const s = el.dataset.slot, id = el.dataset.id; if (s === "skin") matchTo(id); else LOOK[s] = id; draw(); return true; }
    // A Signature Set's own button: on, when it's theirs; otherwise its sheet (Pro, Bucks, or the Collection it comes with)
    if (act === "sbh-set") { const id = el.dataset.id; if (!setBy(id) || !SC()) return true;
      if (has("aset", id)) { if (SC().wearSet(id)) { toast(`${nameOf("aset", id)} set is on`); if (dlg.open && dlg.querySelector(".sheet.shop")) styleShop(dlg.querySelector(".sheet.shop.sbh-on") ? VIEW : undefined); } else toast("Pick a companion first, then put the set on."); }
      else SC().buySet(id);
      return true; }
    if (act === "sbh-dark") { LDARK = el.dataset.id === "1"; draw(); return true; }
    if (act === "sbh-wear") { wear(); return true; }
    if (act === "sbh-bundle") {
      if (!LOOK || !CR() || !CR().buyBundle) return true;
      if (CR().signedIn && !CR().signedIn()) { toast("Sign in first to buy with Bucks."); return true; }
      const r = rec(LOOK.skin) || {}, mine = (k, id) => (k === "card" && r.card === id) || (k === "pin" && (r.pins || []).includes(id));
      const items = [["card", LOOK.card], ["pin", LOOK.pin], ["cm", LOOK.cm]].filter(([k, id]) => id && !has(k, id) && price(k, id) && !mine(k, id));
      CR().buyBundle(LOOK.skin, items.slice(0, 3), el).then(ok => { if (ok && LOOK) wear(); });
      return true;
    }
    return false;
  });
  window.SBSHOPHOME = {view: () => VIEW, look: () => (LOOK ? Object.assign({}, LOOK) : null)};
})();
