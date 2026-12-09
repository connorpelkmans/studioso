#!/usr/bin/env python3
"""Builds Studyboard's sound effects and Focus timer alarms (sounds/*.mp3) from public-domain (CC0) recordings.

    pip install numpy scipy soundfile        (and ffmpeg with libmp3lame on the PATH)
    python3 tools/make-sounds.py             (all of them)
    python3 tools/make-sounds.py chest coins (some: coins coinLand correct wrong reward chest reveal buy present unwrap streak ready alarms)

The recordings (sounds/CREDITS.md) are downloaded once into .sound-sources/ (not committed): BigSoundBank's OGG files (the ones its
player serves) and three OpenGameArt packs. Each sound is cut, tuned against the measured pitch of its notes, layered, EQ'd, given
a little room and levelled, then written as an MP3 (LAME VBR, about 165 kbps) into sounds/. Listen to the results before committing.
"""
import os, sys, io, zipfile, subprocess, tempfile, urllib.request
import numpy as np
from fractions import Fraction
from scipy import signal
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, ".sound-sources")
SOUNDS = os.path.join(ROOT, "sounds")
PRO_SOUNDS = os.path.join(ROOT, "pack-src", "sounds")
BSB_IDS = ["0193", "1866", "1867", "1869", "1870", "1871", "1874", "3067", "1399", "0920", "2079", "2086", "2087", "0802", "2531", "0585", "3533",
           "0018", "3239", "2553", "2285", "2286", "2287", "2289", "2554", "2881", "1923", "2811", "2687", "0195"]
OGA = {"fantasy-accessory-sfx-library": "https://opengameart.org/sites/default/files/accessory.zip",
       "sack-of-gold": "https://opengameart.org/sites/default/files/gold_sack.wav"}
def fetch_sources():
    os.makedirs(os.path.join(D, "ogg"), exist_ok=True)
    get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "studyboard-make-sounds"}), timeout=120).read()
    for i in BSB_IDS:
        f = os.path.join(D, "ogg", i + ".ogg")
        if not os.path.exists(f): print("downloading BigSoundBank", i); open(f, "wb").write(get(f"https://bigsoundbank.com/UPLOAD/ogg/{i}.ogg"))
    for name, url in OGA.items():
        d = os.path.join(D, "dl", name)
        if os.path.isdir(d): continue
        print("downloading OpenGameArt", name); os.makedirs(d); data = get(url)
        if url.endswith(".zip"): zipfile.ZipFile(io.BytesIO(data)).extractall(os.path.join(d, os.path.basename(url)[:-4] + "_x"))
        else: open(os.path.join(d, os.path.basename(url)), "wb").write(data)

# ---------- reading audio (ffmpeg) ----------
SR = 44100
_c={}
def load(f,ch=1):
  k=(f,ch)
  if k in _c: return _c[k]
  r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True)
  x=np.frombuffer(r.stdout,dtype=np.float32).astype(np.float64)
  x=x.reshape(-1,ch) if ch>1 else x
  _c[k]=x; return x
def onsets(x,thr_db=-30,min_gap=0.08):
  e=np.abs(x); k=128; n=len(e)//k; env=e[:n*k].reshape(n,k).max(1); pk=env.max()
  envd=20*np.log10(np.maximum(env/pk,1e-9)); out=[]; last=-1e9
  for i in range(1,n):
    if envd[i]>thr_db and env[i]>env[i-1]*2.2 and (i*k/SR-last)>min_gap:
      out.append(i*k/SR); last=i*k/SR
  return out
def pitch(x,a,b):
  s=x[int(a*SR):int(b*SR)]; s=s*np.hanning(len(s)); S=np.abs(np.fft.rfft(s,len(s)*4)); f=np.fft.rfftfreq(len(s)*4,1/SR)
  m=(f>150)&(f<6000); i=np.argmax(S*m); return f[i]

