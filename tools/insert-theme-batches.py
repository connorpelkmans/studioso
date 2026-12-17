#!/usr/bin/env python3
"""Puts theme batches from theme-batches/<batch>/ into src/, each part in the same place the existing batches use.
Run from the repo root:   python3 tools/insert-theme-batches.py [batch ...]     (no names: every folder in theme-batches/)
Safe to run again: a batch's earlier copy is replaced. Then build: node scripts/csp.js

A batch folder can hold any of these files (all optional):
  scenes.js   -> src/js/20-scenes-lib.js, between "// scenes_<batch>.js" and "// end of scenes_<batch>.js", before lib_tail.js
  engines.js  -> src/js/20-scenes-lib.js, as "// engines_<batch>.js", before setAnim (put the UIC.<id> lines here too)
  maj.js      -> src/js/20-scenes-maj-<batch>.js (MAJ_THEMES.push calls), listed in src/app.json before 20-scenes-maj-founders.js
  tp.css      -> src/css/96-tp-<batch>.css, in the lazy tp.css list before 96-tp-cityofgold.css
  tp.js       -> src/js/96-tp-<batch>.js (TP_DATA.push calls), before 96-tp-zreg.js
  comp.js     -> src/js/98-comp-<batch>.js (COMP_DATA.push calls), before 98-comp-founders.js
  sounds.json -> {"<theme id>": "<mix>"} entries added to the ambient sound mixes in src/js/98-sounds.js"""
import json, os, re, sys

ROOT = "theme-batches"
LIB = "src/js/20-scenes-lib.js"
APP = "src/app.json"
SND = "src/js/98-sounds.js"
lib = open(LIB, encoding="utf-8").read().split("\n")
app = open(APP, encoding="utf-8").read().split("\n")
snd = open(SND, encoding="utf-8").read().split("\n")

def put_lib(name, text, before):
    global lib
    head, end = "// %s" % name, "// end of %s" % name
    while head in lib:
        a = lib.index(head)
        if end not in lib[a:]: sys.exit("no end line for " + head)
        b = lib.index(end, a)
        lib = lib[:a] + lib[b + 1:]
        if a < len(lib) and lib[a] == "": del lib[a]
    i = next((k for k, l in enumerate(lib) if l.startswith(before)), None)
    if i is None: sys.exit("not found in the scene library: " + before)
    lib[i:i] = [head] + text.rstrip("\n").split("\n") + [end, ""]

def put_module(name, text, before):
    folder = "src/css" if name.endswith(".css") else "src/js"
    open(os.path.join(folder, name), "w", encoding="utf-8").write(
        "/* ===== module: %s ===== */\n%s\n/* end of module %s */\n\n\n" % (name, text.rstrip("\n"), name))
    if any(l.strip().rstrip(",") == '"%s"' % name for l in app): return
    # every list that names the anchor gets the new module just before it (the css is listed twice)
    k, found = 0, False
    while k < len(app):
        if app[k].strip().rstrip(",") == '"%s"' % before:
            app.insert(k, app[k].replace(before, name).rstrip(",") + ","); k += 1; found = True
        k += 1
    if not found: sys.exit("not found in src/app.json: " + before)

def put_sounds(batch, mixes):
    global snd
    tag = "  // sounds-" + batch
    line = "    " + ", ".join("%s: %s" % (k, json.dumps(v)) for k, v in mixes.items()) + "," + tag
    old = [k for k, l in enumerate(snd) if l.endswith(tag)]
    if old: snd[old[0]] = line; return
    i = next((k for k, l in enumerate(snd) if 'sketchcity: "library 1, city .4"' in l), None)
    if i is None: sys.exit("not found: sounds anchor")
    j = i + 1
    while not snd[j].strip().startswith("};"): j += 1
    snd.insert(j, line)

batches = sys.argv[1:] or sorted(d for d in os.listdir(ROOT) if os.path.isdir(os.path.join(ROOT, d)))
for b in batches:
    if not re.match(r"^[a-z0-9]+$", b): sys.exit("bad batch name: " + b)
    d = os.path.join(ROOT, b)
    rd = lambda f: open(os.path.join(d, f), encoding="utf-8").read() if os.path.exists(os.path.join(d, f)) else None
    t = rd("scenes.js")
    if t: put_lib("scenes_%s.js" % b, t, "// ---- lib_tail.js")
    t = rd("engines.js")
    if t: put_lib("engines_%s.js" % b, t, "function setAnim(a)")
    t = rd("maj.js")
    if t: put_module("20-scenes-maj-%s.js" % b, t, "20-scenes-maj-founders.js")
    t = rd("tp.css")
    if t: put_module("96-tp-%s.css" % b, t, "96-tp-cityofgold.css")
    t = rd("tp.js")
    if t: put_module("96-tp-%s.js" % b, t, "96-tp-zreg.js")
    t = rd("comp.js")
    if t: put_module("98-comp-%s.js" % b, t, "98-comp-founders.js")
    t = rd("sounds.json")
    if t: put_sounds(b, json.loads(t))
    print("inserted", b)

open(LIB, "w", encoding="utf-8").write("\n".join(lib))
open(APP, "w", encoding="utf-8").write("\n".join(app))
open(SND, "w", encoding="utf-8").write("\n".join(snd))
