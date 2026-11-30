#!/usr/bin/env python3
"""Builds the task-completion sounds for every theme (sounds/theme/<id>.mp3) and the fireworks and confetti sounds of the plain
themes (sounds/fw-launch1-2, fw-pop1-3, confetti), from public-domain (CC0) recordings plus a few instruments made here.

    python3 tools/make-theme-sounds.py              (all of them)
    python3 tools/make-theme-sounds.py ocean neon   (some; "fireworks" builds the plain themes' sounds)

It shares tools/make-sounds.py's building blocks (download, cut, tune, EQ, room, levels) and its sources, plus the recordings
listed in BSB_IDS below and Kenney's RPG Audio pack (OpenGameArt, CC0). sounds/CREDITS.md says which recording went where.
Each sound follows its theme's animation: the moment of the burst or the first fall at 0 s, a short tune in the theme's own
instrument right after, all inside about 2.5 s and kept quieter than the rewards, because it plays every time a task is done.
"""
import os, sys, zlib, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("make_sounds", os.path.join(HERE, "make-sounds.py")); ms = importlib.util.module_from_spec(_s); _s.loader.exec_module(ms)
from types import SimpleNamespace
SR, B, FA, D = ms.SR, ms.B, ms.FA, ms.D
load, clip, rate, filt, peak, Mix, verb, finish, mbox, met, mbira, chimes, gliss, jingle, coin, hz, onsets, fadeout = (ms.load, ms.clip, ms.rate, ms.filt,
    ms.peak, ms.Mix, ms.verb, ms.finish, ms.mbox, ms.met, ms.mbira, ms.chimes, ms.gliss, ms.jingle, ms.coin, ms.hz, ms.onsets, ms.fadeout)
KEN = f"{D}/dl/50-rpg/RPGsounds_Kenney_x/OGG"
ms.BSB_IDS += ["0831", "1278", "1279", "1137", "1138", "1139", "1140", "0550", "0919", "0413", "1482", "1588", "1731", "0145", "1000", "0137", "1447",
    "2573", "1670", "0100", "2857", "0227", "3011", "0541", "3236", "2527", "2528", "2529", "0794", "3589", "0243", "0456", "2268", "0648", "1335", "1325",
    "2394", "2965", "3459", "1825", "1529", "1384", "0230", "0116", "0659", "0595", "1631", "0292", "1017", "1022", "0740", "0371", "0150", "0183", "1124",
    "1074", "1687", "2697", "1799", "1800", "1797", "0811", "2261", "2262", "2304", "2333", "2338", "0340", "0470", "1110", "1225", "2088", "2089", "2090",
    "0997", "0999", "2135", "0149", "1328", "1336"]
ms.OGA["50-rpg"] = "https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip"
os.makedirs(os.path.join(ms.SOUNDS, "theme"), exist_ok=True)
nrm = lambda x: x / max(1e-9, np.abs(x).max())
rng = np.random.default_rng(7)

# ---------- cutting recordings ----------
def hit(src, n=0, length=0.5, fo=0.08, hp=None, lp=None, r=1.0, thr=-24, gap=0.06, at=None, pre=0.004):
    """The n-th strike in a recording (found by its onset), or the one at `at` seconds, cut to `length`."""
    f = src if "/" in src else B(src)
    t = at if at is not None else onsets(load(f), thr, gap)[n]
    x = clip(f, max(0, t - pre), t + length, fi=0.0008, fo=min(fo, length * 0.5))
    if r != 1: x = rate(x, r)
    if hp: x = filt(x, "highpass", hp)
    if lp: x = filt(x, "lowpass", lp)
    return nrm(x)
def seg(src, a, b, fi=0.04, fo=0.3, hp=None, lp=None, r=1.0):
    """A stretch of a longer recording (an ambience, a rustle), faded in and out."""
    f = src if "/" in src else B(src)
    x = clip(f, a, b, fi=fi, fo=fo); lv = ms.db(np.sqrt((x ** 2).mean())) - ms.db(np.abs(load(f)).max())
    if lv < -40: print(f"  quiet stretch: {os.path.basename(f)} {a}-{b}s is {lv:.0f} dB under the recording's peak")
    if r != 1: x = rate(x, r)
    if hp: x = filt(x, "highpass", hp)
    if lp: x = filt(x, "lowpass", lp)
    return nrm(x)
def ken(name, **k): return hit(f"{KEN}/{name}.ogg", **k)
def acc(name, **k): return hit(f"{FA}/{name}.wav", **k)

# ---------- instruments made here ----------
def _t(d): return np.arange(int(d * SR)) / SR
def _env(n, a=0.004, dec=2.0):
    t = np.arange(n) / SR; e = np.exp(-t * dec); k = max(1, int(a * SR)); e[:k] *= np.linspace(0, 1, k); return e
def additive(f, dur, partials, dec=3.0, a=0.003, vib=0.0):
    t = _t(dur); x = np.zeros_like(t)
    ph = 2 * np.pi * f * t + (vib * np.sin(2 * np.pi * 5.5 * t) * (t > 0.15) if vib else 0)
    for k, amp, dk in partials:
        if f * k < 15000: x += amp * np.sin(ph * k) * np.exp(-t * dec * dk)
    k = max(1, int(a * SR)); x[:k] *= np.linspace(0, 1, k); return nrm(fadeout(x, 0.03))
def marimba(m, dur=0.9):
    # a wooden bar: fundamental, the 4th and 10th partials that die quickly, and a soft mallet knock
    f = hz(m); x = additive(f, dur, [(1, 1, 1), (3.98, 0.35, 3.5), (9.9, 0.08, 7)], dec=4.5, a=0.0015)
    n = int(0.006 * SR); x[:n] += rng.standard_normal(n) * np.linspace(0.25, 0, n); return nrm(x)
def chip(m, dur=0.12, duty=0.25, slide=0.0, dec=2.5):
    # an 8-bit pulse wave, band-limited (built from its harmonics), with a short decay
    f = hz(m); t = _t(dur); fr = f * (1 + slide * t / dur); ph = 2 * np.pi * np.cumsum(fr) / SR; x = np.zeros_like(t)
    for k in range(1, 40):
        if f * k > 12000: break
        x += np.sin(np.pi * k * duty) / k * np.cos(ph * k)
    x *= np.exp(-t * dec); n = int(0.003 * SR); x[:n] *= np.linspace(0, 1, n); return nrm(fadeout(x, 0.02))