B = lambda i: f"{D}/ogg/{i}.ogg"
FA = f"{D}/dl/fantasy-accessory-sfx-library/accessory_x/sfx"
def write_mp3(name, st):
    import soundfile as sf
    with tempfile.TemporaryDirectory() as t:
        w = os.path.join(t, name.replace("/", "-") + ".wav"); sf.write(w, st.astype(np.float32), SR, subtype="FLOAT")
        # Pro themes' sounds (theme/, ev/) are Pro content: they go to pack-src/sounds/, into the theme packs (THEME-PACKS.md), never sounds/
        base = PRO_SOUNDS if name.split("/")[0] in ("theme", "ev") else SOUNDS
        os.makedirs(os.path.dirname(os.path.join(base, name + ".mp3")), exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-c:a", "libmp3lame", "-q:a", "4", "-ar", "44100", os.path.join(base, name + ".mp3")], check=True)

# ---------- building blocks ----------
def clip(f, a, b, fi=0.002, fo=0.04):
    x = load(f); x = x[int(a * SR):int(b * SR)].copy()
    ni, no = max(1, int(fi * SR)), max(1, int(fo * SR))
    x[:ni] *= np.linspace(0, 1, ni) ** 2
    x[-no:] *= np.cos(np.linspace(0, np.pi / 2, no)) ** 2
    return x - x.mean() * 0
def rate(x, r):
    # play r times faster (pitch up by r)
    if abs(r - 1) < 1e-4: return x
    fr = Fraction(r).limit_denominator(400)
    return signal.resample_poly(x, fr.denominator, fr.numerator)
def filt(x, kind, f, order=2):
    sos = signal.butter(order, f, kind, fs=SR, output="sos"); return signal.sosfilt(sos, x)
def shelf(x, f, db, high=True):
    # simple shelf: blend a filtered copy
    y = filt(x, "highpass" if high else "lowpass", f, 1); g = 10 ** (db / 20) - 1
    return x + g * y
def peak(x, f, db, q=1.0):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(b, a, x)
def fadeout(x, sec):
    n = min(len(x), int(sec * SR)); x = x.copy(); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return x
def db(v): return 20 * np.log10(max(v, 1e-12))
def g(dbv): return 10 ** (dbv / 20)

class Mix:
    def __init__(s, sec): s.L = np.zeros(int(sec * SR)); s.R = np.zeros(int(sec * SR))
    def add(s, x, t, gain_db=0.0, pan=0.0):
        i = int(t * SR); n = min(len(x), len(s.L) - i)
        if n <= 0: return s
        a = g(gain_db); pl, pr = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2), np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
        s.L[i:i + n] += x[:n] * a * pl; s.R[i:i + n] += x[:n] * a * pr; return s
    def st(s): return np.stack([s.L, s.R], 1)

_IR = {}
def ir(decay, bright):
    k = (decay, bright)
    if k in _IR: return _IR[k]
    n = int(decay * 1.6 * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        r = np.random.default_rng(11 + ch).standard_normal(n) * np.exp(-6.9 * t / decay)
        # high frequencies die faster
        lo = filt(r, "lowpass", bright, 1); r = lo * 0.7 + (r - lo) * np.exp(-6.9 * t / (decay * 0.35)) * 0.3
        pre = int(0.011 * SR); r = np.concatenate([np.zeros(pre), r]); out.append(r / np.sqrt((r ** 2).sum()))
    _IR[k] = out; return out
def verb(st, wet_db=-16, decay=0.9, bright=6000):
    L, R = ir(decay, bright); n = len(st) + len(L) - 1
    wl = signal.fftconvolve(st[:, 0], L)[:n]; wr = signal.fftconvolve(st[:, 1], R)[:n]
    dry = np.vstack([st, np.zeros((n - len(st), 2))])
    return dry + g(wet_db) * np.stack([wl, wr], 1) * 3
def trim_tail(st, thr_db=-62):
    a = np.abs(st).max(1); pk = a.max(); idx = np.where(a > pk * g(thr_db))[0]
    end = min(len(st), idx[-1] + int(0.05 * SR)) if len(idx) else len(st)
    st = st[:end].copy(); n = min(end, int(0.08 * SR)); st[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None] ** 2; return st
def loud(st, win=0.3):
    m = (st ** 2).mean(1); k = int(win * SR); c = np.convolve(m, np.ones(k) / k, "same"); return db(np.sqrt(c.max()))
def comp(x, thr_db=-20, ratio=3.0, att=0.002, rel=0.08):
    # a feed-forward compressor on the louder channel's envelope
    a = np.abs(x).max(1) if x.ndim > 1 else np.abs(x)
    ka, kr = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)); env = np.empty_like(a); e = 0.0
    for i, v in enumerate(a):
        e = ka * e + (1 - ka) * v if v > e else kr * e + (1 - kr) * v; env[i] = e
    t = g(thr_db); gain = np.where(env > t, (env / t) ** (1 / ratio - 1), 1.0)
    return x * (gain[:, None] if x.ndim > 1 else gain)
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
def limit(x, thr_db, look=0.003):
    # look-ahead peak limiter: a smooth gain that is already down when a peak arrives
    a = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); W = max(3, int(look * SR))
    gr = np.minimum(1.0, g(thr_db) / np.maximum(maximum_filter1d(a, W), 1e-12))
    gr = uniform_filter1d(minimum_filter1d(gr, 2 * W), 2 * W)
    return x * (gr[:, None] if x.ndim > 1 else gr)
