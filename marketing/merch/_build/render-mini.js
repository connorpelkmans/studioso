// Smaller Cricut sheets: logo + 6 companions (1 in stickers, 3.25 x 4.5 in, 4 per page) and logo + Packy, Mochi, Sum (1.5 in stickers, 4.79 x 4.43 in, 2 per page)
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '../cricut-mini');
fs.mkdirSync(OUT, {recursive: true});
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'mini.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT).replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.mini.built.html'); fs.writeFileSync(tmp, html);
(async () => {
  const b = await chromium.launch();
  const shot = async (qs, file, scale = 1) => {
    const p = await b.newPage({viewport: {width: 2400, height: 3000}, deviceScaleFactor: scale});
    await p.goto('file://' + tmp + '?' + qs); await p.evaluate(() => window.READY);
    await p.locator('#page').screenshot({path: file}); await p.close();
  };
  for (const n of [6, 3]) {
    const tag = n === 6 ? 'logo-6-companions' : 'logo-mochi-packy-sum', X = n === 6 ? 1 : 1.475;
    await shot(`n=${n}&mode=print&tile=page`, path.join(OUT, `${tag}-PRINT.png`), X);
    const mask = path.join(__dirname, `.mask-${n}.png`);
    await shot(`n=${n}&mode=mask&tile=page`, mask, X);
    execFileSync('python3', ['-I', path.join(__dirname, 'trace.py'), mask, path.join(OUT, `${tag}-CUT.svg`)], {stdio: 'inherit'});
    fs.unlinkSync(mask);
    await shot(`n=${n}&mode=mock&tile=1`, path.join(OUT, `${tag}-preview.png`), .6 * X);
  }
  await b.close(); fs.unlinkSync(tmp);
})();