def tri(m, dur=0.2):
    f = hz(m); t = _t(dur); x = np.zeros_like(t)
    for k in range(1, 20, 2): x += ((-1) ** ((k - 1) // 2)) / k ** 2 * np.sin(2 * np.pi * f * k * t)
    return nrm(fadeout(x * np.exp(-t * 3), 0.03))
def pluck(m, dur=0.7, bright=6.0, dec=3.5, detune=0.0):
    # a synth pluck: a sawtooth whose top harmonics die first, like a filter closing
    f = hz(m); t = _t(dur); x = np.zeros_like(t)
    for d in ([0] if not detune else [-detune, detune]):
        ff = f * 2 ** (d / 1200)
        for k in range(1, 60):
            if ff * k > 14000: break
            x += (1 / k) * np.sin(2 * np.pi * ff * k * t + k) * np.exp(-t * (dec + bright * k / 6))
    n = int(0.002 * SR); x[:n] *= np.linspace(0, 1, n); return nrm(fadeout(x, 0.05))
def pad(notes, dur=2.2, a=0.5, bright=2500, detune=8):
    # soft detuned saws through a low-pass: a warm, slow chord
    t = _t(dur); x = np.zeros_like(t)
    for m in notes:
        f = hz(m)
        for d in (-detune, 0, detune):
            ff = f * 2 ** (d / 1200)
            for k in range(1, 30):
                if ff * k > 12000: break
                x += (1 / k) * np.sin(2 * np.pi * ff * k * t + rng.uniform(0, 6.3))
    x = filt(x, "lowpass", bright, 2); e = np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) * 1.2)
    return nrm(fadeout(x * e, dur * 0.4))
def fmbell(m, dur=1.6, ratio=3.5, index=2.5, dec=2.2):
    f = hz(m); t = _t(dur); I = index * np.exp(-t * 4)
    x = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * ratio * t)) * np.exp(-t * dec)
    n = int(0.002 * SR); x[:n] *= np.linspace(0, 1, n); return nrm(fadeout(x, 0.1))
def rhodes(m, dur=1.4): return nrm(fmbell(m, dur, 1.0, 1.3, 2.4) + 0.25 * fmbell(m, dur, 14.0, 0.6, 9))
def bubble(f0=600, dur=0.09, rise=1.6):
    # a bubble: a sine whose pitch rises quickly as it closes, gone in a few hundredths of a second
    t = _t(dur); fr = f0 * (1 + rise * (t / dur) ** 1.5); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 28)
    n = int(0.002 * SR); x[:n] *= np.linspace(0, 1, n); return nrm(x)
def whoosh(dur=0.6, f0=500, f1=3000, q=1.6, peak_at=0.5):
    # filtered noise whose band moves from f0 to f1, swelling to `peak_at` of its length
    n = int(dur * SR); t = np.linspace(0, 1, n); wn = rng.standard_normal(n); out = np.zeros(n)
    bands = np.geomspace(150, 12000, 18); c = f0 * (f1 / f0) ** t
    for b in bands:
        y = filt(wn, "bandpass", [b / 1.25, b * 1.25], 1); w = np.exp(-(np.log2(b / c) ** 2) * q); out += y * w
    e = np.where(t < peak_at, (t / peak_at) ** 2, ((1 - t) / (1 - peak_at)) ** 1.5); return nrm(out * e)
def puff(dur=0.35, lp=1800):
    # a soft burst of air (a cloud of powder, a puff of steam)
    n = int(dur * SR); t = np.arange(n) / SR; x = filt(rng.standard_normal(n), "lowpass", lp, 2) * (1 - np.exp(-t * 200)) * np.exp(-t * 9); return nrm(x)
def whistle(m, dur=0.25, breath=0.12):
    # a tin whistle: a nearly pure tone with a little breath and vibrato
    f = hz(m); t = _t(dur); x = np.sin(2 * np.pi * f * t + 0.004 * f / 5.5 * np.sin(2 * np.pi * 5.5 * t)) + 0.08 * np.sin(4 * np.pi * f * t)
    x += breath * filt(rng.standard_normal(len(t)), "bandpass", [f * 0.8, f * 3], 1)
    e = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.06); return nrm(x * e)
def sanza(m, ring=1.2):
    # the sanza (a low, buzzy thumb piano, BigSoundBank 0470): the recorded note nearest in pitch, retuned
    N = [(52.56, 20.29), (54.74, 27.68), (56.76, 34.57), (59.9, 40.29), (62.15, 51.42), (64.99, 58.53), (66.95, 65.47), (69.37, 73.46), (72.21, 85.26), (79.84, 0.62), (81.57, 9.43)]
    mm, on = min(N, key=lambda s: abs(m - s[0])); x = clip(B("0470"), on - 0.005, on + ring + 0.05, fi=0.0008, fo=ring * 0.5)
    x = rate(x, 2 ** ((m - mm) / 12)); return nrm(filt(x, "highpass", 90))
def tremolo(inst, m, dur=0.6, step=0.055, ring=0.35, fall=10):
    # a mandolin or bouzouki tremolo: the same note picked fast, fading
    x = np.zeros(int((dur + ring + 0.1) * SR))
    for k in range(int(dur / step)):
        y = inst(m, ring) * ms.g(-k * fall / (dur / step)) * (0.8 if k % 2 else 1.0); i = int(k * step * SR); x[i:i + len(y)] += y[:len(x) - i]
    return nrm(x)

def arp(m, notes, t0, step, gain=-6, ring=0.9, inst=None, spread=0.5, accent=0.0):
    inst = inst or mbox
    for k, n in enumerate(notes):
        m.add(inst(n, ring), t0 + k * step, gain + (accent if k == len(notes) - 1 else 0), (k / max(1, len(notes) - 1) - 0.5) * spread)
def chord(m, notes, t, gain=-10, ring=1.4, inst=None, spread=0.4):
    inst = inst or mbox
    for k, n in enumerate(notes): m.add(inst(n, ring), t + k * 0.008, gain, (k / max(1, len(notes) - 1) - 0.5) * spread)
def scatter(m, make, times, gain=-10, spread=0.8, jit=1.5):
    for k, t in enumerate(times): m.add(make(k), t, gain - jit * rng.random(), (rng.random() - 0.5) * 2 * spread)
def sparkle(m, t0=0.0, n=6, lo=91, gain=-20, step=0.09):
    # a few high, quiet, random music-box glints, like the twinkling stars
    pent = [0, 2, 4, 7, 9]
    for k in range(n):
        note = lo + pent[int(rng.integers(0, 5))] + 12 * int(rng.integers(0, 2)); m.add(mbox(min(note, 100), 0.6), t0 + k * step + rng.uniform(0, 0.04), gain - rng.uniform(0, 4), rng.uniform(-0.8, 0.8))

TARGET = -21.0   # quieter than the rewards (-15 to -19): it plays every time a task is done
def out(name, m, wet=-14, decay=1.1, bright=6500, target=TARGET, tame=(8, 4)):
    finish(name, verb(m.st(), wet, decay, bright), target, tame=tame)

