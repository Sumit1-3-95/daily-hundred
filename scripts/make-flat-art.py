# Clean, graphic habit + workout art: soft gradient backdrop, a gentle watercolour halo, one bold flat object.
# Run: python3 scripts/make-flat-art.py → public/art/<name>.svg (overwrites the habit / workout paintings)
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
DEEP = '#2A2F5A'
P = {  # name: (bg top, bg bottom, halo)
    'blue': ('#E6F0FF', '#CFE0FB', '#B6D0F7'), 'peach': ('#FFF0E8', '#FFD9CB', '#FFC2AE'), 'mint': ('#E7F8F1', '#C9EEDF', '#A9E2CB'),
    'lilac': ('#F1EDFF', '#DDD5FB', '#C7BBF7'), 'sun': ('#FFF7E2', '#FFE7B3', '#FFD98A'), 'rose': ('#FFEFF3', '#FBD6E0', '#F7BCCD'),
    'night': ('#DCE0FA', '#B9C0F0', '#9AA4E8'), 'sky': ('#E8F7FF', '#CBEAFB', '#A8DBF5'), 'sage': ('#EEF5E6', '#D6E8C6', '#BDD9A5'),
}

def svg(pal, body, sparkle=True, seed=3):
    a, b, h = P[pal]
    sp = ('<g fill="#FFFFFF" opacity=".9"><path d="M22 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="98" cy="40" r="2.6"/><circle cx="92" cy="128" r="2"/></g>' if sparkle else '')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">'
            f'<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
            f'<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="{seed}" result="n"/>'
            f'<feDisplacementMap in="SourceGraphic" in2="n" scale="9"/><feGaussianBlur stdDeviation="1.4"/></filter>'
            f'<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="{DEEP}" flood-opacity=".18"/></filter></defs>'
            f'<rect width="120" height="160" fill="url(#bg)"/>'
            f'<circle cx="60" cy="76" r="42" fill="{h}" opacity=".75" filter="url(#soft)"/>'
            f'<ellipse cx="60" cy="126" rx="30" ry="5" fill="{DEEP}" opacity=".08"/>'
            f'{sp}<g filter="url(#sh)">{body}</g></svg>')

S = lambda d, c, w=0: f'<path d="{d}" fill="{c}"' + (f' stroke="{DEEP}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"' if w else '') + '/>'
L = lambda d, c=DEEP, w=3: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
C = lambda x, y, r, c: f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
R = lambda x, y, w, h, rx, c: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}"/>'

A = {}
A['water'] = svg('blue', S('M40 48h40l-5 70a7 7 0 0 1-7 6H52a7 7 0 0 1-7-6z', '#FFFFFF') + S('M43 78c8 4 14-3 22 0s10 4 15 0l-3 38a5 5 0 0 1-5 4H52a5 5 0 0 1-5-4z', '#5AA6F0')
    + S('M47 56h26', 'none') + L('M48 58h6', '#FFFFFF', 3) + S('M92 50c5 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-8 8-16z', '#5AA6F0'))
A['protein'] = svg('peach', R(42, 56, 36, 64, 9, '#FFFFFF') + R(42, 84, 36, 36, 9, '#F7B267') + R(40, 44, 40, 14, 6, '#F0705C') + R(54, 34, 12, 12, 4, '#F0705C')
    + R(48, 92, 24, 14, 4, '#FFFFFF') + L('M53 99h14', '#F0705C', 2.4))
A['workout'] = svg('peach', S('M44 66c0-18 32-18 32 0', 'none') + L('M44 68c0-20 32-20 32 0', '#3B3F6B', 7) + C(60, 96, 27, '#3B3F6B') + C(52, 88, 6, '#5A5F94') + R(50, 100, 20, 6, 3, '#F0705C'))
A['read'] = svg('lilac', S('M20 58q20-8 40 2v62q-20-10-40-2z', '#FFFFFF') + S('M100 58q-20-8-40 2v62q20-10 40-2z', '#F4F1FF')
    + L('M60 60v62', '#7B6BE8', 3) + L('M28 72q12-4 24 1M28 84q12-4 24 1M68 73q12-5 24-1M68 85q12-5 24-1', '#B9AEF5', 2.4) + S('M84 52v22l5-4 5 4V50z', '#F0705C'))
A['steps'] = svg('mint', S('M26 104c0-14 6-30 14-38l18 16c10 4 22 6 34 10 8 3 12 7 12 12v4a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4z', '#FFFFFF')
    + S('M26 104h78v4a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4z', '#25A27F') + L('M58 84l6-5M68 88l6-5M78 92l6-5', '#25A27F', 3) + S('M40 66l18 16-8 6-14-12z', '#7FD9B8'))
