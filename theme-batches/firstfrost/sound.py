# firstfrost's completion sound (built by tools/make-theme-sounds.py firstfrost, with the helpers there)
@theme
def firstfrost():
    # frost creeping over glass: a champagne flute's ring (1335), glass chimes (2089) and a clear, cool line that ends warm
    m = Mix(3.2); m.add(hit("1335", length=0.7, r=1.12), 0.0, -15, -0.4); m.add(hit("1335", length=0.7, r=0.94), 0.21, -17, 0.4)
    arp(m, [76, 83, 81, 88], 0.08, 0.14, -7, 1.2, spread=0.7); chord(m, [69, 76, 85], 0.66, -13, 1.6, inst=mbira); m.add(chimes(0.1, 1.5, "2089"), 0.3, -21, 0.3); return m, dict(decay=1.9, wet=-12)
