# nightmarket's completion sound (built by tools/make-theme-sounds.py nightmarket, with the helpers there)
@theme
def nightmarket():
    # the lanterns light: a wok's sizzle (0145), a vendor's little bell (0292) and a quick pentatonic run up the lane
    m = Mix(2.9); m.add(seg("0145", 1.2, 2.3, fi=0.05, fo=0.5, hp=900, lp=6500), 0.0, -20, 0.3); m.add(hit("0292", length=0.7, hp=500), 0.0, -17, -0.4)
    arp(m, [69, 72, 74, 76, 79, 81, 84], 0.06, 0.07, -7, 0.8, inst=mbira, spread=0.9); m.add(mbox(88, 1.2), 0.58, -11, 0.2); m.add(mbox(81, 1.2), 0.58, -13, -0.2); return m, dict(decay=1.4)
