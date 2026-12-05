# Simple stick-figure caricatures for activities and exercises.
# Run: python3 scripts/make-exercise-art.py   → public/ex/*.svg (transparent, 100×100)
# Each pose is a set of joints; near-side limbs dark, far-side limbs lighter, shirt in an accent colour.
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'ex')
os.makedirs(OUT, exist_ok=True)
K, FAR, SHIRT, SKIN, PROP = '#2D2A32', '#9C97A8', '#FF7A59', '#F6CFA6', '#4C6FFF'

def line(pts, c=K, w=6):
    d = 'M' + ' L'.join(f'{x} {y}' for x, y in pts)
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'

def fig(p, extra='', ground=True, under=''):
    """p: head, neck, hip, knees/feet/elbows/hands as (near, far) pairs."""
    g = []
    if ground: g.append(f'<path d="M8 92h84" stroke="#D9D4E2" stroke-width="4" stroke-linecap="round"/>')
    g.append(under)
    # far side first
    if 'fk' in p: g.append(line([p['hip'], p['fk'], p['ff']], FAR))
    if 'fe' in p: g.append(line([p['neck'], p['fe'], p['fh']], FAR))
    g.append(line([p['neck'], p['hip']], SHIRT, 10))
    if 'nk' in p: g.append(line([p['hip'], p['nk'], p['nf']]))
    if 'ne' in p: g.append(line([p['neck'], p['ne'], p['nh']]))
    hx, hy = p['head']
    g.append(f'<circle cx="{hx}" cy="{hy}" r="7.5" fill="{SKIN}" stroke="{K}" stroke-width="3.5"/>')
    g.append(extra)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{"".join(g)}</svg>'

def db(x, y, v=False):  # dumbbell at a hand
    if v: return f'<rect x="{x-3}" y="{y-8}" width="6" height="16" rx="2" fill="{PROP}" stroke="{K}" stroke-width="2"/>'
    return f'<rect x="{x-8}" y="{y-3}" width="16" height="6" rx="2" fill="{PROP}" stroke="{K}" stroke-width="2"/>'

def kb(x, y):
    return f'<path d="M{x-4} {y} a4 4 0 0 1 8 0" fill="none" stroke="{K}" stroke-width="2.5"/><circle cx="{x}" cy="{y+7}" r="6.5" fill="{PROP}" stroke="{K}" stroke-width="2.5"/>'

def mat(): return f'<rect x="10" y="88" width="80" height="5" rx="2.5" fill="#BFE6D5"/>'

def lines(*segs, c='#C4BFCE'):
    return ''.join(f'<path d="M{a} {b}h{l}" stroke="{c}" stroke-width="3" stroke-linecap="round"/>' for a, b, l in segs)

STAND = dict(head=(50, 17), neck=(50, 28), hip=(50, 56), nk=(46, 74), nf=(44, 91), fk=(54, 74), ff=(56, 91))

