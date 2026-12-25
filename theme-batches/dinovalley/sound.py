# dinovalley's completion sound (built by tools/make-theme-sounds.py dinovalley, with the helpers there)
@theme
def dinovalley():
    # a long-neck strolls by: two soft, heavy footsteps (2338), ferns brushed aside (0137) and a big, friendly marimba tune
    m = Mix(3.0); m.add(hit("2338", length=0.5, lp=420, r=0.75), 0.0, -8, -0.3); m.add(hit("2338", length=0.5, lp=420, r=0.7), 0.5, -9, 0.3)
    m.add(seg("0137", 1.5, 2.4, fi=0.05, fo=0.3, hp=300), 0.05, -17, 0.3)
    arp(m, [60, 67, 72, 76, 79, 84], 0.08, 0.1, -7, 0.9, inst=marimba, spread=0.7); m.add(mbox(88, 1.2), 0.72, -13, 0.1); return m, dict(decay=1.3)