# ---------- the plain themes: fireworks (a check) and confetti (a drag) ----------
def fireworks():
    # a rocket going up: a soft rising whoosh with a faint whistle in it (made here)
    for k, (f0, f1, d) in enumerate([(700, 3200, 0.55), (550, 2600, 0.65)]):
        m = Mix(1.0); w = whoosh(d, f0, f1, 1.2, 0.75); m.add(w, 0.0, -2, 0)
        t = _t(d); wh = np.sin(2 * np.pi * np.cumsum(np.linspace(f0 * 1.6, f1 * 0.7, len(t))) / SR) * (t / d) ** 2 * np.minimum(1, (d - t) / 0.08)
        m.add(nrm(wh), 0.0, -22, 0); finish(f"fw-launch{k + 1}", m.st(), -30, win=0.1)
    # the bursts: real fireworks far off over a city (BigSoundBank 0831), each with the crackle of its sparks (a sparkler, 1279)
    # and one quiet glockenspiel note on top, so a show of them sounds like a little tune
    for k, (at, ln, note) in enumerate([(6.71, 0.85, 88), (8.87, 0.62, 91), (23.71, 1.15, 96)]):
        m = Mix(2.0); b = seg("0831", at - 0.01, at + ln, fi=0.001, fo=0.25, hp=70, lp=9000); m.add(b, 0.0, 0, 0)
        cr = seg("1279", 1.0 + k * 0.7, 1.6 + k * 0.7, fi=0.06, fo=0.25, hp=1500); m.add(cr, 0.06, -16, 0.3 * (k - 1))
        m.add(met(note, 1.2), 0.02, -15, 0.2 * (1 - k))
        finish(f"fw-pop{k + 1}", verb(m.st(), -14, 1.2, 6000), -23, win=0.1, tame=(10, 4))
    # confetti: a party popper (a champagne cork, 0648), the paper fluttering (1225) and a quick, bright run of notes
    m = Mix(2.0); m.add(hit("0648", lp=6000, length=0.3, hp=300), 0.0, -6, -0.2)
    m.add(seg("1225", 0.3, 1.25, fi=0.02, fo=0.4, hp=900), 0.03, -12, 0.25)
    arp(m, [79, 84, 88, 91], 0.06, 0.06, -7, 0.8); m.add(chimes(0.1, 1.0, "2087"), 0.1, -21, 0.4)
    finish("confetti", verb(m.st(), -14, 1.0), -21)

# ---------- one recipe per theme ----------
T = {}
def theme(fn): T[fn.__name__.rstrip("_")] = fn; return fn

@theme
def winter():
    # snow falling: a gentle shake of sleigh bells (1124) and music-box snowflakes drifting down
    m = Mix(3.0); m.add(seg("1124", 17.2, 18.3, fi=0.08, fo=0.5, hp=1200), 0.0, -12, -0.2)
    arp(m, [91, 88, 84, 79, 84], 0.05, 0.16, -8, 1.1, spread=0.8); m.add(chimes(0.1, 1.6, "2087"), 0.2, -20, 0.3); return m, dict(decay=1.6)
@theme
def xmas():
    # the garland lights up: sleigh bells (0585) with a bright bell chord and celesta-like notes
    m = Mix(3.0); m.add(seg("0585", 0.18, 1.3, fi=0.01, fo=0.4, hp=900), 0.0, -9, 0)
    arp(m, [72, 76, 79, 84, 88], 0.08, 0.075, -7, 1.0); m.add(met(100, 1.4), 0.42, -15, 0.3); m.add(met(96, 0.4), 0.42, -16, -0.3)
    m.add(chimes(0.1, 1.4), 0.3, -20, 0.4); return m, dict(decay=1.4)
@theme
def spring():
    # petals and butterflies: a robin's chirp (1670) and a rising kalimba run
    m = Mix(2.8); m.add(seg("1670", 0.42, 1.2, fi=0.01, fo=0.2, hp=1500), 0.0, -13, 0.4)
    arp(m, [74, 76, 79, 81, 86], 0.06, 0.08, -5, 0.6, inst=mbira, spread=0.7); m.add(chimes(0.1, 1.2, "2087"), 0.35, -21, -0.3); return m, {}
@theme
def summer():
    # water drops splash up and a beach ball bounces: a small splash (1529), two bounces (1825) and a bright kalimba
    m = Mix(2.6); m.add(hit("1529", length=0.7, hp=200), 0.0, -7, -0.2)
    b = hit("1825", length=0.35, hp=150); m.add(b, 0.34, -12, 0.3); m.add(b, 0.62, -17, 0.35)
    arp(m, [79, 83, 86, 91], 0.1, 0.07, -6, 0.6, inst=mbira); m.add(met(103, 1.0), 0.32, -17, 0); return m, {}
@theme
def autumn():
    # maple leaves falling: a rustle of dry leaves (0137), a breath of wind (0659) and a warm, falling kalimba
    m = Mix(2.8); m.add(seg("0137", 1.5, 2.5, fi=0.05, fo=0.35, hp=300), 0.0, -9, -0.3); m.add(seg("0659", 4.0, 6.0, fi=0.3, fo=0.8, hp=200), 0.0, -14, 0.3)
    arp(m, [79, 76, 74, 71, 67], 0.1, 0.12, -6, 0.8, inst=mbira, spread=0.6); return m, {}
@theme
def thanksgiving():
    # leaves and acorns: a rustle (0137), acorns bouncing (a little wood block, 2268) and a warm kalimba
    m = Mix(2.8); m.add(seg("0137", 54.3, 55.3, fi=0.04, fo=0.3, hp=300), 0.0, -11, -0.3)
    for k, (t, r) in enumerate([(0.22, 1.0), (0.42, 1.06), (0.56, 1.12), (0.64, 1.18)]): m.add(hit("2268", length=0.08, r=r), t, -10 - k * 2.5, 0.3)
    arp(m, [67, 72, 76, 79], 0.12, 0.1, -6, 0.9, inst=mbira); m.add(sanza(55, 1.2), 0.12, -14, 0); return m, {}
@theme
def canada():
    # maple leaves on the wind (0659, 0137) and a bright, open fanfare of bells
    m = Mix(2.8); m.add(seg("0659", 41.0, 43.0, fi=0.2, fo=0.8, hp=250), 0.0, -12, 0.2); m.add(seg("0137", 1.5, 2.4, fi=0.05, fo=0.3, hp=300), 0.05, -13, -0.3)
    arp(m, [72, 79, 84, 88], 0.06, 0.1, -6, 1.0, inst=met, spread=0.6); m.add(mbox(91, 1.2), 0.4, -14, 0); return m, dict(decay=1.4)
@theme
def ocean():
    # bubbles rise and a wave washes in: the swash of a small wave (1447), bubbles (made here) and airy music-box notes
    m = Mix(3.0); m.add(seg("1447", 0.45, 2.6, fi=0.25, fo=0.9, hp=150), 0.0, -9, 0)
    scatter(m, lambda k: bubble(500 + 90 * k, 0.08, 1.4), [0.05, 0.13, 0.2, 0.3, 0.38, 0.5], -12)
    arp(m, [84, 88, 91, 96], 0.18, 0.12, -8, 1.0, spread=0.7); return m, dict(decay=1.5)
@theme
def sakura():
    # cherry petals drifting: a soft breeze (0595) and a koto-like line in the Japanese "in" scale, with glass chimes
    m = Mix(3.0); m.add(seg("0595", 2.0, 4.0, fi=0.3, fo=0.9, hp=300), 0.0, -15, 0)
    arp(m, [88, 84, 83, 81, 76], 0.04, 0.13, -6, 0.9, inst=mbira, spread=0.8); m.add(chimes(0.1, 1.4, "2088"), 0.3, -20, 0.3); return m, dict(decay=1.6)
@theme
def japan():
    # a glass wind bell (furin, 2090) and a koto-like phrase over a soft breeze
    m = Mix(3.0); m.add(seg("2090", 0.2, 1.9, fi=0.01, fo=0.7, hp=1200), 0.0, -12, 0.3); m.add(seg("0595", 11.0, 13.0, fi=0.3, fo=0.9, hp=300), 0.0, -17, 0)
    arp(m, [76, 77, 81, 83, 88], 0.12, 0.11, -6, 0.9, inst=mbira, spread=0.6); return m, dict(decay=1.6)
