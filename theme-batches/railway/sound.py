# railway's completion sound (built by tools/make-theme-sounds.py railway, with the helpers there)
@theme
def railway():
    # right away: four puffs of steam picking up speed (0227), the guard's bell (0292) and a two-note whistle on bells
    m = Mix(2.9); t = 0.0
    for k in range(5): m.add(seg("0227", 0.06 + (k % 3) * 0.12, 0.26 + (k % 3) * 0.12, fi=0.01, fo=0.12, hp=300, lp=4000), t, -13, (k - 2) * 0.2); t += 0.17 - k * 0.022
    m.add(met(88, 0.9), 0.1, -12, -0.2); m.add(met(93, 1.4), 0.3, -10, 0.2); arp(m, [69, 73, 76, 81], 0.36, 0.08, -8, 0.9, inst=mbira, spread=0.5); m.add(hit("0292", length=0.8, hp=500), 0.62, -20, 0.4); return m, dict(decay=1.2)
