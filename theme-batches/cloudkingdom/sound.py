# cloudkingdom's completion sound (built by tools/make-theme-sounds.py cloudkingdom, with the helpers there)
@theme
def cloudkingdom():
    # lifting off: a soft high breeze (0595), notes that climb in fifths from island to island and wind chimes (2087) at the top
    m = Mix(3.3); m.add(seg("0595", 11.0, 13.2, fi=0.35, fo=0.9, hp=400), 0.0, -17, 0)
    for k, n in enumerate([64, 71, 76, 80, 83, 88]): m.add(mbox(n, 1.3), 0.03 + k * 0.105, -8 - k * 0.3, (k % 2 - 0.5) * 0.9)
    chord(m, [68, 76, 83], 0.7, -13, 1.7, inst=mbira); m.add(chimes(0.1, 1.8, "2087"), 0.45, -20, 0.3); return m, dict(decay=1.7, wet=-12)
