// Cricut Print Then Cut files: one full page (6.75 x 9.25 in at 300 dpi) and every sticker on its own
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '../cricut');
fs.mkdirSync(OUT, {recursive: true});
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'stickers.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT).replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.cricut.built.html'); fs.writeFileSync(tmp, html);
const S = 2025 / 1200;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1200, height: 1644}, deviceScaleFactor: S});
  await p.goto('file://' + tmp + '?mode=cricut'); await p.evaluate(() => window.READY);
  const h = await p.evaluate(() => document.getElementById('sheet').scrollHeight);
  console.log('page content height', h, '(fits in 1644)');
  await p.screenshot({path: path.join(OUT, 'studyboard-stickers-cricut-6.75x9.25.png'), omitBackground: true, clip: {x: 0, y: 0, width: 1200, height: 1644}});
  const q = await b.newPage({viewport: {width: 1200, height: 1900}, deviceScaleFactor: 3});
  await q.goto('file://' + tmp + '?mode=single'); await q.evaluate(() => window.READY);
  const names = ['logo', 'mochi', 'packy', 'hoot', 'inky', 'hilo', 'sum', 'to-do', 'due-fri', 'exam-prep', 'done', 'study-time', 'url'];
  const boxes = await q.$$eval('.stk', els => els.map(e => { const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; }));
  for (let i = 0; i < boxes.length; i++) { const m = 22, r = boxes[i];
    await q.screenshot({path: path.join(OUT, `sticker-${String(i + 1).padStart(2, '0')}-${names[i]}.png`), omitBackground: true, clip: {x: r.x - m, y: r.y - m, width: r.width + 2 * m, height: r.height + 2 * m}}); }
  await b.close(); fs.unlinkSync(tmp);
})();
