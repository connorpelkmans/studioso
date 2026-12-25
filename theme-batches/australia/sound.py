# australia's completion sound (built by tools/make-theme-sounds.py australia, with the helpers there)
@theme
def australia():
    # wind over red earth (0659), a gate latch, and an easy, sunny guitar-like roll in wide steps
    m = Mix(3.0); m.add(seg("0659", 41.0, 43.0, fi=0.25, fo=0.9, hp=250), 0.0, -15, 0.3); m.add(ken("metalLatch", length=0.25, hp=400), 0.0, -20, -0.4)
    m.add(sanza(55, 1.2), 0.04, -10, 0); arp(m, [67, 74, 71, 79, 83], 0.12, 0.085, -7, 0.9, inst=mbira, spread=0.6); m.add(mbira(86, 1.1), 0.58, -9, 0.1); return m, dict(decay=1.3)
