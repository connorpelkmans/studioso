# python3 scripts/present-light.py: writes the light practice stage (pr-day) at the end of src/css/99-present.css from its dark rules.
# Run it again after changing a colour in that file; it replaces the block it wrote before.
import re
P='src/css/99-present.css'
s=open(P).read()
MARK='/* ---- light stage (generated) ---- */'
if MARK in s: s=s[:s.index(MARK)].rstrip()+'\n'
SKIP=re.compile(r'pr-pane|pv-pane|pr-rod|pv-rod|pr-vchip|pr-mv-play|prg-badge|prg-cbadge|pr-vb\b|pr-wrapup|pr-light|t-ok|c-ok|pr-check|pr-h-|pr-tl|pr-stamp|prg-tt|pr-frame')
def a2p(a): return round(float(a)*100)
def mapv(prop,v):
    o=v
    v=re.sub(r'#10172A','var(--bg,#F3F6FB)',v,flags=re.I)
    v=re.sub(r'#1A2340','var(--surface,#fff)',v,flags=re.I)
    v=re.sub(r'#(EEF2FA|DDE4F2)','var(--ink)',v,flags=re.I)
    v=re.sub(r'#C8D2E6','color-mix(in srgb,var(--ink) 75%,var(--muted))',v,flags=re.I)
    v=re.sub(r'#9AA7C2','var(--muted)',v,flags=re.I)
    v=re.sub(r'rgba\(255,\s*255,\s*255,\s*([\d.]+)\)',lambda m:f'color-mix(in srgb,var(--ink) {max(4,round(a2p(m.group(1))*.8))}%,transparent)',v)
    v=re.sub(r'rgba\(8,12,24,\s*([\d.]+)\)',lambda m:f'color-mix(in srgb,var(--bg,#F3F6FB) {a2p(m.group(1))+6}%,transparent)',v)
    v=re.sub(r'rgba\(16,23,42,\s*([\d.]+)\)',lambda m:f'color-mix(in srgb,var(--surface,#fff) {a2p(m.group(1))+10}%,transparent)',v)
    v=re.sub(r'rgba\(40,50,80,\s*[\d.]+\)','var(--surface,#fff)',v)
    v=re.sub(r'rgba\(0,\s*0,\s*0,\s*\.(3|4)\d*\)','rgba(20,30,50,.14)',v)
    return None if v==o else v
out=[]; stack=[]; i=0; buf=''
# walk with depth: collect top-level and @media rules
def walk(text, media):
    for m in re.finditer(r'(@media[^{]+)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}|([^{}@]+)\{([^{}]*)\}',text):
        if m.group(1):
            walk(m.group(2), m.group(1).strip()); continue
        sel=re.sub(r'/\*.*?\*/','',m.group(3),flags=re.S).strip()
        if not sel or SKIP.search(sel): continue
        decs=[]
        for d in m.group(4).split(';'):
            if ':' not in d: continue
            p,v=d.split(':',1); p=p.strip(); nv=mapv(p,v.strip())
            if nv: decs.append(f'{p}:{nv}')
        if not decs: continue
        sels=','.join(('.pr-stage.pr-day'+x.strip()[len('.pr-stage'):]) if x.strip().startswith('.pr-stage') else '.pr-stage.pr-day '+x.strip() for x in sel.split(','))
        out.append((media,f'{sels}{{{";".join(decs)}}}'))
walk(s,None)
lines=[MARK,'/* The practice stage in light mode (pr-day, set from the app\'s theme in 99-present.js): every dark surface and light text of the',
 '   stage swapped for the app\'s own light colours. Slides, and the chips and buttons laid over a slide or video, keep their look.',
 '   Written by scripts/present-light.py from the rules above: run it again after changing a colour there */',
 '.pr-stage.pr-day{color-scheme:light}',
 '.pr-stage.pr-day .pr-card .pr-step,.pr-stage.pr-day .pr-th.on .pr-th-t{color:var(--ink)}',
 '.pr-stage.pr-day .pr-frame{box-shadow:0 18px 44px rgba(20,30,50,.18)}',
 '.pr-stage.pr-day :is(.pr-plan-btn,.pr-plan .btn,.pr-card .btn){color:var(--ink)}',
 '/* (the coloured Plan button stays coloured: placed after the generated rules for buttons) */']
TAIL=['.pr-stage.pr-day .pr-nav-next{border:0;background:var(--pc,var(--accent,#7A4FD6));color:#fff}',
 '.pr-stage.pr-day .pr-pace.p-ok,.pr-stage.pr-day .pr-pace.p-ahead{color:#13703F;background:rgba(46,158,107,.16)}',
 '.pr-stage.pr-day .pr-pace.p-behind{color:#8A5200;background:rgba(232,163,58,.2)}',
 '.pr-stage.pr-day .pr-pace.p-over{color:#B42318;background:rgba(224,86,91,.16)}',
 '.pr-stage.pr-day .pr-rec{color:#B42318;background:rgba(224,86,91,.14)}',
 '.pr-stage.pr-day .pr-hero,.pr-stage.pr-day .pr-hero.btn,.pr-stage.pr-day .pr-card .pr-hero.btn:hover{background:var(--pc-grad) border-box no-repeat;color:var(--pc-ink);border-color:transparent}']
for media,r in out:
    lines.append(f'{media}{{{r}}}' if media else r)
open(P,'w').write(s.rstrip()+'\n'+'\n'.join(lines+TAIL)+'\n')
print(len(out),'rules')
