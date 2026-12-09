// Renders the promo scenes in promo.html to marketing/promo/NN-slug.png at their native size, plus a contact sheet.
// Run: node marketing/promo/_build/render.js   (D=1,5,7 to render only some)
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '..'), COMPDIR = path.join(ROOT, 'marketing/merch/_build');
const comp = {}; for (const f of fs.readdirSync(path.join(COMPDIR, 'comp'))) comp[f.replace('.svg', '')] = {svg: fs.readFileSync(path.join(COMPDIR, 'comp', f), 'utf8')};
const html = fs.readFileSync(path.join(__dirname, 'promo.html'), 'utf8').replace(/ROOT/g, 'file://' + ROOT)
  .replace('COMPCSS', fs.readFileSync(path.join(COMPDIR, 'comp.css'), 'utf8')).replace('COMPJSON', JSON.stringify(comp));
const tmp = path.join(__dirname, '.built.html'); fs.writeFileSync(tmp, html);
const SIZES = {feed: [1080, 1350], story: [1080, 1920], wide: [1920, 1080], header: [1500, 500]};
const slug = t => t.split(/[:,]/)[0].toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
(async () => {
  const b = await chromium.launch();
  const p0 = await b.newPage(); await p0.goto('file://' + tmp + '?d=1'); const scenes = await p0.evaluate(() => window.SCENES); await p0.close();
  const list = process.env.D ? process.env.D.split(',') : Object.keys(scenes);
  const files = [];
  for (const d of list) {
    const {size, title} = scenes[d], [w, h] = SIZES[size];
    const p = await b.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    await p.goto(`file://${tmp}?d=${d}`); await p.evaluate(() => window.READY);
    const file = path.join(OUT, `${String(d).padStart(2, '0')}-${slug(title)}.png`);
    await p.locator('#art').screenshot({path: file}); await p.close();
    files.push(file); console.log(path.relative(ROOT, file), `${w}x${h}`);
  }
  await b.close(); fs.unlinkSync(tmp);
  if (!process.env.D) execFileSync('python3', ['-I', '-c', `
import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/[0-9][0-9]-*.png')); cols=5; cell=420; pad=24
rows=(len(fs)+cols-1)//cols; sheet=Image.new('RGB',(cols*(cell+pad)+pad,rows*(cell+pad)+pad),'#E9EDF3')
for i,f in enumerate(fs):
  im=Image.open(f).convert('RGB'); im.thumbnail((cell,cell))
  x=pad+(i%cols)*(cell+pad)+(cell-im.width)//2; y=pad+(i//cols)*(cell+pad)+(cell-im.height)//2; sheet.paste(im,(x,y))
sheet.save(sys.argv[1]+'/all-promo.png')`, OUT], {stdio: 'inherit'});
})();
