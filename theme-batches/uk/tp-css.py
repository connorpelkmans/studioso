# The recipe for tp.css (like sound.py for sound.mp3): python3 theme-batches/uk/tp-css.py writes it from a few small drawings.
# Every colour of the card is here, light first, then dark.
import os, re
L = dict(paper='#F6F0DF', grad='linear-gradient(180deg,#EDEBDB 0%,#FBF5E6 45%,#F6EBD0 100%)', edge='#DCD1B6', shadow='rgba(30,59,71,.14)', ink='#1B2E37', label='#9E2620', hint='#33474F',
         red='#C8352B', redDk='#96252A', redHi='#E05B45', cream='#F4EAD2', key='#1E3B47', must='#E3A73E', gilt='#F4C869', stone='#C3B591', inside='#BCA981', fur='#C9793F',
         pane='#86A5A8', pane2='#E9EFE6', sign='#FBF3DD', glass='#86A5A8', wet=.34, road='#A9B9B4', pave='#DDD5BC', kerb='#F1E7CD', line='#C5BC9F', cloud='#B9C8C4', cloudDk='#A3B6B6', rain='#7F9BA0')
D = dict(paper='#0F2730', grad='linear-gradient(180deg,#0C222B 0%,#14404B 100%)', edge='#274852', shadow='rgba(4,20,26,.45)', ink='#F6EFDC', label='#F2B352', hint='#C9D8CC',
         red='#A62D28', redDk='#6A2025', redHi='#D25A3E', cream='#8FA596', key='#06171E', must='#EFAA45', gilt='#FFD684', stone='#436A6D', inside='#F4BC5C', fur='#A8693A',
         pane='#F2B352', pane2='#FFE09A', sign='#FFE9B4', glass='#F2B352', wet=.5, road='#163943', pave='#22484F', kerb='#456B6E', line='#15363E', cloud='#1B454F', cloudDk='#173F49', rain='#4B7D80')
def enc(s):
    s=re.sub(r'\s+',' ',s).replace('> <','><').strip()
    return 'url("data:image/svg+xml,'+s.replace('"',"'").replace('%','%25').replace('#','%23').replace('<','%3C').replace('>','%3E')+'")'
