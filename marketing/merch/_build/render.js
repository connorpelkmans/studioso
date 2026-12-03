const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '..');
const rootUrl = 'file://' + ROOT;
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
let html = fs.readFileSync(path.join(__dirname, 'shirts.html'), 'utf8').replace(/ROOT/g, rootUrl).replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
fs.writeFileSync(path.join(__dirname, '.built.html'), html);
const page = 'file://' + path.join(__dirname, '.built.html');
(async () => {
  const b = await chromium.launch();
  const LIST = (process.env.D || '1,2,3,4,5').split(',').map(Number);
  for (const d of LIST) {
    const p = await b.newPage({viewport: {width: 1400, height: 1400}, deviceScaleFactor: 1});
    await p.goto(`${page}?d=${d}&mode=mock`); await p.evaluate(() => window.READY);
    await p.screenshot({path: path.join(OUT, `mockup-${d}.png`)}); await p.close();
    const q = await b.newPage({viewport: {width: 1200, height: 1050}, deviceScaleFactor: 3});
    await q.goto(`${page}?d=${d}&mode=print`); await q.evaluate(() => window.READY);
    await q.locator('#art').screenshot({path: path.join(OUT, `print-${d}.png`), omitBackground: true}); await q.close();
  }
  await b.close();
})();
// trim each print file to its artwork plus a 60 px margin
process.on('exit', () => {
  require('child_process').execSync(`python3 -c "
from PIL import Image
for i in [${(process.env.D || '1,2,3,4,5')}]:
  p='${OUT}/print-%d.png'%i; im=Image.open(p); l,t,r,b=im.getbbox(); m=60
  im.crop((max(0,l-m),max(0,t-m),min(im.width,r+m),min(im.height,b+m))).save(p, dpi=(300,300))
"`);
});
