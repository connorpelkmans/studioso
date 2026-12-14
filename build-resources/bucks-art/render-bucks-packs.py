"""Studyboard Bucks: one image for each Bucks pack (App Store in-app purchase promotional images, 1024x1024, no transparency),
in place of the old gold-coin stacks (build-resources/credits-art/stacks). The same navy, sparkles and layout as those, with the
green bill from render-bucks.py, face on, fanned out like a hand of cards: more bills for the bigger packs. No words: the store
shows the pack's name beside the picture.

The masks are made as render-bucks.py describes. Run:  python3 render-bucks-packs.py <dir with mask.npy and blue.npy> <out dir>
Writes bucks-100.png, bucks-300.png, bucks-600.png and bucks-1300.png."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE, DEST = sys.argv[1], sys.argv[2]
DIR = os.path.dirname(os.path.abspath(__file__))

# the bill, drawn by render-bucks.py (everything up to its saves), in its own namespace
bk = {}
src = open(os.path.join(DIR, "render-bucks.py")).read()
argv = sys.argv; sys.argv = [argv[0], HERE, DEST]
exec(src[:src.index("big.resize((320")], bk)
BILL = bk["big"]                      # 2048 x 1280, RGBA
# the background and sparkle from the coin art (render-coins.py, everything before its concepts)
ck = {}
src = open(os.path.join(DIR, "..", "credits-art", "render-coins.py")).read()
exec(src[:src.index("C = S / 2")], ck)
sys.argv = argv
S, OUT, background, sparkle = ck["S"], ck["OUT"], ck["background"], ck["sparkle"]
xx, yy = ck["xx"], ck["yy"]

# Each pack: a fan of bills, face on, held like a hand of cards: (bills, the spread from the middle to each end in degrees).
# More bills in a wider fan for the bigger packs, so the pile grows with the pack
PACKS = {"bucks-100": (2, 9), "bucks-300": (3, 17), "bucks-600": (5, 30), "bucks-1300": (7, 44)}
W0 = 1000          # the bill's width while the fan is put together (then the whole fan is scaled to fit)

def pile(spec):
    n, spread = spec
    bill = BILL.resize((W0, int(BILL.height * W0 / BILL.width)), Image.LANCZOS)
    bh = bill.height
    # every bill turns about one point below the middle of the fan's bottom edge, as a hand of cards does
    piv = bh * 0.22
    side = int((W0 + piv * 2) * 2.2)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0)); px, py = side / 2, side * 0.62
    # left (at the back) to right (in front), the whole fan turned so the front bill lies nearly level
    angs = [0.0] if n == 1 else [spread - 2 * spread * i / (n - 1) + spread * 0.65 for i in range(n)]
    for i, ang in enumerate(angs):
        # the bills behind a little darker, so each edge reads; a soft shadow from the bill in front onto the one behind
        dim = 1.0 - 0.16 * (n - 1 - i) / max(n - 1, 1)
        b = bill
        if dim < 1:
            arr = np.asarray(b).astype(np.float32); arr[..., :3] *= dim; b = Image.fromarray(arr.astype(np.uint8), "RGBA")
        layer = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        layer.alpha_composite(b, (int(px - W0 / 2), int(py - piv - bh)))
        layer = layer.rotate(ang, resample=Image.BICUBIC, center=(px, py))
        a = layer.getchannel("A").filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.45))
        sh = Image.new("RGBA", (side, side), (0, 0, 0, 0)); sh.paste(Image.merge("RGBA", (Image.new("L", (side, side), 2), Image.new("L", (side, side), 20), Image.new("L", (side, side), 8), a)), (-10, 14))
        canvas.alpha_composite(sh); canvas.alpha_composite(layer)
    return canvas.crop(canvas.getbbox())

def pack_image(name, items, glow, sparkles):
    pl = pile(items)
    # fitted to the frame: a small pile grows part of the way toward filling the square (on a log scale), so every image reads
    # well small while the bigger packs still look bigger (as the coin stacks did)
    fit = min(S * 0.80 / pl.width, S * 0.66 / pl.height)
    k = fit ** 0.55 if fit > 1 else fit
    k = min(k, S * 0.80 / pl.width, S * 0.66 / pl.height) if fit > 1 else fit
    pl = pl.resize((int(pl.width * k), int(pl.height * k)), Image.LANCZOS)
    w = W0 * k
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    px, py = int(S / 2 - pl.width / 2), int(S * 0.54 - pl.height / 2)
    layer.alpha_composite(pl, (px, py))
    bg = background(c_top=(20, 54, 107), c_mid=(17, 48, 97), c_bot=(15, 44, 89), glow=0, vig=0.06)
    # a soft green glow behind the pile (added light, so the navy stays deep at the edges)
    r2 = ((xx - S / 2) ** 2 + ((yy - S * 0.54) * 1.15) ** 2) / (S * 0.32) ** 2
    halo = np.exp(-r2) * glow + np.exp(-r2 * 4) * glow * 0.6
    bg = bg + np.array([90, 230, 140], np.float32) * halo[..., None] * 0.36
    img = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    # a soft shadow leaning to the lower right (the light is from the top left), then the pile
    a = layer.getchannel("A")
    sh = Image.new("L", (S, S), 0); sh.paste(a, (int(w * 0.03), int(w * 0.05)))
    sh = sh.filter(ImageFilter.GaussianBlur(int(w * 0.05))).point(lambda v: int(v * 0.6))
    img.alpha_composite(Image.merge("RGBA", (Image.new("L", (S, S), 3), Image.new("L", (S, S), 12), Image.new("L", (S, S), 30), sh)))
    aura = a.filter(ImageFilter.GaussianBlur(int(w * 0.12))).point(lambda v: int(min(255, v * 1.3) * glow * 0.7))
    img.alpha_composite(Image.merge("RGBA", (Image.new("L", (S, S), 150), Image.new("L", (S, S), 255), Image.new("L", (S, S), 180), aura)))
    img.alpha_composite(layer)
    arr = np.asarray(img.convert("RGB")).astype(np.float32)
    for (x, y, sz, kk) in sparkles:   # kept well inside the rounded corners
        arr = sparkle(arr, S * x, S * y, S * sz, kk)
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").resize((OUT, OUT), Image.LANCZOS).save(os.path.join(DEST, name + ".png"), optimize=True)

SP = lambda *xs: list(xs)
pack_image("bucks-100", PACKS["bucks-100"], 0.16, SP((0.74, 0.27, 0.04, 0.9)))
pack_image("bucks-300", PACKS["bucks-300"], 0.19, SP((0.78, 0.22, 0.045, 0.95), (0.24, 0.27, 0.032, 0.8)))
pack_image("bucks-600", PACKS["bucks-600"], 0.22, SP((0.81, 0.18, 0.045, 1.0), (0.19, 0.22, 0.035, 0.85)))
pack_image("bucks-1300", PACKS["bucks-1300"], 0.26, SP((0.83, 0.14, 0.05, 1.0), (0.17, 0.16, 0.04, 0.9)))
print("done")
