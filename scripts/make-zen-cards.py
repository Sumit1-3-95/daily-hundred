# Watercolour paintings for the daily Zen cards (portrait) and the "better together" onboarding page.
# Run: python3 scripts/make-zen-cards.py → public/art/zc-*.svg, zen-together.svg, ob-*.svg
import os, math
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
PAPER, INK, SHU = '#FBFAF7', '#262A40', '#E0604E'
C = dict(ai='#4A6FA5', sky='#8FB3D9', matcha='#7E9C5C', moss='#A9BF8A', ochre='#D9A54A', sakura='#E7A9B0',
         shu='#D46A4F', plum='#8C6A9E', ink='#5A5753', sand='#D8C3A0', teal='#5E9C96', gold='#D4A437')

def defs(seed):
    return (f'<defs><filter id="w" x="-20%" y="-20%" width="140%" height="140%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="{seed}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>'
            f'<feGaussianBlur in="d" stdDeviation="1.4" result="b"/>'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="{seed + 3}" result="g"/>'
            f'<feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.45 1.12" result="ga"/>'
            f'<feComposite in="b" in2="ga" operator="in"/></filter>'
            f'<filter id="k" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="{seed + 7}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>'
            f'<filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="{seed}"/>'
            f'<feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.05 0"/></filter></defs>')
