"""Flat, bright pictures for high-fives and nudges -> public/cheer/<id>.svg (120x120)."""
import math, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'cheer')
os.makedirs(OUT, exist_ok=True)

def wrap(id_, c1, c2, body, spark='#FFFFFF'):
    sp = ''.join(f'<path d="M{x} {y-s}L{x+s*.3} {y-s*.3}L{x+s} {y}L{x+s*.3} {y+s*.3}L{x} {y+s}L{x-s*.3} {y+s*.3}L{x-s} {y}L{x-s*.3} {y-s*.3}Z" fill="{spark}" opacity=".9"/>'
                 for x, y, s in [(22, 26, 6), (98, 30, 4.5), (94, 96, 5)])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>
<radialGradient id="h" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="120" height="120" rx="34" fill="url(#g)"/><rect width="120" height="120" rx="34" fill="url(#h)"/>
<circle cx="60" cy="64" r="38" fill="#fff" opacity=".18"/>{sp}{body}</svg>'''

def hand(tx, ty, rot, flip=1):
    fingers = ''.join(f'<rect x="{x}" y="{y}" width="9" height="{h}" rx="4.5" fill="#FFCF94" stroke="#D9843B" stroke-width="2.2"/>'
                      for x, y, h in [(-17, -24, 30), (-7.5, -29, 35), (2, -27, 33), (11, -20, 26)])
    return (f'<g transform="translate({tx} {ty}) rotate({rot}) scale({flip} 1)">{fingers}'
            f'<rect x="-28" y="-2" width="9" height="22" rx="4.5" transform="rotate(-38 -24 10)" fill="#FFCF94" stroke="#D9843B" stroke-width="2.2"/>'
            f'<rect x="-18" y="-6" width="38" height="34" rx="13" fill="#FFCF94" stroke="#D9843B" stroke-width="2.2"/>'
            f'<path d="M-10 4h18" stroke="#EFA864" stroke-width="2" stroke-linecap="round"/></g>')

burst = ''.join(f'<path d="M{60+math.cos(a)*30:.1f} {38+math.sin(a)*30:.1f}L{60+math.cos(a)*40:.1f} {38+math.sin(a)*40:.1f}" stroke="#FFF6C9" stroke-width="5" stroke-linecap="round"/>'
                for a in [math.radians(d) for d in (-150, -120, -90, -60, -30)])
ART = {
  'highfive': ('#FFB86B', '#FF6F61', burst + hand(43, 72, 22, -1) + hand(77, 72, -22)),
  'fire': ('#FF9A5A', '#E6394A', '<path d="M60 16C74 36 92 50 88 76C85 97 72 106 60 106C46 106 32 96 32 77C32 60 44 52 46 38C52 48 54 54 58 56C62 44 60 30 60 16Z" fill="#FFD25A"/>'
            '<path d="M60 52C68 64 76 70 74 84C72 96 66 100 60 100C52 100 46 94 46 84C46 74 54 70 55 62C58 68 59 70 60 70Z" fill="#FFF3C2"/>'),
  'proud': ('#FF8FB3', '#E2416E', '<path d="M60 98C40 84 26 72 26 54C26 42 35 34 45 34C52 34 57 38 60 44C63 38 68 34 75 34C85 34 94 42 94 54C94 72 80 84 60 98Z" fill="#FFF" stroke="#C72C5A" stroke-width="3"/>'
            '<path d="M60 88C45 77 36 69 36 56C36 49 41 44 47 44C52 44 56 47 60 54C64 47 68 44 73 44C79 44 84 49 84 56C84 69 75 77 60 88Z" fill="#FF5D8A"/><circle cx="46" cy="54" r="5" fill="#fff" opacity=".7"/>'),
  'trophy': ('#FFD86B', '#F0A11E', '<path d="M38 28h44v18c0 16-10 26-22 26S38 62 38 46Z" fill="#FFF1B8" stroke="#B9760E" stroke-width="3"/>'
            '<path d="M38 34H28c0 12 6 18 12 18M82 34h10c0 12-6 18-12 18" fill="none" stroke="#B9760E" stroke-width="3.5" stroke-linecap="round"/>'
            '<rect x="54" y="72" width="12" height="12" fill="#B9760E"/><rect x="40" y="84" width="40" height="12" rx="4" fill="#8A5A0C"/><path d="M52 40l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#F0A11E"/>'),
  'strong': ('#7FD6B8', '#1F9C7A', '<rect x="22" y="56" width="76" height="8" rx="4" fill="#3B4060"/><rect x="28" y="38" width="12" height="44" rx="5" fill="#5B67E0"/><rect x="80" y="38" width="12" height="44" rx="5" fill="#5B67E0"/>'
            '<rect x="16" y="46" width="10" height="28" rx="4" fill="#97A2FF"/><rect x="94" y="46" width="10" height="28" rx="4" fill="#97A2FF"/>'),
  'star': ('#B9A6FF', '#6B4FE0', '<path d="M60 18l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#FFE27A" stroke="#E0A417" stroke-width="3" stroke-linejoin="round"/><circle cx="52" cy="52" r="4" fill="#3B2F7A"/><circle cx="68" cy="52" r="4" fill="#3B2F7A"/><path d="M52 64q8 7 16 0" fill="none" stroke="#3B2F7A" stroke-width="3" stroke-linecap="round"/>'),
  'nudge': ('#9FB0F5', '#4B5BD6', '<path d="M60 22c-14 0-24 11-24 26v18l-8 12h64l-8-12V48c0-15-10-26-24-26Z" fill="#FFE27A" stroke="#C98E10" stroke-width="3" stroke-linejoin="round"/>'
            '<circle cx="60" cy="88" r="8" fill="#C98E10"/><path d="M22 40q-6 10 0 20M98 40q6 10 0 20M14 34q-10 16 0 32M106 34q10 16 0 32" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  'rocket': ('#8AD3FF', '#3B7BE0', '<path d="M60 14c16 12 22 32 18 56H42c-4-24 2-44 18-56Z" fill="#fff" stroke="#2F5DB0" stroke-width="3"/><circle cx="60" cy="44" r="9" fill="#5BC0FF" stroke="#2F5DB0" stroke-width="3"/>'
            '<path d="M42 58l-12 18h14M78 58l12 18H76" fill="#F0705C" stroke="#2F5DB0" stroke-width="3" stroke-linejoin="round"/><path d="M48 72q12 34 24 0" fill="#FFB347"/><path d="M53 72q7 20 14 0" fill="#FFE27A"/>'),
  'water': ('#9AD8FF', '#2F8FE0', '<path d="M60 18C72 38 84 52 84 70a24 24 0 0 1-48 0C36 52 48 38 60 18Z" fill="#fff"/><path d="M60 30C70 46 78 56 78 70a18 18 0 0 1-36 0C42 56 50 46 60 30Z" fill="#5BB6FF"/><path d="M50 68a10 10 0 0 0 8 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  'walk': ('#A8E6A1', '#3AA663', '<path d="M24 80c0-10 6-14 14-16l14-26c4-6 10-6 14-2l8 10c6 6 16 10 26 12 6 2 8 6 8 12v10H24Z" fill="#fff" stroke="#2E7D4F" stroke-width="3" stroke-linejoin="round"/>'
            '<rect x="22" y="80" width="86" height="10" rx="5" fill="#2E7D4F"/><path d="M54 50l8 6M50 58l8 6M46 66l8 6" stroke="#F0705C" stroke-width="3.5" stroke-linecap="round"/>'),
  'read': ('#C9B6FF', '#7B5CE6', '<path d="M60 36C48 28 32 28 20 32v52c12-4 28-4 40 4 12-8 28-8 40-4V32c-12-4-28-4-40 4Z" fill="#fff" stroke="#5B3FC0" stroke-width="3" stroke-linejoin="round"/>'
            '<path d="M60 36v52" stroke="#5B3FC0" stroke-width="3"/><path d="M28 46h22M28 56h22M28 66h16M70 46h22M70 56h22M70 66h16" stroke="#B9A6FF" stroke-width="3" stroke-linecap="round"/>'),
  'sleep': ('#7C86D9', '#2B2F6B', '<path d="M70 22a34 34 0 1 0 28 52A28 28 0 0 1 70 22Z" fill="#FFE27A"/><text x="72" y="44" font-family="Arial" font-weight="800" font-size="16" fill="#fff">z</text><text x="84" y="32" font-family="Arial" font-weight="800" font-size="12" fill="#fff">z</text>'),
}
for k, (a, b, body) in ART.items():
    open(os.path.join(OUT, f'{k}.svg'), 'w').write(wrap(k, a, b, body))
print(len(ART), 'cheer pictures')
