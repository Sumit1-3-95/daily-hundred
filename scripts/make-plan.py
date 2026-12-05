# Builds Sumit's 4-week plan (9 Nov – 6 Dec 2026) as SQL + JSON.
# Each day is 2–4 activity blocks ("10 min warm-up · 30 min strength · 20 min run · 5 min stretch").
# Each block has a focus line and 3–4 suggested exercises with a stick-figure picture (public/ex/*.svg).
# Week 1: home gym. Weeks 2–4: Cult, Noida.
import datetime as dt, json, os

START = dt.date(2026, 11, 9)
EMAIL = 'sumit.sharma.na08@gmail.com'
ROOT = os.path.join(os.path.dirname(__file__), '..')

def B(act, name, minutes, focus, kcal, area, tips, log=None):
    """One activity block. log=(name, area) for the workout it becomes when you finish; None = not logged."""
    return dict(act=act, name=name, minutes=minutes, focus=focus, kcal=kcal, area=area,
                tips=[dict(ex=e, name=n, how=h) for e, n, h in tips], log=log)

# ── building blocks
WARM = lambda m=10: B('jumping-jack', 'Warm-up', m, 'Raise the heart rate, loosen hips and shoulders', m * 6, 'Cardio', [
    ('walk', 'Brisk walk or easy bike', f'{m - 5} min'), ('jumping-jack', 'Jumping jacks', '2 × 30 s'),
    ('hip-circle', 'Hip circles', '10 each way'), ('arm-circle', 'Arm circles', '10 forward, 10 back')])
RUN_INT = B('jog', 'Run', 20, 'Treadmill intervals: jog / walk', 190, 'Cardio', [
    ('walk', 'Walk to start', '5 min at 5.5 km/h'), ('jog', 'Jog', '6 × 1 min at 8.5 km/h'),
    ('walk', 'Walk between', '1 min after each jog'), ('walk', 'Cool down', '3 min easy')], ('Treadmill', 'Cardio'))
INCLINE = B('incline', 'Incline walk', 20, 'Steady fat-burn zone', 170, 'Cardio', [
    ('incline', 'Incline walk', '12% incline, 5.2 km/h'), ('walk', 'Hands off the rails', 'swing your arms'),
    ('breathe', 'Breathing', 'you should still be able to talk')], ('Incline walk', 'Cardio'))
STRETCH = lambda m=5: B('hamstring', 'Stretch', m, 'Hamstrings, hips, chest', m * 3, 'Mobility', [
    ('hamstring', 'Hamstring stretch', '30 s each side'), ('child', "Child's pose", '45 s'),
    ('cobra', 'Cobra', '3 × 15 s'), ('hip-circle', 'Hip opener', '30 s each side')])
CORE = B('plank', 'Core', 10, 'Belly and lower back', 40, 'Core', [
    ('plank', 'Plank', '3 × 30 s'), ('dead-bug', 'Dead bug', '3 × 10'),
    ('side-plank', 'Side plank', '2 × 25 s each side'), ('bird-dog', 'Bird dog', '2 × 10 each side')], ('Core', 'Core'))

UPPER = B('press', 'Strength', 30, 'Focus: upper body (chest, back, shoulders)', 230, 'Upper body', [
    ('pushup', 'Bench press or push-ups', '3 × 10'), ('row', 'Dumbbell row', '3 × 10 each arm'),
    ('press', 'Shoulder press', '3 × 10'), ('curl', 'Biceps curl', '2 × 12')], ('Upper body strength', 'Upper body'))
LOWER = B('squat', 'Strength', 30, 'Focus: legs and glutes', 250, 'Lower body', [
    ('goblet', 'Goblet squat', '3 × 10'), ('deadlift', 'Romanian deadlift', '3 × 10'),
    ('lunge', 'Walking lunges', '2 × 10 each leg'), ('bridge', 'Glute bridge', '3 × 12')], ('Leg day', 'Lower body'))
