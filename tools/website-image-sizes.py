#!/usr/bin/env python3
"""Right-sized pictures for the website. Run from the repo root after the screenshots in website/assets/screens change
(tools/capture-site-screens.js):   python3 tools/website-image-sizes.py

The screenshots are saved at twice the size they're shown at, so they're sharp on high-density screens. A phone or an ordinary
laptop screen doesn't need that many pixels, so this writes a half-size copy beside each one a page shows (NAME-1x.webp) and gives
its <img> a srcset, so the browser picks the smaller file where that's all the screen can show. The logo is drawn 136 px wide from
a 1086 px file; a 408 px copy (sharp up to 3x screens) takes its place. Pictures a script swaps (data-meet-img) are left alone:
a srcset would win over the src the script sets. Safe to run again: it only rewrites what's out of date."""
import os, re, sys, glob
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SITE = os.path.join(ROOT, "website")
PAGES = sorted(glob.glob(os.path.join(SITE, "*.html")) + glob.glob(os.path.join(SITE, "*", "*.html")))
# how wide a picture is shown, by where it sits (measured on the page at phone, tablet and desktop widths)
SIZES = {
    "hero": "(max-width: 920px) 90vw, (max-width: 1400px) 50vw, 850px",
    "theme": "(max-width: 700px) 90vw, 360px",
    "": "(max-width: 1200px) 92vw, 1100px",
}
LOGO_W = 408

def save(im, path, w):
    h = round(im.size[1] * w / im.size[0])
    out = im.resize((w, h), Image.LANCZOS)
    tmp = path + ".tmp"
    out.save(tmp, "WEBP", quality=82, method=6)
    # keep the file as it is when nothing changed, so a second run changes nothing
    if os.path.exists(path) and open(path, "rb").read() == open(tmp, "rb").read(): os.remove(tmp)
    else: os.replace(tmp, path)
    return w, h

made = set()
def small(src_path, w):
    dst = re.sub(r"\.webp$", "-1x.webp", src_path)
    if dst not in made:
        save(Image.open(src_path), dst, w); made.add(dst)
    return dst

def fix_img(tag, page_dir):
    m = re.search(r'\ssrc="([^"]+)"', tag)
    if not m: return tag
    src = m.group(1)
    file = os.path.normpath(os.path.join(SITE, src[len("/website/"):]) if src.startswith("/website/") else os.path.join(page_dir, src))
    name = os.path.basename(file)
    # the logo: one small file for every screen
    if re.fullmatch(r"logo-(light|dark)\.webp", name) and os.path.exists(file):
        sm = re.sub(r"\.webp$", "-sm.webp", file)
        if sm not in made: save(Image.open(file), sm, LOGO_W); made.add(sm)
        tag = re.sub(r'\ssrcset="[^"]*"', "", tag)
        tag = tag.replace(m.group(0), m.group(0) + ' srcset="' + re.sub(r"\.webp$", "-sm.webp", src) + ' 1x"')
        # the logo for the other colour scheme is hidden: it's fetched only if it's ever shown
        if "logo-dark" in name and "loading=" not in tag: tag = tag[:-1] + ' loading="lazy">'
        return tag
    if "/screens/" not in file.replace(os.sep, "/") or not name.endswith(".webp") or name.endswith("-1x.webp") or "data-meet-img" in tag or not os.path.exists(file): return tag
    wm = re.search(r'\swidth="(\d+)"', tag)
    if not wm: return tag
    shown = int(wm.group(1)); natural = Image.open(file).size[0]
    if natural < shown * 1.8: return tag
    small(file, shown)
    kind = "hero" if name.startswith("hero-") else "theme" if name.startswith("theme-") else ""
    tag = re.sub(r'\s(srcset|sizes)="[^"]*"', "", tag)
    return tag.replace(m.group(0), m.group(0) + f' srcset="{re.sub(r"[.]webp$", "-1x.webp", src)} {shown}w, {src} {natural}w" sizes="{SIZES[kind]}"')

changed = 0
for page in PAGES:
    html = open(page, encoding="utf-8").read()
    out = re.sub(r"<img\b[^>]*>", lambda m: fix_img(m.group(0), os.path.dirname(page)), html)
    if out != html:
        open(page, "w", encoding="utf-8", newline="").write(out); changed += 1
print(f"website-image-sizes: {len(made)} smaller pictures current, {changed} pages updated")
