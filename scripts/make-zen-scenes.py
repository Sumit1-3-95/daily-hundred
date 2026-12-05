# Watercolour nature scenes for the Daily Zen cards (400x300, landscape).
# Layered ridges with fractal edges, atmospheric gradients, mist, reflections, pines and grain.
# Run: python3 scripts/make-zen-scenes.py → public/art/zs-01.svg … zs-12.svg
import os, random, math
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
W, H = 400, 300

def ridge(rng, y0, amp, rough=.55, n=7, x0=-20, x1=W + 20):
    """A natural skyline: midpoint displacement between two ends."""
    pts = [(x0, y0 + rng.uniform(-amp, amp) * .3), (x1, y0 + rng.uniform(-amp, amp) * .3)]
    a = amp
    for _ in range(n):
        new = []
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            new += [(xa, ya), ((xa + xb) / 2, (ya + yb) / 2 + rng.uniform(-a, a))]
        new.append(pts[-1]); pts = new; a *= rough
    return pts

def peak(rng, cx, top, base, width, rough=.5):
    """A single mountain: rises to `top` at cx, falls to `base` at the edges."""
    pts = []
    for i in range(65):
        x = cx - width + i * (2 * width / 64)
        t = abs(x - cx) / width
        y = top + (base - top) * (t ** 1.25)
        pts.append((x, y))
    out = []
    for x, y in pts:
        out.append((x, y + rng.uniform(-3, 3) * (1 - abs(x - cx) / width + .3)))
    return out

def area(pts, bottom=H + 20):
    d = f'M{pts[0][0]:.1f} {bottom}' + ''.join(f'L{x:.1f} {y:.1f}' for x, y in pts) + f'L{pts[-1][0]:.1f} {bottom}Z'
    return d

def defs(seed, sky, glow=None):
    s0, s1 = sky
    g = (f'<radialGradient id="sun" cx="{glow[0]}" cy="{glow[1]}" r=".55"><stop offset="0" stop-color="{glow[2]}" stop-opacity=".85"/>'
         f'<stop offset="1" stop-color="{glow[2]}" stop-opacity="0"/></radialGradient>') if glow else ''
    return (f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{s0}"/><stop offset="1" stop-color="{s1}"/></linearGradient>{g}'
            f'<filter id="wc" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="{seed}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>'
            f'<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="{seed + 9}" result="t"/>'
            f'<feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.45 1.15" result="ta"/>'
            f'<feComposite in="d" in2="ta" operator="in" result="c"/><feGaussianBlur in="c" stdDeviation=".5"/></filter>'
            f'<filter id="edge"><feMorphology operator="erode" radius="1" in="SourceAlpha" result="e"/><feComposite in="SourceGraphic" in2="e" operator="out"/></filter>'
            f'<filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>'
            f'<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="{seed}"/>'
            f'<feColorMatrix type="matrix" values="0 0 0 0 .4  0 0 0 0 .34  0 0 0 0 .26  0 0 0 .05 0"/></filter></defs>')

def layer(d, color, op, wc=True):
    f = ' filter="url(#wc)"' if wc else ''
    # body + a slightly darker pigment edge, like a dried wash
    return (f'<path d="{d}" fill="{color}" opacity="{op}"{f}/>'
            f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.6" opacity="{min(1, op + .15):.2f}"{f}/>')

def mist(y, h=26, op=.7, color='#FBFAF7'):
    return f'<rect x="-20" y="{y}" width="{W + 40}" height="{h}" fill="{color}" opacity="{op}" filter="url(#soft)"/>'

def pines(rng, pts, color, every=(10, 22), size=(10, 22), op=.85, skip=.25):
    out = ''; x = pts[0][0]
    while x < W:
        x += rng.uniform(*every)
        if rng.random() < skip: continue
        y = min((p for p in pts if p[0] >= x), key=lambda p: p[0], default=pts[-1])[1]
        s = rng.uniform(*size)
        tiers = ''.join(f'M{x - s * (.45 - i * .1):.1f} {y - s * (i * .28):.1f}L{x:.1f} {y - s * (i * .28 + .42):.1f}L{x + s * (.45 - i * .1):.1f} {y - s * (i * .28):.1f}Z'
                        for i in range(3))
        out += f'<path d="{tiers}M{x - .8:.1f} {y + 2:.1f}h1.6v-{s * .3:.1f}h-1.6z" fill="{color}" opacity="{op}"/>'
    return f'<g filter="url(#wc)">{out}</g>'

def reflection(d, color, op, y0):
    return f'<g transform="translate(0 {2 * y0}) scale(1 -1)" opacity="{op}"><path d="{d}" fill="{color}" filter="url(#wc)"/></g>'

def ripples(rng, y0, y1, color, n=14):
    out = ''
    for _ in range(n):
        y = rng.uniform(y0, y1); x = rng.uniform(-20, W - 40); w = rng.uniform(30, 110)
        out += f'<path d="M{x:.0f} {y:.1f}h{w:.0f}" stroke="{color}" stroke-width="1.2" stroke-linecap="round" opacity="{rng.uniform(.25, .55):.2f}"/>'
    return out

def birds(rng, x, y, n=3, color='#3A3F55'):
    return ''.join(f'<path d="M{x + i * 14 + rng.uniform(-3, 3):.0f} {y + rng.uniform(-6, 6):.0f}q4 -4 8 0q4 -4 8 0" fill="none" stroke="{color}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>'
                   for i in range(n))

def svg(seed, sky, glow, body, sun=None):
    sunc = ''
    if sun:
        sx, sy, sr, sc, so = sun
        sunc = f'<circle cx="{sx}" cy="{sy}" r="{sr}" fill="{sc}" opacity="{so}" filter="url(#wc)"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">{defs(seed, sky, glow)}'
            f'<rect width="{W}" height="{H}" fill="url(#sky)"/>' + (f'<rect width="{W}" height="{H}" fill="url(#sun)"/>' if glow else '')
            + sunc + body + f'<rect width="{W}" height="{H}" filter="url(#grain)"/></svg>')

