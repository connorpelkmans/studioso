// Renders every companion to its own SVG with the website's companion engine.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  for (const f of ['companions-data.js', 'companions-engine.js']) await p.addScriptTag({path: path.join(ROOT, 'website/assets', f)});
  const out = await p.evaluate(() => { const W = window.SBCOMPW, r = {}; for (const id of Object.keys(W.BYID)) { try { r[id] = {name: W.BYID[id].name, svg: W.rigSvg(W.BYID[id], {wear: []})}; } catch (e) { r[id] = {err: String(e)}; } } return r; });
  fs.mkdirSync(path.join(__dirname, 'comp'), {recursive: true});
  let n = 0; for (const [id, v] of Object.entries(out)) { if (v.svg) { fs.writeFileSync(path.join(__dirname, 'comp', id + '.svg'), v.svg); n++; } else console.log(id, v.err); }
  console.log('wrote', n); await b.close();
})();
