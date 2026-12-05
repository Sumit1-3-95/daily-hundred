# Zen watercolor art: washi paper, soft pigment washes, a few sumi-ink strokes and a small red seal.
# Run: python3 scripts/make-zen-art.py  → public/art/*.svg (replaces the habit pictures) + zen-hero.svg
import os, random

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
os.makedirs(OUT, exist_ok=True)
PAPER, INK, SHU = '#FBFAF7', '#262A40', '#E0604E'
C = dict(ai='#4A6FA5', sky='#8FB3D9', matcha='#7E9C5C', moss='#A9BF8A', ochre='#D9A54A', sakura='#E7A9B0',
         shu='#D46A4F', plum='#8C6A9E', ink='#5A5753', sand='#D8C3A0', teal='#5E9C96')

def defs(seed):
    return (f'<defs>'
            f'<filter id="w" x="-20%" y="-20%" width="140%" height="140%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="{seed}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G" result="d"/>'
            f'<feGaussianBlur in="d" stdDeviation="1.2" result="b"/>'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="{seed + 3}" result="g"/>'
            f'<feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.45 1.12" result="ga"/>'
            f'<feComposite in="b" in2="ga" operator="in"/></filter>'
            f'<filter id="k" x="-10%" y="-10%" width="120%" height="120%">'
            f'<feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="{seed + 7}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>'
            f'<filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="{seed}"/>'
            f'<feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.05 0"/></filter>'
            f'</defs>')

def wash(shape, color, op=0.55):
    return f'<g filter="url(#w)" opacity="{op}">{shape.replace("FILL", color)}</g>'