S = {}
r = random.Random(1)
# 01 dawn ranges and mist
a = ridge(r, 115, 75, .6); b = ridge(r, 160, 50, .58); c = ridge(r, 205, 34); d = ridge(r, 245, 18)
S['zs-01'] = svg(101, ('#F6D9C7', '#FBF3EA'), (.7, .35, '#FFD9A8'),
    layer(area(a), '#B7A6C9', .55) + mist(140) + layer(area(b), '#8F86B3', .6) + mist(180, 22, .6) + layer(area(c), '#6E6A9A', .7)
    + mist(222, 20, .5) + layer(area(d), '#4D4D78', .8) + birds(r, 250, 70), sun=(285, 96, 22, '#F28C6B', .75))
# 02 still lake with pines and reflection
r = random.Random(2); a = ridge(r, 105, 65, .6); b = ridge(r, 150, 14, .5)
lake = 170
S['zs-02'] = svg(102, ('#CFE2EE', '#F4F1EA'), None,
    layer(area(a), '#9DB3C9', .6) + layer(area(b), '#5F7F86', .8) + pines(r, b, '#2F4A4E', size=(14, 30))
    + f'<rect x="0" y="{lake}" width="{W}" height="{H - lake}" fill="#BFD5DE" opacity=".9" filter="url(#wc)"/>'
    + reflection(area(a), '#9DB3C9', .28, lake) + reflection(area(b), '#5F7F86', .35, lake) + ripples(r, lake + 8, H - 10, '#FBFAF7', 18))
# 03 autumn maple valley
r = random.Random(3); a = ridge(r, 100, 60, .6); b = ridge(r, 150, 45, .58); c = ridge(r, 205, 26)
maples = ''.join(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(200, 300):.0f}" r="{r.uniform(5, 15):.0f}" fill="{r.choice(["#D9573F", "#E9864A", "#C93E3A", "#F0A85A", "#B5452F"])}" opacity="{r.uniform(.45, .8):.2f}"/>' for _ in range(90))
S['zs-03'] = svg(103, ('#F3E3CF', '#FAF5EC'), (.3, .3, '#FFE0B0'),
    layer(area(a), '#C9B79A', .5) + mist(126) + layer(area(b), '#B98A5E', .55) + mist(178, 20, .5)
    + layer(area(c), '#9A6A44', .55) + f'<g filter="url(#wc)">{maples}</g>' + birds(r, 90, 60))
# 04 cherry blossom hillside
r = random.Random(4); a = ridge(r, 150, 26); b = ridge(r, 210, 20)
blos = ''.join(f'<circle cx="{r.uniform(-10, 180):.0f}" cy="{r.uniform(-10, 120):.0f}" r="{r.uniform(8, 20):.0f}" fill="{r.choice(["#F6B8C6", "#F2A2B5", "#FAD0DA"])}" opacity=".8"/>' for _ in range(36))
petals = ''.join(f'<ellipse cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, H):.0f}" rx="3" ry="1.6" fill="#F2A2B5" opacity=".7" transform="rotate({r.uniform(0, 180):.0f})"/>' for _ in range(0))
S['zs-04'] = svg(104, ('#F9E6EA', '#FBF8F2'), None,
    layer(area(a), '#C7D2B5', .6) + layer(area(b), '#93AE7E', .75)
    + '<path d="M-10 40C50 50 110 70 160 110M60 58c10-14 24-22 40-24M120 84c14-6 26-6 40 0" fill="none" stroke="#4A3A3A" stroke-width="5" stroke-linecap="round" opacity=".85" filter="url(#wc)"/>'
    + f'<g filter="url(#wc)">{blos}</g>' + ''.join(f'<circle cx="{r.uniform(160, W):.0f}" cy="{r.uniform(60, 280):.0f}" r="2.2" fill="#F2A2B5" opacity=".8"/>' for _ in range(22)))
