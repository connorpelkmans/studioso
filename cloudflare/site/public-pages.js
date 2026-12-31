// Public flashcards and quizzes

import {ICONS, GUESS, GENERAL, COLORS} from "./course-icons.js";

const SITE = "Studyboard";
const KINDS = {
  flashcards: {kind: "deck", noun: "Flashcards", one: "flashcard set", many: "flashcard sets", unit: "term", appParam: "deck"},
  quizzes: {kind: "quiz", noun: "Quizzes", one: "quiz", many: "quizzes", unit: "question", appParam: "shared"}
};
const PER_PAGE = 30;

/* small helpers */
export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
export function slugify(s){
  const x = String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
  return x || "set";
}
export const codeOf = s => { const x = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return x.length === 8 ? x.slice(0, 4) + "-" + x.slice(4) : ""; };
export const urlCode = code => String(code || "").replace(/-/g, "").toLowerCase();
export const itemPath = (section, name, code) => `/${section}/${slugify(name)}-${urlCode(code)}`;
// A course code as a key ("BIOL 201" -> BIOL201)
const NOT_CODE = /^(GRADE|GR|YEAR|YR|UNIT|WEEK|WK|CHAPTER|CH|LAB|ROOM|PAGE|PART|LESSON|TERM|SEM|CLASS|PERIOD|QUIZ|TEST|EXAM|MIDTERM|FINAL|LECTURE|LEC|MODULE|TOPIC|SECTION|SEC|GROUP|TEAM|DAY|SET|DECK|LEVEL|NOTE|NOTES|VERSION|STEP|ROUND|BOOK|VOL|NO|NUMBER|COVID)$/;
export const courseKey = s => {
  s = String(s || ""); let m;
  if ((m = s.match(/(?:^|[^0-9])([0-9]{2})[:. -]([0-9]{3})[:. -]([0-9]{3})(?![0-9])/))) return m[1] + m[2] + m[3];
  if ((m = s.match(/(?:^|[^A-Za-z])([A-Z]{2,8})-([A-Z]{2})\s*([0-9]{1,4}[A-Z]?)(?![A-Za-z0-9])/))) return m[1] + m[2] + m[3];
  if ((m = s.match(/(?:^|[^A-Za-z])([A-Za-z]{2,8})[\s._-]*([0-9][A-Za-z][0-9]{2}|[0-9]{2,5}[A-Za-z]{0,2})/)) && (/^[0-9]{3}/.test(m[2]) || !NOT_CODE.test(m[1].toUpperCase()))) return (m[1] + m[2]).toUpperCase();
  if ((m = s.match(/(?:^|[^A-Za-z])([A-Za-z]{9,12})\s+([0-9]{4}[A-Za-z]?)(?![0-9])/))) return (m[1] + m[2]).toUpperCase();
  if ((m = s.match(/(?:^|[^A-Za-z0-9])([A-Z]{2,8})[\s._-]?([0-9][A-Z]?)(?![A-Za-z0-9])/)) && !NOT_CODE.test(m[1])) return m[1] + m[2];
  if ((m = s.match(/(?:^|[^A-Za-z0-9])([A-Z])\s?([0-9]{3}[A-Z]?)(?![A-Za-z0-9])/))) return m[1] + m[2];
  const h = s.match(/\b([A-Za-z]{3})[\s-]?([1-4])([A-Za-z][A-Za-z0-9]?)\b/);
  return h ? (h[1] + h[2] + h[3]).toUpperCase() : "";
};
export const courseSlug = key => { if (/^[0-9]{8}$/.test(key || "")) return key.slice(0, 2) + "-" + key.slice(2, 5) + "-" + key.slice(5); const m = String(key || "").match(/^([A-Z]+)([0-9].*)$/); return m ? (m[1] + "-" + m[2]).toLowerCase() : String(key || "").toLowerCase(); };
export const courseLabelOf = key => { if (/^[0-9]{8}$/.test(key || "")) return key.slice(0, 2) + ":" + key.slice(2, 5) + ":" + key.slice(5); const m = String(key || "").match(/^([A-Z]+)([0-9].*)$/); return m ? m[1] + " " + m[2] : key; };
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
const jsonLd = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")}</script>`;
const monthYear = t => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", {month: "long", year: "numeric", timeZone: "UTC"}); };
const isoDate = t => { const d = new Date(t); return isNaN(d) ? "" : d.toISOString().slice(0, 10); };

/* Math and chemistry in card and quiz text ($...$, $$...$$, \(...\), \[...\], \ce{...}, as in the app's 01-math.js).
   The page shows a readable plain version (for search engines and without scripts); public.js draws it with KaTeX. */
const MATH_MAX = 3000;
function braceEnd(s, i){
  if (s[i] !== "{") return -1;
  for (let d = 0, j = i; j < s.length && j - i < MATH_MAX; j++) {
    if (s[j] === "\\") { j++; continue; }
    if (s[j] === "{") d++;
    else if (s[j] === "}" && --d === 0) return j;
  }
  return -1;
}
export function mathSplit(s){
  s = String(s == null ? "" : s);
  const out = []; let buf = "", i = 0;
  const push = (tex, d, end) => { if (buf) out.push({m: false, s: buf}); buf = ""; out.push({m: true, s: tex, d}); i = end; };
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (c === "\\" && n === "$") { buf += "$"; i += 2; continue; }
    if (c === "\\" && (n === "(" || n === "[")) {
      const j = s.indexOf(n === "(" ? "\\)" : "\\]", i + 2);
      if (j > i + 2 && j - i < MATH_MAX && s.slice(i + 2, j).trim()) { push(s.slice(i + 2, j).trim(), n === "[", j + 2); continue; }
    }
    if (c === "\\" && s.startsWith("\\ce{", i)) { const j = braceEnd(s, i + 3); if (j > 0) { push(s.slice(i, j + 1), false, j + 1); continue; } }
    if (c === "$" && n === "$") {
      const j = s.indexOf("$$", i + 2);
      if (j > i + 2 && j - i < MATH_MAX && s.slice(i + 2, j).trim()) { push(s.slice(i + 2, j).trim(), true, j + 2); continue; }
      buf += "$$"; i += 2; continue;
    }
    if (c === "$" && n && !/\s/.test(n)) {
      let j = i + 1, end = -1;
      while (j < s.length && j - i < MATH_MAX) { const x = s[j]; if (x === "\\") { j += 2; continue; } if (x === "\n") break; if (x === "$") { if (!/\s/.test(s[j - 1]) && !/\d/.test(s[j + 1] || "")) end = j; break; } j++; }
      if (end > i + 1) { push(s.slice(i + 1, end), false, end + 1); continue; }
    }
    buf += c; i++;
  }
  if (buf) out.push({m: false, s: buf});
  return out;
}
const SUP = {"0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "n": "ⁿ"};
const SUB = {"0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋"};
const SYM = {times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", ne: "≠", approx: "≈", infty: "∞", to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒",
  partial: "∂", nabla: "∇", int: "∫", sum: "∑", prod: "∏", degree: "°", circ: "°", alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", epsilon: "ε", theta: "θ", lambda: "λ", mu: "μ", pi: "π", rho: "ρ",
  sigma: "σ", Sigma: "Σ", tau: "τ", phi: "φ", omega: "ω", Omega: "Ω", quad: " ", qquad: " ", ",": " ", ";": " ", "!": ""};
const script = (x, map) => [...x].every(ch => map[ch]) ? [...x].map(ch => map[ch]).join("") : null;
// A readable plain version of one piece of math (H₂O, HR × SV, a/b, x²)
export function mathPlain(tex){
  let t = String(tex || "");
  const ce = /^\\ce\{([\s\S]*)\}$/.exec(t);
  if (ce) return ce[1].replace(/<?->|->/g, " → ").replace(/<=>/g, " ⇌ ").replace(/([A-Za-z)\]])(\d+)/g, (m, a, d) => a + script(d, SUB)).replace(/\^\{?([0-9+-]+)\}?/g, (m, x) => script(x, SUP) || "^" + x).replace(/([A-Za-z\d)\u2080-\u2089])([+-])(?=\s|$)/g, (m, a, sg) => a + SUP[sg]).replace(/\s+/g, " ").trim();
  for (let k = 0; k < 4; k++) t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, a, b) => `${a.length > 1 ? "(" + a + ")" : a}/${b.length > 1 ? "(" + b + ")" : b}`).replace(/\\sqrt\{([^{}]*)\}/g, "√($1)");
  t = t.replace(/\\(?:mathrm|text|textbf|mathbf|operatorname)\{([^{}]*)\}/g, "$1").replace(/\\left|\\right/g, "")
    .replace(/\\([A-Za-z]+|[,;!])/g, (m, w) => SYM[w] != null ? SYM[w] : w)
    .replace(/\^\{([^{}]*)\}|\^(\S)/g, (m, a, b) => { const x = a != null ? a : b; return script(x, SUP) || "^" + x; })
    .replace(/_\{([^{}]*)\}|_(\S)/g, (m, a, b) => { const x = a != null ? a : b; return script(x, SUB) || "_" + x; })
    .replace(/[{}]/g, "").replace(/\s*([×·÷=])\s*/g, " $1 ").replace(/\s+/g, " ").trim();
  return t;
}
// Plain text with its math made readable (descriptions, structured data)
export const plainText = s => mathSplit(s).map(t => t.m ? mathPlain(t.s) : t.s).join("");
// Card or quiz text as HTML: math shows readable, marked for public.js to draw with KaTeX
export const richText = s => mathSplit(s).map(t => t.m ? `<span class="pm${t.d ? " pm-d" : ""}" data-tex="${esc(t.s)}">${esc(mathPlain(t.s))}</span>` : esc(t.s)).join("");

