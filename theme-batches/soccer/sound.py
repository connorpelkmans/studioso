# soccer's completion sound (built by tools/make-theme-sounds.py soccer, with the helpers there)
@theme
def soccer():
    # goal: the thump of the ball (2338), the net's swish (cloth2), a drum in the stand and a chant-like tune
    m = Mix(2.9); m.add(hit("2338", length=0.25, lp=1400, r=1.35), 0.0, -7, -0.4); m.add(hit("1797", at=0.0, length=0.35, hp=300, lp=4500), 0.03, -19, 0); m.add(ken("cloth2", length=0.3, hp=500, lp=6000), 0.3, -13, 0.4)
    for k, n in enumerate([72, 72, 76, 79]): t = 0.36 + (0, 0.12, 0.24, 0.42)[k]; m.add(marimba(n, 0.9), t, -8, (k - 1.5) * 0.25); m.add(mbira(n + 12, 0.9), t, -12, (1.5 - k) * 0.25); m.add(hit("2333", length=0.2, lp=1500), t, -17, 0)
    m.add(met(96, 1.1), 0.8, -17, 0); return m, dict(decay=1.3)
