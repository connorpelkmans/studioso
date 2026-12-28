# peru's completion sound (built by tools/make-theme-sounds.py peru, with the helpers there)
@theme
def peru():
    # morning over the terraces: mountain wind (0595), a soft drum (2338), a charango-like tremolo and an Andean pentatonic line
    m = Mix(3.1); m.add(seg("0595", 2.0, 4.2, fi=0.3, fo=0.9, hp=300), 0.0, -16, 0); m.add(hit("2338", length=0.5, lp=700), 0.0, -9, 0)
    m.add(tremolo(mbira, 76, 0.28, 0.045, 0.3, 8), 0.06, -11, -0.3); arp(m, [79, 81, 83, 86, 88], 0.34, 0.1, -7, 1.0, inst=mbira, spread=0.6)
    m.add(hit("2338", length=0.4, lp=600), 0.74, -13, 0); return m, dict(decay=1.6)