def ink(d, w=3.2, op=0.9, fill='none'):
    return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}" filter="url(#k)"/>'

def seal(x=98, y=134, ch=''):
    return (f'<g transform="translate({x} {y}) rotate(-4)" opacity=".88"><rect width="13" height="13" rx="1.5" fill="{SHU}"/>'
            f'<path d="M3.5 4h6M6.5 4v6M3.5 9.5h6" stroke="{PAPER}" stroke-width="1.3" stroke-linecap="round"/></g>')

def art(seed, bg_wash, body, extra=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">{defs(seed)}'
            f'<rect width="120" height="160" fill="{PAPER}"/><rect width="120" height="160" filter="url(#p)"/>'
            f'{bg_wash}{body}{extra}{seal()}</svg>')

circle = lambda cx, cy, r: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="FILL"/>'
ellipse = lambda cx, cy, rx, ry: f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="FILL"/>'
pathf = lambda d: f'<path d="{d}" fill="FILL"/>'
hills = lambda y, amp=10: pathf(f'M-10 {y}C20 {y - amp} 40 {y - amp * 1.6} 64 {y - amp * .4}S110 {y - amp * 1.2} 130 {y - amp * .6}V170H-10z')

A = {}
A['water'] = art(11, wash(circle(60, 70, 46), C['sky'], .5) + wash(hills(128, 6), C['ai'], .35),
    wash(pathf('M40 72h40l-4 46a6 6 0 0 1-6 5H50a6 6 0 0 1-6-5z'), C['ai'], .45)
    + ink('M36 52h48l-6 68a7 7 0 0 1-7 6H49a7 7 0 0 1-7-6z') + ink('M42 74c8 4 14-3 22 0s12 3 16 0', 2.2, .7)
    + ink('M18 138c10-4 18 4 28 0s18-4 28 0 18 4 28 0', 1.8, .55) + ink('M96 46c3 5 5 8 5 11a5 5 0 0 1-10 0c0-3 2-6 5-11z', 2.2, .8))
A['protein'] = art(12, wash(circle(58, 74, 44), C['ochre'], .45) + wash(ellipse(80, 50, 24, 18), C['sakura'], .35),
    wash(pathf('M42 74h36l-4 44H46z'), C['sand'], .7) + ink('M40 60h40l-5 60a5 5 0 0 1-5 4H50a5 5 0 0 1-5-4z')
    + ink('M38 60c0-12 8-18 22-18s22 6 22 18z', 3) + ink('M56 42l10-14', 3) + ink('M48 86h24M48 98h18', 2, .55))
A['workout'] = art(13, wash(circle(62, 78, 42), C['shu'], .4) + wash(hills(132, 8), C['sand'], .5),
    wash(circle(60, 92, 22), C['ink'], .35) + ink('M38 92a22 22 0 1 0 44 0a22 22 0 1 0-44 0') + ink('M48 74c0-14 24-14 24 0', 4)
    + ink('M50 74v4M70 74v4', 3) + ink('M18 136h84', 1.8, .5))
A['read'] = art(14, wash(circle(64, 66, 44), C['ai'], .4) + wash(ellipse(40, 118, 34, 16), C['matcha'], .35),
    wash(pathf('M22 100l38-10 38 10V62L60 52 22 62z'), PAPER, .9) + ink('M22 102l38-10 38 10V62L60 52 22 62z') + ink('M60 52v40', 2.4)
    + ink('M30 70l22-5M30 79l22-5M68 65l22 5M68 74l22 5', 1.8, .6)
    + wash(ellipse(92, 30, 5, 3), C['sakura'], .8) + wash(ellipse(26, 36, 4, 2.5), C['sakura'], .8) + wash(ellipse(100, 120, 4, 2.5), C['sakura'], .7))
A['steps'] = art(15, wash(hills(96, 18), C['moss'], .55) + wash(hills(128, 10), C['matcha'], .5) + wash(circle(88, 34, 14), C['shu'], .55),
    ink('M30 148c10-20 30-32 46-44s20-26 22-40', 2, .5)
    + ink('M44 128c-4-6-2-14 4-14s6 8 2 14z', 2.2, .85, INK) + ink('M62 110c-4-6-2-14 4-14s6 8 2 14z', 2.2, .85, INK)
    + ink('M76 92c-3-5-2-11 3-11s5 6 2 11z', 2, .8, INK))
A['sleep'] = art(16, wash(f'<rect x="-5" y="-5" width="130" height="120" fill="FILL"/>', C['ai'], .55) + wash(hills(130, 10), C['plum'], .35),
    wash(circle(66, 58, 24), '#F6E7C1', .95) + wash(circle(78, 50, 22), C['ai'], .9)
    + ink('M24 30l2 4 4 2-4 2-2 4-2-4-4-2 4-2z', 1.4, .7) + ink('M96 96l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z', 1.2, .7)
    + ink('M14 138c14-8 30-8 46 0s32 8 46 0', 1.8, .5))
A['jobs'] = art(17, wash(circle(60, 76, 44), C['teal'], .4) + wash(ellipse(86, 46, 20, 14), C['ochre'], .45),
    wash(pathf('M26 72h68v40H26z'), C['sand'], .75) + ink('M24 68h72v46H24z') + ink('M48 68v-8h24v8', 3) + ink('M24 86h72', 2)
    + wash(circle(60, 88, 6), C['shu'], .9) + ink('M86 126l14-14', 3) + ink('M84 128l4-2', 3))
A['meditate'] = art(18, wash(circle(60, 76, 46), C['sakura'], .45) + wash(hills(134, 8), C['moss'], .4),
    ink('M60 34a40 40 0 1 1-36 22', 6, .85) + ink('M60 34a40 40 0 1 1-36 22', 2, .4)
    + wash(circle(60, 66, 8), C['ink'], .55) + wash(pathf('M44 104c4-18 28-18 32 0z'), C['ink'], .45))
A['plant'] = art(19, wash(circle(56, 70, 44), C['matcha'], .45) + wash(hills(136, 6), C['moss'], .5),
    ink('M44 150V30M44 70l-1 0M44 100h0', 3.4) + ink('M62 150V46', 3) + ink('M44 70h-3M44 104h-3M62 88h3M62 118h3', 4)
    + ink('M44 48c10-8 22-8 30-4M62 62c-10-6-20-4-28 2M44 86c14-4 22 0 28 6', 2.2, .75))
A['routine'] = art(20, wash(f'<rect x="-5" y="-5" width="130" height="90" fill="FILL"/>', C['ochre'], .35) + wash(circle(60, 74, 22), C['shu'], .75)
    + wash(hills(104, 26), C['ai'], .45) + wash(hills(130, 14), C['ink'], .35), ink('M10 92c16-10 30-28 40-28s20 16 30 16 22-14 32-14', 1.8, .5))
A['write'] = art(21, wash(circle(60, 76, 44), C['sand'], .55) + wash(ellipse(44, 112, 30, 14), C['ink'], .25),
    wash(pathf('M30 104c10-10 40-12 56-2'), C['ink'], .7) + ink('M86 30L56 96', 5) + ink('M56 96l-5 9 9-4', 3, .9, INK)
    + ink('M28 112c14-8 30-10 50-6', 2.4, .7))
A['laundry'] = art(22, wash(circle(60, 70, 44), C['sky'], .45),
    ink('M10 42c30 10 70 10 100 0', 2) + wash(pathf('M30 44l-8 22 10 4v40h30V70l10-4-8-22-10 4-12 0z'), C['shu'], .55)
    + ink('M30 44l-8 22 10 4v40h30V70l10-4-8-22') + wash(pathf('M78 46h22v34H78z'), C['ai'], .5) + ink('M78 46h22v34H78z', 2.4))
A['supplements'] = art(23, wash(circle(60, 76, 44), C['matcha'], .4),
    wash(ellipse(60, 104, 30, 10), C['sand'], .7) + ink('M30 102c4 18 56 18 60 0', 3) + ink('M30 102h60', 2)
    + wash(ellipse(50, 96, 7, 4), C['shu'], .8) + wash(ellipse(64, 94, 7, 4), C['ochre'], .8) + wash(ellipse(72, 99, 6, 3.5), C['ai'], .7))
A['todo'] = art(24, wash(circle(60, 74, 44), C['sand'], .55),
    wash(pathf('M32 36h56v84H32z'), PAPER, .95) + ink('M32 36h56v84H32z') + ink('M40 58l6 6 12-14', 4) + ink('M40 84h30M40 98h22', 2, .55))
A['closeday'] = art(25, wash(f'<rect x="-5" y="-5" width="130" height="170" fill="FILL"/>', C['ai'], .35) + wash(circle(60, 82, 30), C['ochre'], .55),
    wash(pathf('M44 62h32l4 40H40z'), C['shu'], .7) + ink('M44 62h32l4 40H40z') + ink('M46 56h28M48 108h24M60 40v16', 2.4))
A['weight'] = art(26, wash(circle(60, 76, 44), C['teal'], .35) + wash(hills(134, 6), C['sand'], .5),
    wash(ellipse(60, 118, 26, 9), C['ink'], .5) + wash(ellipse(60, 98, 20, 8), C['ink'], .45) + wash(ellipse(60, 81, 14, 7), C['ink'], .4)
    + wash(ellipse(60, 67, 9, 5), C['ink'], .4) + ink('M34 118a26 9 0 1 0 52 0a26 9 0 1 0-52 0', 2))
A['eaten'] = art(27, wash(circle(60, 74, 44), C['ochre'], .35),
    wash(pathf('M30 84h60c0 22-14 32-30 32S30 106 30 84z'), C['shu'], .55) + ink('M28 84h64c0 24-15 34-32 34S28 108 28 84z')
    + wash(ellipse(60, 80, 26, 8), PAPER, .9) + ink('M74 40L54 78M86 44L62 80', 2.6))
A['burned'] = art(28, wash(circle(60, 80, 40), C['shu'], .55),
    wash(pathf('M60 40c8 18 26 26 26 46a26 26 0 0 1-52 0c0-12 6-20 12-24 0 10 4 14 10 14 0-14-4-24 4-36z'), C['ochre'], .7)
    + ink('M60 40c8 18 26 26 26 46a26 26 0 0 1-52 0c0-12 6-20 12-24 0 10 4 14 10 14 0-14-4-24 4-36z', 2.6))
A['deficit'] = A['burned']
A['protein-shake'] = A['protein']

# hero painting: mountains, mist, red sun, pine branch
A['zen-hero'] = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">{defs(31)}'
    f'<rect width="400" height="220" fill="{PAPER}"/><rect width="400" height="220" filter="url(#p)"/>'
    + wash(f'<rect x="-10" y="-10" width="420" height="140" fill="FILL"/>', C['sakura'], .18)
    + wash(circle(292, 74, 30), C['shu'], .78)
    + wash('<path d="M-20 150C40 110 80 70 130 92s70-46 120-30 80 46 170 20V240H-20z" fill="FILL"/>', C['ai'], .32)
    + wash('<path d="M-20 172C50 140 110 128 170 146s110-30 170-10 70 20 90 10V240H-20z" fill="FILL"/>', C['ink'], .30)
    + wash('<path d="M-20 196C70 182 150 176 230 188s120 4 190-6V240H-20z" fill="FILL"/>', C['matcha'], .35)
    + ink('M14 40c40 6 70 18 104 40', 3.2, .85) + ink('M44 46c-6 10-6 18-2 26M70 56c-4 10-2 18 2 24M96 68c0 8 2 14 8 18', 2.2, .7)
    + ''.join(wash(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="FILL" transform="rotate({r} {x} {y})"/>', C['matcha'], .75)
              for x, y, rx, ry, r in [(40, 58, 10, 4, 40), (52, 50, 9, 3.5, -20), (66, 70, 10, 4, 30), (80, 62, 9, 3.5, -30), (100, 82, 10, 4, 35), (90, 74, 8, 3, -10)])
    + ink('M260 128c10-4 20-4 30 0M300 120c8-3 14-3 20 0', 1.6, .4)
    + f'<g transform="translate(362 186) rotate(-4)" opacity=".9"><rect width="18" height="18" rx="2" fill="{SHU}"/>'
      f'<path d="M5 5h8M9 5v8M5 13h8" stroke="{PAPER}" stroke-width="1.6" stroke-linecap="round"/></g></svg>')

for n, s in A.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s)
print('wrote', len(A))