/* reading from Supabase (published items only) */
export async function rpc(env, fn, args, query){
  const base = String(env.SUPABASE_URL || "").replace(/\/+$/, ""), key = env.SUPABASE_ANON_KEY || "";
  if (!base || !key) throw Object.assign(new Error("not configured"), {status: 503});
  const r = await (env.__fetch || fetch)(`${base}/rest/v1/rpc/${fn}${query || ""}`, {method: "POST", headers: {apikey: key, "content-type": "application/json", accept: "application/json"}, body: JSON.stringify(args || {})});
  if (!r.ok) throw Object.assign(new Error("supabase " + r.status), {status: r.status === 404 ? 503 : 502});
  return r.json();
}

/* The site's top bar, the same on every page (the website's pages carry a copy; tests/site-nav.test.js keeps them equal) */
const NAV_LINKS = [["features", "/website/#features", "Features"], ["sync", "/website/#sync", "Sync &amp; Backups"], ["flashcards", "/flashcards", "Flashcards"],
  ["quizzes", "/quizzes", "Quizzes"], ["pricing", "/website/#pricing", "Pricing"], ["account", "/website/account/", "Account"]];
export function siteHeader(current){
  return `<header class="top">
  <div class="wrap">
    <a class="brand" href="/website/" aria-label="Studyboard home"><img class="logo-l" src="/website/assets/logo-light.webp" srcset="/website/assets/logo-light-sm.webp 1x" alt="" width="136" height="30"><img class="logo-d" src="/website/assets/logo-dark.webp" srcset="/website/assets/logo-dark-sm.webp 1x" alt="" width="136" height="30" loading="lazy"></a>
    <nav class="main" aria-label="Main">
      <div class="navlinks" id="site-links">
${NAV_LINKS.map(([k, href, label]) => `        <a href="${href}"${k === current ? ' aria-current="page"' : ""}>${label}</a>`).join("\n")}
      </div>
      <a href="/website/#download" class="navbtn">Download</a>
      <button class="icon-btn" id="theme-toggle" type="button" aria-pressed="false" aria-label="Switch theme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>
      <button class="icon-btn menu-btn" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-links" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </nav>
  </div>
</header>`;
}

/* page shell */
function page({title, description, canonical, robots, body, ld, ogType, section}){
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}
<meta name="robots" content="${robots || "index,follow,max-image-preview:large"}">
<meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${ogType || "website"}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" href="/website/assets/icon-192.png">
<link rel="apple-touch-icon" href="/website/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/website/assets/fonts.css">
<link rel="stylesheet" href="/website/assets/site.css">
<link rel="stylesheet" href="/website/assets/public.css?v=9">
${(ld || []).map(jsonLd).join("\n")}
</head>
<body class="pub">
<a class="skip" href="#main">Skip to the content</a>
${siteHeader(section)}
<main id="main" class="wrap pub-main">
${body}
</main>
<footer class="pub-foot"><div class="wrap">
  <p>Flashcards and quizzes on this page are shared by students and the Studyboard team on <a href="/website/">Studyboard</a>, the free student planner with spaced-repetition flashcards.</p>
  <p><a href="/flashcards">All flashcards</a> · <a href="/quizzes">All quizzes</a> · <a href="/website/privacy">Privacy</a> · <a href="/website/terms">Terms</a></p>