def wash(shape, color, op=.55): return f'<g filter="url(#w)" opacity="{op}">{shape.replace("FILL", color)}</g>'
def ink(d, w=3, op=.9, fill='none', color=INK): return f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}" filter="url(#k)"/>'
P = lambda d: f'<path d="{d}" fill="FILL"/>'
O = lambda cx, cy, r: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="FILL"/>'
E = lambda cx, cy, rx, ry: f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="FILL"/>'

def card(seed, body, W=300, H=360):
    seal = (f'<g transform="translate({W - 34} {H - 36}) rotate(-4)" opacity=".9"><rect width="18" height="18" rx="2" fill="{SHU}"/>'
            f'<path d="M5 5h8M9 5v8M5 13h8" stroke="{PAPER}" stroke-width="1.6" stroke-linecap="round"/></g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">{defs(seed)}'
            f'<rect width="{W}" height="{H}" fill="{PAPER}"/><rect width="{W}" height="{H}" filter="url(#p)"/>{body}{seal}</svg>')

A = {}
# 1. enso: one brush circle, a soft sun behind
A['zc-enso'] = card(71, wash(O(150, 160, 96), C['ochre'], .28) + wash(O(176, 140, 40), C['shu'], .35)
    + ink('M92 104C120 70 190 66 220 104S238 206 188 236 96 240 74 196 70 130 96 100', 14, .82)
    + ink('M96 100c-4 4-6 8-8 12', 7, .6) + wash(P('M-10 300c80-20 180-20 320 0V370H-10z'), C['sand'], .35))
# 2. stone garden: raked sand, three stones, moss
A['zc-garden'] = card(72, wash(P('M-10 -10h320v150H-10z'), C['moss'], .22)
    + ''.join(ink(f'M-10 {y}C60 {y - 6} 120 {y + 6} 180 {y}S260 {y - 6} 310 {y}', 1.6, .35) for y in range(170, 360, 14))
    + wash(E(96, 210, 40, 22), C['ink'], .5) + ink('M58 214c8-24 56-30 76-6', 2.6, .7)
    + wash(E(210, 260, 26, 15), C['ink'], .45) + wash(E(180, 300, 16, 9), C['ink'], .4)
    + ''.join(ink(f'M{96 + 56 * math.cos(a):.0f} {210 + 34 * math.sin(a):.0f}', 0, 0) for a in [0])
    + ink('M44 210c0 26 104 30 104 0M30 210c0 40 132 44 132 0', 1.4, .4) + wash(E(60, 120, 50, 22), C['matcha'], .45))
# 3. pine on a cliff over mist
A['zc-pine'] = card(73, wash(P('M-10 -10h320v200H-10z'), C['sky'], .25) + wash(O(220, 90, 30), C['ochre'], .5)
    + wash(P('M-10 300C40 250 80 200 120 220s60 60 70 150H-10z'), C['ink'], .45)
    + wash(P('M-10 260c90-20 210-30 320 -10v120H-10z'), PAPER, .9)
    + ink('M96 230c10-40 30-70 70-96', 6, .85) + ink('M120 180c30-6 60-4 90 6M140 150c24-4 48 0 70 8M100 208c-20-4-40 0-56 8', 3, .8)
    + wash(E(176, 182, 40, 12), C['matcha'], .75) + wash(E(196, 154, 30, 10), C['matcha'], .75) + wash(E(84, 210, 28, 9), C['matcha'], .75)
    + wash(P('M-10 300c100-14 200-14 320 0v70H-10z'), C['ai'], .3))
# 4. torii gate in water, evening
A['zc-torii'] = card(74, wash(P('M-10 -10h320v220H-10z'), C['sakura'], .35) + wash(O(210, 110, 36), C['shu'], .5)
    + wash(P('M-10 210h320v160H-10z'), C['ai'], .35)
    + wash(P('M84 120h132l-8 12H92z'), C['shu'], .9) + wash(P('M96 146h108v8H96z'), C['shu'], .85)
    + wash(P('M110 130h10v100h-10zM180 130h10v100h-10z'), C['shu'], .9)
    + wash(P('M110 232h10v60h-10zM180 232h10v60h-10z'), C['shu'], .3) + ink('M30 250c30-4 60-4 90 0M170 270c30-4 60-4 100 0', 1.4, .4))
# 5. kintsugi tea bowl
A['zc-kintsugi'] = card(75, wash(O(150, 170, 110), C['sand'], .3)
    + wash(P('M70 160h160c0 60-30 100-80 100S70 220 70 160z'), C['teal'], .55) + ink('M66 158h168c0 64-34 104-84 104S66 222 66 158z', 3, .85)
    + ink('M80 160c0-8 140-8 140 0', 2, .6) + ink('M126 262l10 14h28l10-14', 2.6, .8)
    + ink('M150 162l-8 24 14 18-10 22 6 30', 3.4, 1, color=SHU) + ink('M150 162l-8 24 14 18-10 22 6 30', 2.2, 1, color=C['gold'])
    + ink('M190 180l-10 14 6 16', 2, 1, color=C['gold']) + ink('M110 90c4-10 0-18-4-26M130 84c4-10 0-18-4-26', 1.6, .4))
# 6. bamboo and moon
A['zc-bamboo'] = card(76, wash(P('M-10 -10h320v380H-10z'), C['matcha'], .18) + wash(O(200, 96, 46), '#FFF3C9', .95) + ink('M200 50a46 46 0 1 0 1 0', 1.4, .35)
    + ''.join(ink(f'M{x} 370C{x + 3} 260 {x - 3} 150 {x} {y}', 6, .75) + ''.join(ink(f'M{x - 5} {yy}q5 -2 10 0', 4, .7) for yy in range(y + 40, 360, 60))
              + wash(E(x + 18, y + 30, 20, 5), C['matcha'], .85) + wash(E(x - 16, y + 80, 18, 4), C['matcha'], .8) for x, y in [(60, 40), (96, 100), (250, 160)]))
# 7. a winding path up the hill to a small temple
A['zc-path'] = card(77, wash(P('M-10 -10h320v200H-10z'), C['ochre'], .22) + wash(O(230, 70, 26), C['shu'], .55)
    + wash(P('M-10 220C60 150 150 110 220 140s80 40 100 30v200H-10z'), C['moss'], .5)
    + wash(P('M-10 290c80-30 180-40 320-20v100H-10z'), C['matcha'], .55)
    + ink('M120 370c40-40-30-60 20-100s60-40 40-80 40-30 50-44', 3, .55)
    + wash(P('M196 112h34l-6 -12h-22z'), C['ink'], .7) + wash(P('M200 112h26v14h-26z'), C['shu'], .6) + ink('M190 112h46', 2.4, .8))

# together: two people walking up a hill, hand in hand, toward the sun
def fig(x, y, s=1, c=INK, lean=0, dress=False):
    body = ('M-1 -28c-4 0-6 4-6 8l-6 24h26l-6-24c0-4-2-8-6-8z' if dress else 'M-1 -28c-5 0-7 4-7 9v19h14v-19c0-5-2-9-7-9z')
    legs = 'M-3 4l-3 12M4 4l3 12' if dress else 'M-4 0l-3 16M4 0l3 16'
    return (f'<g transform="translate({x} {y}) scale({s}) rotate({lean})" filter="url(#k)">'
            f'<circle cx="0" cy="-35" r="6" fill="{c}" opacity=".92"/><path d="{body}" fill="{c}" opacity=".88"/>'
            f'<path d="{legs}" stroke="{c}" stroke-width="3.4" stroke-linecap="round" opacity=".9"/></g>')
TOG = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">{defs(81)}'
       f'<rect width="400" height="240" fill="{PAPER}"/><rect width="400" height="240" filter="url(#p)"/>'
       + wash('<rect x="-10" y="-10" width="420" height="170" fill="FILL"/>', C['sakura'], .3) + wash(O(300, 70, 34), C['shu'], .6)
       + wash(P('M-20 170C80 120 200 90 300 96s100 20 140 30V260H-20z'), C['ai'], .35)
       + wash(P('M-20 200C90 150 190 128 270 132s110 28 150 40V260H-20z'), C['moss'], .55)
       + wash(P('M-20 230c120-30 260-40 440-20V260H-20z'), C['matcha'], .55)
       + ink('M40 240c60-40 120-70 190-96', 2.2, .4)
       + fig(196, 140, 1.1, lean=-6) + fig(216, 135, 1.0, lean=-6, c='#7A3E48', dress=True) + ink('M203 122q4 3 8 0', 3, .9)
       + ink('M330 40c6-4 10-4 14 0M352 32c5-3 8-3 11 0', 1.6, .5)
       + f'<g transform="translate(362 206) rotate(-4)" opacity=".9"><rect width="18" height="18" rx="2" fill="{SHU}"/>'
         f'<path d="M5 5h8M9 5v8M5 13h8" stroke="{PAPER}" stroke-width="1.6" stroke-linecap="round"/></g></svg>')
A['zen-together'] = TOG
for n, s in A.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s)
print(len(A), 'paintings')