@theme
def forest():
    # leaves falling and fireflies in sunbeams: birdsong (1670), a rustle (0137) and an open kalimba chord
    m = Mix(3.0); m.add(seg("1670", 1.4, 2.3, fi=0.01, fo=0.3, hp=1500), 0.1, -16, -0.4); m.add(seg("0137", 1.5, 2.4, fi=0.05, fo=0.3, hp=300), 0.0, -13, 0.3)
    arp(m, [67, 71, 74, 79, 83], 0.04, 0.09, -6, 0.9, inst=mbira, spread=0.6); m.add(met(103, 1.2), 0.45, -19, 0); return m, dict(decay=1.5)
@theme
def galaxy():
    # shooting stars and twinkles: a whoosh across the sky (1799), a shimmering synth chord and soft bell stars
    m = Mix(3.2); m.add(hit("1799", length=0.5, at=0.0, hp=300), 0.0, -10, -0.5)
    m.add(pad([72, 79, 86, 88], 2.6, 0.25, 3800), 0.05, -12, 0); arp(m, [84, 91, 96, 103], 0.2, 0.12, -10, 1.4, inst=fmbell, spread=0.8)
    sparkle(m, 0.4, 5, 96, -22); return m, dict(decay=2.2, wet=-12)
@theme
def arctic():
    # the aurora: glassy chimes (2089), a cold, slow pad and high bells
    m = Mix(3.2); m.add(seg("2089", 0.15, 2.2, fi=0.02, fo=0.8, hp=1500), 0.0, -12, 0.3)
    m.add(pad([76, 83, 88], 2.8, 0.5, 3000), 0.0, -13, 0); arp(m, [88, 95, 100], 0.25, 0.18, -11, 1.4, inst=met, spread=0.7); return m, dict(decay=2.0, wet=-12)
@theme
def lemonade():
    # lemons burst up and the glass fizzes: a can opening (0116), the fizz (0230), a glass clink (1325) and bubbles
    m = Mix(2.6); m.add(hit("0116", length=0.45, hp=300), 0.0, -9, -0.2); m.add(seg("0230", 0.0, 1.6, fi=0.05, fo=0.6, hp=1500), 0.05, -15, 0.3)
    m.add(hit("1325", length=0.5, r=0.9), 0.35, -11, 0.2); scatter(m, lambda k: bubble(800 + 120 * k, 0.07, 1.3), [0.12, 0.2, 0.27, 0.4, 0.5], -14)
    arp(m, [79, 84, 88], 0.42, 0.07, -8, 0.7, inst=mbira); return m, {}
@theme
def mint():
    # mint leaves and chocolate chips burst: a fresh sparkling-water hiss (0811) and an icy, bright run
    m = Mix(2.6); m.add(hit("0811", length=0.6, hp=800), 0.0, -12, 0); m.add(hit("1325", length=0.5, r=1.12), 0.2, -14, -0.3)
    arp(m, [84, 88, 91, 96], 0.06, 0.07, -7, 0.8, inst=mbira, spread=0.7); m.add(chimes(0.1, 1.2), 0.25, -21, 0.4); return m, {}
@theme
def lunarnewyear():
    # lanterns and blossoms: a soft gong (1482), a string of small firecrackers (0919) and a pentatonic run
    m = Mix(3.2); m.add(seg("1482", 0.08, 2.6, fi=0.002, fo=1.0, hp=100), 0.0, -12, 0); m.add(seg("0919", 0.46, 0.9, fi=0.001, fo=0.2, hp=400), 0.12, -17, 0.4)
    arp(m, [72, 74, 76, 79, 81, 84], 0.1, 0.065, -7, 0.8, spread=0.8); return m, dict(decay=1.4)
@theme
def cafe():
    # coffee beans burst up and the steam curls: beans shaken in a jar, a spoon on a cup (0340) and a soft electric-piano chord
    m = Mix(2.8); m.add(acc("bottle-coffee-shake-02", at=0.0, length=0.4, hp=300), 0.0, -9, -0.3); m.add(hit("0340", length=0.25, hp=500), 0.22, -11, 0.3)
    m.add(hit("0340", length=0.25, hp=500, r=1.06), 0.36, -15, 0.3)
    arp(m, [64, 67, 71, 74, 78], 0.3, 0.08, -9, 1.3, inst=rhodes, spread=0.6); return m, dict(decay=1.2)
@theme
def sunset():
    # glints on the water, shells and a gull: a wave (1447), a far gull (2573) and a warm kalimba chord
    m = Mix(3.0); m.add(seg("1447", 23.6, 25.6, fi=0.25, fo=0.9, hp=150), 0.0, -12, 0); m.add(seg("2573", 26.3, 27.3, fi=0.05, fo=0.4, hp=600), 0.2, -18, 0.5)
    arp(m, [72, 76, 79, 83, 88], 0.08, 0.11, -6, 0.9, inst=mbira, spread=0.6); return m, dict(decay=1.5)
@theme
def bokeh():
    # soft out-of-focus lights drifting up: a swelling, dreamy chord and slow bells
    m = Mix(3.2); sw = chimes(0.1, 1.2, "2086", fo=0.02)[::-1].copy(); m.add(sw[-int(0.5 * SR):], 0.0, -16, 0.3)
    m.add(pad([71, 76, 79, 83], 3.0, 0.35, 3200), 0.0, -11, 0); arp(m, [76, 83, 88, 91], 0.3, 0.2, -10, 1.4, inst=fmbell, spread=0.8); return m, dict(decay=2.2, wet=-11)
@theme
def neon():
    # the neon check mark flickers on: a tube buzzing into light, then a synthwave pluck run with an echo
    m = Mix(3.0); t = _t(0.35); hum = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.3 + rng.standard_normal(len(t)) * 0.2
    hum = filt(hum, "bandpass", [200, 4000], 2) * (np.sin(2 * np.pi * 9 * t) > -0.3) * np.exp(-t * 6); m.add(nrm(hum), 0.0, -18, 0)
    for k, n in enumerate([69, 76, 81, 84, 88]):
        p = pluck(n, 0.6, 4, 4, detune=9); m.add(p, 0.12 + k * 0.08, -8, (k - 2) * 0.2); m.add(p, 0.12 + k * 0.08 + 0.24, -18, -(k - 2) * 0.3)
    m.add(pad([57, 64, 69], 2.0, 0.08, 1400), 0.12, -15, 0); return m, dict(decay=1.4)
@theme
def candy():
    # candies burst out: a crinkly wrapper (3533), little pops (1074) and a bouncy glockenspiel
    m = Mix(2.6); m.add(seg("3533", 7.1, 7.5, fi=0.01, fo=0.12, hp=600), 0.0, -10, -0.3)
    for k in range(4): m.add(hit("1074", n=k, length=0.12, hp=300), 0.05 + k * 0.07, -12 - k, (k - 1.5) * 0.4)
    arp(m, [84, 88, 91, 96, 91, 96], 0.1, 0.065, -9, 0.7, inst=met, spread=0.6); return m, {}
