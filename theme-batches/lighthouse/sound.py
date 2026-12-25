# lighthouse's completion sound (built by tools/make-theme-sounds.py lighthouse, with the helpers there)
@theme
def lighthouse():
    # the lamp comes round: a wave on the rocks (1447), a gull (2573), a buoy's bell and a wide, open kalimba chord
    m = Mix(3.2); m.add(seg("1447", 0.45, 2.7, fi=0.2, fo=0.9, hp=130), 0.0, -9, 0); m.add(seg("2573", 26.3, 27.1, fi=0.05, fo=0.3, hp=600), 0.35, -23, 0.5)
    m.add(met(91, 1.6), 0.02, -13, -0.3); arp(m, [67, 74, 79, 83, 86], 0.12, 0.11, -7, 1.1, inst=mbira, spread=0.7); m.add(met(98, 1.4), 0.72, -18, 0.3); return m, dict(decay=1.7)
