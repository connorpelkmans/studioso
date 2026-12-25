#!/usr/bin/env python3
"""Puts theme batches from theme-batches/<batch>/ into src/, each part in the same place the existing batches use.
Run from the repo root:   python3 tools/insert-theme-batches.py [batch ...]     (no names: every folder in theme-batches/
                                                                                 except the ones waiting in theme-batches/LATER.txt)
Safe to run again: a batch's earlier copy is replaced. Then build: node scripts/csp.js
Themes made ahead of their update wait in theme-batches/ and are named in LATER.txt; theme-batches/LATER.md says how to release them.

A batch folder can hold any of these files (all optional):
  scenes.js   -> src/js/20-scenes-lib.js, between "// scenes_<batch>.js" and "// end of scenes_<batch>.js", before lib_tail.js
  engines.js  -> src/js/20-scenes-lib.js, as "// engines_<batch>.js", before setAnim (put the UIC.<id> lines here too)
  maj.js      -> src/js/20-scenes-maj-<batch>.js (MAJ_THEMES.push calls), listed in src/app.json before 20-scenes-maj-founders.js
  tp.css      -> src/css/96-tp-<batch>.css, in the lazy tp.css list before 96-tp-cityofgold.css
  tp.js       -> src/js/96-tp-<batch>.js (TP_DATA.push calls), before 96-tp-zreg.js
  comp.js     -> src/js/98-comp-<batch>.js (COMP_DATA.push calls), before 98-comp-founders.js
  sounds.json -> {"<theme id>": "<mix>"} entries added to the ambient sound mixes in src/js/98-sounds.js
  sets.js     -> src/js/98-comp-sets-<batch>.js (COMP_SETS.push and COMP_SET_PARTS.push: the theme's Signature Set), before 98-companion-neckfit.js
  acc.js      -> src/js/98-acc-<batch>.js (companion wardrobe pieces of a Founder theme), before 98-acc-vip.js
  calc.js     -> src/js/99-calculator-skins.js (DESIGN.<id>, M.<motif> and MOTIFS.<id> lines), before the pattern drawing
  cmap.js     -> src/js/99-concept-map-packs.js (T2.<id>, and PLAIN.<id> for a plain colour theme), after the PLAIN list
  sound.mp3   -> pack-src/sounds/theme/<batch>.mp3, and the id in the THEMES list of src/js/01-sfx.js (sound.py is its recipe, for
                 tools/make-theme-sounds.py)
  free.js     -> a free plain-colour theme's one SKINS entry in src/js/01-style-shop.js, before winter (and its id in FREE_SKINS)
  founder-scene.js + founder.json -> a Founder or Early Supporter theme: its drawing in pack-src/founder-scenes/<batch>.js, its line and
                 its UIC colours in scripts/founder-scenes.js, and who it's for in FOUNDER_EXCLUSIVE (the server's own list, in
                 supabase-functions/theme-pack and supabase-founder-themes.sql, is changed by hand when it's released)
  free.css    -> src/css/103-phone-design.css, colours a free theme sets for itself (a light sidebar's dark message text)
  founder.css -> src/css/20-scenes.css, any motion classes of its own (.fz-*)"""
import json, os, re, shutil, sys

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

def patch(path, fn):
    t = open(path, encoding="utf-8").read(); n = fn(t)
    if n != t: open(path, "w", encoding="utf-8").write(n)

def put_block(path, name, text, before, open_="// ", close=""):
    """A marked block of lines just before the line that starts with `before` (an earlier copy is replaced)."""
    head, end = "%s%s%s" % (open_, name, close), "%send of %s%s" % (open_, name, close)
    def fn(t):
        l = t.split("\n")
        while head in l: a = l.index(head); del l[a:l.index(end, a) + 1]
        i = next((k for k, x in enumerate(l) if x.startswith(before)), None)
        if i is None: sys.exit("not found in %s: %s" % (path, before))
        l[i:i] = [head] + text.rstrip("\n").split("\n") + [end]
        return "\n".join(l)
    patch(path, fn)