@theme
def arcade():
    # a synth sunset and twinkles: an 8-bit power-up arpeggio over a synthwave chord
    m = Mix(2.6)
    for k, n in enumerate([72, 76, 79, 84, 88, 91, 96]): m.add(chip(n, 0.09, 0.25, 0, 6), k * 0.045, -9, (k - 3) * 0.12)
    m.add(chip(96, 0.4, 0.5, 0, 4), 0.33, -12, 0); m.add(pad([60, 67, 72, 76], 1.8, 0.05, 2200), 0.3, -14, 0)
    for k, n in enumerate([84, 88, 91]): m.add(pluck(n, 0.5, 3, 5, 8), 0.4 + k * 0.1, -15, 0.3); return m, dict(decay=1.0)
@theme
def gaming():
    # pixel coins, hearts and gems: an 8-bit coin, then a little victory jingle with a triangle-wave bass
    m = Mix(2.4); m.add(chip(83, 0.06, 0.5, 0, 3), 0.0, -9, 0); m.add(chip(88, 0.35, 0.5, 0, 6), 0.06, -9, 0)
    for k, n in enumerate([76, 79, 84, 88, 91]): m.add(chip(n, 0.1, 0.125, 0, 5), 0.32 + k * 0.06, -11, (k - 2) * 0.15)
    m.add(chip(96, 0.5, 0.125, 0, 3), 0.62, -11, 0); m.add(tri(48, 0.25), 0.32, -10, 0); m.add(tri(55, 0.4), 0.62, -10, 0); return m, dict(decay=0.8, wet=-18)
@theme
def music():
    # notes rising: a music box winding up (1674) and playing a little phrase, with a glockenspiel glissando
    m = Mix(3.0); m.add(seg("1674", 0.15, 0.55, fi=0.005, fo=0.1, hp=800), 0.0, -15, -0.3); m.add(gliss(2, 1.0), 0.05, -15, 0.3)
    arp(m, [72, 76, 79, 84, 79, 84, 88], 0.18, 0.085, -7, 1.0, spread=0.6); chord(m, [72, 76, 79], 0.78, -14, 1.4); return m, dict(decay=1.3)
@theme
def reading():
    # books fly up and their pages flutter: a book's pages (Kenney bookFlip), a riffle (1225) and a soft chime
    m = Mix(2.6); m.add(ken("bookFlip2", length=0.5, hp=300), 0.0, -8, -0.3); m.add(seg("1225", 0.3, 1.0, fi=0.02, fo=0.3, hp=900), 0.12, -14, 0.3)
    arp(m, [76, 79, 84, 88], 0.2, 0.09, -7, 1.0, inst=mbira, spread=0.5); m.add(met(103, 1.2), 0.5, -18, 0); return m, dict(decay=1.3)
@theme
def baking():
    # sprinkles fall and cupcakes pop up: sugar poured into a bowl, the oven's "ding" (1631) and a sweet music box
    m = Mix(2.8); m.add(acc("wood-bowl-drop-grain-02", length=0.6, hp=800), 0.0, -11, -0.3); m.add(hit("1631", length=1.2, hp=400), 0.18, -10, 0.2)
    arp(m, [79, 84, 88, 91], 0.32, 0.07, -9, 0.9, spread=0.6); return m, dict(decay=1.2)
@theme
def photography():
    # the flash: a camera shutter (2394) and the flash charging up and firing, then a bright sparkle
    m = Mix(2.4); m.add(hit("2394", length=0.25, hp=400), 0.0, -6, 0)
    t = _t(0.25); w = np.sin(2 * np.pi * np.cumsum(np.linspace(3000, 9000, len(t))) / SR) * np.exp(-t * 10); m.add(nrm(w), 0.03, -26, 0.2)
    arp(m, [84, 91, 96], 0.12, 0.06, -9, 1.0, inst=met); m.add(chimes(0.1, 1.2), 0.15, -20, 0.4); return m, dict(decay=1.2)
@theme
def valentines():
    # hearts float up: a soft heartbeat (0243) and a warm, harp-like run on a music box
    m = Mix(3.0); hb = hit("0243", length=0.45, lp=180, hp=35); m.add(hb, 0.0, -6, 0)
    arp(m, [65, 69, 72, 76, 81], 0.12, 0.08, -7, 1.1, spread=0.7); chord(m, [69, 72, 77], 0.55, -15, 1.6); m.add(chimes(0.1, 1.2), 0.4, -21, 0.3); return m, dict(decay=1.6)
@theme
def ramadan():
    # stars and lanterns at night: a struck bowl (1110), a calm pentatonic line and chimes
    m = Mix(3.2); m.add(seg("1110", 0.08, 2.8, fi=0.002, fo=1.2, hp=100), 0.0, -12, 0)
    arp(m, [74, 76, 79, 81, 86], 0.1, 0.14, -7, 1.1, inst=mbira, spread=0.6); m.add(chimes(0.1, 1.6, "2087"), 0.25, -21, 0.3); return m, dict(decay=1.8)
@theme
def holi():
    # clouds of colour: puffs of powder (made here), a shake of maracas (2527) and a bright run
    m = Mix(2.6)
    for k, t in enumerate([0.0, 0.11, 0.2]): m.add(puff(0.35, 1400 + 500 * k), t, -9 - k, (k - 1) * 0.6)
    m.add(hit("2528", length=0.3, hp=1000), 0.05, -14, 0.4); arp(m, [74, 78, 81, 86, 90], 0.12, 0.07, -7, 0.8, inst=mbira, spread=0.8)
    m.add(chimes(0.1, 1.2), 0.3, -21, 0); return m, {}
@theme
def stpatricks():
    # clovers fall and gold coins burst: a jingle of coins and a quick tin-whistle jig
    m = Mix(2.6); m.add(jingle(5, 0.22), 0.0, -10, -0.3)
    for k in range(3): m.add(coin(k * 2, None, 1.05 + 0.03 * k), 0.04 + k * 0.06, -13, (k - 1) * 0.4)
    for k, (n, d) in enumerate([(74, 0.09), (78, 0.09), (81, 0.09), (86, 0.09), (85, 0.09), (86, 0.4)]): m.add(whistle(n + 12, d + 0.04, 0.1), 0.18 + k * 0.09, -12, 0.1)
    return m, dict(decay=1.2)
@theme
def easter():
    # eggs crack open: a small shell crack (made here) and a cheerful music-box run
    m = Mix(2.6)
    for k, t in enumerate([0.0, 0.09]):
        n = int(0.03 * SR); c = filt(rng.standard_normal(n), "bandpass", [1800, 6000], 2) * np.exp(-np.arange(n) / SR * 160); m.add(nrm(c), t, -9 - 3 * k, 0.3 * (k - 0.5))
    arp(m, [79, 83, 86, 91, 95], 0.16, 0.07, -7, 0.9, spread=0.7); m.add(chimes(0.1, 1.2), 0.3, -21, 0.3); return m, {}
