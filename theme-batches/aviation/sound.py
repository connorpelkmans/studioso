# aviation's completion sound (built by tools/make-theme-sounds.py aviation, with the helpers there)
@theme
def aviation():
    # climbing out: air rushing past (1799, 1800), the cabin's rising three-tone chime and a bright chord above the clouds
    m = Mix(3.0); m.add(hit("1799", at=0.0, length=0.9, hp=200, lp=5000), 0.0, -14, -0.4); m.add(hit("1800", at=0.0, length=0.9, hp=200, lp=5000), 0.18, -17, 0.4)
    for k, n in enumerate([84, 88, 91]): m.add(met(n + 0, 1.3), 0.04 + k * 0.17, -10, (k - 1) * 0.3)
    chord(m, [72, 79, 84, 88], 0.62, -12, 1.5, inst=mbira); return m, dict(decay=1.6)