A['sleep'] = svg('night', S('M72 40a34 34 0 1 0 22 58 28 28 0 0 1-22-58z', '#FFE9A8') + S('M80 46c-8 6-10 18-4 28', 'none')
    + '<g fill="#FFFFFF"><path d="M30 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M94 110l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z"/></g>'
    + L('M86 40h10l-10 12h10', '#5B67E0', 3), sparkle=False)
A['jobs'] = svg('sky', R(24, 60, 72, 54, 10, '#5B67E0') + L('M46 60v-8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v8', '#3A44B5', 5) + R(24, 60, 72, 20, 10, '#7581F0')
    + R(54, 74, 12, 12, 3, '#FFD36E'))
A['meditate'] = svg('rose', S('M60 44c-10 12-14 30-2 44 12-14 8-32 2-44z', '#F493B0') + S('M60 90c-14-16-34-16-42-6 14 10 30 12 42 6z', '#F7AFC4')
    + S('M60 90c14-16 34-16 42-6-14 10-30 12-42 6z', '#F7AFC4') + S('M60 90c-6-14-22-24-34-20 6 14 20 22 34 20zM60 90c6-14 22-24 34-20-6 14-20 22-34 20z', '#F07F9F')
    + R(28, 100, 64, 8, 4, '#25A27F'))
A['plant'] = svg('sage', S('M40 96h40l-5 28H45z', '#F0A07A') + R(36, 90, 48, 10, 4, '#F0705C') + L('M60 90V58', '#3E8A55', 4)
    + S('M60 70c-4-14-18-20-28-16 2 14 16 20 28 16z', '#6CC08B') + S('M60 62c4-14 18-20 28-16-2 14-16 20-28 16z', '#4FAE74'))
A['routine'] = svg('sun', C(60, 86, 26, '#F7A44A') + S('M10 104c20-14 34-14 50-4s30 10 50-4v64H10z', '#5B67E0') + S('M10 118c20-8 40-8 60-2s30 4 40-2v46H10z', '#8D97F0')
    + L('M60 46v-8M34 56l-5-6M86 56l5-6', '#F7A44A', 3.4), sparkle=False)
A['write'] = svg('lilac', R(28, 40, 54, 76, 6, '#FFFFFF') + L('M38 58h34M38 70h34M38 82h22', '#C7BBF7', 3) + S('M90 52l10 10-30 30-12 2 2-12z', '#F7B267')
    + S('M90 52l10 10 4-4a5 5 0 0 0 0-7l-3-3a5 5 0 0 0-7 0z', '#F0705C'))
A['laundry'] = svg('sky', S('M40 46l-16 14 10 12 6-4v46h40V68l6 4 10-12-16-14-10 4c-2 6-8 8-10 8s-8-2-10-8z', '#5AA6F0')
    + L('M50 46c2 6 6 8 10 8s8-2 10-8', '#FFFFFF', 3) + L('M8 34h104', '#2A2F5A', 2))
A['supplements'] = svg('mint', '<g transform="rotate(-30 50 84)">' + R(26, 72, 48, 22, 11, '#FFFFFF') + S('M37 72h13v22H37a11 11 0 0 1 0-22z', '#F0705C') + '</g>'
    + C(80, 70, 12, '#FFD36E') + L('M73 70h14', '#E0A62E', 3) + C(80, 100, 9, '#25A27F'))
A['todo'] = svg('sky', R(30, 38, 60, 82, 10, '#FFFFFF') + R(48, 32, 24, 12, 5, '#5B67E0') + L('M40 64l5 5 9-10', '#25A27F', 4) + L('M62 64h18', '#C9D2F5', 4)
    + L('M40 86l5 5 9-10', '#25A27F', 4) + L('M62 86h18', '#C9D2F5', 4) + R(40, 102, 12, 4, 2, '#C9D2F5') + L('M62 104h12', '#C9D2F5', 4))
A['closeday'] = svg('night', L('M60 30v12', '#2A2F5A', 3) + S('M44 46h32l6 50H38z', '#F0705C') + R(40, 42, 40, 8, 4, '#3B3F6B') + R(40, 94, 40, 8, 4, '#3B3F6B')
    + L('M52 56v32M68 56v32', '#FFB59E', 2.4) + C(60, 72, 8, '#FFE9A8'))