POSES = {
    # ── warm-up & cardio
    'jumping-jack': fig(dict(head=(50, 17), neck=(50, 28), hip=(50, 56), nk=(40, 74), nf=(32, 91), fk=(60, 74), ff=(68, 91),
                            ne=(37, 20), nh=(27, 8), fe=(63, 20), fh=(73, 8))),
    'hip-circle': fig(dict(STAND, ne=(37, 42), nh=(44, 55), fe=(63, 42), fh=(56, 55)),
                      f'<path d="M30 62a22 7 0 0 0 40 0" fill="none" stroke="{PROP}" stroke-width="3" stroke-dasharray="4 4"/><path d="M68 56l3 7-7 1" fill="none" stroke="{PROP}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    'arm-circle': fig(dict(STAND, ne=(36, 28), nh=(24, 26), fe=(64, 28), fh=(76, 26)),
                      f'<circle cx="18" cy="26" r="7" fill="none" stroke="{PROP}" stroke-width="3" stroke-dasharray="4 3"/><circle cx="82" cy="26" r="7" fill="none" stroke="{PROP}" stroke-width="3" stroke-dasharray="4 3"/>'),
    'walk': fig(dict(head=(50, 16), neck=(50, 27), hip=(50, 55), nk=(57, 72), nf=(63, 91), fk=(46, 73), ff=(38, 91),
                     ne=(42, 40), nh=(38, 52), fe=(57, 40), fh=(62, 51))),
    'jog': fig(dict(head=(56, 15), neck=(54, 26), hip=(48, 52), nk=(64, 62), nf=(60, 80), fk=(42, 70), ff=(26, 74),
                    ne=(62, 40), nh=(70, 32), fe=(44, 38), fh=(38, 48)), lines((8, 40, 12), (4, 52, 14), (10, 64, 10))),
    'incline': fig(dict(head=(48, 18), neck=(50, 29), hip=(48, 56), nk=(58, 68), nf=(64, 80), fk=(44, 74), ff=(38, 88),
                        ne=(42, 42), nh=(38, 54), fe=(58, 41), fh=(62, 52)), ground=False,
                   under=f'<path d="M6 94L94 74" stroke="{K}" stroke-width="5" stroke-linecap="round"/><path d="M10 98L94 79" stroke="#D9D4E2" stroke-width="3" stroke-linecap="round"/>'),
    'bike': fig(dict(head=(64, 20), neck=(58, 31), hip=(42, 50), nk=(58, 56), nf=(52, 74), fk=(50, 62), ff=(42, 76),
                     ne=(66, 42), nh=(72, 48), fe=(64, 44), fh=(70, 50)), ground=False,
                under=f'<circle cx="24" cy="76" r="14" fill="none" stroke="{K}" stroke-width="4"/><circle cx="78" cy="76" r="14" fill="none" stroke="{K}" stroke-width="4"/>'
                      f'<path d="M24 76L42 52 L48 76 L72 50 L78 76 M42 52h16" fill="none" stroke="{PROP}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'),
    # ── strength
    'squat': fig(dict(head=(50, 33), neck=(48, 43), hip=(34, 64), nk=(56, 66), nf=(52, 91), fk=(58, 64), ff=(56, 91),
                      ne=(62, 48), nh=(74, 46), fe=(62, 46), fh=(74, 44))),
    'goblet': fig(dict(head=(50, 33), neck=(48, 43), hip=(34, 64), nk=(56, 66), nf=(52, 91), fk=(58, 64), ff=(56, 91),
                       ne=(58, 56), nh=(60, 48), fe=(60, 55), fh=(61, 47)), kb(61, 42)),
    'lunge': fig(dict(head=(48, 16), neck=(48, 27), hip=(48, 55), nk=(68, 64), nf=(70, 91), fk=(38, 82), ff=(22, 88),
                      ne=(46, 42), nh=(46, 56), fe=(50, 42), fh=(50, 56)), db(46, 58, True)),
    'deadlift': fig(dict(head=(72, 34), neck=(64, 40), hip=(38, 54), nk=(42, 72), nf=(42, 91), fk=(46, 72), ff=(46, 91),
                         ne=(64, 54), nh=(64, 68), fe=(66, 54), fh=(66, 68)), db(64, 71)),
    'row': fig(dict(head=(74, 36), neck=(66, 42), hip=(38, 54), nk=(42, 72), nf=(40, 91), fk=(48, 72), ff=(48, 91),
                    ne=(56, 38), nh=(60, 52), fe=(68, 56), fh=(68, 70)), db(60, 54)),
    'press': fig(dict(STAND, ne=(35, 30), nh=(35, 12), fe=(65, 30), fh=(65, 12)), db(35, 10) + db(65, 10)),
    'curl': fig(dict(STAND, ne=(42, 46), nh=(36, 34), fe=(58, 46), fh=(64, 34)), db(36, 32) + db(64, 32)),
    'pushup': fig(dict(head=(82, 54), neck=(74, 59), hip=(44, 68), nk=(30, 74), nf=(14, 82), fk=(30, 74), ff=(14, 82),
                       ne=(72, 74), nh=(74, 89), fe=(76, 74), fh=(78, 89))),
    'kb-swing': fig(dict(head=(52, 17), neck=(52, 28), hip=(46, 56), nk=(50, 73), nf=(46, 91), fk=(54, 73), ff=(52, 91),
                         ne=(63, 36), nh=(76, 40), fe=(63, 38), fh=(76, 42)), kb(80, 38)),
    'bridge': fig(dict(head=(15, 82), neck=(25, 80), hip=(54, 64), nk=(70, 58), nf=(78, 89), fk=(70, 58), ff=(78, 89),
                       ne=(34, 88), nh=(44, 89), fe=(34, 88), fh=(44, 89)), ground=False, under=mat()),
    # ── core
    'plank': fig(dict(head=(82, 60), neck=(74, 65), hip=(44, 70), nk=(30, 75), nf=(14, 84), fk=(30, 75), ff=(14, 84),
                      ne=(72, 86), nh=(86, 86), fe=(74, 86), fh=(88, 86)), ground=False, under=mat()),
    'side-plank': fig(dict(head=(80, 46), neck=(72, 54), hip=(46, 70), nk=(30, 79), nf=(14, 86), fk=(30, 79), ff=(14, 86),
                           ne=(72, 70), nh=(72, 86), fe=(72, 40), fh=(72, 24)), ground=False, under=mat()),
    'mountain': fig(dict(head=(82, 50), neck=(74, 56), hip=(46, 62), nk=(62, 72), nf=(50, 82), fk=(30, 72), ff=(14, 84),
                         ne=(74, 72), nh=(76, 89), fe=(78, 72), fh=(80, 89)), lines((4, 56, 10), (2, 66, 10))),
    'dead-bug': fig(dict(head=(16, 76), neck=(26, 78), hip=(54, 80), nk=(60, 58), nf=(76, 58), fk=(70, 74), ff=(88, 72),
                         ne=(30, 62), nh=(32, 46), fe=(22, 62), fh=(12, 54)), ground=False, under=mat()),
    'bird-dog': fig(dict(head=(72, 44), neck=(64, 52), hip=(38, 56), nk=(38, 78), nf=(22, 84), fk=(24, 54), ff=(8, 50),
                         ne=(64, 70), nh=(64, 86), fe=(78, 48), fh=(92, 44)), ground=False, under=mat()),
    # ── mobility
    'hamstring': fig(dict(head=(60, 54), neck=(52, 62), hip=(30, 84), nk=(54, 86), nf=(80, 86), fk=(54, 86), ff=(80, 86),
                          ne=(62, 74), nh=(76, 82), fe=(64, 74), fh=(78, 82)), ground=False, under=mat()),
    'child': fig(dict(head=(66, 80), neck=(58, 78), hip=(30, 70), nk=(44, 86), nf=(20, 86), fk=(44, 86), ff=(20, 86),
                      ne=(74, 84), nh=(88, 85), fe=(74, 84), fh=(88, 85)), ground=False, under=mat()),
    'cobra': fig(dict(head=(72, 48), neck=(66, 58), hip=(44, 82), nk=(28, 85), nf=(10, 86), fk=(28, 85), ff=(10, 86),
                      ne=(64, 72), nh=(68, 86), fe=(66, 72), fh=(70, 86)), ground=False, under=mat()),
    'tree': fig(dict(head=(50, 22), neck=(50, 33), hip=(50, 58), nk=(50, 75), nf=(50, 91), fk=(64, 66), ff=(52, 72),
                     ne=(34, 22), nh=(48, 4), fe=(66, 22), fh=(52, 4))),
    'breathe': fig(dict(head=(50, 40), neck=(50, 51), hip=(50, 76), nk=(32, 84), nf=(62, 88), fk=(68, 84), ff=(38, 88),
                        ne=(36, 66), nh=(32, 80), fe=(64, 66), fh=(68, 80)), f'<path d="M64 22c6-4 12-4 18 0M66 30c5-3 10-3 14 0" fill="none" stroke="{PROP}" stroke-width="3" stroke-linecap="round"/>', ground=False, under=mat()),
    'sleep': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="8" y="64" width="84" height="18" rx="6" fill="#D8D2F3" stroke="{K}" stroke-width="3.5"/>'
             f'<path d="M14 82v10M86 82v10" stroke="{K}" stroke-width="4" stroke-linecap="round"/><rect x="12" y="54" width="22" height="12" rx="5" fill="#fff" stroke="{K}" stroke-width="3"/>'
             f'<circle cx="26" cy="52" r="7.5" fill="{SKIN}" stroke="{K}" stroke-width="3.5"/><path d="M32 60h52v6H32z" fill="{SHIRT}"/>'
             f'<path d="M56 22h12l-12 14h12M76 10h8l-8 9h8" fill="none" stroke="{K}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'steps': fig(dict(head=(50, 16), neck=(50, 27), hip=(50, 55), nk=(57, 72), nf=(63, 91), fk=(46, 73), ff=(38, 91),
                      ne=(42, 40), nh=(38, 52), fe=(57, 40), fh=(62, 51)),
                 f'<path d="M74 84c0-4 3-7 5-7s3 3 3 6-2 5-4 5-4-1-4-4zM84 70c0-4 3-7 5-7s3 3 3 6-2 5-4 5-4-1-4-4z" fill="#A08B70"/>'),
    # ── sport & class
    'badminton': fig(dict(head=(40, 30), neck=(42, 41), hip=(40, 64), nk=(28, 76), nf=(18, 91), fk=(54, 76), ff=(62, 91),
                          ne=(54, 34), nh=(60, 24), fe=(30, 48), fh=(22, 54)),
                     f'<path d="M60 24L67 15" stroke="{K}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="73" cy="9" rx="6.5" ry="8.5" transform="rotate(40 73 9)" fill="#fff" stroke="{PROP}" stroke-width="3"/>'
                     f'<path d="M86 20l7-5 2 5z" fill="#fff" stroke="{K}" stroke-width="2"/><circle cx="86" cy="21" r="2.5" fill="{K}"/>'),
    'cricket': fig(dict(head=(42, 26), neck=(44, 37), hip=(40, 60), nk=(48, 74), nf=(46, 91), fk=(34, 75), ff=(30, 91),
                        ne=(54, 48), nh=(58, 58), fe=(52, 50), fh=(58, 60)),
                   f'<path d="M58 58L80 88" stroke="#C9A36B" stroke-width="8" stroke-linecap="round"/><path d="M58 58L62 63" stroke="{K}" stroke-width="5" stroke-linecap="round"/>'
                   f'<circle cx="86" cy="40" r="4.5" fill="#E2483B" stroke="{K}" stroke-width="2"/><path d="M14 92V62M19 92V62M24 92V62" stroke="#C9A36B" stroke-width="3"/>'),
    'class': fig(dict(head=(50, 12), neck=(50, 23), hip=(50, 50), nk=(40, 64), nf=(36, 80), fk=(60, 64), ff=(64, 80),
                      ne=(36, 14), nh=(28, 4), fe=(64, 14), fh=(72, 4)),
                 f'<path d="M30 90h40" stroke="#D9D4E2" stroke-width="4" stroke-linecap="round"/>' + lines((14, 50, 8), (78, 50, 8)), ground=False),
    'swim': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M6 64c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" fill="none" stroke="{PROP}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M6 80c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" fill="none" stroke="#9CC9F5" stroke-width="4" stroke-linecap="round"/>'
            f'{line([(26, 56), (60, 54)], SHIRT, 10)}{line([(60, 54), (72, 36), (88, 38)])}{line([(26, 56), (14, 60)], FAR)}'
            f'<circle cx="66" cy="58" r="7.5" fill="{SKIN}" stroke="{K}" stroke-width="3.5"/></svg>',
}
for n, s in POSES.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s)
print('wrote', len(POSES), 'figures')