@theme
def july4():
    # stars falling after fireworks: two firecracker pops (1137, 1139) far off, a sparkler's crackle (1278) and a bell fanfare
    m = Mix(3.0); m.add(hit("1137", length=0.6, lp=5000, hp=80), 0.0, -9, -0.3); m.add(hit("1139", length=0.6, lp=5000, hp=80), 0.16, -12, 0.3)
    m.add(seg("1278", 0.3, 1.5, fi=0.05, fo=0.5, hp=1500), 0.05, -16, 0)
    for k, (n, t) in enumerate([(72, 0.3), (72, 0.4), (79, 0.5), (84, 0.66)]): m.add(met(n + 24, 1.2 if k == 3 else 0.5), t, -10 if k < 3 else -8, 0)
    return m, dict(decay=1.4)
@theme
def newyear():
    # confetti falling: a champagne cork (0648), two flutes clinking (1335) and a bright run
    m = Mix(2.8); m.add(hit("0648", length=0.4, lp=7000, hp=200), 0.0, -7, -0.2); m.add(hit("1335", length=0.6), 0.28, -9, 0.3)
    m.add(seg("0230", 0.0, 1.2, fi=0.05, fo=0.5, hp=2000), 0.1, -19, 0); arp(m, [72, 76, 79, 84, 88], 0.38, 0.065, -8, 1.0, spread=0.6)
    m.add(chimes(0.1, 1.2), 0.5, -20, 0.3); return m, dict(decay=1.3)
@theme
def midautumn():
    # osmanthus blossoms and lanterns: a pipa-like tremolo and a pentatonic run under the moon, with chimes
    m = Mix(3.0); m.add(tremolo(mbira, 76, 0.35, 0.05, 0.3), 0.0, -10, -0.2)
    arp(m, [79, 81, 84, 88], 0.35, 0.11, -7, 1.0, inst=mbira, spread=0.6); m.add(chimes(0.1, 1.4, "2088"), 0.3, -20, 0.3); return m, dict(decay=1.6)
@theme
def halloween():
    # stars over a spooky night: a tawny owl far off (3459) and a playful, mysterious music-box run
    m = Mix(3.0); m.add(seg("3459", 1.0, 1.9, fi=0.02, fo=0.3, hp=200), 0.0, -14, -0.5)
    arp(m, [69, 72, 75, 78, 81], 0.15, 0.1, -7, 1.0, spread=0.6); m.add(chimes(0.1, 1.2), 0.5, -21, 0.4); return m, dict(decay=1.8)
@theme
def diadelosmuertos():
    # marigold petals and monarchs: maracas (2527) and a marimba line
    m = Mix(2.8); m.add(hit("2527", length=0.25, hp=1000), 0.0, -12, -0.3); m.add(hit("2529", length=0.3, hp=1000), 0.2, -14, 0.3)
    arp(m, [69, 73, 76, 81, 85, 88], 0.08, 0.08, -7, 0.8, inst=marimba, spread=0.7); return m, dict(decay=1.2)
@theme
def mexico():
    # papel picado and jacaranda: maracas and a bright marimba, its last note rolled
    m = Mix(2.6); m.add(hit("2528", length=0.3, hp=1000), 0.0, -12, -0.3); m.add(hit("2527", length=0.25, hp=1000), 0.24, -14, 0.3)
    arp(m, [72, 76, 79, 84, 88], 0.06, 0.07, -7, 0.7, inst=marimba, spread=0.6); m.add(tremolo(marimba, 91, 0.35, 0.05, 0.3, 14), 0.42, -12, 0); return m, dict(decay=1.1)
@theme
def brazil():
    # carnival confetti: a samba whistle (1017), an agogô bell pattern (2261), a shaker and a surdo
    m = Mix(2.6); m.add(hit("1017", length=0.16, hp=500), 0.0, -14, 0.2)
    for k, t in enumerate([0.12, 0.24, 0.36, 0.48]): m.add(hit("2261", n=k % 2, length=0.08, r=1.0 if k % 2 == 0 else 0.84), t, -12, -0.3)
    for k, t in enumerate([0.12, 0.18, 0.24, 0.3, 0.36, 0.42, 0.48, 0.54]): m.add(hit("2527", length=0.12, hp=2000), t, -18 if k % 2 else -15, 0.4)
    m.add(hit("2338", length=0.6, lp=600), 0.48, -9, 0); arp(m, [76, 79, 84], 0.5, 0.05, -11, 0.7, inst=marimba); return m, dict(decay=1.0)
@theme
def diwali():
    # diyas rising and marigolds: a small temple bell (0292), a sparkler (1279) and a santoor-like tremolo
    m = Mix(3.0); m.add(hit("0292", length=1.8, hp=500), 0.0, -9, 0); m.add(seg("1279", 2.0, 3.2, fi=0.1, fo=0.5, hp=2000), 0.05, -18, 0.3)
    arp(m, [72, 74, 76, 79, 81, 84], 0.2, 0.08, -9, 0.8, inst=mbira, spread=0.7); m.add(tremolo(mbira, 84, 0.3, 0.045, 0.3), 0.68, -13, 0); return m, dict(decay=1.6)
@theme
def koi():
    # koi in a pond with lilies: a small splash (1529), drips (1384) and a koto-like phrase
    m = Mix(3.0); m.add(hit("1529", length=0.5, hp=250), 0.0, -10, -0.3); m.add(hit("1384", length=0.3, hp=300), 0.25, -13, 0.3); m.add(hit("1384", n=1, length=0.3, hp=300), 0.5, -16, 0.4)
    arp(m, [76, 77, 81, 83, 88], 0.15, 0.12, -7, 1.0, inst=mbira, spread=0.6); return m, dict(decay=1.6)
@theme
def jelly():
    # jellyfish pulsing up among bubbles: a gentle underwater burble (0150), bubbles and slow, glassy notes
    m = Mix(3.0); m.add(seg("0150", 5.2, 6.6, fi=0.1, fo=0.5, hp=200, lp=5000), 0.0, -14, 0)
    scatter(m, lambda k: bubble(380 + 60 * k, 0.1, 1.2), [0.06, 0.2, 0.35, 0.5, 0.7], -13)
    arp(m, [84, 91, 88, 96], 0.2, 0.17, -9, 1.3, inst=fmbell, spread=0.8); m.add(pad([72, 79, 84], 2.4, 0.4, 2000), 0.0, -18, 0); return m, dict(decay=1.9, wet=-12)
@theme
def aquarium():
    # bubbles from the aquarium's bubbler (0183) and tropical fish: bubbles and a light music-box run
    m = Mix(2.8); m.add(seg("0183", 7.9, 9.2, fi=0.06, fo=0.5, hp=250), 0.0, -13, 0)
    scatter(m, lambda k: bubble(650 + 110 * k, 0.07, 1.4), [0.04, 0.12, 0.22, 0.3, 0.45], -13)
    arp(m, [84, 88, 91, 96], 0.2, 0.09, -8, 0.9, spread=0.6); return m, dict(decay=1.4)
@theme
def marinebio():
    # under the sea: bubbles (0150), a soft sonar ping and a calm kalimba
    m = Mix(3.2); m.add(seg("0150", 11.2, 12.6, fi=0.1, fo=0.5, hp=200), 0.0, -14, 0)
    t = _t(1.6); ping = np.sin(2 * np.pi * 1400 * t) * np.exp(-t * 3); m.add(nrm(ping), 0.05, -17, -0.3); m.add(nrm(ping), 0.55, -26, 0.3)
    arp(m, [74, 78, 81, 86], 0.2, 0.12, -7, 1.0, inst=mbira, spread=0.6); return m, dict(decay=2.0, wet=-12)