def put_word(path, pattern, word):
    """The id added to the end of a one-line list: `pattern` matches the list with its last item in group 1 and what closes it in group 2."""
    def fn(t):
        m = re.search(pattern, t, re.S)
        if not m: sys.exit("not found in %s: %s" % (path, pattern))
        if re.search(r"(?<![\w-])%s(?![\w-])" % re.escape(word.split(":")[0].strip(' ,"')), m.group(0)): return t
        return t[:m.end(1)] + word + t[m.start(2):]
    patch(path, fn)

def put_founder(b, d, f):
    shutil.copyfile(os.path.join(d, "founder-scene.js"), "pack-src/founder-scenes/%s.js" % b)
    line = '  {id: %s, file: %s, kinds: %s, sky: %s}' % (json.dumps(b), json.dumps(b + ".js"), json.dumps(f["kinds"]), json.dumps(f["sky"]))
    def fn(t):
        t = re.sub(r',\n  \{id: "%s", file:[^\n]*?\}(?=,?\n)' % b, "", t)
        a = t.index("const THEMES = ["); e = t.index("\n];", a)
        t = t[:e] + ",\n" + line + t[e:]
        t = re.sub(r'    "UIC\.%s = [^\n]*\n' % b, "", t)
        k = t.index("\n    B);\n  return out.join") + 1
        return t[:k] + "    %s,\n" % json.dumps("UIC.%s = %s;" % (b, json.dumps(f["uic"]).replace('"', "'"))) + t[k:]
    patch("scripts/founder-scenes.js", fn)
    put_word("src/js/20-scenes-maj-founders.js", r'(const FOUNDER_EXCLUSIVE = \{[^}]*)(\})', ', %s: "%s"' % (b, f["exclusive"]))

LATER = os.path.join(ROOT, "LATER.txt")
later = [w for w in re.sub(r"#.*", "", open(LATER, encoding="utf-8").read()).split()] if os.path.exists(LATER) else []
batches = sys.argv[1:] or sorted(d for d in os.listdir(ROOT) if os.path.isdir(os.path.join(ROOT, d)) and d not in later)
for b in batches:
    if not re.match(r"^[a-z0-9]+$", b): sys.exit("bad batch name: " + b)
    d = os.path.join(ROOT, b)
    if not os.path.isdir(d): sys.exit("no such batch: " + d)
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
    t = rd("sets.js")
    if t: put_module("98-comp-sets-%s.js" % b, t, "98-companion-neckfit.js")
    t = rd("acc.js")
    if t: put_module("98-acc-%s.js" % b, t, "98-acc-vip.js")
    t = rd("calc.js")
    if t: put_block("src/js/99-calculator-skins.js", "calc_%s" % b, t, "  /* The pattern: a seeded random scatter", "  // ")
    t = rd("cmap.js")
    if t: put_block("src/js/99-concept-map-packs.js", "cmap_%s" % b, t, "  const tint = (c, k) =>", "  // ")
    t = rd("free.js")
    if t:
        put_block("src/js/01-style-shop.js", "free_%s" % b, t, '  {id: "winter", name: "Winter"', "  // ")
        put_word("src/js/99-concept-map.js", r'(const FREE_SKINS = \[[^\]]*)(\])', ', "%s"' % b)
    if os.path.exists(os.path.join(d, "sound.mp3")):
        os.makedirs("pack-src/sounds/theme", exist_ok=True)
        shutil.copyfile(os.path.join(d, "sound.mp3"), "pack-src/sounds/theme/%s.mp3" % b)
        put_word("src/js/01-sfx.js", r'(const THEMES = \([^)]*)("\)\.split)', " " + b)
    t = rd("founder.json")
    if t: put_founder(b, d, json.loads(t))
    t = rd("free.css")
    if t: put_block("src/css/103-phone-design.css", "free_%s" % b, t, "#toast.toast{", "/* ", " */")
    t = rd("founder.css")
    if t: put_block("src/css/20-scenes.css", "fz_%s" % b, t, ".fz-still .fza", "/* ", " */")
    print("inserted", b)

open(LIB, "w", encoding="utf-8").write("\n".join(lib))
open(APP, "w", encoding="utf-8").write("\n".join(app))
open(SND, "w", encoding="utf-8").write("\n".join(snd))
