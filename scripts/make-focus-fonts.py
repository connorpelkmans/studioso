# The two fonts of the Focus timer's Lock Screen card and Dynamic Island (ios-wrapper/native/FocusActivity/Fonts), made from the
# Lexend files the app already ships (vendor/fonts, SIL Open Font License). Only needed again if Lexend is updated:
#   pip install fonttools brotli && python3 scripts/make-focus-fonts.py
#
# Lexend-SemiBold.ttf          the labels: the same font, as a .ttf (iOS's app fonts can't be .woff2)
# StudyboardDigits-Bold.ttf    the time: Lexend Bold's digits and colon only, every digit the same width (Lexend has no
#                              same-width digits of its own, so a counting time would shift about), and no spare line height
import os
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "vendor", "fonts")
OUT = os.path.join(ROOT, "ios-wrapper", "native", "FocusActivity", "Fonts")

f = TTFont(os.path.join(SRC, "lexend-latin-600-normal.woff2"), recalcTimestamp=False)
f.flavor = None
f.save(os.path.join(OUT, "Lexend-SemiBold.ttf"))

f = TTFont(os.path.join(SRC, "lexend-latin-700-normal.woff2"), recalcTimestamp=False)
o = subset.Options(); o.layout_features = []; o.name_IDs = ["*"]; o.hinting = False; o.notdef_outline = True
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in "0123456789:"]); s.subset(f)
f.flavor = None
cmap, hmtx, glyf = f.getBestCmap(), f["hmtx"], f["glyf"]
digits = [cmap[ord(c)] for c in "0123456789"]
wide = 636   # a little under the widest (0, 675), whose own side room is generous: evenly spaced without looking loose
for g in digits:
    w, lsb = hmtx[g]
    dx = (wide - w) // 2
    glyf[g].coordinates.translate((dx, 0)); glyf[g].recalcBounds(glyf)
    hmtx[g] = (wide, lsb + dx)
top, bottom = max(glyf[g].yMax for g in digits), min(glyf[g].yMin for g in digits)
h, w2 = f["hhea"], f["OS/2"]
h.ascent = w2.sTypoAscender = w2.usWinAscent = top + 20
h.descent = w2.sTypoDescender = bottom - 20
w2.usWinDescent = -(bottom - 20)
h.lineGap = w2.sTypoLineGap = 0
for n in f["name"].names:
    v = {1: "Studyboard Digits", 2: "Bold", 3: "StudyboardDigits-Bold", 4: "Studyboard Digits Bold", 6: "StudyboardDigits-Bold"}.get(n.nameID)
    if v: n.string = v
for i in (16, 17): f["name"].removeNames(nameID=i)
f.save(os.path.join(OUT, "StudyboardDigits-Bold.ttf"))
