# beehive's completion sound (built by tools/make-theme-sounds.py beehive, with the helpers there)
@theme
def beehive():
    # a honey drop falls: two bees (1000) either side, a round plop and a warm waggle of thirds on the kalimba
    m = Mix(2.8); m.add(seg("1000", 1.3, 2.4, fi=0.15, fo=0.4, hp=150), 0.0, -17, -0.5); m.add(seg("1000", 2.8, 3.6, fi=0.15, fo=0.3, hp=150), 0.3, -20, 0.5)
    m.add(hit("1384", length=0.3, hp=200, lp=3500, r=0.8), 0.0, -9, 0)
    for k, (a, b) in enumerate([(72, 76), (74, 77), (76, 79), (79, 84)]): m.add(mbira(a, 0.8), 0.1 + k * 0.12, -8, -0.25); m.add(mbira(b, 0.8), 0.1 + k * 0.12, -9, 0.25)
    m.add(mbox(88, 1.2), 0.6, -14, 0); return m, dict(decay=1.2)
