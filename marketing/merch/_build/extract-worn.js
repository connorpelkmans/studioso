// Renders Packy, Mochi and Hoot wearing the app's own accessories (cap, glasses, scarf, ...)
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const WANT = {'plain-mochi': ['cap', 'scarf', 'beanie'], 'plain-packy': ['glasses', 'cap', 'scarf', 'beanie'], 'plain-owl': ['glasses', 'cap', 'bowtie', 'scarf', 'beanie']};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  for (const f of ['companions-data.js', 'companions-engine.js']) await p.addScriptTag({path: path.join(ROOT, 'website/assets', f)});
  const out = await p.evaluate(W => { const S = window.SBCOMPW, r = {}; for (const [id, ws] of Object.entries(W)) for (const w of ws) r[id + '__' + w] = S.rigSvg(S.BYID[id], {wear: [w]}); return r; }, WANT);
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, 'comp', k + '.svg'), v.replace(/(id="|url\(#|href="#)([^"\)]+)/g, (m, a, b) => a + b + '-' + k.split('__')[1]));
  console.log(Object.keys(out).join(' ')); await b.close();
})();
