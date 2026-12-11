// Mockups of the shirt and hat ideas in ../DESIGN-IDEAS.md -> ../ideas/shirt-NN.png, hat-NN.png and two contact sheets.
// Run: node marketing/merch/_build/render-ideas.js   (ONLY=s3,h5 to render only some)
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '../ideas');
fs.mkdirSync(OUT, {recursive: true});
const comp = {}; for (const f of fs.readdirSync(path.join(__dirname, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(__dirname, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'ideas.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT)
  .replace('COMPCSS', fs.readFileSync(path.join(__dirname, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.ideas.built.html'); fs.writeFileSync(tmp, html);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1400, height: 1400}});
  await p.goto('file://' + tmp); const counts = await p.evaluate(() => window.COUNTS);
  let jobs = [];
  for (let i = 1; i <= counts.s; i++) jobs.push(['s', i]);
  for (let i = 1; i <= counts.h; i++) jobs.push(['h', i]);
  if (process.env.ONLY) { const want = process.env.ONLY.split(','); jobs = jobs.filter(([k, n]) => want.includes(k + n)); }
  for (const [k, n] of jobs) {
    await p.goto(`file://${tmp}?k=${k}&n=${n}`); await p.evaluate(() => window.READY);
    await p.screenshot({path: path.join(OUT, `${k === 's' ? 'shirt' : 'hat'}-${String(n).padStart(2, '0')}.png`)});
  }
  await b.close(); fs.unlinkSync(tmp);
  if (!process.env.ONLY) execFileSync('python3', ['-I', '-c', `
import sys,glob
from PIL import Image
d=sys.argv[1]
for pre,cols in (('shirt',5),('hat',5)):
  fs=sorted(glob.glob(d+'/'+pre+'-[0-9][0-9].png')); cell=560; pad=20
  rows=(len(fs)+cols-1)//cols; sheet=Image.new('RGB',(cols*(cell+pad)+pad,rows*(cell+pad)+pad),'#DDE3EC')
  for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB'); im.thumbnail((cell,cell)); sheet.paste(im,(pad+(i%cols)*(cell+pad),pad+(i//cols)*(cell+pad)))
  sheet.save(d+'/'+pre+'s-sheet.png')`, OUT], {stdio: 'inherit'});
})();