def finish(name, st, target, ceiling=-1.0, peak_db=None, win=0.3, tame=None):
    st = st - st.mean(0)
    st = filt(st.T, "highpass", 60, 2).T
    st = st * g(target - loud(st, win))
    if tame:
        # tame sharp transients (a coin's first strike, a music box's mechanism) so the body can be heard at the same level as the rest
        for _ in range(2):
            pk = db(np.abs(st).max()); st = limit(st, pk - tame[0] / 2); st = st * g(target - loud(st, win))
    # never push a transient into the limiter by more than a dB or so
    over = db(np.abs(st).max()) - (ceiling + 1.5)
    if over > 0: st = st * g(-over); LIM[name] = round(over, 1)
    if peak_db is not None: st = st * g(peak_db - db(np.abs(st).max()))
    # gentle soft limiter above the ceiling
    c = g(ceiling); a = np.abs(st); over = a > c * 0.8
    st[over] = np.sign(st[over]) * (c * 0.8 + (c * 0.2) * np.tanh((a[over] - c * 0.8) / (c * 0.2)))
    st = trim_tail(st)
    write_mp3(name, st)
    INFO[name] = dict(dur=round(len(st) / SR, 2), loud=round(loud(st), 1), peak=round(db(np.abs(st).max()), 1))
INFO = {}; LIM = {}

# ---------- instruments ----------
# music box notes (BigSoundBank 1866-1874), measured pitch and onset
MB = [("1866", 467.0, 0.104), ("1867", 523.9, 0.072), ("1869", 620.5, 0.049), ("1870", 694.3, 0.049), ("1871", 788.6, 0.044), ("1874", 1053.4, 0.081)]
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def mbox(m, ring=0.9):
    f = hz(m); best = min(MB, key=lambda s: abs(np.log2(f / s[1]) - 0.15))  # prefer shifting up a little
    sid, f0, on = best; x = clip(B(sid), on - 0.004, on + ring * (f / f0) + 0.05, fi=0.001, fo=ring * 0.55)
    x = rate(x, f / f0); x = filt(x, "highpass", 180)
    return x / np.abs(x).max()
# metallophone C7, G7, E7 (BigSoundBank 3067) and G7 (1399)
MET = {96: (B("3067"), 0.055, 0.40, 2090.0), 103: (B("1399"), 0.064, 1.6, 3130.0), 100: (B("3067"), 0.71, 1.9, 2637.0)}
def met(m, ring=1.0):
    f = hz(m); src, on, mx, f0 = min(MET.values(), key=lambda v: abs(np.log2(f / v[3])))
    x = clip(src, on - 0.003, on + min(mx, ring * (f / f0)) + 0.02, fi=0.0008, fo=min(mx, ring) * 0.6)
    x = rate(x, f / f0); return x / np.abs(x).max()
# single coin hits (BigSoundBank 0193: 13 coins dropped one by one; the first impact of each)
# (onset, time to its first bounce): each clip is the clean first strike and ring, cut just before the bounce
COINS = [(0.162, 0.123), (1.98, 0.106), (5.595, 0.144), (7.38, 0.129), (12.113, 0.154), (16.403, 0.163), (20.646, 0.139), (22.876, 0.123), (18.622, 0.104)]
def coin(i, length=None, r=1.0):
    on, gap = COINS[i % len(COINS)]; x = clip(B("0193"), on - 0.004, on + gap - 0.006, fi=0.0006, fo=0.03)
    x = rate(x, r); x = filt(x, "highpass", 500); x = peak(x, 5000, 2.5, 0.8); return x / np.abs(x).max()
