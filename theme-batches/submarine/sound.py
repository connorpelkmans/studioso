# submarine's completion sound (built by tools/make-theme-sounds.py submarine, with the helpers there)
@theme
def submarine():
    # a sonar ping and its echoes, bubbles past the porthole (0183) and slow, round notes from the deep
    m = Mix(3.3)
    for k in range(3): m.add(met(93, 1.4), k * 0.42, -11 - k * 7, (0, -0.5, 0.5)[k])
    m.add(seg("0183", 7.9, 9.4, fi=0.08, fo=0.6, hp=200, lp=5000), 0.1, -16, 0); scatter(m, lambda k: bubble(420 + 80 * k, 0.09, 1.3), [0.12, 0.24, 0.38, 0.5, 0.66], -14)
    arp(m, [62, 69, 74, 78], 0.14, 0.13, -8, 1.2, inst=mbira, spread=0.6); return m, dict(decay=2.1, wet=-12)