@theme
def biology():
    # cells swimming among bubbles: wet bloops (made here) and a curious kalimba run
    m = Mix(2.8); scatter(m, lambda k: bubble(300 + 70 * k, 0.12, 2.2), [0.0, 0.1, 0.24, 0.36], -9)
    arp(m, [74, 79, 83, 86, 91], 0.16, 0.08, -7, 0.8, inst=mbira, spread=0.7); m.add(met(103, 1.0), 0.5, -19, 0); return m, dict(decay=1.3)
@theme
def bamboo():
    # bamboo leaves and a garden: bamboo knocking (a tuned wood block, 2268), a drip of water (1384) and wind in leaves
    m = Mix(3.0); m.add(seg("0659", 4.2, 6.0, fi=0.3, fo=0.8, hp=300), 0.0, -16, 0)
    for k, n in enumerate([0, 3, 5, 7, 10]): m.add(hit("2268", length=0.08, r=2 ** (n / 12) * 0.8), k * 0.11, -8 - k * 0.5, (k - 2) * 0.25)
    m.add(hit("1384", length=0.3, hp=300), 0.62, -14, 0.3); m.add(mbira(81, 1.0), 0.6, -11, 0); return m, dict(decay=1.5)
@theme
def lavenderfields():
    # lavender sprigs and honeybees: a bee flying past (1000), birdsong (1670) and a soft kalimba chord
    m = Mix(3.0); b = seg("1000", 1.3, 2.4, fi=0.2, fo=0.5, hp=150); m.add(b, 0.0, -14, -0.6); m.add(seg("1670", 0.42, 1.2, fi=0.01, fo=0.2, hp=1500), 0.35, -18, 0.5)
    arp(m, [77, 81, 84, 88], 0.12, 0.11, -7, 1.0, inst=mbira, spread=0.6); return m, dict(decay=1.5)
