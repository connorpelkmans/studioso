/* ===== module: 98-companion.js ===== */
/* Studyboard 1.11.0 */
(() => {
  const VB = 120, INK = "#2B2233";
  const DATA = typeof COMP_DATA !== "undefined" ? COMP_DATA : [];
  const GREET_KEY = "studyboard:comp:greeted";

  /* The rig format (parts.over: art in front of anything worn on the body, e.g. a planet's ring; wearOnHead: a head with no neck showing, e.g. a cat in a cup, wears neck items in front of its head; scarfOverArms: arms hanging from the shoulders go behind what's worn at the neck) */
  const PIVOT_PARTS = ["tail", "wingL", "wingR", "armL", "armR", "earL", "earR", "top"];
  const STATIC_PARTS = ["back", "feet", "body", "over", "head", "face", "hat"];
  const POSES = ["stand", "sit", "float"];
  const EYE_STYLES = ["dot", "round", "sparkle"];
  const MOUTH_STYLES = ["smile", "cat"];
  const MOUTH_STATES = ["neutral", "smile", "open", "sleepy"];
  const LINE_KINDS = {tap: 6, pet: 2, hello: 2, morning: 1, night: 1, focus: 2, done: 2, task: 3, break: 1};
  const ANCHORS = ["top", "neck", "chest", "back", "hands"];
  // Signature idles
  const IDLES = {
    tailSwish: "tail", earTwitch: "earL|earR", wingFlutter: "wingL,wingR|armL,armR", finWiggle: "armL|armR|tail|wingL|wingR",
    wave: "armL|armR", headTilt: "head", topBob: "top", bounce: "", hop: "", spin: "", sway: "", waddle: "", sparkle: ""
  };
  /* Props (accessories) */
  // Bought with Studyboard Credits (98-0study-credits.js), the coins students earn by studying: focus time, flashcards, practice
  // quizzes, tasks and presentations, each by how hard it is. The price is set by the prop's rarity (PRICE). Once bought, a prop is kept for
  // good, with or without Pro. The Festive Beanie is only sold between Dec 1 and Jan 6 (and worn any time after).
  // Credits are the only way to get one: props once unlocked by study milestones (cfg().earned, which older versions of the app
  // still write) don't count, so an out-of-date device can't hand out free props. Past studying earned credits to buy them back.
  const ACC = [
    {id: "scarf", rarity: "common", name: "Cozy Scarf"},
    {id: "hat", rarity: "common", name: "Tiny Hat"},
    {id: "bowtie", rarity: "common", name: "Party Bow Tie"},
    {id: "glasses", rarity: "common", name: "Round Glasses"},
    {id: "medal", rarity: "rare", name: "Champion Medal"},
    {id: "cape", rarity: "uncommon", name: "Hero Cape"},
    {id: "star", rarity: "uncommon", name: "Star Badge"},
    {id: "beanie", rarity: "rare", name: "Festive Beanie", festive: true},
    {id: "cap", rarity: "uncommon", name: "Graduation Cap"},
    {id: "crown", rarity: "exotic", name: "Little Crown"}
  ];
  const GENERIC = {
    tap: ["Hi hi! I'm so happy you're here!", "You're doing amazing today!", "One step at a time, and you're crushing it!", "I believe in you so much!", "Yay, it's you! Hello!", "Let's keep the awesome going!"],
    pet: ["Hehe, that tickles! Again!", "You're the best, you know that?"], hello: ["You're back! Yay! Ready when you are!", "Hello hello! I missed you!"],
    morning: ["Good morning! Let's make today great!"], night: ["Late one tonight! Rest soon, okay?"], focus: ["Let's focus together! We've got this!", "Studying right beside you! Go go go!"],
    done: ["Session done! That was AMAZING!", "You did it! So proud of you!"], task: ["WOO! Nice work!", "Yes! One more done!", "Look at you go! Checked off!"], break: ["Stretch time! Big happy stretch!"]
  };

  const num = v => typeof v === "number" && isFinite(v);
  const pt = v => Array.isArray(v) && v.length >= 2 && num(v[0]) && num(v[1]);
  const partSvg = v => typeof v === "string" ? v : v && typeof v.svg === "string" ? v.svg : "";
  // Where a hat rests on these ([x, y, scale, turn]), in place of the spot in their own drawing's file: it sat on a small thing above
  // the head (a flame, a cherry, a violin's scroll) or a little over it. 1: that thing goes away under a hat. A path: only what's
  // inside it stays under a closed hat (the milkshake's cream and straw stay, its cherry goes)
  const HAT_AT = {"hanukkah-candle": [[60, 44, 0.9, 0], 1], "birthday-popper": [[60, 36, 1.06, 0], 1], "diner-shakes": [[59, 34, 1, 0], "M-20 31H71.5V-20H140V140H-20Z"], "concert-violin": [[60, 44, 0.9, 0], 1], "chem-molecule": [[60, 42, 0.95, 0], 1],
    "painting-tube": [[60, 35, 0.95, 0], 1], "france-coco": [[60, 46, 0.95, 0], 1], "venice-gondi": [[60, 44, 0.95, 0], 1], "france-bijou": [[60, 38, 0.95, 0], 1], "thailand-chang": [[60, 28, 0.95, 0], 1],
    "cats-toebean": [[60, 55, 1.05, 0], 1], "midautumn-osma": [[60, 53, 0.8, 0]], "volcano-iggy": [[60, 23, 1, 0]], "film-clappy": [[60, 18, 0.9, -15]],
    "sakura-sprite": [[60, 40.5, 1.06, 0]], "sunflowers-sole": [[60, 22, 0.95, 0]], "diadelosmuertos-cempa": [[60, 33, 0.9, 0]], "graduation-laurel": [[60, 43, 0.9, 0]], "engineering-gear": [[60, 25, 1.06, 0]], "alpine-edelweiss": [[60, 41, 0.8, 0]]};
  function norm(raw, theme, slot){
    if (!raw || typeof raw !== "object" || !raw.id) return null;
    const c = Object.assign({}, raw);
    c.theme = theme; c.slot = slot; c.raw = raw;
    c.pose = POSES.includes(c.pose) ? c.pose : "stand";
    c.size = num(c.size) ? Math.max(0.8, Math.min(1.15, c.size)) : 1;
    c.parts = Object.assign({}, c.parts);
    c.idle = (Array.isArray(c.idle) ? c.idle : []).filter(n => IDLES[n] != null);
    if (!c.idle.length) c.idle = ["bounce"];
    c.cheer = IDLES[c.cheer] != null ? c.cheer : "hop";
    c.eyes = Object.assign({lx: 48, rx: 72, y: 60, r: 5, style: "dot", color: INK}, c.eyes);
    c.mouth = Object.assign({x: 60, y: 70, w: 4, color: INK, style: "smile"}, c.mouth);
    c.anchors = Object.assign({}, c.anchors);
    c.lines = Object.assign({}, c.lines);
    c.neck = pt(c.neck) ? c.neck : [60, 80];
    const seat = HAT_AT[c.id]; if (seat) { c.anchors.top = seat[0]; if (seat[1] === 1) c.hatTop = true; else if (seat[1]) c.hatCut = seat[1]; }
    return c;
  }
  const REG = {}, BYID = {};
  // How many companions a theme offers
  const SET_SIZE = th => th === "plain" ? 6 : 3;
  DATA.forEach(t => {
    if (!t || !t.theme || REG[t.theme]) return;
    const list = (Array.isArray(t.companions) ? t.companions : []).slice(0, SET_SIZE(t.theme)).map((c, i) => norm(c, t.theme, i)).filter(Boolean);
    if (!list.length) return;
    REG[t.theme] = {theme: t.theme, spot: t.spot, list};
    list.forEach(c => { if (!BYID[c.id]) BYID[c.id] = c; });
  });
  // Extra companions (98-comp-extra.js)
  const EXTRA = (typeof COMP_EXTRA !== "undefined" && Array.isArray(COMP_EXTRA) ? COMP_EXTRA : []).map((c, i) => norm(c, "extra", i)).filter(c => c && !BYID[c.id]);
  EXTRA.forEach(c => { BYID[c.id] = c; });
  const extrasOn = () => { try { return EXTRA.length > 0 && !!(window.SBThemes && SBThemes.all()); } catch (e) { return false; } };
  /* ---------- Tiers: a companion has the tier of the theme it lives in (single source of truth: SKINS via themeTier) ----------
     Plain-color companions are free; every companion of a Pro theme is Pro. Registered in STYLE_LISTS so owns("comp", id) works
     like every other shop item (Pro, or owned/earned, or you own the companion's theme). Props (accessories) use their own free flag. */
  Object.keys(REG).forEach(th => REG[th].list.forEach(c => {
    if (STYLE_LISTS.comp.some(x => x.id === c.id)) return;
    STYLE_LISTS.comp.push({id: c.id, name: c.name, theme: th, get tier(){ return themeTier(th); }});
  }));

  /* ---------- Drawing ---------- */
  const OUT = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const f1 = n => Math.round(n * 100) / 100;
  function eyeOpen(e, x){
    const r = e.r, c = e.color || INK;
    if (e.style === "round") {
      return `<g class="cp-look"><g class="cp-pupil"><ellipse cx="${x}" cy="${e.y}" rx="${f1(r * 0.88)}" ry="${r}" fill="${c}" stroke="#fff" stroke-opacity=".75" stroke-width="${f1(Math.max(0.8, r * 0.14))}"/><circle cx="${f1(x + r * 0.3)}" cy="${f1(e.y - r * 0.38)}" r="${f1(r * 0.38)}" fill="#fff"/><circle cx="${f1(x - r * 0.32)}" cy="${f1(e.y + r * 0.4)}" r="${f1(r * 0.18)}" fill="#fff"/><circle cx="${f1(x + r * 0.42)}" cy="${f1(e.y + r * 0.3)}" r="${f1(r * 0.09)}" fill="#fff"/></g></g>`;
    }
    const hl = e.style === "sparkle" ? `<circle cx="${f1(x + r * 0.3)}" cy="${f1(e.y - r * 0.38)}" r="${f1(r * 0.4)}" fill="#fff"/><circle cx="${f1(x - r * 0.32)}" cy="${f1(e.y + r * 0.4)}" r="${f1(r * 0.2)}" fill="#fff"/><circle cx="${f1(x + r * 0.42)}" cy="${f1(e.y + r * 0.3)}" r="${f1(r * 0.1)}" fill="#fff"/>`
      : `<circle cx="${f1(x + r * 0.3)}" cy="${f1(e.y - r * 0.36)}" r="${f1(r * 0.34)}" fill="#fff"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(e.y + r * 0.38)}" r="${f1(r * 0.15)}" fill="#fff"/>`;
    return `<g class="cp-look"><g class="cp-pupil"><ellipse cx="${x}" cy="${e.y}" rx="${f1(r * 0.86)}" ry="${r}" fill="${c}"/>${hl}</g></g>`;
  }
  function eyesSvg(e){
    const r = e.r, w = Math.max(2, f1(r * 0.5)), c = e.color || INK;
    const happy = x => `<path d="M${f1(x - r)} ${f1(e.y + r * 0.35)}Q${x} ${f1(e.y - r * 1.05)} ${f1(x + r)} ${f1(e.y + r * 0.35)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const sleepy = x => `<path d="M${f1(x - r)} ${f1(e.y - r * 0.05)}Q${x} ${f1(e.y + r * 0.95)} ${f1(x + r)} ${f1(e.y - r * 0.05)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const one = (x, s) => `<g class="cp-eye cp-eye${s}" style="transform-origin:${x}px ${e.y}px">${eyeOpen(e, x)}</g>`;
    return `<g class="cp-eyes">${one(e.lx, "L")}${one(e.rx, "R")}<g class="cp-e-happy">${happy(e.lx)}${happy(e.rx)}</g><g class="cp-e-sleepy">${sleepy(e.lx)}${sleepy(e.rx)}</g></g>`;
  }
  function mouthSvg(c){
    const m = c.mouth, cm = m.color || INK;
    if (c.mouths && MOUTH_STATES.every(s => typeof c.mouths[s] === "string")) return `<g class="cp-mouth">${MOUTH_STATES.map(s => `<g class="cp-m-${s}">${c.mouths[s]}</g>`).join("")}</g>`;
    const {x, y, w} = m, st = `fill="none" stroke="${cm}" stroke-width="${Math.max(2, f1(w * 0.55))}" stroke-linecap="round" stroke-linejoin="round"`;
    const neutral = m.style === "cat" ? `<path d="M${f1(x - w)} ${y}q${f1(w / 2)} ${f1(w * 0.75)} ${w} 0q${f1(w / 2)} ${f1(w * 0.75)} ${w} 0" ${st}/>` : `<path d="M${f1(x - w)} ${y}q${w} ${f1(w * 0.8)} ${f1(w * 2)} 0" ${st}/>`;
    const smile = m.style === "cat" ? `<path d="M${f1(x - w * 1.2)} ${f1(y - 0.5)}q${f1(w * 0.6)} ${f1(w * 1.1)} ${f1(w * 1.2)} 0q${f1(w * 0.6)} ${f1(w * 1.1)} ${f1(w * 1.2)} 0" ${st}/>` : `<path d="M${f1(x - w * 1.3)} ${f1(y - 1)}q${f1(w * 1.3)} ${f1(w * 1.35)} ${f1(w * 2.6)} 0" ${st}/>`;
    const open = `<path d="M${f1(x - w * 1.05)} ${f1(y - 1)}q${f1(w * 1.05)} ${f1(w * 2.4)} ${f1(w * 2.1)} 0z" fill="${cm}" stroke="${cm}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${f1(x - w * 0.55)} ${f1(y + w * 0.62)}q${f1(w * 0.55)} ${f1(-w * 0.55)} ${f1(w * 1.1)} 0q${f1(-w * 0.55)} ${f1(w * 0.45)} ${f1(-w * 1.1)} 0z" fill="#FF8FA8"/>`;
    const sleepy = `<ellipse cx="${x}" cy="${f1(y + 0.6)}" rx="${f1(w * 0.42)}" ry="${f1(w * 0.52)}" fill="${cm}"/>`;
    return `<g class="cp-mouth"><g class="cp-m-neutral">${neutral}</g><g class="cp-m-smile">${smile}</g><g class="cp-m-open">${open}</g><g class="cp-m-sleepy">${sleepy}</g></g>`;
  }
  function cheeksSvg(c){
    const k = c.cheeks; if (!k) return "";
    const col = k.color || "#FF8FA8", rx = k.w || 5, ry = k.h || 3.2;
    return `<g class="cp-cheeks"><ellipse cx="${k.lx}" cy="${k.y}" rx="${rx}" ry="${ry}" fill="${col}"/><ellipse cx="${k.rx}" cy="${k.y}" rx="${rx}" ry="${ry}" fill="${col}"/></g>`;
  }
  // Accessories, drawn around (0,0) at the anchor and scaled by the anchor's third number
  const at = (a, inner) => { if (!pt(a)) return ""; const s = num(a[2]) ? a[2] : 1, r = num(a[3]) ? a[3] : 0; return `<g transform="translate(${a[0]} ${a[1]})${r ? ` rotate(${r})` : ""}${s !== 1 ? ` scale(${s})` : ""}">${inner}</g>`; };
  const WEAR = `style="fill:var(--cp-wear,#5B7FD6)"`;
  // a part drawn only when the accessory has a pattern (98-comp-acc.js PO: the fabric of a piece whose own look isn't the wear colour,
  // like the Galaxy Scarf's band): hidden by an attribute, so stills drawn as pictures leave it out too
  const PAT_ONLY = ' data-patonly="1" display="none"';
  // The scarf, the cape and its collar are drawn to a half-width hw, so they wrap the whole body (anchors.neck's 5th number: the body's width there)
  // how far a neck item's sides reach past its half-width hw: the scarf's rounded ends, outline and all (an item that reaches
  // further sets reach: a fluffy boa, a stole)
  const NECK_REACH = 3;
  // and how far past the body's outline those sides go, so a piece reads as going round the body, not stopping at its edges
  const NECK_WRAP = 1.5;
  const scarfArt = hw => { const k = f1(hw * 0.45 - 9.5), e = f1(hw + 4), h = f1(hw - 2);
    return `<path d="M${-hw} -5Q0 2 ${hw} -5Q${e} 0 ${hw} 5.5Q0 12 ${-hw} 5.5Q${-e} 0 ${-hw} -5Z" ${WEAR} ${OUT(2.4)}/><path d="M${-h} -1.5Q0 5 ${h} -1.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/><g${k ? ` transform="translate(${k} 0)"` : ""}><path d="M6 4L9 21L18 19.5L13 3Z" ${WEAR} ${OUT(2.4)}/><path d="M10.5 14.5L16 13.6" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><path d="M10 21.4l-.4 2.6M13.4 20.8l-.2 2.6M16.6 20.2l.2 2.6" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><circle cx="9.5" cy="4" r="4.4" ${WEAR} ${OUT(2.4)}/></g>`; };
  // the cape flares to at least bw (half-width), so it shows past a wide body (anchors.neck's 6th number: the body's widest point under the neck; a 7th sets the collar's width)
  const capeArt = (hw, bw) => { const b = f1(Math.max(28, hw + 8.5, bw || 0)), m = f1(b * 0.5), q = f1(b * 0.74), i = f1(hw * 0.57), j = f1(b * 0.53);
    return `<path d="M${-hw} -3Q0 3 ${hw} -3L${b} 28Q${q} 34 ${m} 30Q${f1(m / 2)} 36 0 31Q${f1(-m / 2)} 36 ${-m} 30Q${-q} 34 ${-b} 28Z" ${WEAR} ${OUT(2.4)}/><path d="M${-i} 4Q${f1(-i * 1.5)} 16 ${-j} 27M${i} 4Q${f1(i * 1.5)} 16 ${j} 27M0 8V28" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`; };
  const collarArt = hw => `<path d="M${-hw} -3Q0 3 ${hw} -3V0.5Q0 6.5 ${-hw} 0.5Z" fill="#FFD35A" ${OUT(2)}/><circle cx="0" cy="4" r="3" fill="#FFF8F0" ${OUT(1.6)}/><circle cx="-0.8" cy="3.2" r="0.9" fill="#fff"/>`;
  const ACC_ART = {
    scarf: scarfArt(21),
    hat: `<path d="M-15 1C-15.5 -14 -8 -20 0 -20S15.5 -14 15 1Z" ${WEAR} ${OUT(2.4)}/><path d="M-6 -16Q-10 -9 -10 -1M5 -17Q9 -9 9 -1" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="2" stroke-linecap="round"/><rect x="-17" y="-4" width="34" height="8.5" rx="4.2" ${WEAR} ${OUT(2.4)}/><rect x="-15" y="-2.4" width="30" height="5.2" rx="2.6" fill="#fff" opacity=".4"/><circle cx="0" cy="-21" r="5.4" fill="#FFF8F0" ${OUT(2.4)}/><circle cx="-1.6" cy="-22.6" r="1.6" fill="#fff"/>`,
    star: `<path d="M-5 5L-7 14L-3 12L-1 15L0 6ZM5 5L7 14L3 12L1 15L0 6Z" fill="#FF7A9C" ${OUT(1.6)}/><path d="M0 -8.2L2.4 -3.1L8 -2.5L3.8 1.3L5 6.8L0 4L-5 6.8L-3.8 1.3L-8 -2.5L-2.4 -3.1Z" ${WEAR} ${OUT(1.8)}/><path d="M-1.6 -3.2L0 -6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
    bowtie: `<path d="M0 0L-16 -9Q-20.5 0 -16 9Z" ${WEAR} ${OUT(2.4)}/><path d="M0 0L16 -9Q20.5 0 16 9Z" ${WEAR} ${OUT(2.4)}/><path d="M-13 -4.5L-6 -1.5M13 -4.5L6 -1.5" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><rect x="-4.6" y="-5.4" width="9.2" height="10.8" rx="3.6" ${WEAR} ${OUT(2.4)}/><rect x="-2" y="-3.6" width="2.4" height="4" rx="1.2" fill="#fff" opacity=".5"/>`,
    cape: capeArt(14),
    capeCollar: collarArt(14),
    medal: `<path d="M-9 -11L-1.5 5H3.5L-4 -11Z" fill="#5A95FF" ${OUT(1.6)}/><path d="M9 -11L1.5 5H-3.5L4 -11Z" fill="#FF7A9C" ${OUT(1.6)}/><circle cx="0" cy="10" r="8.6" ${WEAR} ${OUT(1.9)}/><circle cx="0" cy="10" r="5.6" fill="none" stroke="#E8A317" stroke-width="1.5"/><path d="M0 5.6L1.5 8.6L4.8 9.1L2.4 11.4L3 14.7L0 13.1L-3 14.7L-2.4 11.4L-4.8 9.1L-1.5 8.6Z" fill="#fff" opacity=".9"/><path d="M-5 6Q-3 3.6 0 3.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".7"/>`,
    crown: `<path d="M-14 3L-17 -13L-8 -5.5L0 -17L8 -5.5L17 -13L14 3Z" ${WEAR} ${OUT(2.4)}/><rect x="-14.5" y="-1" width="29" height="7" rx="3" fill="#F2B63A" ${OUT(2.2)}/><circle cx="-17" cy="-14" r="2.7" fill="#FF7A9C" ${OUT(1.4)}/><circle cx="0" cy="-18.5" r="3" fill="#5A95FF" ${OUT(1.4)}/><circle cx="17" cy="-14" r="2.7" fill="#FF7A9C" ${OUT(1.4)}/><circle cx="-7" cy="2.6" r="1.5" fill="#fff"/><circle cx="0" cy="2.6" r="1.5" fill="#fff"/><circle cx="7" cy="2.6" r="1.5" fill="#fff"/><path d="M-9 -3L-12 -9" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>`,
    beanie: `<path d="M-14.5 1C-16 -13 -9 -19 0 -19S16 -13 14.5 1Z" ${WEAR} ${OUT(2.4)}/><path d="M-8 -16Q-11 -9 -10.5 -1M-3 -18.2Q-4.6 -9 -4.2 -1M3 -18.2Q4.6 -9 4.2 -1M8 -16Q11 -9 10.5 -1" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/><path d="M-13.6 -7.5Q0 -4 13.6 -7.5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1.2 3.6"/><rect x="-17" y="-3.2" width="34" height="8.4" rx="4.2" fill="#FFF8F0" ${OUT(2.4)}/><path d="M-11.5 -1.6V3.6M-6 -1.6V3.6M-0.5 -1.6V3.6M5 -1.6V3.6M10.5 -1.6V3.6" stroke="#E9D6C4" stroke-width="1.6" stroke-linecap="round"/><circle cx="0" cy="-20.5" r="5.4" fill="#fff" ${OUT(2.4)}/><path d="M-2.8 -21.6Q-1 -24 1.8 -23.6" fill="none" stroke="#DCE7F7" stroke-width="1.5" stroke-linecap="round"/>`,
    cap: `<path d="M-12 -7V1.5Q0 7.5 12 1.5V-7Z" fill="#3A3450" ${OUT(2.4)}/><path d="M-23 -9.5L0 -18L23 -9.5L0 -1Z" ${WEAR} ${OUT(2.4)}/><path d="M-14 -11L0 -16" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/><path d="M0 -9.5L15 -7V3" fill="none" stroke="#F2C14E" stroke-width="2" stroke-linecap="round"/><path d="M13 2.5h4l1 6h-6Z" fill="#F2C14E" ${OUT(1.4)}/><circle cx="0" cy="-9.5" r="2" fill="#F2C14E" ${OUT(1.2)}/>`
  };
  /* Body regions: an item declares the one it covers */
  const ACC_SLOT = {hat: "head", cap: "head", crown: "head", beanie: "head", glasses: "face", scarf: "neck", bowtie: "neck", star: "chest", medal: "chest", cape: "neck"};
  // The colour these were drawn in (the others follow the theme colour)
  const ACC_DEF = {star: "#FFD35A", medal: "#FFD35A", crown: "#FFD35A", beanie: "#E5484D", cap: "#4A4366", glasses: "#2B2233"};
  // Clothing patterns (Pro) go on these (the list grows with the fabric ones below)
  const PAT_PROPS = ["hat", "beanie", "scarf", "bowtie", "cape", "cap"];
  // Where lenses sit on a face: the eyes' centres and a lens radius R, kept a little apart where the eyes are close together,
  // and ext, how far past the lenses a strap, wing or visor may reach: on a face whose eyes sit at its edge (a frog's) only a little,
  // so nothing sticks out into the air (the body's width at the neck stands in for the head's)
  function faceFit(e, c){
    const gap = e.rx - e.lx, R = Math.min(Math.max(6.5, e.r * 1.8), Math.max(5.2, gap / 2 - .9));
    const na = c && c.anchors && c.anchors.neck, half = Array.isArray(na) && num(na[4]) ? na[4] / 2 : 0;
    const ext = half ? Math.max(2, Math.min(R * 1.2, half + 4 - (gap / 2 + R))) : R * 1.2;
    return {lx: e.lx, rx: e.rx, y: e.y, R: f1(R), mx: f1((e.lx + e.rx) / 2), gap, ext: f1(ext)};
  }
  /* The wardrobe's other 130 (98-comp-acc.js): 30 each for the head, face and neck and 20 for the chest, from Common to Legendary. How rare a thing is sets
     its price in Studyboard Credits (PRICE); none of them needs Pro */
  // Mythical (red) is above Legendary: only the prize wheel gives it (the Holographic Top Hat)
  const RARITY = ["common", "uncommon", "rare", "exotic", "legendary", "mythic"];
  const RARITY_NAME = {common: "Common", uncommon: "Uncommon", rare: "Rare", exotic: "Epic", legendary: "Legendary", mythic: "Mythical"};
  // What each rarity costs in Studyboard Credits (98-0study-credits.js has how credits are earned and how long each takes)
  const PRICE = {common: 100, uncommon: 200, rare: 300, exotic: 500, legendary: 1000, mythic: 2000};
  // the Gifted Set (98-acc-vip.js): only for accounts the owner gave them to (isEarned below)
  const MORE = (typeof COMP_ACC_MORE === "function" ? COMP_ACC_MORE({OUT, WEAR, INK}) : []).concat(typeof COMP_ACC_VIP === "function" ? COMP_ACC_VIP({OUT, WEAR, INK}) : []).filter(a => RARITY.includes(a.rarity) && !ACC.some(x => x.id === a.id));
  const MORE_BY = {};
  MORE.forEach(a => {
    MORE_BY[a.id] = a; ACC_SLOT[a.id] = a.slot;
    if (a.def) ACC_DEF[a.id] = a.def;
    // patterns are for fabric: never on glasses (the face) or a pin, where stripes or dots look wrong
    if (a.pat && a.slot !== "face" && a.at !== "pin") PAT_PROPS.push(a.id);
    // the art for the wardrobe's tile and the new-prop reveal (a face item is drawn for eyes 22 apart)
    ACC_ART[a.id] = a.slot === "face" ? a.art(faceFit({lx: -11, rx: 11, y: 0, r: 4.4})) : a.slot === "neck" ? (a.back ? a.back(21) : "") + a.art(21) + (a.over ? a.over(21) : "") : a.art();
    // a prize-wheel-only item (wheel: true) is never sold and stays hidden until won, like a gift
    ACC.push({id: a.id, name: a.name, rarity: a.rarity, slot: a.slot, gift: !!a.gift || !!a.wheel, wheel: !!a.wheel, vip: !!a.vip, early: a.early || "", giftNote: a.early ? (a.early === "founder" ? "only for Studyboard's Founders, with City of Gold" : "only for Studyboard's Founders and Early Supporters, with their theme") : a.vip ? "a special gift" : a.wheel ? "only won on the prize wheel (when the wheel's Legendary comes up, there's a 1 in 100 chance a Mythical takes its place, and this is it)" : a.giftNote});
  });
  // every prop is priced by its rarity, bought with earned credits, never Pro
  ACC.forEach(a => { a.price = PRICE[RARITY.includes(a.rarity) ? a.rarity : "common"]; });
  /* Signature Sets (98-comp-sets.js): a hat, eyewear, neckwear and often a chest piece made to go together. They're never bought
     with Studyboard Credits: a set comes free with Studyboard Pro, or is kept for good for Studyboard Bucks (kind "aset", priced by
     the server, 100 Bucks; supabase-credits-sets.sql). Registered in STYLE_LISTS as Pro items, so owns("aset", id) says yes with
     Pro, once bought, or when the paywall is off. Its pieces are worn only while the set is owned */
  // skins: the app themes a set is made to match (its own theme's set is listed first in the Sets tab while that theme is worn)
  const SETS = (typeof COMP_SETS !== "undefined" && Array.isArray(COMP_SETS) ? COMP_SETS : []).map(st => ({id: st.id, name: st.name, theme: st.theme, blurb: st.blurb, skins: Array.isArray(st.skins) ? st.skins : [], pieces: st.pieces.filter(id => ACC.some(a => a.id === id))})).filter(st => st.pieces.length);
  // themes: the Theme Collections it comes with (a set made to match a theme is part of that theme's Collection: 97-credits.js)
  STYLE_LISTS.aset = SETS.map(st => ({id: st.id, name: st.name + " Set", tier: "pro", themes: st.skins.slice(), cat: st.theme}));
  ACC.forEach(a => { const st = SETS.find(x => x.pieces.includes(a.id)); if (st) a.set = st.id; });
  const SET_BY = {}; SETS.forEach(st => { SET_BY[st.id] = st; });
  ACC.forEach(a => { if (!STYLE_LISTS.prop.some(x => x.id === a.id)) STYLE_LISTS.prop.push({id: a.id, name: a.name, get tier(){ return "free"; }}); });
  const rarityOf = a => a && RARITY.includes(a.rarity) ? a.rarity : "common";
  const rarityTag = a => `<span class="cp-rar cp-rar-${rarityOf(a)}">${RARITY_NAME[rarityOf(a)]}</span>`;
  // the wardrobe's sections, by where a thing is worn
  const ACC_GROUPS = [["Hats", ["head"]], ["Eyewear", ["face"]], ["Neckwear", ["neck"]], ["Chest", ["chest", "back"]], ["Hair", ["hair", "facial"]]];
  const slotOf = id => ACC_SLOT[id] || id;
  // The pieces with a light that breathes around them (98-companion.css .cp-legend): only ones that would give off light themselves,
  // not every piece that moves
  const GLOWS = new Set(["flamecrown", "lavacrown", "orbithalo", "plasmacore", "holotophat", "set-moonsign", "set-neonheart", "set-fairylights", "set-glowsticks", "set-diyaband", "set-fanouspendant", "set-rabbitlantern", "set-fireflyjar", "set-radiantstar"]);
  // Head pieces that leave the top of the head bare (crowns, tiaras, bands, horns, halos, visors): a companion's head feathers still show with them
  const OPEN_TOPS = new Set(("crown flowercrown phoenix halo dragonhorns unicorn sunvisor hairbow bunnyears tiara flamecrown orbithalo stormking blackhole lavacrown fairyring cg-suncrown dp-horncirclet at-coralcrown earmuffs headband "
    + "set-atomband set-batcirclet set-leafcirclet set-icecrown set-synthset set-moontiara set-foxmask set-seraphcirclet set-imphorns set-coralcrown set-tulipband set-sakurasprig set-moonsign set-orbband set-sunsetband set-keyband set-extralives "
    + "set-clapperband set-sequinfascinator set-heartboppers set-startiara set-twinkleantlers set-dreidelband set-diyaband set-cempacrown set-crescentband set-moonband set-headlamp set-bromeliad set-tropicscrown").split(" "));
  // Companions whose hat sits on the piece that bobs (Hilo's cap, the toadstool's cap, the teapot's lid): the hat bobs with it, round
  // the same point. On the others the piece goes away under a hat (hatTop), or moves beside it (a crane's arm, a flag, a brush)
  const HAT_RIDES = new Set(("plain-hilo education-pencil concert-piano sketchcity-house film-clappy film-poppy culinary-twirly "
    + "mushrooms-toadie greenhouse-misty pottery-glaze ramadan-nuri morocco-nana thailand-mamuang thailand-tukky diner-shakes diner-fizz mexico-concha").split(" "));
  const TINTS = ["#E5484D", "#F2994A", "#FFD35A", "#4CB782", "#2FB5C9", "#5A95FF", "#8E6BE0", "#FF7A9C", "#8B6A4F", "#3A3450", "#FFFFFF"];
  // what each swatch is called (read out and shown on hover; a hex code like "#3A3450" meant nothing)
  const TINT_NAMES = {"#E5484D": "Red", "#F2994A": "Orange", "#FFD35A": "Yellow", "#4CB782": "Green", "#2FB5C9": "Teal", "#5A95FF": "Blue", "#8E6BE0": "Purple", "#FF7A9C": "Pink", "#8B6A4F": "Brown", "#3A3450": "Charcoal", "#FFFFFF": "White"};
  const hexOk = v => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
  // "hat_scarf" (presence), an array or a single id, to a clean list with one item per region
  const wornList = w => {
    const seen = new Set(), out = [];
    (Array.isArray(w) ? w : typeof w === "string" ? w.split(/[_,]/) : []).forEach(id => { if (ACC_ART[id] || id === "glasses") { const k = slotOf(id); if (!seen.has(k)) { seen.add(k); out.push(id); } } });
    return out;
  };
  function glassesSvg(e, col){
    const R = Math.max(6.5, e.r * 1.8), y = e.y;
    const lens = col ? `fill="${col}" fill-opacity=".3" ${OUT(2.2).replace(INK, col)}` : `fill="#fff" fill-opacity=".16" ${OUT(2.2)}`;
    return `<g class="cp-acc cp-acc-glasses"><circle cx="${e.lx}" cy="${y}" r="${f1(R)}" ${lens}/><circle cx="${e.rx}" cy="${y}" r="${f1(R)}" ${lens}/><path d="M${f1(e.lx + R)} ${f1(y - 1)}Q${f1((e.lx + e.rx) / 2)} ${f1(y - 4.5)} ${f1(e.rx - R)} ${f1(y - 1)}" fill="none" ${col ? OUT(2.2).replace(INK, col) : OUT(2.2)}/><path d="M${f1(e.lx - R * 0.55)} ${f1(y - R * 0.5)}q${f1(R * 0.3)} ${f1(-R * 0.3)} ${f1(R * 0.7)} ${f1(-R * 0.35)}M${f1(e.rx - R * 0.55)} ${f1(y - R * 0.5)}q${f1(R * 0.3)} ${f1(-R * 0.3)} ${f1(R * 0.7)} ${f1(-R * 0.35)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/></g>`;
  }
  const BOOK = `<path d="M0 0Q-9 -4.5 -18 -1.5V11Q-9 8 0 12.5Q9 8 18 11V-1.5Q9 -4.5 0 0Z" ${WEAR} ${OUT(2.2)}/><path d="M0 -1.6Q-7.5 -5.6 -15.5 -3.4V8.4Q-7.5 6 0 10Z" fill="#FFFDF7" ${OUT(1.6)}/><path d="M0 -1.6Q7.5 -5.6 15.5 -3.4V8.4Q7.5 6 0 10Z" fill="#FFFDF7" ${OUT(1.6)}/><path d="M-12.5 0.4q5 -1.4 9.5 0.6M-12.5 3.6q5 -1.4 9.5 0.6M3 1q5 -1.8 9.5 -0.6M3 4.2q5 -1.8 9.5 -0.6" fill="none" stroke="#B9B2C4" stroke-width="1.2" stroke-linecap="round"/><g class="cp-page" style="transform-origin:0px 0px"><path d="M0 -1.6Q7.5 -5.6 15.5 -3.4V8.4Q7.5 6 0 10Z" fill="#FFF7E6" ${OUT(1.4)}/></g>`;

  // Every drawing gets its own ids
  let uidN = 0;
  function uniqIds(svg){
    const ids = new Set(); svg.replace(/\sid="([^"]+)"/g, (m, id) => { ids.add(id); return m; });
    if (!ids.size) return svg;
    const suf = "-u" + (++uidN).toString(36);
    return svg.replace(/(\sid=")([^"]+)"/g, (m, a, id) => `${a}${id}${suf}"`)
      .replace(/url\(\s*['"]?#([^)'"\s]+)['"]?\s*\)/g, (m, id) => ids.has(id) ? `url(#${id}${suf})` : m)
      .replace(/((?:xlink:)?href=")#([^"]+)"/g, (m, a, id) => ids.has(id) ? `${a}#${id}${suf}"` : m);
  }
  // The whole rig as SVG
  // A Pro companion whose theme's pack isn't here (its art ships only in the pack): its picture, until the pack comes
  // (stills/comp/<id>.webp, made by scripts/theme-stills.js: the companion with a margin of 15% all round, like stillUrl's)
  const stubImg = c => `stills/comp/${encodeURIComponent(c.id)}.webp`;
  document.addEventListener("error", e => { const im = e.target; if (im && im.tagName === "IMG" && /^stills\/comp\//.test(im.getAttribute("src") || "")) im.style.visibility = "hidden"; }, true);
  function rigSvg(c, o){
    o = o || {};
    if (c.stub && !(o.onStill && wornList(o.wear).length)) return `<svg class="cp-svg cp-stub" viewBox="0 0 ${VB} ${VB}" overflow="visible" aria-hidden="true" focusable="false" data-e="open" data-m="neutral" data-prop=""><g class="cp-rig"><g class="cp-bodyg"><image href="${stubImg(c)}" x="${-VB * 0.15}" y="${-VB * 0.15}" width="${VB * 1.3}" height="${VB * 1.3}"/></g><g class="cp-headg"></g></g></svg>`;
    const P = c.parts, A = c.anchors, rot = o.rot || {};
    const g = (name, pivot, extra) => {
      const v = P[name], inner = partSvg(v); if (!inner) return "";
      const pv = pivot || (v && pt(v.pivot) ? v.pivot : null);
      const r = rot[name] ? `rotate(${rot[name]}deg)` : "";
      const st = pv ? `transform-origin:${pv[0]}px ${pv[1]}px${r ? ";transform:" + r : ""}` : "";
      return `<g class="cp-p cp-${name}"${st ? ` style="${st}"` : ""}${extra || ""}>${inner}</g>`;
    };
    const worn = wornList(o.wear), tints = o.tint || tintsNow();
    const swap = (c.hatEars || []).some(id => worn.includes(id));   // a head piece with horns or ears of its own takes the place of the companion's
    const na = pt(A.neck) ? A.neck : [60, c.neck[1], 1], ns = num(na[2]) ? na[2] : 1, capeA = [na[0], na[1], f1(ns * 0.95)];
    // the body's width at the neck (anchors.neck's 5th number): the bow tie stays well inside it
    const wrapW = num(na[4]) ? na[4] : 0;
    // fitW: the width neckwear wraps to, the body's own outline there as measured from the drawing (98-companion-neckfit.js), else
    // that 5th number. A neck item's sides reach NECK_REACH past its half-width hw (a scarf's rounded ends and their outline), so hw
    // is set for them to go NECK_WRAP past the body's outline, round it, and not stand out like a ring; an item that reaches further
    // says so (reach)
    // over the arms: a companion whose arms start level with its neckwear (their upper part where it sits) wears it over them, one
    // whose arms only meet it lower down, under (scarfOverArms says so by hand; 98-companion-neckfit.js from the drawing)
    const overArms = !!(c.scarfOverArms || typeof COMP_NECK_OVER === "object" && COMP_NECK_OVER && COMP_NECK_OVER[c.id]);
    const fitW = typeof COMP_NECK_FIT === "object" && COMP_NECK_FIT && num(COMP_NECK_FIT[c.id]) && wrapW ? COMP_NECK_FIT[c.id] : wrapW;
    const drapeW = num(na[5]) ? na[5] : 0, hwAt = (s, reach) => fitW ? f1(Math.max(12, fitW / 2 / s - (num(reach) ? reach : NECK_REACH) + NECK_WRAP)) : 0;
    // the cape's collar (its edge reaches 1 past hw): to the outline too (a 7th number sets it outright)
    const collarAt = s => num(na[6]) ? f1(na[6] / 2 / s) : fitW ? f1(Math.max(12, fitW / 2 / s - 1)) : 0;
    // anchors.bow (optional): where the bow tie goes when something hangs over the neck (a toucan's beak)
    const bowA = pt(A.bow) ? A.bow : wrapW ? [na[0], na[1], f1(Math.max(0.5, Math.min(ns, wrapW * 0.6 / 41))), na[3] || 0] : na;
    const chestA = pt(A.chest) ? [A.chest[0], A.chest[1], f1((num(A.chest[2]) ? A.chest[2] : 1) * 1.3)] : A.chest;
    // a medal hangs from the neck, so it sits in the middle (the star badge is pinned to one side)
    const medalA = pt(chestA) ? [na[0], chestA[1], chestA[2]] : chestA;
    const tintOf = id => hexOk(tints[id]) ? tints[id] : "";
    const pats = o.pat || patsNow(), colOf = id => tintOf(id) || ACC_DEF[id] || (o.wearColor || wearColor(c));
    const patd = (id, art) => pats[id] ? withPat(art, id, pats[id], colOf(id)) : art;
    const acc = (id, a, art) => worn.includes(id) ? `<g class="cp-acc cp-acc-${id}${GLOWS.has(id) ? " cp-legend" + (MORE_BY[id] && MORE_BY[id].rarity === "mythic" ? " cp-mythic" : "") : ""}"${tintOf(id) || ACC_DEF[id] ? ` style="--cp-wear:${tintOf(id) || ACC_DEF[id]}"` : ""}>${at(a, patd(id, art || ACC_ART[id]))}</g>` : "";
    const capePart = art => worn.includes("cape") ? `<g class="cp-acc cp-acc-cape"${tintOf("cape") ? ` style="--cp-wear:${tintOf("cape")}"` : ""}>${at(capeA, patd("cape", art))}</g>` : "";
    const hasHead = !!partSvg(P.head);
    // anchors.cape (optional): where the cape itself hangs when it can't start at the neck (a cat in a cup: from the cup's back rim,
    // wider than the cup so it shows on both sides) as [x, y, scale, top width, widest width]; the collar stays at the neck
    const cA = A.cape, capeBack = Array.isArray(cA) && pt(cA) && num(cA[3]) && num(cA[4]) ? (worn.includes("cape") ? `<g class="cp-acc cp-acc-cape"${tintOf("cape") ? ` style="--cp-wear:${tintOf("cape")}"` : ""}>${at([cA[0], cA[1], cA[2]], patd("cape", capeArt(f1(cA[3] / 2 / cA[2]), f1(cA[4] / 2 / cA[2]))))}</g>` : "")
      : capePart(wrapW ? capeArt(collarAt(capeA[2]), drapeW ? f1((drapeW / 2 + 5) / capeA[2]) : 0) : ACC_ART.cape);
    const headWorn = worn.some(id => slotOf(id) === "head");
    // a crest of head feathers (parts.crest, drawn behind the head) goes under any hat that covers the top of the head, and shows with an open one
    const crestOff = worn.some(id => slotOf(id) === "head" && !OPEN_TOPS.has(id));
    // where the Gifted Set's hair, veil, earmuffs and facial hair go (98-acc-vip.js): the top of the head and its hat scale,
    // how wide the sides reach (the body at the neck, or a separate head's own width) and how far long hair hangs
    const vipG = (() => { const T = pt(A.top) ? A.top : [60, 24, 1], s = num(T[2]) ? T[2] : 1, hw = 17 * s, e = c.eyes || {}, m = c.mouth || {};
      return {cx: T[0], y0: T[1], s, hw, W: hasHead ? 21 * s : Math.max(hw + 3, wrapW ? wrapW / 2 + 2 : 20 * s), yb: na[1] + (hasHead ? 22 * s : 12),
        ey: num(e.y) ? e.y : T[1] + 28, er: num(e.r) ? e.r : 4, lx: num(e.lx) ? e.lx : T[0] - 12, rx: num(e.rx) ? e.rx : T[0] + 12, mx: num(m.x) ? m.x : T[0], my: num(m.y) ? m.y : (num(e.y) ? e.y + 12 : T[1] + 40), mw: num(m.w) ? m.w : 3}; })();
    const vipOn = MORE.filter(a => a.vip && worn.includes(a.id));
    const onHead = id => /^(head|hair)$/.test(slotOf(id)), topPv = worn.some(onHead) && HAT_RIDES.has(c.id) && P.top && pt(P.top.pivot) ? P.top.pivot : null;
    const onTop = svg => topPv && svg ? `<g class="cp-p cp-topw" style="transform-origin:${topPv[0]}px ${topPv[1]}px${rot.top ? `;transform:rotate(${rot.top}deg)` : ""}">${svg}</g>` : svg;
    const vipBack = vipOn.filter(a => a.back).map(a => { const v = acc(a.id, [0, 0, 1], a.back(vipG)); return onHead(a.id) ? onTop(v) : v; }).join("");
    const headRot = rot.head ? `;transform:rotate(${rot.head}deg)` : "";
    const hands = pt(A.hands) ? A.hands : [60, 92];
    // the blush stays inside the face's outline (never over wings, arms, ears or the outline itself)
    // and goes under anything worn on the body (its shape is cut out of the blush), while a beak or snout stays in front of a scarf
    // a neck item's back (back(hw)): drawn behind the body at the neck, like the stethoscope's tube round the back of the neck
    // lift: {companionId: dy}, a neck or head item's own nudge up (negative) or down on one companion
    // where the eyes are in a hat's own space at T (anchors.top: x, y, scale, turn), for a head piece that hangs down beside the face
    // (aroundEyes: art(e) keeps its sides clear of them; 98-comp-sets.js clear)
    const hatEyes = T => { const e = c.eyes; if (!pt(T) || !e || !num(e.lx) || !num(e.rx) || !num(e.y)) return null; const s = num(T[2]) ? T[2] : 1, a = (num(T[3]) ? T[3] : 0) * Math.PI / 180;
      const inv = x => { const dx = x - T[0], dy = e.y - T[1]; return [f1((dx * Math.cos(a) + dy * Math.sin(a)) / s), f1((-dx * Math.sin(a) + dy * Math.cos(a)) / s)]; };
      const L = inv(e.lx), R = inv(e.rx); return {lx: L[0], ly: L[1], rx: R[0], ry: R[1], r: f1((num(e.r) ? e.r : 4) / s)}; };
    // and lower still, up to 6, where it would reach up behind the mouth (98-companion-neckfit.js: how low the mouth goes at rest or
    // smiling, how high each neck item reaches in its middle): it sits under the mouth instead of hiding it
    // (only as far as the body goes on below, so it doesn't hang off it: on a companion whose mouth is near its bottom it stays put,
    // and the mouth, drawn after it, shows on it)
    const ML = typeof COMP_MOUTH_LOW === "object" && COMP_MOUTH_LOW && Array.isArray(COMP_MOUTH_LOW[c.id]) ? COMP_MOUTH_LOW[c.id] : null;
    // (and where the body has no room left, it's drawn shorter instead, its bottom edge where it was: to 60% of its height at most)
    const TB = id => { const v = typeof COMP_NECK_TOP === "object" && COMP_NECK_TOP ? COMP_NECK_TOP[id] : null; return Array.isArray(v) && num(v[0]) && num(v[1]) ? v : null; };
    const needOf = (id, dy) => { const v = TB(id); return !ML || !v ? 0 : Math.max(0, (ML[0] + 1 - na[1]) / ns - v[0] - dy); };
    const underMouth = (id, dy) => f1(Math.min(6, ML ? ML[1] : 0, needOf(id, dy)));
    const liftOf = a => { const dy = a.lift && num(a.lift[c.id]) ? a.lift[c.id] : 0; return dy + underMouth(a.id, dy); };
    const lifted = (a, art) => { const dy0 = a.lift && num(a.lift[c.id]) ? a.lift[c.id] : 0, dy = liftOf(a), v = TB(a.id), rem = needOf(a.id, dy0) - (dy - dy0);
      const k = v && rem > 0.2 && v[1] - v[0] > 0 ? f1(Math.max(0.6, (v[1] - v[0] - rem) / (v[1] - v[0])) * 100) / 100 : 1;
      const sq = k < 1 ? `translate(0 ${f1(v[1])}) scale(1 ${k}) translate(0 ${f1(-v[1])})` : "";
      return dy || sq ? `<g transform="${dy ? `translate(0 ${f1(dy)})` : ""}${sq}">${art}</g>` : art; };
    // pinScale: a side-pinned chest item worn with it is that much smaller, so the two sit side by side
    const pinK = MORE.filter(a => a.slot === "neck" && num(a.pinScale) && worn.includes(a.id)).reduce((k, a) => Math.min(k, a.pinScale), 1);
    const pinA = pt(chestA) && pinK < 1 ? [chestA[0], chestA[1], f1(chestA[2] * pinK)].concat(chestA.slice(3)) : chestA;
    // where that pinned item sits, as a box in a neck item's own drawing (box: [x1, y1, x2, y2] on the chest item, else about 16 square),
    // so a neck item can keep clear of it (the stethoscope's chest piece moves aside rather than cover the badge or hide under it)
    const pinItem = MORE.find(a => a.slot === "chest" && a.at !== "mid" && worn.includes(a.id));
    const clearFor = a => { if (!pinItem || !pt(pinA)) return null; const b = Array.isArray(pinItem.box) ? pinItem.box : [-8, -8, 8, 8], k = (num(pinA[2]) ? pinA[2] : 1) / ns, dy = liftOf(a);
      const X = (pinA[0] - na[0]) / ns, Y = (pinA[1] - na[1]) / ns - dy; return {x1: X + b[0] * k, y1: Y + b[1] * k, x2: X + b[2] * k, y2: Y + b[3] * k}; };
    const neckArt = (a, part) => lifted(a, a[part](wrapW ? hwAt(ns, a.reach) : 21, clearFor(a)));
    const neckBack = MORE.filter(a => a.slot === "neck" && a.back && worn.includes(a.id)).map(a => acc(a.id, A.neck, neckArt(a, "back"))).join("");
    // a neck item's front (over(hw)): drawn after the chest items, so a pinned badge never covers it (the stethoscope's chest piece)
    const neckOver = MORE.filter(a => a.slot === "neck" && a.over && worn.includes(a.id)).map(a => acc(a.id, A.neck, neckArt(a, "over"))).join("");
    const bodyWear = `${capePart(wrapW ? collarArt(collarAt(capeA[2])) : ACC_ART.capeCollar)}${acc("scarf", A.neck, wrapW ? lifted({id: "scarf"}, scarfArt(hwAt(ns))) : "")}${MORE.filter(a => a.slot === "neck" && worn.includes(a.id)).map(a => acc(a.id, A.neck, neckArt(a, "art"))).join("")}${acc("star", chestA)}${acc("medal", medalA)}${MORE.filter(a => a.slot === "chest" && worn.includes(a.id)).map(a => acc(a.id, a.at === "mid" ? medalA : pinA)).join("")}${neckOver}${acc("bowtie", bowA)}`;
    // the blush's mask only needs the face's shape (its filter paints it white), so the copy drops the colour gradients:
    // otherwise every gradient id appeared twice in the drawing, once in the mask
    // (clip paths stay, so the shape is exact, under ids of their own)
    const shape = svg => {
      let t = String(svg || "").replace(/<(linear|radial)Gradient\b[\s\S]*?<\/\1Gradient>/g, "").replace(/(\s(?:fill|stroke))="url\(#[^)]+\)"/g, '$1="#fff"');
      const ids = new Set(); t.replace(/\sid="([^"]+)"/g, (m, id) => { ids.add(id); return m; });
      return ids.size ? t.replace(/(\sid=")([^"]+)"/g, '$1$2-ck"').replace(/url\(#([^)]+)\)/g, (m, id) => ids.has(id) ? `url(#${id}-ck)` : m) : t;
    };
    const ck = cheeksSvg(c), skin = ck ? shape(hasHead ? partSvg(P.head) : partSvg(P.body)) + shape(partSvg(P.face)) : "";
    const R = `x="-40" y="-40" width="200" height="200"`;
    const cheeks = ck && skin ? `<mask id="cpck" maskUnits="userSpaceOnUse" ${R}><g filter="url(#cpckf)">${skin}</g>${bodyWear ? `<g filter="url(#cpckb)">${bodyWear}</g>` : ""}</mask><filter id="cpckf" filterUnits="userSpaceOnUse" ${R}><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/><feMorphology operator="erode" radius="1.7"/></filter><filter id="cpckb" filterUnits="userSpaceOnUse" ${R}><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter><g mask="url(#cpck)">${ck}</g>` : ck;
    const faceWear = `${worn.includes("glasses") ? glassesSvg(c.eyes, tintOf("glasses")) : ""}${MORE.filter(a => a.slot === "face" && worn.includes(a.id)).map(a => `<g class="cp-acc cp-acc-${a.id}${GLOWS.has(a.id) ? " cp-legend" : ""}" style="--cp-wear:${tintOf(a.id) || ACC_DEF[a.id] || colOf(a.id)}">${a.art(faceFit(c.eyes, c))}</g>`).join("")}${vipOn.filter(a => a.face).map(a => acc(a.id, [0, 0, 1], a.face(vipG))).join("")}`;
    const face = `${g("face")}${cheeks}${eyesSvg(c.eyes)}${mouthSvg(c)}${faceWear}`;
    const headWear = onTop(`${acc("hat", A.top)}${acc("cap", A.top)}${acc("crown", A.top)}${acc("beanie", A.top)}${vipOn.filter(a => a.front).map(a => acc(a.id, A.top, a.front())).join("")}${MORE.filter(a => a.slot === "head" && worn.includes(a.id)).map(a => { if (a.fit) return acc(a.id, [0, 0, 1], a.fit(vipG)); const T = a.lift && num(a.lift[c.id]) && pt(A.top) ? [A.top[0], A.top[1] + a.lift[c.id]].concat(A.top.slice(2)) : A.top; return acc(a.id, T, a.aroundEyes ? a.art(hatEyes(T)) : ""); }).join("")}`);
    // (o.onStill: a companion shown as its picture, its drawing not here, still wears its things: the picture stands in for its body)
    if (c.stub) return uniqIds(`<svg class="cp-svg cp-stub" viewBox="0 0 ${VB} ${VB}" overflow="visible" aria-hidden="true" focusable="false" data-e="open" data-m="neutral" data-prop=""><g class="cp-rig">${capeBack}${vipBack}${neckBack}<g class="cp-bodyg"><image href="${stubImg(c)}" x="${-VB * 0.15}" y="${-VB * 0.15}" width="${VB * 1.3}" height="${VB * 1.3}"/>${bodyWear}</g><g class="cp-headg">${faceWear}${headWear}</g></g></svg>`);
    const svg = `<svg class="cp-svg" viewBox="0 0 ${VB} ${VB}" overflow="visible" aria-hidden="true" focusable="false" data-e="${o.eyes || "open"}" data-m="${o.mouth || "neutral"}" data-prop="${o.prop || ""}">
      <g class="cp-rig">${capeBack}${vipBack}${neckBack}${g("back")}${g("tail")}${g("wingL")}${g("wingR")}${hasHead ? "" : g("earL") + g("earR")}${g("feet")}
        <g class="cp-bodyg">${g("body")}${c.wearOnHead || overArms ? "" : bodyWear}${g("over")}<g class="cp-prop">${at([hands[0], hands[1], num(hands[2]) ? hands[2] : 1], BOOK)}</g>${g("armL")}${g("armR")}${overArms && !c.wearOnHead ? bodyWear : ""}</g>
        <g class="cp-headg"${hasHead ? ` style="transform-origin:${c.neck[0]}px ${c.neck[1]}px${headRot}"` : ""}>${hasHead && !swap ? g("earL") + g("earR") : ""}${crestOff ? "" : g("crest")}${g("head")}${face}${c.wearOnHead ? bodyWear : ""}${headWorn && c.hatTop ? "" : crestOff && c.hatCut ? g("top").replace(/^(<g[^>]*>)([\s\S]*)<\/g>$/, `$1<clipPath id="cphc"><path d="${c.hatCut}"/></clipPath><g clip-path="url(#cphc)">$2</g></g>`) : g("top")}${headWorn ? "" : g("hat")}${headWear}
          <g class="cp-zs"><text x="${f1((c.eyes.rx || 72) + 14)}" y="${f1((c.eyes.y || 60) - 12)}" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="11" fill="#8C87A8" stroke="#fff" stroke-width="3" paint-order="stroke">z</text><text x="${f1((c.eyes.rx || 72) + 22)}" y="${f1((c.eyes.y || 60) - 22)}" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="8" fill="#8C87A8" stroke="#fff" stroke-width="2.5" paint-order="stroke">z</text></g>
        </g>
      </g></svg>`;
    if (!o.look) return uniqIds(svg);
    const e = c.eyes, rr = 0.42 * e.r;
    return uniqIds(svg).replace(/class="cp-look"/g, `class="cp-look" style="transform:translate(${f1(o.look[0] * rr)}px,${f1(o.look[1] * rr)}px)"`);
  }

  /* ---------- Settings ---------- */
  const cfg = () => { const s = state.settings && state.settings.comp; return s && typeof s === "object" ? s : {}; };
  function setCfg(patch){
    const cur = cfg(), next = Object.assign({}, cur, patch);
    ["pick", "names", "wear", "earned", "tint", "pat", "gift"].forEach(k => { if (patch[k]) next[k] = Object.assign({}, cur[k], patch[k]); });
    state.settings = Object.assign({}, state.settings, {comp: next});
    saveSettings();
    // what's worn, recoloured, picked or renamed can be undone ("make it blue" then "undo that"); changes a moment apart are one step
    if (typeof undoStack !== "undefined" && (patch.wear || patch.tint || patch.pick || patch.pat || patch.names)) {
      const top = undoStack[undoStack.length - 1];
      if (!(top && top.comp && !top.done && Date.now() - top.at < 1500)) {
        // (only what this kind of change touches: putting back "earned" too made props unlock again, with the New Prop popup)
        const KEYS = ["wear", "tint", "pick", "pat", "names"], prev0 = JSON.parse(JSON.stringify(cur)), had = KEYS.filter(k => k in prev0);
        const label = patch.tint ? "Changed the colour back" : patch.wear ? "Put back what I was wearing" : patch.names ? "Changed the name back" : "Changed the companion back";
        const step = {label, comp: true, at: Date.now(), done: false, quiet: true, undo: () => { if (step.done) return 0; step.done = true; const now = Object.assign({}, cfg()); KEYS.forEach(k => { if (had.includes(k)) now[k] = prev0[k]; else delete now[k]; }); state.settings = Object.assign({}, state.settings, {comp: now}); saveSettings(); setTimeout(() => { try { if (typeof faceSoon === "function") faceSoon(); } catch (e) {} try { scheduleRender(); } catch (e) {} }, 0); return 0; }};
        undoStack.push(step); if (undoStack.length > 20) undoStack.shift();
      }
    }
    if (patch.pick || patch.names || patch.wear || patch.tint || patch.pat || "on" in patch) setTimeout(() => {
      try { if (typeof faceSoon === "function") faceSoon(); } catch (e) {}
      try { scheduleRender(); } catch (e) {}
    }, 0);
  }
  const isOn = () => cfg().on !== false;
  const staysPut = () => cfg().still === true && !phone();
  const talkOn = () => cfg().talk !== false;
  const pro = () => { try { return typeof PLAN === "undefined" || !PLAN ? true : !!PLAN.isPro(); } catch (e) { return true; } };
  // Clothing colours: the palette is free; any other colour (picked with the colour box) is Pro. Without Pro a picked colour
  // stays saved but isn't used, so the prop shows its usual colour until Pro comes back
  const inPalette = h => TINTS.some(x => x.toLowerCase() === String(h || "").toLowerCase());
  // Clothing patterns (Pro): on the fabric props (the hat, beanie, scarf, bow tie, cape and the fabric ones of the 60 more), drawn in the prop's own colour and a lighter tone
  // of it, tiled across the fabric. Without Pro a chosen pattern stays saved but isn't drawn
  const PATS = [["stripes", "Stripes"], ["dots", "Polka Dots"], ["plaid", "Plaid"], ["stars", "Stars"], ["checks", "Checks"], ["zigzag", "Zigzag"], ["hearts", "Hearts"], ["flowers", "Flowers"], ["waves", "Waves"], ["argyle", "Argyle"], ["confetti", "Confetti"]];
  const shade = (h, to, t) => { const n = parseInt(String(h).slice(1), 16); if (!(n >= 0)) return h; const a = [n >> 16, (n >> 8) & 255, n & 255], b = to === "w" ? [255, 255, 255] : [20, 16, 40]; return "#" + a.map((x, i) => Math.round(x + (b[i] - x) * t).toString(16).padStart(2, "0")).join(""); };
  const starPath = (x, y, r) => { let p = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? "L" : "M") + (x + rr * Math.cos(a)).toFixed(2) + " " + (y + rr * Math.sin(a)).toFixed(2); } return p + "Z"; };
  // a small heart with its point at the bottom, centred on (x, y), s across
  const heartPath = (x, y, s) => { const r = s / 4, f = n => n.toFixed(2); return `M${f(x)} ${f(y + s * .42)}C${f(x - s * .08)} ${f(y + s * .3)} ${f(x - s / 2)} ${f(y + s * .05)} ${f(x - s / 2)} ${f(y - s * .14)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y - s * .2)}A${f(r)} ${f(r)} 0 0 1 ${f(x + s / 2)} ${f(y - s * .14)}C${f(x + s / 2)} ${f(y + s * .05)} ${f(x + s * .08)} ${f(y + s * .3)} ${f(x)} ${f(y + s * .42)}Z`; };
  // five round petals around a centre
  const flowerMarks = (x, y, r, petal, mid) => [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${(x + r * Math.cos(a)).toFixed(2)}" cy="${(y + r * Math.sin(a)).toFixed(2)}" r="${(r * .78).toFixed(2)}" fill="${petal}"/>`; }).join("") + `<circle cx="${x}" cy="${y}" r="${(r * .55).toFixed(2)}" fill="${mid}"/>`;
  function patDef(pid, kind, c){
    // the marks are a lighter tone of the fabric; on white or very light fabric (a chef's hat, a bib) a lighter tone is invisible,
    // so there they're a soft darker tone instead
    const n = parseInt(String(c).slice(1), 16), lum = n >= 0 ? (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255 : 0;
    const l = lum > .8 ? shade(c, "d", .2) : shade(c, "w", .55), d = shade(c, "d", .45);
    const P = (w, h, body, tr) => `<pattern id="${pid}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"${tr ? ` patternTransform="${tr}"` : ""}><rect width="${w}" height="${h}" fill="${c}"/>${body}</pattern>`;
    switch (kind) {
      case "stripes": return P(6, 6, `<rect width="2.6" height="6" fill="${l}"/>`, "rotate(40)");
      case "dots": return P(7, 7, `<circle cx="1.8" cy="1.8" r="1.25" fill="${l}"/><circle cx="5.3" cy="5.3" r="1.25" fill="${l}"/>`);
      case "plaid": return P(10, 10, `<rect y="3" width="10" height="3" fill="${d}" opacity=".45"/><rect x="3" width="3" height="10" fill="${d}" opacity=".45"/><rect y="7.6" width="10" height=".8" fill="${l}" opacity=".9"/><rect x="7.6" width=".8" height="10" fill="${l}" opacity=".9"/>`);
      case "stars": return P(10, 10, `<path d="${starPath(2.6, 2.8, 1.9)}" fill="${l}"/><path d="${starPath(7.4, 7.3, 1.5)}" fill="${l}"/>`);
      case "checks": return P(6, 6, `<rect width="3" height="3" fill="${l}"/><rect x="3" y="3" width="3" height="3" fill="${l}"/>`);
      case "zigzag": return P(6, 5, `<path d="M0 3.4L1.5 1.6L3 3.4L4.5 1.6L6 3.4" fill="none" stroke="${l}" stroke-width="1.1" stroke-linejoin="round"/>`);
      // hearts in offset rows, every other one a touch smaller
      case "hearts": return P(10, 10, `<path d="${heartPath(2.6, 2.7, 4)}" fill="${l}"/><path d="${heartPath(7.6, 7.7, 3.3)}" fill="${l}"/>`);
      // small five-petal flowers with a darker heart
      case "flowers": return P(11, 11, flowerMarks(2.8, 2.8, 1.15, l, d) + flowerMarks(8.3, 8.3, .95, l, d));
      case "waves": return P(8, 4, `<path d="M0 2.4Q2 .6 4 2.4T8 2.4" fill="none" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/>`);
      // diamonds with thin crossing lines, as on a sweater
      case "argyle": return P(8, 10, `<path d="M4 0L8 5L4 10L0 5Z" fill="${l}" opacity=".7"/><path d="M0 0L8 10M8 0L0 10" stroke="${d}" stroke-width=".45" opacity=".6"/>`);
      // little scattered bits in two tones
      case "confetti": return P(10, 10, `<rect x="1" y="1.5" width="2.2" height=".9" rx=".45" fill="${l}" transform="rotate(-30 2.1 1.95)"/><rect x="6" y="3" width="2.2" height=".9" rx=".45" fill="${d}" opacity=".7" transform="rotate(25 7.1 3.45)"/><circle cx="3.6" cy="6.8" r=".7" fill="${l}"/><rect x="6.4" y="7.6" width="2.2" height=".9" rx=".45" fill="${l}" transform="rotate(60 7.5 8.05)"/><circle cx="8.6" cy="1" r=".55" fill="${l}"/>`);
    }
    return "";
  }
  const patsNow = () => { if (!pro()) return {}; const p = cfg().pat || {}, o = {}; PAT_PROPS.forEach(k => { if (PATS.some(x => x[0] === p[k])) o[k] = p[k]; }); return o; };
  // a prop's art with its fabric patterned: the fill that follows the prop's colour becomes the pattern
  const withPat = (art, id, kind, col) => { if (!kind || !col) return art; const pid = `cpp-${id}-${kind}-${col.replace("#", "")}`; return `<defs>${patDef(pid, kind, col)}</defs>` + String(art).split(PAT_ONLY).join("").split(WEAR).join(`style="fill:url(#${pid})"`); };
  // A prop's picture on its own, centred (the wardrobe's tiles and the new-prop reveal)
  /* Every accessory's icon is fitted to its circle or tile: what it draws is measured once (twinkles left out), then centred and
     scaled to fill about the same space, so a tall hat, a wide scarf and a small pin all sit in the middle at a matching size */
  const ICON_FIT = {}, ICON_W = 40, ICON_H = 36;
  // the hidden drawing an icon is measured from: still (cp-still: a moving part would make the size depend on the moment), without
  // twinkles, soft glows (cpa-aura) or the clipped strips that slide across a foil or lens: they reach past the thing itself
  function iconProbe(inner){
    const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "-26 -26 52 52"); sv.setAttribute("width", "52"); sv.setAttribute("height", "52");
    sv.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none";
    sv.setAttribute("class", "cp-still");
    sv.innerHTML = `<g>${inner}</g>`; sv.querySelectorAll(".cp-tw,.cpa-flow,.cpa-sweep,.cpa-aura").forEach(t => t.remove());
    return sv;
  }
  // The measurements are the same every time, so they're kept on this device until the app changes (its bundle's ?v=): measuring all
  // of them held a school Chromebook up for most of a second, the first time the wardrobe opened in each session
  const FIT_LS = "studyboard:iconFit", FIT_V = (() => { try { const s = [...document.scripts].map(x => /bundle\/app\.js\?v=([\w-]+)/.exec(x.src)).find(Boolean); return s ? s[1] : ""; } catch (e) { return ""; } })();
  let iconT = 0;
  try { const o = FIT_V && JSON.parse(localStorage.getItem(FIT_LS) || "null"); if (o && o.v === FIT_V && o.m && typeof o.m === "object") Object.keys(o.m).forEach(id => { const a = o.m[id]; if (Array.isArray(a) && a.length === 3 && a.every(n => typeof n === "number" && isFinite(n))) ICON_FIT[id] = {k: a[0], x: a[1], y: a[2]}; }); } catch (e) {}
  const fitKeep = () => { if (!FIT_V) return; clearTimeout(iconT); iconT = setTimeout(() => { try { const m = {}; Object.keys(ICON_FIT).forEach(id => { const f = ICON_FIT[id]; m[id] = [Number(f.k), Number(f.x), Number(f.y)]; }); localStorage.setItem(FIT_LS, JSON.stringify({v: FIT_V, m})); } catch (e) {} }, 1500); };
  function iconFitSet(id, bb){
    if (!(bb.width > 0 && bb.height > 0)) return null;
    const k = Math.min(1.6, ICON_W / bb.width, ICON_H / bb.height);
    fitKeep();
    return (ICON_FIT[id] = {k: f1(k), x: f1(-(bb.x + bb.width / 2) * k), y: f1(-(bb.y + bb.height / 2) * k)});
  }
  function iconFit(id, inner){
    if (ICON_FIT[id]) return ICON_FIT[id];
    try {
      const sv = iconProbe(inner);
      document.body.appendChild(sv); const bb = sv.firstChild.getBBox(); sv.remove();
      return iconFitSet(id, bb);
    } catch (e) { return null; }
  }
  /* Many icons at once (the wardrobe draws every accessory): all the hidden drawings go into the page together and are measured
     in one pass. One at a time, each made the browser lay the whole page out again: 135 of them took over 3 seconds on a school
     Chromebook the first time the wardrobe opened. Each measurement is the same as iconFit's. */
  function iconFitMany(list, tints){
    try {
      const todo = list.filter(a => a && !ICON_FIT[a.id]); if (todo.length < 2) return;
      const probes = [];
      for (const a of todo) { const m = /^(<svg[^>]*>)([\s\S]*)<\/svg>$/.exec(propIconRaw(a, tints)); if (m) probes.push([a.id, iconProbe(m[2])]); }
      if (!probes.length) return;
      const box = document.createElement("div"); box.setAttribute("aria-hidden", "true");
      probes.forEach(q => box.appendChild(q[1]));
      document.body.appendChild(box);
      try { for (const [id, sv] of probes) { try { iconFitSet(id, sv.firstChild.getBBox()); } catch (e) {} } } finally { box.remove(); }
    } catch (e) {}
  }
  // The shop just opened: what hasn't been measured yet is, a few at a time while nothing else is going on, so its Companions tab
  // opens at once when it's picked
  function iconFitAhead(){
    if (!window.requestIdleCallback || iconFitAhead.on) return; iconFitAhead.on = true;
    const list = ACC.filter(a => (!a.gift || a.set || isEarned(a)) && !ICON_FIT[a.id]), idle = () => requestIdleCallback(() => {
      if (!dlg.open || !list.length) { iconFitAhead.on = false; return; }
      iconFitMany(list.splice(0, 6), tintsNow()); idle();
    });
    idle();
  }
  function propIcon(a, tints){
    const svg = propIconRaw(a, tints), m = /^(<svg[^>]*>)([\s\S]*)<\/svg>$/.exec(svg); if (!m) return svg;
    const fit = iconFit(a.id, m[2]);
    return fit ? `${m[1]}<g transform="translate(${fit.x} ${fit.y}) scale(${fit.k})">${m[2]}</g></svg>` : svg;
  }
  function propIconRaw(a, tints){
    tints = tints || tintsNow();
    const lift = {hat: 10, cap: 10, crown: 10, beanie: 10, scarf: -6, medal: -6}[a.id], m = MORE_BY[a.id];
    // one of the 60 more: lifted by its slot (or its own [lift, scale]), centred in the tile
    if (m) { const [y, k] = m.icon || (m.slot === "head" ? [10, 1] : m.slot === "neck" ? [-6, 1] : m.slot === "chest" ? [0, 2] : [0, 1]);
      return `<svg viewBox="-26 -26 52 52" aria-hidden="true"><g transform="translate(0 ${y})${k !== 1 ? ` scale(${k})` : ""}">${ACC_ART[a.id]}</g></svg>`; }
    return `<svg viewBox="-26 -26 52 52" aria-hidden="true">${a.id === "glasses" ? glassesSvg({lx: -11, rx: 11, y: 0, r: 5}, hexOk(tints[a.id]) ? tints[a.id] : "") : lift ? `<g transform="translate(0 ${lift})">${ACC_ART[a.id]}</g>` : a.id === "cape" ? `<g transform="translate(0 -8) scale(.85)">${ACC_ART.cape}${ACC_ART.capeCollar}</g>` : ACC_ART[a.id]}</svg>`;
  }
  const tintsNow = () => { const t = cfg().tint || {}; if (pro()) return t; const o = {}; Object.keys(t).forEach(k => { if (inPalette(t[k])) o[k] = t[k]; }); return o; };
  const paywall = () => { try { return !!(typeof PLAN !== "undefined" && PLAN && PLAN.paywall()); } catch (e) { return false; } };
  const skinId = () => document.documentElement.dataset.skin || effSkinId() || "classic";
  // A Your Photo theme (ph-...) can carry up to three companions picked from every theme
  const photoSet = id => {
    try {
      if (typeof id !== "string" || id.indexOf("ph-") !== 0 || !window.SBPHOTO || typeof SBPHOTO.recs !== "function") return null;
      const r = SBPHOTO.recs().find(x => x.id === id), list = (r && Array.isArray(r.comps) ? r.comps : []).map(cid => BYID[cid]).filter(Boolean).slice(0, 3);
      // Without Pro its Pro companions are locked; with none of its three left to use, the free plain set stands in
      return list.length && list.some(c => canComp(c)) ? list : null;
    } catch (e) { return null; }
  };
  const themeKey = id => REG[id] ? id : photoSet(id) ? id : "plain";
  // A Founder can take their three City of Gold companions into any theme: they're listed under that theme's own three (not in a
  // Your Photo theme, whose three are chosen from every theme already). Whoever isn't a Founder sees no change (owns(), 01-style-shop.js)
  const founderAny = key => key === "cityofgold" || !REG.cityofgold ? [] : REG.cityofgold.list.filter(c => owns("comp", c.id));
  const setOf = id => { const ph = photoSet(id), base = (ph || (REG[themeKey(id)] || REG.plain || {list: []}).list).concat(ph ? [] : founderAny(themeKey(id))); return extrasOn() ? base.concat(EXTRA) : base; };
  const compTier = c => itemTier("comp", c.id);
  // The plain set: Hilo, Sum and Packy are bought with Studyboard Credits (98-0study-credits.js), and kept for good once bought
  const COMP_PRICE = {"plain-hilo": 200, "plain-sum": 400, "plain-packy": 600};
  // They used to unlock by studying (or with Pro): whoever had already unlocked one keeps it (compGrandfather, below)
  const EARN = {
    "plain-hilo": {n: 5, have: () => hours(), how: "Focus 5 hours", left: v => v < 1 ? Math.max(1, Math.round(v * 60)) + " min" : (Math.ceil(v * 10) / 10) + " h"},
    "plain-sum": {n: 20, have: () => earnedCounts().q, how: "Pass 20 quizzes (5+ questions, 80%+)", left: v => Math.ceil(v) + (Math.ceil(v) === 1 ? " quiz" : " quizzes")},
    "plain-packy": {n: 200, have: () => earnedCounts().c, how: "Review 200 flashcards", left: v => Math.ceil(v) + (Math.ceil(v) === 1 ? " card" : " cards")}
  };
  // What you've done
  function earnedCounts(){
    const e = (state.settings && state.settings.earn) || {}, decks = Object.values(state.decks || {});
    let q = 0, c = 0;
    try { decks.forEach(d => { (d.quizzes || []).forEach(r => { if (r && quizPasses(Number(r.score) || 0, Number(r.total) || 0)) q++; }); (d.cards || []).forEach(k => { c += Number(k && k.seen) || 0; }); }); } catch (err) {}
    return {q: Math.max(Number(e.q) || 0, q), c: Math.max(Number(e.c) || 0, c)};
  }
  const SET_ORDER = ["plain-mochi", "plain-rubi", "plain-owl", "plain-hilo", "plain-sum", "plain-packy"];
  // its price while it isn't bought yet (0 once it's yours)
  const focusLeft = c => !c || !(c.id in COMP_PRICE) || (SC() && SC().owns(c.id)) ? 0 : COMP_PRICE[c.id];
  /* Grandfathering, once: a plain companion already unlocked the old way (its study goal reached, or with Pro) becomes owned for good,
     at no cost. Waits until the plan is known (so Pro counts), then notes it's done (comp.buyFrom); a sync that brings in older
     settings without the note runs it again with the fuller data */
  function compGrandfather(){
    try {
      if (cfg().buyFrom || !SC()) return;
      const settled = typeof PLAN === "undefined" || !PLAN || typeof PLAN.settled !== "function" || PLAN.settled();
      Object.keys(COMP_PRICE).forEach(id => { const e = EARN[id]; if ((settled && pro()) || (e && e.have() >= e.n)) SC().grant(id); });
      if (settled) setCfg({buyFrom: Date.now()});
    } catch (e) { console.warn("companion: grandfather", e); }
  }
  const canComp = c => !!c && owns("comp", c.id) && !focusLeft(c);
  const canSlot = slot => canComp(setOf(skinId())[slot]);
  // APPLY-time gate
  function current(){
    const list = setOf(skinId()); if (!list.length) return null;
    const want = Number((cfg().pick || {})[themeKey(skinId())]) || 0;
    return list[want] && canComp(list[want]) ? list[want] : list.find(canComp) || null;
  }
  // A custom name is at most NAME_MAX characters (so it fits on the companion's card)
  const NAME_MAX = 12;
  const ownName = id => { const n = (cfg().names || {})[id]; return typeof n === "string" ? n.replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim() : ""; };
  const nameOf = c => ownName(c.id) || c.name;
  const hours = () => { try { return typeof SBSTATS !== "undefined" ? SBSTATS.totalFocusMinutes() / 60 : 0; } catch (e) { return 0; } };
  /* Getting props: bought with Studyboard Credits */
  const SC = () => (typeof SBSC !== "undefined" ? SBSC : null);
  const credits = () => { try { return SC() ? SC().balance() : 0; } catch (e) { return 0; } };
  // the Gifted Set is owned only when the server says so (studyboard_owned_items, kind "acc", given from the SQL Editor):
  // never from the synced settings, which the student's own device writes
  const vipOwns = id => { try { return !!(window.SBCREDITS && SBCREDITS.owns("acc", id)); } catch (e) { return false; } };
  // a Founder or Early Supporter piece (98-acc-founders.js) is theirs while they are one (99-early.js)
  const earlyOwns = k => { try { return !!(window.SBEARLY && SBEARLY.has && SBEARLY.has(k)); } catch (e) { return false; } };
  const isEarned = a => !!a && (a.early ? earlyOwns(a.early) : a.vip ? vipOwns(a.id) : a.set ? setOwnedId(a.set) : !!(SC() && SC().owns(a.id)));
  // a set is yours with Pro, once bought with Bucks, or while there's no paywall (owns() in 01-style-shop.js)
  const setOwnedId = id => { try { return typeof owns === "function" && owns("aset", id); } catch (e) { return false; } };
  // the Festive Beanie is on sale between Dec 1 and Jan 6
  const inSeason = () => { const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); };
  // a gift (from a holiday present: the Santa Hat and the 2027 holidays') is never sold
  const forSale = a => !!a && !a.gift && (!a.festive || inSeason());
  const coinHtml = px => SC() ? SC().coin(px) : "";
  const creditsTxt = n => `${(+n || 0).toLocaleString()} ${+n === 1 ? "credit" : "credits"}`;
  const canWear = a => !!a && isEarned(a);
  // What it wears now
  const wearOf = c => wornList((cfg().wear || {})[c.id]).filter(id => canWear(ACC.find(x => x.id === id)));
  function wearColor(c){
    if (c.wearColor) return c.wearColor;
    const s = SKINS.find(x => x.id === skinId());
    return s && s.light ? s.light[8] : "#1F6FEB";
  }

  /* Conditions */
  const mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const still = () => (styleCfg() || {}).motion === false || !!(window.SBMotion && (SBMotion.level() !== "full" || (SBMotion.held && SBMotion.held())));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // (moves were made 35% slower on Nov 12 and felt sluggish: now halfway between that and their earlier speed, the calmer style kept)
  const CALM = 1.17;
  // Moves inside the drawing (a blink, an ear, an arm, the eyes looking about) animate these numbers, which 98-companion.css draws the part with.
  // An animated transform gave the part a layer of its own while it ran, and everything drawn after it another, redrawn a hair differently: a crown
  // and glasses flickered at every blink. (A browser that can't animate them moves the transform as before)
  const PART_VARS = (() => { try {
    if (!window.CSS || !CSS.registerProperty) return false;
    [["--cp-r", "<angle>", "0deg"], ["--cp-blink", "<number>", "1"], ["--cp-turn", "<number>", "1"], ["--cp-lx", "<length>", "0px"], ["--cp-ly", "<length>", "0px"]].forEach(x => CSS.registerProperty({name: x[0], syntax: x[1], inherits: false, initialValue: x[2]}));
    return true;
  } catch (e) { return false; } })();
  const inPart = (name, val, fn) => PART_VARS ? {[name]: val} : {transform: `${fn}(${val})`};
  /* ---------- An actor: animations on one rendered rig ---------- */
  function actor(c, root, opts){
    opts = opts || {};
    const svg = root.querySelector(".cp-svg"), mover = root.querySelector(".cp-move") || svg;
    const q = s => svg.querySelector(s);
    const part = n => q(".cp-" + n);
    const running = new Set();
    // Every move plays at CALM times its written length (1: as written)
    const anim = (el, frames, ms, o) => {
      if (!el || still() || !el.animate) return null;
      ms = Math.round(ms * CALM);
      const a = el.animate(frames, Object.assign({duration: ms, easing: "ease-in-out"}, o));
      if (opts.watch) opts.watch(ms);
      running.add(a); a.onfinish = a.oncancel = () => running.delete(a);
      return a;
    };
    const rot = d => inPart("--cp-r", d + "deg", "rotate");
    const side = n => /L$/.test(n) ? 1 : -1;
    const has = n => !!part(n);
    const armOf = () => has("armR") ? "armR" : has("armL") ? "armL" : "";
    const A = {
      c, root, svg,
      eyes(s){ svg.dataset.e = s || "open"; },
      mouth(s){ svg.dataset.m = s || "neutral"; },
      prop(p){ svg.dataset.prop = p || ""; },
      look(dx, dy){
        const e = c.eyes, rr = 0.42 * e.r;
        svg.querySelectorAll(".cp-look").forEach(l => { if (PART_VARS) { l.style.transform = ""; l.style.setProperty("--cp-lx", f1(dx * rr) + "px"); l.style.setProperty("--cp-ly", f1(dy * rr) + "px"); } else l.style.transform = `translate(${f1(dx * rr)}px,${f1(dy * rr)}px)`; });
      },
      blink(){ if (svg.dataset.e !== "open") return; svg.querySelectorAll(".cp-eye").forEach(e => e.animate && e.animate(["1", ".08", "1"].map(v => inPart("--cp-blink", v, "scaleY")), {duration: 150, easing: "ease-in-out"})); },
      has,
      move(frames, ms, o){ return anim(mover, frames, ms, Object.assign({composite: "replace"}, o)); },
      part(name, frames, ms, o){ return anim(part(name), frames, ms, o); },
      stopAll(){ running.forEach(a => { try { a.cancel(); } catch (e) {} }); running.clear(); },
      spawn: opts.spawn || (() => {}),
      motion(name, big){
        const k = big ? 1.5 : 1;
        switch (name) {
          case "tailSwish": return A.part("tail", [0, 14 * k, -9 * k, 11 * k, -4, 0].map(rot), 1500);
          case "earTwitch": { const n = has("earL") && (!has("earR") || Math.random() < 0.5) ? "earL" : "earR"; return A.part(n, [0, -16 * side(n) * k, 5 * side(n), -9 * side(n), 0].map(rot), 560); }
          case "wingFlutter": { const [l, r] = has("wingL") ? ["wingL", "wingR"] : ["armL", "armR"]; const f = s => [0, 26, 4, 26, 4, 22, 0].map(d => rot(d * s * k)); A.part(l, f(1), 760); return A.part(r, f(-1), 760); }
          case "finWiggle": { const n = ["armL", "armR", "wingL", "wingR", "tail"].filter(has); n.forEach(p => A.part(p, [0, 10, -8, 10, -8, 6, 0].map(d => rot(d * (p === "tail" ? 1 : side(p)) * k)), 900)); return null; }
          case "wave": { const n = armOf(); if (!n) return A.motion("hop"); const s = side(n), up = 115 * s; return A.part(n, [0, up, up - 22 * s, up, up - 22 * s, up, 0].map(rot), 1500, {easing: "ease-in-out"}); }
          case "headTilt": if (!partSvg(c.parts.head)) return null; return anim(q(".cp-headg"), [0, 9, 9, -4, 0].map(rot), 1800);
          case "topBob": { const f = [0, 13 * k, -11 * k, 7, -3, 0].map(rot); svg.querySelectorAll(".cp-topw").forEach(e => anim(e, f, 1300)); return A.part("top", f, 1300); }
          case "bounce": return A.move([0, -6 * k, 0, -3 * k, 0].map((y, i) => ({transform: `translateY(${y}px) scale(${i % 2 ? "0.97,1.04" : i ? "1.04,0.96" : "1,1"})`})), 900);
          case "hop": return A.move([{transform: "translateY(0) scale(1,1)"}, {transform: "translateY(1px) scale(1.04,.95)", offset: 0.15}, {transform: `translateY(${-12 * k}px) scale(.98,1.03)`, offset: 0.45}, {transform: "translateY(1px) scale(1.04,.96)", offset: 0.8}, {transform: "translateY(0) scale(1,1)"}], 800);
          case "spin": return A.move([{transform: "perspective(400px) rotateY(0deg)"}, {transform: "perspective(400px) rotateY(360deg)"}], 900, {easing: "cubic-bezier(.5,0,.3,1)"});
          case "sway": return A.move([0, 4, -4, 3, 0].map(d => ({transform: `rotate(${d * k}deg)`})), 1900);
          case "waddle": return A.move([0, -6, 6, -6, 6, 0].map((d, i) => ({transform: `translateX(${i % 2 ? -1.5 : i ? 1.5 : 0}px) rotate(${d}deg)`})), 1200);
          case "sparkle": A.spawn("sparkle", big ? 5 : 3); return null;
          case "stretch": { ["armL", "armR"].filter(has).forEach(p => A.part(p, [0, 150 * side(p), 150 * side(p), 0].map(rot), 1500)); return A.move([{transform: "scale(1,1)"}, {transform: "scale(.96,1.08)", offset: 0.35}, {transform: "scale(.96,1.08)", offset: 0.65}, {transform: "scale(1,1)"}], 1500); }
          case "flip": return anim(q(".cp-page"), ["1", "-1"].map(v => inPart("--cp-turn", v, "scaleX")), 700, {easing: "ease-in-out"});
          case "nod": if (!partSvg(c.parts.head)) return null; return anim(q(".cp-headg"), [0, 6, 0].map(rot), 700);
        }
        return null;
      }
    };
    return A;
  }

  /* ---------- The companion on screen: its home beside the Add Task button ----------
     It sits just to the left of the floating Add Task button, on the same baseline, on desktop and phone. Pages
     already keep bottom space free for the button; that space is widened to cover the companion too. Where a page
     has no Add Task button, it takes the same bottom-right spot. A toast that would overlap it (toasts sit bottom
     centre) makes it step aside for a moment. */
  let layer = null, front = null, box = null, act = null, cur = null, curSig = "", mood = "idle", home = "", homeSig = "";
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const clearTimers = () => { timers.forEach(t => clearTimeout(t)); timers.clear(); };
  // a phone-sized window, kept up to date by the browser: reading innerWidth right after the page changed made the browser lay
  // the page out again, and this is asked every frame while the companion moves
  const PHONE_MQ = window.matchMedia ? matchMedia("(max-width: 639.98px)") : null;
  let phoneNow = winW() < 640;
  if (PHONE_MQ) { const f = () => { phoneNow = PHONE_MQ.matches; }; f(); if (PHONE_MQ.addEventListener) PHONE_MQ.addEventListener("change", f); else if (PHONE_MQ.addListener) PHONE_MQ.addListener(f); }
  const phone = () => phoneNow;
  // a short window with the tab bar along the bottom (a laptop zoomed to 200%, a phone on its side): it takes its seat in the
  // tab bar as on a phone, instead of standing over the few lines of page there is room for
  const SHORT_MQ = window.matchMedia ? matchMedia("(max-width: 979.98px) and (max-height: 600px)") : null;
  const docks = () => phoneNow || !!(SHORT_MQ && SHORT_MQ.matches);
  const sizePx = c => { const s = c ? c.size : 1; return Math.round((phone() ? Math.max(62, Math.min(72, 66 * s)) : Math.max(86, Math.min(108, 96 * s))) * shrink); };
  const GAP = 26;

  // Right to left (Arabic, Hebrew): the side menu is on the right, the Add button bottom left, and everything below mirrors
  const rtl = () => document.documentElement.dir === "rtl";
  function geometry(){
    const nav = document.querySelector("nav.tabs"), r = nav && nav.getBoundingClientRect(), rl = rtl();
    const sideNav = !!(r && r.width && (rl ? r.right > (document.documentElement.clientWidth || winW()) - 4 : r.left < 4) && r.height > winH() * 0.6);
    // (the page keeps a gap beside the side menu wide enough for the companion: 103-phone-design.css, body.cp-on .wrap)
    // side: where the menu ends on the left (0 without one); sideR: where it starts on the right (Infinity without one)
    // with the menu tucked away in a session (99-rail-toggle.js) the companion keeps its usual spot, as if the menu were there,
    // so it doesn't jump left and then sit under the menu when it comes back
    const tucked = !rl && r && r.width && document.documentElement.classList.contains("rail-off") && r.right < 4 && r.height > winH() * 0.6;
    if (tucked) return {nav, r, sideNav: true, side: Math.round(r.width), sideR: Infinity, rtl: rl};
    const side = sideNav && !rl ? Math.round(r.right) : 0, sideR = sideNav && rl ? Math.round(r.left) : Infinity;
    return {nav, r, sideNav, side, sideR, rtl: rl};
  }


  /* The placement guard */
  const MARGIN = 8;
  const AN_UP = 26, AN_SIDE = 6, AN_DN = 3;
  let probe = null, vext = null, shrink = 1, guardFixes = 0, guardLast = null, sCache = null, sAt = 0;
  function insets(){
    try {
      if (!probe || !probe.isConnected) { probe = document.createElement("div"); probe.className = "cp-probe"; probe.setAttribute("aria-hidden", "true"); document.body.appendChild(probe); }
      const cs = getComputedStyle(probe), n = v => Math.max(0, parseFloat(v) || 0);
      return {t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft)};
    } catch (e) { return {t: 0, r: 0, b: 0, l: 0}; }
  }
  // In the coordinates fixed elements use (the layout viewport)
  function safeRect(fresh){
    const now = performance.now();
    if (!fresh && sCache && now - sAt < 40) return sCache;
    const vv = window.visualViewport, ins = insets(), de = document.documentElement;
    const lw = de.clientWidth || winW(), lh = de.clientHeight || winH();
    let l = 0, t = 0, r = lw, b = lh;
    // pinch-zoomed in: the companion stays where it stands on the page instead of chasing the zoomed-in view
    if (vv && !(vv.scale > 1.001)) {
      const l2 = Math.max(l, vv.offsetLeft), t2 = Math.max(t, vv.offsetTop), r2 = Math.min(r, vv.offsetLeft + vv.width), b2 = Math.min(b, vv.offsetTop + vv.height);
      if (r2 - l2 >= 100 && b2 - t2 >= 100) { l = l2; t = t2; r = r2; b = b2; }
    }
    // the Add button stands inside the home bar's space on an iPad: the companion may stand as low as it, so the two line up
    let insB = ins.b;
    // (on a page without the button too, by where it last was: it went up and down between a course's Overview and Grades)
    // (not on a phone on its side: the tab bar stands there, and the companion keeps clear of it)
    if (insB && !phone() && !matchMedia("(max-height:600px)").matches) insB = Math.min(insB, Math.max(0, lh - fabRect().bottom - 20));
    l = Math.max(l, ins.l); t = Math.max(t, ins.t); r = Math.min(r, lw - ins.r); b = Math.min(b, lh - insB);
    // the iOS app's keyboard slides over the page without shrinking it: what it covers comes from the app (sbVisibleH)
    if (!phone() && de.classList.contains("kb-native") && typeof window.sbVisibleH === "function") { const vh = window.sbVisibleH(); if (vh > 100 && vh < b) b = vh; }
    sCache = {l: l + MARGIN, t: t + MARGIN, r: r - MARGIN, b: b - MARGIN}; sAt = now;
    return sCache;
  }
  // Zoomed ancestors (CSS zoom) scale left/top
  const zf = () => { try { const w = front && front.offsetWidth; const z = w ? front.getBoundingClientRect().width / w : 1; return z > 0.25 && z < 4 ? z : 1; } catch (e) { return 1; } };
  // The art as drawn right now, in client pixels
  function visual(){
    if (!box || box.hidden) return null;
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    const add = (r, pad) => { if (!r || (!r.width && !r.height)) return; L = Math.min(L, r.left - pad); T = Math.min(T, r.top - pad); R = Math.max(R, r.right + pad); B = Math.max(B, r.bottom + pad); };
    const pad = Math.ceil((box.offsetWidth || 66) * 0.04) + 2;
    const rig = box.querySelector(".cp-rig"), sh = box.querySelector(".cp-shadow"), hit = box.querySelector(".cp-hit");
    if (rig) add(rig.getBoundingClientRect(), pad);
    if (sh) add(sh.getBoundingClientRect(), 0);
    if (hit) add(hit.getBoundingClientRect(), 0);
    return L > R ? null : {left: L, top: T, right: R, bottom: B, width: R - L, height: B - T};
  }
  // How far the art reaches from the box's top-left corner, as a share of the box size
  function measureArt(){
    try {
      if (!box || !box.isConnected || box.hidden) return null;
      const V = visual(), b = box.getBoundingClientRect(); if (!V || b.width < 20 || !(b.width > 0)) return null;
      return (vext = {l: (V.left - b.left) / b.width, t: (V.top - b.top) / b.height, r: (V.right - b.left) / b.width, b: (V.bottom - b.top) / b.height});
    } catch (e) { return null; }
  }
  const DEF_ART = {l: 0.04, t: 0.04, r: 0.96, b: 1};
  // The box positions (left/top) whose art, with room for its own motions
  function range(px, fresh){
    const S = safeRect(fresh), g = geometry(), e = vext || measureArt() || DEF_ART;
    return {L: Math.max(S.l, g.side - 7) - e.l * px + AN_SIDE, R: Math.min(S.r, g.sideR + 7) - e.r * px - AN_SIDE, T: S.t - e.t * px + AN_UP, B: S.b - e.b * px - AN_DN};
  }
  const feasible = rg => rg.L <= rg.R && rg.T <= rg.B;
  // It stays in the lower part of the screen
  const lowTop = (rg, fresh) => { const S = safeRect(fresh); return Math.min(rg.B, Math.max(rg.T, S.t + (S.b - S.t) * 0.6)); };
  let guardDepth = 0;
  // The authority
  function clamp(why){
    if (!box || box.hidden || !cur || !front || guardDepth) return false;
    if ((press && press.drag) || throwAnim) return false;
    if (dockFrozen()) return false;
    if (spotKind === "slot" && typeof ui !== "undefined" && ui.tab === "companion") return false;
    if (glideAnim && performance.now() < glideEnd) return false;
    const S = safeRect(true); if (S.r - S.l < 60 || S.b - S.t < 60) return false;
    let V = visual(); if (!V) return false;
    if ((V.width > S.r - S.l || V.height > S.b - S.t) && shrink > 0.5) {
      guardDepth++; try { shrink = Math.max(0.5, shrink * Math.min((S.r - S.l) / V.width, (S.b - S.t) / V.height) * 0.95); homeSig = ""; place(false); } finally { guardDepth--; }
      return true;
    }
    let dx = 0, dy = 0;
    if (V.left < S.l) dx = S.l - V.left; else if (V.right > S.r) dx = S.r - V.right;
    if (V.top < S.t) dy = S.t - V.top; else if (V.bottom > S.b) dy = S.b - V.bottom;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { if (bubbleOut()) { const b = front.querySelector(".cp-bubble.on"); if (b) placeBubble(b); } return false; }
    const z = zf(), x = (parseFloat(box.style.left) || +box.dataset.x || 0) + dx / z, y = (parseFloat(box.style.top) || +box.dataset.y || 0) + dy / z;
    box.style.left = f1(x) + "px"; box.style.top = f1(y) + "px";
    if (why !== "anim" && why !== "anim-end" && Math.hypot(dx, dy) <= 240) glideBy(-dx / z, -dy / z);
    box.dataset.x = f1(x); box.dataset.y = f1(y); homeSig = [f1(x), f1(y), box.dataset.px].join(",");
    guardFixes++; guardLast = {why, dx: f1(dx), dy: f1(dy), w: winW(), h: winH()};
    if ((why === "watchdog" || why === "anim") && Math.hypot(dx, dy) >= 3 && guardFixes <= 3) { try { if (window.SBERR) SBERR.flow("companion-bounds", new Error(`companion was off screen (${why}) by ${Math.round(dx)},${Math.round(dy)} at ${winW()}x${winH()}, ${mood}`)); } catch (e) {} }
    const b = front.querySelector(".cp-bubble.on"); if (b) placeBubble(b);
    fitHitSoon();
    return true;
  }
  /* Smooth moves only */
  let glideAnim = null, glideEnd = 0, throwAnim = null;
  // slow: a little slower (leaving the Companion tab's circle for its corner)
  function glideBy(ox, oy, sc, replace, slow){
    if (!box || still() || document.hidden || !box.animate) return;
    const d = Math.hypot(ox, oy), ms = Math.round(Math.max(220, Math.min(520, 200 + d * 1.2)) * (slow ? 1.35 : 1));
    if (d < 0.5 && (!sc || Math.abs(sc - 1) < 0.01)) return;
    if (glideAnim) try { glideAnim.cancel(); } catch (e) {}
    const me = glideAnim = box.animate([{transform: `translate(${f1(ox)}px,${f1(oy)}px)${sc ? ` scale(${f1(sc)})` : ""}`}, {transform: "translate(0px,0px) scale(1)"}], Object.assign({duration: ms, easing: "cubic-bezier(.22,.8,.3,1)"}, replace ? {} : {composite: "add"}));
    glideEnd = performance.now() + ms; const flyer = box; flyer.classList.add("cp-fly"); followBubble();
    const end = () => { if (glideAnim !== me) { flyDone(flyer, me); return; } glideAnim = null; glideEnd = 0; flyDone(flyer, me); try { clamp("glide-end"); } catch (e) {} const b = front && front.querySelector(".cp-bubble.on"); if (b) placeBubble(b); fitHitSoon(); };
    me.onfinish = me.oncancel = end;
  }
  // On its way (a walk, a glide, a throw) it has cp-fly: its breathing holds still, so nothing of it is drawn again and the browser only
  // slides the picture it has. Off again once nothing moves it any more
  const flyDone = (el, me) => { if (el && ![travelAnim, glideAnim, throwAnim].some(a => a && a !== me)) el.classList.remove("cp-fly"); };
  const stopTravel = () => { if (!travelAnim) return; const t = travelAnim; travelAnim = null; try { t.cancel(); } catch (e) {} if (box) { delete box.dataset.travel; flyDone(box); } };
  // Where the box is drawn now (its centre, in style pixels)
  function drawnCentre(){
    const r = box.getBoundingClientRect(), z = zf();
    return {x: (r.left + r.right) / 2 / z, y: (r.top + r.bottom) / 2 / z};
  }
  const bubbleOut = () => {
    const b = front && front.querySelector(".cp-bubble.on"); if (!b) return false;
    const r = b.getBoundingClientRect(), S = safeRect();
    return r.left < S.l - 0.5 || r.right > S.r + 0.5 || r.top < S.t - 0.5 || r.bottom > S.b + 0.5;
  };
  let gT = 0;
  const guardSoon = (why, ms) => { if (gT) return; gT = setTimeout(() => { gT = 0; try { clamp(why); } catch (e) { console.warn("companion guard", e); } fitHitSoon(); }, ms == null ? 60 : ms); };
  // While any of its animations runs, look at it every frame
  let mwEnd = 0, mwRaf = 0, mwLast = 0;
  function motionWatch(ms){
    if (still()) return;
    mwEnd = Math.max(mwEnd, performance.now() + (ms || 1000) + 100);
    if (mwRaf) return;
    // seated in the phone's tab bar it doesn't travel, so it is checked once its motion ends rather than every frame (each check
    // measured the page, and typing in the add bar changes the page on every key)
    // Each check measures the companion and the page (a full style and layout pass), so while it moves it runs every 150ms, not
    // every frame: every frame it took most of each frame's time on a laptop and made its moves stutter. Once more when it stops.
    const step = () => {
      mwRaf = 0; if (!box || box.hidden || still()) return;
      const now = performance.now(), more = now < mwEnd;
      if (!more || now - mwLast >= 150) { if (!(more && spotKind === "dock" && !travelAnim && !glideAnim)) { mwLast = now; try { clamp("anim"); } catch (e) {} } }
      if (more) mwRaf = requestAnimationFrame(step);
    };
    mwRaf = requestAnimationFrame(step);
  }
  /* Controls (buttons, links, fields) under its tap area */
  const CTL_SEL = "button,a[href],input,select,textarea,summary,[role=button],[data-tab],#fab";
  function controlRects(){
    const out = [], W = winW(), H = winH();
    document.querySelectorAll(CTL_SEL).forEach(el => {
      if ((layer && layer.contains(el)) || (front && front.contains(el)) || el.closest("#compFront,#compLayer")) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= H || r.left >= W || r.width * r.height > W * H * 0.3) return;
      if (el.checkVisibility && !el.checkVisibility({checkVisibilityCSS: true})) return;
      out.push(r);
    });
    return out;
  }
  let fitT = 0;
  const fitHitSoon = () => { clearTimeout(fitT); fitT = setTimeout(fitHit, 120); };
  // A sheet open over the page covers the companion, so nothing can be under its tap area until it closes
  // (closing checks again). Skipping it keeps a long list in a sheet, like the Style Shop's companions, smooth.
  const sheetOver = () => { try { return !!document.querySelector("dialog:modal"); } catch (e) { return !!(dlg && dlg.open); } };
  // userSpot: where the student dropped it (all of it can be tapped there); userHold: it stays there until the page changes
  let userSpot = null, userHold = null;
  function fitHit(){
    try {
      if (!box || box.hidden || (press && press.drag) || sheetOver()) return;   // (carried: checked where it lands)
      const hit = box.querySelector(".cp-hit"); if (!hit) return;
      hit.style.left = hit.style.right = hit.style.top = hit.style.bottom = ""; hit.classList.remove("cp-hit-off");
      const z = zf(), px = (+box.dataset.px || box.offsetWidth) * z;
      const base = {l: (parseFloat(box.style.left) || 0) * z + px * 0.1, r: (parseFloat(box.style.left) || 0) * z + px * 0.9, t: (parseFloat(box.style.top) || 0) * z + px * 0.04, b: (parseFloat(box.style.top) || 0) * z + px};
      // docked in the phone's tab bar, it stands in for the Companion tab's icon: its tap area stays inside the bar (tapping it opens
      // that tab), never over the page above it, where a small phone's buttons sit just over the bar
      const navEl = document.body.classList.contains("cp-docked") ? document.querySelector("nav.tabs") : null, nb = navEl && navEl.getBoundingClientRect();
      if (nb && nb.height > 1 && base.t < nb.top && base.b > nb.top) {
        const left = (parseFloat(box.style.left) || 0) * z, top = (parseFloat(box.style.top) || 0) * z;
        hit.style.top = f1((nb.top - top) / z) + "px"; hit.style.left = f1((base.l - left) / z) + "px"; hit.style.right = f1((px - (base.r - left)) / z) + "px";
        box.dataset.over = ""; return;
      }
      const hits = controlRects().filter(c => c.left < base.r && c.right > base.l && c.top < base.b && c.bottom > base.t);
      box.dataset.over = hits.length ? "1" : "";
      if (!hits.length) return;
      // where the student dropped it by hand, all of it can be tapped and picked up again, even in front of a button
      if (userSpot && +box.dataset.x === userSpot.x && +box.dataset.y === userSpot.y) return;
      let free = [base];
      hits.forEach(c => {
        const next = [];
        free.forEach(f => {
          if (c.left >= f.r || c.right <= f.l || c.top >= f.b || c.bottom <= f.t) { next.push(f); return; }
          if (c.top > f.t) next.push({l: f.l, r: f.r, t: f.t, b: c.top});
          if (c.bottom < f.b) next.push({l: f.l, r: f.r, t: c.bottom, b: f.b});
          if (c.left > f.l) next.push({l: f.l, r: c.left, t: Math.max(f.t, c.top), b: Math.min(f.b, c.bottom)});
          if (c.right < f.r) next.push({l: c.right, r: f.r, t: Math.max(f.t, c.top), b: Math.min(f.b, c.bottom)});
        });
        free = next.filter(f => f.r - f.l > 1 && f.b - f.t > 1);
      });
      free.sort((a, b) => (b.r - b.l) * (b.b - b.t) - (a.r - a.l) * (a.b - a.t));
      const best = free[0], need = Math.max(22, px * 0.3);
      // no clear part big enough to take hold of (buttons on every side of it, like the Add button and a card's buttons): all of it
      // stays grabbable, so it can always be picked up and moved off them (with no tap area at all it was stuck there)
      if (!best || best.r - best.l < need || best.b - best.t < need) return;
      const left = (parseFloat(box.style.left) || 0) * z, top = (parseFloat(box.style.top) || 0) * z;
      hit.style.left = f1((best.l - left) / z) + "px"; hit.style.right = f1((px - (best.r - left)) / z) + "px";
      hit.style.top = f1((best.t - top) / z) + "px"; hit.style.bottom = f1((px - (best.b - top)) / z) + "px";
    } catch (e) { console.warn("companion hit", e); }
  }

  // Is an element see-through layout (nothing a student would read or press)
  let passCache = new WeakMap();
  const passCacheReset = () => { passCache = new WeakMap(); };
  function passthrough(el){
    if (!el || el === document.documentElement || el === document.body) return true;
    if (passCache.has(el)) return passCache.get(el);
    let ok = true;
    if (/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|IMG|SVG|CANVAS|VIDEO|DIALOG|NAV|IFRAME|P|H1|H2|H3|H4|SPAN|B|I|EM|STRONG|LI|TD|TH)$/.test(el.tagName.toUpperCase())) ok = false;
    else if (el.closest("[data-act],[data-tab],[role=button],[contenteditable=true],dialog,nav,.fab,.toast,.cp-front,svg")) ok = false;
    else {
      const cs = getComputedStyle(el);
      const alpha = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return s === "transparent" ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
      if (alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== "none" || cs.boxShadow !== "none" || (cs.backdropFilter && cs.backdropFilter !== "none")) ok = false;
      else if (["Top", "Right", "Bottom", "Left"].some(s => parseFloat(cs["border" + s + "Width"]) > 0 && alpha(cs["border" + s + "Color"]) > 0.1)) ok = false;
      else if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) ok = false;
    }
    passCache.set(el, ok);
    return ok;
  }
  // Is the pointer on the companion
  function ours(x, y){
    if (!box || !act || box.hidden) return false;
    const hit = box.querySelector(".cp-hit"), r = hit.getBoundingClientRect();
    if (hit.classList.contains("cp-hit-off")) return false;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    for (const el of document.elementsFromPoint(x, y)) { if (el === hit) return true; if (box.contains(el)) continue; if (!passthrough(el)) return false; }
    return false;
  }
  // Where the Add Task button is (or would be, on pages without it)
  const fabMem = {};
  function fabRect(){
    const f = document.getElementById("fab"), key = phone() ? "p" : "d";
    const r = f && f.getBoundingClientRect(), shown = f && r.width > 0 && getComputedStyle(f).display !== "none" && getComputedStyle(f).visibility !== "hidden";
    if (shown) { fabMem[key] = {right: winW() - r.right, bottom: winH() - r.bottom, w: r.width, h: r.height}; return {left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height, shown: true}; }
    let m = fabMem[key] || (phone() ? {right: 16, bottom: 92, w: 140, h: 52} : {right: 32, bottom: 28, w: 144, h: 48});
    // (never seen yet, right to left: the button's place is bottom left)
    if (!fabMem[key] && rtl()) m = Object.assign({}, m, {right: winW() - m.right - m.w});
    const right = winW() - m.right, bottom = winH() - m.bottom;
    return {left: right - m.w, top: bottom - m.h, right, bottom, w: m.w, h: m.h, shown: false};
  }
  /* Where it can stand */
  const SKIP = el => !el || el === document.documentElement || el === document.body || (layer && layer.contains(el)) || (front && front.contains(el)) || !!el.closest("#sceneArt,#compLayer,#compFront,#toast");
  const INTERACTIVE = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|IMG|VIDEO|CANVAS|IFRAME|DIALOG)$/;
  function contentAt(x, y){
    let surface = false;
    for (const el of document.elementsFromPoint(x, y)) {
      if (SKIP(el)) continue;
      const tag = el.tagName.toUpperCase();
      if (getComputedStyle(el).pointerEvents === "none" && !el.children.length && !el.textContent.trim()) continue;
      if (INTERACTIVE.test(tag) || el.closest("[data-act],[data-tab],[role=button],[contenteditable=true],nav,.fab,.toast,.note,.stk,.card")) return {hard: true};
      if (tag === "SVG" || el.closest("svg")) return {hard: true};
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) if (x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6) return {hard: true};
      }
      if (!passthrough(el)) surface = true;
    }
    return {hard: false, surface};
  }
  // Everything a student reads or presses on screen right now, as rectangles
  const CONTENT_SEL = "button,a,input,select,textarea,label,img,video,canvas,iframe,[data-act],[data-tab],[role=button],[contenteditable=true],.note,.stk,.chip,.badge,#nbScroll,.tl-scroll,.sch-grid,.env";
  // band {t, b}: only what reaches into that strip of the screen (where it may stand). The walk then skips whole parts of the
  // page above or below the strip (a long list's off-screen cards and columns) instead of measuring every word on the page,
  // which froze the app for seconds with a full term of work. What it finds inside the strip is the same, except things that
  // aren't drawn at all (a closed <details>, display:none), which are no longer counted as in its way.
  const BAND_PAD = 48;
  function contentRects(band){
    const out = [], W = winW(), H = winH(), T = band ? Math.max(0, band.t) : 0, B = band ? Math.min(H, band.b) : H;
    const skip = el => !el || (layer && layer.contains(el)) || (front && front.contains(el)) || !!el.closest("#sceneArt,#compLayer,#compFront,nav.tabs,.fab,#fab,#toast");
    const vis = r => r.width > 1 && r.height > 1 && r.bottom > T && r.right > 0 && r.top < B && r.left < W;
    const els = [], svgs = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode: n => {
      // what a closed <details> holds isn't drawn (a column's "Show more" cards): measuring it made the browser lay it all out
      const pe = n.parentElement, shut = !!pe && pe.tagName === "DETAILS" && !pe.open && n.nodeName !== "SUMMARY";
      if (n.nodeType === 3) return n.textContent.trim() && !shut && !skip(pe) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      if (shut || skip(n)) return NodeFilter.FILTER_REJECT;
      // nothing inside display:none is drawn; asking the style of each word in there was the slowest part of all
      if (!n.getClientRects().length && getComputedStyle(n).display === "none") return NodeFilter.FILTER_REJECT;
      // a box well above or below the strip is passed over with everything in it (the margin keeps what pokes out of its box,
      // like a note's pin or a formula's superscript). Zero-size boxes (display:contents, empty wrappers) are looked inside.
      if (band) { const r = n.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && (r.bottom <= T - BAND_PAD || r.top >= B + BAND_PAD)) return NodeFilter.FILTER_REJECT; }
      if (n.matches(CONTENT_SEL)) els.push(n);
      if (n.tagName.toLowerCase() === "svg" && !n.closest("button,a,[data-act]")) svgs.push(n);
      return NodeFilter.FILTER_SKIP;
    }});
    const rg = document.createRange();
    for (let n = tw.nextNode(), k = 0; n && k < 4000; n = tw.nextNode(), k++) {
      const pe = n.parentElement; if (!pe.offsetParent && getComputedStyle(pe).position !== "fixed") continue;
      rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (vis(r)) out.push(r);
    }
    // (the walk stops after 4,000 words: the controls and pictures are then still collected from the rest of the page)
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {}
    els.forEach(el => { const r = el.getBoundingClientRect(); if (vis(r)) out.push(r); });
    svgs.forEach(el => { const r = el.getBoundingClientRect(); if (vis(r) && r.width < W * 0.6) out.push(r); });
    return out;
  }
  // The rectangles for a strip, measured once and reused while choosing among spots in it
  let RECTS = null;
  const rectsFor = (t, b) => {
    if (!RECTS || RECTS.t > t || RECTS.b < b) { const u = RECTS ? {t: Math.min(t, RECTS.t), b: Math.max(b, RECTS.b)} : {t, b}; RECTS = {t: u.t, b: u.b, list: contentRects({t: u.t - 2, b: u.b + 2})}; }
    return RECTS.list;
  };
  function spotCheck(c, px, f){
    const rg = range(px), sl = c.gap ? 8.5 : 0.5;
    if (c.left < rg.L - sl || c.left > rg.R + sl || c.top < rg.T - 0.5 || c.top > rg.B + 0.5) return {hard: true};
    if (f.shown && c.left + px * 0.9 > f.left - 4 && c.left + px * 0.1 < f.right + 4 && c.top + px > f.top - 4 && c.top < f.bottom + 4) return {hard: true};
    // (a toast isn't a reason to find a new spot: it's there a moment, and duck() steps it aside just far enough)
    // the drawing's own outline with a little room (not a fixed box: a slim companion fits a narrower gap)
    const e = vext || measureArt() || DEF_ART;
    const a = {l: c.left + px * e.l - 3, r: c.left + px * e.r + 3, t: c.top + px * Math.max(0.1, e.t) - 6, b: c.top + px * 0.97 + 4};
    for (const q of rectsFor(a.t, a.b)) if (q.left < a.r && q.right > a.l && q.top < a.b && q.bottom > a.t) return {hard: true};
    let surface = false;
    for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.2, 0.55, 0.9]) { const r = contentAt(c.left + px * fx, c.top + px * fy); if (r.hard) return {hard: true}; if (r.surface) surface = true; }
    return {hard: false, surface};
  }
  // Each page has its own favourite stretch of the bottom of the screen
  const PAGE_X = {board: 0.84, timeline: 0.3, schedule: 0.62, flashcards: 0.44, notes: 0.16, files: 0.72, courses: 0.92, groups: 0.36, grades: 0.54, archive: 0.24, study: 0.5};
  let pageWant = {tab: "", x: 0.8};
  function wantX(fresh){
    const tab = (typeof ui !== "undefined" && ui.tab) || "board";
    if (fresh || pageWant.tab !== tab) pageWant = {tab, x: Math.max(0.05, Math.min(0.97, (PAGE_X[tab] ?? 0.6) + rand(-0.07, 0.07)))};
    return pageWant.x;
  }
  function candidates(px, f, fresh){
    const rg = range(px), feet = px * (112 / 120), ground = Math.round(Math.min(f.bottom - feet, rg.B)), L = rg.L, R = Math.max(rg.L, rg.R), out = [];
    const want = L + (R - L) * wantX(fresh), span = Math.max(1, R - L);
    const home = {left: Math.round(rtl() ? f.right + GAP : f.left - GAP - px), top: ground, kind: "home"};
    home.score = Math.abs(home.left - want) / span * 220 - 12;
    out.push(home);
    for (let x = L; x <= R; x += px * 0.5) out.push({left: Math.round(x), top: ground, kind: "ground", score: Math.abs(x - want) / span * 220});
    // the gap between the side menu and the page, if it fits there: the spot right in its middle
    try {
      const g = geometry(), v = document.getElementById("view"), e = vext || measureArt() || DEF_ART;
      if (g.sideNav && v && g.rtl) {
        // mirrored: the gap between the page's right edge and the menu
        const vr = v.getBoundingClientRect().right, artW = px * (e.r - e.l), mid = (vr + g.sideR) / 2;
        if (g.sideR - vr >= artW * 0.85) {
          const x = Math.min(Math.floor(R) + 8, Math.round(mid - px * bodyMid(cur)));
          for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === "ground" && out[i].left + px * e.r > vr + 2) out.splice(i, 1);
          if (x >= L && x <= R + 8.5) out.push({left: x, top: ground, kind: "ground", gap: true, score: -1000});
        }
      } else if (g.sideNav && v) {
        const vl = v.getBoundingClientRect().left, artW = px * (e.r - e.l), mid = (g.side + vl) / 2;
        // (a gap a few pixels narrower than the drawing still holds it, centred: it used to be squeezed against the menu instead)
        if (vl - g.side >= artW * 0.85) {
          // (centred on its body even when its whole drawing, with its shadow and the room kept for its sway, is a little wider than
          // the gap: it may then reach a few pixels past the menu's edge, rather than being pushed off-centre toward the page)
          const x = Math.max(Math.ceil(L) - 8, Math.round(mid - px * bodyMid(cur)));
          // any other spot in the gap, or half in it and half over the page's edge, gives way to the middle one
          for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === "ground" && out[i].left + px * e.l < vl - 2) out.splice(i, 1);
          // its default home on every page: it's only passed over when something there is in the way
          if (x >= L - 8.5 && x <= R) out.push({left: x, top: ground, kind: "ground", gap: true, score: -1000});
        }
      }
    } catch (err) {}
    const lowT = lowTop(rg);
    for (let y = f.top - px - 10, k = 1; y >= Math.max(40, rg.T, lowT); y -= px * 0.7, k++) out.push({left: Math.round(rtl() ? L + 2 : R - 2), top: Math.round(y), kind: "side", score: 240 + k * 16});
    const float = cur && cur.pose === "float";
    for (let y = Math.min(winH() - px - 16, rg.B), ky = 0; y >= Math.max(30, rg.T, lowT); y -= px * 0.8, ky++) for (let x = R - 2, kx = 0; x >= L; x -= px * 0.8, kx++) out.push({left: Math.round(x), top: Math.round(y), kind: "open", score: 320 + kx * 5 + ky * (float ? 5 : 12)});
    return out;
  }
  // Where the middle of its body is across its box (0.5 is the middle), without its accessories or the room kept around it: in the
  // gap beside the side menu it's the body that's centred, so a pencil or a cape sticking out to one side doesn't push it over.
  // (A theme's companion is a stand-in picture until its pack loads: nothing is measured or kept from that, see packComps)
  const BODY_MID = {};
  function bodyMid(c){
    if (!c) return 0.5;
    let m = BODY_MID[c.id];
    if (m === undefined) {
      m = 0.5;
      try {
        const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-999px;top:0;width:120px;height:120px;visibility:hidden;pointer-events:none";
        host.innerHTML = rigSvg(c, {}).replace(/<g class="cp-zs">[\s\S]*?<\/g>/, ""); document.body.appendChild(host);
        let l = 1e9, r = -1e9;
        host.querySelectorAll(".cp-p").forEach(g => { try { const b = g.getBBox(); if (b.width && b.height) { l = Math.min(l, b.x); r = Math.max(r, b.x + b.width); } } catch (e) {} });
        host.remove();
        if (r > l) m = Math.max(0.3, Math.min(0.7, (l + r) / 2 / VB));
      } catch (e) {}
      if (!c.stub) BODY_MID[c.id] = m;
    }
    return m;
  }
  // Round seats (the Companion tab's ring, the phone dock) centre the whole drawing, so a companion
  // that stands low in its picture is lifted until it sits level with the rest
  const SEAT_LIFT = {};
  function seatLift(c, px){
    if (!c) return 0;
    let u = SEAT_LIFT[c.id];
    if (u === undefined) {
      u = 0;
      try {
        const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-999px;top:0;width:120px;height:120px;visibility:hidden;pointer-events:none";
        host.innerHTML = rigSvg(c, {}).replace(/<g class="cp-zs">[\s\S]*?<\/g>/, ""); document.body.appendChild(host);
        let top = 1e9, bot = -1e9;
        host.querySelectorAll(".cp-p").forEach(g => { try { const b = g.getBBox(); if (b.width && b.height) { top = Math.min(top, b.y); bot = Math.max(bot, b.y + b.height); } } catch (e) {} });
        host.remove();
        if (bot > top) u = Math.max(0, Math.min(18, (top + bot) / 2 - 62));
      } catch (e) {}
      if (!c.stub) SEAT_LIFT[c.id] = u;
    }
    return Math.round(u / VB * px);
  }
  // In the Companion tab's circle it sits a little low, which leaves room for a hat: always by a touch, and by more when something on
  // its head reaches up, as far as centres the two together (never past what still looks right without one)
  const SEAT_DROP = {};
  function seatDrop(c, px, worn){
    if (!c) return 0;
    const on = (worn || wearOf(c)).filter(id => slotOf(id) === "head"), key = c.id + "|" + on.join();
    let u = SEAT_DROP[key];
    if (u === undefined) {
      u = 3;
      try {
        const box = w => { const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-999px;top:0;width:120px;height:120px;visibility:hidden;pointer-events:none";
          host.innerHTML = rigSvg(c, w ? {wear: w} : {}).replace(/<g class="cp-zs">[\s\S]*?<\/g>/, ""); document.body.appendChild(host);
          const g = host.querySelector(".cp-rig") || host.firstElementChild, b = g.getBoundingClientRect(), h = host.getBoundingClientRect(); host.remove(); return {t: (b.top - h.top) / h.height * VB, b: (b.bottom - h.top) / h.height * VB}; };
        if (on.length) { const bare = box([]), hat = box(on); u = Math.max(3, Math.min(9, (bare.t - hat.t) / 2)); }
      } catch (e) {}
      if (!c.stub) SEAT_DROP[key] = u;
    }
    return Math.round(u / VB * px);
  }
  let spotKind = "", spotSig = "", atGap = false, reGap = false;
  // where it may be carried and dropped: on screen, with clear room beside the side menu (lifted and swaying, it reaches a
  // little wider than when it stands)
  function dropRange(px, fresh){
    const rg = range(px, fresh), g = geometry(), m = Math.round(px * 0.12) + 4;
    if (g.side) rg.L += m;
    if (g.sideR !== Infinity) rg.R -= m;
    // with a gap between the side menu and the page wide enough for it, its own spot there (candidates()) is as far as it goes
    try {
      const v = g.sideNav && document.getElementById("view"), e = vext || measureArt() || DEF_ART;
      if (v) {
        const vr = v.getBoundingClientRect(), artW = px * (e.r - e.l);
        if (!g.rtl && vr.left - g.side >= artW * 0.85) rg.L = Math.min(Math.max(rg.L, rg.R), Math.max(range(px).L - 8, Math.round((g.side + vr.left) / 2 - px * bodyMid(cur))));
        if (g.rtl && g.sideR - vr.right >= artW * 0.85) rg.R = Math.max(Math.min(rg.L, rg.R), Math.min(range(px).R + 8, Math.round((vr.right + g.sideR) / 2 - px * bodyMid(cur))));
      }
    } catch (err) {}
    return rg;
  }
  // fresh: choose from scratch (a new page)
  function slotSpot(px){
    if (typeof ui === "undefined" || ui.tab !== "companion") return null;
    const el = document.querySelector(".cpt-face-slot"); if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 20) return null;
    px = Math.max(px, Math.round(Math.min(r.width, r.height) * 1.02));
    // (fx, fy: what rounding leaves over, given to its layer, so it's at the very same place in its circle wherever the page is scrolled to)
    const x = r.left + (r.width - px) / 2, y = r.top + (r.height - px) / 2 - seatLift(cur, px) + seatDrop(cur, px), left = Math.round(x), top = Math.round(y);
    return {left, top, kind: "slot", px, fx: x - left, fy: y - top};
  }
  // Phones (and short windows): its seat in the bottom tab bar
  function dockSpot(px){
    if (!docks() || (typeof ui !== "undefined" && ui.tab === "companion")) return null;
    const el = document.querySelector('nav.tabs .in [data-tab="companion"]'); if (!el) return null;
    const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return null;
    const seat = 56, cx = r.left + r.width / 2, seatTop = r.top - 16, sz = Math.round(seat * 0.86);
    return {left: Math.round(cx - sz / 2), top: Math.round(seatTop + (seat - sz) / 2 - seatLift(cur, sz)), kind: "dock", px: sz};
  }
  function choose1(fresh){
    const px = sizePx(cur), f = fabRect();
    { const sl = slotSpot(px); if (sl) return Object.assign({px}, sl, {fab: f}); }
    { const dk = dockSpot(px); if (dk) return Object.assign({px}, dk, {fab: f}); }
    // dropped or thrown there by the student: it stays on this page (kept on screen if the window changes). On another page it's
    // placed as usual from there: it stays put unless it would cover something.
    if (userHold) {
      if ((typeof ui !== "undefined" ? ui.tab : "") === userHold.tab && box && box.dataset.x) { const rg = dropRange(px); return {left: Math.round(Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, userHold.x))), top: Math.round(Math.min(Math.max(rg.T, rg.B), Math.max(rg.T, userHold.y))), kind: "ground", px, fab: f}; }
      userHold = null;
    }
    // Short desktop windows (200% zoom): the Add button sits in the header row there, so its corner at the bottom right stays
    // Mochi's home, the place it always stood beside that button, rather than wandering onto the page
    if (!phone() && window.matchMedia && matchMedia("(max-height:600px)").matches) { const rg = range(px); return {left: Math.round(Math.max(rg.L, rg.R)), top: Math.round(Math.max(rg.T, rg.B)), kind: "corner", px, fab: f}; }
    // Desktop, "Companion Stays Put": its default spot in the middle of the gap beside the side menu, level with the Add button,
    // where it stands without the setting too (it used to be squeezed into the bottom-left corner instead, a little left of and
    // below that spot); with no gap there, the bottom-left corner (the Companion page still seats it in its ring, above)
    if (staysPut()) { const gp = candidates(px, f, false).find(c => c.gap); if (gp) return Object.assign(gp, {kind: "corner", px, fab: f}); }
    if (staysPut()) { const rg = range(px); return {left: Math.round(rtl() ? Math.max(rg.L, rg.R) : rg.L), top: Math.round(Math.max(rg.T, rg.B)), kind: "corner", px, fab: f}; }
    if (spotKind === "slot") fresh = true;
    if (phone()) {
      const rg = range(px), feet = px * (112 / 120), left = Math.round(Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, rtl() ? (f.shown ? f.right + 4 : f.left) : f.shown ? f.left - 4 - px : f.right - px)));
      const top = Math.round(Math.min(Math.max(rg.T, rg.B), Math.max(rg.T, f.bottom - feet)));
      return {left, top, kind: "pin", px, fab: f};
    }
    const here = box && box.dataset.x ? {left: +box.dataset.x, top: +box.dataset.y} : null;
    RECTS = null;
    // it stays where it is while that spot is still clear, at its size on this page too (Courses draws it full size, the Board a
    // little smaller), so opening a page doesn't send it walking across the screen
    if (!fresh && here && spotKind) {
      // standing in the gap beside the side menu: its middle is worked out again for the companion drawn now. Another companion, or a
      // theme's real drawing in place of its stand-in, keeps the box where the last one stood, and its body isn't always the same
      // width or in the same place in its box, so it sat a few pixels to one side.
      // (a new companion tries the gap again too: the one before may have been too wide for it)
      if (atGap || reGap) { reGap = false; const c = candidates(px, f, false).find(c => c.gap); if (c && !spotCheck(c, px, f).hard) { atGap = true; return Object.assign(c, {kind: "ground", px, fab: f}); } }
      const b = spotCheck(here, px, f); if (!b.hard) return Object.assign(here, {kind: spotKind, px, fab: f});
      // a spot that's only just too tight on this page (the gap beside Courses' cards is a few pixels narrower than the Board's)
      // keeps it there a touch smaller, feet where they were, rather than sending it across the screen
      // (on a computer it never shrinks: it stays there at full size, since the spot is only a few pixels short)
      for (const k of [0.94, 0.88]) {
        const p2 = Math.round(px * k), c2 = {left: here.left, top: Math.round(here.top + (px - p2))};
        if (!spotCheck(c2, p2, f).hard) return phone() ? Object.assign(c2, {kind: spotKind, px: p2, fab: f}) : Object.assign(here, {kind: spotKind, px, fab: f});
      }
    }
    RECTS = null;
    // It stands level with the Add button, never higher up the page
    const list = candidates(px, f, fresh).filter(c => c.kind === "home" || c.kind === "ground").sort((a, b) => a.score - b.score);
    let best = null, tested = 0;
    for (const c of list) {
      if (best && c.score >= best.score) break;
      if (++tested > 60) break;
      if (here && !fresh && Math.hypot(c.left - here.left, c.top - here.top) < px) c.score -= 40;
      const b = spotCheck(c, px, f); if (b.hard) continue;
      if (b.surface) { if (c.kind !== "home" && c.kind !== "ground") continue; c.score += 45; }
      if (!best || c.score < best.score) best = c;
    }
    atGap = !!(best && best.gap);
    if (!best) { const h = list.find(c => c.kind === "home"), rg = range(px); best = h ? {left: Math.round(Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, h.left))), top: Math.round(Math.min(Math.max(rg.T, rg.B), Math.max(rg.T, h.top))), kind: "home"} : edgeSpot(px, f, list, here, fresh); }
    // No clear spot: it waits in its reserved place beside the Add button (the page keeps room below its last row for it) rather than on top of text or buttons
    if (best.kind === "edge" && best.over > 0) { const h = list.find(c => c.kind === "home"), rg = range(px); if (h) best = {left: Math.round(Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, h.left))), top: Math.round(Math.min(Math.max(rg.T, rg.B), Math.max(rg.T, h.top))), kind: "home"}; }
    return Object.assign(best, {px, fab: f});
  }
  function choose(fresh){
    shrink = 1;
    // On a computer it's always its full size, on every page: a busy page (Courses, Schedule) used to have it shrink to fit a
    // gap. On a phone it may shrink a little to find room. (clamp() still shrinks it in a window too small to hold it at all.)
    if (!phone()) return choose1(fresh);
    while (shrink > 0.55 && !feasible(range(sizePx(cur), true))) shrink = Math.round((shrink - 0.05) * 100) / 100;
    const fit = shrink;
    let s = choose1(fresh);
    const keepSize = typeof ui !== "undefined" && ui.tab === "courses";
    if (!keepSize && s.kind === "edge" && s.over > 0 && fit >= 1 && sizePx(cur) > 52) {
      shrink = 0.82;
      const t = choose1(fresh);
      if (t.kind !== "edge" || t.over < s.over * 0.6) s = t; else shrink = fit;
    }
    return s;
  }
  // The best fully-on-screen spot when no open spot exists
  function edgeSpot(px, f, list, here, fresh){
    const rg = range(px), ctl = controlRects();
    const e = vext || DEF_ART, S = safeRect(), g = geometry();
    const X0 = rg.L, X1 = Math.max(rg.L, rg.R), Y1 = Math.max(rg.T, rg.B), Y0 = Math.min(Y1, Math.max(rg.T, lowTop(rg)));
    const rects = rectsFor(Y0 + px * Math.min(0, e.t), Y1 + px * Math.max(1, e.b)).slice(0, 1800);
    const home = list.find(c => c.kind === "home") || {left: X1, top: Y1};
    const hx = Math.min(X1, Math.max(X0, home.left)), hy = Math.min(Y1, Math.max(Y0, home.top));
    const heavy = [];
    if (f.shown) heavy.push({left: f.left - 4, right: f.right + 4, top: f.top - 4, bottom: f.bottom + 4});
    if (g.nav && g.r && g.r.width) heavy.push(g.r);
    const step = Math.max(px * 0.5, Math.sqrt(Math.max(1, (X1 - X0) * (Y1 - Y0)) / 260));
    const xs = [], ys = [];
    for (let x = X0; x < X1; x += step) xs.push(x); xs.push(X1);
    for (let y = Y0; y < Y1; y += step) ys.push(y); ys.push(Y1);
    const hitA = (x, y, a, rs) => { let t = 0; for (const q of rs) { const ox = Math.min(a.r, q.right) - Math.max(a.l, q.left), oy = Math.min(a.b, q.bottom) - Math.max(a.t, q.top); if (ox > 0 && oy > 0) t += ox * oy; } return t; };
    let best = null;
    const test = (x, y, kind) => {
      x = Math.round(x); y = Math.round(y);
      const a = {l: x + px * e.l + 3, r: x + px * e.r - 3, t: y + px * e.t + 3, b: y + px * e.b - 3};
      const over = hitA(x, y, a, rects) + 6 * hitA(x, y, a, ctl) + 10 * hitA(x, y, a, heavy);
      const edge = Math.min(x - X0, X1 - x, y - Y0, Y1 - y);
      let score = over + Math.hypot(x - hx, y - hy) * 0.5 + Math.min(edge, 200) * 0.3;
      if (here && !fresh && Math.hypot(x - here.left, y - here.top) < px * 0.6) score -= 150;
      if (!best || score < best.score) best = {left: x, top: y, kind: "edge", score, over: Math.round(over), at: kind};
    };
    ys.forEach(y => xs.forEach(x => test(x, y, "grid")));
    test(hx, hy, "home"); test(X0, Y1, "corner"); test(X1, Y1, "corner"); test(X0, Y0, "corner"); test(X1, Y0, "corner");
    return best || {left: Math.round(hx), top: Math.round(hy), kind: "edge", score: 999, over: 0};
  }
  // Travel to a new spot in character, picked from a few fun styles
  let travelAnim = null;
  function puff(x, y, big){
    if (!front || still()) return;
    const d = document.createElement("span"); d.className = "cp-dust" + (big ? " big" : ""); const S = safeRect();
    x = Math.max(S.l + 23, Math.min(S.r - 23, x)); y = Math.max(S.t + 10, Math.min(S.b - 8, y));
    d.style.left = Math.round(x) + "px"; d.style.top = Math.round(y) + "px";
    front.appendChild(d); setTimeout(() => d.remove(), 700);
  }
  function lines(fromX, y, dir){
    if (!front || still()) return;
    const d = document.createElement("span"), S = safeRect(); d.className = "cp-speed";
    fromX = Math.max(S.l + 40 + 40, Math.min(S.r - 40 - 40, fromX)); y = Math.max(S.t + 16, Math.min(S.b - 16, y));
    d.style.left = Math.round(fromX) + "px"; d.style.top = Math.round(y) + "px";
    d.style.setProperty("--dir", dir); front.appendChild(d); setTimeout(() => d.remove(), 800);
  }
  // Its bubble goes along: measured once where it sets off and once where it ends up, then slid between the two for as long as the trip
  // takes. (It used to be measured and placed again on every frame, which laid the page out each time and made the companion stutter.)
  let bubbleAnim = null;
  function followBubble(){
    if (bubbleAnim) { const o = bubbleAnim; bubbleAnim = null; try { o.cancel(); } catch (e) {} }
    const b = front && front.querySelector(".cp-bubble.on"), trip = travelAnim || glideAnim || throwAnim; if (!b || !box) return;
    if (!trip || !b.animate) { placeBubble(b); return; }
    let left = 0, dur = 0; try { const t = trip.effect.getComputedTiming(); dur = +t.duration || 0; left = dur - (+trip.currentTime || 0); } catch (e) {}
    placeBubble(b, box.getBoundingClientRect()); const x0 = parseFloat(b.style.left) || 0, y0 = parseFloat(b.style.top) || 0;
    placeBubble(b); const dx = x0 - (parseFloat(b.style.left) || 0), dy = y0 - (parseFloat(b.style.top) || 0);
    if (left < 30 || Math.hypot(dx, dy) < 1) return;
    let easing = "ease-out"; if (left > dur - 40) try { easing = trip.effect.getTiming().easing || easing; } catch (e) {}
    bubbleAnim = b.animate([{transform: `translate(${f1(dx)}px,${f1(dy)}px)`}, {transform: "translate(0px,0px)"}], {duration: left, easing});
  }
  // Where it stands once its trip is over (mid-trip its drawn box is somewhere along the way)
  function restRect(){
    if (!travelAnim && !glideAnim && !throwAnim) return box.getBoundingClientRect();
    const fr = front.getBoundingClientRect(), z = zf(), left = fr.left + box.offsetLeft * z, top = fr.top + box.offsetTop * z, width = box.offsetWidth * z, height = box.offsetHeight * z;
    return {left, top, width, height, right: left + width, bottom: top + height};
  }
  // Every keyframe of a trip
  function fitFrames(frames, to, px){
    try {
      const S = safeRect(true), e = vext || measureArt() || DEF_ART, pad = Math.ceil(px * 0.04) + 2;
      const cx = to.left + px / 2, cy = to.top + px / 2;
      const corners = [[e.l, e.t], [e.r, e.t], [e.r, e.b], [e.l, e.b]].map(([a, b]) => [a * px - px / 2 - (a < 0.5 ? pad : -pad), b * px - px / 2 - (b < 0.5 ? pad : -pad)]);
      frames.forEach(fr => {
        const m = /^translate\(([-\d.]+)px,\s*([-\d.]+)px\)(.*)$/.exec(fr.transform || ""); if (!m || fr.offset === 1) return;
        let x = +m[1], y = +m[2];
        const ops = []; m[3].replace(/(rotate|scale)\(([^)]*)\)/g, (all, k, v) => { const n = v.split(",").map(t => parseFloat(t)); ops.push(k === "rotate" ? {a: n[0] * Math.PI / 180} : {sx: n[0], sy: n.length > 1 ? n[1] : n[0]}); return all; });
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        corners.forEach(([px0, py0]) => {
          let X = px0, Y = py0;
          for (let i = ops.length - 1; i >= 0; i--) { const o = ops[i]; if (o.a != null) { const c = Math.cos(o.a), sn = Math.sin(o.a), nx = X * c - Y * sn; Y = X * sn + Y * c; X = nx; } else { X *= o.sx; Y *= o.sy; } }
          minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
        });
        const L = cx + x + minX, R = cx + x + maxX, T = cy + y + minY, B = cy + y + maxY;
        if (L < S.l) x += S.l - L; else if (R > S.r) x -= R - S.r;
        if (T < S.t) y += S.t - T; else if (B > S.b) y -= B - S.b;
        fr.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${m[3]}`;
      });
    } catch (err) { console.warn("companion trip", err); }
  }
  function travel(from, to, px, force){
    if (!box || !from || still() || document.hidden) return;
    const dx = from.left - to.left, dy = from.top - to.top, d = Math.hypot(dx, dy);
    if (d < 6) return;
    if (travelAnim) try { travelAnim.cancel(); } catch (e) {}
    const float = cur.pose === "float", dir = to.left > from.left ? 1 : -1, feetY = to.top + px * (112 / 120);
    const frames = []; let dur, easing = "linear";
    const T = (t, x, y, extra) => frames.push({transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${extra || ""}`, offset: t});
    // Calm on its own: a short way it glides, further it takes a few low hops (or floats there); no leaps, spins, dashes or loops
    const style = force || (d < 150 ? "glide" : float ? "wave" : "hops");
    if (style === "dash") {
      dur = 900;
      T(0, dx, dy, " scale(1)"); T(0.14, dx + dir * 14, dy, ` scale(.86,1.12) rotate(${-dir * 6}deg)`);
      T(0.3, dx * 0.75, dy * 0.75, ` scale(1.35,.8) rotate(${dir * 4}deg)`); T(0.7, dx * 0.12, dy * 0.12, " scale(1.35,.8)");
      T(0.84, -dir * 10, 0, ` scale(.84,1.14) rotate(${-dir * 8}deg)`); T(0.93, dir * 3, 0, " scale(1.08,.93)"); T(1, 0, 0, " scale(1)");
      later(() => lines(from.left + px / 2, from.top + px * 0.45, dir), 200); later(() => lines(to.left + px / 2 - dir * px, to.top + px * 0.45, dir), 520);
      later(() => puff(to.left + px / 2, feetY, true), 760);
    } else if (style === "leap") {
      dur = Math.min(1350, 760 + d * 0.9); const h = Math.min(170, 80 + d * 0.2);
      T(0, dx, dy, " scale(1)"); T(0.12, dx, dy, " scale(1.12,.84)");
      for (let i = 1; i <= 8; i++) { const t = i / 8, x = dx * (1 - t), y = dy * (1 - t) - Math.sin(Math.PI * t) * h; T(0.12 + t * 0.7, x, y, ` rotate(${(dir * 360 * t).toFixed(0)}deg) scale(${t < 0.15 ? 0.94 : 1},${t < 0.15 ? 1.08 : 1})`); }
      T(0.9, 0, 0, " scale(1.16,.82)"); T(1, 0, 0, " scale(1)");
      later(() => puff(from.left + px / 2, from.top + px * (112 / 120)), dur * 0.12); later(() => puff(to.left + px / 2, feetY, true), dur * 0.84);
    } else if (style === "glide") {
      dur = Math.min(950, 590 + d * 1.35); easing = "cubic-bezier(.45,0,.25,1)";
      for (let i = 0; i <= 8; i++) { const t = i / 8; T(t, dx * (1 - t), dy * (1 - t) - Math.sin(Math.PI * t) * 6); }
    } else if (style === "hops") {
      const hops = Math.max(2, Math.min(5, Math.round(d / 150))), h = Math.min(26, 12 + d / hops * 0.08);
      dur = Math.min(1900, 560 + hops * 295);
      T(0, dx, dy, " scale(1)");
      for (let k = 0; k < hops; k++) {
        const a = k / hops, bT = (k + 1) / hops, mid = (a + bT) / 2;
        T(a + 0.02, dx * (1 - a), dy * (1 - a), " scale(1.04,.96)");
        T(mid, dx * (1 - mid), dy * (1 - mid) - h, ` rotate(${dir * 3}deg) scale(.98,1.03)`);
        T(Math.min(0.999, bT - 0.01), dx * (1 - bT), dy * (1 - bT), ` rotate(${-dir * 1}deg) scale(1.05,.95)`);
        const lx = to.left + px / 2 + dx * (1 - bT), ly = to.top + px * (112 / 120) + dy * (1 - bT);
        later(() => puff(lx, ly, k === hops - 1), dur * bT);
      }
      T(1, 0, 0, " scale(1)");
    } else if (style === "loop") {
      dur = Math.min(1500, 900 + d * 0.8); const r = Math.min(46, 26 + d * 0.08);
      for (let i = 0; i <= 16; i++) {
        const t = i / 16; let x = dx * (1 - t), y = dy * (1 - t) - Math.sin(Math.PI * t) * 40;
        if (t > 0.35 && t < 0.75) { const u = (t - 0.35) / 0.4, a = u * Math.PI * 2; x += dir * Math.sin(a) * r; y += -(1 - Math.cos(a)) * r; }
        T(t, x, y, ` rotate(${(t > 0.35 && t < 0.75 ? dir * ((t - 0.35) / 0.4) * 360 : dir * 8 * Math.sin(Math.PI * t)).toFixed(0)}deg)`);
      }
      easing = "ease-in-out";
      for (let i = 1; i < 4; i++) later(() => spawnFx("sparkle", 1), dur * i / 4);
    } else {
      dur = Math.min(1800, 1000 + d * 1);
      for (let i = 0; i <= 12; i++) { const t = i / 12; T(t, dx * (1 - t), dy * (1 - t) - Math.sin(Math.PI * t) * 22 + Math.sin(t * Math.PI * 2) * 5, ` rotate(${(Math.sin(t * Math.PI * 2) * dir * 4).toFixed(0)}deg)`); }
      easing = "ease-in-out";
    }
    fitFrames(frames, to, px);
    // on its way it flies above everything; it settles under the page's bars (cp-under) only once seated in its circle
    if (front) front.classList.remove("cp-under");
    const me = travelAnim = box.animate(frames, {duration: dur, easing}), flyer = box;
    flyer.classList.add("cp-fly");
    box.dataset.travel = style;
    motionWatch(dur);
    busyUntil = Math.max(busyUntil, performance.now() + dur + 200);
    followBubble();
    me.onfinish = me.oncancel = () => {
      if (travelAnim !== me) { flyDone(flyer, me); return; }
      travelAnim = null; flyDone(flyer, me); if (!box) return;   // put away while it was still on its way
      delete box.dataset.travel; clamp("anim-end");
      if (front) front.classList.toggle("cp-under", spotKind === "slot");
      const b = front && front.querySelector(".cp-bubble.on"); if (b) placeBubble(b);
      if (act && mood === "idle" && !still()) { act.mouth("smile"); later(() => act && mood === "idle" && act.mouth("neutral"), 900); const r = box.getBoundingClientRect(); glanceAt(r.left + (dir > 0 ? -220 : r.width + 220), r.top + r.height * 0.4, 900); }
    };
  }
  // Phones: while a sheet is open or the keyboard is up, the companion stays exactly where it is, whatever circle it is in
  let fullH = 0, fullW = 0, fullLayoutH = 0;
  function dockFrozen(){
    if (!phone() || !box || !box.dataset.x) return false;
    if (winW() !== fullW) { fullW = winW(); fullH = 0; fullLayoutH = 0; }
    const h = Math.max(winH(), (window.visualViewport && visualViewport.height) || 0);
    if (h > fullH) fullH = h;
    if (winH() > fullLayoutH) fullLayoutH = winH();
    // the whole page got shorter (the Android app's keyboard resizes the page, and the tab bar rides up above it):
    // where it stood is now under the keyboard or off the screen, so it moves with the tab bar instead of staying put
    // (on the Companion tab its circle has its own keyboard animation, so there it stays put)
    if (winH() < fullLayoutH - 100 && spotKind !== "slot") return false;
    // a sheet is open, or one just closed and the keyboard is still sliding away
    // or the keyboard is up (typing on the whiteboard or in a note)
    const vv = window.visualViewport;
    if (vv && vv.height < fullH - 100) return true;
    return !!document.querySelector("dialog[open]") || (performance.now() - dlgShut < 800 && h < fullH - 100);
  }
  let dlgShut = -1e9;
  function place(fresh){
    if (!box || !cur) return;
    if (press) return;
    if (dockFrozen()) return;
    // a sheet open over the page (the Style Shop, Settings): it stays where it stood, behind the sheet's dimmed backdrop like the
    // page, rather than finding its spot "covered" by the sheet and walking to one beside it (half behind the sheet's edge)
    if (!phone() && box.dataset.x && document.querySelector("dialog[open]")) return;
    const s = choose(!!fresh);
    const prevKind = box.dataset.spot || "";
    const still1 = prevKind === s.kind && ((phone() && (s.kind === "pin" || s.kind === "dock")) || s.kind === "slot") && !travelAnim && !glideAnim;
    home = s.kind === "home" || !box.dataset.x ? "fab" : s.kind;
    spotKind = s.kind;
    document.body.classList.toggle("cp-docked", s.kind === "dock");
    box.hidden = false;
    // room under the page's last row, so it can scroll clear of the companion (on .wrap, which uses it, and only when it changes: set on
    // <html>, it restyled the whole page at every step the companion took)
    { const w = document.querySelector(".wrap"), pad = s.kind !== "slot" && s.kind !== "dock" && s.top > winH() * 0.45 ? Math.round(winH() - s.top + 16) + "px" : "0px"; if (w && w.style.getPropertyValue("--cp-pad") !== pad) w.style.setProperty("--cp-pad", pad); }
    document.body.classList.toggle("cp-on", true);
    if (box.parentNode !== front) front.appendChild(box);
    box.classList.toggle("cp-h-fab", s.kind === "home");
    const sig = [s.left, s.top, s.px].join(",");
    front.classList.toggle("cp-under", s.kind === "slot" && !travelAnim);
    anchorFront(s.kind === "slot", s.fx, s.fy);
    if (still1) {
      box.style.cssText = `left:${s.left}px;top:${s.top}px;width:${s.px}px;height:${s.px}px`;
      box.dataset.x = s.left; box.dataset.y = s.top; box.dataset.px = s.px; box.dataset.spot = s.kind; homeSig = sig;
      if (s.kind === "pin" || s.kind === "dock") { clamp("place"); fitHitSoon(); }
      return;
    }
    if (sig === homeSig) {
      if (fresh && !still() && !document.hidden && !travelAnim && cur.pose !== "float") { box.animate([{transform: "translateY(0)"}, {transform: "translateY(-12px)", offset: 0.4}, {transform: "translateY(0) scale(1.05,.94)", offset: 0.8}, {transform: "translateY(0)"}], {duration: 420, easing: "ease-out"}); motionWatch(420); }
      else if (fresh && !still() && !document.hidden && !travelAnim) { box.animate([{transform: "translateY(0)"}, {transform: "translateY(-8px)"}, {transform: "translateY(0)"}], {duration: 700, easing: "ease-in-out"}); motionWatch(700); }
      clamp("place"); fitHitSoon();
      return;
    }
    const moving = !!(travelAnim || glideAnim), oldPx = +box.dataset.px || s.px;
    const dc = box.dataset.x && moving ? drawnCentre() : null;
    const from = box.dataset.x ? (dc ? {left: dc.x - s.px / 2, top: dc.y - s.px / 2} : {left: +box.dataset.x, top: +box.dataset.y}) : null;
    const was = box.dataset.x ? {x: +box.dataset.x + oldPx / 2, y: +box.dataset.y + oldPx / 2} : null;
    box.style.cssText = `left:${s.left}px;top:${s.top}px;width:${s.px}px;height:${s.px}px`;
    box.dataset.x = s.left; box.dataset.y = s.top; box.dataset.px = s.px; box.dataset.spot = s.kind;
    if (from && homeSig) {
      if (Math.abs(oldPx - s.px) > 1) { const c = dc || was; stopTravel(); glideBy(c.x - (s.left + s.px / 2), c.y - (s.top + s.px / 2), oldPx / s.px, true, prevKind === "slot"); }
      else if (Math.hypot(from.left - s.left, from.top - s.top) >= 6 && !still() && !document.hidden) travel(from, s, s.px);
      else if (Math.hypot(from.left - s.left, from.top - s.top) >= 0.5) { stopTravel(); glideBy(from.left - s.left, from.top - s.top, 0, true); }
    }
    homeSig = sig;
    clamp("place"); fitHitSoon();
    duck();
  }
  let placeT = 0;
  let placeFresh = false;
  let recheckT = [];
  let placeNow = false;
  const placeSoon = (ms, fresh) => {
    if (fresh) placeFresh = true;
    // A placement asked for at once (a tab change) is never pushed back by a later, slower request
    if (placeNow) return;
    clearTimeout(placeT); placeNow = ms === 0;
    placeT = setTimeout(() => {
      placeNow = false;
      passCacheReset(); const f = placeFresh; placeFresh = false; place(f);
      // a fresh choice is made again once the page has settled (the first one can come before the page is laid out, when the gap
      // beside the side menu isn't measurable yet); a spot the student dropped it in is kept (choose1, userHold)
      if (f) { recheckT.forEach(clearTimeout); recheckT = [900, 2200].map(t => setTimeout(() => { if (!travelAnim && !press && !throwAnim) { passCacheReset(); place(true); } }, t)); }
    }, ms == null ? 250 : ms);
  };
  // In its ring on the Companion page its layer is pinned to the page
  function anchorFront(on, fx, fy){
    if (!front) return;
    if (on) { // (measured first, then set all at once: reading between the changes laid the page out again each time)
      const de = document.documentElement, l = scrollX + (fx || 0), t = scrollY + (fy || 0), w = de.clientWidth, h = de.clientHeight;
      front.style.position = "absolute"; front.style.inset = "auto"; front.style.left = l + "px"; front.style.top = t + "px"; front.style.width = w + "px"; front.style.height = h + "px"; }
    else if (front.style.position) ["position", "inset", "left", "top", "width", "height"].forEach(k => front.style.removeProperty(k));
  }
  // Content scrolling under it
  let slotRaf = 0, scrollT = 0;
  addEventListener("scroll", e => {
    // A list scrolling inside a sheet (like the Style Shop) moves nothing under the companion
    const t = e && e.target; if (t && t.nodeType === 1 && t.closest && t.closest("dialog")) return;
    if (spotKind === "slot" && box && !slotRaf) slotRaf = requestAnimationFrame(() => {
      slotRaf = 0;
      if (travelAnim || glideAnim || !front) return;
      const s = slotSpot(+box.dataset.px || sizePx(cur)); if (!s) return;
      // It's pinned to the page, so it scrolls with its circle by itself and isn't touched: placing it again at every step made it
      // shift about in there (an iPhone scrolls ahead of what the page can measure). Only a circle that moved on the page takes it along
      const f = front.getBoundingClientRect(), dx = s.left + s.fx - f.left - (parseFloat(box.style.left) || 0), dy = s.top + s.fy - f.top - (parseFloat(box.style.top) || 0);
      if (front.style.position !== "absolute" || Math.hypot(dx, dy) > 1.5) { anchorFront(true, s.fx, s.fy); box.style.left = s.left + "px"; box.style.top = s.top + "px"; }
      box.dataset.x = s.left; box.dataset.y = s.top; homeSig = [s.left, s.top, s.px].join(",");
    });
    // The safety checks wait until scrolling stops, so they never cost a frame mid-scroll
    clearTimeout(scrollT); scrollT = setTimeout(() => { placeSoon(200); guardSoon("scroll", 0); }, 160);
  }, {passive: true, capture: true});
  // A toast that overlaps it: it takes the smallest way out of the toast's way: a short step left or right (on screen, and clear
  // of the Add Task button and the tab bar or sidebar), or a hop straight up over it. A sideways step is never longer than about
  // one and a half of its own widths, so it never crosses the screen (it used to slide right across a wide toast to the far side).
  // When the toast goes it glides back to its own spot.
  function duck(){
    if (!box) return;
    const t = document.getElementById("toast"), on = !!(t && t.classList.contains("show"));
    let hit = false, dx = 0, lift = 0;
    // (measured where it stands, without the step: the step itself would make it stop overlapping)
    if (on) {
      // where it rests: its place in its layer, without the step (mid-step, its drawn box is somewhere along the way)
      const a = t.getBoundingClientRect(), fr = front.getBoundingClientRect(), z0 = zf(), l0 = fr.left + box.offsetLeft * z0, t0 = fr.top + box.offsetTop * z0;
      const b = {left: l0, right: l0 + box.offsetWidth * z0, top: t0, bottom: t0 + box.offsetHeight * z0};
      hit = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      if (hit) {
        // never onto the Add Task button or the tab bar (the sidebar on a computer)
        const W = document.documentElement.clientWidth || winW(), rect = el => el && el.getClientRects().length ? el.getBoundingClientRect() : null;
        const walls = [rect(document.getElementById("fab")), rect(document.querySelector("nav.tabs"))].filter(r => r && r.width && r.height);
        const clear = d => b.left + d >= 6 && b.right + d <= W - 6 && !walls.some(r => b.left + d < r.right && b.right + d > r.left && b.top < r.bottom && b.bottom > r.top);
        const cap = Math.max(120, (b.right - b.left) * 1.5);
        const side = [Math.ceil(a.right - b.left + 10), -Math.ceil(b.right - a.left + 10)].filter(d => Math.abs(d) <= cap && clear(d));
        const up = Math.ceil(b.bottom - a.top + 8), upOk = b.top - up >= 6;
        const best = side.sort((x, y) => Math.abs(x) - Math.abs(y))[0];
        if (best != null && (!upOk || Math.abs(best) <= up)) dx = best; else lift = up;
      }
    }
    // (the companion's layer can be zoomed, so the step is set in its own pixels)
    const z = zf();
    if (hit) { box.style.setProperty("--cp-dx", (dx / z).toFixed(1) + "px"); box.style.setProperty("--cp-lift", (-lift / z).toFixed(1) + "px"); box.dataset.dx = String(dx); box.dataset.lift = String(lift); }
    // when the toast goes it glides back to its own spot (the step is undone; its place never changed)
    if (!hit && box.classList.contains("cp-duck")) { box.classList.remove("cp-duck"); box.dataset.dx = "0"; box.dataset.lift = "0"; return; }
    box.classList.toggle("cp-duck", hit);
    // when it's moved to a new place (it finds its own spot clear of a toast too), the step is worked out again from there
    if (box !== duckSeen) { duckSeen = box; let at = ""; new MutationObserver(() => { const k = box && box.style.left + "," + box.style.top; if (k !== at) { at = k; requestAnimationFrame(duck); } }).observe(box, {attributes: true, attributeFilter: ["style"]}); }
  }
  let duckSeen = null;
  { const t = document.getElementById("toast"); if (t) new MutationObserver(() => requestAnimationFrame(duck)).observe(t, {attributes: true, attributeFilter: ["class", "style"], childList: true, subtree: true, characterData: true}); }
  { const f = document.getElementById("fab"); if (f) new MutationObserver(() => placeSoon(60)).observe(f, {attributes: true, attributeFilter: ["class", "style", "hidden"]}); }

  function spawnFx(kind, n){
    if (!box || box.hidden || document.hidden) return;
    const fx = box.querySelector(".cp-fx"); if (!fx) return;
    const px = box.offsetWidth || 72, k = px / VB, top = pt(cur.anchors.top) ? cur.anchors.top : [60, 24];
    const art = {
      heart: `<svg viewBox="0 0 20 18"><path d="M10 16.5C4 12.4 1.5 9.2 1.5 5.9A4.2 4.2 0 0 1 10 3.6A4.2 4.2 0 0 1 18.5 5.9C18.5 9.2 16 12.4 10 16.5Z" fill="#FF7A9C" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M5.4 5.6q1-1.6 2.6-1.2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
      sparkle: `<svg viewBox="0 0 20 20"><path d="M10 1.5L12 8L18.5 10L12 12L10 18.5L8 12L1.5 10L8 8Z" fill="#FFD35A" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
      z: `<svg viewBox="0 0 20 20"><text x="10" y="16" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="16" fill="#8C87A8" stroke="#fff" stroke-width="3" paint-order="stroke">z</text></svg>`,
      bang: `<svg viewBox="0 0 20 20"><path d="M10 2.5v9" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M10 2.5v9" stroke="#FFD35A" stroke-width="2.6" stroke-linecap="round"/><circle cx="10" cy="16.2" r="2.4" fill="#FFD35A" stroke="${INK}" stroke-width="1.4"/></svg>`
    };
    const small = px < 70;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "cp-pt" + (still() ? " cp-pt-still" : "");
      // Hearts and sparkles: a clear size, starting either side of the head (alternating) and drifting up and outward, so they
      // never pass behind the speech bubble above it; each keeps one gentle tilt the whole way (no wobble)
      const pop = kind === "heart" || kind === "sparkle";
      const size = (kind === "z" ? 13 : pop ? rand(16, 19) : rand(11, 16)) * (small ? 0.8 : 1);
      const sd = i % 2 ? 1 : -1, cx = top[0] * k;
      const x = kind === "z" ? (cur.eyes.rx + 14) * k : kind === "bang" ? (cur.eyes.rx + 10) * k : pop ? cx + sd * px * rand(0.3, 0.44) : top[0] * k + rand(-px * 0.36, px * 0.36);
      const y = kind === "z" || kind === "bang" ? (cur.eyes.y - 18) * k : pop ? top[1] * k + rand(4, 16) : top[1] * k + rand(-4, 14);
      const dx = kind === "bang" ? 0 : pop ? sd * rand(10, 18) : rand(-14, 14), r = kind === "bang" ? 0 : pop ? sd * rand(4, 10) : rand(-20, 20);
      s.className += pop ? " cp-pt-pop" : "";
      s.style.cssText = `left:${f1(x - size / 2)}px;top:${f1(y - size / 2)}px;width:${f1(size)}px;height:${f1(size)}px;--dx:${f1(dx)}px;--r:${f1(r)}deg;animation-delay:${Math.round(i * (pop ? 170 : 200))}ms`;
      s.innerHTML = art[kind] || art.sparkle;
      fx.appendChild(s);
      const kill = () => s.remove();
      // only its own float ends it (the page-wide fade-in for new things, 99-smooth, used to end it after a fifth of a second)
      s.addEventListener("animationend", e => { if (e.target === s && /^cp(Up|Float|Fade)$/.test(e.animationName)) kill(); });
      setTimeout(kill, 3600 + i * 200);
    }
  }

  /* Speech bubble */
  let bubbleT = 0, bubbleIdea = null, bubbleAsk = false, askFlow = false; // askFlow: the bubble is Ask's (its box, the thinking dots or the answer)
  const order = {};
  /* One shared guard so the companion never says the same line twice in a row */
  function speechGuard(store){
    const KEY = "studyboard:comp:lastline";
    const norm = t => String(t == null ? "" : t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    let st = {all: "", cats: {}};
    try { const v = JSON.parse(store.getItem(KEY) || "null"); if (v && typeof v === "object") st = {all: String(v.all || ""), cats: v.cats && typeof v.cats === "object" ? v.cats : {}}; } catch (e) {}
    const save = () => { try { const k = Object.keys(st.cats); if (k.length > 60) k.slice(0, k.length - 60).forEach(x => delete st.cats[x]); store.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    const ok = (text, cat) => { const n = norm(text); return !!n && n !== st.all && !(cat && n === st.cats[cat]); };
    const note = (text, cat) => { const n = norm(text); if (!n) return; st.all = n; if (cat) { delete st.cats[cat]; st.cats[cat] = n; } save(); };
    const choose = (list, cat, rnd) => { const c = (list || []).filter(t => ok(t, cat)); return c.length ? c[Math.floor((rnd || Math.random)() * c.length)] : ""; };
    return {norm, ok, note, choose, last: () => st.all, reset: () => { st = {all: "", cats: {}}; save(); }};
  }
  const SPEECH = speechGuard((() => { try { return localStorage; } catch (e) { return {getItem: () => null, setItem: () => {}}; } })());
  const pickedCat = {};
  // Walks the pool in a shuffled order (every line once before any repeats)
  function pickFrom(key, list){
    if (!list || !list.length) return "";
    for (let n = 0; n < list.length + 1; n++) {
      let o = order[key];
      if (!o || !o.q.length) { const q = list.map((_, i) => i).sort(() => Math.random() - 0.5); if (o && q.length > 1 && q[0] === o.last) q.push(q.shift()); o = order[key] = {q, last: o ? o.last : -1}; }
      const i = o.q.shift(); o.last = i;
      if (SPEECH.ok(list[i], key)) { pickedCat[SPEECH.norm(list[i])] = key; return list[i]; }
    }
    return "";
  }
  const ownLines = kind => cur && Array.isArray(cur.lines[kind]) && cur.lines[kind].length ? cur.lines[kind] : GENERIC[kind] || GENERIC.tap;
  const bubbleOpen = () => !!(front && front.querySelector(".cp-bubble.on"));
  function hideBubble(){ clearTimeout(bubbleT); bubbleIdea = null; bubbleAsk = false; askFlow = false; if (front) { const b = front.querySelector(".cp-bubble"); if (b) b.classList.remove("on", "has-idea", "asking", "cp-think"); } guardSoon("bubble", 300);
    // still waiting on the AI (a tap said something over the dots): the dots come back
    try { if (thinkWant) aiThinkingAgain(); } catch (e) {} }
  /* A line said on its own (the daily hello: say with ambient) gives way: a toast coming up hides it (the bubble sits where the
     toast goes, by the bottom bar), and so does the student scrolling, so it never stays over a notice or what they're reading.
     While a toast is up, the hello waits for it to go. */
  const toastUp = () => { try { return typeof TOAST_EL !== "undefined" && TOAST_EL.isConnected && TOAST_EL.classList.contains("show"); } catch (e) { return false; } };
  const plainBubble = () => { const b = front && front.querySelector(".cp-bubble.on.cp-ambient"); return !!b && !bubbleIdea && !bubbleAsk && !b.classList.contains("asking") && !b.classList.contains("cp-think") && !b.classList.contains("has-idea"); };
  document.addEventListener("sb-toast", () => { if (plainBubble()) hideBubble(); });
  ["wheel", "touchmove"].forEach(ev => document.addEventListener(ev, () => { if (plainBubble()) hideBubble(); }, {passive: true, capture: true}));
  let bRects = null, bRectsAt = 0;
  const bubbleRects = () => { const n = performance.now(); if (!bRects || n - bRectsAt > 700) { try { bRects = contentRects({t: 0, b: winH()}); } catch (e) { bRects = []; } bRectsAt = n; } return bRects; };
  // Where the bubble goes
  function placeBubble(b, at){
    const r = at || restRect(), g = geometry(), S = safeRect(), cx = r.left + r.width / 2;
    let PL = 4, PR = 14, PT = 14, PB = 8;
    const maxW = Math.max(120, Math.min(phone() ? 300 : 280, Math.min(S.r, g.sideR - MARGIN) - PR - Math.max(S.l, g.side + MARGIN) - PL - 8));
    if (b.dataset.mw !== String(maxW)) { b.style.maxWidth = maxW + "px"; b.dataset.mw = maxW; }
    b.style.width = ""; b.style.left = "0px";
    const w = b.offsetWidth + 1; b.style.width = w + "px";
    const maxH = Math.max(60, Math.floor(S.b - S.t - PT - PB - 16)), mh = b.classList.contains("long") ? Math.min(maxH, Math.round(Math.min(winH() * 0.46, 340))) : maxH;
    if (b.dataset.mh !== String(mh)) { b.style.maxHeight = mh + "px"; b.dataset.mh = mh; }
    b.style.overflowY = b.scrollHeight > mh + 1 ? "auto" : "";
    const h = b.offsetHeight;
    const tx = Math.ceil(h / 2 * 0.06), ty = Math.ceil(w / 2 * 0.06); PL += tx; PR += tx; PT += ty; PB += ty;
    const lo = Math.max(S.l, g.side + MARGIN) + PL, hi = Math.min(S.r, g.sideR - MARGIN) - PR;
    const left = Math.max(lo, Math.min(hi - w, cx - w / 2));
    const minT = S.t + PT, maxT = S.b - PB - h;
    let top = r.top + r.height * 0.06 - h;
    const topB = r.bottom + 4;
    const aboveFits = top >= minT, belowFits = topB <= maxT;
    const cover = t => { let a = 0; const x1 = left, x2 = left + w, y2 = t + h; for (const q of bubbleRects()) { const ox = Math.min(x2, q.right) - Math.max(x1, q.left), oy = Math.min(y2, q.bottom) - Math.max(t, q.top); if (ox > 0 && oy > 0) a += ox * oy; } return a; };
    let below = false;
    if (aboveFits && belowFits) below = topB > r.bottom - h * 0.5 && cover(topB) + 400 < cover(top);
    else if (!aboveFits && belowFits) below = true;
    else if (!aboveFits && !belowFits) below = (S.b - r.bottom) > (r.top - S.t);
    if (below) top = topB;
    top = Math.max(minT, Math.min(maxT, top));
    b.classList.toggle("below", below);
    b.style.left = Math.round(left) + "px"; b.style.top = Math.round(top) + "px";
    b.style.setProperty("--tx", Math.round(Math.max(16, Math.min(w - 16, r.left + r.width / 2 - left))) + "px");
  }
  /* Using the student's name */
  function userName(){
    const clean = v => String(v || "").replace(/[^\p{L}\p{M}'\- ]/gu, "").trim().split(/\s+/)[0].slice(0, 20);
    try {
      const md = (typeof sbUser !== "undefined" && sbUser && sbUser.user_metadata) || {};
      const n = clean(md.first_name || md.given_name || md.full_name || md.name);
      if (n) return n;
      if (typeof sbUser !== "undefined" && sbUser) { const g = clean(localStorage.getItem("sb:grpName:" + sbUser.id)); return g; }
      return clean(localStorage.getItem("studyboard:comp:uname"));
    } catch (e) { return ""; }
  }
  // Now and then
  let nameGap = 3;
  function withName(text, opts){
    if (opts.name === false || opts.long || opts.idea || opts.ask || text.length > 70) return text;
    const n = userName(); if (!n || text.toLowerCase().includes(n.toLowerCase())) return text;
    if (--nameGap > 0 || Math.random() > 0.3) return text;
    const m = /^(.*?)([.!?\u2026]+)?$/.exec(text.trim()); if (!m || !m[1]) return text;
    nameGap = 5;
    return `${m[1].replace(/[,;:]$/, "")}, ${n}${m[2] || "."}`;
  }
  // The first time it's out each local day (or right after signing in), it says hello by name
  const HELLO_KEY = "studyboard:comp:helloDay";
  /* The daily hello: "Happy Monday, Sam!" (a few ways for each day of the week), and on a holiday its own greeting instead
     ("Merry Christmas, Sam!"), said once: a holiday that lasts several days is greeted on its first day only. Holidays: fixed dates, Easter and the moving ones by year (2026 to 2030); July 4th and Thanksgiving
     by the home country (SBSCHOOL.country(): the United States or Canada), the rest for everyone. Without a name, the same
     lines without it. hello(iso) gives the lines for a date (for tests and previews). */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const DAY_LINES = {
    0: ["Happy Sunday, {n}! A calm day to get ready for the week.", "Happy Sunday, {n}! Rest counts too."],
    1: ["Happy Monday, {n}! Fresh week, fresh start.", "Happy Monday, {n}! Let's ease into the week together."],
    2: ["Happy Tuesday, {n}! Monday's done. We've got this.", "Happy Tuesday, {n}! Let's keep it rolling."],
    3: ["Happy Wednesday, {n}! Halfway through the week!", "Happy hump day, {n}!"],
    4: ["Happy Thursday, {n}! The weekend's in sight.", "Happy Thursday, {n}! Almost there."],
    5: ["Happy Friday, {n}! You made it!", "Happy Friday, {n}! Weekend's nearly here."],
    6: ["Happy Saturday, {n}! Something light today?", "Happy Saturday, {n}! A little study, a lot of rest."]
  };
  const DAY_ANY = ["Happy {d}, {n}!", "Hey {n}, happy {d}!", "Happy {d}, {n}! Glad you're here.", "Happy {d}, {n}! Let's make it a good one."];
  // moving holidays by year (01-holiday-themes.js)
  const MOVING = HOLIDAY_MOVING;
  const HOL_LINES = {
    newyear: ["Happy New Year, {n}!", "Happy New Year, {n}! Here's to a great one.", "Happy New Year, {n}! New year, fresh pages."],
    nye: ["Happy New Year's Eve, {n}!", "Happy New Year's Eve, {n}! Almost a fresh start.", "Happy New Year's Eve, {n}! Last day of the year."],
    lunar: ["Happy Lunar New Year, {n}!", "Happy Lunar New Year, {n}! Wishing you luck all year.", "Happy Lunar New Year, {n}! A lucky year to you."],
    valentines: ["Happy Valentine's Day, {n}!", "Happy Valentine's Day, {n}! You're my favorite study buddy.", "Happy Valentine's Day, {n}! Sending you a heart."],
    ramadan: ["Ramadan Mubarak, {n}!", "Ramadan Mubarak, {n}! Wishing you a peaceful month."],
    eid: ["Eid Mubarak, {n}!", "Eid Mubarak, {n}! Wishing you a joyful Eid.", "Eid Mubarak, {n}! Enjoy the celebrations."],
    holi: ["Happy Holi, {n}!", "Happy Holi, {n}! A colorful day to you.", "Happy Holi, {n}! Have a bright one."],
    stpatricks: ["Happy St. Patrick's Day, {n}!", "Happy St. Patrick's Day, {n}! Feeling lucky?", "Happy St. Paddy's Day, {n}!"],
    easter: ["Happy Easter, {n}!", "Happy Easter, {n}! Hope it's a sweet one.", "Happy Easter, {n}! Enjoy the day."],
    canada: ["Happy Canada Day, {n}!", "Happy Canada Day, {n}! Enjoy the fireworks.", "Happy Canada Day, {n}! Have a great one."],
    july4: ["Happy Fourth of July, {n}!", "Happy 4th, {n}! Enjoy the fireworks.", "Happy Independence Day, {n}!"],
    midautumn: ["Happy Mid-Autumn Festival, {n}!", "Happy Mid-Autumn Festival, {n}! Enjoy the mooncakes.", "Happy Moon Festival, {n}!"],
    halloween: ["Happy Halloween, {n}!", "Boo! Happy Halloween, {n}!", "Happy Halloween, {n}! A spooky study session?"],
    muertos: ["Feliz Día de Muertos, {n}!", "Feliz Día de Muertos, {n}. Remembering with love today."],
    diwali: ["Happy Diwali, {n}!", "Happy Diwali, {n}! Wishing you a bright one.", "Happy Diwali, {n}! Light and joy to you."],
    thanksgiving: ["Happy Thanksgiving, {n}!", "Happy Thanksgiving, {n}! I'm thankful for you.", "Happy Thanksgiving, {n}! Enjoy the feast."],
    hanukkah: ["Happy Hanukkah, {n}!", "Chag sameach, {n}! Happy Hanukkah!", "Happy Hanukkah, {n}! Wishing you a bright night."],
    xmaseve: ["Merry Christmas Eve, {n}!", "Merry Christmas Eve, {n}! Almost here!", "Merry Christmas Eve, {n}! Cozy night ahead."],
    xmas: ["Merry Christmas, {n}!", "Merry Christmas, {n}! I hope it's a cozy one.", "Merry Christmas, {n}! Rest is the best present today."]
  };
  // the holiday on a date (YYYY-MM-DD), or "": one a day (Christmas before Hanukkah on the day they share). Each is greeted on
  // one day only: a holiday that runs for days (Hanukkah) on its first
  function holidayOn(iso){
    const y = +iso.slice(0, 4), m = iso.slice(5), cc = (() => { try { return window.SBSCHOOL ? SBSCHOOL.country() : ""; } catch (e) { return ""; } })();
    const days = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
    // a holiday that lasts several days (Hanukkah) is greeted once, on its first day
    const on = k => MOVING[k][y] && days(y + "-" + MOVING[k][y], iso) === 0;
    const easter = (() => { try { return window.SBSCHOOL && SBSCHOOL.easter ? SBSCHOOL.easter(y) : ""; } catch (e) { return ""; } })();
    const nthDay = (mo, wd, n) => { const f = new Date(Date.UTC(y, mo - 1, 1)), d = 1 + (wd - f.getUTCDay() + 7) % 7 + (n - 1) * 7; return String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0"); };
    // Hanukkah's first day can fall on Christmas Day (2027): then it's greeted the day after
    const hanu = MOVING.hanukkah[y], hanuDay = hanu === "12-25" ? "12-26" : hanu;
    if (m === "12-25") return "xmas";
    if (m === "01-01") return "newyear";
    if (m === "12-31") return "nye";
    if (m === "12-24") return "xmaseve";
    if (m === "02-14") return "valentines";
    if (m === "03-17") return "stpatricks";
    if (m === "10-31") return "halloween";
    if (m === "11-02") return "muertos";
    if (cc === "US" && m === "07-04") return "july4";
    if (cc === "CA" && m === "07-01") return "canada";
    if ((cc === "US" && m === nthDay(11, 4, 4)) || (cc === "CA" && m === nthDay(10, 1, 2))) return "thanksgiving";
    if (easter === iso) return "easter";
    for (const k of ["lunar", "eid", "holi", "midautumn", "diwali", "ramadan"]) if (on(k)) return k;
    if (hanuDay && m === hanuDay) return "hanukkah";
    return "";
  }
  // the lines for a date: the holiday's, else that day of the week's (its own ways and the ones every day has)
  function hello(iso, n){
    const h = holidayOn(iso), d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))).getUTCDay();
    const pool = h ? HOL_LINES[h] : DAY_LINES[d].concat(DAY_ANY);
    // without a name: the same line with ", {n}" (or " {n}") taken out
    return {holiday: h, lines: pool.map(l => l.replace(/\{d\}/g, DAYS[d]).replace(/\{n\}/g, n || "\u0000").replace(/,? ?\u0000/g, "").replace(/^Hey, /, "Hey, ").replace(/\s+([!.?])/g, "$1"))};
  }
  function dailyHello(){
    try {
      if (!talkOn() || !act || !cur || !box || box.hidden || document.hidden || mood !== "idle") return;
      if (window.SBESS && !SBESS.shows("companion-lines")) return;
      const t = todayISO(), n = userName(); if (localStorage.getItem(HELLO_KEY) === t) return;
      // a toast is up where the bubble would go: say hello once it's gone
      if (toastUp()) { setTimeout(dailyHello, 2500); return; }
      localStorage.setItem(HELLO_KEY, t);
      const g = hello(t, n);
      say(pick(g.lines), {again: true, name: false, cheer: !!g.holiday, ambient: true});
    } catch (e) {}
  }
  function say(text, opts){
    if (!front || !cur || !box || box.hidden || document.hidden || !text) return;
    askFlow = false; // a new line isn't Ask's (Ask's answer marks itself again once it's said)
    opts = opts || {};
    if (opts.ambient && toastUp()) return;
    text = withName(text, opts);
    if (!opts.again && !SPEECH.ok(text)) return;
    SPEECH.note(text, opts.cat || pickedCat[SPEECH.norm(text)]);
    const b = front.querySelector(".cp-bubble");
    b.classList.remove("on", "has-idea", "asking", "long", "cheer", "cp-think");
    b.classList.toggle("cp-ambient", !!opts.ambient);
    if (opts && opts.long) b.classList.add("long");
    if (opts.cheer || /^(WOO|YES|YAY|Woohoo|Yay|Hooray)\b/.test(text)) b.classList.add("cheer");
    b.innerHTML = `<span class="cp-b-t"></span>`;
    b.querySelector(".cp-b-t").textContent = text;
    // The companion's lines are written in English only: on a page in another language a line the catalog doesn't cover is
    // marked English, so a screen reader reads it with an English voice
    if (!/^en\b/.test(SBI18N.page) && SBI18N.text(text) === text) b.querySelector(".cp-b-t").setAttribute("lang", "en");
    // Ask is offered on the bubble that answers a click on the companion (react, loved), not on lines it says by itself
    const idea = opts.idea || null, ask = !!opts.ask && !askOnTab();
    bubbleIdea = idea; bubbleAsk = ask;
    const btns = [];
    if (idea) btns.push(`<button type="button" class="btn small primary" data-cp="yes">${esc(idea.yes || "Let's Do It")}</button>`, `<button type="button" class="btn small" data-cp="no">Not Now</button>`);
    if (ask) btns.push(`<button type="button" class="btn small cp-ask-btn" data-cp="ask" aria-label="Ask ${esc(nameOf(cur))} something">Ask</button>`);
    if (btns.length) { b.classList.add("has-idea"); b.insertAdjacentHTML("beforeend", `<span class="cp-b-acts">${btns.join("")}</span>`); }
    placeBubble(b);
    void b.offsetWidth; b.classList.add("on"); if (travelAnim || glideAnim) followBubble();
    guardSoon("bubble", 450);
    clearTimeout(bubbleT);
    // long enough to read, a little longer with Ask on it; an idea to act on (Let's Do It / Not Now) waits longer
    bubbleT = setTimeout(hideBubble, opts.ms || (idea ? 12000 : ask ? Math.max(4500, 2400 + text.length * 55) : Math.max(2600, 1400 + text.length * 55)));
    act.mouth("open"); later(() => { if (act && mood !== "doze" && mood !== "nap") act.mouth(mood === "study" ? "neutral" : "smile"); later(() => { if (act && mood === "idle") act.mouth("neutral"); }, 1400); }, 420);
  }
  /* Thinking: three dots in a bubble while the student waits on the AI (after any "On it!" line has had its moment) */
  let thinkT = 0, thinkWant = false;
  function aiThinkingAgain(){ clearTimeout(thinkT); thinkT = setTimeout(() => { if (thinkWant) aiThinking(true); }, 700); }
  function aiThinking(on){
    clearTimeout(thinkT); thinkWant = on;
    const b = front && front.querySelector(".cp-bubble");
    if (!on) {
      // wait a moment: the next request of the same job usually starts right away, and the dots should stay up
      thinkT = setTimeout(() => { if (thinkWant) return; const bb = front && front.querySelector(".cp-bubble"); if (bb && bb.classList.contains("cp-think")) { bb.classList.remove("on", "cp-think"); guardSoon("bubble", 300); } }, (window.__SB_TEST && window.__SB_CP_GAP) || 1200);
      return;
    }
    const show = () => {
      if (!thinkWant) return;
      const bb = front && front.querySelector(".cp-bubble");
      if (!bb || !cur || !box || box.hidden || document.hidden) { thinkT = setTimeout(show, 800); return; }
      // the chat tab shows its own "working" line, and the floating dots would slide under Mochi as the chat scrolls
      if (ui.tab === "companion") { if (bb.classList.contains("cp-think")) bb.classList.remove("on", "cp-think"); thinkT = setTimeout(show, 800); return; }
      if (bb.classList.contains("cp-think")) { bb.classList.add("on"); return; }
      if (bb.classList.contains("cp-think") && bb.classList.contains("on")) return;
      // something else is being said or asked: wait for it
      if (bb.classList.contains("on") || bubbleIdea || bubbleAsk) { thinkT = setTimeout(show, 500); return; }
      clearTimeout(bubbleT);
      bb.classList.remove("has-idea", "asking", "long", "cheer");
      bb.innerHTML = `<span class="cp-dots" role="status" aria-label="${esc(nameOf(cur))} is thinking"><i></i><i></i><i></i></span>`;
      bb.classList.add("cp-think"); placeBubble(bb); void bb.offsetWidth; bb.classList.add("on");
    };
    // a quick answer doesn't need it
    thinkT = setTimeout(show, 900);
  }
  document.addEventListener("sb-ai-wait", e => aiThinking(Number(e.detail) > 0));
  /* Ask About This */
  let lastFile = null;
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[data-asset]"); if (!a) return;
    const id = a.dataset.asset, f = Object.values(state.files || {}).find(x => x && (x.revs || []).some(r => r.assetId === id));
    if (f) lastFile = {id: f.id, at: Date.now()};
  }, true);
  const vis = el => !!el && el.offsetParent !== null;
  function screenPeek(){
    try {
      if (ui.tab === "flashcards" && ui.fc && ui.fc.mode === "study") { const it = ui.fc.q[ui.fc.i], d = it && state.decks[it.deckId]; if (d) return {kind: "Flashcard", label: d.name || "Flashcard", hint: `Like "explain this card" or "give me a way to remember it"`}; }
      const ed = document.querySelector(".note.editing[data-note]") || (document.activeElement && document.activeElement.closest && document.activeElement.closest(".note[data-note]"));
      if (ed && state.notes[ed.dataset.note]) { const n = state.notes[ed.dataset.note]; return {kind: "Note", label: (n.text || "Note").split("\n")[0] || "Note", hint: `Like "quiz me on this note" or "explain this simply"`}; }
      if (lastFile && Date.now() - lastFile.at < 30 * 60000 && state.files[lastFile.id] && ui.tab === "files") return {kind: "File", label: state.files[lastFile.id].name || "File", hint: `Like "summarize this reading" or "quiz me on it"`};
      if (ui.tab === "courses" && ui.courseId && state.courses[ui.courseId]) { const c = state.courses[ui.courseId]; return {kind: "Course", label: courseLabel(c), hint: `Like "what's coming up in this course?"`}; }
      if (ui.tab === "notes") return {kind: "Note Board", label: "Your notes", hint: `Like "quiz me on my notes"`};
    } catch (e) {}
    return null;
  }
  const clip = (t, n) => String(t || "").replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, n);
  async function screenCtx(){
    const p = screenPeek(); if (!p) return null;
    try {
      if (p.kind === "Flashcard") {
        const it = ui.fc.q[ui.fc.i], d = state.decks[it.deckId], c = d && d.cards.find(x => x.id === it.cardId);
        return c ? Object.assign(p, {text: clip(`Deck: ${d.name}\nFront: ${c.front}\nBack: ${c.back}${ui.fc.flipped ? "" : "\n(The student hasn't flipped the card yet: don't reveal the back unless they ask for the answer.)"}`, 3000)}) : null;
      }
      if (p.kind === "Note") { const ed = document.querySelector(".note.editing[data-note]") || document.activeElement.closest(".note[data-note]"); const n = state.notes[ed.dataset.note]; return Object.assign(p, {text: clip(n.text, 4000)}); }
      if (p.kind === "File") { const f = state.files[lastFile.id]; const t = typeof window.SBFILETEXT === "function" ? await Promise.race([window.SBFILETEXT(f.id, 7000).catch(() => ""), new Promise(r => setTimeout(() => r(""), 2500))]) : ""; return t ? Object.assign(p, {text: clip(t, 7000)}) : Object.assign(p, {text: `(The text inside "${f.name}" couldn't be read. Its name is all that's known.)`}); }
      if (p.kind === "Course") {
        const c = state.courses[ui.courseId], ts = allTasks().filter(t => t.courseId === c.id && t.status !== "done" && t.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 12);
        return Object.assign(p, {text: clip(`Course: ${c.name}${c.code ? " (" + c.code + ")" : ""}\nOpen tasks:\n${ts.map(t => `- ${t.title} (${t.type}, due ${t.due}${t.weight ? ", worth " + t.weight + "%" : ""})`).join("\n") || "none"}\nNotes: ${c.notes || ""}`, 4000)});
      }
      if (p.kind === "Note Board") { const ns = Object.values(state.notes || {}).filter(n => n && n.text && !n.wb).slice(0, 25); return Object.assign(p, {text: clip(ns.map(n => "- " + n.text.replace(/\n+/g, " ")).join("\n"), 5000)}); }
    } catch (e) { console.warn("companion screen", e); }
    return null;
  }
  // The task sheet is a window above the page, so Ask About This lives inside it
  function taskCtx(form){
    const g = n => { const el = form.querySelector(`[name="${n}"]`); return el ? el.value : ""; };
    const c = state.courses[g("courseId")];
    const checklist = [...form.querySelectorAll("#clList input[type=text]")].map(i => i.value).filter(Boolean);
    return {kind: "Task", label: g("title") || "This task", text: clip(`Task: ${g("title")}\nType: ${g("type")}\nCourse: ${c ? c.name : "none"}\nDue: ${g("due")} ${g("time")}\nWorth: ${g("weight") ? g("weight") + "%" : "not given"}\nNotes and instructions:\n${g("notes") || "none"}${checklist.length ? "\nChecklist: " + checklist.join("; ") : ""}`, 5000)};
  }
  function addTaskAsk(){
    const form = dlg.open && dlg.querySelector("form.sheet"); if (!form || form.querySelector(".cp-tq") || !form.querySelector('[name="title"]') || !form.querySelector('[name="notes"]')) return;
    if (!isOn() || !cur || !askAvailable()) return;
    const notes = form.querySelector('[name="notes"]'), lab = notes.closest("label") || notes.parentElement;
    lab.insertAdjacentHTML("afterend", `<div class="cp-tq"><button type="button" class="link-btn cp-tq-open">${AI_ICON} Ask ${esc(nameOf(cur))} About This Task</button>
      <div class="cp-tq-box" hidden><div class="cp-tq-row"><input type="text" maxlength="160" placeholder="Like &quot;what is this asking me to do?&quot;" aria-label="Your question about this task" data-noenter><button type="button" class="btn primary ai-btn cp-ask-go">Ask</button></div><p class="cp-tq-a" aria-live="polite"></p></div></div>`);
    const box = form.querySelector(".cp-tq-box"), inp = box.querySelector("input"), out = box.querySelector(".cp-tq-a"), go = box.querySelector("button");
    form.querySelector(".cp-tq-open").addEventListener("click", () => { box.hidden = !box.hidden; if (!box.hidden) inp.focus(); });
    const ask = async () => {
      const q = inp.value.replace(/\s+/g, " ").trim(); if (!q) return;
      go.disabled = true; out.textContent = "Thinking…";
      const r = await aiAsk(q, taskCtx(form));
      go.disabled = false;
      out.textContent = r && r.answer ? r.answer : (r && r.why) || "I can't think of an answer right now. Try again later?";
    };
    go.addEventListener("click", ask);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); ask(); } });
  }
  { const origTF = taskForm; taskForm = function(){ const r = origTF.apply(this, arguments); try { setTimeout(addTaskAsk, 0); } catch (e) {} return r; }; }
  // Ask Me: a tiny question box inside the bubble
  // Phones type to the companion on its own tab (tapping the companion opens it), so its bubble has no Ask box there
  function askOnTab(){ return phone() || !!(window.matchMedia && matchMedia("(hover:none) and (pointer:coarse) and (max-height:639px)").matches); }
  function openAsk(){
    if (!aiSetUp() && !linesAsk()) { hideBubble(); try { if (inPreview()) toast("Ask works in the Studyboard app and on your own Studyboard website."); else aiSetupSheet(false); } catch (e) {} return; }
    if (askOnTab()) { if (typeof ui !== "undefined" && ui.tab !== "companion") { ui.tab = "companion"; render(); } return; }
    const b = front && front.querySelector(".cp-bubble"); if (!b || !cur) return;
    clearTimeout(bubbleT); askFlow = true;
    b.classList.remove("has-idea", "long"); b.classList.add("on", "asking");
    const sc = screenPeek();
    b.innerHTML = `<form class="cp-ask" autocomplete="off"><input type="text" class="cp-ask-in" maxlength="160" placeholder="${sc ? `Ask about this ${esc(sc.kind.toLowerCase())}` : `Ask ${esc(nameOf(cur))} anything`}" aria-label="Your question" data-noenter><button type="submit" class="btn primary ai-btn cp-ask-go">Ask</button></form>
      ${sc ? `<label class="cp-ask-ctx"><input type="checkbox" class="cp-ctx-on" checked> <span>About this ${esc(sc.kind.toLowerCase())}: <b>${esc(shortT(sc.label, 34))}</b></span></label>` : ""}
      <span class="cp-ask-hint">${sc ? esc(sc.hint) : (() => { try { return aiReady(); } catch (e) { return false; } })() ? `Like "find my lab notes" or "move my essay to Friday"` : `Like "what should I do next?" or "quiz me on something"`}</span>`;
    placeBubble(b);
    const f = b.querySelector("form"), i = b.querySelector("input.cp-ask-in");
    f.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); const q = i.value.replace(/\s+/g, " ").trim(); const on = b.querySelector(".cp-ctx-on"); if (q) askNow(q, on && on.checked); });
    i.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") hideBubble(); });
    setTimeout(() => i.focus(), 30);
    bubbleT = setTimeout(() => { if (!b.contains(document.activeElement) || !i.value) hideBubble(); }, 30000);
    if (act) { act.eyes("open"); act.look(0.2, -0.4); if (!still() && partSvg(cur.parts.head)) act.motion("headTilt"); }
  }
  async function askNow(q, useScreen){
    const b = front.querySelector(".cp-bubble");
    clearTimeout(bubbleT);
    b.classList.remove("asking");
    b.innerHTML = `<span class="cp-b-t cp-thinking"><i></i><i></i><i></i></span>`;
    placeBubble(b); b.classList.add("on"); if (travelAnim || glideAnim) followBubble();
    if (act) { hold(4000); act.look(0.5, -0.6); }
    let r = await aiAsk(q, useScreen ? await screenCtx() : null);
    if (!act) return;
    act.look(0, 0);
    if (r && r.answer && !SPEECH.ok(r.answer)) r = {why: pickFrom("ask:same", ["Hmm, I'd say the same thing again! Try asking another way?", "That's my answer again! Want to ask it differently?", "I keep landing on the same answer! Give me a different question?"])};
    if (r && r.answer) {
      const speak = () => { if (!act) return; say(r.answer, {idea: r.idea, ms: Math.min(60000, Math.max(14000, 6000 + r.answer.length * 75)), long: r.answer.length > 200}); askFlow = true; act.eyes("happy"); later(() => act && act.eyes("open"), 1200); };
      // Ask found something or has a change: go there first (that redraws the page), then say the answer there
      if (r.go) { let spoke = false; const once = () => { if (!spoke) { spoke = true; setTimeout(speak, 150); } }; Promise.resolve().then(() => r.go(once)).catch(e => console.warn(e)).finally(once); }
      else speak();
    }
    else { say(r && r.why ? r.why : "I can't think of an answer right now. Try again later?", {ms: 5000}); askFlow = true; }
  }

  /* Moods: idle, study (looking down at the work), doze (sleepy characters during focus), nap. No prop in the hands: a companion
     shows only what it's wearing, now that accessories are bought, so a book it doesn't own never appears */
  function setMood(m){
    mood = m;
    if (!act) return;
    const zzz = m === "doze" || m === "nap";
    act.prop("");
    act.eyes(zzz ? "sleepy" : "open");
    act.mouth(zzz ? "sleepy" : "neutral");
    act.look(0, m === "study" ? 0.8 : 0);
    box.classList.toggle("cp-doze", zzz);
    box.classList.toggle("cp-study", m === "study");
    schedule();
  }
  let busyUntil = 0;
  const busy = () => performance.now() < busyUntil;
  const hold = ms => { busyUntil = Math.max(busyUntil, performance.now() + ms); };

  /* The local brain */
  const BR = {energy: 0.7, input: Date.now(), taskDone: null, lastIdles: [], dayMood: "", attnT: 0, knownTasks: null, taps: 0};
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function baseEnergy(h){ return h < 5 ? 0.18 : h < 7 ? 0.35 : h < 10 ? 0.7 : h < 13 ? 0.9 : h < 15 ? 0.72 : h < 18 ? 0.82 : h < 21 ? 0.62 : h < 23 ? 0.42 : 0.28; }
  const DAY_MOOD = {cheerful: 0.12, calm: 0, cozy: -0.08, proud: 0.1, focused: 0.04, sleepy: -0.15};
  function think(){
    const idleMin = (Date.now() - BR.input) / 60000;
    const running = typeof pomo !== "undefined" && pomo && pomo.running;
    BR.energy = clamp01(baseEnergy(new Date().getHours()) + (DAY_MOOD[BR.dayMood] || 0) - Math.min(0.3, idleMin * 0.03) + (BR.taskDone && Date.now() - BR.taskDone.at < 20 * 60000 ? 0.12 : 0));
    if (mood === "idle" && !running && idleMin >= 4 && !busy()) setMood("nap");
    aiSeen();
  }
  let tickT = 0;
  const startTick = () => { clearInterval(tickT); tickT = setInterval(() => { if (!document.hidden && act) { dailyHello(); think(); } }, 60000); };
  function wake(){
    if (mood !== "nap" || !act) return;
    setMood("idle"); hold(1600);
    act.eyes("open"); act.blink(); later(() => act && act.motion("stretch"), 250);
  }
  function noteInput(){ BR.input = Date.now(); if (mood === "nap") wake(); }
  // Glance toward a point on screen for a moment
  function glanceAt(x, y, ms){
    if (!act || !box || box.hidden || (mood !== "idle" && mood !== "break")) return;
    const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * (cur.eyes.y / VB);
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
    act.look(f1(dx / d), f1(Math.max(-0.6, Math.min(1, dy / d))));
    clearTimeout(BR.attnT); BR.attnT = setTimeout(() => { if (act && !looking && (mood === "idle" || mood === "break")) act.look(0, 0); }, ms || 1600);
  }
  function curious(){
    if (!act || mood !== "idle" || busy() || document.hidden) return;
    hold(1400);
    if (Math.random() < 0.5 && !still()) act.motion(partSvg(cur.parts.head) ? "headTilt" : "bounce");
    else { act.eyes("open"); act.blink(); }
    const v = document.getElementById("view"); if (v) { const r = v.getBoundingClientRect(); glanceAt(r.left + Math.min(r.width, 600) / 2, r.top + 80, 1800); }
  }
  // Idles weighted by energy, never the same one three times in a row
  function nextIdle(){
    const e = BR.energy, opts = [];
    cur.idle.forEach(n => opts.push([n, e < 0.35 ? 0.6 : 2]));
    if (e < 0.35) { opts.push(["yawn", 1.4], ["sway", 1]); }
    else if (e > 0.75) { opts.push(["bounce", 0.9], ["hop", 0.5], ["sparkle", 0.5]); }
    else opts.push(["sway", 0.6], ["glance", 1]);
    opts.push(["glance", 0.8]);
    const pool = opts.filter(([n]) => !(BR.lastIdles[0] === n && BR.lastIdles[1] === n));
    let t = pool.reduce((s, [, w]) => s + w, 0) * Math.random();
    const choice = (pool.find(([, w]) => (t -= w) <= 0) || pool[0])[0];
    BR.lastIdles.unshift(choice); BR.lastIdles.length = 2;
    return choice;
  }
  function doIdle(n){
    if (n === "glance") { const d = Math.random() < 0.5 ? -1 : 1; act.look(d, rand(-0.3, 0.2)); later(() => { if (!looking && mood === "idle") act.look(0, 0); }, 1600); return; }
    if (n === "yawn") { hold(1500); act.eyes("sleepy"); act.mouth("open"); later(() => { if (act && mood === "idle") { act.mouth("neutral"); act.eyes("open"); act.blink(); } }, 1300); return; }
    act.motion(n);
  }
  function schedule(){
    clearTimers();
    if (!act || document.hidden || (box && box.hidden)) return;
    const blink = () => later(() => { act.blink(); if (Math.random() < 0.18) later(() => act.blink(), 260); blink(); }, rand(2600, 6200));
    if (mood !== "doze" && mood !== "nap") blink();
    if (still()) return;
    const gap = () => BR.energy > 0.75 ? rand(7000, 12000) : BR.energy < 0.35 ? rand(12000, 20000) : rand(9000, 15000);
    const idle = () => later(() => {
      if (!act || busy()) return idle();
      if (mood === "idle" || mood === "break") doIdle(nextIdle());
      else if (mood === "study") { if (Math.random() < 0.55) act.motion("flip"); else { act.look(-0.7, 0.8); later(() => act.look(0.7, 0.8), 900); later(() => act.look(0, 0.8), 1900); } }
      idle();
    }, gap());
    idle();
    if (mood === "doze" || mood === "nap") { const zz = () => later(() => { spawnFx("z", 1); zz(); }, rand(3200, 4800)); zz(); }
  }

  function build(){
    const c = current();
    if (!isOn() || !c) { teardown(); return; }
    const sig = [c.id, wearOf(c), JSON.stringify(cfg().tint || {}), pro() ? 1 : 0, JSON.stringify(patsNow()), nameOf(c)].join("|");
    if (layer && sig === curSig) { applyVars(); placeSoon(0); return; }
    const first = !layer;
    if (!layer) {
      layer = document.createElement("div"); layer.id = "compLayer"; layer.className = "cp-layer sm-skip";
      document.body.appendChild(layer);
      front = document.createElement("div"); front.id = "compFront"; front.className = "cp-front sm-skip";
      front.innerHTML = `<div class="cp-bubble" role="status"></div>`;
      // pointing at a bubble keeps it up; it goes a moment after the pointer leaves (an open Ask box keeps its own timer)
      { const bb = front.querySelector(".cp-bubble");
        bb.addEventListener("pointerenter", () => { if (bb.classList.contains("on") && !bb.classList.contains("asking") && !bb.classList.contains("cp-think") && !bb.querySelector(".cp-thinking")) clearTimeout(bubbleT); });
        bb.addEventListener("pointerleave", () => { if (bb.classList.contains("on") && !bb.classList.contains("asking") && !bb.classList.contains("cp-think") && !bb.querySelector(".cp-thinking") && !bb.contains(document.activeElement)) { clearTimeout(bubbleT); bubbleT = setTimeout(hideBubble, 2500); } }); }
      document.body.appendChild(front);
      front.querySelector(".cp-bubble").addEventListener("click", onBubbleClick);
      // after Ask: a click or tap anywhere else (not the bubble, not the companion) puts the bubble away
      document.addEventListener("pointerdown", e => {
        const bb = front && front.querySelector(".cp-bubble"); if (!askFlow || !bb || !bb.classList.contains("on")) return;
        if (bb.contains(e.target) || (box && box.contains(e.target))) return;
        hideBubble();
      }, true);
    }
    if (act) act.stopAll();
    const keepMood = cur && cur.id === c.id ? mood : null;
    let keepAt = null;
    if (box && box.dataset.x && homeSig) { const o = +box.dataset.px || sizePx(c), dc = travelAnim || glideAnim ? drawnCentre() : {x: +box.dataset.x + o / 2, y: +box.dataset.y + o / 2}; keepAt = {x: dc.x, y: dc.y, px: +box.dataset.px || 0, spot: box.dataset.spot || ""}; }
    if (cur && (cur.id !== c.id || !!cur.stub !== !!c.stub)) reGap = true;
    cur = c; curSig = sig; homeSig = "";
    compChanged();
    if (box) { stopTravel(); if (glideAnim) try { glideAnim.cancel(); } catch (e) {} box.remove(); }
    layer.insertAdjacentHTML("beforeend", `<div class="cp cp-${c.pose}" data-id="${esc(c.id)}"><span class="cp-shadow"></span><div class="cp-move"><div class="cp-breathe">${rigSvg(c, {wear: wearOf(c)})}</div></div><div class="cp-fx sm-skip"></div><div class="cp-hit" tabindex="0" role="button" aria-label="${esc(nameOf(c))}, your study companion. Press to say hi. Drag to move it. Press and hold, or right-click, to choose a companion."></div></div>`);
    box = layer.querySelector(".cp"); vext = null;
    // rebuilt where it sat (a seat in the tab bar, its page's circle): it keeps that size, so it never sits there oversized
    // while a sheet or the keyboard holds off the next placement
    { const px0 = keepAt && keepAt.px && (keepAt.spot === "dock" || keepAt.spot === "slot" || keepAt.spot === "pin") ? keepAt.px : sizePx(c); box.style.cssText = `left:0px;top:0px;width:${px0}px;height:${px0}px`; front.appendChild(box);
      if (keepAt) { const l = Math.round(keepAt.x - px0 / 2), t = Math.round(keepAt.y - px0 / 2); box.style.left = l + "px"; box.style.top = t + "px"; box.dataset.x = l; box.dataset.y = t; box.dataset.px = px0; if (keepAt.spot) box.dataset.spot = keepAt.spot; homeSig = [l, t, px0].join(","); } }
    act = actor(c, box, {spawn: spawnFx, watch: motionWatch});
    applyVars();
    place();
    const running = typeof pomo !== "undefined" && pomo && pomo.running;
    setMood(keepMood || (running ? (pomo.mode === "focus" ? (c.sleepy ? "doze" : "study") : "break") : "idle"));
    startTick();
    if (first) { setTimeout(greet, 1500); setTimeout(dailyHello, 2600); }
  }
  // paused from the study session (or the Animations setting changed): the still look follows at once
  window.addEventListener("sb-motion", () => { try { applyVars(); } catch (e) {} });
  function applyVars(){
    if (!layer || !cur) return;
    [layer, front].forEach(el => { if (!el) return; el.classList.toggle("cp-still", still()); el.classList.toggle("cp-dark", isDarkNow()); el.style.setProperty("--cp-wear", wearColor(cur)); });
  }
  function teardown(){
    clearTimers(); clearInterval(tickT); if (act) act.stopAll();
    if (layer) layer.remove(); if (front) front.remove();
    document.body.classList.remove("cp-on"); { const w = document.querySelector(".wrap"); if (w) w.style.removeProperty("--cp-pad"); }
    layer = front = box = act = cur = null; curSig = ""; home = ""; homeSig = ""; vext = null; shrink = 1;
    compChanged();
  }
  // One place that announces "the companion (or its name/outfit) changed"
  let compNote = null;
  function compChanged(){
    const key = cur ? [cur.id, wearOf(cur), JSON.stringify(tintsNow()), JSON.stringify(patsNow()), nameOf(cur)].join("|") : "";
    if (key === compNote) return;
    const first = compNote === null; compNote = key;
    try { if (typeof faceSwapNow === "function") faceSwapNow(); } catch (e) {}
    if (first) return;
    try { window.dispatchEvent(new CustomEvent("sb:companion", {detail: {id: cur ? cur.id : "", name: cur ? nameOf(cur) : ""}})); } catch (e) {}
    setTimeout(() => { try { scheduleRender(); } catch (e) {} }, 0);
  }

  /* Reactions */
  let taps = [], lastCheer = 0, lastIdea = 0;
  // its sounds when played with: soft and short, on the moment it reacts (the Sound Effects setting and volume apply)
  const touchSnd = (n, o) => { try { if (window.SBSFX) SBSFX.play(n, o); } catch (e) {} };
  // the tap and five-tap (hearts) sounds are off for now (set true to bring them back); picking it up and setting it down still sound
  const TAP_SOUNDS = false;
  function react(){
    if (!act) return;
    noteInput();
    // in the phone tab bar, a tap away from its tab opens the tab at once and says nothing (it talks when tapped on its tab)
    if (spotKind === "dock" && !(typeof ui !== "undefined" && ui.tab === "companion")) {
      const b = document.querySelector('nav.tabs .in [data-tab="companion"]');
      if (b) { taps = []; b.click(); return; }
    }
    const now = Date.now();
    taps = taps.filter(t => now - t < 5000); taps.push(now);
    if (taps.length >= 5) { taps = []; loved(); return; }
    if (TAP_SOUNDS) touchSnd("compTap");
    BR.taps++;
    hold(1600);
    const wasMood = mood;
    act.eyes("happy"); act.mouth("smile");
    const r = Math.random();
    if (wasMood === "doze") { act.eyes("open"); act.mouth("open"); act.motion("bounce"); }
    else if (r < 0.4) { act.motion("hop"); spawnFx("heart", 2); }
    else if (r < 0.7) { act.motion(pick(cur.idle)); spawnFx("sparkle", 2); }
    else { act.motion(act.has("armL") || act.has("armR") ? "wave" : "bounce"); spawnFx("heart", 1); }
    if (talkOn()) {
      const idea = wasMood === "idle" && now - lastIdea > 2 * 3600000 && Math.random() < 0.5 ? ideaNow() : null;
      const ask = askShown();
      if (idea && SPEECH.ok(idea.text)) { lastIdea = now; say(idea.text, {idea, ask}); }
      else say(tapLine(), {ask});
    }
    later(() => { if (!act) return; act.eyes(mood === "doze" ? "sleepy" : "open"); act.mouth(mood === "doze" ? "sleepy" : "neutral"); }, 1300);
  }
  function loved(){
    if (TAP_SOUNDS) touchSnd("compLoved");
    hold(2600);
    act.eyes("happy"); act.mouth("smile");
    box.classList.add("cp-loved");
    act.motion(cur.cheer === "hop" ? "spin" : cur.cheer, true);
    later(() => act && act.motion("hop"), Math.round(950 * CALM));
    spawnFx("heart", 5);
    if (talkOn()) say(pickFrom(cur.id + ":pet", ownLines("pet")), {ask: askShown()});
    later(() => { if (!act) return; box.classList.remove("cp-loved"); act.eyes(mood === "doze" ? "sleepy" : "open"); act.mouth(mood === "doze" ? "sleepy" : "neutral"); }, 2600);
  }
  // Celebrations are wordless
  function cheer(kind, delay){
    if (!act || document.hidden) return;
    const now = Date.now(); if (now - lastCheer < 3500) return; lastCheer = now;
    setTimeout(() => {
      if (!act) return;
      if (mood === "nap") wake();
      hold(2200);
      act.eyes("happy"); act.mouth("smile");
      act.motion(cur.cheer, true);
      if (cur.cheer !== "hop") later(() => act && act.motion("hop"), Math.round(900 * CALM));
      spawnFx("sparkle", 4);
      later(() => { if (!act) return; act.eyes(mood === "doze" ? "sleepy" : "open"); act.mouth(mood === "doze" ? "sleepy" : "neutral"); }, 2000);
    }, delay || 0);
  }
  // Greets once per session without words
  function greet(){
    if (!act || document.hidden) return;
    let done = false; try { done = sessionStorage.getItem(GREET_KEY) === "1"; sessionStorage.setItem(GREET_KEY, "1"); } catch (e) {}
    if (done || mood !== "idle") return;
    const h = new Date().getHours();
    hold(2400);
    if (h >= 22 || h < 5) { act.eyes("sleepy"); act.mouth("open"); later(() => act && act.mouth("sleepy"), 700); act.motion("sway"); later(() => { if (act && mood === "idle") { act.eyes("open"); act.mouth("neutral"); } }, 2600); }
    else if (h >= 5 && h < 11) { act.eyes("happy"); act.motion("stretch"); later(() => act && mood === "idle" && act.eyes("open"), 1700); }
    else { act.eyes("happy"); act.mouth("smile"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => { if (act && mood === "idle") { act.eyes("open"); act.mouth("neutral"); } }, 1800); }
    later(checkUnlocks, 5000);
  }
  // A new accessory
  let lastUnlockChk = 0;
  function checkIn(){
    try {
      if (document.hidden || !isOn()) return;
      const t = todayISO(), ci = cfg().ci || [];
      if (ci[ci.length - 1] === t) return;
      setCfg({ci: ci.concat(t).slice(-400)});
    } catch (e) {}
  }
  // (props aren't unlocked by milestones any more: they're bought with credits, so this only notes the day's visit)
  function checkUnlocks(){
    lastUnlockChk = Date.now();
    checkIn();
  }

  /* A new prop: shown in the middle of the screen in a burst of light, with Put It On and Later. It waits for a calm moment
     (nothing being typed, dragged or held, no sheet open), shows even when the companion is hidden, and comes one at a time */
  // sound effects (01-sfx.js)
  const sfxPlay = (n, o) => { try { if (window.SBSFX) SBSFX.play(n, o); } catch (e) {} };
  const revealQ = [];
  let revealOn = false, revealT = 0, pressing = false;
  document.addEventListener("pointerdown", () => { pressing = true; }, true);
  ["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { pressing = false; }, true));
  const revealBusy = () => { const ae = document.activeElement;
    return document.hidden || pressing || !!document.querySelector("dialog[open]") || !!(ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable))
      || !!document.querySelector(".dragging, .sort-ghost, .rv-ghost, .stk-ghost, .note.editing") || /\b(sorting|rv-dragging|sch-dragging|stk-dragging|dragging-note)\b/.test(document.body.className); };
  function revealSoon(){
    clearTimeout(revealT);
    if (!revealQ.length || revealOn) return;
    if (revealBusy()) { revealT = setTimeout(revealSoon, 1500); return; }
    revealProp(revealQ.shift());
  }
  /* Holiday presents: on each holiday (or the next time the app is opened, until the window ends), a wrapped present pops up at
     the first calm moment. Open It lifts the lid and the holiday's accessory (never sold) is inside: it's added to the wardrobe
     and shown with Put It On. Later keeps it for the next time the app is opened. Each comes once (comp.gift[key]).
     The Santa Hat (Christmas 2026) and the New Year's Hat (2027) are for everyone; every other holiday's gift is for Pro (a paid plan, a code, a promotion or a
     grant; not the free weeks of a trial, and none while the paywall is off). The wrapping paper fits the holiday */
  const GIFTS = [
    {key: "2026", item: "santahat", from: "2026-12-25", to: "2027-01-06", wrap: "xmas", hi: "Merry Christmas!", what: "Christmas", all: true, join: 14},
    {key: "ny2027", item: "newyearhat", from: "2026-12-31", to: "2027-01-10", wrap: "newyear", hi: "Happy New Year!", what: "New Year's", all: true, join: 14, proNext: true},
    {key: "val2027", item: "candyhearts", from: "2027-02-14", to: "2027-02-21", wrap: "valentine", hi: "Happy Valentine's Day!", what: "Valentine's Day"},
    {key: "stp2027", item: "leprechaun", from: "2027-03-17", to: "2027-03-24", wrap: "stpat", hi: "Happy St. Patrick's Day!", what: "St. Patrick's Day"},
    {key: "eas2027", item: "chickpin", from: "2027-03-28", to: "2027-04-04", wrap: "easter", hi: "Happy Easter!", what: "Easter"},
    {key: "jul2027", item: "unclesam", from: "2027-07-04", to: "2027-07-11", wrap: "july4", hi: "Happy Fourth of July!", what: "Fourth of July"},
    {key: "hal2027", item: "batbowtie", from: "2027-10-31", to: "2027-11-07", wrap: "halloween", hi: "Happy Halloween!", what: "Halloween"},
    {key: "thx2027", item: "leafgarland", from: "2027-11-25", to: "2027-12-02", wrap: "harvest", hi: "Happy Thanksgiving!", what: "Thanksgiving"},
    {key: "xm2027", item: "treehat", from: "2027-12-25", to: "2028-01-06", wrap: "xmas", hi: "Merry Christmas!", what: "Christmas"}
  ];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const md = iso => `${MON[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}`;
  // how each gift is got, in words, for the Wardrobe and the chat
  GIFTS.forEach(g => { const a = ACC.find(x => x.id === g.item); if (a) { a.giftOf = g; a.giftNote = `inside the ${g.what} present that pops up between ${md(g.from)} and ${md(g.to)}, ${g.to.slice(0, 4)}${g.all ? "" : " (a Studyboard Pro gift)"}`; } });
  // Pro, but not a free trial (the free weeks): a paid plan, a code, a promotion or a grant all count
  const paidPro = () => { try { if (typeof PLAN === "undefined" || !PLAN || !PLAN.paywall() || !PLAN.isPro()) return false; const e = PLAN.entitlement(); if (!e) return true;
    const live = t => !!t && Date.parse(t) > Date.now();
    const trial = e.plan !== "lifetime" && !(e.plan === "pro" && (!e.pro_until || live(e.pro_until))) && live(e.trial_until);
    return !trial; } catch (e) { return false; } };
  // (browser tests see them only when they ask, whatever the date; giftPro is the tests' stand-in for a paid plan)
  const giftOff = () => { try { return !!(window.__SB_TEST || navigator.webdriver) && localStorage.getItem("studyboard:gift-test") !== "1"; } catch (e) { return false; } };
  const giftProNow = () => { try { if (window.__SB_TEST && localStorage.getItem("studyboard:gift-pro")) return localStorage.getItem("studyboard:gift-pro") === "1"; } catch (e) {} return paidPro(); };
  // when this student joined: the account's creation, or (with no account) when their first welcome setup was finished
  const joinedISO = () => { try { const t = Date.parse((typeof sbUser !== "undefined" && sbUser && sbUser.created_at) || "") || Number(localStorage.getItem("sb:onboarded:first")) || Number(localStorage.getItem("sb:onboarded:at")) || 0;
    if (!t) return ""; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; } catch (e) { return ""; } };
  const plusDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  // in its window; or, for a gift with join (Christmas, New Year's), a student who joined within that many days of the holiday
  // (before or after) gets it the next time they open the app from the holiday on, even after the window
  const giftOpen = (g, t) => (t >= g.from && t <= g.to) || (!!g.join && (j => !!j && j >= plusDays(g.from, -g.join) && j <= plusDays(g.from, g.join) && t >= g.from)(joinedISO()));
  const giftNow = () => { if (giftOff() || !SC()) return null; const t = todayISO(), done = cfg().gift || {};
    return GIFTS.find(g => giftOpen(g, t) && !done[g.key] && (g.all || giftProNow()) && (a => a && !isEarned(a))(ACC.find(x => x.id === g.item))) || null; };
  let giftOn = false, giftT = 0, giftLater = false;
  // the wrapping paper: box, its shade, ribbon and knot colours, and a little motif scattered over it
  const WRAP = {
    xmas: {box: "#E5484D", dark: "#B8323F", rib: "#FFD35A", knot: "#F5B700", m: "snow", mc: "#fff"},
    newyear: {box: "#1E1B26", dark: "#0E0C14", rib: "#F5C542", knot: "#E0A82E", m: "confetti", mc: "#F5C542"},
    valentine: {box: "#FF8FB1", dark: "#E56A92", rib: "#E5484D", knot: "#B8323F", m: "heart", mc: "#fff"},
    stpat: {box: "#2E9E5B", dark: "#1F7A44", rib: "#F5C542", knot: "#E0A82E", m: "clover", mc: "#BFF0CF"},
    easter: {box: "#C9B6F2", dark: "#A892DE", rib: "#7ED9B0", knot: "#4FBF8E", m: "egg", mc: "#FFF3B0"},
    july4: {box: "#2F4A9E", dark: "#22377A", rib: "#E5484D", knot: "#B8323F", m: "star", mc: "#fff"},
    halloween: {box: "#F28C28", dark: "#C96A12", rib: "#5B3FA0", knot: "#3F2A78", m: "bat", mc: "#2B2233"},
    harvest: {box: "#B5652E", dark: "#8A4A1F", rib: "#F5C542", knot: "#E0A82E", m: "leaf", mc: "#FFD08A"}
  };
  const MOTIF = {
    snow: (x, y, c) => `<path d="M${x} ${y - 3.2}V${y + 3.2}M${x - 2.8} ${y - 1.6}L${x + 2.8} ${y + 1.6}M${x - 2.8} ${y + 1.6}L${x + 2.8} ${y - 1.6}" stroke="${c}" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>`,
    star: (x, y, c) => `<path d="${starPath(x, y, 3.4)}" fill="${c}" opacity=".9"/>`,
    heart: (x, y, c) => `<path d="M${x} ${y + 2.6}C${x - 4.2} ${y} ${x - 3} ${y - 3} ${x} ${y - 1.1}C${x + 3} ${y - 3} ${x + 4.2} ${y} ${x} ${y + 2.6}Z" fill="${c}" opacity=".9"/>`,
    clover: (x, y, c) => `<g fill="${c}" opacity=".9"><circle cx="${x}" cy="${y - 1.6}" r="1.6"/><circle cx="${x - 1.6}" cy="${y + .6}" r="1.6"/><circle cx="${x + 1.6}" cy="${y + .6}" r="1.6"/></g><path d="M${x} ${y + 1}l1 2.6" stroke="${c}" stroke-width=".9" opacity=".9"/>`,
    egg: (x, y, c, k) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="3.1" fill="${["#FFF3B0", "#FFB3D1", "#fff", "#BDEFFF"][k % 4]}" opacity=".95"/><path d="M${x - 2.2} ${y}l1.1 -.9l1.1 .9l1.1 -.9l1.1 .9" fill="none" stroke="#A892DE" stroke-width=".7"/>`,
    bat: (x, y, c) => `<path d="M${x} ${y}q-2 -2 -5 -1q1 1.4 0 2.6q1.6 -.6 2.4 .8q1 -1.2 2.6 -.4q1.6 -.8 2.6 .4q.8 -1.4 2.4 -.8q-1 -1.2 0 -2.6q-3 -1 -5 1z" fill="${c}" opacity=".85"/>`,
    // gold and silver streamers and dots on black, for New Year's
    confetti: (x, y, c, k) => `<path d="M${x - 3} ${y + 1}q1.5 -2.4 3 0t3 0" fill="none" stroke="${k % 2 ? "#E4E8EF" : c}" stroke-width="1.2" stroke-linecap="round" transform="rotate(${k % 3 ? -25 : 20} ${x} ${y})"/><circle cx="${x + 2.4}" cy="${y - 2.6}" r=".9" fill="${k % 2 ? c : "#E4E8EF"}"/><circle cx="${x - 2.6}" cy="${y + 2.8}" r=".7" fill="${k % 3 ? "#FF7AC8" : c}"/>`,
    leaf: (x, y, c, k) => `<path d="M${x} ${y - 3.2}C${x - 3} ${y - 1} ${x - 2.4} ${y + 2.4} ${x} ${y + 3.2}C${x + 2.4} ${y + 2.4} ${x + 3} ${y - 1} ${x} ${y - 3.2}Z" fill="${["#FFD08A", "#F5C542", "#FF9A5A"][k % 3]}" transform="rotate(${k % 2 ? 30 : -30} ${x} ${y})" opacity=".9"/>`
  };
  function giftBox(wrap){
    // the paper: the motif tiled in an even half-drop (two per tile, the second a half step down and across), clipped to the box
    const w = WRAP[wrap] || WRAP.xmas, mo = MOTIF[w.m], T = 15, pid = "cpgw-" + (WRAP[wrap] ? wrap : "xmas");
    const tile = `<pattern id="${pid}" patternUnits="userSpaceOnUse" x="-3" y="-2" width="${T}" height="${T}"><rect width="${T}" height="${T}" fill="${w.box}"/>${mo(T / 4, T / 4, w.mc, 0)}${mo(T * 3 / 4, T * 3 / 4, w.mc, 1)}</pattern>`;
    return `<svg class="cpg-box" viewBox="-50 -62 100 110" aria-hidden="true"><defs>${tile}</defs><ellipse cx="0" cy="44" rx="40" ry="5" fill="#000" opacity=".22"/>
    <path d="M-34 -8H34V36Q34 42 28 42H-28Q-34 42 -34 36Z" fill="url(#${pid})" stroke="#2B2233" stroke-width="3" stroke-linejoin="round"/><path d="M-34 -8H34V2Q0 7 -34 2Z" fill="${w.dark}" opacity=".5"/>
    <path d="M-7 -8H7V42H-7Z" fill="${w.rib}" stroke="#2B2233" stroke-width="2.4"/><path d="M-3 -6V40" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
    <g class="cpg-lid"><path d="M-39 -22H39V-6Q39 -2 35 -2H-35Q-39 -2 -39 -6Z" fill="url(#${pid})" stroke="#2B2233" stroke-width="3" stroke-linejoin="round"/><path d="M-36 -19H36" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-8 -22H8V-2H-8Z" fill="${w.rib}" stroke="#2B2233" stroke-width="2.4"/>
      <path d="M0 -24Q-18 -46 -26 -34Q-30 -24 0 -24Z" fill="${w.rib}" stroke="#2B2233" stroke-width="2.6" stroke-linejoin="round"/><path d="M0 -24Q18 -46 26 -34Q30 -24 0 -24Z" fill="${w.rib}" stroke="#2B2233" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-4 -23L-14 -10L-9 -11L-7 -6L0 -21ZM4 -23L14 -10L9 -11L7 -6L0 -21Z" fill="${w.knot}" stroke="#2B2233" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="0" cy="-24" r="5" fill="${w.knot}" stroke="#2B2233" stroke-width="2.4"/><path d="M-19 -36q3 -3 7 -1M12 -37q4 -2 7 1" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" fill="none" stroke-linecap="round"/></g></svg>`;
  }
  const GIFT_AFTER_SETUP = 5 * 60000;
  // how long until the first welcome setup (sb:onboarded:first: a replay from Settings doesn't count) is 5 minutes old (0 once it is, or with no setup on record)
  const setupJustDone = () => { try { const at = Number(localStorage.getItem("sb:onboarded:first")) || 0, left = at ? at + GIFT_AFTER_SETUP - Date.now() : 0; return left > 0 && left <= GIFT_AFTER_SETUP ? left + 500 : 0; } catch (e) { return 0; } };
  // in the middle of something a present shouldn't cover: cards or a quiz with some still to go, a running focus session, or a class
  // being recorded. It opens once that's over (the results screen and a break are fine)
  const midWork = () => {
    const f = ui.fc, l = f && (f.q || f.qs); if (l && f.i < l.length) return true;
    if (typeof pomo !== "undefined" && pomo.running && pomo.mode === "focus") return true;
    try { return !!(window.SBLEC && SBLEC.live()); } catch (e) { return false; }
  };
  function giftSoon(){
    clearTimeout(giftT);
    if (giftOn || giftLater || !giftNow()) return;
    // a new student: presents wait until 5 minutes after the welcome setup is finished, so they don't arrive with the welcome spin
    const fresh = setupJustDone(); if (fresh) { giftT = setTimeout(giftSoon, fresh); return; }
    if (revealOn || revealBusy() || midWork() || document.querySelector(".scr-rw, .cpu") || (window.SBTOUR && SBTOUR.active())) { giftT = setTimeout(giftSoon, 2500); return; }
    showGift(giftNow());
  }
  function showGift(gf){
    try { if (window.SBSFX && SBSFX.ready) SBSFX.ready(["present", "unwrap"]); } catch (e) {}
    giftOn = true;
    const o = document.createElement("div");
    o.className = "cpu cpu-legendary cpu-gift" + (still() ? " cpu-still" : ""); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "cpgT");
    if (o.showPopover) o.setAttribute("popover", "manual");
    const sp = (x, y, d, z) => `<span class="cpu-spark" style="left:${x}%;top:${y}%;animation-delay:${d}s;width:${z}px;height:${z}px" aria-hidden="true">${SPARK}</span>`;
    o.innerHTML = `<div class="cpu-dim"></div><div class="cpu-box">
      <button type="button" class="cpu-stage cpg-stage" data-cpg="open" aria-label="Open the present"><span class="cpu-rays"></span><span class="cpu-rays b"></span><span class="cpu-glow"></span>
        ${sp(8, 18, 0, 20)}${sp(84, 12, .5, 16)}${sp(90, 70, 1.1, 22)}${sp(4, 74, .8, 14)}${sp(48, -4, 1.4, 12)}${giftBox(gf.wrap)}</button>
      <span class="cpu-kick">${esc(gf.hi)}</span><h2 class="cpu-name" id="cpgT">A Gift for You</h2>${gf.all ? "" : `<span class="cpg-pro">${PRO_BADGE}<span>A thank-you for being Pro</span></span>`}
      <div class="cpu-acts"><button type="button" class="btn cpu-later" data-cpg="later">Later</button><button type="button" class="btn cpu-wear" data-cpg="open">Open It</button></div></div>`;
    document.body.appendChild(o);
    try { if (o.showPopover) o.showPopover(); } catch (e) {}
    try { sbHaptic("success", {force: true}); } catch (e) {} sfxPlay("present");
    HOLIDAY_THEMES.log("gift-" + gf.key, "s");
    const back = document.activeElement;
    setTimeout(() => { const b = o.querySelector('.cpu-acts [data-cpg="open"]'); if (b) try { b.focus({preventScroll: true}); } catch (e) {} }, 60);
    let done = false;
    const gone = () => { try { if (o.hidePopover && o.matches(":popover-open")) o.hidePopover(); } catch (e) {} o.remove(); giftOn = false; };
    const close = open => {
      if (done) return; done = true;
      if (!open) {
        // Later: it waits for the next time the app is opened
        giftLater = true; o.classList.add("cpu-out"); setTimeout(gone, still() ? 0 : 260);
        try { if (back && back.isConnected && back.focus) back.focus({preventScroll: true}); } catch (e) {}
        return;
      }
      const hat = ACC.find(x => x.id === gf.item);
      // the hat is the student's as soon as the box is opened (closing the app mid-animation can't lose it)
      try { SC().grant(hat.id); } catch (e) {}
      setCfg({gift: {[gf.key]: 1}}); HOLIDAY_THEMES.log("gift-" + gf.key, "o");
      try { sbHaptic("success", {force: true}); } catch (e) {} sfxPlay("unwrap");
      o.classList.add("cpg-opening");
      setTimeout(() => { gone(); revealOn = false; revealProp(Object.assign({}, hat, {kick: gf.hi, gift: true, hi: gf.hi, proGift: !gf.all, proNext: !!gf.proNext})); setTimeout(giftSoon, 4000); }, still() ? 0 : 900);
    };
    o.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-cpg]"); if (b) close(b.dataset.cpg === "open"); });
    o.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); close(false); return; }
      if (e.key === "Tab") { const bs = [...o.querySelectorAll(".cpu-acts [data-cpg]")], i = bs.indexOf(document.activeElement); e.preventDefault(); const n = bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]; if (n) n.focus(); }
    });
  }
  // after the app opens, and whenever it's opened again (back from the background on a phone, a new tab, the next day)
  setTimeout(giftSoon, 4500);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { giftLater = false; clearTimeout(giftT); giftT = setTimeout(giftSoon, 2500); } });
  const SPARK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z"/></svg>';
  function revealProp(a){
    revealOn = true;
    const c = current(), wearNow = !!c && canWear(a), worn = !!c && wearOf(c).includes(a.id);
    const tints = tintsNow(), col = hexOk(tints[a.id]) ? tints[a.id] : ACC_DEF[a.id] || (c ? wearColor(c) : "");
    const o = document.createElement("div");
    o.className = "cpu cpu-" + rarityOf(a) + (still() ? " cpu-still" : ""); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "cpuName"); o.setAttribute("aria-describedby", "cpuHow");
    if (o.showPopover) o.setAttribute("popover", "manual");
    const sp = (x, y, d, z) => `<span class="cpu-spark" style="left:${x}%;top:${y}%;animation-delay:${d}s;width:${z}px;height:${z}px" aria-hidden="true">${SPARK}</span>`;
    const how = !c ? "Pick a companion to wear it." : worn ? "Your companion is wearing it now." : wearNow ? "Your companion can wear it now." : "It's in your companion's wardrobe.";
    o.innerHTML = `<div class="cpu-dim"></div><div class="cpu-box">
      <div class="cpu-stage" aria-hidden="true"><span class="cpu-rays"></span><span class="cpu-rays b"></span><span class="cpu-glow"></span>
        ${sp(8, 18, 0, 20)}${sp(84, 12, .5, 16)}${sp(90, 70, 1.1, 22)}${sp(4, 74, .8, 14)}${sp(48, -4, 1.4, 12)}
        <span class="cpu-prop"${col ? ` style="--cp-wear:${col}"` : ""}>${propIcon(a, tints)}</span></div>
      <span class="cpu-kick">${esc(a.kick || "New Accessory!")}</span><h2 class="cpu-name" id="cpuName">${esc(a.name)}</h2>${rarityTag(a)}
      <p class="cpu-how" id="cpuHow">${a.paid ? `<span class="cpu-did">Bought with ${esc(creditsTxt(a.paid))}.</span> ` : a.wheel ? `<span class="cpu-did">Won on the prize wheel.</span> ` : a.gift ? (a.proGift ? `<span class="cpu-did">${PRO_BADGE} A gift for being Studyboard Pro.</span> ` : `<span class="cpu-did">A gift from Studyboard.</span> `) : ""}${esc(how)}</p>
      ${a.proNext ? `<p class="cpu-next">${PRO_BADGE}<span>${giftProNow() ? "You'll get a gift every holiday this year." : "This year's other holiday gifts are for Pro."}</span></p>` : ""}
      <div class="cpu-acts">${wearNow && !worn ? `<button type="button" class="btn cpu-later" data-cpu="later">Later</button><button type="button" class="btn cpu-wear" data-cpu="wear">Put It On</button>` : `<button type="button" class="btn cpu-wear" data-cpu="later">${worn ? "Love It" : "Got It"}</button>`}</div></div>`;
    document.body.appendChild(o);
    try { if (o.showPopover) o.showPopover(); } catch (e) {}
    sbHaptic("success", {force: true}); if (!a.paid && !a.gift) sfxPlay("reveal", {rarity: rarityOf(a)});
    const back = document.activeElement;
    setTimeout(() => { const b = o.querySelector('[data-cpu="wear"]') || o.querySelector("[data-cpu]"); if (b) try { b.focus({preventScroll: true}); } catch (e) {} }, 60);
    let closed = false;
    const close = wear => {
      if (closed) return; closed = true;
      o.classList.add("cpu-out");
      setTimeout(() => { try { if (o.hidePopover && o.matches(":popover-open")) o.hidePopover(); } catch (e) {} o.remove(); }, still() ? 0 : 260);
      try { if (back && back.isConnected && back.focus) back.focus({preventScroll: true}); } catch (e) {}
      const cc = current();
      if (wear && cc && canWear(a)) { const now = wearOf(cc); setCfg({wear: {[cc.id]: now.filter(x => slotOf(x) !== slotOf(a.id)).concat(a.id)}}); curSig = ""; build(); try { refreshPicker(); } catch (e) {} }
      // the companion celebrates too
      if (act && cur) {
        hold(2200); act.eyes("happy"); act.motion("hop"); spawnFx("sparkle", 5);
        if (talkOn()) say(a.gift ? (wear ? `${a.hi || "Thank you!"} How do I look in my ${a.name}?` : `${a.hi || "Ooh!"} The ${a.name} is in my wardrobe whenever you want it.`) : wear ? `How do I look in the ${a.name}? Your hard work paid for it!` : `Ooh, the ${a.name}! It's in my wardrobe whenever you want it.`);
        later(() => act && act.eyes(mood === "doze" ? "sleepy" : "open"), 2000);
      }
      revealOn = false;
      if (a.after) setTimeout(() => { try { if (a.after === "picker") openPicker(); else if (a.after === "shop") styleShop("companions"); } catch (e) {} }, still() ? 0 : 300);
      revealT = setTimeout(revealSoon, 900);
    };
    o.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-cpu]"); if (b) close(b.dataset.cpu === "wear"); });
    o.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); close(false); return; }
      if (e.key === "Tab") { const bs = [...o.querySelectorAll("[data-cpu]")], i = bs.indexOf(document.activeElement); e.preventDefault(); const n = bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]; if (n) n.focus(); }
    });
  }
  // Checked as you go (not only at the daily hello)
  hook("render", () => { if (Date.now() - lastUnlockChk > 20000 && !document.hidden) setTimeout(checkUnlocks, 1500); });

  /* What to say on a tap */
  const shortT = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > (n || 26) ? s.slice(0, (n || 26) - 1).replace(/\s+\S*$/, "") + "..." : s; };
  // Spoken lines only name a task when the whole title fits
  const fitsT = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > 0 && t.length <= (n || 26); };
  const cleanT = s => String(s || "").replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  const openTasks = () => tasksArr().filter(t => t.status !== "done");
  function nearExam(days){
    const today = todayISO(), lim = addDays(today, days);
    return openTasks().filter(t => t.due && t.due >= today && t.due <= lim && /exam|quiz|test|midterm|final/i.test(t.type + " " + t.title)).sort((a, b) => a.due < b.due ? -1 : 1)[0] || null;
  }
  const streakN = () => { if (STREAK_HIDDEN) return 0; try { return shownStreak().cur || 0; } catch (e) { return 0; } };
  const focusToday = () => { try { return typeof SBSTATS !== "undefined" ? SBSTATS.focusMinutes(todayISO(), todayISO()) : 0; } catch (e) { return 0; } };
  function contextKinds(){
    const h = new Date().getHours(), k = [];
    if (typeof pomo !== "undefined" && pomo && pomo.running && pomo.mode === "focus") k.push("focus");
    if (BR.taskDone && Date.now() - BR.taskDone.at < 30 * 60000) k.push("task");
    if (nearExam(3)) k.push("exam");
    if (streakN() >= 2) k.push("streak");
    if (h >= 22 || h < 5 || focusToday() >= 180) k.push("rest");
    if (h >= 5 && h < 11) k.push("morning");
    if (h >= 18) k.push("evening");
    return k;
  }
  function memoryLines(){
    const out = [], n = streakN(), f = focusToday(), done = BR.taskDone, ex = nearExam(3);
    if (done && Date.now() - done.at < 30 * 60000) { if (fitsT(done.title)) out.push(`Woohoo! ${cleanT(done.title)} is done!`); }
    else {
      const y = addDays(todayISO(), -1);
      const t = tasksArr().find(x => x.status === "done" && x.doneAt && iso(new Date(x.doneAt)) === y);
      if (t && fitsT(t.title)) out.push(`You finished ${cleanT(t.title)} yesterday! Still proud!`);
    }
    if (n >= 2) out.push(`${n} days in a row! You're on a roll!`);
    if (f >= 60) out.push(`${Math.round(f / 6) / 10} hours of focus today! Amazing!`);
    if (ex) out.push(fitsT(ex.title, 22) ? `${cleanT(ex.title)} soon! You've totally got this!` : `Your ${/quiz/i.test((ex.type || "") + ex.title) ? "quiz" : "exam"} is coming up! You've got this!`);
    return out.filter(s => s.length <= 60);
  }
  let helloSaid = false;
  // Never the same line as last time
  function tapLine(){
    for (let n = 0; n < 8; n++) { const t = tapLineRaw(); if (t && SPEECH.ok(t)) return t; }
    for (const k of ["tap", "hello", "morning", "night", "pet", "done"]) { const t = pickFrom(cur.id + ":" + k, ownLines(k)); if (t) return t; }
    return "";
  }
  function tapLineRaw(){
    if (mood === "study" || mood === "doze") return pickFrom(cur.id + ":focus", ownLines("focus"));
    if (mood === "break") return pickFrom(cur.id + ":break", ownLines("break"));
    if (!helloSaid) { helloSaid = true; return pickFrom(cur.id + ":hello", ownLines("hello")); }
    const hr = new Date().getHours();
    if (hr >= 5 && hr < 11 && Math.random() < 0.3) return pickFrom(cur.id + ":morning", ownLines("morning"));
    const mem = memoryLines();
    if (mem.length && Math.random() < 0.35) return pickFrom("mem", mem);
    const h = new Date().getHours();
    if ((h >= 22 || h < 5) && Math.random() < 0.4) return pickFrom(cur.id + ":night", ownLines("night"));
    return pickFrom(cur.id + ":tap", ownLines("tap"));
  }
  // An idea to offer after a tap (never pushed)
  function ideaNow(){
    if (typeof pomo !== "undefined" && pomo && pomo.running) return null;
    if (dismissedIdea()) return null;
    const est = estIdea(); if (est) return est;
    try {
      const F = FOCUS || computeFocus(), top = F && F.ranked && F.ranked.find(x => x.alloc > 0 && x.t.status !== "done" && canDoNow(x.t) && !x.t.xs);
      if (top) return {text: fitsT(top.t.title, 30) ? `I picked ${cleanT(top.t.title)} for you! Focus on it together?` : "I picked your next task! Want to focus on it together?", action: "focus", taskId: top.t.id, local: true};
      const n = allDueCount(); if (n >= 5) return {text: `${n} flashcards are ready! Review them together?`, action: "review", local: true};
    } catch (e) {}
    return null;
  }
  // Tasks due in the next 2 weeks with no time estimate
  const EST_KEY = "studyboard:comp:est";
  const estCount = () => { try { return typeof SBEST !== "undefined" && SBEST ? SBEST.count() : 0; } catch (e) { return 0; } };
  const estAsked = () => { try { return localStorage.getItem(EST_KEY) === todayISO(); } catch (e) { return false; } };
  const estMark = () => { try { localStorage.setItem(EST_KEY, todayISO()); } catch (e) {} };
  function estIdea(force){
    const n = estCount(); if (!n || (estAsked() && !force)) return null;
    return {text: n === 1 ? "Ooh, one task due soon needs a time estimate! Want to add it together?" : `${n} tasks due soon need time estimates! Want to add them together? It's quick!`, action: "estimate", yes: "Add Times", local: true};
  }
  function ideaValid(i){
    if (!i) return false;
    if (i.action === "estimate") return estCount() > 0;
    if (i.action === "semester") return !!(window.SBSEM && SBSEM.ideaValid());
    if (i.action === "crunch") return !!(window.SBCRUNCH && SBCRUNCH.valid(i.week));
    if (i.action === "prep") return !!(window.SBPREP && SBPREP.ideaValid(i.taskId));
    if (i.action === "exam") return !!(window.SBEXAM && SBEXAM.ideaValid(i.taskId));
    if (i.action === "focus") return !!(i.taskId && state.tasks[i.taskId] && state.tasks[i.taskId].status !== "done" && canDoNow(state.tasks[i.taskId]));
    if (i.action === "review") { try { return allDueCount() > 0; } catch (e) { return false; } }
    if (i.action === "pro") return true;
    return false;
  }
  const IDEA_KEY = "studyboard:comp:idea";
  const dismissedIdea = () => { try { return localStorage.getItem(IDEA_KEY) === todayISO(); } catch (e) { return false; } };
  function runIdea(i){
    hideBubble();
    if (!i || !ideaValid(i)) return;
    if (i.action === "estimate") { estMark(); try { SBEST.open(false); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "semester") { try { SBSEM.runIdea(); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "crunch") { try { SBCRUNCH.openWeek(i.week, {focus: true}); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "prep") { try { SBPREP.runIdea(i.taskId); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "exam") { try { SBEXAM.study(i.taskId); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "focus") { try { openPomo(i.taskId); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "pro") { try { if (i.setup) aiSetupSheet(false); else PLAN.openSheet({work: "Studyboard AI Pro works through problems step by step and shows each step.", long: "Studyboard AI Pro writes full, detailed explanations from your own material."}[i.kind] || "Studyboard AI Pro handles questions that take several steps of reasoning."); } catch (e) { console.warn("companion idea", e); } }
    else if (i.action === "review") { try { startStudy(decksArr().filter(d => d.cards.some(cardDue)).map(d => d.id)); } catch (e) { ui.tab = "flashcards"; render(); } }
    if (act) { act.eyes("happy"); act.motion("hop"); later(() => act && act.eyes(mood === "doze" ? "sleepy" : "open"), 1200); }
  }
  function onBubbleClick(e){
    const b = e.target.closest("[data-cp]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const i = bubbleIdea;
    if (b.dataset.cp === "ask") { openAsk(); return; }
    if (b.dataset.cp === "yes") runIdea(i);
    else { try { if (i && i.action === "pro") {} else if (i && i.action === "estimate") estMark(); else if (i && i.action === "crunch") SBCRUNCH.dismiss(i.week); else localStorage.setItem(IDEA_KEY, todayISO()); } catch (err) {} hideBubble(); if (act) { act.eyes("happy"); later(() => act && act.eyes("open"), 900); } }
  }

  /* The AI layer (optional) */
  // The AI is only asked when the student asks the companion something (Ask Me). Its chatter (taps, idle, after a task or a focus
  // session, greetings) is always its own built-in lines (ownLines, GENERIC, memoryLines): it used to ask the AI for a day of lines and
  // for lines for each moment, which sent a summary of the day with no visible gain
  const AI_KEY = "studyboard:comp:ai", LITE_MAX = 50, PAID_MAX = 4;
  const LITE = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"].filter(m => typeof AI_MODELS === "undefined" || AI_MODELS.includes(m));
  const aiRead = () => { try { const s = JSON.parse(localStorage.getItem(AI_KEY) || "{}"); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  const aiWrite = s => { try { localStorage.setItem(AI_KEY, JSON.stringify(s)); } catch (e) {} };
  const today0 = s => { const d = todayISO(); if (s.day !== d) { s.day = d; s.n = 0; s.used = {}; } return s; };
  function aiSeen(){ const s = aiRead(); s.seen = Date.now(); aiWrite(s); }
  // (what the old AI-written lines left behind)
  { const s = aiRead(); if (s.plan || s.moments || s.queue) { delete s.plan; delete s.moments; delete s.queue; delete s.weekDay; aiWrite(s); } }
  addEventListener("pagehide", aiSeen);
  const smartOn = () => cfg().ai !== false;
  function aiMode(){
    try {
      if (!smartOn()) return "";
      const a = autoState(); if (!a.on) return "";
      if (aiSbMode(a.cfg)) return "studyboard";
      return a.cfg && a.cfg.provider === "gemini" && isFreeModel(a.cfg.provider, a.cfg.model) && a.cfg.key && LITE.length ? "lite" : "paid";
    } catch (e) { return ""; }
  }
  const autoOn = () => { try { return !!autoState().on; } catch (e) { return false; } };
  const aiMax = () => aiMode() === "paid" ? PAID_MAX : LITE_MAX;
  const aiPaused = s => (s.pauseUntil || 0) > Date.now();
  function aiRoom(s, gap){
    if (!isOn() || !cur || document.hidden || navigator.onLine === false) return false;
    const m = aiMode(); if (!m) return false;
    today0(s);
    if (aiPaused(s) || (s.n || 0) >= aiMax()) return false;
    if (Date.now() - (s.last || 0) < gap) return false;
    return m;
  }
  const BAD = /\b(fail\w*|lazy|stupid|dumb|disappoint\w*|should have|behind|blood|needle\w*|inject\w*|patient\w*|diagnos\w*|death|die|dying|kill\w*|suicid\w*|shame\w*|guilt\w*|hate|worthless|weight|diet)\b/i;
  const BAD_ASK = /\b(stupid|dumb|lazy|worthless|shame\w*|guilt\w*|hate|suicid\w*|kill yourself)\b/i;
  function cleanLine(s, max, bad){
    if (typeof s !== "string") return "";
    let t = s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s*[‒-―]\s*/g, ", ").replace(/^\s*[-*•]+\s*/, "").replace(/\s+/g, " ").trim().replace(/^["'“‘]+|["'”’]+$/g, "").trim();
    if (!t || t.length > (max || 60)) return "";
    if (/https?:|www\.|[<>{}`\\]|\*\*/.test(t) || (bad || BAD).test(t)) return "";
    t = t.replace(/!{2,}/g, "!");
    if ((t.match(/!/g) || []).length > 3 || /\.\.\.|…|[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(t)) return "";
    return t;
  }
  function cleanIdea(d, refs){
    if (!d || typeof d !== "object" || (d.action !== "focus" && d.action !== "review")) return null;
    const text = cleanLine(d.text, 70), taskId = d.action === "focus" ? refs[String(d.ref || "").trim()] : null;
    return text && (d.action === "review" || taskId) ? {text, action: d.action, taskId} : null;
  }
  const ASK_SCREEN_SCHEMA = {type: "OBJECT", properties: {
    answer: {type: "STRING", description: "A clear answer about what's on screen, 1 to 4 short sentences, under 600 characters"},
    action: {type: "STRING", enum: ["focus", "review", "none"]},
    ref: {type: "STRING"}
  }, required: ["answer"]};
  const ASK_SCHEMA = {type: "OBJECT", properties: {
    answer: {type: "STRING", description: "One or two short sentences, under 200 characters, in character"},
    action: {type: "STRING", enum: ["focus", "review", "none"], description: "Offer to start a focus on a task (with ref) or a flashcard review, only if it answers the question"},
    ref: {type: "STRING", description: "t1, t2 or t3 for a focus action"}
  }, required: ["answer"]};
  // The small, privacy-minded summary
  function aiSummary(){
    const now = new Date(), h = now.getHours(), today = todayISO(), week = addDays(today, 7);
    const open = openTasks();
    const dueToday = open.filter(t => t.due === today).length, dueWeek = open.filter(t => t.due && t.due >= today && t.due <= week).length, overdue = open.filter(t => t.due && t.due < today).length;
    const next = open.filter(t => t.due && t.due >= today).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0).slice(0, 3);
    const refs = {};
    const nextLines = next.map((t, i) => { refs["t" + (i + 1)] = t.id; const c = courseOf(t.courseId); return `t${i + 1} | ${shortT(t.title, 60)} | ${c ? shortT(courseLabel(c), 24) : "no course"} | ${t.type || "task"} | due ${t.due}`; });
    const since = Date.now() - 2 * 864e5;
    const recent = tasksArr().filter(t => t.status === "done" && t.doneAt && t.doneAt >= since).sort((a, b) => b.doneAt - a.doneAt).slice(0, 3).map(t => shortT(t.title, 50));
    let week7 = 0; try { week7 = SBSTATS.focusMinutes(addDays(today, -6), today); } catch (e) {}
    const ex = nearExam(14);
    const part = h < 5 ? "late night" : h < 11 ? "morning" : h < 14 ? "midday" : h < 18 ? "afternoon" : h < 22 ? "evening" : "late night";
    const skin = SKINS.find(s => s.id === skinId());
    const text = [
      `Time: ${now.toLocaleDateString("en-US", {weekday: "long"})}, ${part} (${pad(h)}:00).`,
      `Companion: ${nameOf(cur)}, a ${cur.kind || "little friend"} in the ${skin ? skin.name : "plain"} theme. Personality: ${cur.bio || ""} Its usual lines sound like: ${ownLines("tap").slice(0, 3).join(" / ")}`,
      `Tasks: ${dueToday} due today, ${dueWeek} due in the next 7 days, ${overdue} overdue.`,
      `Next deadlines:\n${nextLines.join("\n") || "none"}`,
      `Finished in the last 2 days: ${recent.join("; ") || "nothing yet"}.`,
      `${STREAK_HIDDEN ? "" : `Study streak: ${streakN()} days. `}Focus today: ${focusToday()} min. Focus this week: ${week7} min.`,
      `Nearest exam or quiz: ${ex ? `${shortT(ex.title, 50)} in ${Math.max(0, Math.round((parse(ex.due) - parse(today)) / 864e5))} days` : "none in the next 2 weeks"}.`
    ].join("\n");
    return {text, refs, dueWeek};
  }
  const VOICE = `You are the voice of a small, cute study companion character who lives in a student planner app used by students of all subjects. You get a summary of the student's day and the character's personality. Reply with JSON only.
Rules for every line: natural spoken English with lots of genuine enthusiasm, like the student's biggest, most excited fan. Bubbly, upbeat and celebratory, with the character's personality and its own little sounds where they fit (one per line at most). Exclamation marks are welcome (one or two per line). Celebrate finished work BIG. During focus sessions and late at night, stay excited but softer. Short and clear: every line must make sense on its own, with no inside jokes, no strained or forced puns (a light pun only if it lands instantly), no slang or meme speak, no baby talk, no flirting. Keep it friendly and clean: nothing sexual or suggestive (no double meanings), no insults or teasing the student, no stereotypes, nothing about alcohol, drugs, violence or death. Never nag, never guilt, never mention failing, being behind, grades or weight. No em dashes or en dashes, no ellipses, no lists, no emoji, no quotes, plain text only.
Good examples: "WOO! That's one off the list!" "Bio quiz tomorrow! Quick card round together?" "Good morning! Let's make today awesome!" "Go go go! I'm cheering right here!" "It's late! Rest is a win too."`;
  const ASK_SYSTEM = VOICE + `
The student typed a short question to the companion. Answer in one or two short sentences, under 200 characters, in character and full of excitement to help. Use the summary for questions about what to do next (suggest one of the next deadlines, and set action "focus" with its ref, or "review" for flashcards). If they ask to be quizzed, ask one short study question that fits one of their courses or deadlines, and don't give the answer yet. Be accurate and gentle; for anything about their health, safety or real clinical decisions, kindly suggest they talk to their instructor or a professional. Don't make things up about their schedule. If a block "FOUND IN THEIR FILES, NOTES AND CARDS" is given, answer questions about their files, notes, flashcards or course material from it, and say so if it does not have the answer (up to 3 short sentences, under 380 characters, for those).`;

  const ASK_SCREEN_SYSTEM = VOICE + `
The student is asking about what's on their screen in Studyboard (a flashcard, a task, a note, a file, or a page), shown between triple quotes. Answer about that content: explain it simply, summarize it, say what an assignment is asking for, or (if they ask to be quizzed) ask one short question about it without giving the answer. Plain sentences, up to 4, under 600 characters, still warm and in character but clear first. Be accurate. Only use what's shown plus well-established general knowledge; if the screen doesn't say, tell them to check with their instructor or the course materials. For anything about real patients, medication doses for a real person, or their own health, kindly suggest they talk to their instructor or a professional. Never invent due dates, marks or rubric details.`;
  // The free-tier call
  async function liteCall({system, text, schema, maxTokens}){
    const a = autoState(), key = a && a.cfg && a.cfg.keys && a.cfg.keys.gemini;
    if (!key) throw aiErr("nokey", "No Gemini key");
    let limited = 0, daily = false, lastErr = null;
    for (const m of LITE) {
      let res;
      try {
        res = await fetchT(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {method: "POST", headers: {"Content-Type": "application/json", "x-goog-api-key": key},
          body: JSON.stringify({contents: [{role: "user", parts: [{text}]}], systemInstruction: {parts: [{text: system}]}, generationConfig: {responseMimeType: "application/json", responseSchema: schema, temperature: 0.8, maxOutputTokens: maxTokens || 1500}})}, 30000);
      } catch (e) { throw aiErr("offline", "offline"); }
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        const cand = j.candidates && j.candidates[0];
        const data = cand ? aiParseJson(((cand.content && cand.content.parts) || []).filter(p => !p.thought).map(p => p.text || "").join("")) : null;
        if (data) return {data, model: m};
        lastErr = aiErr("bad", "garbled"); continue;
      }
      const msg = await errMsg(res);
      if (res.status === 429) { limited++; if (/day|daily|per ?day|quota/i.test(msg)) daily = true; continue; }
      if (res.status === 401 || res.status === 403) throw aiErr("key", "key");
      lastErr = aiErr(res.status >= 500 ? "busy" : "http", msg || String(res.status));
    }
    if (limited) throw Object.assign(aiErr("limit", "limit"), {daily});
    throw lastErr || aiErr("http", "failed");
  }
  // One call, counted against the companion's own budget
  let aiBusy = false;
  async function aiRun(kind, build){
    const s = aiRead();
    let mode = aiRoom(s, 0);
    if (kind === "ask" && askMode() === "manual" && isOn() && cur && !aiPaused(s) && navigator.onLine !== false) mode = "manual";
    if (!mode || aiBusy) return null;
    if (mode === "paid") return null;
    if (mode !== "manual") s.n = (s.n || 0) + 1;
    s.last = Date.now(); s.calls = (s.calls || []).concat({at: Date.now(), kind}).slice(-60); aiWrite(s);
    aiBusy = true;
    const req = build();
    try {
      const r = mode === "lite" ? await liteCall(req) : await aiCall({quiet: true, task: mode === "studyboard" ? "explain" : "rewrite", auto: mode !== "manual", fast: true, maxTokens: req.maxTokens || 2000, temperature: 0.8, schema: req.schema, system: req.system, parts: [{text: req.text}]});
      const s2 = aiRead(); delete s2.err; s2.model = r && r.model; aiWrite(s2);
      return r && r.data;
    } catch (e) {
      const s2 = aiRead(); s2.err = (e && e.code) || "error";
      if (e && e.code === "limit") { const t = new Date(); t.setHours(24, 5, 0, 0); s2.pauseUntil = e.daily ? t.getTime() : Date.now() + 15 * 60000; }
      if (e && e.code === "key") s2.pauseUntil = Date.now() + 6 * 3600000;
      aiWrite(s2);
      return null;
    } finally { aiBusy = false; }
  }
  // Ask Me
  // Ask Me works with any AI: free Gemini and Studyboard AI Pro share the daily allowance for lines; with another key (Claude, ChatGPT, or
  // Gemini with automatic AI off) each question is an ordinary request the student makes, on their own key
  const askMode = () => { const m = aiMode(); if (m === "lite" || m === "studyboard") return m; try { return smartOn() && aiReady() ? "manual" : ""; } catch (e) { return ""; } };
  const linesAsk = () => { const s = aiRead(), m = askMode(); return !!m && !aiPaused(s) && (m === "manual" || (today0(s).n || 0) < LITE_MAX) && navigator.onLine !== false; };
  // Ask is the student's own request: with AI set up it's always there (it doesn't share the companion's daily lines,
  // or stop when they're paused or Ask Me is off). Without AI, the bubble still offers it, and it opens AI setup.
  const aiSetUp = () => { try { return aiReady(); } catch (e) { return false; } };
  const askAvailable = () => navigator.onLine !== false && (aiSetUp() || linesAsk());
  function askShown(){ return navigator.onLine !== false; }
  async function aiAsk(q, sc){
    const clean = String(q).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
    if (!clean) return null;
    const viaAssist = !!window.SBASSIST && (!sc || sc.kind !== "Task") && aiSetUp();
    if (!viaAssist && !linesAsk()) return {why: aiPaused(aiRead()) ? "I'm out of answers for today. Ask me again tomorrow?" : "Ask Me needs to be on, with AI set up (Settings, AI Features)."};
    const s0 = aiRead();
    if (Date.now() - (s0.lastAsk || 0) < 8000) return {why: "One sec, I'm still thinking. Ask again in a moment?"};
    for (let i = 0; aiBusy && i < 80; i++) await new Promise(r => setTimeout(r, 250));
    { const s1 = aiRead(); s1.lastAsk = Date.now(); aiWrite(s1); }
    // With AI set up, Ask can find anything in the app, knows the page the student is on, and proposes changes they confirm
    // (98-assist.js). The task sheet's own Ask box stays a plain answer, so it never leaves the task.
    if (viaAssist) {
      try {
        const t0 = Date.now(), res = await SBASSIST.ask(clean, {extra: sc && sc.text ? `${sc.kind}: ${sc.label}\n${sc.text}` : ""});
        // (an answer the app had at once still takes a moment, like someone reading the question first)
        { const w = 1000 + Math.random() * 800 - (Date.now() - t0); if (w > 0 && !(window.__SB_TEST && !window.__SB_PACE)) await new Promise(r => setTimeout(r, w)); }
        const answer = cleanLine(res.answer, 650, BAD_ASK) || (res.changes.length ? "Here's the change. Check it, then tap Apply." : res.show.length ? "Here it is!" : "");
        if (!answer) return {why: ""};
        // (too hard for Studyboard AI Free: the bubble's button goes to Pro, or to AI Settings when they have it)
        if (res.pro && !res.pro.quiet) return {answer, idea: {action: "pro", setup: !!res.pro.setup, kind: res.pro.kind, yes: res.pro.setup ? "AI Settings" : "See Pro"}};
        return {answer, idea: null, go: res.changes.length || res.show.length ? shown => SBASSIST.act(res, {shown}) : null};
      } catch (e) { return {why: clip((e && e.message) || "I couldn't answer that just now. Try again in a bit?", 160)}; }
    }
    let sum;
    const screen = sc && sc.text ? `\n\nOn the student's screen right now (${sc.kind}: ${sc.label}):\n"""\n${sc.text}\n"""` : "";
    let found = ""; if (!screen) { try { const R = window.SBSEARCH ? await SBSEARCH.retrieve(clean, {max: 4, chars: 800, readWait: 3}) : null; if (R && R.text) found = `\n\nFOUND IN THEIR FILES, NOTES AND CARDS:\n"""\n${R.text}\n"""`; } catch (e) {} }
    const d = await aiRun("ask", () => { sum = aiSummary(); return {system: screen ? ASK_SCREEN_SYSTEM : ASK_SYSTEM, text: `${sum.text}${screen}${found}\n\nThe student asks: ${clean}`, schema: screen ? ASK_SCREEN_SCHEMA : ASK_SCHEMA, maxTokens: screen ? 1400 : 600}; });
    if (!d) { const s = aiRead(); return {why: s.err === "limit" ? "I've used up my thinking for now. Ask me again later?" : s.err === "offline" ? "I need the internet for that one. Try again soon?" : ""}; }
    const answer = aiWholeSentence(cleanLine(d.answer, screen ? 650 : found ? 400 : 220, BAD_ASK));
    if (!answer) return {why: ""};
    const idea = cleanIdea({text: d.action === "focus" ? "Start a focus on it?" : "Review some flashcards?", action: d.action, ref: d.ref}, sum.refs);
    return {answer, idea: idea && ideaValid(idea) ? Object.assign(idea, {yes: d.action === "focus" ? "Start Focus" : "Review"}) : null};
  }
  function aiUsage(){ const s = today0(aiRead()); return {n: s.n || 0, max: aiMax(), paused: aiPaused(s), mode: aiMode()}; }

  /* Pointer: tap, hover, long press, right click, and drag and drop (pick it up, carry it anywhere on the page, and it plops
     down where it's let go; never over the side menu). In its phone tab-bar seat and the Companion page's ring it stays put. */
  let press = null, looking = false, lookT = 0, lastHover = 0, suppressUntil = 0;
  function onDown(e){
    if (!box || e.button > 0 || !ours(e.clientX, e.clientY)) return;
    e.preventDefault(); e.stopPropagation();
    suppressUntil = performance.now() + 900;
    press = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, lp: setTimeout(() => { if (press && !press.moved) { press.done = true; openPicker(); } }, 560)};
  }
  function onMove(e){
    if (press && e.pointerId === press.id) {
      if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { press.moved = true; clearTimeout(press.lp); dragStart(e); }
      if (press.drag) { e.preventDefault(); dragTo(e); }
      return;
    }
    if (!act || !box || box.hidden) return;
    const dragging = e.buttons > 0;
    if (e.pointerType === "touch" && !dragging) return;
    if (e.timeStamp - lastHover < 50) return; lastHover = e.timeStamp;
    const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * (cur.eyes.y / VB);
    const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
    if (mood === "idle" || mood === "break") {
      if (d < 347 || dragging) { looking = true; act.look(Math.max(-1, Math.min(1, dx / 140)), Math.max(-1, Math.min(1, dy / 140))); clearTimeout(lookT); lookT = setTimeout(() => { looking = false; if (act && (mood === "idle" || mood === "break")) act.look(0, 0); }, 2600); }
      else if (looking) { looking = false; act.look(0, 0); }
    }
    if (dragging) return;
    const over = d < r.width && ours(e.clientX, e.clientY);
    document.documentElement.classList.toggle("cp-hover", over);
    if (over && !box.classList.contains("cp-hov")) { box.classList.add("cp-hov"); if (!busy() && mood === "idle") act.mouth("smile"); }
    else if (!over && box.classList.contains("cp-hov")) { box.classList.remove("cp-hov"); if (!busy() && mood === "idle") act.mouth("neutral"); }
  }
  function onUp(e){
    if (!press || e.pointerId !== press.id) return;
    const p = press; press = null; clearTimeout(p.lp);
    e.preventDefault(); e.stopPropagation();
    if (p.drag) { dragDrop(p); return; }
    if (!p.done && !p.moved && e.type !== "pointercancel") react();
  }
  // Drag and drop (and throwing: let go while it's moving fast and it flies on, bouncing off the screen's edges and the side menu)
  const canDrag = () => !!(box && cur && act && box.dataset.x && spotKind !== "dock" && spotKind !== "slot" && !dockFrozen());
  // On whole screen pixels: between two of them its picture would be blurred
  const dragSnap = (v, z) => { const q = z * (window.devicePixelRatio || 1); return Math.round(v * q) / q; };
  // How far it may be carried: measured once as it's picked up, not every frame (each time laid out the whole page again)
  function dragBounds(){
    const px = +box.dataset.px || sizePx(cur), rg = dropRange(px, true), g = geometry(), e = vext || measureArt() || DEF_ART;
    // lifted and leaning, it's kept a little clear of the side menu (let go there, it settles into its own spot: dragDrop)
    if (g.side && !g.rtl) rg.L = Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, g.side + 6 - px * e.l));
    if (g.rtl && g.sideR !== Infinity) rg.R = Math.max(rg.L, Math.min(rg.R, g.sideR - 6 - px * e.r));
    return rg;
  }
  // (the window changed size mid-drag: measured again on the next frame)
  addEventListener("resize", () => { if (press && press.drag) press.drag.b = null; });
  function dragStart(e){
    if (!canDrag()) return;
    const z = zf(), px = +box.dataset.px || sizePx(cur);
    let x = parseFloat(box.style.left) || +box.dataset.x || 0, y = parseFloat(box.style.top) || +box.dataset.y || 0;
    // caught mid-move (on its way somewhere, or still flying from a throw): picked up from where it's drawn, not where it's headed
    if (travelAnim || glideAnim || throwAnim || box.getAnimations().length) { const c = drawnCentre(); x = c.x - px / 2; y = c.y - px / 2; }
    stopTravel();
    if (glideAnim) { const g = glideAnim; glideAnim = null; glideEnd = 0; try { g.cancel(); } catch (err) {} }
    if (throwAnim) { const t = throwAnim; throwAnim = null; try { t.cancel(); } catch (err) {} }
    box.getAnimations().forEach(a => { try { a.cancel(); } catch (err) {} });
    x = dragSnap(x, z); y = dragSnap(y, z);
    box.style.left = x + "px"; box.style.top = y + "px";
    try { act.stopAll(); } catch (err) {}
    hideBubble(); hold(1e6);
    // held by the point first pressed (the pointer has moved a little by the time it counts as a drag)
    press.drag = {ox: press.x / z - x, oy: press.y / z - y, vx: 0, lx: e.clientX, raf: 0, ev: null, trail: [{t: performance.now(), x, y}], box, x, y, x0: x, y0: y, z, b: dragBounds(), tilt: 0};
    try { const hit = box.querySelector(".cp-hit"); if (hit && hit.setPointerCapture) hit.setPointerCapture(e.pointerId); } catch (err) {}
    box.classList.remove("cp-duck", "cp-plop", "cp-fly"); box.classList.add("cp-drag");
    document.documentElement.classList.add("cp-grabbing"); document.documentElement.classList.remove("cp-hover");
    act.eyes("open"); act.mouth("open"); act.look(0, 0.4);
    touchSnd("compLift");
  }
  function dragTo(e){
    const d = press.drag; d.ev = {x: e.clientX, y: e.clientY, t: e.timeStamp || performance.now()};
    if (d.raf) return;
    d.raf = requestAnimationFrame(() => {
      d.raf = 0; if (!press || press.drag !== d || !d.ev) return;
      if (!d.b) { d.z = zf(); d.b = dragBounds(); }
      // drawn anew while it's held (its art arrived, or its name changed): the new one is carried on from here
      if (d.box !== box) { d.box = box; box.style.left = d.x0 + "px"; box.style.top = d.y0 + "px"; box.classList.add("cp-drag"); }
      const z = d.z, rg = d.b;
      const x = Math.min(Math.max(rg.L, rg.R), Math.max(rg.L, d.ev.x / z - d.ox)), y = Math.min(Math.max(rg.T, rg.B), Math.max(rg.T, d.ev.y / z - d.oy));
      d.x = x; d.y = y;
      // it slides by translate, which needs no new layout; left/top are set where it's let go (dragDrop)
      box.style.translate = (dragSnap(x, z) - d.x0) + "px " + (dragSnap(y, z) - d.y0) + "px";
      // where it's been lately, for the speed it's let go at
      const now = performance.now(); d.trail.push({t: now, x, y}); while (d.trail.length > 2 && now - d.trail[0].t > 110) d.trail.shift();
      // it sways with the way it's carried
      d.vx = d.vx * 0.7 + (d.ev.x - d.lx) * 0.3; d.lx = d.ev.x;
      // (set on the drawing itself, and only when it shows: every change draws the companion again)
      const tilt = still() ? 0 : Math.max(-14, Math.min(14, d.vx * 1.2));
      if (Math.abs(tilt - d.tilt) >= 0.75) { d.tilt = tilt; const rig = box.querySelector(".cp-breathe>.cp-svg>.cp-rig"); if (rig) rig.style.rotate = f1(tilt) + "deg"; }
    });
  }
  // Its flight from (x, y) at (vx, vy) pixels a frame: gravity, a little air, bounces off the walls, the top and the floor, then a slide
  // to a stop on the floor. Every point is kept inside the bounds. Returns the frames and where it ends.
  function flight(x, y, vx, vy, b){
    const pts = [], hits = []; let onFloor = false;
    for (let i = 0; i < 150; i++) {
      vy += onFloor ? 0 : 1.3; vx *= onFloor ? 0.74 : 0.975;
      x += vx; y += vy;
      if (x < b.L) { x = b.L; hits.push({i, wall: "l", v: Math.abs(vx)}); vx = -vx * 0.55; } else if (x > b.R) { x = b.R; hits.push({i, wall: "r", v: Math.abs(vx)}); vx = -vx * 0.55; }
      if (y < b.T) { y = b.T; hits.push({i, top: true, v: Math.abs(vy)}); vy = -vy * 0.4; }
      if (y >= b.F) { y = b.F; if (vy > 4) { hits.push({i, floor: true, big: vy > 12}); vy = -vy * 0.32; onFloor = false; } else { if (!onFloor) hits.push({i, floor: true}); vy = 0; onFloor = true; } }
      pts.push({x, y, air: !onFloor, vx});
      if (onFloor && Math.abs(vx) < 0.25) break;
    }
    return {pts, hits, x, y};
  }
  // Let go: it falls (or flies, if thrown) down to the floor it always stands on, level with the Add button, and stays where it lands
  // on this page. A new page moves it out of the way only if it would cover something there (choose1, userHold).
  function dragDrop(p){
    const d = p.drag; if (d.raf) cancelAnimationFrame(d.raf);
    suppressUntil = performance.now() + 400;
    document.documentElement.classList.remove("cp-grabbing");
    const px = +box.dataset.px || sizePx(cur), f = fabRect(), rg = range(px, true), dr = dropRange(px, true);
    const x0 = d.x, y0 = d.y;
    const B = {L: dr.L, R: Math.max(dr.L, dr.R), T: rg.T, F: Math.round(Math.min(f.bottom - px * (112 / 120), Math.max(rg.T, rg.B)))};
    // the speed it was let go at (pixels a millisecond, over its last tenth of a second)
    const tr = d.trail || [], a0 = tr[0], a1 = tr[tr.length - 1], dt = a0 && a1 ? Math.max(16, a1.t - a0.t) : 1e9;
    let vx = a0 && performance.now() - a1.t < 90 ? (a1.x - a0.x) / dt : 0, vy = a0 && performance.now() - a1.t < 90 ? (a1.y - a0.y) / dt : 0;
    // it's heavier than the pointer: a throw takes a quick flick, and it keeps only part of the hand's speed (at most a modest top speed)
    const sp = Math.hypot(vx, vy), keep = 0.5, cap = 1.6;
    vx *= keep; vy *= keep; { const s2 = sp * keep; if (s2 > cap) { vx *= cap / s2; vy *= cap / s2; } }
    const thrown = sp > 0.9 && !still() && !document.hidden && !!box.animate;
    // how it's drawn at the moment it's let go (lifted 14px, leaning, a touch bigger: the cp-drag class), so its fall or flight starts
    // from exactly there instead of jumping
    const tilt = d.tilt, held = `rotate(${f1(tilt)}deg) scale(1.06)`;
    // (cp-plop has no transition for the lift, so the lift goes in the same frame the fall or flight takes over: not eased out on top of it)
    box.classList.add("cp-plop"); box.classList.remove("cp-drag"); box.style.translate = "";
    { const rig = box.querySelector(".cp-breathe>.cp-svg>.cp-rig"); if (rig) rig.style.rotate = ""; }
    let x, y, ms, frames = null, path = null;
    if (thrown) {
      // in flight it spins, so its walls stand a little further in (the drawing leans past its box as it turns); it lands back on the floor's own range
      const g = geometry(), e = vext || measureArt() || DEF_ART, inset = Math.round(px * 0.1);
      const W = Object.assign({}, B, {L: Math.min(B.R, (g.side && !g.rtl ? Math.max(B.L, g.side + 6 - px * e.l) : B.L) + inset), R: Math.max(B.L, (g.rtl && g.sideR !== Infinity ? Math.min(B.R, g.sideR - 6 - px * e.r) : B.R) - inset)});
      // (a wall is never behind where it starts: let go close to one, it doesn't get pushed off it first)
      W.L = Math.min(W.L, x0); W.R = Math.max(W.R, x0); W.T = Math.min(W.T, y0 - 14);
      path = flight(x0, y0 - 14, vx * 16, vy * 16, W);
      x = Math.round(path.x); y = Math.round(path.y); ms = path.pts.length * 16;
      // it carries on from its lean and its slightly bigger size, easing back to its own size in the first few frames
      let rot = tilt;
      frames = [{transform: `translate(${f1(x0 - x)}px,${f1(y0 - 14 - y)}px) ${held}`}].concat(path.pts.map((q, k) => {
        rot = q.air ? Math.max(-20, Math.min(20, rot + q.vx * 0.9)) : rot * 0.6;
        const sc = k < 8 ? 1 + 0.06 * (1 - (k + 1) / 8) : 1;
        return {transform: `translate(${f1(q.x - x)}px,${f1(q.y - y)}px) rotate(${f1(rot)}deg) scale(${f1(sc)})`, offset: (k + 1) / (path.pts.length + 1)};
      })).concat([{transform: "translate(0px,0px) rotate(0deg) scale(1)"}]);
    } else {
      x = Math.round(Math.min(B.R, Math.max(B.L, x0))); y = B.F;
      // let go right by the side menu: it settles into its own spot there
      if (x - B.L < 8) x = Math.round(B.L); else if (B.R - x < 8 && geometry().rtl) x = Math.round(B.R);
      ms = Math.round(Math.min(650, 160 + Math.sqrt(Math.max(0, y - y0)) * 22));
    }
    busyUntil = performance.now() + ms + 600;
    box.style.left = x + "px"; box.style.top = y + "px"; box.dataset.x = x; box.dataset.y = y; box.dataset.spot = "ground"; spotKind = "ground";
    homeSig = [x, y, px].join(",");
    // it stays where it lands on this page, and all of it can be tapped and picked up there (even in front of a button)
    atGap = false; userHold = {tab: typeof ui !== "undefined" ? ui.tab : "", x, y}; userSpot = {x, y};
    const landed = () => { const b = front && front.querySelector(".cp-bubble.on"); if (b) placeBubble(b); fitHitSoon(); };
    // squashed or stretched from its feet (93% of the way down), written as a move and a size: a moving transform-origin can't be left
    // to the graphics card, so every frame waited for the page
    const squash = (dy, sx, sy) => `translate(0px,${f1(dy + (1 - sy) * 0.43 * px)}px) scale(${sx},${sy})`;
    const plop = () => {
      if (!box || still() || document.hidden || !box.animate) { if (box) box.classList.remove("cp-plop"); landed(); return; }
      box.classList.add("cp-plop");
      const flyer = box, a = box.animate([
        {transform: squash(0, 1.16, 0.82), easing: "ease-out"},
        {transform: squash(-6, 0.95, 1.06), offset: 0.5, easing: "ease-in"},
        {transform: squash(0, 1.03, 0.97), offset: 0.8},
        {transform: squash(0, 1, 1)}
      ], {duration: 380});
      flyer.classList.add("cp-fly");
      a.onfinish = a.oncancel = () => { flyer.classList.remove("cp-fly"); if (box) box.classList.remove("cp-plop"); landed(); };
    };
    if (thrown) {
      const me = throwAnim = box.animate(frames, {duration: ms, easing: "linear"}), flyer = box;
      flyer.classList.add("cp-fly");
      followBubble();
      // a puff where it hits the floor or bumps a wall on the way
      // a puff and a sound where it hits the floor, bumps a wall or the top of the screen on the way
      const vw = document.documentElement.clientWidth || winW();
      path.hits.forEach(h => later(() => {
        if (throwAnim !== me) return;
        const q = path.pts[h.i];
        if (h.floor) { puff(q.x + px * 0.5, q.y + px * 0.92, h.big); touchSnd("compDrop"); return; }
        if (h.top) puff(q.x + px * 0.5, q.y + px * 0.12); else puff(q.x + (h.wall === "l" ? px * 0.12 : px * 0.88), q.y + px * 0.5);
        if (h.v >= 2) touchSnd("compBump", {v: 0.3 + Math.min(1, h.v / 22) * 0.55, x: (q.x + px * 0.5) / vw});
      }, h.i * 16));
      me.onfinish = () => { flyer.classList.remove("cp-fly"); if (throwAnim !== me) return; throwAnim = null; plop(); };
      me.oncancel = () => { flyer.classList.remove("cp-fly"); if (throwAnim === me) throwAnim = null; if (box) box.classList.remove("cp-plop"); };
    } else if (!still() && !document.hidden && box.animate) {
      box.classList.add("cp-plop");
      // (it starts where it's drawn: if it settles a little sideways, onto the floor's range or into its spot by the menu, it slides there as it falls)
      const up = -(y - y0) - 14, dx = x0 - x, land = ms / (ms + 380);
      const flyer = box, a = box.animate([
        {transform: `translate(${f1(dx)}px,${f1(up)}px) ${held}`, easing: "cubic-bezier(.45,0,.9,.6)"},
        {transform: squash(0, 1.16, 0.82), offset: land, easing: "ease-out"},
        {transform: squash(-6, 0.95, 1.06), offset: land + (1 - land) * 0.5, easing: "ease-in"},
        {transform: squash(0, 1.03, 0.97), offset: land + (1 - land) * 0.8},
        {transform: squash(0, 1, 1)}
      ], {duration: ms + 380});
      flyer.classList.add("cp-fly");
      a.onfinish = a.oncancel = () => { flyer.classList.remove("cp-fly"); if (box) box.classList.remove("cp-plop"); landed(); };
      later(() => { const feet = y + px * 0.92; puff(x + px * 0.28, feet); puff(x + px * 0.72, feet); touchSnd("compDrop"); }, ms);
    } else { box.classList.remove("cp-plop"); landed(); touchSnd("compDrop"); }
    act.eyes("happy"); act.mouth(thrown ? "open" : "smile");
    later(() => { if (act && !press) { act.eyes("open"); if (mood === "idle") act.mouth("neutral"); } }, ms + 900);
    fitHitSoon();
  }
  document.addEventListener("pointerdown", e => {
    noteInput();
    if (box && !box.hidden && !(box.contains(e.target)) && !(front && front.contains(e.target))) { if (bubbleIdea) hideBubble(); if (mood === "idle" && Math.random() < 0.6) glanceAt(e.clientX, e.clientY, 1400); }
    onDown(e);
  }, true);
  document.addEventListener("pointermove", onMove, {capture: true, passive: false});
  document.addEventListener("pointerup", onUp, true);
  document.addEventListener("pointercancel", onUp, true);
  document.addEventListener("click", e => { if (performance.now() < suppressUntil && box && e.detail !== 0) { const r = box.getBoundingClientRect(); if (e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20) { e.preventDefault(); e.stopPropagation(); suppressUntil = 0; } } }, true);
  document.addEventListener("touchstart", e => { const t = e.touches[0]; if (t && e.touches.length === 1 && ours(t.clientX, t.clientY)) e.preventDefault(); }, {capture: true, passive: false});
  document.addEventListener("contextmenu", e => { if (ours(e.clientX, e.clientY)) { e.preventDefault(); e.stopPropagation(); if (press) { clearTimeout(press.lp); press = null; } openPicker(); } }, true);
  // Attention: it glances at where you're typing
  let typeT = 0;
  document.addEventListener("keydown", e => {
    noteInput();
    if (box && e.target === box.querySelector(".cp-hit")) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); react(); }
      else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); openPicker(); }
      return;
    }
    const t = e.target; if (!t || !t.getBoundingClientRect || typeT) return;
    if (!/^(INPUT|TEXTAREA)$/.test(t.tagName) && !t.isContentEditable) return;
    typeT = setTimeout(() => { typeT = 0; }, 900);
    const r = t.getBoundingClientRect(); glanceAt(r.left + Math.min(r.width, 300) / 2, r.top + r.height / 2, 2500);
  }, true);
  addEventListener("wheel", () => { BR.input = Date.now(); if (mood === "nap") wake(); }, {passive: true});

  /* Pause when hidden, follow reduced motion, theme changes and the page's layout */
  document.addEventListener("visibilitychange", () => {
    if (!layer) return;
    [layer, front].forEach(el => el && el.classList.toggle("cp-paused", document.hidden));
    if (document.hidden) { clearTimers(); if (act) act.stopAll(); aiSeen(); }
    else { noteInput(); schedule(); sAt = 0; guardSoon("visible"); }
  });
  if (mq) (mq.addEventListener ? mq.addEventListener("change", () => { applyVars(); if (act) act.stopAll(); schedule(); }) : mq.addListener(() => { applyVars(); schedule(); }));
  let refreshT = 0;
  const refresh = ms => { clearTimeout(refreshT); refreshT = setTimeout(() => { try { passCacheReset(); build(); } catch (e) { console.warn("companion", e); } }, ms || 0); };
  new MutationObserver(() => refresh(60)).observe(document.documentElement, {attributes: true, attributeFilter: ["data-skin", "data-theme"]});
  // The placement guard's triggers (see clamp)
  // back from a frozen spell: settle in the same frame, so it never trails the tab bar
  const dockNow = () => { if (phone() && (spotKind === "dock" || spotKind === "pin" || spotKind === "slot") && !dockFrozen()) try { place(false); } catch (e) {} };
  addEventListener("resize", () => { sAt = 0; dockNow(); try { clamp("resize"); } catch (e) {} placeSoon(200); });
  addEventListener("orientationchange", () => { sAt = 0; try { clamp("rotate"); } catch (e) {} placeSoon(350); guardSoon("rotate", 700); });
  addEventListener("pageshow", () => { sAt = 0; guardSoon("pageshow"); });
  // the iOS app's keyboard opening or closing: the companion (and its Ask box) stays above it, then settles back
  let kbHome = null;
  addEventListener("sb-kb-cover", () => {
    sAt = 0; if (!box || box.hidden || (phone() && !kbHome)) return;
    const up = typeof window.sbVisibleH === "function" && window.sbVisibleH() < winH() - 1;
    if (up && !kbHome) kbHome = {x: box.style.left, y: box.style.top, dx: box.dataset.x, dy: box.dataset.y, sig: homeSig};
    if (!up && kbHome) {
      // the keyboard has gone: back down to where it was before
      const h = kbHome; kbHome = null;
      const x0 = parseFloat(box.style.left) || 0, y0 = parseFloat(box.style.top) || 0;
      box.style.left = h.x; box.style.top = h.y; box.dataset.x = h.dx; box.dataset.y = h.dy; homeSig = h.sig;
      glideBy(x0 - (parseFloat(h.x) || 0), y0 - (parseFloat(h.y) || 0));
      const b = front && front.querySelector(".cp-bubble.on"); if (b) placeBubble(b);
      fitHitSoon(); guardSoon("keyboard", 400); return;
    }
    try { clamp("keyboard"); } catch (e) {} guardSoon("keyboard", 60);
  });
  if (window.visualViewport) ["resize", "scroll"].forEach(k => visualViewport.addEventListener(k, () => { if (k === "scroll" && visualViewport.scale > 1.001) return; sAt = 0; if (k === "resize") dockNow(); guardSoon("viewport", 30); if (k === "resize") placeSoon(250); }));
  document.addEventListener("focusin", () => { guardSoon("focus", 350); guardSoon("keyboard", 800); });
  document.addEventListener("focusout", () => guardSoon("blur", 350));
  new MutationObserver(() => { sAt = 0; vext = null; guardSoon("text-size", 100); placeSoon(150); }).observe(document.documentElement, {attributes: true, attributeFilter: ["data-ts", "data-hc"]});
  try { if (document.fonts) { document.fonts.ready.then(() => guardSoon("fonts")); document.fonts.addEventListener("loadingdone", () => guardSoon("fonts", 100)); } } catch (e) {}
  // The safety net
  setInterval(() => { if (box && !box.hidden && !document.hidden) { try { clamp("watchdog"); } catch (e) {} if (!travelAnim && !press) fitHit(); } }, 2000);
  { const nav = document.querySelector("nav.tabs"); if (nav) new MutationObserver(() => placeSoon(80)).observe(nav, {attributes: true, attributeFilter: ["data-fit"]}); }
  // The page changing shape under it (a banner or card appearing, a list growing)
  try { const v = document.getElementById("view"); if (v && window.ResizeObserver) new ResizeObserver(() => { guardSoon("layout", 100); if (!travelAnim && !press) placeSoon(450); }).observe(v); } catch (e) {}
  let lastTab = "", lastRoam = Date.now(), nextRoam = Date.now() + rand(12, 25) * 60000;
  const roamDue = chance => Date.now() - lastRoam > 4 * 60000 && Math.random() < chance;
  // A stroll on its own every 12 to 25 minutes while you're around
  setInterval(() => {
    if (!box || box.hidden || document.hidden || !isOn() || Date.now() < nextRoam || (dlg && dlg.open) || travelAnim || press || userHold || phone() || staysPut()) return;
    if (typeof pomo !== "undefined" && pomo && pomo.running) return;
    if (Date.now() - BR.input < 8000) return;
    nextRoam = Date.now() + rand(12, 25) * 60000; lastRoam = Date.now();
    placeSoon(0, true);
  }, 30000);
  hook("render", tab => {
    if (!layer) { if (isOn()) refresh(0); return; }
    applyVars(); fitHitSoon();
    // a new page only moves it when its spot would cover something there (no random wandering off on a tab change)
    const newTab = tab !== lastTab, first = !lastTab, wander = false;
    if (wander) lastRoam = Date.now();
    // an open Ask box doesn't stay behind when the page changes and the companion moves (Ask's own answers, said after it
    // goes somewhere, aren't the Ask box, so they stay)
    if (newTab && !first && front) { const b = front.querySelector(".cp-bubble.asking"); if (b) {
      if (b.contains(document.activeElement)) document.activeElement.blur();
      hideBubble(); setTimeout(() => { if (!b.classList.contains("on")) b.innerHTML = ""; }, 260);
    } }
    // a new page: it moves at once (a placement asked for at once isn't pushed back by the page's layout settling)
    placeSoon(newTab ? 0 : 400, first || wander);
    if (newTab) { lastTab = tab; if (!first && wander) later(curious, 500); }
  });
  // Props unlocked by study milestones (cfg().earned) before credits stay yours: they become owned for good (sc.own, at no cost).
  // Unlocks after credits went in (the wardrobe expansion and credits reached main on Nov 27, 06:47 UTC, but some devices and
  // sites kept running the old milestone code) were a mistake and are taken back, as is any of the newer props it unlocked
  // (none of those existed before). Whatever a taken-back prop was worn on comes off. Runs a little after start-up and after
  // each sync, since an out-of-date device can still write new unlocks.
  const CREDITS_FROM = Date.UTC(2026, 10, 27, 6, 47, 0);
  const ORIGINAL = ["scarf", "hat", "bowtie", "glasses", "medal", "cape", "star", "beanie", "cap", "crown"];
  function revokeUnbought(){
    try {
      const c = cfg(), earned = c.earned; if (!earned || typeof earned !== "object" || !SC()) return;
      const keep = Object.keys(earned).filter(id => { const v = Number(earned[id]) || 0; return ORIGINAL.includes(id) && ACC.some(a => a.id === id) && (v === 1 || (v > 1 && v < CREDITS_FROM)); });
      keep.forEach(id => SC().grant(id));
      const wear = {};
      Object.entries(c.wear || {}).forEach(([cid, list]) => { wear[cid] = wornList(list).filter(id => { const a = ACC.find(x => x.id === id); return !!a && (a.vip || a.early || canWear(a)); }); });   // a gifted piece stays put: the server says whether it shows
      const next = Object.assign({}, c, {wear}); delete next.earned;
      state.settings = Object.assign({}, state.settings, {comp: next}); saveSettings();
      curSig = ""; build(); try { refreshPicker(); } catch (e) {}
    } catch (e) { console.warn("companion: revoke", e); }
  }
  hook("boot", () => setTimeout(revokeUnbought, 4000));
  /* Pro companions' art comes in their theme's pack (20-packs.js): when it's here, each of that theme's companions is drawn in full
     (the same objects, so every list and setting that holds one sees the change); when it goes (Pro ended), back to its picture */
  const STUB = {};
  function packComps(){
    if (typeof SBPACKS === "undefined") return false;
    let changed = false;
    Object.keys(REG).forEach(th => {
      const full = SBPACKS.comp(th), list = REG[th].list;
      list.forEach((c, i) => {
        const id = c.id;
        if (!STUB[id] && c.stub) STUB[id] = Object.assign({}, c);
        if (!STUB[id]) return;
        const raw = full && Array.isArray(full.companions) ? full.companions.find(x => x && x.id === id) : null;
        const next = raw && c.stub ? norm(raw, th, i) : !raw && !c.stub ? STUB[id] : null;
        if (!next) return;
        // the same object, so every list and setting holding it sees the change
        Object.keys(c).forEach(k => delete c[k]); Object.assign(c, next);
        // its body's middle and seat lift were measured on the stand-in picture: measured again on the drawing
        delete BODY_MID[id]; delete SEAT_LIFT[id];
        changed = true; delete stills[id]; if (pngs[id] && String(pngs[id]).startsWith("blob:")) URL.revokeObjectURL(pngs[id]); delete pngs[id];
      });
    });
    return changed;
  }
  // (for tests and scripts/theme-stills.js: a companion's drawing as a picture, and the theme each one lives in)
  if (window.__SB_TEST) window.__sbComp = {still: id => BYID[id] ? stillUrl(BYID[id]) : null, stub: id => !!(BYID[id] && BYID[id].stub), themes: () => Object.keys(REG).map(th => ({theme: th, ids: REG[th].list.map(c => c.id)})), current: () => { const c = current(); return c ? c.id : null; }, rig: (id, wear, tint) => BYID[id] ? rigSvg(BYID[id], {wear, tint: tint || {}}) : "", vip: () => MORE.filter(a => a.vip).map(a => a.id), neck: () => MORE.filter(a => a.slot === "neck").map(a => ({id: a.id, set: a.set || ""})), bad: () => Object.keys(BYID).filter(id => !BYID[id].anchors || !BYID[id].neck).map(id => id + ":" + Object.keys(BYID[id]).join("+"))};
  if (typeof SBPACKS !== "undefined") SBPACKS.onChange(() => { if (packComps()) { curSig = ""; try { build(); } catch (e) {} try { refreshPicker(); } catch (e) {} try { restage(); } catch (e) {} } });
  // Build Your Look's companion, drawn from its still while the pack was on its way: its drawing now (or the still again, the pack gone)
  function restage(){ document.querySelectorAll(".cp-stage[data-cid]").forEach(el => { const c = BYID[el.dataset.cid]; if (c && !!el.querySelector("img.cp-stage-img") !== !!c.stub) el.outerHTML = stageHtml(c); }); }
  // The companion you have on asks for its theme's pack (a Pro companion is only yours while its theme's pack may be had)
  hook("render", () => { const c = current(); if (c && c.stub && typeof SBPACKS !== "undefined") SBPACKS.want(c.theme); });
  hook("boot", () => setTimeout(compGrandfather, 3000));
  hook("render", () => { if (!cfg().buyFrom) setTimeout(compGrandfather, 2500); });
  // Buying Hilo, Sum or Packy: paid in credits, then it's your companion straight away
  function compBuy(id){
    const c = BYID[id], price = COMP_PRICE[id]; if (!c || !price || !SC()) return;
    if (!SC().owns(id) && !SC().buy(id, price)) { toast(`${c.name} costs ${creditsTxt(price)}. You have ${creditsTxt(credits())}: keep studying to earn the rest!`); return; }
    const slot = setOf(skinId()).findIndex(x => x.id === id);
    if (slot >= 0) setCfg({pick: {[themeKey(skinId())]: slot}, on: true});
    curSig = ""; build(); try { refreshPicker(); } catch (e) {}
    sbHaptic("success", {force: true}); sfxPlay("buy"); toast(`${c.name} is yours!`);
  }
  hook("render", () => { if (cfg().earned) setTimeout(revokeUnbought, 2000); });
  // once the page has settled after opening, it takes its default spot (the first placement can come before the page is laid out)
  // (straight there, without walking: it's only just appeared)
  hook("boot", () => { setTimeout(() => { if (!box || userHold || press || travelAnim || throwAnim) return; try { passCacheReset(); homeSig = ""; place(true); fitHitSoon(); } catch (e) { console.warn("companion", e); } }, 900); });
  hook("boot", () => { lastTab = ui.tab; refresh(0); BR.knownTasks = new Set(Object.keys(state.tasks || {})); BR.doneIds = new Set(Object.values(state.tasks || {}).filter(t => t && t.status === "done").map(t => t.id)); });
  hook("plan-changed", () => { curSig = ""; refresh(0); });
  hook("stats-focus", () => later(checkUnlocks, 2500));
  // Curious about a new task; remembers what you finish
  hook("changed", changes => {
    if (!Array.isArray(changes)) return;
    const known = BR.knownTasks || (BR.knownTasks = new Set());
    let fresh = false;
    changes.forEach(c => {
      if (c.kind !== "task" || !c.after) return;
      if (!known.has(c.id)) { known.add(c.id); fresh = true; }
      if (!BR.doneIds) BR.doneIds = new Set();
      if (c.after.status === "done" && !BR.doneIds.has(c.id) && (!BR.taskDone || BR.taskDone.id !== c.id)) { BR.taskDone = {id: c.id, title: c.after.title, at: Date.now()}; afterTask(); }
    });
    changes.forEach(c => { if (c.kind === "task") { if (c.after && c.after.status === "done") BR.doneIds.add(c.id); else BR.doneIds.delete(c.id); } });
    if (fresh && act && mood === "idle") { noteInput(); hold(1200); act.eyes("open"); spawnFx("bang", 1); if (!still()) act.motion(partSvg(cur.parts.head) ? "headTilt" : "bounce"); }
  });

  /* Focus timer, finished tasks and scene moments */
  hook("focus", e => {
    if (!act || !e) return;
    noteInput();
    const studyMood = cur.sleepy ? "doze" : "study";
    if (e.type === "start") {
      if (e.mode === "focus") { if (!still()) act.motion("hop"); later(() => { if (!act) return; setMood(studyMood); if (!still()) act.motion("nod"); }, still() ? 0 : 650); if (still()) setMood(studyMood); }
      else { setMood("break"); act.motion("stretch"); }
    } else if (e.type === "pause" || e.type === "stop") setMood("idle");
    else if (e.type === "end") {
      setMood("idle");
      if (e.mode === "focus" && !e.missed) { cheer("done", 350); doneTalk(); }
      if (e.auto) later(() => { if (!act) return; if (e.next === "focus") setMood(studyMood); else { setMood("break"); act.motion("stretch"); } }, 2600);
    }
  });
  hook("celebrate", () => { cheer("task", 250); });

  /* Talking on its own */
  const CHAT_KEY = "studyboard:comp:chat";
  const chatRead = () => { try { return Number(localStorage.getItem(CHAT_KEY)) || 0; } catch (e) { return 0; } };
  const chatMark = () => { try { localStorage.setItem(CHAT_KEY, String(Date.now())); } catch (e) {} };
  const quietNow = () => !isOn() || !talkOn() || (window.SBESS && !SBESS.shows("companion-lines")) || !cur || !box || box.hidden || document.hidden || (dlg && dlg.open)
    || (front && front.querySelector(".cp-bubble.on")) || (typeof pomo !== "undefined" && pomo && pomo.running && pomo.mode === "focus")
    || (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) || document.activeElement?.isContentEditable;
  let taskTalkT = 0;
  // A focus session just ended
  let doneTalkT = 0;
  function doneTalk(){
    clearTimeout(doneTalkT);
    let tries = 0;
    const go = () => { if (++tries > 20) return; if (quietNow() || bubbleOpen()) { doneTalkT = setTimeout(go, 3000); return; } say(pickFrom(cur.id + ":done", ownLines("done")), {cheer: true}); chatMark(); };
    doneTalkT = setTimeout(go, 2500);
  }
  function afterTask(){
    clearTimeout(taskTalkT);
    taskTalkT = setTimeout(() => {
      if (quietNow()) return;
      const d = BR.taskDone, named = d && fitsT(d.title) && Date.now() - d.at < 60000 && Math.random() < 0.35 ? `Woohoo! ${cleanT(d.title)} is done!` : "";
      say(named || pickFrom(cur.id + ":task", ownLines("task")), {cheer: true});
      chatMark();
    }, 15000);
  }
  let sinceVisible = Date.now();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sinceVisible = Date.now(); });
  // About once an hour (50 to 75 minutes apart, counted across reloads)
  if (!chatRead()) chatMark();
  setInterval(() => chatTick(false), 60000);
  // Tasks due soon without estimates
  let estLast = 0;
  setInterval(() => {
    const big = typeof SBEST !== "undefined" && SBEST && SBEST.justImported() && Date.now() - estLast > 30 * 60000;
    if (!big && (estAsked() || Date.now() - sinceVisible < 2 * 60000)) return;
    if (Date.now() - BR.input < 5000 || quietNow() || mood === "nap" || mood === "doze") return;
    const i = estIdea(big); if (!i) return;
    estLast = Date.now(); estMark(); say(i.text, {idea: i});
    if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); }
  }, 20000);
  // A prep session due today (Exam Prep Planner)
  setInterval(() => {
    try {
      if (!window.SBPREP || Date.now() - sinceVisible < 90000 || Date.now() - BR.input < 6000 || quietNow() || mood === "nap" || mood === "doze") return;
      const o = SBPREP.offer(); if (!o || !SPEECH.ok(o.text, "prep")) return;
      say(o.text, {idea: o, ms: 12000});
      if (bubbleIdea === o) { SBPREP.offered(o.taskId); chatMark(); if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); } }
    } catch (e) { console.warn("prep offer", e); }
  }, 50000);
  // Exam Mode (97-exammode.js)
  setInterval(() => {
    try {
      if (!window.SBEXAM || Date.now() - sinceVisible < 2 * 60000 || Date.now() - BR.input < 6000 || quietNow() || mood === "nap" || mood === "doze") return;
      const o = SBEXAM.offer(); if (!o || !SPEECH.ok(o.text, "exam")) return;
      say(o.text, {idea: o, ms: 12000, cat: "exam"});
      if (bubbleIdea === o) { SBEXAM.offered(); chatMark(); if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); } }
    } catch (e) { console.warn("exam mode offer", e); }
  }, 55000);
  // A crunch week 2 to 5 weeks out
  setInterval(() => {
    try {
      if (!window.SBCRUNCH || Date.now() - sinceVisible < 3 * 60000 || Date.now() - BR.input < 6000 || quietNow() || mood === "nap" || mood === "doze") return;
      const o = SBCRUNCH.offer(); if (!o || !SPEECH.ok(o.text)) return;
      say(o.text, {idea: o, ms: 14000});
      if (bubbleIdea === o) { SBCRUNCH.offered(o.week); chatMark(); if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); } }
    } catch (e) { console.warn("crunch offer", e); }
  }, 45000);
  // Once, to someone with an empty planner
  setInterval(() => {
    try {
      if (!window.SBSEM || Date.now() - sinceVisible < 2 * 60000 || Date.now() - BR.input < 6000 || quietNow() || mood === "nap" || mood === "doze") return;
      const o = SBSEM.offer(); if (!o || !SPEECH.ok(o.text)) return;
      say(o.text, {idea: o, ms: 14000});
      if (bubbleIdea === o) { SBSEM.offered(); chatMark(); if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); } }
    } catch (e) { console.warn("semester offer", e); }
  }, 40000);
  function chatTick(force){
    const last = chatRead(), gap = (50 + (Math.abs(last) % 26)) * 60000;
    if (!force && (Date.now() - last < gap || Date.now() - sinceVisible < 4 * 60000 || Date.now() - BR.input < 6000)) return false;
    if (quietNow()) return false;
    if (mood === "nap" || mood === "doze") return false;
    const est = estIdea();
    if (est) { estMark(); say(est.text, {idea: est}); chatMark(); if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); } return true; }
    const idea = ideaNow(), useIdea = idea && Math.random() < 0.3 && !dismissedIdea();
    if (useIdea) say(idea.text, {idea}); else say(tapLine());
    chatMark();
    if (act && !still()) { act.eyes("happy"); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); later(() => act && mood === "idle" && act.eyes("open"), 1400); }
    return true;
  }
  const wrap = (get, set, delay) => { try { const orig = get(); if (typeof orig !== "function") return; set(function () { const r = orig.apply(this, arguments); cheer("done", delay); return r; }); } catch (e) {} };
  wrap(() => finishQuiz, f => { finishQuiz = f; }, 900);
  wrap(() => aiFinish, f => { aiFinish = f; }, 900);
  try {
    const origRate = rateCard;
    rateCard = function () { const f = ui.fc, r = origRate.apply(this, arguments); if (f && f.mode === "study" && !f.q[f.i] && !f.cpDone) { f.cpDone = true; cheer("done", 900); } return r; };
  } catch (e) {}

  /* Picker: choose, rename, accessories, options */
  let pickActors = [], pickTimer = 0;
  function stopPreviews(){ clearInterval(pickTimer); pickTimer = 0; pickActors.forEach(a => a.stopAll()); pickActors = []; }
  // A companion as one still picture, for long lists: one image scrolls far more smoothly than a full drawing.
  // The picture has a margin (M) so ears and hats past the drawing's edge aren't cut off.
  const fp = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + ":" + t.length; };
  const STILL_CSS = ".cp-p,.cp-headg,.cp-eye,.cp-page{transform-box:view-box}.cp-cheeks{opacity:.62}.cp-e-happy,.cp-e-sleepy,.cp-mouth>g,.cp-prop,.cp-zs{display:none}.cp-mouth>.cp-m-neutral{display:inline}";
  const STILL_M = 0.15, stills = {}, stillFps = {};
  function stillUrl(c){
    if (c.stub) return stubImg(c);
    if (stills[c.id]) return stills[c.id];
    const m = 120 * STILL_M, svg = rigSvg(c, {}).replace(/var\(--cp-wear,[^)]*\)/g, wearColor(c))
      .replace(/<svg([^>]*)>/, (all, at) => `<svg xmlns="http://www.w3.org/2000/svg"${at.replace(/\sviewBox="[^"]*"/, ` viewBox="${-m} ${-m} ${120 + 2 * m} ${120 + 2 * m}"`).replace(/\soverflow="[^"]*"/, "")}><style>${STILL_CSS}</style>`);
    // its fingerprint leaves out the per-drawing id endings ("-u9"), which change every time it's drawn
    stillFps[c.id] = fp(svg.replace(/-u[0-9a-z]+(?=["')])/g, ""));
    return (stills[c.id] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }
  const stillFp = c => { stillUrl(c); return stillFps[c.id]; };
  /* A Signature Set worn, as one picture for the Style Shop's tiles and lists (as each companion is one there): an image of its own,
     so many copies of the same companion never share (or lose) each other's colours, and nothing in it animates. Its frame is
     cut to the drawing's own edges, measured once, so every set fills its box the same way whatever the height of its hat */
  // (measuring a drawing is slow, some 10 ms each on an iPad, so its edges are kept for the next visits, by what was drawn)
  const setBox = {k: "studyboard:setBoxes", m: null, t: 0,
    all(){ if (!this.m) { try { this.m = JSON.parse(localStorage.getItem(this.k) || "{}") || {}; } catch (e) { this.m = {}; } } return this.m; },
    put(k, b){ const m = this.all(), ks = Object.keys(m); if (ks.length > 300) ks.slice(0, 100).forEach(x => delete m[x]); m[k] = [b.x, b.y, b.width, b.height].map(n => +n.toFixed(2)); clearTimeout(this.t); this.t = setTimeout(() => { try { localStorage.setItem(this.k, JSON.stringify(m)); } catch (e) {} }, 1200); }};
  const setPics = {}, SET_DROP = ".cp-e-happy,.cp-e-sleepy,.cp-mouth>g:not(.cp-m-neutral),.cp-prop,.cp-zs";
  function setPicUrl(c, st){
    const wear = setOn(c, st), key = c.id + "|" + fp(wear.join() + "|" + JSON.stringify(tintsNow()) + "|" + JSON.stringify(patsNow()));
    if (setPics[key]) return setPics[key];
    const svg = rigSvg(c, {wear});
    // its edges: drawn once out of sight (without what a still never shows), measured, then taken away
    const bk = fp(svg.replace(/-u[0-9a-z]+(?=["')])/g, "")), kept = setBox.all()[bk];
    let box = Array.isArray(kept) && kept[2] > 0 && kept[3] > 0 ? {x: kept[0], y: kept[1], width: kept[2], height: kept[3]} : null;
    if (!box) try {
      const host = document.createElement("div"); host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:fixed;left:-4000px;top:0;width:240px;height:240px;visibility:hidden;pointer-events:none;contain:strict";
      host.innerHTML = svg; document.body.appendChild(host);
      const el = host.querySelector("svg"); el.querySelectorAll(SET_DROP).forEach(n => n.remove());
      el.querySelectorAll("*").forEach(n => { n.style.animation = "none"; n.style.transition = "none"; });
      const b = el.getBBox(); host.remove();
      if (b && b.width > 0 && b.height > 0) { box = b; setBox.put(bk, b); }
    } catch (e) {}
    // (outlines are drawn past each shape's edge, so a little room all round; the box is made square, centred)
    const pad = 4, x = box ? box.x - pad : -18, y = box ? box.y - pad : -18, w = box ? box.width + 2 * pad : 156, h = box ? box.height + 2 * pad : 156, side = Math.max(w, h);
    const vb = `${(x - (side - w) / 2).toFixed(1)} ${(y - (side - h) / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`;
    // the drawing keeps its own frame (its parts turn about points in it) inside an outer one that does the cutting
    const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" style="--cp-wear:${wearColor(c)}"><style>${STILL_CSS}</style>${svg.replace(/<svg([^>]*)>/, (all, at) => `<svg${at.replace(/\sclass="[^"]*"/, "")} x="0" y="0" width="${VB}" height="${VB}">`)}</svg>`;
    return (setPics[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(out));
  }
  // Each picture becomes a small bitmap in quiet moments (never mid-scroll), kept for the session,
  // so a long list opens at once and scrolls smoothly
  const pngs = {}, pngQ = [];
  let pngBusy = false, lastScrollC = 0;
  document.addEventListener("scroll", () => { lastScrollC = performance.now(); }, {capture: true, passive: true});
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const idleTick = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), {timeout: 500}) : setTimeout(r, 30)));
  async function stillPng(c){
    const img = new Image(); img.src = stillUrl(c); await img.decode();
    const k = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), px = Math.round(64 * (1 + 2 * STILL_M) * k), cv = document.createElement("canvas");
    cv.width = cv.height = px; cv.getContext("2d").drawImage(img, 0, 0, px, px);
    const blob = await new Promise(r => cv.toBlob(r, "image/png")); if (!blob) throw new Error("no bitmap");
    return blob;
  }
  // Saved between visits: each bitmap is kept with a fingerprint of its drawing, so a redrawn companion is made again
  const STILL_KEY = "studyboard:compStills:v3", stillPx = () => Math.round(96 * (1 + 2 * STILL_M) * Math.min(3, Math.max(1, window.devicePixelRatio || 1)));
  let saved = null, savedLoad = null, saveT = 0;
  const loadSaved = () => savedLoad || (savedLoad = (async () => {
    let st = null; try { st = window.SBUI && SBUI.cacheGet ? await SBUI.cacheGet(STILL_KEY) : null; } catch (e) {}
    saved = st && typeof st === "object" ? st : {};
    const px = stillPx(), ids = Object.keys(saved);
    for (let i = 0; i < ids.length; i++) {
      if (i % 24 === 23) await idleTick();
      const id = ids[i], v = saved[id], c = BYID[id];
      if (!c || c.stub || pngs[id] || !v || !v.blob || v.px < px || v.h !== stillFp(c)) continue;
      // a copy in memory: a saved picture is read from disk each time it's shown otherwise
      let mem = v.blob; try { mem = new Blob([await v.blob.arrayBuffer()], {type: v.blob.type || "image/png"}); } catch (e) {}
      pngs[id] = URL.createObjectURL(mem); swapStill(id);
    }
  })());
  // Read the saved pictures a little after start-up, so the shop's lists open ready
  // and make any that are missing (once per device; they're saved), a few at a time in quiet moments
  let warmAll = false;
  const lightDev = () => !!window.matchMedia && matchMedia("(max-width:639px),(pointer:coarse)").matches;
  // (not on a phone or an iPad: reading and making every picture at start-up kept a mid-range phone busy and taps slow; there the
  // shop reads and makes them when it opens, as its lists come into view)
  hook("boot", () => { if (lightDev()) return; setTimeout(() => idleTick().then(loadSaved).then(() => { if (Object.keys(BYID).some(id => !pngs[id])) { warmAll = true; warmStills(); } }), 5000); });
  const swapStill = id => document.querySelectorAll(`img.cp-still[data-still="${CSS.escape(id)}"]`).forEach(im => { im.src = pngs[id]; });
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (saved && window.SBUI && SBUI.cacheSet) SBUI.cacheSet(STILL_KEY, saved).catch(() => {}); }, 1500); };
  // Every companion, in quiet moments while the Style Shop is open, so its lists are ready
  const warmStills = () => { Object.keys(BYID).forEach(id => { if (!pngs[id] && !pngQ.includes(id)) pngQ.push(id); }); setTimeout(pumpStills, 400); };
  function pumpStills(){
    if (pngBusy || !pngQ.length) return; pngBusy = true;
    (async () => {
      try {
        await loadSaved();
        while (pngQ.length) {
          while (performance.now() - lastScrollC < 300) await nap(150);
          await idleTick();
          const id = pngQ.shift(), c = BYID[id]; if (!c || c.stub || pngs[id]) continue;
          if (!warmAll && !document.querySelector(`img.cp-still[data-still="${CSS.escape(id)}"]`) && (lightDev() || !(dlg.open && dlg.querySelector(".sheet.shop")))) continue;
          try {
            const h = stillFp(c), b = await stillPng(c);
            pngs[id] = URL.createObjectURL(b); saved[id] = {h, px: stillPx(), blob: b}; saveSoon();
          } catch (e) { pngs[id] = stillUrl(c); }
          swapStill(id);
        }
        primeStills();
      } finally { pngBusy = false; }
    })();
  }
  // Pictures of a long list load a few at a time just after it opens (not all at once, which delays opening,
  // and not only as they scroll into view, which costs frames mid-scroll)
  let priming = false;
  function primeStills(){
    if (priming) return; priming = true;
    (async () => {
      try {
        for (;;) {
          while (performance.now() - lastScrollC < 300) await nap(150);
          await idleTick();
          const next = [...document.querySelectorAll('img.cp-still[loading="lazy"]')].filter(im => im.src.startsWith("blob:")).slice(0, 12);
          if (!next.length) break;
          next.forEach(im => { im.loading = "eager"; });
        }
      } finally { priming = false; }
    })();
  }
  const stillHtml = (c, px) => {
    const w = Math.round(px * (1 + 2 * STILL_M)), o = (w - px) / 2, ready = pngs[c.id];
    if (c.stub) return `<img class="cp-still" data-still="${esc(c.id)}" src="${stubImg(c)}" width="${w}" height="${w}" style="margin:${-o}px" alt="" decoding="async" loading="lazy" draggable="false">`;
    if (!ready && !pngQ.includes(c.id)) { pngQ.push(c.id); setTimeout(pumpStills, 0); }
    setTimeout(primeStills, 50);
    return `<img class="cp-still" data-still="${esc(c.id)}" src="${ready || stillUrl(c)}" width="${w}" height="${w}" style="margin:${-o}px" alt="" decoding="async" loading="lazy" draggable="false">`;
  };
  /* Animated accessories keep time with the page, not with their own drawing: the companion is drawn afresh whenever it redraws (a
     new look, the page redrawing), and each fresh drawing started its animation over, so the Aurora Scarf's colours or the Hologram
     Shades' shimmer snapped back to the start at odd moments. Every accessory animation is set to have started with the page, so a
     fresh drawing carries on exactly where the last one was (each part's own delay still applies, and every copy moves together) */
  document.addEventListener("animationstart", e => {
    if (!/^cpa-/.test(e.animationName || "")) return;
    try { e.target.getAnimations().forEach(a => { if (a.animationName === e.animationName && a.startTime !== 0) a.startTime = 0; }); } catch (x) {}
  }, true);
  /* The companion beside the wardrobe shows only what it's wearing (owned and on), never one tried on: a preview of one they didn't
     own looked like theirs. Under it, each piece worn, with a dot in its rarity's colour */
  function wornHtml(wear){
    const on = wear.map(id => ACC.find(x => x.id === id)).filter(Boolean);
    // (with nothing on, a line saying where to start: "Nothing on" alone, small and grey, left the big preview card looking empty)
    if (!on.length) return `<span class="cp-acc-prev-t cp-acc-none"><b>Nothing On Yet</b><span class="mini">Pick a hat, glasses or more below to wear it.</span></span>`;
    // listed from the top of the head down (hat, glasses, neck, chest), the way it's worn, not in the order they were put on
    const ORDER = ["head", "hair", "face", "facial", "neck", "chest"], rank = a => { const i = ORDER.indexOf(slotOf(a.id)); return i < 0 ? ORDER.length : i; };
    on.sort((a, b) => rank(a) - rank(b));
    return `<ul class="cp-acc-worn">${on.map(a => { const r = rarityOf(a), rn = RARITY_NAME[r] || r; return `<li title="${esc(rn)}"><i class="cp-rdot cp-rd-${r}" aria-hidden="true"></i><span>${esc(a.name)}</span><span class="sr">, ${esc(rn)}</span></li>`; }).join("")}</ul>`;
  }
  /* Build Your Look's companion (the Style Shop): drawn big and alive, so it shows what it's like. Its own drawing (sharp at any size)
     when its theme's pack is here, else the large still (stills/comp-big, made by scripts/theme-stills.js); either way it breathes or
     floats as it does on the page, and a drawing blinks now and then */
  // wear (optional): what it has on in the preview (Build Your Look trying on a Signature Set)
  function stageHtml(c, wear){
    const art = c.stub ? `<img class="cp-still cp-stage-img" data-cbig="${esc(c.id)}" src="stills/comp-big/${encodeURIComponent(c.id)}.webp" alt="" decoding="async" draggable="false">`
      : rigSvg(c, wear && wear.length ? {wear} : {}).replace(/<svg class="cp-svg/, '<svg class="cp-svg cp-stage-svg');
    return `<span class="cp-prev cp-stage cp-${c.pose}" data-cid="${esc(c.id)}" style="--cp-wear:${wearColor(c)}"><span class="cp-shadow"></span><span class="cp-move"><span class="cp-breathe">${art}</span></span></span>`;
  }
  // a large still that isn't there (an older build): the small one
  document.addEventListener("error", e => { const im = e.target; if (im && im.tagName === "IMG" && im.dataset && im.dataset.cbig && /comp-big/.test(im.getAttribute("src") || "")) im.src = `stills/comp/${encodeURIComponent(im.dataset.cbig)}.webp`; }, true);
  function previewHtml(c, wear, px, pat){
    return `<span class="cp-prev cp-${c.pose}" style="--px:${px}px;--cp-wear:${wearColor(c)}"><span class="cp-shadow"></span><span class="cp-move"><span class="cp-breathe">${rigSvg(c, pat ? {wear, pat} : {wear})}</span></span></span>`;
  }
  /* Patterns without Pro: tapping one tries it on the wardrobe's preview only. It's kept here, never saved, so the companion
     itself (on the page, in the tab bar, on the Companion tab's face) never wears it; it's dropped as soon as the wardrobe
     isn't on screen (the sheet closes, or the Companion tab shows Chat or another page opens) */
  let PAT_TRY = {};
  const patTry = () => { if (pro()) { PAT_TRY = {}; return null; } const o = {}; Object.keys(PAT_TRY).forEach(k => { if (PAT_PROPS.includes(k) && PATS.some(x => x[0] === PAT_TRY[k])) o[k] = PAT_TRY[k]; }); return Object.keys(o).length ? o : null; };
  const dropPatTry = () => { PAT_TRY = {}; };
  // the wardrobe's open tab (an index into ACC_GROUPS), kept across redraws
  let ACC_TAB = 0;
  /* The paragraph on how accessories are worn and priced shows the first 3 times the accessories are opened, then not again.
     An opening is counted once when they come into view (the Wardrobe tab or the companion sheet), and again only after
     they've been closed */
  const ACC_INTRO_K = "studyboard:accIntroSeen", ACC_INTRO_MAX = 3;
  let accShown = false, accIntroKeep = true;
  // while they stay open the paragraph stays as it was when they opened (a redraw after picking a colour doesn't take it away)
  const accIntroOn = () => accShown ? accIntroKeep : accIntroN() < ACC_INTRO_MAX;
  const accIntroN = () => { try { return Number(localStorage.getItem(ACC_INTRO_K)) || 0; } catch (e) { return ACC_INTRO_MAX; } };
  function accSeen(){
    const here = !!document.querySelector(".cp-acc-tabs");
    if (!here) { accShown = false; return; }
    if (accShown) return;
    accShown = true; const n = accIntroN(); accIntroKeep = n < ACC_INTRO_MAX;
    try { localStorage.setItem(ACC_INTRO_K, String(n + 1)); } catch (e) {}
  }
  hook("render", () => requestAnimationFrame(accSeen));
  dlg.addEventListener("close", () => requestAnimationFrame(accSeen));
  // a pattern tried on without Pro goes as soon as no wardrobe is on screen
  const patTryCheck = () => { if (Object.keys(PAT_TRY).length && !document.querySelector(".cpt3-ward, dialog[open] .cp-pickbody, dialog[open] .cp-shop")) dropPatTry(); };
  dlg.addEventListener("close", () => requestAnimationFrame(patTryCheck));
  hook("render", () => setTimeout(patTryCheck, 0));
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-acc-tab]"); if (!t) return;
    ACC_TAB = Number(t.dataset.accTab) || 0;
    const box = t.closest(".cp-acc-tabs").parentElement;
    box.querySelectorAll("[data-acc-tab]").forEach(b => b.setAttribute("aria-selected", String(b === t)));
    box.querySelectorAll(".cp-acc-panel").forEach(p => { p.hidden = p.id !== "cpap-" + ACC_TAB; });
    icPump();
  });
  document.addEventListener("keydown", e => {
    // Left and Right move between the tabs, as tabs do
    const t = e.target.closest && e.target.closest("[data-acc-tab]"); if (!t || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const all = [...t.parentElement.querySelectorAll("[data-acc-tab]")], n = all[(all.indexOf(t) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
    e.preventDefault(); n.focus(); n.click();
  });
  /* The wardrobe's pictures on phones and tablets. As drawings (some 800, 150 of them moving), an iPad never stopped repainting the page:
     changing tabs lagged, and scrolling back up showed bare board where tiles had already been. There each one is a small still picture,
     made once and kept: the tab on screen first, the others in quiet moments. */
  const IC = new Map(), IC_KEYS = [], IC_PX = 60; let icBusy = false;
  // svg: the drawing; col: the colour it takes from the tile; gray: one that can't be bought yet
  function icPic(svg, col, gray){
    if (!lightDev() || !window.Blob || !URL.createObjectURL) return svg;
    const k = svg.replace(/-u[0-9a-z]+(?=["')])/g, "") + "|" + col + (gray ? "|g" : "");
    let r = IC.get(k); if (!r) { r = {n: IC_KEYS.length, svg, col, gray, url: ""}; IC.set(k, r); IC_KEYS.push(r); }
    return r.fail ? svg : `<img class="cp-ic" alt="" draggable="false" data-ic="${r.n}"${r.url ? ` src="${r.url}"` : ""}>`;
  }
  async function icMake(r){
    const css = v => String(v).replace(/[<>"&]/g, ""), px = Math.round(IC_PX * Math.min(3, Math.max(1, devicePixelRatio || 1)));
    const root = getComputedStyle(document.documentElement);
    const text = r.svg.replace(/var\(--cp-wear(?:,[^()]*)?\)/g, css(r.col)).replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g, (m, n, d) => css(root.getPropertyValue(n).trim() || d || "currentColor"))
      .replace(/^<svg /, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${px}" height="${px}" `);
    const src = URL.createObjectURL(new Blob([text], {type: "image/svg+xml"}));
    try {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement("canvas"); c.width = c.height = px; const x = c.getContext("2d", r.gray ? {willReadFrequently: true} : undefined); x.drawImage(im, 0, 0, px, px);
      if (r.gray) { const d = x.getImageData(0, 0, px, px), a = d.data; for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i] * .2126 + a[i + 1] * .7152 + a[i + 2] * .0722; x.putImageData(d, 0, 0); }
      // encoded at once: toBlob waits for a quiet moment, 0.2 s or more each on a busy device, and there are nearly 500 of these
      const png = atob(c.toDataURL("image/png").split(",")[1]), a = new Uint8Array(png.length); for (let i = 0; i < a.length; i++) a[i] = png.charCodeAt(i);
      r.url = URL.createObjectURL(new Blob([a], {type: "image/png"}));
    } catch (e) { r.fail = true; } finally { URL.revokeObjectURL(src); }
  }
  async function icPump(){
    if (icBusy) return; icBusy = true;
    try {
      for (;;) {
        const wait = [...document.querySelectorAll("img.cp-ic:not([src])")]; if (!wait.length) break;
        const H = winH(), near = wait.filter(i => { const p = i.closest(".cp-acc-panel"); return !p || !p.hidden; });
        // what's on screen, then the rest of its tab, a few a frame; the other tabs only when nothing else is going on
        const seen = near.filter(i => { const b = i.getBoundingClientRect(); return b.bottom > -200 && b.top < H + 400; });
        const go = (seen.length ? seen : near.length ? near : wait).slice(0, 8);
        if (!near.length) await new Promise(ok => (window.requestIdleCallback || (f => setTimeout(f, 80)))(ok, {timeout: 300}));
        const ns = [...new Set(go.map(i => +i.dataset.ic))];
        for (const n of ns) { const r = IC_KEYS[n]; if (r && !r.url && !r.fail) await icMake(r); }
        document.querySelectorAll("img.cp-ic:not([src])").forEach(i => { const r = IC_KEYS[+i.dataset.ic]; if (!r) i.remove(); else if (r.url) i.src = r.url; else if (r.fail) i.outerHTML = r.svg; });
        await new Promise(ok => { let done = 0; const f = () => { if (!done) { done = 1; ok(); } }; requestAnimationFrame(f); setTimeout(f, 100); });
      }
    } finally { icBusy = false; }
  }
  function pickerBody(){
    requestAnimationFrame(accSeen); requestAnimationFrame(icPump);
    const list = setOf(skinId()), c = current(), key = themeKey(skinId());
    const lockedMsg = paywall() && !pro();
    const ord = id => { const k = SET_ORDER.indexOf(id); return k < 0 ? 99 : k; };
    const tiles = list.map((x, i) => ({x, i})).sort((p, q) => key === "plain" ? ord(p.x.id) - ord(q.x.id) || p.i - q.i : p.i - q.i).map(({x, i}) => {
      const locked = !canSlot(i), on = c && c.id === x.id, left = focusLeft(x), earn = left > 0 && owns("comp", x.id);
      return `<div class="cp-tile${on ? " on" : ""}${locked ? " locked" : ""}" data-id="${esc(x.id)}" data-tier="${compTier(x) === "pro" ? "pro" : "free"}" aria-current="${on ? "true" : "false"}">
        ${previewHtml(x, on ? wearOf(x) : "", 92)}
        <div class="cp-tile-t"><b>${esc(on ? nameOf(x) : ownName(x.id) || x.name)}</b>${x.theme === "extra" || earn || (pro() && !tagPro()) ? "" : compTier(x) === "pro" && !holOnly(x.theme) ? PRO_BADGE : FREE_BADGE}</div>
        <p class="cp-bio">${esc(x.bio || "")}</p>
        ${earn ? `<span class="cp-earn">${coinHtml(16)} ${esc(creditsTxt(left))}</span><button type="button" class="btn small primary" data-act="comp-buy-c" data-id="${esc(x.id)}"${credits() >= left ? "" : ` aria-disabled="true"`}>Buy</button>${credits() >= left ? "" : `<span class="mini">${esc(creditsTxt(left - credits()))} to go</span>`}`
          : locked ? `<button type="button" class="btn small" data-act="comp-pick" data-slot="${i}">🔒 Go Pro</button>` : on ? `<span class="cp-chosen shop-inuse" role="status">✓ In Use</span>` : `<button type="button" class="btn small primary" data-act="comp-pick" data-slot="${i}">Use</button>`}
      </div>`;
    }).join("");
    const nGot = ACC.filter(isEarned).length, bal = credits();
    const wear = c ? wearOf(c) : [], tints = tintsNow();
    const colOf = id => hexOk(tints[id]) ? tints[id] : ACC_DEF[id] || wearColor(c || {});
    // Signature Set pieces are gifts but their set tiles show them whether earned or not: measure them in this one batch too,
    // or each is measured on its own (350 layouts, a 15 s wait for the tab)
    iconFitMany(ACC.filter(a => !a.gift || a.set || isEarned(a)), tints);
    const accTile = (a, gi) => {
      const got = isEarned(a), on = wear.includes(a.id), sale = forSale(a), afford = sale && bal >= a.price;
      const icon = propIcon(a, tints);
      const sub = got ? (on ? "Wearing" : "Wear") : !sale ? "Back Dec 1" : `${coinHtml(14)}<b>${a.price.toLocaleString()}</b>`;
      return `<button type="button" class="cp-acc-tile cp-r-${rarityOf(a)}${on ? " on" : ""}${got ? "" : " off"}${!got && afford ? " can-buy" : ""}" data-act="comp-wear" data-acc="${a.id}" ${got ? `aria-pressed="${on}"` : `aria-label="${esc(a.name)}: ${sale ? `buy for ${creditsTxt(a.price)}` : "on sale again Dec 1"}"`}>
        ${rarityTag(a)}<span class="cp-acc-ic"${hexOk(tints[a.id]) || ACC_DEF[a.id] ? ` style="--cp-wear:${colOf(a.id)}"` : ""}>${icPic(icon, colOf(a.id), !got && !afford)}</span><span class="cp-acc-n">${esc(a.name)}</span><span class="mini cp-acc-p">${sub}</span></button>`;
    };
    const setTile = (st, wear, tints) => {
      const got = setOwned(st), on = got && st.pieces.every(id => wear.includes(id));
      const sub = got ? `<span class="cp-set-own">${on ? "✓ Wearing" : "Wear Set"}</span>` : `<span class="cp-set-bucks">${bucksBill()}<b>${setPrice()}</b></span><span class="cp-set-pro">Free with ${PRO_BADGE}</span>`;
      return `<button type="button" class="cp-set-tile${on ? " on" : ""}${got ? " got" : ""}" data-act="comp-set" data-set="${esc(st.id)}" ${got ? `aria-pressed="${on}"` : `aria-label="${esc(st.name)} set: ${setPrice()} Studyboard Bucks, or free with Studyboard Pro"`}>
        <span class="cp-set-ics" aria-hidden="true">${st.pieces.map(id => { const a = ACC.find(x => x.id === id); return `<span class="cp-acc-ic" style="--cp-wear:${hexOk(tints[id]) ? tints[id] : ACC_DEF[id] || wearColor(c || {})}">${icPic(propIcon(a, tints), hexOk(tints[id]) ? tints[id] : ACC_DEF[id] || wearColor(c || {}))}</span>`; }).join("")}</span>
        <span class="cp-set-t"><b>${esc(st.name)}</b><span class="mini">${st.skins.includes(skinId()) ? "Matches your theme" : esc(st.theme)} · ${st.pieces.length} pieces</span></span><span class="cp-set-foot">${sub}</span></button>`;
    };
    const patRow = (id, a, col) => { const curP = (cfg().pat || {})[id] || "", on = pro(), tryP = on ? "" : PAT_TRY[id] || "";
      const sw = (k, label) => { const pid = `cpq-${id}-${k}`, sel = on ? curP === k : tryP === k;
        return `<button type="button" class="cp-pat${sel ? " on" : ""}" data-act="comp-pat" data-acc="${id}" data-pat="${k}" aria-pressed="${sel}" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 20 20" aria-hidden="true">${k ? `<defs>${patDef(pid, k, col)}</defs><circle cx="10" cy="10" r="9" fill="url(#${pid})"/>` : `<circle cx="10" cy="10" r="9" fill="${col}"/>`}</svg></button>`; };
      return `<div class="cp-tint cp-pats" role="group" aria-label="${esc(a.name)} pattern"><span class="cp-tint-n">${esc(a.name)}</span><span class="cp-tint-sw">${sw("", "No Pattern")}${PATS.map(([k, n]) => sw(k, n)).join("")}</span></div>`; };
    const tintRow = id => { const a = ACC.find(x => x.id === id), cur = colOf(id);
      return `<div class="cp-tint" role="group" aria-label="${esc(a.name)} color"><span class="cp-tint-n">${esc(a.name)}</span><span class="cp-tint-sw">${TINTS.map(h => `<button type="button" class="cp-sw${cur.toLowerCase() === h.toLowerCase() ? " on" : ""}" style="background:${h}" data-act="comp-tint" data-acc="${id}" data-color="${h}" aria-label="${TINT_NAMES[h] || h}" title="${TINT_NAMES[h] || h}" aria-pressed="${cur.toLowerCase() === h.toLowerCase()}"></button>`).join("")}${pro() ? `<input type="color" class="cp-tint-in" data-acc="${id}" value="${cur}" aria-label="Pick any color for ${esc(a.name)}">` : `<button type="button" class="cp-tint-any" data-act="comp-tint-pro" aria-label="Any color for ${esc(a.name)}, with Studyboard Pro" title="Any color, with Pro">${PRO_BADGE}</button>`}<button type="button" class="btn small" data-act="comp-tint" data-acc="${id}" data-color="" ${hexOk(tints[id]) ? "" : "disabled"}>Reset</button></span></div>`; };
    return `<div class="cp-tiles">${tiles}</div>
      ${c ? `<label class="cp-name"><span>Name</span><span class="cp-name-row"><input type="text" id="cpName" maxlength="${NAME_MAX}" value="${esc(nameOf(c))}" aria-label="Companion name" data-noenter><button type="button" class="btn small" data-act="comp-rename">Save</button></span></label>` : ""}
      <h3 class="fsec cp-acc-h">Accessories ${SC() ? SC().pill() : ""}</h3>
      ${c ? `<div class="cp-acc-prev" data-cid="${esc(c.id)}"><span class="cp-acc-prev-art" aria-hidden="true">${previewHtml(c, wear, 110, patTry() ? Object.assign({}, patsNow(), patTry()) : null)}</span><div class="cp-acc-prev-r">${wornHtml(wear)}${wear.length ? `<button type="button" class="link-btn cp-acc-off" data-act="comp-wear" data-acc="" aria-pressed="false">Take Off All</button>` : ""}</div></div>` : ""}
      ${(() => {
        // one tab per place it's worn (Hats, Eyewear, Neckwear, Chest), so you don't scroll past every hat to reach the scarves;
        // each tab's items are all in the page (only the chosen one shows), so switching is instant
        const groups = ACC_GROUPS.map(([label, slots], gi) => ({label, gi, list: ACC.filter(a => slots.includes(slotOf(a.id)) && (!a.gift || isEarned(a)) && (!a.set || isEarned(a))).sort((x, y) => RARITY.indexOf(rarityOf(x)) - RARITY.indexOf(rarityOf(y)))})).filter(g => g.list.length);
        if (SETS.length) groups.push({label: "Sets", gi: ACC_GROUPS.length, sets: true, list: []});
        if (!groups.some(g => g.gi === ACC_TAB)) ACC_TAB = groups.length ? groups[0].gi : 0;
        return `<div class="cp-acc-tabs" role="tablist" aria-label="Accessories">${groups.map(g => `<button type="button" role="tab" class="cp-acc-tab" id="cpat-${g.gi}" data-acc-tab="${g.gi}" aria-controls="cpap-${g.gi}" aria-selected="${g.gi === ACC_TAB}">${esc(g.label)}</button>`).join("")}</div>
          ${groups.map(g => {
            if (g.sets) return `<div class="cp-acc-panel" role="tabpanel" id="cpap-${g.gi}" aria-labelledby="cpat-${g.gi}"${g.gi === ACC_TAB ? "" : " hidden"}><p class="mini" style="margin:0">Signature Sets are made to be worn together. Every set comes free with Studyboard Pro, or keep one for good for ${setPrice()} Studyboard Bucks. Once a set is yours, each piece is in its own tab too.</p><div class="cp-sets">${SETS.filter(st => st.skins.includes(skinId())).concat(SETS.filter(st => !st.skins.includes(skinId()))).map(st => setTile(st, wear, tints)).join("")}</div></div>`;
            // the colour and pattern of what's worn from this tab's group sit at the top of its tab (only this tab's)
            const w = g.list.filter(a => wear.includes(a.id)).map(a => a.id), pw = w.filter(id => PAT_PROPS.includes(id));
            const cust = w.length ? `<div class="cp-acc-cust"><h3 class="fsec">Color</h3><div class="cp-tints">${w.map(tintRow).join("")}</div>${pw.length ? `<h3 class="fsec">Pattern${pro() && !tagPro() ? "" : " " + PRO_BADGE}</h3><div class="cp-tints">${pw.map(id => patRow(id, ACC.find(x => x.id === id), colOf(id))).join("")}</div>${!pro() && patTry() ? `<p class="cp-pat-try" role="status"><span>Previewing a pattern. Keep it with Pro.</span><button type="button" class="btn small primary" data-act="comp-pat-pro">Get Pro</button></p>` : ""}` : ""}</div>` : "";
            return `<div class="cp-acc-panel" role="tabpanel" id="cpap-${g.gi}" aria-labelledby="cpat-${g.gi}"${g.gi === ACC_TAB ? "" : " hidden"}>${cust}<div class="cp-accs">${g.list.map(a => accTile(a)).join("")}</div></div>`;
          }).join("")}`;
      })()}
      ${!accIntroOn() ? "" : `<p class="mini cp-acc-intro" style="margin:0">Wear one prop each on the head, face, neck and chest. A new one in the same spot swaps it. Buy them with Studyboard Credits, the gold coins you earn by studying. The rarer a thing is, the more it costs: Common ${PRICE.common}, Uncommon ${PRICE.uncommon}, Rare ${PRICE.rare}, Epic ${PRICE.exotic} and Legendary ${PRICE.legendary.toLocaleString()}. ${nGot} of ${ACC.length} are yours so far, and what you buy is yours to keep.</p>`}
      ${SC() && SC().proSpinHtml ? SC().proSpinHtml() : ""}
      <h3 class="fsec">How to Earn Credits</h3><p class="mini" style="margin:0">${nGot === ACC.filter(a => !a.gift || isEarned(a)).length ? "Your companion has every accessory. Wow! " : ""}Harder work earns more. Credits are separate from Studyboard Bucks, which buy themes in the Style Shop.</p>${SC() ? SC().howHtml() : ""}
      <h3 class="fsec">Options</h3>
      <div class="cap-row"><span style="flex:1;font-weight:600">Show Companion<span class="sub">Turn it off to hide it everywhere.</span></span><label class="anim-tog"><input type="checkbox" data-act="comp-set" data-key="on" ${isOn() ? "checked" : ""}> On</label></div>
      <div class="cap-row"><span style="flex:1;font-weight:600">Speech Bubbles<span class="sub">Friendly words when you tap it, a cheer when you finish a task, and a hello about once an hour. Never while you're focusing or typing.</span></span><label class="anim-tog"><input type="checkbox" data-act="comp-set" data-key="talk" ${talkOn() ? "checked" : ""}> On</label></div>
      ${smartRow()}`;
  }
  /* Buying a prop with Studyboard Credits: the companion trying it on, its price and your credits, then Buy (or how to earn the rest) */
  let buyBack = "", buyKeep = null;
  // The browser gives focus back (scrolling to it) as the sheet closes, before the close event: a scroll listener puts the page back
  // before that frame is drawn (scroll events come just before painting), so the page never visibly jumps
  let keepHold = null;
  const holdScroll = () => { const k = keepHold; if (k && k.se && !dlg.open && k.se.scrollTop !== k.top) k.se.scrollTop = k.top; };
  window.addEventListener("scroll", holdScroll, {passive: true, capture: true});
  dlg.addEventListener("close", () => { const k = buyKeep; buyKeep = null; if (!k || !k.se) return;
    setTimeout(() => { if (keepHold === k) keepHold = null; }, 400);
    // focus goes back to the tapped tile without scrolling (with it focused, the app's own refocus after a sheet leaves it be)
    const put = () => { k.se.scrollTop = k.top; };
    try { if (k.el && k.el.isConnected && k.el.focus) k.el.focus({preventScroll: true}); } catch (e) {}
    put(); requestAnimationFrame(put); setTimeout(put, 60); setTimeout(put, 160); });
  function buyProp(a){
    if (!a) return;
    // opened from the page (the Companion tab's Wardrobe): closing the sheet puts the page back exactly where it was (the browser
    // would otherwise scroll the tapped tile into view as it gets focus back)
    if (!dlg.open) { const se = document.scrollingElement; buyKeep = keepHold = {se, top: se ? se.scrollTop : 0, el: document.querySelector(`.cp-acc-tile[data-acc="${CSS.escape(a.id)}"]`) || document.activeElement}; }
    if (!(dlg.open && dlg.querySelector(".cp-buy"))) buyBack = dlg.open && dlg.querySelector(".cp-pickbody") ? "picker" : dlg.open && dlg.querySelector(".sheet.shop .cp-shop") ? "shop" : "";
    stopPreviews();
    const c = current(), bal = credits(), sale = forSale(a), enough = bal >= a.price;
    const wear = c ? wearOf(c).filter(x => slotOf(x) !== slotOf(a.id)).concat(a.id) : [];
    const chip = !sale ? `<span class="cp-buy-chip">On sale Dec 1 to Jan 6</span>` : enough ? `<span class="cp-buy-chip ok">${(bal - a.price).toLocaleString()} left after</span>` : `<span class="cp-buy-chip">${(a.price - bal).toLocaleString()} more to earn</span>`;
    openSheet(`<div class="sheet cp-buy" data-acc="${a.id}">${head(a.name)}<div class="sheet-body">
      <div class="cp-buy-stage" aria-hidden="true">${c ? previewHtml(c, wear, 150) : `<span class="cp-acc-ic">${propIcon(a)}</span>`}</div>
      <div class="cp-buy-price">${coinHtml(44)}<span><b>${esc(creditsTxt(a.price))}</b><span>Studyboard Credits, earned by studying</span></span></div>
      <div class="cp-buy-wallet" role="status"><span>Your credits</span><b>${coinHtml(18)}${bal.toLocaleString()}</b>${chip}</div>
      ${sale && !enough ? `<p class="mini" style="margin:0">Earn the rest by studying: a 25-minute focus session is 12 credits, 20 flashcards 20, a passed 10-question quiz 13 to 20, and an exam you've taken 40.</p>` : ""}
      ${!sale || !enough ? `<details class="cp-buy-how"><summary>How to Earn Credits</summary>${SC() ? SC().howHtml() : ""}</details>` : ""}
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="comp-buy-back">${buyBack ? "Back" : "Not Now"}</button>${sale && enough ? `<button type="button" class="btn primary cp-buy-go" data-act="comp-buy" data-acc="${a.id}">Buy for ${coinHtml(18)}${a.price.toLocaleString()}</button>` : ""}</div></div>`);
    if (!dlg.open) try { dlg.showModal(); } catch (e) {}
  }
  function buyNow(a, btn){
    if (!a || !SC()) return;
    if (!isEarned(a)) {
      if (!forSale(a)) { buyProp(a); return; }
      if (!SC().buy(a.id, a.price)) { toast("Not enough credits yet. Keep studying!"); buyProp(a); return; }
    }
    const back = buyBack; buyBack = "";
    // it goes straight on
    const c = current();
    if (c) { const now = wearOf(c); setCfg({wear: {[c.id]: now.filter(x => slotOf(x) !== slotOf(a.id)).concat(a.id)}}); curSig = ""; build(); }
    sbHaptic("success", {force: true}); sfxPlay("buy");
    // the new accessory is shown big, in its burst of light, wherever it was bought; closing that goes back to the Wardrobe or the
    // Style Shop it was bought from
    if (dlg.open) dlg.close();
    try { refreshPicker(); } catch (e) {}
    if (!revealQ.some(x => x.id === a.id)) { revealQ.push(Object.assign({}, a, {paid: a.price, after: back})); clearTimeout(revealT); revealT = setTimeout(revealSoon, 300); }
  }
  const setOwned = st => !!st && setOwnedId(st.id);
  // what a companion has on with a set put on: the set's pieces in their places, the rest of what it wears kept
  const setOn = (c, st) => { const slots = st.pieces.map(slotOf); return wearOf(c).filter(x => !slots.includes(slotOf(x))).concat(st.pieces); };
  const setWorn = st => { const c = st && current(); return !!c && setOwned(st) && st.pieces.every(id => wearOf(c).includes(id)); };
  const BUCKS = () => window.SBCREDITS || null;
  const setPrice = () => { const b = BUCKS(); return (b && b.priceOf("aset", SETS[0] ? SETS[0].id : "")) || 100; };
  const bucksBill = () => { const b = BUCKS(); return b && b.bill ? b.bill() : ""; };
  /* A set's sheet: the companion wearing all of it, what's in it, then Get Pro (every set free) or Buy for Bucks */
  function buySet(st){
    if (!st) return;
    if (!dlg.open) { const se = document.scrollingElement; buyKeep = keepHold = {se, top: se ? se.scrollTop : 0, el: document.querySelector(`.cp-set-tile[data-set="${CSS.escape(st.id)}"]`) || document.activeElement}; }
    if (!(dlg.open && dlg.querySelector(".cp-buy"))) buyBack = dlg.open && dlg.querySelector(".cp-pickbody") ? "picker" : dlg.open && dlg.querySelector(".sheet.shop .cp-shop") ? "shop" : dlg.open && dlg.querySelector(".sheet.shop") ? "tab:" + (dlg.querySelector(".sheet.shop.sbh-on") && window.SBSHOPHOME ? SBSHOPHOME.view() : ui.shopTab || "home") : "";
    stopPreviews();
    const c = current(), slots = st.pieces.map(slotOf), b = BUCKS(), sell = !!(b && b.enabled()), cost = setPrice();
    // a set made to match a theme comes with that theme's Collection: the way to get both (when the Collection is sold and not had)
    const col = sell && !pro() ? st.skins.find(th => b.priceOf("skin", th) && !(typeof owns === "function" && owns("skin", th)) && SKINS.some(x => x.id === th)) : "";
    const colName = col ? (SKINS.find(x => x.id === col) || {}).name || col : "";
    const wear = c ? wearOf(c).filter(x => !slots.includes(slotOf(x))).concat(st.pieces) : [];
    const slotName = {head: "Hat", face: "Eyewear", neck: "Neckwear", chest: "Chest"};
    const signed = sell && b.signedIn(), bal = signed ? b.balance() : 0, enough = bal >= cost;
    const wallet = !sell ? "" : !signed ? `<p class="mini" style="margin:0">Bucks belong to your account, so sign in to buy with them.</p>`
      : `<div class="cp-buy-wallet" role="status"><span>Your Bucks</span><b>${bucksBill()}${bal.toLocaleString()}</b>${enough ? `<span class="cp-buy-chip ok">${(bal - cost).toLocaleString()} left after</span>` : `<span class="cp-buy-chip">${(cost - bal).toLocaleString()} more needed</span>`}</div>`;
    const go = !sell ? "" : !signed ? `<button type="button" class="btn" data-act="sbc-signin">Sign In to Buy</button>`
      : enough ? `<button type="button" class="btn cp-buy-go" data-act="sbc-buy" data-kind="aset" data-id="${esc(st.id)}">Buy for ${bucksBill()}${cost}</button>` : `<button type="button" class="btn" data-act="sbc-packs">Get Bucks</button>`;
    openSheet(`<div class="sheet cp-buy cp-buy-set" data-set="${esc(st.id)}">${head(st.name)}<div class="sheet-body">
      <div class="cp-buy-stage" aria-hidden="true">${c ? previewHtml(c, wear, 150) : ""}</div>
      <p style="margin:0">${esc(st.blurb)}</p>
      <ul class="cp-set-list">${st.pieces.map(id => { const a = ACC.find(x => x.id === id); return `<li><span class="cp-acc-ic" aria-hidden="true"${ACC_DEF[id] ? ` style="--cp-wear:${ACC_DEF[id]}"` : ""}>${propIcon(a)}</span><span><b>${esc(a.name)}</b><span class="mini">${slotName[slotOf(id)] || ""}</span></span></li>`; }).join("")}</ul>
      <div class="cp-buy-price cp-set-price">${PRO_BADGE}<span><b>Free with Studyboard Pro</b><span>Every Signature Set, while you're subscribed${sell ? `, or keep this one for good for ${cost} Studyboard Bucks` : ""}</span></span></div>
      ${wallet}
      ${col ? `<button type="button" class="sbc-upsell cp-set-col" data-act="sbc-item" data-kind="skin" data-id="${esc(col)}"><span class="sbc-upsell-t"><b>Or get the whole ${esc(colName)} Collection</b><span>The theme, its companions, this set, stickers and more, for ${bucksBill()}${b.priceOf("skin", col)}</span></span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="comp-buy-back">${buyBack ? "Back" : "Not Now"}</button>${go}<button type="button" class="btn primary" data-act="plan-open" data-reason="Every Signature Set for your companion comes with Pro.">Get Pro</button></div></div>`);
    if (!dlg.open) try { dlg.showModal(); } catch (e) {}
  }
  // Puts a set on (or, when it's all on already, takes it off)
  function wearSet(st, off){
    const c = current(); if (!c || !st) return;
    const slots = st.pieces.map(slotOf), now = wearOf(c);
    const next = off ? now.filter(x => !st.pieces.includes(x)) : now.filter(x => !slots.includes(slotOf(x))).concat(st.pieces);
    setCfg({wear: {[c.id]: next}}); curSig = ""; build(); refreshPicker();
    if (!off && act) { act.motion("bounce"); spawnFx("sparkle", 3); }
  }
  function smartRow(){
    const on = autoOn(), u = aiUsage(), paid = on && smartOn() && u.mode === "paid";
    const sends = "the time of day, how many tasks are due today, this week and overdue, your next 3 deadlines (titles, course codes and dates), the titles of tasks you finished in the last 2 days, " + (STREAK_HIDDEN ? "" : "your streak, ") + "your focus minutes, how far off your next exam is, your companion's name and personality, and your question (plus, only when you ask about it, the card, note, task, file text or course that's on your screen)";
    const built = "Its everyday lines (when you tap it, finish a task or step away) are built in and send nothing.";
    const sub = !on ? `Needs automatic AI (Settings, AI Features). ${built}`
      : paid ? `Ask Me answers with your AI when you ask. ${built} When you ask, it sends only: ${sends}.`
      : u.mode === "studyboard" ? `Studyboard AI Pro answers Ask Me (tap it, then Ask), up to ${LITE_MAX} a day. ${built} When you ask, it sends only: ${sends}. Nothing is sent while this is off.`
      : `Your free Gemini key answers Ask Me (${LITE_MAX} a day, separate from other AI features). ${built} When you ask, it sends only: ${sends}. Nothing is sent while this is off.`;
    const use = on && smartOn() && !paid ? `<span class="cp-use">Ask Me today: ${u.n} of ${u.max}${u.paused ? (u.mode === "studyboard" ? ". Resting for now." : ". Resting until Gemini's free allowance resets.") : ""}</span>` : "";
    return `<div class="cap-row"><span style="flex:1;font-weight:600">Ask Me<span class="sub">${esc(sub)}</span>${use}</span><label class="anim-tog"><input type="checkbox" data-act="comp-set" data-key="ai" ${on && smartOn() ? "checked" : ""} ${on ? "" : "disabled"}> On</label></div>`;
  }
  function wirePreviews(scope){
    stopPreviews();
    scope.querySelectorAll(".cp-prev").forEach(el => {
      const tile = el.closest("[data-id]"), c = tile && BYID[tile.dataset.id]; if (!c) return;
      pickActors.push(actor(c, el, {}));
    });
    if (!pickActors.length) return;
    pickTimer = setInterval(() => {
      if (document.hidden || !dlg.open || !scope.isConnected) { if (!scope.isConnected) stopPreviews(); return; }
      pickActors.forEach(a => { if (Math.random() < 0.5) a.blink(); if (!still() && Math.random() < 0.28) a.motion(pick(a.c.idle)); });
    }, 2200);
  }
  // Change: just this theme's companions
  function changeBody(){
    const b = pickerBody(), i = b.indexOf('<div class="cp-tiles">'), j = b.indexOf('<h3 class="fsec cp-acc-h">');
    const mine = i < 0 ? "" : b.slice(i, j > i ? j : undefined), here = themeKey(skinId());
    const rank = k => window.SBUI && typeof SBUI.themeRank === "function" ? SBUI.themeRank(k) : SKINS.findIndex(x => x.id === k);
    const others = Object.keys(REG).filter(k => k !== here && k !== "plain" && SKINS.some(x => x.id === k) && (REG[k].list || []).length).sort((a, b) => rank(a) - rank(b));
    const group = k => { const sk = SKINS.find(x => x.id === k), have = owns("skin", k);
      return `<div class="cp-oth-g"><h4>${esc(sk ? sk.name : k)}${have && !(tagPro() && sk && sk.tier === "pro") ? "" : ` ${PRO_BADGE}`}</h4><div class="cp-oth-list">${REG[k].list.map((x, n) => `<button type="button" class="cp-oth" data-act="comp-theme" data-skin="${esc(k)}" data-slot="${n}" data-id="${esc(x.id)}" title="${esc(`${x.name}: switch to the ${sk ? sk.name : k} theme`)}"><span class="cp-still-box">${stillHtml(x, 64)}</span><span>${esc(x.name)}</span></button>`).join("")}</div></div>`; };
    return mine + (others.length ? `<details class="cp-oth-d"${ui.cpOth ? " open" : ""}><summary>Companions from Other Themes</summary><p class="mini" style="margin:0">Tap one to switch to its theme. Each theme has its own companions.</p>${others.map(group).join("")}</details>` : "");
  }
  function openChange(){
    stopPreviews();
    openSheet(`<form class="sheet cp-sheet">${head("Change Companion")}<div class="sheet-body cp-changebody">${changeBody()}</div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></form>`);
    const body = dlg.querySelector(".cp-changebody"); if (body) wirePreviews(body);
    if (!dlg.open) try { dlg.showModal(); } catch (e) {}
  }
  dlg.addEventListener("toggle", e => { const d = e.target; if (d && d.classList && d.classList.contains("cp-oth-d")) { ui.cpOth = d.open; if (d.open) { const b = dlg.querySelector(".cp-changebody"); if (b) wirePreviews(b); } } }, true);
  function openPicker(){
    try { if (window.SBSFX && SBSFX.ready) SBSFX.ready(["buy", "reveal"]); } catch (e) {}
    stopPreviews();
    openSheet(`<form class="sheet cp-sheet">${head("Study Companion")}<div class="sheet-body cp-pickbody">${pickerBody()}</div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></form>`);
    const body = dlg.querySelector(".cp-pickbody");
    if (body) wirePreviews(body);
    if (!dlg.open) try { dlg.showModal(); } catch (e) {}
  }
  function refreshPicker(){
    if (typeof ui !== "undefined" && ui.tab === "companion") scheduleRender();
    const cb = dlg.open && dlg.querySelector(".sheet-body.cp-changebody");
    if (cb) { const st = cb.scrollTop; cb.innerHTML = changeBody(); cb.scrollTop = st; wirePreviews(cb); return; }
    const body = dlg.open && (dlg.querySelector(".sheet-body.cp-pickbody") || dlg.querySelector("div.cp-shop"));
    if (!body) return;
    const top = body.scrollTop || (body.closest(".sheet-body") || {}).scrollTop;
    if (body.classList.contains("cp-pickbody")) { body.innerHTML = pickerBody(); body.scrollTop = top; wirePreviews(body); }
    else { const sb = body.closest(".sheet-body"), st = sb ? sb.scrollTop : 0; body.innerHTML = shopBody(); wirePreviews(body); if (sb) sb.scrollTop = st; }
  }
  document.addEventListener("change", e => {
    const t = e.target; if (!t || !t.classList || !t.classList.contains("cp-tint-in") || !hexOk(t.value) || !ACC.some(x => x.id === t.dataset.acc)) return;
    if (!pro() && !inPalette(t.value)) { refreshPicker(); return; }
    setCfg({tint: {[t.dataset.acc]: t.value.toLowerCase()}}); curSig = ""; build(); refreshPicker();
  });
  const DLG_CLOSE = () => { stopPreviews(); dlgShut = performance.now(); dockNow(); setTimeout(dockNow, 850); guardSoon("dialog", 80); };
  dlg.addEventListener("close", DLG_CLOSE);

  hook("act", (a, el) => {
    if (a === "comp-open") { openPicker(); return true; }
    if (a === "wh-pro-spin") { if (SC() && SC().spinPro) SC().spinPro(() => { try { refreshPicker(); } catch (e) {} try { render(); } catch (e) {} }); return true; }
    if (a === "comp-change") { openChange(); return true; }
    if (a === "comp-theme") {
      const k = el.dataset.skin, slot = Number(el.dataset.slot) || 0, pickC = REG[k] && REG[k].list[slot];
      if (!pickC) return true;
      if (!owns("skin", k)) { shopUnlock("skin", k); return true; }
      saveStyle({skin: k}); try { applySkin(); } catch (e) {}
      setCfg({pick: {[k]: slot}, on: true}); curSig = ""; build(); refreshPicker(); render();
      toast(`Switched to the ${(SKINS.find(x => x.id === k) || {}).name || "new"} theme with ${pickC.name}`);
      return true;
    }
    if (a === "comp-pick") {
      const slot = Number(el.dataset.slot) || 0;
      const pickC = setOf(skinId())[slot];
      if (!pickC) return true;
      if (!canComp(pickC)) { if (focusLeft(pickC) && owns("comp", pickC.id)) { compBuy(pickC.id); return true; } else shopUnlock("comp", pickC.id); return true; }
      setCfg({pick: {[themeKey(skinId())]: slot}, on: true});
      curSig = ""; build(); refreshPicker();
      later(() => { if (act) { act.eyes("happy"); act.motion("hop"); spawnFx("heart", 2); later(() => act && act.eyes("open"), 1400); } }, 300);
      return true;
    }
    if (a === "comp-wear") {
      const id = el.dataset.acc || "", acc = ACC.find(x => x.id === id), c = current(); if (!c) return true;
      if (id && acc && acc.set && !isEarned(acc)) { buySet(SET_BY[acc.set]); return true; }
      if (id && !isEarned(acc)) { buyProp(acc); return true; }
      const now = wearOf(c), next = !id ? [] : now.includes(id) ? now.filter(x => x !== id) : now.filter(x => slotOf(x) !== slotOf(id)).concat(id);
      setCfg({wear: {[c.id]: next}}); curSig = ""; build(); refreshPicker();
      if (id && next.includes(id) && act) { act.motion("bounce"); spawnFx("sparkle", 2); }
      return true;
    }
    // a Signature Set's tile (the companion's own switches are comp-set too, with a data-key: further down)
    if (a === "comp-set" && !el.dataset.key) { const st = SET_BY[el.dataset.set]; if (!st) return true;
      if (!setOwned(st)) { buySet(st); return true; }
      const c = current(); wearSet(st, !!c && st.pieces.every(id => wearOf(c).includes(id))); return true; }
    if (a === "comp-buy-c") { compBuy(el.dataset.id); return true; }
    if (a === "comp-buy") { buyNow(ACC.find(x => x.id === el.dataset.acc), el); return true; }
    if (a === "comp-buy-back") { const b = buyBack; buyBack = ""; if (b === "picker") openPicker(); else if (b === "shop") styleShop("companions"); else if (b.indexOf("tab:") === 0) styleShop(b.slice(4) === "look" ? "look" : b.slice(4) || "home"); else if (dlg.open) dlg.close(); return true; }
    if (a === "comp-pat") {
      const id = el.dataset.acc, k = el.dataset.pat || "";
      if (!PAT_PROPS.includes(id) || (k && !PATS.some(x => x[0] === k))) return true;
      // without Pro it's only tried on, in the wardrobe's preview (never saved, never on the companion itself)
      if (!pro()) { if (k) PAT_TRY[id] = k; else delete PAT_TRY[id]; refreshPicker(); return true; }
      setCfg({pat: {[id]: k}}); curSig = ""; build(); refreshPicker();
      return true;
    }
    if (a === "comp-pat-pro") { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet("Patterns for your companion's clothes come with Studyboard Pro."); return true; }
    if (a === "comp-tint-pro") { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet("Any color for your companion's clothes comes with Studyboard Pro. The colors above stay free."); return true; }
    if (a === "comp-tint") {
      const id = el.dataset.acc, col = el.dataset.color || "";
      if (!ACC.some(x => x.id === id) || (col && !hexOk(col))) return true;
      setCfg({tint: {[id]: col.toLowerCase()}}); curSig = ""; build(); refreshPicker();
      return true;
    }
    if (a === "comp-rename") {
      const c = current(), inp = dlg.querySelector("#cpName") || document.querySelector("#cpName"); if (!c || !inp) return true;
      const v = inp.value.replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();
      setCfg({names: {[c.id]: v && v !== c.name ? v : ""}}); curSig = ""; build(); refreshPicker();
      toast(v ? `Say hi to ${v}!` : "Name reset");
      return true;
    }
    if (a === "comp-set") {
      const k = el.dataset.key; if (k !== "on" && k !== "talk" && k !== "ai" && k !== "still") return true;
      setCfg({[k]: !!el.checked}); curSig = ""; build();
      if (k === "still") { homeSig = ""; placeSoon(0, true); }
      if (k === "on" && el.checked) later(() => { if (act) { act.motion("hop"); spawnFx("heart", 2); } }, 300);
      return true;
    }
    if (a === "comp-more") { const box2 = dlg.querySelector(".cp-all"); if (box2) { const open = box2.hidden; box2.hidden = !open; el.setAttribute("aria-expanded", open); el.textContent = open ? "Hide Other Themes" : "See Every Theme's Companions"; if (open && !box2.dataset.done) { box2.dataset.done = "1"; box2.innerHTML = allThemesHtml(); } } return true; }
    if (a === "scene-moment") cheer("done", 900);
    return false;
  });
  hook("menu", () => {
    const c = current(); if (!c) return "";
    return `<button data-act="comp-open" data-group="appearance"><span>Study Companion<span class="sub">${isOn() ? `${esc(nameOf(c))}${(k => k.toLowerCase().includes(nameOf(c).toLowerCase()) ? "" : ` the ${esc(k)}`)(c.kind || "companion")} lives in your theme` : "Turned off. A little friend who studies with you."}</span></span></button>` + (phone() ? "" : `<div class="cap-row sb-wide" data-group="appearance"><span style="flex:1;font-weight:600;min-width:12rem">Companion Stays Put<span class="sub">The companion stays in one spot beside the menu instead of moving around.</span></span><label class="anim-tog"><input type="checkbox" data-act="comp-set" data-key="still" ${cfg().still === true ? "checked" : ""}> On</label></div>`);
  });

  /* Style Shop: a Companions tab */
  function allThemesHtml(){
    const names = id => { const s = SKINS.find(x => x.id === id); return s ? s.name : id === "plain" ? "Plain Colors" : id; };
    const keys = ["plain"].concat(SKINS.map(s => s.id).filter(id => REG[id]));
    return keys.filter(k => REG[k]).map(k => `<div class="cp-row"><div class="cp-row-t">${esc(names(k))}${k === themeKey(skinId()) ? `<span class="tp-now">Your Theme</span>` : ""}</div><div class="cp-row-l">${REG[k].list.map((x, i) => `<span class="cp-mini" ${canComp(x) ? "" : `data-act="shop-unlock" data-kind="comp" data-id="${esc(x.id)}" role="button" tabindex="0"`} title="${esc(x.name + ", " + (x.kind || ""))}"><span class="cp-still-box">${stillHtml(x, 64)}</span><span>${esc(x.name)}${compTier(x) === "pro" ? PRO_BADGE : ""}</span></span>`).join("")}</div></div>`).join("");
  }
  function shopBody(){
    return `${pickerBody()}<button type="button" class="btn small cp-more" data-act="comp-more" aria-expanded="false">See Every Theme's Companions</button><div class="cp-all" hidden></div>`;
  }
  const origShop = styleShop;
  styleShop = function (tab) {
    const t = tab || ui.shopTab || "themes";
    if (t !== "companions") {
      const r = origShop.apply(this, arguments);
      try { addShopTab(); iconFitAhead(); } catch (e) { console.warn("companion shop", e); }
      return r;
    }
    const r = origShop.call(this, "notes");
    ui.shopTab = "companions";
    try {
      const body = dlg.querySelector(".sheet.shop .sheet-body");
      if (body) {
        addShopTab();
        const bar = body.querySelector(".ui-shop-bar") || body.querySelector(".shop-tabs");
        [...body.children].filter(el => el !== bar && !el.classList.contains("shop-note") && bar && (bar.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)).forEach(el => el.remove());
        const chips = body.querySelector(".ui-chips"); if (chips) chips.remove();
        body.querySelectorAll('[data-act="shop-tab"]').forEach(b => { const on = b.dataset.id === "companions"; b.setAttribute("aria-selected", on); b.setAttribute("aria-pressed", on); });
        body.insertAdjacentHTML("beforeend", `<div class="cp-shop">${shopBody()}</div>`);
        body.dataset.uiTab = "companions";
        shopChips(body, bar);
        wirePreviews(body.querySelector(".cp-shop"));
        warmStills();
      }
    } catch (e) { console.warn("companion shop", e); }
    return r;
  };
  // The same All / Free / Pro row as the other Style Shop tabs, for this theme's companions
  let shopF = "all";
  function shopChips(body, bar){
    const tiles = [...body.querySelectorAll(".cp-shop .cp-tiles > .cp-tile[data-tier]")];
    const has = new Set(tiles.map(t => t.dataset.tier)), chips = [["all", "All"], ["free", "Free"], ["pro", "Pro"]].filter(([k]) => k === "all" || has.has(k));
    if (!bar || (chips.length < 3 && !STORE.paywall)) return;
    if (!chips.some(([k]) => k === shopF)) shopF = "all";
    const row = document.createElement("div"); row.className = "ui-chips"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Show");
    row.innerHTML = chips.map(([k, l]) => `<button type="button" class="ui-chip" data-cp-f="${k}" aria-pressed="${k === shopF}">${l}</button>`).join("");
    const q = bar.querySelector(".ui-shop-q"); if (q) bar.insertBefore(row, q); else bar.appendChild(row);
    const show = () => { row.querySelectorAll("[data-cp-f]").forEach(c => c.setAttribute("aria-pressed", c.dataset.cpF === shopF)); tiles.forEach(t => { t.hidden = shopF !== "all" && t.dataset.tier !== shopF; }); };
    row.addEventListener("click", e => { const c = e.target.closest("[data-cp-f]"); if (!c) return; shopF = c.dataset.cpF; show(); });
    show();
  }
  function addShopTab(){
    const tabs = dlg.querySelector(".sheet.shop .shop-tabs");
    if (!tabs || tabs.querySelector('[data-id="companions"]')) return;
    tabs.insertAdjacentHTML("beforeend", `<button type="button" role="tab" data-act="shop-tab" data-id="companions" aria-selected="false" aria-pressed="false">Companions</button>`);
  }

  /* For the preview tool, the art check and tests */
  function check(){
    const errs = [], warns = [], ids = new Set(), names = {}, kinds = {}, svgIds = {};
    const known = new Set(SKINS.filter(s => s.group !== "plain").map(s => s.id)); known.add("plain");
    const seenTheme = new Set();
    const E = (who, m) => errs.push(`${who}: ${m}`), W = (who, m) => warns.push(`${who}: ${m}`);
    DATA.forEach((t, ti) => {
      const th = t && t.theme; const who0 = th || "entry " + ti;
      if (!th) { E(who0, "missing theme id"); return; }
      if (!known.has(th)) E(who0, `unknown theme id "${th}"`);
      if (seenTheme.has(th)) E(who0, "theme registered twice"); seenTheme.add(th);
      const list = Array.isArray(t.companions) ? t.companions : [];
      if (list.length !== SET_SIZE(th)) E(who0, `needs exactly ${SET_SIZE(th)} companions (has ${list.length})`);
      if (t.spot && !(num(t.spot.x) && num(t.spot.y) && t.spot.x >= 0 && t.spot.x <= 1 && t.spot.y >= 0.2 && t.spot.y <= 1)) E(who0, "spot must be {x: 0..1, y: 0.2..1}");
      list.forEach((c, i) => {
        const who = `${th} #${i + 1} ${c && c.id || "?"}`;
        if (!c || !c.id) { E(who, "missing id"); return; }
        if (!new RegExp(`^${th}-[a-z0-9]+(-[a-z0-9]+)*$`).test(c.id)) E(who, `id must look like "${th}-<subject>" (lowercase)`);
        if (ids.has(c.id)) E(who, "duplicate id"); ids.add(c.id);
        if (!c.name || typeof c.name !== "string" || c.name.length > 12) E(who, "name: 1 to 12 characters");
        if (!c.kind || c.kind.length > 22) E(who, "kind: 1 to 22 characters, Title Case");
        if (!c.bio || c.bio.length > 80) E(who, "bio: one line, at most 80 characters");
        (names[String(c.name).toLowerCase()] = names[String(c.name).toLowerCase()] || []).push(c.id);
        (kinds[String(c.kind).toLowerCase()] = kinds[String(c.kind).toLowerCase()] || []).push(c.id);
        if (!POSES.includes(c.pose)) E(who, `pose must be one of ${POSES.join(", ")}`);
        if (c.size != null && !(num(c.size) && c.size >= 0.8 && c.size <= 1.15)) E(who, "size must be 0.8 to 1.15");
        const P = c.parts || {};
        Object.keys(P).forEach(k => { if (!PIVOT_PARTS.includes(k) && !STATIC_PARTS.includes(k)) E(who, `unknown part "${k}"`); });
        if (!partSvg(P.body)) E(who, "parts.body is required");
        STATIC_PARTS.forEach(k => { if (P[k] != null && typeof P[k] !== "string") E(who, `parts.${k} must be an SVG string`); });
        PIVOT_PARTS.forEach(k => { if (P[k] == null) return; if (typeof P[k] !== "object" || typeof P[k].svg !== "string" || !pt(P[k].pivot)) E(who, `parts.${k} must be {svg, pivot: [x, y]}`); else if (P[k].pivot.some(v => v < -10 || v > 130)) E(who, `parts.${k} pivot is outside the box`); });
        if ((P.armL && !P.armR) || (P.armR && !P.armL)) W(who, "only one arm (fine if intended)");
        if ((P.wingL && !P.wingR) || (P.wingR && !P.wingL)) E(who, "wings come in pairs (wingL and wingR)");
        if (partSvg(P.head) && !pt(c.neck)) E(who, "neck: [x, y] is required when there is a head");
        const idle = Array.isArray(c.idle) ? c.idle : [];
        if (!idle.length || idle.length > 3) E(who, "idle: 1 to 3 signature idles");
        idle.concat(c.cheer ? [c.cheer] : []).forEach(n => {
          if (IDLES[n] == null) { E(who, `unknown idle "${n}" (use: ${Object.keys(IDLES).join(", ")})`); return; }
          const need = IDLES[n]; if (!need) return;
          const ok = need.split("|").some(alt => alt.split(",").every(p => p === "head" ? !!partSvg(P.head) : !!P[p]));
          if (!ok) E(who, `idle "${n}" needs part(s) ${need.replace(/\|/g, " or ").replace(/,/g, " and ")}`);
        });
        if (!c.cheer) E(who, "cheer: pick a celebration motion from the idle list");
        const e = c.eyes || {};
        if (!(num(e.lx) && num(e.rx) && num(e.y) && num(e.r))) E(who, "eyes needs lx, rx, y, r");
        else { if (e.lx >= e.rx) E(who, "eyes.lx must be left of eyes.rx"); if (e.r < 3 || e.r > 9) E(who, "eyes.r should be 3 to 9"); }
        if (e.style && !EYE_STYLES.includes(e.style)) E(who, `eyes.style must be ${EYE_STYLES.join(", ")}`);
        const m = c.mouth || {};
        if (c.mouths) { MOUTH_STATES.forEach(s => { if (typeof c.mouths[s] !== "string") E(who, `mouths.${s} is missing`); }); }
        else if (!(num(m.x) && num(m.y) && num(m.w))) E(who, "mouth needs x, y, w (or custom mouths)");
        if (m.style && !MOUTH_STYLES.includes(m.style)) E(who, `mouth.style must be ${MOUTH_STYLES.join(", ")}`);
        if (c.cheeks && !(num(c.cheeks.lx) && num(c.cheeks.rx) && num(c.cheeks.y))) E(who, "cheeks needs lx, rx, y");
        const A = c.anchors || {};
        ANCHORS.forEach(k => { if (!pt(A[k])) E(who, `anchors.${k} [x, y, scale] is required`); else if (A[k][0] < 0 || A[k][0] > 120 || A[k][1] < 0 || A[k][1] > 120) E(who, `anchors.${k} is outside the box`); else if (A[k][2] != null && !(num(A[k][2]) && A[k][2] >= 0.5 && A[k][2] <= 1.6)) E(who, `anchors.${k} scale should be 0.5 to 1.6`); });
        Object.keys(A).forEach(k => { if (!ANCHORS.includes(k) && k !== "bow" && k !== "cape") E(who, `unknown anchor "${k}"`); });
        const L = c.lines || {};
        Object.entries(LINE_KINDS).forEach(([k, min]) => {
          const arr = L[k];
          if (!Array.isArray(arr) || arr.length < min) { E(who, `lines.${k} needs at least ${min}`); return; }
          arr.forEach(s => { if (typeof s !== "string" || !s.trim()) E(who, `lines.${k} has an empty line`); else { if (s.length > 60) E(who, `line too long (${s.length} > 60): "${s}"`); if (/[—–]/.test(s)) E(who, `no em or en dashes: "${s}"`); } });
        });
        Object.keys(L).forEach(k => { if (!LINE_KINDS[k]) E(who, `unknown line kind "${k}"`); });
        const all = [PIVOT_PARTS, STATIC_PARTS].flat().map(k => partSvg(P[k])).concat(c.mouths ? MOUTH_STATES.map(s => c.mouths[s] || "") : []).join(" ");
        (all.match(/\sid="([^"]+)"/g) || []).forEach(s => { const id = s.slice(5, -1); if (!id.startsWith(c.id + "-")) E(who, `SVG id "${id}" must start with "${c.id}-"`); if (svgIds[id]) E(who, `SVG id "${id}" is used twice`); svgIds[id] = 1; });
        if (/<svg[\s>]/i.test(all)) E(who, "parts are the inside of the SVG: no <svg> wrapper");
        if (/<(script|image|foreignObject)|href=|url\((?!#)/i.test(all)) E(who, "no scripts, images, links or external urls in the art");
        if (/\b(filter|mask)=/.test(all)) W(who, "filters and masks are slow on phones; prefer plain shapes");
      });
    });
    Object.entries(names).forEach(([n, l]) => { if (l.length > 1) W(l.join(", "), `share the name "${n}"`); });
    Object.entries(kinds).forEach(([n, l]) => { if (l.length > 1) W(l.join(", "), `share the kind "${n}"`); });
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-9999px;top:0;width:240px;height:240px;visibility:hidden";
    document.body.appendChild(host);
    Object.values(REG).forEach(t => t.list.forEach(c => {
      const who = `${t.theme} ${c.id}`;
      try {
        host.innerHTML = rigSvg(c, {wear: ""});
        const svg = host.querySelector("svg"), rig = svg.querySelector(".cp-rig");
        svg.dataset.e = "open"; svg.dataset.prop = "";
        const bb = rig.getBBox();
        if (bb.x < -4 || bb.y < -4 || bb.x + bb.width > 124 || bb.y + bb.height > 124) E(who, `art goes outside the 0 0 120 120 box (${[bb.x, bb.y, bb.x + bb.width, bb.y + bb.height].map(Math.round).join(", ")})`);
        if (bb.height < 58) W(who, `art is small (${Math.round(bb.height)} tall); fill about 70 to 100 of the box`);
        const bottom = bb.y + bb.height;
        if (c.pose !== "float" && (bottom < 106 || bottom > 118)) E(who, `a ${c.pose} companion's feet should touch the ground line y = 112 (bottom is ${Math.round(bottom)})`);
        if (c.pose === "float" && bottom > 112) E(who, `a float companion should hover above y = 112 (bottom is ${Math.round(bottom)})`);
        PIVOT_PARTS.forEach(k => {
          const el = svg.querySelector(".cp-" + k); if (!el || !c.parts[k]) return;
          const b = el.getBBox(), [x, y] = c.parts[k].pivot, pad = 7;
          if (x < b.x - pad || x > b.x + b.width + pad || y < b.y - pad || y > b.y + b.height + pad) E(who, `parts.${k} pivot [${x}, ${y}] is not on the part (part spans ${Math.round(b.x)},${Math.round(b.y)} to ${Math.round(b.x + b.width)},${Math.round(b.y + b.height)})`);
        });
        if (/L$/.test("armL") && c.parts.armL && c.parts.armR) { const l = svg.querySelector(".cp-armL").getBBox(), r = svg.querySelector(".cp-armR").getBBox(); if (l.x + l.width / 2 > r.x + r.width / 2) E(who, "armL must be the arm on the viewer's left"); }
        if (c.parts.earL && c.parts.earR) { const l = svg.querySelector(".cp-earL").getBBox(), r = svg.querySelector(".cp-earR").getBBox(); if (l.x + l.width / 2 > r.x + r.width / 2) E(who, "earL must be the ear on the viewer's left"); }
        if (c.parts.wingL && c.parts.wingR) { const l = svg.querySelector(".cp-wingL").getBBox(), r = svg.querySelector(".cp-wingR").getBBox(); if (l.x + l.width / 2 > r.x + r.width / 2) E(who, "wingL must be the wing on the viewer's left"); }
        const holder = svg.querySelector(partSvg(c.parts.head) ? ".cp-head" : ".cp-body");
        if (holder) { const hb = holder.getBBox(), e = c.eyes; [[e.lx, e.y], [e.rx, e.y], [c.mouth.x, c.mouth.y]].forEach(([x, y]) => { if (num(x) && (x < hb.x || x > hb.x + hb.width || y < hb.y || y > hb.y + hb.height)) E(who, `face feature at ${x}, ${y} is off the ${partSvg(c.parts.head) ? "head" : "body"}`); }); }
      } catch (err) { E(who, "could not draw: " + err.message); }
    }));
    host.remove();
    const scene = SKINS.filter(s => s.group !== "plain" && s.light && !s.plain && s.id !== "terraces").map(s => s.id);
    const missing = scene.filter(id => !REG[id]).concat(REG.plain ? [] : ["plain"]);
    return {errors: errs, warnings: warns, themes: Object.keys(REG).length, companions: Object.keys(BYID).length, missing};
  }

  // A gallery of every state for the preview tool
  function gallery(ids, o){
    o = o || {};
    const list = (ids && ids.length ? ids : Object.keys(REG)).filter(k => REG[k]);
    document.querySelectorAll("#cpGallery").forEach(x => x.remove());
    const g = document.createElement("div"); g.id = "cpGallery"; if (o.dark) g.classList.add("cpg-dark");
    const bg = (k) => { if (k === "plain") return ""; const h = (fire("thumb", k, !!o.dark) || []).find(Boolean); return h || ""; };
    const st = (c, label, opt, px) => `<figure class="cpg-cell"><span class="cpg-art" style="--px:${px || 110}px;--cp-wear:${wearColor2(c)}">${rigSvg(c, opt)}</span><figcaption>${label}</figcaption></figure>`;
    const wearColor2 = c => { if (c.wearColor) return c.wearColor; const s = SKINS.find(x => x.id === c.theme); return s && s.light ? s.light[8] : "#1F6FEB"; };
    g.innerHTML = list.map(k => {
      const t = REG[k], s = SKINS.find(x => x.id === k);
      return `<section class="cpg-theme"><h2>${esc(s ? s.name : "Plain Colors")} <small>${k}</small></h2>${t.list.map(c => {
        const arm = c.parts.armR ? "armR" : c.parts.armL ? "armL" : "", side = arm === "armL" ? 1 : -1;
        const up = arm ? {[arm]: 115 * side} : {};
        const both = {}; ["armL", "armR"].forEach(p => { if (c.parts[p]) both[p] = (p === "armL" ? 1 : -1) * 140; });
        const rows = [
          st(c, "Idle", {}), st(c, "Blink", {eyes: "blink"}), st(c, "Look Left", {look: [-1, 0]}), st(c, "Look Right", {look: [1, 0]}), st(c, "Look Up", {look: [0, -1]}),
          st(c, "Happy", {eyes: "happy", mouth: "smile"}), st(c, "Talking", {mouth: "open"}), st(c, "Sleepy", {eyes: "sleepy", mouth: "sleepy"}),
          st(c, "Studying", {prop: "book", look: [0, 0.8]}), st(c, arm ? "Wave" : "Wave (no arm: hops)", {eyes: "happy", mouth: "smile", rot: up}), st(c, "Cheer", {eyes: "happy", mouth: "open", rot: both})
        ].join("");
        const accs = ACC.map(a => st(c, a.name, {wear: a.id}, 96)).join("") + st(c, "All Parts Moved", {rot: Object.fromEntries(PIVOT_PARTS.filter(p => c.parts[p]).map(p => [p, /L$/.test(p) ? 25 : -25]).concat(partSvg(c.parts.head) ? [["head", 10]] : [])), eyes: "open"}, 96);
        const sizes = [64, 80, 110].map(px => st(c, px + " px", {}, px)).join("");
        return `<div class="cpg-comp"><div class="cpg-head"><b>${esc(c.name)}</b> <span>${esc(c.kind || "")}</span> <em>${esc(c.bio || "")}</em> <code>${esc(c.id)} · ${c.pose} · idle: ${c.idle.join(", ")} · cheer: ${c.cheer}${c.sleepy ? " · sleepy" : ""}</code></div>
          <div class="cpg-scene">${bg(k)}<div class="cpg-row">${rows}</div></div>
          <div class="cpg-row cpg-plain">${accs}${sizes}</div>
          <div class="cpg-lines">${Object.keys(LINE_KINDS).map(kk => `<p><b>${kk}</b> ${(c.lines[kk] || []).map(esc).join(" · ")}</p>`).join("")}</div></div>`;
      }).join("")}</section>`;
    }).join("");
    document.body.appendChild(g);
    return g;
  }

  /* 1.11.1: your companion does the AI work With a companion out */
  const aiName = () => { try { return isOn() && cur ? nameOf(cur) : ""; } catch (e) { return ""; } };
  let faceSig = "", faceHtml = "", faceRetry = 0, faceTries = 0, faceBox = {id: "", vb: ""};
  function faceFor(){
    if (!aiName()) return "";
    const sig = cur.id + "|" + wearOf(cur) + "|" + JSON.stringify(tintsNow()) + "|" + JSON.stringify(patsNow()) + "|" + nameOf(cur) + (cur.stub ? "|still" : "");
    if (sig !== faceSig) {
      const f = faceSvg(cur, wearOf(cur)), id = cur.id + (cur.stub ? "|still" : "");
      // Not measured yet (the page wasn't laid out, starting up or in the background, or a Pro companion's picture is still
      // loading): uncropped, the drawing looks tiny in its button. So it's shown with its last crop, or not at all (the plain
      // AI icon stays), and the next look measures again. Only when it can't be measured at all is it shown uncropped.
      faceSig = f.cropped ? sig : sig + "|uncropped";
      faceHtml = f.cropped || faceTries >= 20 ? f.html : faceBox.id === id ? f.html.replace(`viewBox="0 0 ${VB} ${VB}"`, faceBox.vb) : "";
      if (f.cropped) { faceTries = 0; faceBox = {id, vb: (/viewBox="[^"]*"/.exec(f.html) || [""])[0]}; }
      else if (!faceRetry && faceTries++ < 20) faceRetry = setTimeout(() => { faceRetry = 0; faceSoon(); }, 1000);
    }
    return faceHtml;
  }
  // The happy face for an AI button, cropped to a square around the drawing itself. Each companion sits somewhere
  // different in its 120x120 box (a tall one fills it, a small one sits low, a sparkle reaches up), so without this
  // some faces ride high and some low next to the button's text.
  function faceSvg(c, wear){
    const html = rigSvg(c, {eyes: "happy", mouth: "smile", wear: wear || []}).replace(/<g class="cp-zs">[\s\S]*?<\/g>/, "");
    const crop = b => { const s = Math.max(b.width, b.height) + 6, x = b.x + b.width / 2 - s / 2, y = b.y + b.height / 2 - s / 2;   // (a little room for the outlines: getBBox leaves out strokes)
      return {html: html.replace(`viewBox="0 0 ${VB} ${VB}"`, `viewBox="${f1(x)} ${f1(y)} ${f1(s)} ${f1(s)}"`), cropped: true}; };
    // a Pro companion's stand-in picture: getBBox gives the whole picture with its empty margins, so its drawn part is looked up instead
    if (c.stub) { const b = stubBox(c); return b ? crop(b) : {html, cropped: b === null}; }
    try {
      const m = document.createElement("div");
      m.style.cssText = "position:fixed;left:-1000px;top:0;width:120px;height:120px;visibility:hidden;pointer-events:none;contain:strict";
      m.innerHTML = html; document.body.appendChild(m);
      const b = m.querySelector(".cp-rig").getBBox(); m.remove();
      if (!(b.width > 1 && b.height > 1)) return {html, cropped: false};
      return crop(b);
    } catch (e) { return {html, cropped: false}; }
  }
  // Where the drawing sits in a stand-in picture, in the companion's own units (the picture has a 15% margin all round: rigSvg).
  // undefined: still loading (the faces are drawn again when it's known); null: it can't be read
  const stubBoxes = {};
  function stubBox(c){
    const id = c.id; if (id in stubBoxes) return stubBoxes[id];
    stubBoxes[id] = undefined;
    const im = new Image(), done = b => { stubBoxes[id] = b; faceSoon(); };
    im.onerror = () => { delete stubBoxes[id]; };   // (offline: asked for again at the next look)
    im.onload = () => {
      try {
        const n = 104, cv = document.createElement("canvas"); cv.width = cv.height = n;
        const g = cv.getContext("2d", {willReadFrequently: true}); g.drawImage(im, 0, 0, n, n);
        const a = g.getImageData(0, 0, n, n).data; let l = n, t = n, r = -1, b = -1;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (a[(y * n + x) * 4 + 3] > 40) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
        const k = VB * 1.3 / n, o = -VB * 0.15;
        done(r < l ? null : {x: o + l * k, y: o + t * k, width: (r - l + 1) * k, height: (b - t + 1) * k});
      } catch (e) { done(null); }
    };
    im.src = stubImg(c);
    return undefined;
  }
  // Each copy of the face gets its own gradient and clip ids
  let faceN = 0;
  const faceIds = html => { const n = "f" + (++faceN); return html.replace(/\bid="([^"]+)"/g, (m, id) => `id="${id}-${n}"`).replace(/url\(#([^)]+)\)/g, (m, id) => `url(#${id}-${n})`).replace(/href="#([^"]+)"/g, (m, id) => `href="#${id}-${n}"`); };
  // A face drawn again (a page or tab redrawn) would start its looping motions, like an accessory's bob, from the beginning, so they'd
  // jump on every switch. Each loop is set on the page's own clock instead: a new copy carries on exactly where the last one was.
  const faceClock = el => { try { el.getAnimations({subtree: true}).forEach(a => { const t = a.effect && a.effect.getTiming && a.effect.getTiming(); if (t && t.iterations === Infinity && a.startTime !== 0) a.startTime = 0; }); } catch (e) {} };
  function swapFaces(root){
    const html = faceFor();
    const icons = (root || document).querySelectorAll ? (root || document).querySelectorAll("svg.ai-ic:not(.cp-ai-keep)") : [];
    if (!html) { document.querySelectorAll(".cp-ai-face").forEach(el => { const sv = el.querySelector(":scope > svg.ai-ic-orig"); if (sv) { sv.classList.remove("ai-ic-orig"); sv.classList.add("ai-ic"); el.replaceWith(sv); } else el.remove(); }); return; }
    icons.forEach(ic => {
      if (ic.closest(".cp-ai-face")) return;
      const w = document.createElement("span");
      w.className = "ai-ic cp-ai-face"; w.setAttribute("aria-hidden", "true"); w.title = aiName();
      w.style.setProperty("--cp-wear", wearColor(cur));
      w.innerHTML = faceIds(html);
      ic.replaceWith(w);
      ic.classList.remove("ai-ic"); ic.classList.add("ai-ic-orig"); ic.style.display = "none"; w.appendChild(ic);
      faceClock(w);
    });
    document.querySelectorAll(".cp-ai-face").forEach(el => { if (el.dataset.sig !== faceSig) { const orig = el.querySelector(":scope > svg.ai-ic-orig"); el.innerHTML = faceIds(html); if (orig) el.appendChild(orig); el.dataset.sig = faceSig; el.title = aiName(); el.style.setProperty("--cp-wear", wearColor(cur)); faceClock(el); } });
  }
  function faceSwapNow(){ try { swapFaces(document); } catch (e) {} faceSoon(); }
  let faceQ = 0;
  const faceSoon = () => { if (faceQ) return; faceQ = 1; queueMicrotask(() => { faceQ = 0; try { swapFaces(document); } catch (e) {} }); };
  try { new MutationObserver(muts => { for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches("svg.ai-ic") || n.querySelector("svg.ai-ic"))) { faceSoon(); return; } }).observe(document.documentElement, {childList: true, subtree: true}); } catch (e) {}
  hook("render", () => faceSoon());
  // back from the background: anything measured while hidden is measured again
  document.addEventListener("visibilitychange", () => { if (!document.hidden && faceSig.endsWith("|uncropped")) faceSoon(); });
  // Starting an AI task yourself
  const WORKING = ["On it! Give me a sec!", "Ooh, I can do that! Working on it!", "Leave it to me! Thinking hard!", "Yes! Let me work my magic!"];
  const READY = ["All done! Take a look!", "Ta-da! Here you go!", "Finished! I think you'll like it!", "Done and done! Check it out!"];
  const OOPS = ["Hmm, that didn't work. Want to try again?", "Oops, I got stuck. Can we try that again?"];
  // One job can be several AI requests in a row (a lookup that tries the web, then the school's pages, then memory):
  // the companion says "On it" once, and one line at the end for how the whole job went, not one per request
  let cpAiBusy = 0, cpAiTalkT = 0, cpJobT = 0, cpJobTalked = false;
  const CP_JOB_GAP = (window.__SB_TEST && window.__SB_CP_GAP) || 1500;
  // A request that failed isn't a job that failed: most features try again, try another AI or use the app's own reading, and
  // the result still arrives (it used to say "that didn't work" and then the result popped up). So after a failed request it
  // waits longer, and stays quiet if anything worked or a result was shown on screen in the meantime.
  const CP_FAIL_GAP = (window.__SB_TEST && window.__SB_CP_FAIL_GAP) || 6000;
  const dlgSig = () => { try { return dlg.open ? dlg.innerHTML.length + ":" + ((dlg.firstElementChild || {}).className || "") : "closed"; } catch (e) { return ""; } };
  let cpOkAt = 0;
  try {
    const origAI = aiCall;
    const settle = ok => {
      if (ok) cpOkAt = Date.now();
      cpAiBusy = Math.max(0, cpAiBusy - 1);
      if (cpAiBusy) return;
      clearTimeout(cpAiTalkT); clearTimeout(cpJobT);
      const failAt = Date.now(), sig0 = dlgSig();
      cpJobT = setTimeout(() => {
        if (cpAiBusy) return;
        cpJobTalked = false;
        if (!act || quietNow2() || ok === null) return;
        if (ok && Date.now() - cpJobFail < CP_JOB_GAP + 500) ok = false;
        if (ok) { lastCheer = 0; cheer("task"); say(pickFrom("ai:ready", READY), {cheer: true, ms: 3600}); return; }
        // it came through after all (a later request worked, or its result is on screen): nothing to apologise for
        if (cpOkAt > failAt || dlgSig() !== sig0) return;
        say(pickFrom("ai:oops", OOPS), {ms: 4000});
      }, ok === false ? CP_FAIL_GAP : CP_JOB_GAP);
    };
    // the AI answered but the job still failed: "didn't work" instead of the "done" line that was waiting
    let cpJobFail = 0;
    document.addEventListener("sb-ai-job", e => {
      if (!(e.detail && e.detail.ok === false)) return;
      cpJobFail = Date.now();
      if (cpAiBusy) return;
      clearTimeout(cpJobT); cpJobTalked = false;
      if (act && !quietNow2()) say(pickFrom("ai:oops", OOPS), {ms: 4000});
    });
    aiCall = async function(o){
      // quiet: the caller speaks for itself (Ask's own answer goes in the bubble)
      const mine = !(o && (o.auto || o.quiet)) && !!aiName() && talkOn();
      if (!mine) return origAI.apply(this, arguments);
      cpAiBusy++;
      clearTimeout(cpJobT);
      if (!cpJobTalked) {
        clearTimeout(cpAiTalkT);
        cpAiTalkT = setTimeout(() => { if (cpAiBusy && act && !quietNow2() && !cpJobTalked) { cpJobTalked = true; say(pickFrom("ai:work", WORKING), {ms: 3200}); act.eyes("open"); act.look(0, -0.7); act.motion(act.has("armL") || act.has("armR") ? "wave" : "hop"); } }, 500);
      }
      try {
        const r = await origAI.apply(this, arguments);
        settle(true);
        return r;
      } catch (e) {
        settle(e && /abort|cancel/i.test(String(e.code || e.name || e.message || "")) ? null : false);
        throw e;
      }
    };
  } catch (e) { console.warn("companion ai", e); }
  // Like quietNow, but a dialog being open is fine (most AI work starts from one)
  const quietNow2 = () => !isOn() || !talkOn() || !cur || !box || box.hidden || document.hidden;

  window.SBCOMP = {
    // a Signature Set on the companion in use, for the Bucks buy sheet (97-credits.js)
    setArt: id => { const st = SET_BY[id], c = current(); if (!st) return ""; const slots = st.pieces.map(slotOf); return c ? previewHtml(c, wearOf(c).filter(x => !slots.includes(slotOf(x))).concat(st.pieces), 150) : st.pieces.map(x => `<span class="cp-acc-ic">${propIcon(ACC.find(a => a.id === x))}</span>`).join(""); },
    sets: () => SETS.map(st => ({id: st.id, name: st.name, owned: setOwned(st), pieces: st.pieces.slice()})),
    // The Style Shop (99-shop-home.js, 97-ui-shop.js, 97-credits.js): every set with what it's made to match, whether it's on, and
    // pictures of it (a companion wearing the whole set, or its pieces in a row when there's no companion drawn to wear it)
    setList: () => SETS.map(st => ({id: st.id, name: st.name, cat: st.theme, blurb: st.blurb, skins: st.skins.slice(), pieces: st.pieces.map(id => (ACC.find(a => a.id === id) || {}).name || id), owned: setOwned(st), on: setWorn(st)})),
    setsFor: th => SETS.filter(st => st.skins.includes(th)).map(st => st.id),
    setWorn: id => setWorn(SET_BY[id]),
    // the set the companion in use has all of on now ("" when none)
    setNow: () => { const st = SETS.find(setWorn); return st ? st.id : ""; },
    setIcons: id => { const st = SET_BY[id]; return st ? `<span class="cp-set-ics" aria-hidden="true">${st.pieces.map(x => `<span class="cp-acc-ic" style="--cp-wear:${ACC_DEF[x] || "#5A95FF"}">${propIcon(ACC.find(a => a.id === x))}</span>`).join("")}</span>` : ""; },
    // cid: the companion to wear it (the one in use when left out); one not drawn yet (its theme's pack isn't here) shows the pieces
    // (a picture: 98-companion.js setPicUrl; it fills the box it's put in)
    setPic: (id, cid) => { const st = SET_BY[id], c = cid ? BYID[cid] : current(); if (!st) return ""; if (!c || c.stub) return SBCOMP.setIcons(id); return `<img class="cp-setpic" src="${setPicUrl(c, st)}" alt="" decoding="async" draggable="false">`; },
    wearSet: id => { const st = SET_BY[id]; if (!st || !setOwned(st) || !current()) return false; if (!setWorn(st)) wearSet(st, false); return true; },
    buySet: id => { const st = SET_BY[id]; if (st) buySet(st); },
    // the Style Shop page a set's sheet was opened from ("" when it wasn't), for going back there once it's bought
    setBack: () => buyBack.indexOf("tab:") === 0 ? buyBack.slice(4) || "home" : "",
    // how an accessory is got, in words ("how do i get the little crown"): its price in Studyboard Credits and how credits are earned;
    // null for no such accessory (whole words only: "what do i have tomorrow" has "hat" inside "what", and isn't about the Tiny Hat)
    earnInfo: name => { try { const n = String(name || "").toLowerCase(), wd = s => new RegExp("\\b" + String(s).toLowerCase().replace(/[^a-z ]/g, "") + "s?\\b").test(n); const a = ACC.find(x => (!x.vip || isEarned(x)) && (wd(x.name) || wd(x.name.split(" ").pop()) || wd(x.id))); if (!a) return null;
      if (isEarned(a)) return `You already have the ${a.name}. Open Companion, then Wardrobe, to put it on.`;
      if (a.gift) return `The ${a.name} isn't sold: it's ${a.giftNote || "a holiday gift"}.`;
      const bal = credits();
      return `The ${a.name} costs ${creditsTxt(a.price)} (Studyboard Credits, the gold coins you earn by studying)${a.festive ? ", and it's only sold between Dec 1 and Jan 6" : ""}. You have ${creditsTxt(bal)}${bal >= a.price ? ", so you can buy it now" : `, so ${(a.price - bal).toLocaleString()} to go`}. Credits come from focus time, flashcards, practice quizzes, finished tasks and presentation practice, more for harder work. Open Companion, then Wardrobe, to buy it.`; } catch (e) { return null; } },
    accessoryNames: () => ACC.filter(x => !x.vip || canWear(x)).map(x => x.name),
    // where each accessory is worn (head, face, neck, chest), for the wear review tool
    slots: () => Object.fromEntries(ACC.map(a => [a.id, slotOf(a.id)])),
    // a holiday present's wrapping, drawn (for previews and tests): its SVG
    // a present or a new accessory is up, or something a popup shouldn't cover is going on (98-holiday-popups.js waits for it)
    busy: () => giftOn || revealOn || revealBusy() || midWork() || setupJustDone() > 0,
    giftBox: wrap => giftBox(wrap), gifts: () => GIFTS.map(g => Object.assign({}, g)),
    // an accessory's picture and rarity, for the credits reward screens (98-0study-credits.js)
    propIcon: id => { const a = ACC.find(x => x.id === id); return a ? propIcon(a) : ""; }, rarityOf: id => rarityOf(ACC.find(x => x.id === id)),
    // every accessory with its rarity and whether it's owned (the prize wheel picks unowned ones), and putting one on by id
    accList: () => ACC.filter(a => !a.gift || a.wheel).map(a => ({id: a.id, name: a.name, rarity: rarityOf(a), price: a.price, owned: isEarned(a), festive: !!a.festive, wheel: !!a.wheel})),
    wearId: id => { try { const a = ACC.find(x => x.id === id), c = current(); if (!a || !c || !canWear(a)) return false; const now = wearOf(c); setCfg({wear: {[c.id]: now.filter(x => slotOf(x) !== slotOf(a.id)).concat(a.id)}}); curSig = ""; build(); try { refreshPicker(); } catch (e) {} return true; } catch (e) { return false; } },
    aiName, face: () => faceFor(), faceOf: id => BYID[id] ? faceSvg(BYID[id]).html : "",
    // For the Companion tab's Wardrobe
    wardrobe: () => { try { const b = pickerBody(), i = b.indexOf('<h3 class="fsec cp-acc-h">'), j = b.indexOf('<h3 class="fsec">Options</h3>'); if (i < 0) return ""; let w = b.slice(i, j > i ? j : undefined); const k = w.indexOf('<h3 class="fsec">How to Earn Credits</h3>'); if (k >= 0) w = w.slice(0, k) + '<details class="cpt3-how"><summary>How to Earn Credits</summary>' + w.slice(k + '<h3 class="fsec">How to Earn Credits</h3>'.length) + '</details>'; return w; } catch (e) { return ""; } },
    wearColor: () => { try { const c = current(); return c ? wearColor(c) : ""; } catch (e) { return ""; } },
    // Wearing or taking off an accessory by its name (the chat's "put on your scarf", "take off the glasses"): what happened, in words
    wearByName: (name, on) => { try {
      const c = current(); if (!c) return "There's no companion to dress right now.";
      const n = String(name || "").toLowerCase().replace(/\b(your|the|my|a|an)\b/g, " ").replace(/\s+/g, " ").trim(), now = wearOf(c);
      if (!on && /^(all|everything|it all|them all|accessories|all accessories)$/.test(n)) { setCfg({wear: {[c.id]: []}}); curSig = ""; build(); return "I took everything off."; }
      // a kind of thing ("a hat", "something for your neck"): the first of that kind it has earned (one it isn't wearing first)
      const KIND = [[/\b(hat|hats|headwear|something on (your|my) head)\b/, ["hat", "beanie", "cap", "crown"].concat(MORE.filter(a => a.slot === "head").map(a => a.id))], [/\b(cap)\b/, ["cap"]], [/\b(sunglasses|shades)\b/, ["sunglasses", "heartshades", "starshades", "diamondshades", "sunburst", "pixelshades"]], [/\b(glasses|specs|spectacles|eyewear)\b/, ["glasses"].concat(MORE.filter(a => a.slot === "face").map(a => a.id))],
        [/\b(goggles)\b/, ["goggles", "steampunk", "galaxygoggles"]], [/\b(mask)\b/, ["masquerade", "phoenixmask"]],
        [/\b(scarf|scarves)\b/, ["scarf", "galaxyscarf", "boa", "bandana"]], [/\b(something (for|on) (your|my) neck|neckwear)\b/, ["scarf", "cape"].concat(MORE.filter(a => a.slot === "neck").map(a => a.id))], [/\b(tie|bow ?tie)\b/, ["bowtie"]], [/\b(necklace)\b/, ["pearls", "beads", "crystal", "amulet", "lei", "medal"]], [/\b(medal)\b/, ["medal"]], [/\b(cape|cloak)\b/, ["cape"]], [/\b(pin|brooch)\b/, MORE.filter(a => a.slot === "chest" && a.at === "pin").map(a => a.id)], [/\b(badge|star)\b/, ["star"]], [/\b(crown|tiara)\b/, ["crown"]], [/\b(beanie|toque|tuque)\b/, ["beanie"]]];
      const kind = on ? KIND.find(([re]) => re.test(n)) : null;
      if (kind && !ACC.some(x => x.name.toLowerCase() === n)) {
        const opts = kind[1].map(id => ACC.find(x => x.id === id)).filter(Boolean), have = opts.filter(x => canWear(x));
        if (!have.length) return `I haven't unlocked ${kind[1].length > 1 ? "a " + n.replace(/^(a|an|some)\s+/, "") : "the " + opts[0].name} yet. You can buy ${kind[1].length > 1 ? "one" : "it"} in the Wardrobe with Studyboard Credits.`;
        const pick = have.find(x => !now.includes(x.id)) || have[0];
        if (now.includes(pick.id)) return `I'm already wearing my ${pick.name}!`;
        setCfg({wear: {[c.id]: now.filter(x => slotOf(x) !== slotOf(pick.id)).concat(pick.id)}}); curSig = ""; build(); try { refreshPicker(); } catch (e) {}
        return `I put on my ${pick.name}!`;
      }
      const sc = a => { const m = a.name.toLowerCase(); return m === n ? 10 : m.includes(n) || n.includes(m) ? 6 : n.split(" ").filter(w => w.length > 2 && m.includes(w)).length * 2; };
      const a = ACC.filter(x => !x.vip || canWear(x)).sort((x, y) => sc(y) - sc(x))[0]; if (!a || sc(a) < 2) return `I don't have an accessory called "${name}". Open the Wardrobe to see them all.`;
      if (!on) { if (!now.includes(a.id)) return `I'm not wearing my ${a.name}.`; setCfg({wear: {[c.id]: now.filter(x => x !== a.id)}}); curSig = ""; build(); return `I took off my ${a.name}.`; }
      if (now.includes(a.id)) return `I'm already wearing my ${a.name}!`;
      if (!canWear(a)) return a.gift ? `I don't have the ${a.name} yet. It's ${a.giftNote || "a holiday gift"}.` : `I haven't unlocked the ${a.name} yet. It's ${creditsTxt(a.price)} in the Wardrobe (you have ${credits().toLocaleString()}).`;
      setCfg({wear: {[c.id]: now.filter(x => slotOf(x) !== slotOf(a.id)).concat(a.id)}}); curSig = ""; build(); try { refreshPicker(); } catch (e) {}
      return `I put on my ${a.name}!`;
    } catch (e) { return "I couldn't change my outfit just now."; } },
    // an accessory's colour from words ("blue", "dark green", "#3366ff"): the exact colour with Pro, else the closest of the free tints
    tintByName: (item, color) => { try {
      const c = current(); if (!c) return "There's no companion to dress right now.";
      const n = String(item || "").toLowerCase(), now = wearOf(c);
      const KIND = {hat: ["hat", "beanie", "cap", "crown"].concat(MORE.filter(a => a.slot === "head").map(a => a.id)), cap: ["cap"], glasses: ["glasses"].concat(MORE.filter(a => a.slot === "face").map(a => a.id)), scarf: ["scarf", "galaxyscarf", "boa", "bandana"], tie: ["bowtie"], bowtie: ["bowtie"], medal: ["medal"], cape: ["cape"], badge: ["star"], star: ["star"], crown: ["crown"], beanie: ["beanie"]};
      const k = Object.keys(KIND).find(x => new RegExp("\\b" + x + "s?\\b").test(n.replace(/bow ?tie/, "bowtie")));
      const ids = k ? KIND[k] : ACC.filter(a => n.includes(a.name.toLowerCase())).map(a => a.id);
      const a = ACC.find(x => ids.includes(x.id) && now.includes(x.id)) || ACC.find(x => ids.includes(x.id));
      if (!a) return `I don't have a "${item}". Open the Wardrobe to see what I can wear.`;
      const NAMED = {red: "#DC2626", pink: "#EC4899", purple: "#7C3AED", violet: "#8B5CF6", blue: "#3B6FE0", "light blue": "#60A5FA", "dark blue": "#1E3A8A", navy: "#1E3A8A", teal: "#0F766E", cyan: "#06B6D4", turquoise: "#14B8A6", green: "#16A34A", "dark green": "#166534", lime: "#84CC16", yellow: "#EAB308", gold: "#CA8A04", orange: "#EA580C", brown: "#92400E", black: "#111827", white: "#F9FAFB", gray: "#6B7280", grey: "#6B7280", rainbow: "#8E6BE0", maroon: "#7F1D1D", lavender: "#A78BFA", mint: "#6EE7B7", coral: "#F97362", peach: "#FDBA74"};
      const w = String(color || "").toLowerCase().trim(), hex = /^#[0-9a-f]{6}$/i.test(w) ? w : NAMED[w] || NAMED[w.replace(/^(light|dark|bright|pale)\s+/, "")];
      if (!hex) return `What colour should my ${a.name} be? For example: blue, red or green.`;
      const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), d2 = (x, y) => { const p = rgb(x), q = rgb(y); return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; };
      const pick = pro() ? hex : TINTS.slice().sort((x, y) => d2(x, hex) - d2(y, hex))[0];
      setCfg({tint: {[a.id]: pick}}); curSig = ""; build(); try { refreshPicker(); } catch (e) {}
      return `My ${a.name} is ${w.replace(/^#.*/, "that colour")} now!${now.includes(a.id) ? "" : ` (Put it on to see it: say "wear my ${a.name.toLowerCase()}".)`}`;
    } catch (e) { return "I couldn't change that colour just now."; } },
    // The accessories it has earned (it can wear), by name, for the chat's "what accessories do I have"
    ownedNames: () => { try { return ACC.filter(a => canWear(a)).map(a => a.name); } catch (e) { return []; } },
    // how each accessory is got, in words (for the chat: "how do I get the little crown"): bought with Studyboard Credits
    unlockWays: () => { try { return ACC.filter(x => !x.vip || canWear(x)).map(x => ({name: x.name, have: canWear(x), price: x.price, ways: [x.wheel ? "Win it on the prize wheel (a Mythical: 1 in 100 wheels have it in place of the Legendary)" : x.gift ? `Find it ${x.giftNote || "in a holiday present"}` : `Buy it in the Wardrobe for ${creditsTxt(x.price)}${x.festive ? " (Dec 1 to Jan 6)" : ""}`]})); } catch (e) { return []; } },
    // Studyboard Credits for the chat ("how many credits do I have")
    credits: () => credits(),
    wornNames: () => { try { const c = current(); return c ? wearOf(c).map(id => (ACC.find(a => a.id === id) || {}).name).filter(Boolean) : []; } catch (e) { return []; } },
    // A close-up of the face (a headshot, for small round pictures)
    head: (id, o) => {
      const c = id ? BYID[id] : cur; if (!c) return "";
      const svg = rigSvg(c, Object.assign({eyes: "happy", mouth: "smile", wear: c === cur ? wearOf(c) : []}, o)).replace(/<g class="cp-zs">[\s\S]*?<\/g>/, "");
      const ey = num(c.eyes && c.eyes.y) ? c.eyes.y : 60, size = 90, y = Math.max(0, Math.min(VB - size, ey - 50));
      return svg.replace(`viewBox="0 0 ${VB} ${VB}"`, `viewBox="${(VB - size) / 2} ${f1(y)} ${size} ${size}"`);
    },
    // What the companion in use is wearing, as short text to share with your groups ("hat:#E5484D:dots,scarf"), and another member's
    // headshot wearing theirs: only pieces, colours and patterns this app knows are drawn
    wearCode: () => { const c = current(); if (!c) return ""; const t = tintsNow(), p = patsNow(); return wearOf(c).map(id => [id, hexOk(t[id]) ? t[id] : "", p[id] || ""].join(":").replace(/:+$/, "")).join(","); },
    headWith: (id, code) => {
      const wear = [], tint = {}, pat = {};
      String(code || "").slice(0, 200).split(",").forEach(x => { const [a, t, p] = x.split(":"); if (!ACC.some(y => y.id === a)) return; wear.push(a); if (hexOk(t)) tint[a] = t; if (PAT_PROPS.includes(a) && PATS.some(y => y[0] === p)) pat[a] = p; });
      return SBCOMP.head(id, {wear, tint, pat, onStill: true});
    },
    drawn: id => !!(BYID[id] && !BYID[id].stub),
    // Where it sits in the Companion tab's circle: px up to centre it, px down to leave room for a hat (for tests and review sheets)
    seat: (id, px, worn) => { const c = BYID[id]; return c ? {lift: seatLift(c, px), drop: seatDrop(c, px, worn)} : null; },
    // For tools/companion-wear-review.js
    fit: id => { const c = BYID[id]; return c ? JSON.parse(JSON.stringify({anchors: c.anchors, eyes: c.eyes, mouth: c.mouth, neck: c.neck, head: !!partSvg(c.parts.head), hatTop: !!c.hatTop})) : null; },
    // The next accessory to save up for (the cheapest one not yet owned that's on sale), for the end of a study session:
    // {id, name, price, have, left}; the kind of effort no longer matters, every kind earns credits
    nextFor: () => { try { const a = ACC.filter(x => !isEarned(x) && forSale(x)).sort((x, y) => x.price - y.price)[0]; if (!a) return null;
      const have = credits(); return {id: a.id, name: a.name, price: a.price, have: Math.min(have, a.price), left: Math.max(0, a.price - have)}; } catch (e) { return null; } },
    check, gallery, rigSvg: (id, o) => BYID[id] ? rigSvg(BYID[id], o) : "", stillUrl: id => BYID[id] ? stillUrl(BYID[id]) : "", stillHtml: (id, px) => BYID[id] ? stillHtml(BYID[id], px || 64) : "", stageHtml: (id, setId) => BYID[id] ? stageHtml(BYID[id], setId && SET_BY[setId] && !BYID[id].stub ? setOn(BYID[id], SET_BY[setId]) : null) : "", wearColorOf: id => BYID[id] ? wearColor(BYID[id]) : "",
    themes: () => Object.keys(REG), list: k => (REG[k] ? REG[k].list : []).map(c => ({id: c.id, name: c.name, kind: c.kind, pose: c.pose})),
    // Every companion, for the Your Photo theme editor's "Companions" picker
    all: () => Object.keys(REG).flatMap(k => REG[k].list.map(c => ({id: c.id, name: c.name, kind: c.kind || "", theme: k, owned: canComp(c)}))),
    current: () => current() && current().id, mood: () => mood, el: () => box, open: openPicker,
    // the new-prop reveal, for tests and previews
    reveal: id => { const a = ACC.find(x => x.id === id); if (a && !revealQ.some(x => x.id === a.id)) { revealQ.push(a); revealSoon(); } return !!a; },
    tap: () => react(), cheer: k => { lastCheer = 0; cheer(k || "task"); }, greet: () => { try { sessionStorage.removeItem(GREET_KEY); } catch (e) {} greet(); },
    say: (t, o) => say(t, Object.assign({again: true}, o)),
    // the daily hello's lines for a date ("Happy Monday, Sam!", or a holiday's), and saying it now as if it were a new day
    hello: (iso, n) => hello(iso || todayISO(), n === undefined ? userName() : n), helloNow: () => { try { localStorage.removeItem(HELLO_KEY); } catch (e) {} dailyHello(); },
    // A trip to a corner or any point (clamped into the allowed range), in a chosen style
    trip: (x, y, style) => {
      if (!box || !cur) return false;
      const px = +box.dataset.px, rg = range(px, true), from = {left: +box.dataset.x, top: +box.dataset.y};
      const to = {left: Math.round(Math.max(rg.L, Math.min(rg.R, x))), top: Math.round(Math.max(rg.T, Math.min(rg.B, y))), kind: "ground", px};
      box.style.left = to.left + "px"; box.style.top = to.top + "px"; box.dataset.x = to.left; box.dataset.y = to.top; homeSig = [to.left, to.top, px].join(",");
      travel(from, to, px, style); return true;
    },
    range: () => cur ? range(sizePx(cur), true) : null,
    clamp: why => clamp(why || "api"), safe: () => safeRect(true), bounds: () => { const V = visual(), b = front && front.querySelector(".cp-bubble.on"), r = b && b.getBoundingClientRect(); return {visual: V, safe: safeRect(true), bubble: r ? r.toJSON() : null, hit: box ? box.querySelector(".cp-hit").getBoundingClientRect().toJSON() : null, shrink, fixes: guardFixes, last: guardLast, ext: vext, range: cur ? range(sizePx(cur), true) : null, fab: fabRect(), over: box ? box.dataset.over : "", spot: box ? box.dataset.spot : "", hitOff: box ? box.querySelector(".cp-hit").classList.contains("cp-hit-off") : false}; },
    hit: (x, y) => ours(x, y), refresh: () => { curSig = ""; build(); }, place: fresh => { passCacheReset(); homeSig = ""; place(fresh !== false); },
    motion: n => act && act.motion(n), ACC: ACC.map(a => Object.assign({}, a)), IDLES: Object.keys(IDLES),
    wearing: () => cur ? wearOf(cur).join("_") : "", hours,
    _actor: (id, el) => BYID[id] ? actor(BYID[id], el, {}) : null,
    // For tests
    settings: () => JSON.parse(JSON.stringify(cfg())), setCfg: patch => { setCfg(patch); curSig = ""; build(); },
    setSkin: id => { state.settings = Object.assign({}, state.settings, {style: Object.assign({}, state.settings.style, {skin: id, skinAt: Date.now()})}); saveSettings(); applySkin(); },
    plan: () => ({paywall: paywall(), pro: pro()}), pomoMinutes: () => Number((state.settings.pomo || {}).focus) || 25,
    home: () => ({home, rect: box && !box.hidden ? box.getBoundingClientRect().toJSON() : null}),
    brain: () => ({mood, energy: BR.energy, taskDone: BR.taskDone && BR.taskDone.title, context: contextKinds()}),
    ai: () => aiRead(), think, idle: ms => { BR.input = Date.now() - ms; think(); },
    _speech: SPEECH, _speechGuard: speechGuard, line: () => tapLine(), idea: () => ideaNow(), offer: () => { const i = ideaNow(); if (i) say(i.text, {idea: i}); return i ? i.text : ""; },
    peek: () => screenPeek(), askScreen: async q => aiAsk(q, await screenCtx()),
    usage: () => aiUsage(), ask: q => aiAsk(q), askOpen: () => { say("Hi!", {ask: askShown()}); openAsk(); }, askAvailable: () => askAvailable(),
    setPomo: min => { state.settings = Object.assign({}, state.settings, {pomo: Object.assign({}, state.settings.pomo, {focus: min})}); saveSettings(); },
    chatTick: () => chatTick(true), bubble: () => { const b = front && front.querySelector(".cp-bubble.on"); return b ? b.textContent : ""; },
    openTask: () => { const t = Object.values(state.tasks).find(x => x.status !== "done"); return t ? t.id : ""; },
    // For the Companion tab
    tab: {
      pickerBody, wirePreviews, stopPreviews, patTry: () => patTry(), patsNow: () => patsNow(),
      faceHtml: px => { const c = current(); return c && isOn() ? `<div class="cpt-face cpt-face-slot" data-id="${esc(c.id)}" aria-hidden="true"></div>` : ""; },
      info: () => { const c = current(); return c && isOn() ? {id: c.id, name: nameOf(c), kind: c.kind || "", bio: c.bio || ""} : null; }
    }
  };
})();