# full-screen backgrounds: a light watercolour sunrise and a night sky
def petal(x, y, r, c):
    return f'<ellipse cx="{x}" cy="{y}" rx="7" ry="4" transform="rotate({r} {x} {y})" fill="{c}"/>'
rnd = random.Random(8)
petals = ''.join(petal(rnd.randint(10, 380), rnd.randint(60, 760), rnd.randint(0, 180), rnd.choice(['#F7B7C3', '#F4A5B5', '#FBC9D3'])) for _ in range(18))
def big(shape, color, op): return wash(shape, color, op)
LIGHT = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">{defs(41)}'
      f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE3DA"/><stop offset=".35" stop-color="#EFE6FA"/><stop offset=".7" stop-color="#E2ECFB"/><stop offset="1" stop-color="#E6F4EE"/></linearGradient></defs>'
      f'<rect width="390" height="844" fill="url(#sky)"/>'
      + big('<ellipse cx="310" cy="60" rx="200" ry="140" fill="FILL"/>', '#FFB59E', .45)
      + big('<ellipse cx="40" cy="190" rx="220" ry="130" fill="FILL"/>', '#B9C8FF', .45)
      + big(circle(306, 104, 38), '#FF8A6E', .55)
      + big('<ellipse cx="120" cy="360" rx="160" ry="60" fill="FILL"/>', '#FFFFFF', .55)
      + big('<ellipse cx="300" cy="420" rx="140" ry="50" fill="FILL"/>', '#FFFFFF', .5)
      + big('<path d="M-20 640C40 590 90 560 150 590s90-70 150-50 70 40 120 20V900H-20z" fill="FILL"/>', '#8FA3E8', .45)
      + big('<path d="M-20 700C60 670 130 660 200 680s120-30 210-15V900H-20z" fill="FILL"/>', '#7FC9B0', .45)
      + big('<path d="M-20 770C80 750 160 745 230 760s120-10 180-5V900H-20z" fill="FILL"/>', '#A7DDB9', .5)
      + f'<g filter="url(#w)" opacity=".75">{petals}</g>'
      + ink('M-6 30c50 10 90 26 130 52', 3, .45) + ink('M36 38c-6 10-6 18-2 26M70 50c-4 10-2 18 2 24', 2, .35)
      + ''.join(big(f'<ellipse cx="{x}" cy="{y}" rx="9" ry="4" transform="rotate({r} {x} {y})" fill="FILL"/>', '#F49AAE', .8)
                for x, y, r in [(40, 64, 40), (54, 56, -20), (70, 76, 30), (86, 68, -30), (104, 86, 35)])
      + '</svg>')