FUNC = B('kb-swing', 'Functional circuit', 30, 'Focus: full body · 3 rounds, 90 s rest', 280, 'Full body', [
    ('kb-swing', 'Kettlebell swings', '15'), ('pushup', 'Push-ups', '10'),
    ('squat', 'Bodyweight squats', '12'), ('mountain', 'Mountain climbers', '30 s')], ('Functional strength', 'Full body'))

def gym(title, strength, cardio):
    return dict(kind='strength', title=title, place='GG Gym', blocks=[WARM(10), strength, cardio, STRETCH(5)])

def cult_class(name, area, focus, kcal, tips, walk=0):
    blocks = [WARM(10) | dict(focus='Get there 10 min early, fill your bottle'),
              B('class', name, 50, focus, kcal, area, tips, (name, area))]
    if walk: blocks.append(INCLINE | dict(minutes=walk, kcal=walk * 8, focus='Right after class, 10% incline'))
    blocks.append(STRETCH(5))
    return dict(kind='class', title=name, place='Cult, Noida', blocks=blocks)

CULT_UP = [('press', 'Presses', 'shoulders and chest'), ('row', 'Rows', 'back'), ('pushup', 'Push-ups', 'chest'), ('plank', 'Core finisher', 'plank holds')]
CULT_LO = [('squat', 'Squats', 'legs'), ('deadlift', 'Deadlifts', 'hamstrings'), ('lunge', 'Lunges', 'glutes'), ('bridge', 'Bridges', 'glutes')]
HRX = [('jumping-jack', 'Jumps', 'fast feet'), ('mountain', 'Mountain climbers', 'core + cardio'), ('kb-swing', 'Swings', 'hips'), ('squat', 'Squat jumps', 'legs')]
YOGA = [('tree', 'Balance poses', 'tree pose'), ('cobra', 'Back bends', 'cobra'), ('child', 'Resting pose', "child's pose"), ('breathe', 'Breathing', 'slow, through the nose')]

def week_cult(w):
    walk = 10 if w == 2 else 15
    z2 = {2: 40, 3: 45, 4: 50}[w]
    return [
        cult_class('Cult Strength', 'Upper body', 'Focus: upper body. Last 2 reps should be hard.', 330, CULT_UP, walk),
        cult_class('Cult HRX', 'Full body', 'Focus: full body intervals. Push the work, rest fully.', 450, HRX),
        cult_class('Cult Strength', 'Lower body', 'Focus: legs. Slow on the way down.', 340, CULT_LO, walk),
        dict(kind='mobility', title='Cult Yoga', place='Cult, Noida', blocks=[
            B('tree', 'Yoga class', 50, 'Recovery: hips and lower back', 180, 'Mobility', YOGA, ('Cult Yoga', 'Mobility')),
            B('walk', 'Evening walk', 20, 'Easy pace, after dinner', 100, 'Cardio', [('walk', 'Walk', '20 min, relaxed'), ('steps', 'Steps', 'helps you reach 8,000')], ('Outdoor walk', 'Cardio'))]),
        cult_class('Cult HRX', 'Full body', 'Focus: full body. Or a Burn class if HRX is full.', 450, HRX),
        dict(kind='cardio', title='Long easy cardio', place='Outdoors', blocks=[
            WARM(5),
            B('jog', 'Easy jog or brisk walk', z2, 'You should be able to talk the whole time', z2 * 7, 'Cardio',
              [('walk', 'Start with a walk', '5 min'), ('jog', 'Easy jog', 'mix with walking if needed'), ('breathe', 'Breathe', 'in through the nose')], ('Outdoor walk / jog', 'Cardio')),
            CORE, STRETCH(5)]),
        dict(kind='rest', title='Rest day', place='', blocks=[
            B('steps', 'Easy steps', 0, '8,000 steps through the day', 0, 'Cardio', [('walk', 'Walk after meals', '10 min each'), ('steps', 'Take the stairs', 'whenever you can')]),
            B('hamstring', 'Mobility', 10, 'Before bed, slow and gentle', 30, 'Mobility', [('hamstring', 'Hamstring stretch', '30 s each'), ('child', "Child's pose", '1 min'), ('breathe', 'Breathing', '2 min')]),
            B('sleep', 'Sleep', 0, 'Aim for 8 hours', 0, 'Mobility', [('sleep', 'Lights out by 11', 'phone away 30 min before')])]),
    ]

