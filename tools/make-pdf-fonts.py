"""Makes vendor/pdffonts/sb-*.ttf: cut-down, renamed copies of Liberation Sans, Liberation Serif and DejaVu Sans, for the letters the
PDF's built-in fonts don't have (src/js/99-pdf-edit.js, PDE_LETTERS and PDE_SIGNS).

  pip install fonttools
  python3 tools/make-pdf-fonts.py            (needs the fonts-liberation and fonts-dejavu packages)

Then put the two lists it prints into PDE_LETTERS and PDE_SIGNS. tests/pdf-edit.test.js checks that they match the fonts.
Their licences allow cut-down copies under another name: see vendor/pdffonts/README.txt.
"""
import os
from fontTools import subset
from fontTools.ttLib import TTFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "vendor", "pdffonts")
DIR = "/usr/share/fonts/truetype/"
# accented letters, Greek and Cyrillic
LETTERS = [(0x100, 0x24F), (0x2B0, 0x2DD), (0x300, 0x323), (0x370, 0x3FF), (0x400, 0x4FF), (0x1E00, 0x1EFF), (0x20A0, 0x20BF), (0x2113, 0x2113), (0x2116, 0x2116)]
# math, arrows, ticks, shapes, small raised and lowered numbers, with the usual letters too (a form answer is drawn in one font)
SIGNS = [(0x20, 0x7E), (0xA0, 0xFF), (0x100, 0x17F), (0x18F, 0x192), (0x1A0, 0x1A1), (0x1AF, 0x1B0), (0x218, 0x21B), (0x2C6, 0x2DD), (0x300, 0x323), (0x370, 0x3FF), (0x400, 0x45F),
         (0x490, 0x491), (0x1EA0, 0x1EF9), (0x2010, 0x2027), (0x2030, 0x205E), (0x2070, 0x209C), (0x20A0, 0x20BF), (0x2100, 0x214F), (0x2150, 0x215F), (0x2190, 0x21FF), (0x2200, 0x22FF),
         (0x2300, 0x232C), (0x239B, 0x23AE), (0x2460, 0x2473), (0x25A0, 0x25FF), (0x2605, 0x2606), (0x2610, 0x2612), (0x2639, 0x263B), (0x2640, 0x2642), (0x2660, 0x266F), (0x26A0, 0x26A1),
         (0x2701, 0x27BE), (0x27C5, 0x27EB), (0x27F5, 0x27FF), (0x2A00, 0x2A06), (0x2A7D, 0x2AB0), (0x1D7D8, 0x1D7E1)]
FONTS = [("sb-sans", "liberation/LiberationSans-Regular.ttf", "Studyboard PDF Sans", LETTERS),
         ("sb-serif", "liberation/LiberationSerif-Regular.ttf", "Studyboard PDF Serif", LETTERS),
         ("sb-symbols", "dejavu/DejaVuSans.ttf", "Studyboard PDF Symbols", SIGNS)]


def ranges(path):
    out = []
    for c in sorted(TTFont(path).getBestCmap()):
        if c < 0x100:
            continue
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ",".join(f"{a:x}-{b:x}" if b > a else f"{a:x}" for a, b in out)


for name, src, new, want in FONTS:
    font = TTFont(DIR + src)
    o = subset.Options()
    o.layout_features, o.hinting, o.notdef_outline, o.glyph_names = [], False, True, False
    o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    o.drop_tables += ["GSUB", "GPOS", "GDEF", "kern", "FFTM", "MATH"]
    s = subset.Subsetter(o)
    s.populate(unicodes=[c for a, b in want for c in range(a, b + 1)])
    s.subset(font)
    for rec in font["name"].names:
        if rec.nameID in (1, 4):
            rec.string = new
        elif rec.nameID == 6:
            rec.string = new.replace(" ", "")
        elif rec.nameID == 3:
            rec.string = f"{new} (cut down from {os.path.basename(src)})"
    path = os.path.join(OUT, name + ".ttf")
    font.save(path)
    print(name, os.path.getsize(path), "bytes")
print("PDE_LETTERS =", ranges(os.path.join(OUT, "sb-sans.ttf")))
print("PDE_SIGNS =", ranges(os.path.join(OUT, "sb-symbols.ttf")))
