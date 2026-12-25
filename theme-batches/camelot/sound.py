# camelot's completion sound (built by tools/make-theme-sounds.py camelot, with the helpers there)
@theme
def camelot():
    # the sword catches the light: a blade's ring, a harp-like sweep (0920) and a noble chord of bells over the lake
    m = Mix(3.3); m.add(ken("drawKnife2", length=0.6, hp=900, lp=7000), 0.0, -19, -0.2); m.add(gliss(3, 1.3), 0.05, -16, -0.3)
    arp(m, [62, 69, 74, 78, 81], 0.1, 0.085, -7, 1.1, inst=mbira, spread=0.7); chord(m, [74, 81, 86, 90], 0.6, -12, 1.8); m.add(met(98, 1.6), 0.62, -16, 0.2); m.add(chimes(0.1, 1.5, "2087"), 0.5, -22, 0.4); return m, dict(decay=1.8)
