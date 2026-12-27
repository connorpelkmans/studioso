# theatre's completion sound (built by tools/make-theme-sounds.py theatre, with the helpers there)
@theme
def theatre():
    # curtain up: three soft knocks on the stage floor (2268), the swish of velvet and a music-box "ta-da"
    m = Mix(3.0)
    for k in range(3): m.add(hit("2268", length=0.12, r=0.62, lp=1800), k * 0.13, -9, 0)
    m.add(ken("cloth3", length=0.35, hp=300, lp=5000), 0.4, -15, 0.2); m.add(gliss(0, 1.1), 0.42, -21, -0.2)
    arp(m, [67, 72, 76, 79], 0.45, 0.07, -8, 0.9); chord(m, [72, 76, 79, 84, 88], 0.78, -11, 1.5); return m, dict(decay=1.5)