def chimes(a=0.08, b=1.4, src="2079", fo=0.6):
    x = clip(B(src), a, b, fi=0.01, fo=fo); x = filt(x, "lowpass", 10500, 2); x = filt(x, "highpass", 1500); return x / np.abs(x).max()
def gliss(i=0, length=1.6):
    on = [0.17, 4.96, 10.32, 15.15][i]; x = clip(B("0920"), on - 0.02, on + length, fi=0.004, fo=length * 0.55)
    x = filt(x, "highpass", 250); return x / np.abs(x).max()
def jingle(n=5, length=0.22):
    x = clip(f"{FA}/coins-shake-0{n}.wav", 0.0, length, fi=0.002, fo=0.08); x = filt(x, "lowpass", 12000, 4)
    return x / np.abs(x).max()

# ---------- the sounds ----------
def coins():
    picks = [0, 1, 2, 3, 4, 5, 6, 7]
    for k, i in enumerate(picks):
        m = Mix(0.6).add(coin(i, 0.3, 1.0 + 0.03 * (k % 4)), 0.0, 0, (k % 3 - 1) * 0.25)
        finish(f"coin{k + 1}", verb(m.st(), -20, 0.5, 7000), -22, win=0.05, tame=(8, 4))
def coin_land():
    m = Mix(1.6)
    for k, (i, t) in enumerate([(4, 0.0), (6, 0.028), (8, 0.05), (2, 0.08), (5, 0.115)]):
        m.add(coin(i, 0.35, 1.0 + 0.04 * k), t, -4 - k, (k - 2) * 0.3)
    m.add(jingle(5, 0.2), 0.0, -12, 0.2)
    m.add(met(103, 1.2), 0.05, -9, 0.1); m.add(met(108, 0.9), 0.13, -12, -0.1)  # G7 then C8 ding-ding
    finish("coinLand", verb(m.st(), -16, 0.8, 7000), -18)
def arp(m, notes, t0, step, gain=-6, ring=0.9, inst=None, spread=0.5):
    inst = inst or mbox
    for k, n in enumerate(notes):
        m.add(inst(n, ring), t0 + k * step, gain, (k / max(1, len(notes) - 1) - 0.5) * spread)
def reward(level):
    if level == 1:
        m = Mix(1.6); arp(m, [79, 84, 88], 0.0, 0.075, -6, 0.8)
        m.add(met(103, 0.8), 0.15, -18, 0.2); finish("reward1", verb(m.st(), -14, 1.0), -19)
    elif level == 2:
        m = Mix(2.2); arp(m, [72, 76, 79, 84], 0.0, 0.08, -6, 0.9)
        for n in [72, 76, 79]: m.add(mbox(n, 1.1), 0.36, -12, 0)
        m.add(met(100, 1.2), 0.3, -14, 0.25); m.add(chimes(0.1, 1.2), 0.3, -22, 0.4); finish("reward2", verb(m.st(), -13, 1.2), -17)
    else:
        m = Mix(3.0); m.add(gliss(0, 1.4), 0.0, -9, -0.2)
        arp(m, [72, 76, 79, 84, 88], 0.08, 0.07, -6, 0.9)
        for n in [72, 76, 79, 84]: m.add(mbox(n, 1.5), 0.45, -11, 0)
        m.add(met(96, 0.4), 0.42, -14, -0.3); m.add(met(100, 1.6), 0.47, -14, 0.3); m.add(met(103, 1.6), 0.52, -15, 0)
        m.add(chimes(0.1, 1.8), 0.4, -17, 0.5); m.add(jingle(3, 0.3), 0.42, -18, -0.4)
        finish("reward3", verb(m.st(), -12, 1.4), -15.5)