days = [
    gym('Upper body', UPPER, RUN_INT), gym('Lower body', LOWER, INCLINE), gym('Full-body circuit', FUNC, RUN_INT),
    gym('Upper body', UPPER, INCLINE), gym('Lower body', LOWER, RUN_INT),
    dict(kind='cardio', title='Travel day · walk', place='', blocks=[
        B('walk', 'Walk', 30, 'Any time today', 150, 'Cardio', [('walk', 'Brisk walk', '30 min'), ('steps', 'Or split it', '3 × 10 min')], ('Outdoor walk', 'Cardio')),
        STRETCH(10) | dict(focus='After the drive: back and hips')]),
    dict(kind='rest', title='Rest day', place='', blocks=[
        B('steps', 'Easy steps', 0, '8,000 steps', 0, 'Cardio', [('walk', 'Walk after meals', '10 min each')]),
        B('class', 'Plan the Cult week', 0, 'Book Mon–Fri classes in the Cult app', 0, 'Other', [('class', 'Book classes', 'Strength, HRX, Yoga')])]),
]
for w in (2, 3, 4):
    days += week_cult(w)
assert len(days) == 28

# InBody re-scan on Wed 2 Dec (day 23)
days[23]['note'] = 'InBody re-scan in the morning, before breakfast and water'

rows = []
for i, d in enumerate(days):
    day = (START + dt.timedelta(days=i)).isoformat()
    items, logs = [], []
    for j, b in enumerate(d['blocks']):
        b = dict(b, id=str(j + 1))
        if b['log']:
            b['log'] = dict(name=b['log'][0], area=b['log'][1], minutes=b['minutes'], kcal=b['kcal'])
            logs.append(b['log'])
        items.append(b)
    mins = sum(b['minutes'] for b in items)
    rows.append(dict(day=day, kind=d['kind'], title=d['title'], place=d['place'], minutes=mins,
                     kcal=sum(b['kcal'] for b in items), items=items, logs=logs, note=d.get('note')))

q = lambda s: "'" + str(s).replace("'", "''") + "'" if s is not None else 'null'
values = ',\n'.join(
    f"  ({q(r['day'])}, {q(r['kind'])}, {q(r['title'])}, {q(r['place'])}, {r['minutes']}, {r['kcal']}, {q(json.dumps(r['items']))}::jsonb, {q(json.dumps(r['logs']))}::jsonb, {q(r['note'])})"
    for r in rows)
sql = f"""-- Sumit's 4-week plan, simple version: 2–4 activity cards a day. Run after 0006_plan.sql.
-- Safe to run again: replaces days that are still 'planned' (and their ticks), keeps done and skipped days.
insert into plan_days (user_id, day, kind, title, place, minutes, kcal, items, logs, note)
select u.id, v.day::date, v.kind, v.title, v.place, v.minutes, v.kcal, v.items, v.logs, v.note
from auth.users u, (values
{values}
) as v(day, kind, title, place, minutes, kcal, items, logs, note)
where u.email = {q(EMAIL)}
on conflict (user_id, day) do update set kind = excluded.kind, title = excluded.title, place = excluded.place,
  minutes = excluded.minutes, kcal = excluded.kcal, items = excluded.items, logs = excluded.logs, note = excluded.note, checked = '{{}}'
  where plan_days.status = 'planned';
"""
os.makedirs(os.path.join(ROOT, 'supabase', 'data'), exist_ok=True)
old = os.path.join(ROOT, 'supabase', 'data', 'plan_2026-11-09.sql')
if os.path.exists(old): os.remove(old)
open(os.path.join(ROOT, 'supabase', 'data', 'plan_simple.sql'), 'w').write(sql)
open(os.path.join(ROOT, 'mock', 'plan.json'), 'w').write(json.dumps(rows, indent=1))
for r in rows[:7] + rows[7:9]:
    print(r['day'], r['title'], '·', ' · '.join(f"{b['minutes']}m {b['name']}" for b in r['items']))