stars = ''.join(f'<circle cx="{rnd.randint(5, 385)}" cy="{rnd.randint(5, 520)}" r="{rnd.choice([0.8, 1, 1.3, 1.6])}" fill="#FFFFFF" opacity="{rnd.choice([.35, .5, .7, .9])}"/>' for _ in range(70))
DARK = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">{defs(43)}'
      f'<defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1030"/><stop offset=".5" stop-color="#1A1C47"/><stop offset="1" stop-color="#16243A"/></linearGradient>'
      f'<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".32"/><stop offset=".35" stop-color="#FFE9A8" stop-opacity=".1"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>'
      f'<rect width="390" height="844" fill="url(#nsky)"/>{stars}'
      + big('<ellipse cx="80" cy="200" rx="220" ry="140" fill="FILL"/>', '#5B4BC4', .35)
      + big('<ellipse cx="330" cy="360" rx="200" ry="120" fill="FILL"/>', '#C04F8E', .18)
      + f'<circle cx="300" cy="110" r="90" fill="url(#moon)"/>' + big(circle(300, 110, 26), '#E8DDB8', .38)
      + big('<path d="M-20 640C40 590 90 560 150 590s90-70 150-50 70 40 120 20V900H-20z" fill="FILL"/>', '#2B3A78', .8)
      + big('<path d="M-20 700C60 670 130 660 200 680s120-30 210-15V900H-20z" fill="FILL"/>', '#1E5A5E', .7)
      + big('<path d="M-20 770C80 750 160 745 230 760s120-10 180-5V900H-20z" fill="FILL"/>', '#173E45', .85)
      + '</svg>')
