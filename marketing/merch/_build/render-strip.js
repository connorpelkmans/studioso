// Cricut page with 2 bookmark sheets (3.375 x 9.25 in): printed logo, Mochi, Packy and Sum as 2.5 in stickers, printed studyboardapp.com
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '../cricut-mini');
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'strip.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT).replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.strip.built.html'); fs.writeFileSync(tmp, html);
const TAG = 'trio-2.5in-bookmark';
(async () => {
  const b = await chromium.launch();
  const shot = async (mode, file, vp = {width: 2025, height: 2775}) => {
    const p = await b.newPage({viewport: vp});
    await p.goto('file://' + tmp + '?mode=' + mode); await p.evaluate(() => window.READY);
    if (mode === 'mock') await p.screenshot({path: file}); else await p.locator('#page').screenshot({path: file});
    await p.close();
  };
  await shot('print', path.join(OUT, `${TAG}-PRINT.png`));
  const mask = path.join(__dirname, '.mask-strip.png');
  await shot('mask', mask);
  execFileSync('python3', ['-I', path.join(__dirname, 'trace.py'), mask, path.join(OUT, `${TAG}-CUT.svg`)], {stdio: 'inherit'});
  fs.unlinkSync(mask);
  await shot('mock', path.join(OUT, `${TAG}-preview.png`), {width: 960, height: 1230});
  await b.close(); fs.unlinkSync(tmp);
})();