# 05 misty bamboo grove
r = random.Random(5)
canes = ''
for i in range(16):
    x = r.uniform(-10, W + 10); w = r.uniform(4, 10); op = r.uniform(.35, .85); col = r.choice(['#6E8F5A', '#58794A', '#8FAE74'])
    canes += f'<rect x="{x:.0f}" y="-10" width="{w:.1f}" height="{H + 20}" fill="{col}" opacity="{op:.2f}"/>'
    for y in range(int(r.uniform(10, 50)), H, int(r.uniform(40, 70))): canes += f'<rect x="{x - 1:.0f}" y="{y}" width="{w + 2:.1f}" height="2" fill="#3E5A34" opacity="{op:.2f}"/>'
    for _ in range(3):
        y = r.uniform(0, 160); canes += f'<ellipse cx="{x + w + 12:.0f}" cy="{y:.0f}" rx="16" ry="3.5" fill="{col}" opacity="{op:.2f}" transform="rotate({r.uniform(-35, 25):.0f} {x + w:.0f} {y:.0f})"/>'
S['zs-05'] = svg(105, ('#E3ECDD', '#F6F5EE'), (.55, .2, '#FFFBE6'),
    f'<g filter="url(#wc)">{canes}</g>' + mist(150, 60, .55) + mist(230, 50, .45))
# 06 waterfall in a gorge
r = random.Random(6); left = [(x, 300 - x * .1 - r.uniform(0, 8)) for x in range(-20, 150, 6)]
S['zs-06'] = svg(106, ('#DDE8EC', '#F5F3EC'), None,
    layer(area(ridge(r, 80, 30)), '#A9BBC4', .55)
    + layer('M-20 320L-20 40C30 50 80 60 150 90L160 320Z', '#5E7472', .8) + layer('M420 320L420 30C380 40 300 60 250 100L240 320Z', '#4E6563', .85)
    + pines(r, [(x, 40 + x * .35) for x in range(-20, 150, 4)], '#2F4744', size=(12, 22)) + pines(r, [(x, 100 - (x - 250) * .45) for x in range(250, 420, 4)], '#2F4744', size=(12, 22))
    + '<path d="M170 96C178 160 182 220 190 300H232C226 220 226 160 236 100Z" fill="#FBFAF7" opacity=".92" filter="url(#wc)"/>'
    + ''.join(f'<path d="M{x} 100V{300}" stroke="#BFD5DE" stroke-width="1.2" opacity=".6"/>' for x in range(182, 230, 7)) + mist(250, 50, .8))
# 07 rice terraces at sunset
r = random.Random(7); terr = ''
for i, y in enumerate(range(150, 320, 22)):
    p = ridge(r, y, 6, .5, 5); terr += layer(area(p), ['#A7C47E', '#94B46C', '#7FA35E', '#6C9050', '#5B8044', '#4D6F3A', '#41602F', '#36532A'][i % 8], .8)
    terr += f'<path d="{"M" + "L".join(f"{x:.0f} {yy + 2:.0f}" for x, yy in p)}" fill="none" stroke="#F4D9A0" stroke-width="1.4" opacity=".7"/>'
S['zs-07'] = svg(107, ('#F4C48F', '#FBE9D0'), (.65, .45, '#FFD08A'), layer(area(ridge(r, 118, 50, .6)), '#B08A86', .5) + mist(130) + terr, sun=(260, 110, 26, '#E7663F', .8))
# 08 snowy Fuji over a lake
r = random.Random(8); fuji = peak(r, 200, 60, 180, 210); lake = 190
snow = [(x, y) for x, y in fuji if y < 100]
S['zs-08'] = svg(108, ('#CFDDF0', '#F5F2EC'), None,
    layer(area(fuji), '#7088B0', .75) + f'<path d="M{snow[0][0]:.0f} 104' + ''.join(f'L{x:.0f} {y:.0f}' for x, y in snow) + f'L{snow[-1][0]:.0f} 104 L{snow[-1][0] - 20:.0f} 112 L230 104 L200 116 L170 104 L150 112Z" fill="#FBFAF7" filter="url(#wc)"/>'
    + mist(150, 30, .6) + layer(area(ridge(r, 180, 10, .5)), '#4E6B55', .85) + pines(r, ridge(r, 182, 4), '#2F4A3C', size=(8, 16))
    + f'<rect x="0" y="{lake}" width="{W}" height="{H - lake}" fill="#C5D6E6" opacity=".95" filter="url(#wc)"/>' + reflection(area(fuji), '#7088B0', .25, lake) + ripples(r, lake + 6, H - 6, '#FBFAF7', 16))