RARE = ["common", "uncommon", "rare", "exotic", "legendary"]
def chest(r):
    m = Mix(3.4)
    # two brass latches snapping open (BigSoundBank 0802, a suitcase's catches), close together
    a = clip(B("0802"), 3.165, 3.34, fi=0.001, fo=0.06); a = filt(a, "highpass", 250)
    b = clip(B("0802"), 3.695, 3.87, fi=0.001, fo=0.07); b = filt(b, "highpass", 250)
    m.add(a / np.abs(a).max(), 0.0, -5, -0.25).add(b / np.abs(b).max(), 0.11, -4, 0.25)
    # the heavy lid lifting (the same case's lid, quickened)
    lid = clip(B("0802"), 5.05, 5.85, fi=0.04, fo=0.2); lid = rate(lid, 1.35); lid = filt(lid, "highpass", 180); lid = filt(lid, "lowpass", 9000)
    m.add(lid / np.abs(lid).max(), 0.2, -11, 0)
    # light swelling up out of the chest: wind chimes played backwards, rising into the burst
    t = 0.62
    sw = chimes(0.1, 1.0, "2086", fo=0.02)[::-1].copy()[-int((0.4 + r * 0.04) * SR):]; n = len(sw); sw *= np.linspace(0, 1, n) ** 2
    m.add(sw / np.abs(sw).max(), t - n / SR, -15 + r, 0.2)
    # the treasure: a bell chord, coins spilling out and a shimmer, all growing with rarity
    m.add(met(96, 0.4), t, -10, -0.3); m.add(met(100, 1.0 + r * 0.25), t + 0.01, -10, 0.3)
    if r >= 1: m.add(met(103, 1.0 + r * 0.25), t + 0.02, -12, 0)
    m.add(jingle(5, 0.2 + r * 0.05), t + 0.02, -13 + r, -0.3)
    for k in range(2 + r * 2): m.add(coin(k * 2 + 1, None, 1.0 + 0.03 * (k % 4)), t + 0.05 + k * 0.055, -12 - k * 0.6, (k % 3 - 1) * 0.4)
    m.add(chimes(0.1, 0.9 + r * 0.3), t + 0.04, -20 + r * 1.5, 0.4)
    if r >= 2:
        for nt in [84, 88, 91]: m.add(mbox(nt, 1.2 + r * 0.2), t + 0.05, -13, 0)
    if r >= 3: m.add(gliss(1 if r == 3 else 2, 1.3 + (r - 3) * 0.3), t + 0.08, -12 + (r - 3) * 2, -0.3)
    if r == 4:
        for nt in [72, 79, 84]: m.add(mbox(nt, 1.8), t + 0.4, -12, 0)
        m.add(chimes(0.1, 2.2, "2087"), t + 0.35, -17, -0.4)
    finish(f"chest-{RARE[r]}", verb(m.st(), -14 + r * 0.6, 1.0 + r * 0.15), -17 + r * 0.6)
def reveal(tier):
    m = Mix(3.2); m.add(gliss(3, 1.4 + tier * 0.2), 0.0, -8, -0.2)
    m.add(chimes(0.1, 1.2 + tier * 0.4), 0.15, -18 + tier, 0.4)
    if tier == 0: arp(m, [84, 88, 91], 0.38, 0.07, -9, 1.0)
    if tier == 1: arp(m, [79, 84, 88, 91], 0.36, 0.065, -8, 1.1); m.add(met(100, 1.4), 0.6, -14, 0.3)
    if tier == 2:
        arp(m, [77, 81, 84, 89, 93], 0.34, 0.06, -8, 1.2)
        for n in [77, 81, 84, 89]: m.add(mbox(n, 1.6), 0.66, -12, 0)
        m.add(met(96, 0.4), 0.62, -14, -0.3); m.add(met(100, 1.8), 0.67, -14, 0.3)
    finish(f"reveal{tier + 1}", verb(m.st(), -12, 1.3 + tier * 0.15), -16 + tier * 0.5)
def buy():
    m = Mix(2.2)
    # coins poured into a pouch (OpenGameArt "Sack of Gold", CC0), then the shop's counter bell
    s = clip(f"{D}/dl/sack-of-gold/gold_sack.wav", 0.88, 1.46, fi=0.01, fo=0.15); s = filt(s, "lowpass", 12000, 4)
    m.add(s / np.abs(s).max(), 0.0, -6, -0.15)
    for k, i in enumerate([2, 6, 8]): m.add(coin(i, 0.3, 1.05 + 0.03 * k), 0.02 + k * 0.06, -11, (k - 1) * 0.3)
    cb = clip(B("2531"), 0.145, 1.5, fi=0.0008, fo=0.8); cb = filt(cb, "highpass", 400)
    m.add(cb / np.abs(cb).max(), 0.46, -6, 0.1)
    arp(m, [83, 88, 91], 0.56, 0.06, -15, 0.8, spread=0.6)
    finish("buy", verb(m.st(), -15, 1.0), -17)
