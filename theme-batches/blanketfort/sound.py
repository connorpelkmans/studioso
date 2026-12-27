# blanketfort's completion sound (built by tools/make-theme-sounds.py blanketfort, with the helpers there)
@theme
def blanketfort():
    # lights out in the fort: a peg's click, blankets pulled close (cloth3), popcorn (0413) and a sleepy music-box lullaby
    m = Mix(3.0); m.add(ken("cloth3", length=0.4, hp=200, lp=5000), 0.0, -13, -0.3); m.add(hit("2268", length=0.08, r=1.3, lp=4000), 0.02, -14, 0.4)
    for k, t in enumerate([0.3, 0.42, 0.5, 0.63]): m.add(hit("0413", n=k, length=0.12, hp=400, lp=6000), t, -19, (k - 1.5) * 0.4)
    arp(m, [67, 72, 76, 74, 79], 0.08, 0.13, -7, 1.1, spread=0.6); chord(m, [60, 67, 76], 0.72, -13, 1.6, inst=mbira); return m, dict(decay=1.4)
