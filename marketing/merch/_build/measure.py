"""Reports sticker sizes on the first sheet of each cut file, the gaps between cut lines and the margin to the sheet edge."""
import re, sys
for tag, W, H in [('logo-6-companions', 975, 1350), ('logo-mochi-packy-sum', 1534, 1328)]:
    s = open(f'../cricut-mini/{tag}-CUT.svg').read(); boxes = []
    for p in re.findall(r'<path d="([^"]+)"', s):
        pts = [tuple(map(float, q.split())) for q in re.findall(r'[\d.]+ [\d.]+', p)]
        xs, ys = [a for a, b in pts], [b for a, b in pts]
        if max(xs) <= W and max(ys) <= H: boxes.append((min(xs), min(ys), max(xs), max(ys)))
    boxes.sort(key=lambda b: (round(b[1] / 150), b[0]))
    print(tag, f'({W/300:.2f} x {H/300:.2f} in sheet)')
    for b in boxes: print(f'  {(b[2]-b[0])/300:.2f} wide x {(b[3]-b[1])/300:.2f} tall')
    m = min(min(b[0], b[1], W - b[2], H - b[3]) for b in boxes) / 300
    gaps = [min(abs(b[0] - a[2]), abs(a[0] - b[2])) / 300 for a in boxes for b in boxes if a is not b and abs(a[1] - b[1]) < 60]
    print(f'  smallest margin to sheet edge {m:.2f} in; smallest side-by-side gap {min(gaps):.2f} in')