def present():
    m = Mix(2.0)
    sb = clip(B("0585"), 0.18, 1.25, fi=0.02, fo=0.35); sb = filt(sb, "highpass", 900); sb = filt(sb, "lowpass", 12000)
    m.add(sb / np.abs(sb).max(), 0.0, -6, 0)
    arp(m, [91, 96], 0.12, 0.09, -17, 0.8, inst=met, spread=0.4)
    finish("present", verb(m.st(), -15, 0.9), -19)
def unwrap():
    m = Mix(2.8)
    cr = clip(B("3533"), 7.10, 7.62, fi=0.01, fo=0.12); cr = filt(cr, "highpass", 500)
    m.add(cr / np.abs(cr).max(), 0.0, -9, -0.25)
    rp = clip(B("0018"), 0.05, 0.84, fi=0.01, fo=0.03); rp = rate(rp, 1.4); rp = filt(rp, "highpass", 400)
    m.add(rp / np.abs(rp).max(), 0.22, -5, 0.2)
    rp2 = clip(B("3239"), 0.18, 0.72, fi=0.01, fo=0.05); rp2 = rate(rp2, 1.5); rp2 = filt(rp2, "highpass", 400)
    m.add(rp2 / np.abs(rp2).max(), 0.5, -9, -0.3)
    # ta-da
    arp(m, [79, 84, 88], 0.86, 0.065, -7, 1.0)
    for n in [79, 84, 88, 91]: m.add(mbox(n, 1.3), 1.06, -12, 0)
    m.add(met(100, 1.4), 1.04, -15, 0.3); m.add(chimes(0.1, 1.4), 0.95, -19, 0.4)
    finish("unwrap", verb(m.st(), -14, 1.2), -16.5)
def streak():
    m = Mix(3.4)
    bowl = clip(B("2553"), 0.0, 3.0, fi=0.01, fo=1.4); bowl = filt(bowl, "highpass", 120)
    m.add(bowl / np.abs(bowl).max(), 0.0, -14, 0)
    arp(m, [65, 69, 72, 77], 0.05, 0.12, -6, 1.2, spread=0.6)
    for n in [65, 69, 72, 77]: m.add(mbox(n, 1.8), 0.55, -13, 0)
    m.add(chimes(0.1, 1.6, "2087"), 0.5, -20, 0.3)
    finish("streak", verb(m.st(), -12, 1.5), -17)
# mbira (kalimba) notes (BigSoundBank 2286, 2287, 2289): measured pitch and onset
MBIRA = [("2285", 346.3, 0.119), ("2286", 520.4, 0.041), ("2287", 692.6, 0.122), ("2289", 1038.9, 0.128)]
def mbira(m, ring=0.6):
    f = hz(m); sid, f0, on = min(MBIRA, key=lambda s: abs(np.log2(f / s[1]) - 0.1))
    x = clip(B(sid), on - 0.004, on + ring * (f / f0) + 0.03, fi=0.0008, fo=ring * 0.5)
    x = rate(x, f / f0); x = filt(x, "highpass", 200); return x / np.abs(x).max()
def correct():
    # a quiz question right: two quick rising kalimba plucks (C6, G6) with a faint bell on top; short and soft, as it's heard often
    m = Mix(1.2); m.add(mbira(84, 0.5), 0.0, -3, -0.15); m.add(mbira(91, 0.6), 0.075, -2, 0.15); m.add(met(103, 0.6), 0.08, -21, 0)
    finish("correct", verb(m.st(), -17, 0.7), -22)
def wrong():
    # a quiz, Learn or Match answer wrong: two low, muted kalimba notes stepping down (A4 to F4); quieter and duller than "correct",
    # so a miss is noticed, never scolded
    a = filt(mbira(69, 0.28), "lowpass", 2400, 2); b = filt(mbira(65, 0.38), "lowpass", 2000, 2)
    m = Mix(0.9); m.add(a / np.abs(a).max(), 0.0, -3, -0.1); m.add(b / np.abs(b).max(), 0.085, -2, 0.1)
    finish("wrong", verb(m.st(), -20, 0.5, 4000), -27)