# 09 moonlit sea and rocks
r = random.Random(9); sea = 180
S['zs-09'] = svg(109, ('#3A4470', '#8C8FB8'), (.7, .25, '#FFF6D6'),
    layer(area(ridge(r, 165, 14)), '#4F5687', .7) + f'<rect x="0" y="{sea}" width="{W}" height="{H - sea}" fill="#2E365E" opacity=".95" filter="url(#wc)"/>'
    + ''.join(f'<path d="M{280 + r.uniform(-30, 30):.0f} {y}h{r.uniform(10, 40):.0f}" stroke="#FFF3C9" stroke-width="1.6" opacity=".7"/>' for y in range(sea + 6, H, 7))
    + layer('M40 320C40 260 70 236 96 240S130 270 136 320Z', '#1E2440', .95) + layer('M120 320C126 286 146 276 160 282S176 300 178 320Z', '#1E2440', .9)
    + ''.join(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, 140):.0f}" r="{r.uniform(.6, 1.6):.1f}" fill="#FFF" opacity=".8"/>' for _ in range(30)), sun=(290, 70, 24, '#FFF3C9', .95))
# 10 river through the valley
r = random.Random(10); a = ridge(r, 105, 65, .6); b = ridge(r, 150, 34)
S['zs-10'] = svg(110, ('#E5EEF3', '#F7F4EC'), (.4, .3, '#FFF1CF'),
    layer(area(a), '#A6B8C8', .55) + mist(130) + layer(area(b), '#88A38A', .65)
    + layer('M-20 320C40 250 120 230 160 200S240 172 200 160L214 160C266 176 200 214 190 236S170 300 230 320Z', '#C9DCE6', .95)
    + layer(area(ridge(r, 230, 22)), '#6C8F5E', .55) + pines(r, ridge(r, 214, 8), '#38563A', size=(10, 20)) + birds(r, 260, 60))
# 11 rolling green hills, morning
r = random.Random(11)
hills = ''.join(layer(area(ridge(r, y, a, .45, 5)), c, o) + mist(y + 6, 14, .35) for y, a, c, o in
                [(130, 18, '#C9D9B8', .6), (165, 18, '#A9C590', .7), (200, 16, '#8CB070', .75), (240, 14, '#6F9757', .8), (275, 10, '#557D43', .85)])
S['zs-11'] = svg(111, ('#FBE7C8', '#F8F6EE'), (.3, .25, '#FFE6B0'), hills + pines(r, ridge(r, 238, 6), '#3E5E33', every=(30, 70), size=(14, 24)), sun=(110, 80, 26, '#F6B35C', .7))
# 12 lotus pond at dusk
r = random.Random(12); pond = 160
pads = ''.join(f'<ellipse cx="{r.uniform(0, W):.0f}" cy="{r.uniform(pond + 20, H):.0f}" rx="{r.uniform(14, 30):.0f}" ry="{r.uniform(4, 8):.0f}" fill="{r.choice(["#6E9A6A", "#5C8A5C", "#7FAE79"])}" opacity=".85"/>' for _ in range(22))
lot = ''.join(f'<g transform="translate({x} {y})"><path d="M0 0c-6-10-2-20 0-24 2 4 6 14 0 24zM0 0c-12-4-14-12-14-16 6 0 12 6 14 16zM0 0c12-4 14-12 14-16-6 0-12 6-14 16z" fill="#F3A6B8"/><path d="M0 0v20" stroke="#4E7A4E" stroke-width="1.6"/></g>' for x, y in [(90, 226), (230, 250), (320, 214)])
S['zs-12'] = svg(112, ('#E8D8EE', '#F7EFE6'), (.5, .5, '#FFD8C2'),
    layer(area(ridge(r, 140, 16)), '#A79BBF', .5) + f'<rect x="0" y="{pond}" width="{W}" height="{H - pond}" fill="#C9C8E0" opacity=".9" filter="url(#wc)"/>'
    + ripples(r, pond + 6, H, '#FBFAF7', 12) + f'<g filter="url(#wc)">{pads}{lot}</g>', sun=(200, 130, 30, '#F49A7A', .55))
for k, v in S.items(): open(os.path.join(OUT, f'{k}.svg'), 'w').write(v)
print(len(S), 'scenes')
