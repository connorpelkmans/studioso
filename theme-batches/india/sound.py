# india's completion sound (built by tools/make-theme-sounds.py india, with the helpers there)
@theme
def india():
    # morning on the lake steps: a plucked drone, a soft hand drum (2338, 2333) and a bright run in the scale of raga Bhupali, with ankle-bell chimes
    m = Mix(3.1); m.add(sanza(48, 1.6), 0.0, -12, -0.3); m.add(sanza(55, 1.6), 0.02, -13, 0.3)
    m.add(hit("2338", length=0.35, lp=900, r=1.2), 0.1, -13, -0.2); m.add(hit("2333", length=0.25, lp=1800, r=1.3), 0.32, -15, 0.2); m.add(hit("2338", length=0.35, lp=900, r=1.2), 0.54, -13, -0.2)
    arp(m, [72, 74, 76, 79, 81, 84], 0.1, 0.09, -7, 0.9, inst=mbira, spread=0.7); m.add(chimes(0.1, 1.3, "2088"), 0.45, -21, 0.3); return m, dict(decay=1.6)
