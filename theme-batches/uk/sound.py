# uk's completion sound (built by tools/make-theme-sounds.py uk, with the helpers there)
@theme
def uk():
    # ding ding, hold tight: a bus bell (0292) twice, a teacup set down (0340) and a clock-tower chime of its own on big, soft bells
    m = Mix(3.2); m.add(hit("0292", length=0.5, hp=500), 0.0, -16, 0.4); m.add(hit("0292", length=0.7, hp=500), 0.17, -16, 0.4)
    m.add(hit("0340", length=0.25, hp=500, lp=6000), 0.08, -20, -0.5)
    for k, n in enumerate([79, 74, 76, 67, 72]): m.add(met(n + 12, 1.6), 0.12 + k * 0.17, -11, (k - 2) * 0.22); m.add(mbira(n, 1.2), 0.12 + k * 0.17, -9, (2 - k) * 0.18)
    return m, dict(decay=1.7)