def svg(vb,b): return enc(f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{vb}'>{b}</svg>")
def box(c):
    R,RD,RH,g,g2,sg,key=c['red'],c['redDk'],c['redHi'],c['pane'],c['pane2'],c['sign'],c['key']
    s=f"<path d='M3 116L5 111H57V120H3Z' fill='{c['stone']}'/>"
    s+=f"<path d='M8 112V19L5 18V12Q13 10 15 6Q29 -1 45 6Q48 10 56 12V18L54 19V112Z' fill='{R}'/><path d='M46 112V19H54V112ZM15 6Q29 -1 45 6L43 8Q29 2 17 8Z' fill='{RD}'/><path d='M8 112V19H11V112Z' fill='{RH}'/>"
    s+=f"<path d='M11 12H50V18H11Z' fill='{sg}'/><text x='30.5' y='17' text-anchor='middle' font-family='Arial,sans-serif' font-weight='700' font-size='5' textLength='34' lengthAdjust='spacingAndGlyphs' fill='{key}'>TELEPHONE</text>"
    s+=f"<path d='M14 23H48V92H14Z' fill='{RD}'/>"
    for r in range(8):
        y=25+r*8.2
        for i,(x,w) in enumerate(((16,5),(22.5,17),(41,5))):
            s+=f"<path d='M{x} {y:.1f}h{w}v6.8h-{w}z' fill='{g2 if (r*3+i)%5 in(1,3) else g}'/>"
    s+=f"<path d='M26 25V44Q30 50 27 58' fill='none' stroke='{key}' stroke-width='1.4'/><path d='M24.6 57L29 58.6L28 62L26.8 66L28 67L26.6 70L22 68Q21.6 61 24.6 57Z' fill='{key}'/>"
    s+=f"<path d='M16 96H46V107H16Z' fill='none' stroke='{RD}' stroke-width='1.6'/><path d='M44 58V63' stroke='{c['gilt']}' stroke-width='2'/>"
    return s
def bus(c):
    R,RD,RH,g,key,cr=c['red'],c['redDk'],c['redHi'],c['glass'],c['key'],c['cream']
    s=f"<path d='M-4 62V10Q-4 4 4 4L92 5Q99 5 99 12V62Z' fill='{R}'/><path d='M-4 10Q-4 4 4 4L92 5Q99 5 99 11L-4 9Z' fill='{RH}'/><path d='M-4 28H99V34H-4Z' fill='{cr}'/><path d='M-4 54H78V62H-4Z' fill='{RD}'/>"
    for x in (2,18,34,50): s+=f"<path d='M{x} 13h13v12h-13z' fill='{g}'/><path d='M{x} 38h13v12h-13z' fill='{g}'/>"
    s+=f"<path d='M66 13h14v12h-14zM83 13H91Q95 13 95 17V25H83Z' fill='{g}'/><path d='M66 38h9v12h-9z' fill='{g}'/><path d='M79 36H95V64H79Z' fill='{c['inside']}'/><path d='M79 36H86Q84 50 79 58Z' fill='{RD}'/><path d='M94 36V64' stroke='{c['gilt'] if c is D else c['must']}' stroke-width='1.8'/><path d='M78 62H99V66H78Z' fill='{key}'/>"
    s+=f"<path d='M22 25V20L21 16L23.6 18H26.4L29 16L28 20V25Z' fill='{c['fur']}'/><path d='M53 25Q52 17 57 17Q62 17 61 25Z' fill='{key}'/><path d='M53.4 21L50 22L53.4 23Z' fill='{c['must']}'/>"
    s+=f"<path d='M85 47Q85 41 89.6 41Q93.6 41.4 93 48V64H85Z' fill='{key}'/><circle cx='89' cy='43.4' r='3' fill='{cr}'/><path d='M86 42Q89 38 92.4 41.6Z' fill='{key}'/>"
    s+=f"<path d='M-4 62H76V65H-4Z' fill='{key}'/>"
    for x in (8,66): s+=f"<circle cx='{x}' cy='63' r='9' fill='{key}'/><circle cx='{x}' cy='63' r='4.4' fill='{cr}'/><circle cx='{x}' cy='63' r='1.8' fill='{R}'/>"
    # the wet pavement makes strips of it
    for y,h,x,w in ((79,2.2,-4,96),(83,3,-2,101),(88,2,3,94),(92,3,-4,99)): s+=f"<path d='M{x} {y}h{w}v{h}h-{w-3}z' fill='{R}' opacity='{c['wet']}'/>"
    for y in (83.4,92.6):
        for x in (8,28,48,70): s+=f"<path d='M{x} {y}h11v1.8h-11z' fill='{g}' opacity='.75'/>"
    return s
def ground(c):
    a,b,k,l=c['road'],c['pave'],c['kerb'],c['line']
    return f"<path d='M0 0H160V40H0Z' fill='{b}'/><path d='M0 0H160V8H0Z' fill='{a}'/><path d='M0 8H160V11H0Z' fill='{k}'/><path d='M0 11H160V12H0Z' fill='{l}'/><path d='M0 24H160M30 12L22 24M92 12L90 24M146 12L154 24M58 24L48 40M124 24L130 40' stroke='{l}' stroke-width='1' fill='none'/>"
def cloud(c):
    a,b,r=c['cloud'],c['cloudDk'],c['rain']
    s=f"<path d='M6 34Q24 31 32 24Q40 18 50 22Q58 6 78 6Q96 6 104 16Q118 8 140 14V-4H142V38Q120 33 100 38Q80 32 58 36Q30 32 6 34Z' fill='{a}'/><path d='M36 33Q60 28 74 30Q96 22 140 26V38Q120 33 100 38Q80 32 58 36Q46 34 36 33Z' fill='{b}'/>"
    s+=f"<path d='M62 44L58 54M78 42L72 57M92 45L88 55M106 43L99 60M120 42L115 54M134 45L128 60M70 60L67 67M112 61L109 68' stroke='{r}' stroke-width='1.5' stroke-linecap='round' fill='none'/>"
    return s
def face(sel,c):
    arts=[svg('0 0 60 121',box(c)),svg('0 0 100 96',bus(c)),svg('0 0 142 70',cloud(c)),svg('0 0 160 40',ground(c))]
    return (f"{sel}{{background-color:{c['paper']};background-image:{','.join(arts)},{c['grad']};background-size:46px 93px,84px 81px,128px 63px,160px 40px,100% 100%;"
        "background-position:right 12px bottom 9px,left -20px bottom 0,right -2px top -2px,left 0 bottom 0,0 0;background-repeat:no-repeat,no-repeat,no-repeat,repeat-x,no-repeat;"
        f"border:2px solid {c['edge']};border-radius:14px;color:{c['ink']};box-shadow:0 12px 30px {c['shadow']}}}")
def words(sel,c,pads):
    return [f"{sel} .face-label{{color:{c['label']}"+(";letter-spacing:.12em;text-transform:uppercase" if pads else "")+"}", f"{sel} .face-hint{{color:{c['hint']}"+(";padding:0 70px 0 90px" if pads else "")+"}", f"{sel} .face-text{{color:{c['ink']}"+(";padding:0 46px" if pads else "")+"}"]
DK='[data-theme="dark"] '
o=["/* Theme Collections, New Theme Ideas batch uk flashcard style: a telephone box at the right, a bus leaving at the left, wet pavement along the bottom (made by tp-css.py) */",
face('.cs-tp-uk .face',L),*words('.cs-tp-uk',L,True),face(DK+'.cs-tp-uk .face',D),*words(DK+'.cs-tp-uk',D,False),
'.cs-demo.cs-tp-uk .face,'+DK+'.cs-demo.cs-tp-uk .face{background-size:22px 44.4px,42px 40.3px,62px 30.5px,80px 20px,100% 100%;background-position:right 6px bottom 4px,left -11px bottom 0,right -2px top -2px,left 0 bottom 0,0 0}',
".cs-demo.cs-tp-uk .face-text{padding:0 14px}"]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tp.css'),'w').write('\n'.join(o)+'\n')
