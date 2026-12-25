# showers's completion sound (built by tools/make-theme-sounds.py showers, with the helpers there)
@theme
def showers():
    # the last raindrops (1384, 1386) and the rainbow going up: seven rising music-box notes, one for each colour, and a robin (1670)
    m = Mix(2.9)
    for k in range(4): m.add(hit("1386" if k % 2 else "1384", n=k // 2, length=0.3, hp=300), k * 0.09, -13 - k, (k - 1.5) * 0.5)
    arp(m, [72, 74, 76, 79, 81, 84, 88], 0.14, 0.085, -7, 0.9, spread=0.9); m.add(seg("1670", 1.4, 2.2, fi=0.01, fo=0.3, hp=1500), 0.85, -20, 0.4); return m, dict(decay=1.4)
