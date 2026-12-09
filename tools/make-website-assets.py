#!/usr/bin/env python3
"""Copies the app's scenes and companion art/animation code for the showcased themes into website/assets, so the home page shows the real thing.
Run from the repo root after the app's scenes or companions change:   python3 tools/make-website-assets.py
Writes: website/assets/scenes-lib.js, website/assets/companions-data.js, website/assets/companions-engine.js"""
import re, sys
# The app is split into files (index.html, css/, js/; scripts/app-files.js)
import subprocess
src = subprocess.run(["node", "-e", "process.stdout.write(require('./scripts/app-files').source())"], check=True, capture_output=True, text=True, encoding="utf-8").stdout.split("\n")
def find(prefix, start=0):
    for i in range(start, len(src)):
        if src[i].startswith(prefix): return i
    sys.exit("not found: " + prefix)
def rng(a, b): return "\n".join(src[a:b]) + "\n"

# 1 and 2. the scenes and companion art: only the showcased themes and the companions the home page shows. Pro content ships as
# server packs (THEME-PACKS.md), so the full scene library and every companion's art are never published here
subprocess.run(["node", "scripts/theme-packs.js", "--website"], check=True)

# 3. companion drawing + animation actor from 98-companion.js
m = find("/* ===== module: 98-companion.js ===== */")
a0 = find("  const VB = 120", m)
tiers = find("  /* ---------- Tiers:", m); draw = find("  /* ---------- Drawing ---------- */", m); sett = find("  /* ---------- Settings ---------- */", m)
actor0 = find("  /* ---------- An actor: animations on one rendered rig ---------- */", m); front0 = find("  /* ---------- The companion on screen:", m)
parts = [rng(a0, tiers), rng(draw, sett), rng(actor0, front0)]
# constants the copied parts use from sections that aren't copied: carried over as the app has them
calm = find("  const CALM =", m)
stubs = '''
  // The app's settings and conditions, reduced to what the website needs.
  const STREAK_HIDDEN = true;   // the app's switch (00-core.js): streaks are hidden for now
  const cfg = () => ({});
  const skinId = () => "classic";
  const mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const still = () => !!(mq && mq.matches);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const owns = () => true;
  // the website shows every companion in its own colours: no tints or patterns chosen in the app's settings
  const tintsNow = () => ({});
  const patsNow = () => ({});
  const wearColor = c => (c && c.wearColor) || "#1F6FEB";
  const withPat = art => art;   // no patterns on the website (patsNow is empty), so a pattern never wraps the art
'''
head = "/* Studyboard companion drawing and animation, copied from the app (module 98-companion). Do not edit by hand: run tools/make-website-assets.py. */\n/* global COMP_EXTRA, SBThemes */\nwindow.SBCOMPW = (function () {\n"
tail = "\n  return {REG, BYID, rigSvg, actor, GENERIC, partSvg};\n})();\n"
open("website/assets/companions-engine.js", "w", encoding="utf-8").write(head + stubs + src[calm] + "\n" + parts[0] + parts[1] + parts[2] + tail)
print("ok")
