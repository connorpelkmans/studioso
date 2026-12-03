// Renders the 4 x 6 in sticker sheet: a preview and a 300 dpi print file with transparent background
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '..');
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'stickers.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT).replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.stickers.built.html'); fs.writeFileSync(tmp, html);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1360, height: 1960}});
  await p.goto('file://' + tmp + '?mode=mock'); await p.evaluate(() => window.READY);
  await p.screenshot({path: path.join(OUT, 'sticker-sheet-preview.png')});
  const q = await b.newPage({viewport: {width: 1200, height: 1800}});
  await q.goto('file://' + tmp + '?mode=print'); await q.evaluate(() => window.READY);
  await q.locator('#sheet').screenshot({path: path.join(OUT, 'sticker-sheet-print.png'), omitBackground: true});
  await b.close(); fs.unlinkSync(tmp);
})();