open(os.path.join(OUT, 'zen-bg.svg'), 'w').write(LIGHT)
open(os.path.join(OUT, 'zen-bg-dark.svg'), 'w').write(DARK)

# workout paintings (objects, no stick figures)
W = {}
W['wk-strength'] = art(51, wash(circle(60, 74, 44), C['shu'], .45) + wash(hills(134, 6), C['sand'], .4),
    wash('<rect x="34" y="70" width="52" height="8" rx="3" fill="FILL"/>', C['ink'], .6) + wash('<rect x="22" y="56" width="14" height="36" rx="5" fill="FILL"/><rect x="84" y="56" width="14" height="36" rx="5" fill="FILL"/>', C['ai'], .75)
    + ink('M36 74h48') + ink('M22 58h14v32H22zM84 58h14v32H84z', 2.6) + ink('M14 66h8v16h-8zM98 66h8v16h-8z', 2.2))
W['wk-kettlebell'] = A['workout']
W['wk-run'] = art(52, wash(hills(100, 16), C['moss'], .5) + wash(circle(84, 40, 14), C['shu'], .6) + wash(hills(130, 8), C['matcha'], .5),
    ink('M20 150c20-30 40-46 60-56s30-20 34-40', 2.4, .6) + wash('<path d="M34 112c6-10 22-12 30-4l8 8c-6 6-24 8-38 4z" fill="FILL"/>', C['ai'], .85)
    + ink('M34 112c6-10 22-12 30-4l8 8c-6 6-24 8-38 4zM40 110l4 4M48 106l4 4', 2.2))
W['wk-walk'] = A['steps']
W['wk-yoga'] = art(53, wash(circle(60, 76, 46), C['sakura'], .45) + wash(hills(134, 8), C['moss'], .45),
    wash('<rect x="14" y="112" width="92" height="10" rx="5" fill="FILL"/>', C['teal'], .7) + ink('M14 117h92', 2)
    + wash('<path d="M60 52c-10 10-14 26-2 36 12-10 8-26 2-36zM60 88c-12-14-30-14-36-6 14 8 26 10 36 6zM60 88c12-14 30-14 36-6-14 8-26 10-36 6z" fill="FILL"/>', C['sakura'], .9)
    + ink('M60 52c-10 10-14 26-2 36 12-10 8-26 2-36zM60 88c-12-14-30-14-36-6 14 8 26 10 36 6zM60 88c12-14 30-14 36-6-14 8-26 10-36 6z', 2.2))