@theme
def greenhouse():
    # water drops falling on plants: drips (1384, 1386) and a fresh kalimba
    m = Mix(2.8)
    for k in range(4): m.add(hit("1386" if k % 2 else "1384", n=k // 2, length=0.3, hp=300), k * 0.13, -11 - k, (k - 1.5) * 0.5)
    arp(m, [76, 79, 83, 88], 0.2, 0.1, -7, 0.9, inst=mbira, spread=0.6); return m, dict(decay=1.4)
@theme
def rainforest():
    # monstera leaves and morpho butterflies: tropical frogs and birds (0997, 0999) and a marimba
    m = Mix(3.0); m.add(seg("0999", 60.0, 62.0, fi=0.2, fo=0.8, hp=1200), 0.0, -17, 0.3); m.add(seg("0997", 10.0, 11.5, fi=0.2, fo=0.6, hp=300), 0.0, -18, -0.3)
    arp(m, [72, 76, 79, 84, 88], 0.08, 0.09, -7, 0.8, inst=marimba, spread=0.7); return m, dict(decay=1.3)
@theme
def nursing():
    # hearts and a pulse: a heart monitor's beep (0456), a heartbeat (0243) and a calm, reassuring chord
    m = Mix(2.8); m.add(hit("0456", length=0.2, hp=500), 0.0, -12, 0.2); m.add(hit("0243", length=0.45, lp=200, hp=35), 0.04, -9, 0)
    arp(m, [76, 79, 84, 88], 0.25, 0.09, -7, 1.0, spread=0.5); m.add(chimes(0.1, 1.2), 0.4, -21, 0.3); return m, dict(decay=1.4)
@theme
def compsci():
    # code and pixel hearts: a few quick keystrokes (1731) and a computer's happy bleeps
    m = Mix(2.4); ks = onsets(load(B("1731")), -26, 0.05)
    for k in range(3): m.add(hit("1731", at=ks[6 + k], length=0.06, hp=500), k * 0.07, -10, (k - 1) * 0.3)
    for k, n in enumerate([84, 88, 91, 96]):
        t = _t(0.1); m.add(nrm(np.sin(2 * np.pi * hz(n) * t) * np.exp(-t * 18)), 0.24 + k * 0.06, -10, (k - 1.5) * 0.3)
    m.add(met(103, 1.0), 0.45, -16, 0); return m, dict(decay=1.0)
@theme
def engineering():
    # nuts and bolts burst out: a ratchet (0794), the ring of an anvil (3589) and bright bells
    m = Mix(2.6); m.add(seg("0794", 0.0, 0.4, fi=0.002, fo=0.1, hp=500), 0.0, -10, -0.3); m.add(hit("3589", length=1.2, hp=300), 0.22, -11, 0.2)
    arp(m, [84, 91, 96], 0.32, 0.08, -10, 1.0, inst=met); return m, dict(decay=1.2)
@theme
def education():
    # gold stars and apples: a chalk tick on the board (0541), a small school bell (0292) and a music-box "well done"
    m = Mix(2.8); m.add(seg("0541", 0.18, 0.45, fi=0.005, fo=0.08, hp=800), 0.0, -12, -0.3); m.add(hit("0292", length=1.6, hp=500), 0.18, -11, 0.2)
    arp(m, [72, 76, 79, 84], 0.3, 0.08, -8, 1.0, spread=0.5); return m, dict(decay=1.3)
@theme
def justice():
    # case closed: a gavel (1588) and a resolving chord of bells
    m = Mix(2.6); m.add(hit("1588", length=0.3, hp=120), 0.0, -6, 0)
    arp(m, [74, 77, 81], 0.2, 0.08, -10, 0.6); chord(m, [74, 79, 83, 86], 0.48, -11, 1.4, inst=met); return m, dict(decay=1.3)
@theme
def chem():
    # foam bubbling over and molecules: glass vials (Fantasy Accessory pack), a bubbling flask (0149) and bloops
    m = Mix(2.6); m.add(acc("vials-glass-rattle-02", length=0.35, hp=600), 0.0, -12, -0.3); m.add(seg("0149", 1.0, 2.4, fi=0.08, fo=0.5, hp=300), 0.0, -14, 0.2)
    scatter(m, lambda k: bubble(450 + 90 * k, 0.1, 2.0), [0.08, 0.16, 0.26, 0.33], -11)
    arp(m, [79, 86, 91], 0.3, 0.08, -8, 0.9, inst=mbira); return m, {}
@theme
def sketchcity():
    # a sketchbook city: a pencil scribble (3236), a paper plane gliding (1800) and a light music-box run
    m = Mix(2.6); m.add(seg("3236", 0.25, 0.65, fi=0.01, fo=0.1, hp=600), 0.0, -11, -0.3); m.add(hit("1800", at=0.0, length=0.8, hp=400), 0.12, -14, 0.5)
    arp(m, [76, 79, 84, 88], 0.28, 0.08, -8, 0.9, spread=0.5); return m, {}
@theme
def volcano():
    # lava bombs burst up: a deep rumble (0740), tumbling stones (1022) and a warm, low kalimba
    m = Mix(3.0); m.add(seg("0740", 9.3, 11.0, fi=0.01, fo=0.8, lp=900, hp=40), 0.0, -7, 0); m.add(hit("1022", length=0.6, hp=200), 0.15, -14, 0.4)
    arp(m, [67, 74, 79, 86], 0.25, 0.1, -8, 1.0, inst=mbira, spread=0.5); return m, dict(decay=1.4)
@theme
def geology():
    # gems falling and crystals: two stones knocked together (1022), a crystal ting (1335) and glassy high bells
    m = Mix(2.8); m.add(hit("1022", length=0.4, hp=300), 0.0, -12, -0.3); m.add(hit("1335", length=0.6, r=1.06), 0.12, -11, 0.3)
    arp(m, [88, 95, 100, 103], 0.24, 0.1, -10, 1.2, inst=met, spread=0.6); return m, dict(decay=1.6)
@theme
def film():
    # popcorn pops and stars: popcorn popping (0413), the projector's clack (2965) and a "ta-da"
    m = Mix(2.8); pc = onsets(load(B("0413")), -26, 0.05)
    for k in range(4): m.add(hit("0413", at=pc[k], length=0.12, hp=300), [0.0, 0.08, 0.13, 0.22][k], -9 - k, (k - 1.5) * 0.5)
    m.add(hit("2965", length=0.2, hp=300), 0.3, -14, 0); arp(m, [72, 76, 79, 84], 0.34, 0.075, -8, 1.0); chord(m, [72, 76, 79, 84], 0.64, -13, 1.4); return m, dict(decay=1.3)
@theme
def culinary():
    # vegetables tossed up: two quick knife chops (Kenney), a sizzle (0145) and a music-box run
    m = Mix(2.6); c = ken("chop", length=0.25, hp=200); m.add(c, 0.0, -9, -0.2); m.add(c, 0.12, -12, 0.2)
    m.add(seg("0145", 1.2, 2.4, fi=0.1, fo=0.5, hp=1000), 0.15, -18, 0); arp(m, [79, 84, 88], 0.28, 0.08, -8, 0.9); return m, {}
@theme
def pottery():
    # clay flying off the wheel: a soft thud of clay (Kenney dropLeather), a cup's ceramic clink (0340) and a warm kalimba
    m = Mix(2.6); m.add(ken("dropLeather", length=0.3, lp=2500), 0.0, -8, 0); m.add(hit("0340", length=0.25, hp=500), 0.16, -13, 0.3)
    arp(m, [67, 71, 74, 79], 0.22, 0.1, -7, 1.0, inst=mbira, spread=0.5); m.add(sanza(55, 1.0), 0.22, -15, 0); return m, dict(decay=1.2)
@theme
def campfire():
    # sparks rising from the fire: the crackle of a wood fire (2857), a soft flare and a low sanza by the fire
    m = Mix(3.0); m.add(seg("2857", 11.2, 13.4, fi=0.1, fo=0.8, hp=150), 0.0, -10, 0); m.add(puff(0.5, 900), 0.0, -14, 0)
    for k, n in enumerate([59.9, 64.99, 66.95, 72.21]): m.add(sanza(n, 1.3), 0.15 + k * 0.13, -6, (k - 1.5) * 0.3)
    return m, dict(decay=1.2)
@theme
def nighttrain():
    # a night train under the stars: a hiss of steam (0227), a station's two-note chime and twinkles
    m = Mix(3.0); m.add(seg("0227", 0.05, 1.2, fi=0.02, fo=0.6, hp=600), 0.0, -15, -0.3)
    m.add(met(91, 1.4), 0.12, -10, 0); m.add(met(86, 1.6), 0.45, -10, 0); sparkle(m, 0.7, 5, 96, -21); return m, dict(decay=1.6)
@theme
def hanukkah():
    # dreidels and gelt: a coin spinning down (Fantasy Accessory pack), coins and a minor-key music-box line
    m = Mix(2.8); m.add(acc("coin-spin-fall-02", length=0.9, fo=0.3, hp=300), 0.0, -10, -0.3); m.add(jingle(3, 0.2), 0.1, -15, 0.3)
    arp(m, [74, 77, 81, 86, 89], 0.12, 0.09, -7, 1.0, spread=0.6); m.add(chimes(0.1, 1.2), 0.4, -21, 0.4); return m, dict(decay=1.4)
@theme
def morocco():
    # petals and star tiles: a frame drum's "dum" and "tek" (2333, 2304), the rattle of qraqeb (0371) and a sanza in the hijaz mode
    m = Mix(2.8); m.add(hit("2333", length=0.5, lp=700), 0.0, -8, 0); m.add(hit("2304", length=0.15, hp=1500), 0.17, -16, 0.3)
    m.add(hit("0371", length=0.25, hp=1500), 0.26, -16, -0.3)
    for k, n in enumerate([62.15, 63.15, 66.15, 67.15, 69.15]): m.add(sanza(n, 0.8), 0.12 + k * 0.1, -6, (k - 2) * 0.2)
    m.add(mbira(86, 1.0), 0.6, -15, 0); return m, dict(decay=1.3)
@theme
def egypt():
    # golden sparkles over the desert: wind (0595), a sistrum-like rattle (0371) and a hijaz line
    m = Mix(3.0); m.add(seg("0595", 26.0, 28.0, fi=0.3, fo=0.9, hp=300), 0.0, -15, 0); m.add(hit("0371", length=0.4, hp=1200), 0.0, -14, 0.3)
    arp(m, [74, 75, 78, 79, 81, 86], 0.12, 0.1, -7, 0.9, inst=mbira, spread=0.6); return m, dict(decay=1.6)
@theme
def italy():
    # an Italian evening: wine glasses clinking (1328) and a mandolin-like tremolo on a sweet major chord
    m = Mix(2.8); m.add(hit("1328", length=0.4), 0.0, -12, 0.3)
    for k, n in enumerate([76, 79, 84]): m.add(tremolo(mbira, n, 0.3, 0.045, 0.3, 8), 0.08 + k * 0.18, -9, (k - 1) * 0.4)
    m.add(mbox(88, 1.2), 0.62, -14, 0); return m, dict(decay=1.3)
@theme
def greece():
    # bougainvillea over the sea: a wave (1447) and a bouzouki-like tremolo
    m = Mix(3.0); m.add(seg("1447", 33.2, 35.2, fi=0.25, fo=0.9, hp=150), 0.0, -13, 0)
    for k, n in enumerate([74, 77, 81]): m.add(tremolo(mbira, n, 0.25, 0.045, 0.3, 8), 0.06 + k * 0.17, -9, (k - 1) * 0.4)
    m.add(mbira(86, 1.0), 0.6, -11, 0); return m, dict(decay=1.4)

if __name__ == "__main__":
    ms.fetch_sources()
    only = sys.argv[1:]; FAILED = []
    if not only or "fireworks" in only: rng = np.random.default_rng(7); fireworks()
    for k, f in T.items():
        if only and k not in only: continue
        rng = np.random.default_rng(zlib.crc32(k.encode()))   # the same sound every build, whichever themes are built
        try: m, o = f(); out(f"theme/{k}", m, **o)
        except Exception as e: print("FAILED", k, repr(e)); FAILED.append(k)
    for k, v in ms.INFO.items(): print(f"{k:22} {v}  {'(turned down %s dB to keep its peak)' % ms.LIM[k] if k in ms.LIM else ''}")
    if FAILED: sys.exit("failed: " + " ".join(FAILED))