</div></footer>
<script src="/website/assets/site.js" defer></script>
<script src="/website/assets/public.js?v=4" defer></script>
</body>
</html>`;
}
// Filters under the search box
const SORTS = [["", "Best match"], ["new", "Newest"], ["saves", "Most saved"], ["cards", "Most cards"]];
const SIZES = [0, 10, 25, 50];
const filtersOf = url => ({school: (url.searchParams.get("school") || "").slice(0, 120), sort: SORTS.some(x => x[0] === url.searchParams.get("sort")) ? url.searchParams.get("sort") : "",
  min: SIZES.includes(Number(url.searchParams.get("min"))) ? Number(url.searchParams.get("min")) : 0});
const filterQS = f => (f.school ? "&school=" + encodeURIComponent(f.school) : "") + (f.sort ? "&sort=" + f.sort : "") + (f.min ? "&min=" + f.min : "");
const searchForm = (section, q, course, f, schools) => `<form class="pub-search" action="/${section}" method="get" role="search">
  <div class="pub-search-row"><label class="sr" for="pubQ">Search ${esc(KINDS[section].noun.toLowerCase())}</label>
  <input id="pubQ" type="search" name="q" value="${esc(q || "")}" placeholder="Search by school, course code or topic, like UBC BIOL 201" maxlength="120" autocomplete="off">
  ${course ? `<input type="hidden" name="course" value="${esc(course)}">` : ""}
  <button class="btn primary" type="submit">Search</button></div>
  ${f ? `<div class="pub-filters" data-pub-filters>
    <label><span>School</span><select name="school"><option value="">Any school</option>${(schools || []).map(x => `<option value="${esc(x.school_key)}" ${x.school_key === f.school ? "selected" : ""}>${esc(x.school_name)}</option>`).join("")}</select></label>
    <label><span>Size</span><select name="min">${SIZES.map(n => `<option value="${n || ""}" ${n === f.min ? "selected" : ""}>${n ? `${n}+ ${section === "quizzes" ? "questions" : "cards"}` : "Any size"}</option>`).join("")}</select></label>
    <label><span>Sort</span><select name="sort">${SORTS.map(([v, l]) => `<option value="${v}" ${v === f.sort ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
  </div>` : ""}</form>`;
const crumbs = (list, base) => `<nav class="pub-crumbs" aria-label="Breadcrumb"><ol>${list.map((c, i) => `<li>${i < list.length - 1 ? `<a href="${esc(c[1])}">${esc(c[0])}</a>` : `<span aria-current="page">${esc(c[0])}</span>`}</li>`).join("")}</ol></nav>`;
const crumbLd = (list, base) => ({"@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map((c, i) => ({"@type": "ListItem", position: i + 1, name: c[0], item: base + c[1]}))});
// A deck tile drawn like the app's Flashcards screen
const GENERAL_COLOR = COLORS.indexOf("#5E6B7E");
const svgOf = k => `<svg class="ci-svg" viewBox="${ICONS[k][0]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k][1]}</svg>`;
export function deckLook(r){
  const label = String(r.course_label || "").trim();
  const lk = r.look && typeof r.look === "object" ? r.look : null, ci = lk ? COLORS.indexOf(String(lk.color || "").toUpperCase()) : -1;
  if (ci >= 0 && (lk.icon === "general" || Object.prototype.hasOwnProperty.call(ICONS, lk.icon))) return {label: label || "General", color: ci, icon: lk.icon === "general" ? GENERAL : svgOf(lk.icon)};
  if (!label) return {label: "General", color: GENERAL_COLOR, icon: GENERAL};
  const key = String(r.course_key || label).toUpperCase().replace(/[^A-Z0-9]/g, "");
  let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const t = (label + " " + (r.course_name || "") + " " + (r.name || "")).toLowerCase(), hit = GUESS.find(g => g[0].test(t)), k = ICONS[hit ? hit[1] : "note"] ? (hit ? hit[1] : "note") : null;
  const icon = k ? svgOf(k) : GENERAL;
  return {label, color: h % COLORS.length, icon};
}
function deckGrid(section, rows){
  const K = KINDS[section];
  return `<ul class="pdecks">${rows.map(r => { const L = deckLook(r), n = Number(r.n) || 0;
    const meta = [r.school_name, r.sharer_name ? "by " + r.sharer_name : "", r.saves ? plural(Number(r.saves), "save") : ""].filter(Boolean).map(esc).join(" · ");
    return `<li><a class="pdeck pc${L.color}" href="${esc(itemPath(section, r.name, r.code))}">
    <span class="pdeck-lay l3" aria-hidden="true"></span><span class="pdeck-lay l2" aria-hidden="true"></span>
    <span class="pdeck-face"><span class="pdeck-band"><span class="pdeck-ic" aria-hidden="true">${L.icon}</span><span class="pdeck-kick">${esc(L.label)}</span><span class="pdeck-n">${n}<span class="sr"> ${esc(n === 1 ? K.unit : K.unit + "s")}</span></span></span>
    <span class="pdeck-body"><b class="pdeck-name">${esc(r.name)}</b>${meta ? ` <span class="pdeck-meta">${meta}</span>` : ""}${r.preview ? ` <span class="pdeck-prev">${esc(clip(r.preview, 110))}</span>` : ""}</span></span></a></li>`; }).join("")}</ul>`;
}
function listHtml(section, rows){
  const K = KINDS[section];
  if (!rows.length) return "";
  if (section === "flashcards") return deckGrid(section, rows);
  return `<ul class="pub-list">${rows.map(r => `<li><a class="pub-item" href="${esc(itemPath(section, r.name, r.code))}">
    <b>${esc(r.name)}</b>
    <span class="pub-meta">${esc(plural(Number(r.n) || 0, K.unit))}${r.course_label ? ` · ${esc(r.course_label)}` : ""}${r.school_name ? ` · ${esc(r.school_name)}` : ""}${r.sharer_name ? ` · by ${esc(r.sharer_name)}` : ""}${r.saves ? ` · ${esc(plural(Number(r.saves), "save"))}` : ""}</span>
    ${r.preview ? `<span class="pub-prev">${esc(clip(r.preview, 140))}</span>` : ""}</a></li>`).join("")}</ul>`;
}
const pager = (section, base, pageNo, more) => (pageNo > 1 || more) ? `<nav class="pub-pager" aria-label="Pages">${pageNo > 1 ? `<a class="btn" rel="prev" href="${esc(base + (pageNo === 2 ? "" : (base.includes("?") ? "&" : "?") + "page=" + (pageNo - 1)))}">Previous</a>` : "<span></span>"}<span>Page ${pageNo}</span>${more ? `<a class="btn" rel="next" href="${esc(base + (base.includes("?") ? "&" : "?") + "page=" + (pageNo + 1))}">Next</a>` : "<span></span>"}</nav>` : "";
const cta = section => `<aside class="pub-cta"><div><b>Make your own ${section === "quizzes" ? "practice quizzes" : "flashcards"}, free</b><span>${section === "quizzes" ? "Studyboard turns your notes and slides into practice quizzes and plans your study time before each exam." : "Studyboard plans your semester and brings each card back just before you'd forget it."} Works in any browser, no download needed.</span></div><a class="btn primary" href="/">Open Studyboard</a></aside>`;

/* What students call their school when they search ("UBC CPSC 110"): it goes at the front of a page's title, because search results
   cut long titles off. A school that isn't here keeps its title without one. */
const SCHOOL_SHORT = {"University of British Columbia": "UBC", "University of Washington": "UW", "University of Toronto": "U of T", "University of Ottawa": "uOttawa", "British Columbia Institute of Technology": "BCIT",
  "Queen's University": "Queen's", "McGill University": "McGill", "University of Western Ontario": "Western", "McMaster University": "McMaster", "University of Waterloo": "Waterloo", "The University of Texas at Austin": "UT Austin",
  "University of Alberta": "UAlberta", "University of Michigan - Ann Arbor": "UMich", "University of Illinois Urbana-Champaign": "UIUC", "Texas A&M University - College Station": "Texas A&M", "University of California, Los Angeles": "UCLA",
  "University of Central Florida": "UCF", "University of Florida": "UF", "Pennsylvania State University": "Penn State", "Simon Fraser University": "SFU", "Arizona State University": "ASU", "Michigan State University": "MSU",
  "New York University": "NYU", "Ohio State University - Columbus": "Ohio State", "University of Wisconsin - Madison": "UW-Madison", "University of Calgary": "UCalgary", "University of Southern California": "USC", "Rutgers University": "Rutgers",
  "Purdue University": "Purdue", "University of Manitoba": "UManitoba", "University of North Carolina at Chapel Hill": "UNC", "Dalhousie University": "Dalhousie", "University of Arizona": "UArizona", "Georgia State University": "Georgia State",
  "University of South Florida": "USF", "Virginia Tech": "Virginia Tech", "University of Georgia": "UGA", "Concordia University": "Concordia", "University of Colorado at Boulder": "CU Boulder", "University of Minnesota": "UMN",
  "Carleton University": "Carleton", "Indiana University - Bloomington": "IU", "North Carolina State University": "NC State", "San Diego State University": "SDSU", "University of Saskatchewan": "USask",
  "Florida International University": "FIU", "University of Maryland, College Park": "UMD", "California State University, Northridge": "CSUN", "York University": "York", "University of California, Berkeley": "UC Berkeley"};
export const schoolShort = name => Object.prototype.hasOwnProperty.call(SCHOOL_SHORT, name || "") ? SCHOOL_SHORT[name] : "";
/* Pages for one school, /flashcards/school/ubc, and for one course there, /flashcards/school/ubc/math-101: only the schools above have them */
const SCHOOL_BY_SLUG = new Map(Object.keys(SCHOOL_SHORT).map(k => [slugify(SCHOOL_SHORT[k]), k]));
const schoolPath = (section, name) => schoolShort(name) ? `/${section}/school/${slugify(schoolShort(name))}` : "";
const schoolCoursePath = (section, name, key) => schoolShort(name) && key ? `${schoolPath(section, name)}/${courseSlug(key)}` : "";
/* A list page with next to nothing on it says no more than the set it lists, so search engines are asked to leave it out until it has
   this many sets. (The sets themselves are always listed.) */
const COURSE_MIN = 2, SCHOOL_COURSE_MIN = 3, SCHOOL_MIN = 5;
// One-set course pages to keep in search anyway, because Search Console shows people finding them ("BIOL201")
const KEEP_COURSES = new Set([]);
// "UBC CPSC 110 Review: Recursion", or "Cell Biology Basics (Waterloo BIOL 201)" when the name doesn't already say the course
export function titleName(name, label, school){
  const sh = schoolShort(school), lc = name.toLowerCase(), said = !!sh && lc.includes(sh.toLowerCase());
  if (label && !lc.includes(label.toLowerCase())) return `${name} (${sh && !said ? sh + " " : ""}${label})`;
  return sh && !said ? `${sh} ${name}` : name;
}

/* the pages */
async function indexPage(env, section, url, origin){
  const K = KINDS[section], q = (url.searchParams.get("q") || "").trim().slice(0, 120), courseIn = url.searchParams.get("course") || "", f = filtersOf(url);
  const searching = !!(q || f.school || f.sort || f.min);
  const pageNo = Math.max(1, Math.min(100, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const ck = courseKey(q);
  if (q && ck && q.replace(/[\s._:-]/g, "").toUpperCase() === ck && !courseIn && !f.school && !f.sort && !f.min) return Response.redirect(`${origin}/${section}/course/${courseSlug(ck)}`, 302);
  const [rows, schools] = await Promise.all([
    rpc(env, "public_search", {p_kind: K.kind, p_q: q, p_course: courseIn, p_limit: PER_PAGE + 1, p_offset: (pageNo - 1) * PER_PAGE, p_school: f.school, p_sort: f.sort, p_min: f.min})
      .catch(() => rpc(env, "public_search", {p_kind: K.kind, p_q: q, p_course: courseIn, p_limit: PER_PAGE + 1, p_offset: (pageNo - 1) * PER_PAGE})),
    rpc(env, "public_schools", {p_kind: K.kind, p_limit: 400}).catch(() => [])]);
  const schoolName = f.school ? ((schools.find(x => x.school_key === f.school) || {}).school_name || "") : "";
  const what = q ? `“${q}”` : schoolName ? schoolName : "";
  const more = rows.length > PER_PAGE, list = rows.slice(0, PER_PAGE);
  const title = searching ? `${what ? what + " " : ""}${K.noun} | ${SITE}` : `Free ${K.noun}: Search ${K.noun} by Course and School | ${SITE}`;
  const description = q ? `${K.noun} about ${q} on Studyboard.` : `Search free ${K.many} by school, course code or topic. Study them online or add them to Studyboard with spaced repetition.`;
  const qs = (q ? `&q=${encodeURIComponent(q)}` : "") + filterQS(f), base = `/${section}` + (qs ? "?" + qs.slice(1) : "");
  const body = `<div class="pub-hero"><h1>${searching ? (what ? `${esc(K.noun)} ${q ? "for" : "from"} ${esc(what)}` : `${esc(K.noun)}`) : `Free ${esc(K.noun.toLowerCase())} for your courses`}</h1>
    <p class="lede">${searching ? `${list.length ? "" : "Nothing matches that yet. Try a school, a course code or fewer words."}` : `${esc(K.many[0].toUpperCase() + K.many.slice(1))} shared by students and the Studyboard team. Search by school, course code or topic.`}</p>
    ${searchForm(section, q, "", f, schools)}</div>
    <section class="pub-sec"><h2>${searching ? "Results" : "Newest " + esc(K.many)}</h2>${listHtml(section, list) || `<p class="pub-none">No ${esc(K.many)} here yet. Share one from Studyboard: open it, tap Share, then Publish.</p>`}${pager(section, base, pageNo, more)}</section>
    ${cta(section)}`;
  const ld = searching ? [] : [{"@context": "https://schema.org", "@type": "WebSite", name: SITE, url: origin + "/", potentialAction: {"@type": "SearchAction", target: `${origin}/${section}?q={search_term_string}`, "query-input": "required name=search_term_string"}}];
  return {html: page({title, description, canonical: searching ? "" : `${origin}/${section}${pageNo > 1 ? "?page=" + pageNo : ""}`, robots: searching ? "noindex,follow" : "", body, ld, section}), ttl: searching ? 300 : 1800};
}

const NOINDEX = "noindex,follow";
const pageNoOf = url => Math.max(1, Math.min(100, parseInt(url.searchParams.get("page") || "1", 10) || 1));
const hasAny = (env, section, key, school) => rpc(env, "public_search", Object.assign({p_kind: KINDS[section].kind, p_q: "", p_course: key, p_limit: 1, p_offset: 0}, school ? {p_school: school} : {})).then(r => r.length > 0).catch(() => false);
const otherOf = section => section === "quizzes" ? "flashcards" : "quizzes";

async function coursePage(env, section, slug, url, origin){
  const K = KINDS[section], key = courseKey(slug.replace(/-/g, " ").toUpperCase());
  if (!key) return null;
  if (courseSlug(key) !== slug) return Response.redirect(`${origin}/${section}/course/${courseSlug(key)}`, 301);
  const pageNo = pageNoOf(url), other = otherOf(section);
  const [rows, also] = await Promise.all([rpc(env, "public_search", {p_kind: K.kind, p_q: "", p_course: key, p_limit: PER_PAGE + 1, p_offset: (pageNo - 1) * PER_PAGE}), hasAny(env, other, key)]);
  if (!rows.length && pageNo === 1) return null;
  const more = rows.length > PER_PAGE, list = rows.slice(0, PER_PAGE), label = (list[0] && list[0].course_label && courseKey(list[0].course_label) === key) ? list[0].course_label : courseLabelOf(key);
  const cr = [[K.noun, `/${section}`], [label, `/${section}/course/${courseSlug(key)}`]];
  // the same code is a different course at each school, so the page says whose courses it has
  const all = [...new Set(list.map(r => r.school_name).filter(x => x && !/^high school/i.test(x)))], schools = all.slice(0, 3), shorts = schools.map(schoolShort).filter(Boolean);
  const at = schools.length ? " at " + (schools.length > 1 ? schools.slice(0, -1).join(", ") + " and " + schools[schools.length - 1] : schools[0]) : "";
  const title = `${shorts.length === 1 && schools.length === 1 ? shorts[0] + " " : ""}${label} ${K.noun}${section === "flashcards" ? " and Study Sets" : " and Practice Questions"}${shorts.length > 1 ? ": " + shorts.join(", ") : ""} | ${SITE}`;
  const description = `${plural(list.length + (more ? 1 : 0), K.one, K.many).replace(/^\d+ /, m => more ? "Over " + (list.length) + " " : m)} for ${label}${at}: ${clip(list.slice(0, 4).map(r => r.name).join(", "), 120)}.`;
  // each school with enough sets here has its own page for the course
  const own = all.filter(x => schoolShort(x) && list.filter(r => r.school_name === x).length >= SCHOOL_COURSE_MIN);
  // every set from one school: that school's page is the same list, so it's the one to index
  const only = !more && pageNo === 1 && all.length === 1 && own.length === 1 && list.every(r => r.school_name === all[0]);
  const thin = pageNo === 1 && !more && list.length < COURSE_MIN && !KEEP_COURSES.has(key);
  const body = `${crumbs(cr)}<div class="pub-hero"><h1>${esc(label)} ${esc(K.noun)}</h1>
    <p class="lede">${esc(K.many[0].toUpperCase() + K.many.slice(1))} for ${esc(label)}${esc(at)}. Study them here or add them to Studyboard.</p>
    ${searchForm(section, "", key)}</div>
    ${own.length ? `<p class="pub-also">By school: ${own.map(x => `<a href="${esc(schoolCoursePath(section, x, key))}">${esc(schoolShort(x))} ${esc(label)}</a>`).join(" · ")}</p>` : ""}
    <section class="pub-sec"><h2>${esc(plural(list.length, K.one, K.many))}${more ? "+" : ""}</h2>${listHtml(section, list)}${pager(section, `/${section}/course/${courseSlug(key)}`, pageNo, more)}</section>
    ${also ? `<p class="pub-also">Also see <a href="/${other}/course/${esc(courseSlug(key))}">${esc(label)} ${other}</a>.</p>` : ""}
    ${cta(section)}`;
  const canonical = only ? origin + schoolCoursePath(section, all[0], key) : `${origin}/${section}/course/${courseSlug(key)}${pageNo > 1 ? "?page=" + pageNo : ""}`;
  return {html: page({title, description, canonical, robots: thin ? NOINDEX : "", body, ld: [crumbLd(cr, origin)], section}), ttl: 3600};
}

/* One school's sets. The database knows a school by its key, so its published name is looked up first. */
async function schoolOf(env, section, slug){
  const name = SCHOOL_BY_SLUG.get(slug);
  if (!name) return null;
  const row = (await rpc(env, "public_schools", {p_kind: KINDS[section].kind, p_limit: 1000})).find(x => x.school_name === name);
  return row ? {name, short: SCHOOL_SHORT[name], key: row.school_key} : null;
}
// Every set matching a school (and a course), up to max (the database gives 60 at a time)
async function schoolRows(env, section, school, course, max){
  const out = new Map();
  for (let at = 0; at < max; at += 60) {
    const rows = await rpc(env, "public_search", {p_kind: KINDS[section].kind, p_q: "", p_course: course || "", p_limit: 60, p_offset: at, p_school: school.key, p_sort: "", p_min: 0});
    rows.forEach(r => out.set(r.code, r));
    if (rows.length < 60) break;
  }
  return [...out.values()];
}
// What a set covers, from its name: "MATH 101 Review: Series, Volumes" -> "Series, Volumes"
export function topicOf(name, label){
  let s = String(name || "").trim();
  if (label && s.toLowerCase().startsWith(label.toLowerCase())) s = s.slice(label.length);
  return s.replace(/^[\s:-]*((mid-?term|final|exam)( and final)?( exam)?\s+)?review\s*:\s*/i, "").replace(/^[\s:-]+/, "").trim();
}
const byName = (a, b) => String(a.name).localeCompare(String(b.name), "en", {numeric: true});
const isReview = r => /\b(mid-?term|final|exam|review)\b/i.test(r.name);

/* The offer on a school's course page: the course set up in Studyboard with these sets in it, then its due dates from the school's own
   site, kept up to date (or from a syllabus, for a course that isn't on it). src/js/97-course-setup.js opens the links. Only at the
   schools below for now, each with the site it uses. It isn't a heading and stays out of search snippets, so what Google reads on
   the page is unchanged. */
const SETUP_SCHOOLS = new Map([["ubc.ca", ["canvas", "Canvas"]]]), SETUP_MAX = 12;
const setupCard = (sch, key, label, n) => { const link = `/?setup=${encodeURIComponent(sch.key)}/${key}`, [site, siteName] = SETUP_SCHOOLS.get(sch.key);
  return `<aside class="pub-setup" data-nosnippet><div><b>Taking ${esc(label)} this term?</b>
    <span>Connect ${esc(siteName)} and the due dates for all your courses stay up to date in your planner, with ${n === 1 ? "this set" : `${n <= SETUP_MAX ? "these" : "the top"} ${Math.min(n, SETUP_MAX)} sets`} ready to study. It's free.</span></div>
    <div class="pub-setup-acts"><a class="btn primary" rel="nofollow" href="${esc(link)}&amp;sync=${site}">Sync With ${esc(siteName)}</a><a class="pub-setup-alt" rel="nofollow" href="${esc(link)}&amp;syllabus=1">Use my syllabus instead</a></div></aside>`; };

/* The course's official Course Hub (supabase-official-hubs.sql), on the page search engines already know for the course: an invite
   link, /?hub=…, is the app's own page to them, and a page of its own would compete with this one. Only when it's open to join. */
async function hubFor(env, sch, key){
  if (!SETUP_SCHOOLS.has(sch.key)) return null;
  try { const l = await rpc(env, "official_hubs_list", {}); return (Array.isArray(l) ? l : []).find(h => h && h.hub === `${sch.key}/${key}`) || null; } catch (e) { return null; }
}
const hubSection = (sch, key, full) => `<section class="pub-sec pub-hub" id="course-hub"><h2>${esc(full)} Course Hub</h2>
    <p>The ${esc(full)} Course Hub is a free online study group for students in any section of the course. Ask and answer questions, share deadlines, plan study sessions, and use the flashcard sets together. It's run by Studyboard, not by ${esc(sch.name)}. Joining needs a free account, and students 13 to 17 and adults have separate hubs.</p>
    <a class="btn primary" rel="nofollow" href="${esc(`/?hub=${encodeURIComponent(sch.key)}/${key}`)}&amp;src=course_page">Join the Course Hub</a></section>`;

async function schoolCoursePage(env, section, slug, courseIn, origin){
  const K = KINDS[section], key = courseKey(courseIn.replace(/-/g, " ").toUpperCase()), other = otherOf(section);
  if (!key || !SCHOOL_BY_SLUG.has(slug)) return null;
  if (courseSlug(key) !== courseIn) return Response.redirect(`${origin}/${section}/school/${slug}/${courseSlug(key)}`, 301);
  const sch = await schoolOf(env, section, slug);
  if (!sch) return null;
  const [found, also, hub] = await Promise.all([schoolRows(env, section, sch, key, 120), hasAny(env, other, key, sch.key), section === "flashcards" ? hubFor(env, sch, key) : null]);
  if (!found.length) return null;
  // whole-course reviews first, then topics by name
  const list = found.sort((a, b) => (isReview(b) - isReview(a)) || byName(a, b)), label = list[0].course_label && courseKey(list[0].course_label) === key ? list[0].course_label : courseLabelOf(key);
  const full = `${sch.short} ${label}`, path = schoolCoursePath(section, sch.name, key), units = list.reduce((a, r) => a + (Number(r.n) || 0), 0);
  const topics = list.filter(r => !isReview(r)).map(r => topicOf(r.name, label)).filter(Boolean);
  const cr = [[K.noun, `/${section}`], [sch.short, schoolPath(section, sch.name)], [full, path]];
  const body = `${crumbs(cr)}<div class="pub-hero"><h1>${esc(full)} ${esc(K.noun)}</h1>
    <p class="lede">${esc(plural(list.length, "free " + K.one, "free " + K.many))} with ${esc(plural(units, K.unit))} for ${esc(label)} at ${esc(sch.name)}${topics.length ? `, covering ${esc(topics.slice(0, 8).join(", "))}` : ""}. Study them here without an account, or add them to Studyboard to review them on a schedule.${hub ? ` Taking it with others? Join the <a href="#course-hub">${esc(full)} Course Hub</a>.` : ""}</p></div>
    ${section === "flashcards" && SETUP_SCHOOLS.has(sch.key) ? setupCard(sch, key, label, list.length) : ""}
    <section class="pub-sec"><h2>${esc(plural(list.length, K.one, K.many))} for ${esc(full)}</h2>${listHtml(section, list)}</section>
    ${hub ? hubSection(sch, key, full) : ""}
    <p class="pub-also">${also ? `Also see <a href="${esc(schoolCoursePath(other, sch.name, key))}">${esc(full)} ${other}</a>. ` : ""}<a href="${esc(schoolPath(section, sch.name))}">All ${esc(sch.short)} ${esc(K.noun.toLowerCase())}</a> · <a href="/${section}/course/${esc(courseSlug(key))}">${esc(label)} at every school</a></p>
    ${hub ? "" : cta(section)}`;   // (with a hub, the page already asks for two things)
  return {html: page({title: `${full} ${K.noun}: ${topics.length ? "Midterm and Final Review by Topic" : section === "quizzes" ? "Practice Questions" : "Study Sets"} | ${SITE}`,
    description: clip(`${plural(list.length, "free " + K.one, "free " + K.many)} for ${full} (${sch.name}): ${(topics.length ? topics : list.map(r => topicOf(r.name, label))).join(", ")}.`, 158),
    canonical: origin + path, robots: list.length < SCHOOL_COURSE_MIN ? NOINDEX : "", body, ld: [crumbLd(cr, origin)], section}), ttl: 3600};
}

async function schoolPage(env, section, slug, origin){
  const K = KINDS[section], sch = await schoolOf(env, section, slug);
  if (!sch) return null;
  const rows = await schoolRows(env, section, sch, "", 1200);
  if (!rows.length) return null;
  const courses = new Map(), path = schoolPath(section, sch.name);
  for (const r of rows) { const k = r.course_key || ""; if (!courses.has(k)) courses.set(k, []); courses.get(k).push(r); }
  const subjects = new Map(), labelOf = (k, l) => k ? (l[0].course_label || courseLabelOf(k)) : "Other sets";
  for (const [k, l] of [...courses].sort((a, b) => (!a[0] - !b[0]) || a[0].localeCompare(b[0], "en", {numeric: true}))) {
    const subj = (k.match(/^[A-Z]+/) || ["Other"])[0]; if (!subjects.has(subj)) subjects.set(subj, []); subjects.get(subj).push([k, l]);
  }
  const big = [...courses].filter(([k, l]) => k && l.length >= SCHOOL_COURSE_MIN).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "en", {numeric: true}));
  const count = [...courses.keys()].filter(Boolean).length, cr = [[K.noun, `/${section}`], [sch.short, path]];
  const body = `${crumbs(cr)}<div class="pub-hero"><h1>${esc(sch.short)} ${esc(K.noun)}</h1>
    <p class="lede">${esc(plural(rows.length, "free " + K.one, "free " + K.many))} for ${esc(plural(count, "course"))} at ${esc(sch.name)}. Study them here without an account.</p>
    ${searchForm(section, "", "")}</div>
    ${big.length ? `<section class="pub-sec"><h2>Courses with the most sets</h2><p class="pub-chips">${big.slice(0, 24).map(([k, l]) => `<a class="chip" href="${esc(schoolCoursePath(section, sch.name, k))}">${esc(labelOf(k, l))}</a>`).join(" ")}</p></section>` : ""}
    <section class="pub-sec"><h2>All courses</h2>${[...subjects].map(([subj, list]) => `<h3 class="pub-subj">${esc(subj)}</h3><ul class="pub-courses">${list.map(([k, l]) => k && l.length >= SCHOOL_COURSE_MIN
      ? `<li><a href="${esc(schoolCoursePath(section, sch.name, k))}"><b>${esc(labelOf(k, l))}</b> ${esc(plural(l.length, K.one, K.many))}</a></li>`
      : l.map(r => `<li><a href="${esc(itemPath(section, r.name, r.code))}">${k ? `<b>${esc(labelOf(k, l))}</b> ` : ""}${esc(topicOf(r.name, r.course_label) || r.name)}</a></li>`).join("")).join("")}</ul>`).join("")}</section>
    ${cta(section)}`;
  return {html: page({title: `${sch.short} ${K.noun} by Course: ${sch.name} | ${SITE}`,
    description: clip(`${plural(rows.length, "free " + K.one, "free " + K.many)} for ${plural(count, "course")} at ${sch.name}${big.length ? `, including ${big.slice(0, 6).map(([k, l]) => labelOf(k, l)).join(", ")}` : ""}. No account needed to study.`, 158),
    canonical: origin + path, robots: rows.length < SCHOOL_MIN ? NOINDEX : "", body, ld: [crumbLd(cr, origin)], section}), ttl: 3600};
}

const LETTER = i => String.fromCharCode(65 + i);
/* Getting a reader into Studyboard: one tap to share the page (the phone's share sheet, or the link copied), a call to action
   that names the set after its content, and on phones the same button kept in view at the bottom while reading */
const SHARE_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
const shareBtn = (url, title) => `<button type="button" class="pdh-btn pdh-share" data-pub-share data-url="${esc(url)}" data-title="${esc(title)}">${SHARE_IC}<span>Share</span></button>`;
function setCta(kind, name, link){
  const quiz = kind !== "deck";
  return `<aside class="pub-cta pub-cta-set"><div><b>${quiz ? "Take this quiz free in Studyboard" : "Study this set free in Studyboard"}</b><span>${quiz
    ? `Get scored as you go, see why each answer is right, and retake what you missed. ${esc(name)} is saved to your account.`
    : `Spaced repetition brings each card of ${esc(name)} back just before you'd forget it. Add it in one tap and study on any device.`} Free, and it works in any browser.</span></div>
    <a class="btn primary" href="${esc(link)}">${quiz ? "Take the Quiz Free" : "Study This Free"}</a></aside>
    <div class="pub-stick" aria-hidden="false"><a class="btn primary" href="${esc(link)}">${quiz ? "Take This Quiz Free in Studyboard" : "Study This Free in Studyboard"}</a></div>`;
}
function quizAnswerText(q){
  const o = Array.isArray(q.options) ? q.options : [], c = Array.isArray(q.correct) ? q.correct : [];
  if (q.type === "short") return String(q.answer || "");
  if (q.type === "order") return c.map(i => o[i]).filter(Boolean).join(" → ");
  return c.map(i => o[i] != null ? `${LETTER(i)}. ${o[i]}` : "").filter(Boolean).join("; ");
}

async function itemPage(env, section, slug, code, origin){
  const K = KINDS[section];
  const row = (await rpc(env, "public_page", {p_kind: K.kind, p_code: code}))[0];
  if (!row) return null;
  const want = itemPath(section, row.name, row.code);
  if (`/${section}/${slug ? slug + "-" : ""}${urlCode(code)}` !== want) return Response.redirect(origin + want, 301);
  const canonical = origin + want, d = row.data || {}, course = d.course && typeof d.course === "object" ? d.course : null;
  const label = row.course_label || (course && (course.code || course.name)) || "", key = row.course_key || courseKey(label);
  // other sets for the course, this school's first
  const mates = key ? (await rpc(env, "public_search", {p_kind: K.kind, p_q: "", p_course: key, p_limit: 60, p_offset: 0}).catch(() => [])).filter(r => r.code !== row.code) : [];
  const same = row.school_name ? mates.filter(r => r.school_name === row.school_name) : [], related = same.concat(mates.filter(r => !same.includes(r))).slice(0, 8);
  // the school's own page for the course, once it has enough sets; until then the course page for every school
  const own = same.length + 1 >= SCHOOL_COURSE_MIN ? schoolCoursePath(section, row.school_name, key) : "";
  const courseUrl = own || `/${section}/course/${courseSlug(key)}`, courseName = (own ? schoolShort(row.school_name) + " " : "") + (label || courseLabelOf(key));
  const cr = [[K.noun, `/${section}`]].concat(own ? [[schoolShort(row.school_name), schoolPath(section, row.school_name)]] : []).concat(key ? [[courseName, courseUrl]] : []).concat([[row.name, want]]);
  const appLink = `/?${K.appParam}=${encodeURIComponent(row.code)}`;
  const school = row.school_name || "";
  const official = String(row.sharer_name || "").toLowerCase() === "@studyboard";
  const meta = `${esc(plural(Number(row.n) || 0, K.unit))}${label ? ` · ${esc(label)}` : ""}${school ? ` · ${esc(school)}` : ""}${row.sharer_name ? ` · Made by ${esc(row.sharer_name)}` : ""}${row.updated_at ? ` · Updated ${esc(monthYear(row.updated_at))}` : ""}`;
  let body, ld, title, description;
  if (K.kind === "deck") {
    // picture cards never show on a public page (public_page leaves them out and counts them: picsHeld); they come with the set when it's added
    const cards = (Array.isArray(d.cards) ? d.cards : []).filter(c => c && !c.img && (c.front || c.back)).slice(0, 2000), pics = Math.max(0, Math.round(Number(d.picsHeld) || 0));
    title = `${titleName(row.name, label, school)} Flashcards | ${SITE}`;
    description = clip(`Study ${row.name}${label ? " for " + label : ""}${school ? " at " + school : ""} with ${cards.length} flashcards: ${cards.slice(0, 5).map(c => plainText(c.front)).join(", ")}.`, 158);
    const L = deckLook({course_label: label, course_key: key, name: row.name, look: d.look});
    const chips = [`<b>${esc(String(cards.length))}</b> ${esc(cards.length === 1 ? K.unit : K.unit + "s")}`, school && esc(school), row.sharer_name && "by " + esc(row.sharer_name), row.updated_at && "Updated " + esc(monthYear(row.updated_at))].filter(Boolean);
    body = `${crumbs(cr)}<header class="pdh pc${L.color}"><div class="pdh-band"><span class="pdh-kick">${esc(label || "General")} · Flashcards</span></div>
      <div class="pdh-low"><span class="pdh-ring" aria-hidden="true">${L.icon}</span><div class="pdh-txt"><h1>${esc(row.name)}</h1><p class="pdh-chips">${chips.map(x => `<span>${x}</span>`).join("")}</p></div></div>
      <div class="pdh-acts"><a class="pdh-btn primary" href="${esc(appLink)}">Study This Free in Studyboard</a><a class="pdh-btn" href="#study" data-pub-study>Flip Through Here</a>${shareBtn(canonical, row.name)}</div></header>
      ${official ? `<p class="pub-official">A study set written by the Studyboard team for the topics in this course's published outline. It isn't official course material from ${esc(school || "the school")} and doesn't contain real exam questions.</p>` : ""}
      <section id="study" class="pub-study" hidden data-nosnippet data-code="${esc(row.code)}" data-n="${cards.length}"${label ? ` data-course="${esc(label)}"` : ""} aria-label="Study these flashcards"><div data-pub-run><button type="button" class="pub-card" data-pub-card aria-live="polite"></button>
        <div class="pub-rate"><button type="button" class="btn is-still" data-pub-rate="0">Still Learning</button><button type="button" class="btn is-got" data-pub-rate="1">Got It</button></div>
        <div class="pub-nav"><button type="button" class="btn" data-pub-prev>Previous</button><span data-pub-pos></span><button type="button" class="btn" data-pub-next>Next</button><button type="button" class="btn" data-pub-shuffle>Shuffle</button></div></div>
        <div class="pub-end" data-pub-end tabindex="-1" hidden><b data-pub-score></b><p data-pub-offer></p><a class="btn primary" rel="nofollow" data-pub-save href="${esc(appLink)}"></a><p class="pub-end-note">Free, no account needed.</p>
          <div class="pub-end-more"><button type="button" data-pub-again>Go Over Them Again</button><button type="button" data-pub-over>Start Over</button></div></div></section>
      <section class="pub-sec"><h2>Terms in this set (${cards.length})</h2>
      <ol class="pub-terms pcards">${cards.map(c => `<li data-front="${esc(plainText(c.front))}" data-back="${esc(plainText(c.back))}"><span class="t">${richText(c.front)}</span><span class="d">${richText(c.back)}</span></li>`).join("")}</ol>
      ${pics ? `<p class="pub-official">This set also has ${esc(plural(pics, "picture card"))}. Picture cards come with the set when you add it to Studyboard, free.</p>` : ""}</section>
      ${setCta("deck", row.name, appLink)}`;
    ld = [{"@context": "https://schema.org", "@type": "Quiz", name: row.name, about: {"@type": "Thing", name: label || row.name}, educationalLevel: "University",
      ...(row.sharer_name ? {author: {"@type": "Person", name: row.sharer_name, ...(school ? {affiliation: {"@type": "CollegeOrUniversity", name: school}} : {})}} : {}), ...(school ? {sourceOrganization: {"@type": "CollegeOrUniversity", name: school}} : {}), dateModified: isoDate(row.updated_at), url: canonical,
      hasPart: cards.slice(0, 500).map(c => ({"@type": "Question", eduQuestionType: "Flashcard", text: clip(plainText(c.front), 600), acceptedAnswer: {"@type": "Answer", text: clip(plainText(c.back), 1200)}}))}];
  } else {
    const qz = d.quiz && typeof d.quiz === "object" ? d.quiz : {}, qs = (Array.isArray(qz.questions) ? qz.questions : []).filter(q => q && q.stem).slice(0, 300);
    title = `${titleName(row.name, label, school)}: Practice Quiz | ${SITE}`;
    description = clip(`Practice quiz with ${qs.length} questions${label ? " for " + label : ""}${school ? " at " + school : ""}: ${qs.slice(0, 2).map(q => plainText(q.stem)).join(" ")}`, 158);
    // the same coloured course band and icon as a flashcard page
    const L = deckLook({course_label: label, course_key: key, name: row.name, look: d.look});
    const chips = [`<b>${esc(String(qs.length))}</b> ${esc(qs.length === 1 ? K.unit : K.unit + "s")}`, school && esc(school), row.sharer_name && "by " + esc(row.sharer_name), row.updated_at && "Updated " + esc(monthYear(row.updated_at))].filter(Boolean);
    body = `${crumbs(cr)}<header class="pdh pc${L.color}"><div class="pdh-band"><span class="pdh-kick">${esc(label || "General")} · Practice Quiz</span></div>
      <div class="pdh-low"><span class="pdh-ring" aria-hidden="true">${L.icon}</span><div class="pdh-txt"><h1>${esc(row.name)}</h1><p class="pdh-chips">${chips.map(x => `<span>${x}</span>`).join("")}</p></div></div>
      <div class="pdh-acts"><a class="pdh-btn primary" href="${esc(appLink)}">Take This Quiz Free in Studyboard</a>${shareBtn(canonical, row.name)}</div></header>
      ${qz.kind === "case" && qz.scenario ? `<section class="pub-sec pub-case"><h2>Case</h2><p>${esc(qz.scenario)}</p></section>` : ""}
      <section class="pub-sec"><h2>Questions (${qs.length})</h2><ol class="pub-qs">${qs.map((q, i) => {
        const o = Array.isArray(q.options) ? q.options : [];
        return `<li class="pub-q"><p class="stem">${richText(q.stem)}</p>${o.length && q.type !== "short" ? `<ol class="opts" type="A">${o.map(x => `<li>${richText(x)}</li>`).join("")}</ol>` : ""}
          <details><summary>Show answer</summary><p class="ans"><b>${richText(quizAnswerText(q))}</b></p>${q.rationale ? `<p class="why">${richText(q.rationale)}</p>` : ""}</details></li>`; }).join("")}</ol></section>
      ${setCta("quiz", row.name, appLink)}`;
    ld = [{"@context": "https://schema.org", "@type": "Quiz", name: row.name, about: {"@type": "Thing", name: label || row.name}, educationalLevel: "University",
      ...(row.sharer_name ? {author: {"@type": "Person", name: row.sharer_name, ...(school ? {affiliation: {"@type": "CollegeOrUniversity", name: school}} : {})}} : {}), ...(school ? {sourceOrganization: {"@type": "CollegeOrUniversity", name: school}} : {}), dateModified: isoDate(row.updated_at), url: canonical,
      hasPart: qs.slice(0, 300).map(q => {
        const o = Array.isArray(q.options) ? q.options : [], c = Array.isArray(q.correct) ? q.correct : [];
        if (q.type === "short" || !o.length) return {"@type": "Question", eduQuestionType: "Short answer", text: clip(q.stem, 600), acceptedAnswer: {"@type": "Answer", text: clip(quizAnswerText(q), 600)}};
        return {"@type": "Question", eduQuestionType: q.type === "multiple" ? "Checkbox" : "Multiple choice", text: clip(q.stem, 600),
          encodingFormat: "text/html",
          suggestedAnswer: o.map((x, i) => c.includes(i) ? null : {"@type": "Answer", position: i, text: clip(x, 300)}).filter(Boolean),
          acceptedAnswer: c.map(i => o[i] != null ? {"@type": "Answer", position: i, text: clip(o[i], 300), ...(q.rationale ? {answerExplanation: {"@type": "Comment", text: clip(q.rationale, 600)}} : {})} : null).filter(Boolean)};
      })}];
  }
  ld.push(crumbLd(cr, origin));
  body += `${related.length ? `<section class="pub-sec"><h2>More ${esc(label || courseLabelOf(key))} ${esc(K.noun.toLowerCase())}</h2>${listHtml(section, related)}<p><a href="${esc(courseUrl)}">See all ${esc(courseName)} ${esc(K.noun.toLowerCase())}</a></p></section>` : ""}
    ${cta(section)}
    <p class="pub-report">Something wrong with this ${esc(K.one)}? <a href="${esc(appLink)}">Open it in Studyboard</a> and choose Report.</p>`;
  return {html: page({title, description, canonical, body, ld, ogType: "article", section}), ttl: 900};
}

/* Supabase answers with at most 1,000 rows a call, whatever was asked for (Settings > API > Max rows), so a full page means there may be
   more: ask again from where it stopped. get(offset) gives a page; key(row) drops one that moved between two pages; max: the most to list. */
const PAGE_ROWS = 1000;
async function allRows(get, key, max){
  const out = new Map();
  for (let at = 0; at < max;) {
    const rows = await get(at);
    rows.forEach(r => { if (!out.has(key(r))) out.set(key(r), r); });
    at += rows.length;
    if (rows.length < PAGE_ROWS) break;
  }
  return [...out.values()];
}
async function sitemap(env, origin){
  const items = (kind, max) => allRows(at => rpc(env, "public_sitemap", {p_kind: kind, p_limit: max - at, p_offset: at}), r => r.code, max);
  // (public_courses has no offset of its own: the next page is asked for on the address)
  const courses = kind => allRows(at => rpc(env, "public_courses", {p_kind: kind, p_limit: 2000}, at ? `?offset=${at}` : ""), r => r.course_key, 2000);
  // (a database without public_school_courses yet: no school pages in the sitemap, and nothing else changes)
  const bySchool = kind => allRows(at => rpc(env, "public_school_courses", {p_kind: kind, p_limit: 5000}, at ? `?offset=${at}` : ""), r => r.school_name + "|" + r.course_key, 5000).catch(() => []);
  const [decks, quizzes, dc, qc, ds, qs] = await Promise.all([items("deck", 40000), items("quiz", 9000), courses("deck"), courses("quiz"), bySchool("deck"), bySchool("quiz")]);
  // only pages that ask to be indexed: see COURSE_MIN and the two after it, and coursePage's canonical
  const schoolUrls = (section, rows) => {
    const totals = new Map(); rows.forEach(r => { if (schoolShort(r.school_name)) totals.set(r.school_name, (totals.get(r.school_name) || 0) + Number(r.n)); });
    return [...totals].filter(x => x[1] >= SCHOOL_MIN).map(x => u(schoolPath(section, x[0]))).concat(rows.filter(r => r.course_key && schoolShort(r.school_name) && Number(r.n) >= SCHOOL_COURSE_MIN).map(r => u(schoolCoursePath(section, r.school_name, r.course_key))));
  };
  const courseUrls = (section, rows, own) => {
    const whole = new Set(own.filter(r => schoolShort(r.school_name) && Number(r.n) >= SCHOOL_COURSE_MIN).map(r => r.course_key + "|" + r.n));   // all of a course's sets are one school's
    return rows.filter(c => (Number(c.n) >= COURSE_MIN || KEEP_COURSES.has(c.course_key)) && !(Number(c.n) <= PER_PAGE && whole.has(c.course_key + "|" + c.n))).map(c => u(`/${section}/course/${courseSlug(c.course_key)}`));
  };
  const u = (loc, mod) => `<url><loc>${esc(origin + loc)}</loc>${mod ? `<lastmod>${esc(isoDate(mod))}</lastmod>` : ""}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[u("/flashcards"), u("/quizzes"),
    ...schoolUrls("flashcards", ds), ...schoolUrls("quizzes", qs), ...courseUrls("flashcards", dc, ds), ...courseUrls("quizzes", qc, qs),
    ...decks.map(r => u(itemPath("flashcards", r.name, r.code), r.updated_at)), ...quizzes.map(r => u(itemPath("quizzes", r.name, r.code), r.updated_at))].join("\n")}\n</urlset>\n`;
  return xml;
}

/* the router */
const HTML_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "x-frame-options": "DENY"
};
export const isPublicPath = p => /^\/(flashcards|quizzes)(\/|$)/.test(p) || p === "/sitemap-public.xml";

function notFound(section, origin){
  const html = page({title: `Not found | ${SITE}`, description: "This page isn't available.", robots: "noindex,follow", section,
    body: `<div class="pub-hero"><h1>This ${section === "quizzes" ? "quiz" : "set"} isn't available</h1><p class="lede">It may have been unpublished or removed. Try searching instead.</p>${searchForm(section || "flashcards", "")}</div>`});
  return new Response(html, {status: 404, headers: Object.assign({"cache-control": "public, max-age=60"}, HTML_HEADERS)});
}

/* The app calls this right after you publish, update, recolour or unpublish something */
async function refresh(request, env, origin){
  const ok = new Response(null, {status: 204, headers: {"access-control-allow-origin": "*", "cache-control": "no-store"}});
  let b = null; try { b = JSON.parse((await request.text()).slice(0, 2000)); } catch (e) {}
  const code = b && codeOf(String(b.code || "").replace(/-/g, ""));
  const cache = typeof caches !== "undefined" && !env.__noCache ? caches.default : null;
  if (!code) return ok;
  const section = b.kind === "quiz" ? "quizzes" : "flashcards", key = courseKey(String(b.course || ""));
  const paths = [itemPath(section, String(b.name || "").slice(0, 200), code), `/${section}`].concat(key ? [`/${section}/course/${courseSlug(key)}`] : []);
  if (env.__refreshed) env.__refreshed.push(...paths);
  if (cache) await Promise.all(paths.map(p => cache.delete(cacheKey(origin + p)).catch(() => false)));
  return ok;
}
// Cached pages are keyed by page version too, so a new release never serves pages built by the old one
const PAGE_V = "9";
const cacheKey = u => { const k = new URL(u); k.searchParams.set("__v", PAGE_V); return new Request(k.toString(), {method: "GET"}); };
export async function handlePublic(request, env, ctx){
  const url = new URL(request.url), origin = url.origin;
  if (request.method === "POST" && url.pathname === "/flashcards/refresh") return refresh(request, env, origin);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", {status: 405, headers: {allow: "GET, HEAD"}});
  const cache = typeof caches !== "undefined" && !env.__noCache ? caches.default : null;
  const ckey = cacheKey(url.toString());
  if (cache) { const hit = await cache.match(ckey); if (hit) return hit; }
  let res;
  try {
    if (url.pathname === "/sitemap-public.xml") {
      res = new Response(await sitemap(env, origin), {headers: {"content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600"}});
    } else {
      const m = url.pathname.match(/^\/(flashcards|quizzes)(?:\/(.*?))?\/?$/);
      if (!m) return notFound("", origin);
      const section = m[1], rest = m[2] || "";
      let out = null;
      if (!rest) out = await indexPage(env, section, url, origin);
      else if (/^course\/[a-z0-9-]{2,30}$/i.test(rest)) out = await coursePage(env, section, rest.slice(7).toLowerCase(), url, origin);
      else if (/^school\/[a-z0-9-]{2,40}$/.test(rest)) out = await schoolPage(env, section, rest.slice(7), origin);
      else if (/^school\/[a-z0-9-]{2,40}\/[a-z0-9-]{2,30}$/.test(rest)) { const [, sl, co] = rest.split("/"); out = await schoolCoursePage(env, section, sl, co, origin); }
      else { const im = rest.match(/^(?:([a-z0-9-]*?)-)?([a-z0-9]{8})$/i); if (im && codeOf(im[2])) out = await itemPage(env, section, (im[1] || "").toLowerCase(), codeOf(im[2]), origin); }
      if (out instanceof Response) return out;
      if (!out) return notFound(section, origin);
      res = new Response(out.html, {headers: Object.assign({"cache-control": `public, max-age=60, s-maxage=${out.ttl}, stale-while-revalidate=86400`}, HTML_HEADERS)});
    }
  } catch (e) {
    return new Response(page({title: `Back soon | ${SITE}`, description: "This page is busy right now.", robots: "noindex",
      body: `<div class="pub-hero"><h1>Back in a moment</h1><p class="lede">We couldn't load this page just now. Please try again in a minute.</p></div>`}),
      {status: 503, headers: Object.assign({"retry-after": "120", "cache-control": "no-store"}, HTML_HEADERS)});
  }
  if (cache && res.ok && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(ckey, res.clone()));
  return res;
}