A['weight'] = svg('sky', R(26, 52, 68, 66, 18, '#FFFFFF') + S('M42 80a18 18 0 0 1 36 0z', '#CFE0FB') + L('M60 80l9-12', '#F0705C', 4) + R(44, 98, 32, 8, 4, '#5B67E0'))
A['eaten'] = svg('peach', S('M26 84h68c0 22-16 34-34 34S26 106 26 84z', '#F0705C') + S('M30 84a30 10 0 0 0 60 0z', '#FFFFFF') + C(50, 80, 7, '#7FD9B8') + C(66, 79, 6, '#FFD36E')
    + L('M74 34L60 76M88 38L68 78', '#3B3F6B', 3.6))
A['burned'] = svg('peach', S('M60 34c10 20 30 28 30 52a30 30 0 0 1-60 0c0-14 8-22 14-28 0 12 6 16 12 16 0-16-6-28 4-40z', '#F0705C')
    + S('M60 78c4 8 12 12 12 22a12 12 0 0 1-24 0c0-6 4-10 7-12 0 5 2 8 5 8 0-6-2-12 0-18z', '#FFD36E'))
A['deficit'] = A['burned']

# workouts
A['wk-strength'] = svg('lilac', R(36, 74, 48, 10, 4, '#3B3F6B') + R(22, 58, 16, 42, 6, '#5B67E0') + R(82, 58, 16, 42, 6, '#5B67E0') + R(12, 66, 12, 26, 5, '#7581F0') + R(96, 66, 12, 26, 5, '#7581F0'))
A['wk-run'] = svg('peach', S('M20 100c0-12 6-26 12-32l16 14c10 4 24 6 36 10 10 3 14 7 14 12v4a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z', '#F0705C')
    + S('M20 100h78v4a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z', '#3B3F6B') + L('M52 82l6-5M62 86l6-5M72 90l6-5', '#FFFFFF', 3) + L('M6 70h12M2 82h12M8 94h8', '#F0705C', 3))
A['wk-yoga'] = A['meditate']
A['wk-badminton'] = svg('sky', L('M34 124l26-36', '#3B3F6B', 5) + S('M60 88c-10-18 2-44 22-46s30 22 20 40-34 22-42 6z', '#FFFFFF') + L('M60 88c-10-18 2-44 22-46s30 22 20 40-34 22-42 6z', '#5B67E0', 4)
    + L('M70 54l26 26M64 66l30 6M80 46l4 36', '#B6D0F7', 1.6) + S('M30 40l10-8 4 12z', '#FFFFFF') + C(32, 46, 4, '#F0705C'))
A['wk-cricket'] = svg('sage', S('M46 30l12 4-20 84-12-3z', '#F7C98B') + S('M46 30l12 4-3 12-12-3z', '#3B3F6B') + C(84, 92, 12, '#E2574C') + L('M76 86c5 4 10 8 15 12', '#FFFFFF', 1.8)
    + L('M88 132V108M96 132V108M104 132V108M86 108h20', '#C7954F', 3))
A['wk-cycle'] = svg('sun', L('M14 104a20 20 0 1 0 40 0a20 20 0 1 0-40 0M66 104a20 20 0 1 0 40 0a20 20 0 1 0-40 0', '#3B3F6B', 5) + L('M34 104l16-30h28l8 30M50 74l16 30M76 64h12', '#F0705C', 5))
A['wk-swim'] = svg('sky', C(84, 48, 12, '#FFD36E') + L('M10 88c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', '#5AA6F0', 5) + L('M10 108c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', '#8EC3F5', 5)
    + L('M10 128c10-6 20-6 30 0s20 6 30 0 20-6 30 0 14 6 20 3', '#B6D0F7', 5), sparkle=False)
A['wk-class'] = svg('rose', C(60, 84, 32, '#FFFFFF') + '<circle cx="60" cy="84" r="32" fill="none" stroke="#F0705C" stroke-width="6"/>' + L('M60 64v20l12 8', '#3B3F6B', 4) + R(54, 42, 12, 10, 3, '#F0705C'))
A['wk-core'] = svg('mint', R(16, 100, 88, 12, 6, '#25A27F') + C(60, 72, 22, '#FFFFFF') + '<circle cx="60" cy="72" r="22" fill="none" stroke="#3B3F6B" stroke-width="4"/>' + L('M60 58v14l9 6', '#F0705C', 4))
for n, s in A.items():
    open(os.path.join(OUT, f'{n}.svg'), 'w').write(s)
print('flat art', len(A))