W['wk-badminton'] = art(54, wash(circle(60, 72, 44), C['sky'], .5) + wash(hills(136, 6), C['moss'], .45),
    ink('M30 124L62 76', 3.4) + ink('M62 76c-6-20 10-40 28-34s18 30 4 40-28 6-32-6z', 3) + ink('M70 56l18 26M64 66l26 4M76 48l4 34', 1.4, .55)
    + wash(circle(34, 46, 6), PAPER, .95) + ink('M34 52l-8 14M34 52l2 15M34 52l10 12', 1.8) + ink('M28 44a6 6 0 1 0 12 0a6 6 0 1 0-12 0', 2))
W['wk-cricket'] = art(55, wash(circle(60, 74, 44), C['matcha'], .45) + wash(hills(136, 8), C['moss'], .5),
    wash('<path d="M44 40l10 4-18 80-10-3z" fill="FILL"/>', C['sand'], .95) + ink('M44 40l10 4-18 80-10-3z') + ink('M46 30l4 12', 3.4)
    + wash(circle(80, 96, 10), C['shu'], .95) + ink('M74 90c4 4 8 8 12 12', 1.6, .7) + ink('M82 124v-26M90 124v-26M98 124v-26M80 98h20', 2.2, .7))
W['wk-cycle'] = art(56, wash(circle(60, 80, 44), C['ochre'], .4),
    ink('M16 104a20 20 0 1 0 40 0a20 20 0 1 0-40 0M64 104a20 20 0 1 0 40 0a20 20 0 1 0-40 0', 3) + ink('M36 104l16-30h26l6 30M52 74l14 30M74 66h12', 2.6)
    + wash(circle(36, 104, 12), C['ai'], .35) + wash(circle(84, 104, 12), C['ai'], .35))
W['wk-swim'] = art(57, wash(f'<rect x="-5" y="60" width="130" height="110" fill="FILL"/>', C['sky'], .6) + wash(circle(84, 40, 14), C['ochre'], .6),
    ink('M10 90c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', 2.4) + ink('M10 112c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', 2, .6)
    + ink('M10 134c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', 1.6, .4))
W['wk-class'] = art(58, wash(circle(60, 76, 44), C['plum'], .35) + wash(circle(80, 54, 20), C['sakura'], .5),
    ink('M30 120V64l30-16 30 16v56z', 2.6) + wash('<path d="M44 120V86h32v34z" fill="FILL"/>', C['shu'], .7) + ink('M44 120V86h32v34z', 2.2) + ink('M52 72h16', 2.6))
W['wk-core'] = art(59, wash(circle(60, 76, 44), C['teal'], .4),
    wash('<rect x="16" y="98" width="88" height="12" rx="6" fill="FILL"/>', C['teal'], .75) + ink('M16 104h88', 2) + ink('M40 56a20 20 0 1 0 40 0a20 20 0 1 0-40 0', 3)
    + ink('M60 44v24M48 56h24', 2, .5))
for n, s2 in W.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s2)
print('backgrounds + workout art ok')

# ---------- hero variants: one painting a day (same spirit as zen-hero) ----------
def hero(seed, sky, sun, layers, extra=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">{defs(seed)}'
            f'<rect width="400" height="220" fill="{PAPER}"/>'
            + wash(f'<rect x="-10" y="-10" width="420" height="150" fill="FILL"/>', sky, .22)
            + (wash(circle(*sun[:3]), sun[3], sun[4]) if sun else '')
            + ''.join(wash(f'<path d="{d}" fill="FILL"/>', c, o) for d, c, o in layers) + extra
            + f'<g transform="translate(362 186) rotate(-4)" opacity=".9"><rect width="18" height="18" rx="2" fill="{SHU}"/>'
              f'<path d="M5 5h8M9 5v8M5 13h8" stroke="{PAPER}" stroke-width="1.6" stroke-linecap="round"/></g></svg>')
