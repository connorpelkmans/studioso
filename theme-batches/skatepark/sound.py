# skatepark's completion sound (built by tools/make-theme-sounds.py skatepark, with the helpers there)
@theme
def skatepark():
    # pop, air, land: a board's two wooden clacks (2268), a rush of air (1797) between them and a laid-back major-seventh chord
    m = Mix(2.8); m.add(hit("2268", length=0.1, r=0.85, lp=4500), 0.0, -8, -0.3); m.add(hit("1797", at=0.0, length=0.55, hp=300, lp=5000), 0.04, -17, 0)
    m.add(hit("2268", length=0.12, r=0.7, lp=3500), 0.46, -7, 0.3); m.add(hit("2268", length=0.1, r=0.78, lp=3500), 0.51, -11, 0.35)
    for k, n in enumerate([65, 72, 76, 81]): m.add(rhodes(n, 1.5), 0.48 + k * 0.018, -9, (k - 1.5) * 0.35)
    m.add(mbox(84, 1.1), 0.72, -14, 0.1); return m, dict(decay=1.3)
