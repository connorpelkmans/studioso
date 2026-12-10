// Course-icon quality test: the app's exact prompts (src/js/01-courses.js ciDrawFree) on Haiku 5.5, then a contact sheet.
// Needs ANTHROPIC_API_KEY and the SDK: npm i --no-save @anthropic-ai/sdk && node scripts/ci-icon-eval.mjs [out dir]
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const {chromium} = require("playwright");

const SRC = fs.readFileSync("/home/user/studioso/src/js/01-courses.js", "utf8");
const tpl = name => { const m = SRC.match(new RegExp("const " + name + " = `([\\s\\S]*?)`;")); if (!m) throw new Error(name); return m[1]; };
const CI_STYLE = tpl("CI_STYLE"), CI_CRAFT = tpl("CI_CRAFT");
const ICONS = {};
for (const k of ["chem", "health", "music", "arch", "photo", "law", "marine", "robot"]) {
  const m = SRC.match(new RegExp("\\n  " + k + ': \\["([^"]+)", \'([^\']*)\'\\]'));
  if (m) ICONS[k] = [m[1], m[2]];
}
const EX = Object.values(ICONS).map(([n, s]) => `${n}: ${s}`).join("\n");
const SYS = `You are a professional icon designer drawing small, friendly course icons as SVG, in exactly the style of these examples:\n${EX}\n\n${CI_STYLE}\n\n${CI_CRAFT}`;

const MODEL = "claude-haiku-5-5", COL = "#3B6FE0";
const ASKS = ["Calculus", "Spanish", "Film studies", "Nursing pharmacology", "Accounting", "Philosophy", "AP US History",
  "Ceramics", "Cybersecurity", "Music theory", "Organic chemistry", "Psychology", "Economics", "Creative writing",
  "Geology", "Culinary arts"];
const one = {type: "object", properties: {idea: {type: "string"}, name: {type: "string"}, svg: {type: "string"}}, required: ["idea", "name", "svg"], additionalProperties: false};
const schema = {type: "object", properties: {icons: {type: "array", items: one}}, required: ["icons"], additionalProperties: false};

const client = new Anthropic({baseURL: "https://api.anthropic.com"});
async function call(content){
  // Same settings as the app's "rewrite" task: low effort, adaptive thinking, enforced JSON shape
  const msg = await client.messages.stream({model: MODEL, max_tokens: 9000, system: SYS, thinking: {type: "adaptive"},
    output_config: {effort: "low", format: {type: "json_schema", schema}}, messages: [{role: "user", content}]}).finalMessage();
  const t = msg.content.filter(b => b.type === "text").map(b => b.text).join("");
  return {icons: (JSON.parse(t).icons || []).slice(0, 3), usage: msg.usage};
}
const CSS = col => { const tint = `color-mix(in srgb,${col} 30%,#fff)`; return `*{stroke:#2B2233;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;fill:none}.a{fill:${col}}.b{fill:${tint}}.w{fill:#fff;stroke:none}.y{fill:#FFC93C}.g{fill:#3DBE6A}.r{fill:#F25C54}.sa{stroke:${col};stroke-width:3}.sb{stroke:${tint};stroke-width:3}.ws{stroke:#fff;stroke-width:1.8}`; };
const svgDoc = (s, px) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 24 24"><style>${CSS(COL)}</style>${s}</svg>`;

const out = process.argv[2] || "/tmp/ci-icon-eval"; fs.mkdirSync(out, {recursive: true});
const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 96, height: 96}});
const png = async s => { await page.setContent(`<body style="margin:0;background:#fff">${svgDoc(s, 96)}</body>`); return (await page.screenshot({type: "png"})).toString("base64"); };

const results = []; let inTok = 0, outTok = 0;
await Promise.all(ASKS.map(async q => {
  const t0 = Date.now();
  try {
    const r1 = await call([{type: "text", text: `Draw three different icons of: ${q}\nMake each a different take (a different object, view or composition), and plan each one in "idea" before you draw it.`}]);
    inTok += r1.usage.input_tokens; outTok += r1.usage.output_tokens;
    const parts = [{type: "text", text: `The request was: ${q}\nHere are your three drafts, rendered at 96 pixels in a course colour, each followed by its SVG.`}];
    for (const [k, c] of r1.icons.entries()) parts.push({type: "text", text: `Draft ${k + 1}, "${c.name}":`}, {type: "image", source: {type: "base64", media_type: "image/png", data: await png(c.svg)}}, {type: "text", text: c.svg});
    parts.push({type: "text", text: "Look hard at each rendering. Is the subject instantly recognisable? Are the proportions right, the shapes clean and symmetrical where they should be, the drawing centred and filling the space, with nothing cluttered, tiny, stray or overlapping badly? Then redraw each one fixing every problem you saw (keep its idea, or replace it if it doesn't work). Return all three, in the same order."});
    const r2 = await call(parts);
    inTok += r2.usage.input_tokens; outTok += r2.usage.output_tokens;
    results.push({q, drafts: r1.icons, final: r2.icons, secs: (Date.now() - t0) / 1000});
  } catch (e) { results.push({q, error: String(e.message || e)}); }
  console.log("done", q);
}));
results.sort((a, b) => ASKS.indexOf(a.q) - ASKS.indexOf(b.q));
fs.writeFileSync(`${out}/results.json`, JSON.stringify({model: MODEL, inTok, outTok, results}, null, 2));

// Contact sheet: per request, drafts (small, grey label) then finals at 96px and 32px in the app's ring
const cell = c => `<div class="c"><div class="ring">${svgDoc(c.svg, 60)}</div><div class="sm">${svgDoc(c.svg, 32)}</div><b>${c.name.replace(/</g, "&lt;")}</b></div>`;
const html = `<style>body{font:13px system-ui;margin:16px;background:#faf8f5}h3{margin:14px 0 4px}.row{display:flex;gap:10px;align-items:flex-start}.c{width:110px;text-align:center}.ring{width:84px;height:84px;margin:auto;border-radius:50%;background:color-mix(in srgb,${COL} 14%,#fff);display:grid;place-items:center}.sm{margin:4px auto}.d{opacity:.55}.sep{width:1px;align-self:stretch;background:#ccc;margin:0 8px}b{font-weight:500;font-size:11px}</style>
${results.map(r => `<h3>${r.q}${r.secs ? ` <small>(${r.secs.toFixed(0)}s)</small>` : ""}</h3>` + (r.error ? `<p>Error: ${r.error}</p>` : `<div class="row"><div class="row d">${r.drafts.map(cell).join("")}</div><div class="sep"></div>${r.final.map(cell).join("")}</div>`)).join("")}`;
fs.writeFileSync(`${out}/sheet.html`, html);
const p2 = await browser.newPage({viewport: {width: 900, height: 600}, deviceScaleFactor: 2});
await p2.setContent(html); await p2.screenshot({path: `${out}/sheet.png`, fullPage: true});
await browser.close();
console.log(`tokens in ${inTok} out ${outTok}; sheet: ${out}/sheet.png`);
