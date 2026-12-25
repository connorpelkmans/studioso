# vetmed's completion sound (built by tools/make-theme-sounds.py vetmed, with the helpers there)
@theme
def vetmed():
    # all better: a treat jar's shake (0371), a little heartbeat (0243) and a tune that wags its tail
    m = Mix(2.8); m.add(seg("0243", 0.0, 1.0, fi=0.01, fo=0.2, lp=500), 0.0, -12, 0); m.add(hit("0371", length=0.3, hp=500, lp=6000), 0.0, -20, 0.4)
    arp(m, [72, 76, 79, 76, 84], 0.06, 0.1, -7, 0.8, inst=marimba, spread=0.6); m.add(mbox(88, 1.1), 0.58, -11, -0.2); m.add(mbox(91, 1.2), 0.68, -12, 0.2); return m, dict(decay=1.2)