def ready():
    m = Mix(1.8); m.add(mbox(79, 1.0), 0.0, -4, -0.2); m.add(mbox(84, 1.2), 0.12, -4, 0.2)
    m.add(met(103, 0.9), 0.13, -20, 0)
    finish("ready", verb(m.st(), -14, 1.1), -22)

# ---------- focus timer alarms ----------
def xfade(a, b, sec=0.06):
    n = int(sec * SR); w = np.linspace(0, 1, n)
    return np.concatenate([a[:-n], a[-n:] * (1 - w) + b[:n] * w, b[n:]])
def alarms():
    # Chime: a two-tone house chime, ding-dong (BigSoundBank 2881)
    x = clip(B("2881"), 0.06, 2.9, fi=0.003, fo=1.2); x = filt(x, "highpass", 150)
    finish("alarm-chime", verb(Mix(3.2).add(x / np.abs(x).max(), 0).st(), -18, 1.0), -15)
    # School bell: an industrial school/theatre bell (1923): a ring, then its natural ring-out
    a = clip(B("1923"), 0.0, 1.6, fi=0.003, fo=0.001); b = clip(B("1923"), 2.50, 3.6, fi=0.001, fo=0.5)
    x = xfade(a, b); x = filt(x, "highpass", 200); x = peak(x, 9000, -3, 0.7)
    finish("alarm-bell", Mix(3).add(x / np.abs(x).max(), 0).st(), -16)
    # Alarm clock: a mechanical wind-up alarm clock (2811)
    a = clip(B("2811"), 0.0, 1.1, fi=0.003, fo=0.001); b = clip(B("2811"), 1.68, 2.6, fi=0.001, fo=0.5)
    x = xfade(a, b); x = filt(x, "highpass", 200); x = peak(x, 10000, -3, 0.7)
    finish("alarm-clock", Mix(2.4).add(x / np.abs(x).max(), 0).st(), -16)
    # Gentle rise: music box notes climbing over a singing bowl
    m = Mix(4.2); bowl = clip(B("2553"), 0.0, 3.6, fi=0.02, fo=1.8); m.add(filt(bowl, "highpass", 120) / np.abs(bowl).max(), 0.0, -13, 0)
    arp(m, [72, 76, 79, 84, 88], 0.1, 0.24, -6, 1.4, spread=0.7)
    for n in [72, 76, 79, 84]: m.add(mbox(n, 1.8), 1.35, -13, 0)
    finish("alarm-gentle", verb(m.st(), -12, 1.6), -16)
    # Singing bowl (2554)
    x = clip(B("2554"), 0.0, 4.2, fi=0.005, fo=1.8); x = filt(x, "highpass", 100)
    finish("alarm-bowl", verb(Mix(4.6).add(x / np.abs(x).max(), 0).st(), -16, 1.4), -15)
    # Wind chimes (2687)
    x = clip(B("2687"), 5.10, 8.9, fi=0.02, fo=1.4); x = filt(x, "highpass", 300)
    finish("alarm-windchimes", verb(Mix(4.2).add(x / np.abs(x).max(), 0).st(), -18, 1.2), -16)
    # Music box: "Le Temps des cerises" (1866, public domain), from a small music box mechanism (0195)
    x = clip(B("0195"), 0.0, 4.6, fi=0.01, fo=1.2); x = filt(x, "highpass", 200)
    finish("alarm-musicbox", verb(Mix(5).add(x / np.abs(x).max(), 0).st(), -16, 1.2), -17, tame=(14, 4))

if __name__ == "__main__":
    fetch_sources()
    only = sys.argv[1:]
    jobs = {"coins": coins, "coinLand": coin_land, "reward": lambda: [reward(i) for i in (1, 2, 3)],
            "chest": lambda: [chest(r) for r in range(5)], "reveal": lambda: [reveal(t) for t in range(3)], "buy": buy,
            "present": present, "unwrap": unwrap, "streak": streak, "ready": ready, "correct": correct, "wrong": wrong, "alarms": alarms}
    for k, f in jobs.items():
        if not only or k in only: f()
    for k, v in INFO.items(): print(f"{k:18} {v}  {'(turned down %s dB to keep its peak)' % LIM[k] if k in LIM else ''}")