M1 = 'M-20 150C40 110 80 70 130 92s70-46 120-30 80 46 170 20V240H-20z'
M2 = 'M-20 172C50 140 110 128 170 146s110-30 170-10 70 20 90 10V240H-20z'
M3 = 'M-20 196C70 182 150 176 230 188s120 4 190-6V240H-20z'
FUJI = 'M60 170L170 60c10-8 20-8 30 0L330 170z'
H = {}
H['zen-hero-0'] = A['zen-hero']
H['zen-hero-1'] = hero(61, C['sky'], (90, 70, 28, C['ochre'], .7), [(FUJI, C['ai'], .45), ('M150 76c10-10 30-12 50 0l-8 12-10-6-8 8-10-6z', PAPER, .95), (M3, C['moss'], .45)],
    ink('M20 200c30-6 60-6 90 0', 1.4, .4) + ink('M240 60c8-4 14-4 20 0M262 52c6-3 10-3 14 0', 1.6, .5))
H['zen-hero-2'] = hero(62, C['plum'], (300, 64, 24, '#FFF3C9', .95), [('M-20 160C80 150 160 150 240 158s130 0 180-6V240H-20z', C['ai'], .55), ('M-20 182c90-6 180-6 260 0s120 4 180 0V240H-20z', C['sky'], .45)],
    ink('M300 150v40M290 170c6-2 14-2 20 0', 1.4, .5) + ''.join(ink(f'M{x} {y}l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z', 1, .6) for x, y in [(60, 40), (140, 26), (210, 52), (360, 34)]))
H['zen-hero-3'] = hero(63, C['matcha'], None, [(M2, C['moss'], .45), (M3, C['matcha'], .5)],
    ''.join(ink(f'M{x} 220V{y}', 4, .7) + ink(f'M{x} {y + 30}h-4M{x} {y + 70}h4', 4, .7) + wash(f'<ellipse cx="{x + 14}" cy="{y + 20}" rx="14" ry="4" transform="rotate(-30 {x + 14} {y + 20})" fill="FILL"/>', C['matcha'], .8)
            for x, y in [(40, 30), (64, 60), (330, 40), (356, 70)]))
H['zen-hero-4'] = hero(64, C['sakura'], (310, 70, 30, C['shu'], .7), [('M-20 170c80-30 160-30 240-10s140 10 200-10V240H-20z', C['sky'], .5), (M3, C['ai'], .3)],
    ink('M0 30c60 10 110 30 150 60', 3, .8) + ''.join(wash(f'<circle cx="{x}" cy="{y}" r="{r}" fill="FILL"/>', '#F49AAE', .85) for x, y, r in [(40, 42, 9), (62, 50, 8), (90, 60, 10), (118, 74, 8), (76, 40, 6), (130, 92, 7), (190, 140, 4), (240, 120, 3)]))
H['zen-hero-5'] = hero(65, C['ochre'], (200, 120, 46, C['shu'], .55), [(M1, C['ink'], .25), (M2, C['ai'], .35), (M3, C['sand'], .45)],
    ink('M150 60c10-6 16-6 22 0M180 48c6-4 12-4 16 0M120 72c8-5 12-5 18 0', 1.8, .55))
H['zen-hero-6'] = hero(66, C['teal'], None, [('M-20 140c100-10 200-10 300 0s100 10 160 0V240H-20z', C['teal'], .4), ('M-20 176c100-6 200-6 300 0s100 6 160 0V240H-20z', C['sky'], .4)],
    ''.join(wash(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="5" fill="FILL"/>', C['matcha'], .8) for x, y, rx in [(80, 180, 26), (150, 194, 20), (290, 186, 30)])
    + ''.join(wash(f'<path d="M{x} {y}c-6-12 0-22 8-26 8 4 14 14 8 26z" fill="FILL"/>', C['sakura'], .95) for x, y in [(76, 176), (290, 182)])
    + ink('M60 100c20-10 40-10 60 0', 1.4, .4))
for n, s2 in H.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s2)
print('hero variants', len(H))
