"""Turns a black-on-white mask (300 dpi) into an SVG cut file: one closed path per sticker, plus the page outline."""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('L')
W, H = im.size
S = 2  # trace at 150 dpi
m = np.array(im.resize((W // S, H // S), Image.LANCZOS)) < 128
h, w = m.shape
m = np.pad(m, 1)
seen = np.zeros_like(m)
N8 = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]  # (dy, dx) clockwise from east

def fill(y0, x0):
    st = [(y0, x0)]; seen[y0, x0] = True
    while st:
        y, x = st.pop()
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            yy, xx = y + dy, x + dx
            if m[yy, xx] and not seen[yy, xx]:
                seen[yy, xx] = True; st.append((yy, xx))

def trace(y0, x0):
    # Moore-neighbour tracing of the outer boundary, starting at the top-left pixel
    pts = [(y0, x0)]; y, x = y0, x0; d = 6  # came from the west
    while True:
        for k in range(8):
            dd = (d + 6 + k) % 8  # start looking left of the last direction
            yy, xx = y + N8[dd][0], x + N8[dd][1]
            if m[yy, xx]:
                y, x, d = yy, xx, dd; break
        else:
            return pts
        if (y, x) == (y0, x0) and len(pts) > 2:
            return pts
        pts.append((y, x))
        if len(pts) > 200000: return pts

def rdp(p, eps):
    if len(p) < 3: return p
    a, b = np.array(p[0], float), np.array(p[-1], float)
    v = b - a; n = np.hypot(*v)
    P = np.array(p, float)
    R = P - a
    d = np.abs(v[0] * R[:, 1] - v[1] * R[:, 0]) / n if n else np.hypot(R[:, 0], R[:, 1])
    i = int(np.argmax(d))
    if d[i] > eps: return rdp(p[:i + 1], eps)[:-1] + rdp(p[i:], eps)
    return [p[0], p[-1]]

def chaikin(p, it=2):
    for _ in range(it):
        q = []
        for i in range(len(p)):
            a, b = np.array(p[i]), np.array(p[(i + 1) % len(p)])
            q += [tuple(a * .75 + b * .25), tuple(a * .25 + b * .75)]
        p = q
    return p

paths = []
for y in range(1, h + 1):
    row = m[y]
    for x in np.nonzero(row & ~seen[y])[0]:
        if seen[y, x]: continue
        pts = trace(y, x); fill(y, x)
        if len(pts) < 20: continue
        k = len(pts) // 2
        sp = rdp(pts[:k + 1], .8)[:-1] + rdp(pts[k:] + [pts[0]], .8)[:-1]
        sp = chaikin(sp)
        paths.append('M' + ' L'.join(f'{(px - 1) * S + S / 2:.1f} {(py - 1) * S + S / 2:.1f}' for py, px in sp) + ' Z')

wi, hi = W / 300, H / 300
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{wi:.3f}in" height="{hi:.3f}in" viewBox="0 0 {W} {H}">\n'
       f'<rect x="0" y="0" width="{W}" height="{H}" fill="none" stroke="#000" stroke-width="2"/>\n'
       + '\n'.join(f'<path d="{d}" fill="none" stroke="#000" stroke-width="2"/>' for d in paths) + '\n</svg>\n')
open(out, 'w').write(svg)
print(f'{out}: {len(paths)} cut paths, {wi:.2f} x {hi:.2f} in')
