// First run: a few short pages that set up a new account. About you, your goal, daily targets,
// 3 to 5 habits, the workouts you do, and an invite for your partner. Nothing here is required.
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { habitArt, workoutArt } from '../lib/art.js';
import { isDemo } from '../lib/demo.js';
import PhotoField from '../components/PhotoField.jsx';

/** New accounts, and accounts that were never set up (no prefs flag and hardly any history). */
export function needsOnboarding(S) {
  if (import.meta.env.MODE === 'demo' && /[?&]onboard/.test(window.location.search)) return S.profile?.prefs?.onboarded !== true;
  if (isDemo({ user: { email: S.email } })) return false;
  const f = S.profile?.prefs?.onboarded;
  // brand-new accounts (migration 0017 sets onboarded: false) open straight into setup;
  // everyone else who hasn't done it gets a "Set up" card on Today
  return f === false || (f == null && Object.keys(S.days || {}).length < 3);
}

const HABITS = [
  { id: 'water', name: 'Drink water', sub: 'daily water goal', w: 2, match: (t) => t.auto_key === 'water', habit: { type: 'auto', auto_key: 'water', name: 'Water' } },
  { id: 'workout', name: 'Workout', sub: 'minutes of exercise', w: 3, days: [1, 2, 3, 4, 5, 6], match: (t) => t.auto_key === 'workout', habit: { type: 'auto', auto_key: 'workout', name: 'Workout' } },
  { id: 'sleep', name: 'Sleep well', sub: 'hours of sleep', w: 1, match: (t) => t.auto_key === 'sleep', habit: { type: 'auto', auto_key: 'sleep', name: 'Sleep' } },
  { id: 'protein', name: 'Hit protein', sub: 'grams a day', w: 2, match: (t) => t.auto_key === 'protein', habit: { type: 'auto', auto_key: 'protein', name: 'Protein' } },
  { id: 'steps', name: 'Daily steps', sub: 'from Apple Watch or typed', w: 1, match: (t) => t.auto_key === 'steps', habit: { type: 'auto', auto_key: 'steps', name: 'Steps' } },
  { id: 'read', name: 'Read 20 pages', sub: 'a book every 2 weeks', w: 1, match: (t) => t.type === 'number' && /read|page|book/i.test(t.name), habit: { type: 'number', target: 20, unit: 'pages', name: 'Read 20 pages' } },
  { id: 'meditate', name: 'Meditate 10 min', sub: 'ten quiet minutes', w: 1, match: (t) => /meditat/i.test(t.name), habit: { type: 'check', name: 'Meditate 10 min', image_url: '/art/meditate.svg' } },
  { id: 'journal', name: 'Journal 3 lines', sub: 'clear your head at night', w: 1, match: (t) => /journal/i.test(t.name), habit: { type: 'check', name: 'Journal 3 lines', image_url: '/art/write.svg' } },
  { id: 'supplements', name: 'Supplements', sub: 'take them daily', w: 1, match: (t) => /supplement|vitamin/i.test(t.name), habit: { type: 'check', name: 'Supplements', image_url: '/art/supplements.svg' } },
  { id: 'nosugar', name: 'No added sugar', sub: 'reset your sweet tooth', w: 1, match: (t) => /sugar/i.test(t.name), habit: { type: 'check', name: 'No added sugar', image_url: '/art/plant.svg' } },
  { id: 'nophone', name: 'No phone first hour', sub: 'own your morning', w: 1, match: (t) => /phone/i.test(t.name), habit: { type: 'check', name: 'No phone first hour', image_url: '/art/routine.svg' } },
  { id: 'bed', name: 'In bed by 11', sub: 'early nights, early wins', w: 1, match: (t) => /bed by/i.test(t.name), habit: { type: 'check', name: 'In bed by 11 pm', image_url: '/art/sleep.svg' } },
  { id: 'wake', name: 'Wake up early', sub: 'same time every day', w: 1, match: (t) => /wake up/i.test(t.name), habit: { type: 'check', name: 'Wake up early', image_url: '/art/routine.svg' } },
  { id: 'stretch', name: 'Stretch 10 min', sub: 'loosen up daily', w: 1, match: (t) => /stretch/i.test(t.name), habit: { type: 'check', name: 'Stretch 10 min', image_url: '/art/wk-yoga.svg' } },
  { id: 'walkdinner', name: 'Walk after dinner', sub: '10 easy minutes', w: 1, match: (t) => /walk after/i.test(t.name), habit: { type: 'check', name: 'Walk after dinner', image_url: '/art/steps.svg' } },
  { id: 'gratitude', name: 'Gratitude', sub: 'three good things', w: 1, match: (t) => /gratitude|grateful/i.test(t.name), habit: { type: 'check', name: 'Gratitude: 3 things', image_url: '/art/write.svg' } },
  { id: 'screens', name: 'Screens off by 10', sub: 'calmer evenings', w: 1, match: (t) => /screens? off/i.test(t.name), habit: { type: 'check', name: 'Screens off by 10 pm', image_url: '/art/sleep.svg' } },
  { id: 'learn', name: 'Learn 20 min', sub: 'a course, a skill', w: 1, match: (t) => /learn/i.test(t.name), habit: { type: 'check', name: 'Learn 20 min', image_url: '/art/read.svg' } },
  { id: 'plan', name: 'Plan tomorrow', sub: '5 minutes at night', w: 1, match: (t) => /plan tomorrow/i.test(t.name), habit: { type: 'check', name: 'Plan tomorrow', image_url: '/art/todo.svg' } },
  { id: 'nojunk', name: 'No junk food', sub: 'real food only', w: 1, match: (t) => /junk/i.test(t.name), habit: { type: 'check', name: 'No junk food', image_url: '/art/protein.svg' } },
];
const MAX_HABITS = 6;

const WORKOUTS = [
  { id: 'strength', name: 'Strength training', area: 'Full body', kcal_per_min: 6, re: /strength|gym|weight/i },
  { id: 'walk', name: 'Walk', area: 'Cardio', kcal_per_min: 5, re: /walk/i },
  { id: 'run', name: 'Run', area: 'Cardio', kcal_per_min: 11, re: /^run|jog|treadmill/i },
  { id: 'yoga', name: 'Yoga', area: 'Mobility', kcal_per_min: 4, re: /yoga|stretch/i },
  { id: 'hiit', name: 'HIIT class', area: 'Full body', kcal_per_min: 9, re: /hiit|hrx|class/i },
  { id: 'cycle', name: 'Cycling', area: 'Cardio', kcal_per_min: 8, re: /cycl|bike|spin/i },
  { id: 'swim', name: 'Swimming', area: 'Cardio', kcal_per_min: 9, re: /swim/i },
  { id: 'badminton', name: 'Badminton', area: 'Sport', kcal_per_min: 7, re: /badminton/i },
  { id: 'cricket', name: 'Cricket', area: 'Sport', kcal_per_min: 5, re: /cricket/i },
  { id: 'core', name: 'Core & abs', area: 'Core', kcal_per_min: 5, re: /core|abs/i },
  { id: 'pilates', name: 'Pilates', area: 'Mobility', kcal_per_min: 4, re: /pilates/i },
  { id: 'dance', name: 'Dance', area: 'Full body', kcal_per_min: 7, re: /dance|zumba/i },
  { id: 'hike', name: 'Hiking', area: 'Cardio', kcal_per_min: 6, re: /hik|trek/i },
  { id: 'tennis', name: 'Tennis', area: 'Sport', kcal_per_min: 7, re: /tennis/i },
  { id: 'football', name: 'Football', area: 'Sport', kcal_per_min: 8, re: /football|soccer/i },
  { id: 'boxing', name: 'Boxing', area: 'Full body', kcal_per_min: 9, re: /box/i },
  { id: 'skip', name: 'Skipping', area: 'Cardio', kcal_per_min: 10, re: /skip|rope/i },
  { id: 'home', name: 'Home workout', area: 'Full body', kcal_per_min: 5, re: /home/i },
];

// what you want to work on → the habits we suggest for it
const GOALS = [
  ['lose', 'Lose weight', '/art/weight.svg', ['water', 'workout', 'steps', 'protein']],
  ['strong', 'Get stronger', '/art/workout.svg', ['workout', 'protein']],
  ['move', 'Move more', '/art/steps.svg', ['steps', 'walkdinner']],
  ['sleep', 'Sleep better', '/art/sleep.svg', ['sleep', 'screens']],
  ['water', 'Drink more water', '/art/water.svg', ['water']],
  ['eat', 'Eat better', '/art/protein.svg', ['protein', 'nojunk']],
  ['read', 'Read more', '/art/read.svg', ['read']],
  ['early', 'Wake up early', '/art/routine.svg', ['wake', 'sleep']],
  ['calm', 'Feel calmer', '/art/meditate.svg', ['meditate', 'gratitude']],
  ['healthy', 'Feel healthier', '/art/supplements.svg', ['water', 'sleep', 'supplements']],
  ['focus', 'Less screen time', '/art/plant.svg', ['nophone', 'screens']],
  ['career', 'Grow my career', '/art/jobs.svg', ['learn', 'plan']],
];
const STEPS = ['hello', 'you', 'goal', 'targets', 'habits', 'workouts', 'together', 'done'];
const ART = { hello: 'zen-hero-0', you: 'zen-hero-3', goal: 'zen-hero-1', targets: 'zen-hero-6', habits: 'zen-hero-4', workouts: 'zen-hero-5', together: 'zen-together', done: 'zen-hero-2' };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const ampm = (m) => { const h = Math.floor(m / 60), mm = m % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

/** − value + : a compact number picker. */
function Num({ label, v, set, step = 1, min = 0, max = 9999, unit, fmt = (x) => x }) {
  const clamp = (x) => Math.min(max, Math.max(min, Math.round(x * 10) / 10));
  return (
    <div className="ob-num">
      <span className="ob-nl">{label}</span>
      <div className="ob-nc">
        <button type="button" onClick={() => set(clamp(v - step))} aria-label={`Less ${label}`}>−</button>
        <b>{fmt(v)}<small>{unit}</small></b>
        <button type="button" onClick={() => set(clamp(v + step))} aria-label={`More ${label}`}>+</button>
      </div>
    </div>
  );
}

export default function Onboarding() {
  const { S, A, today, toast, close, sheet } = useStore();
  const manual = sheet?.name === 'onboarding';
  const [photo, setPhoto] = useState(S.profile.avatar_url || null);
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const step = STEPS[i];
  const first = (S.profile.name || '').split(' ')[0].replace(/^./, (c) => c.toUpperCase());

  // start from what we already know (running setup again keeps your answers)
  const P = S.profile.prefs || {}, T = S.targets || {}, ab = P.about || {};
  const set_ = P.onboarded === true;
  const lastW = Object.keys(S.days || {}).sort().reverse().map((k) => S.days[k].log?.weight).find((w) => w != null);
  const active0 = S.tasks.filter((t) => !t.archived && t.type !== 'todo');
  const haveH = HABITS.filter((h) => active0.some((t) => h.match(t))).map((h) => h.id);
  const favW = (P.fav_workouts || []).map((id) => S.wtypes.find((w) => w.id === id)).filter(Boolean);
  const haveW = WORKOUTS.filter((w) => favW.some((x) => w.re.test(x.name))).map((w) => w.id);
  // about you
  const [name, setName] = useState(S.profile.name || '');
  const [sex, setSex] = useState(ab.sex || '');
  const [age, setAge] = useState(ab.age || 30);
  const [height, setHeight] = useState(ab.height || 165);
  const [weight, setWeight] = useState(lastW ? Number(lastW) : 70);
  // goal + targets
  const [goals, setGoals] = useState(P.goals || (P.goal ? [P.goal] : []));
  const goal = goals.includes('lose') ? 'lose' : goals.includes('strong') ? 'strong' : goals[0] || 'healthy';
  const has = (...g) => !goals.length || g.some((x) => goals.includes(x));
  const [wake, setWake] = useState(T.wakeTime ? Number(T.wakeTime.slice(0, 2)) * 60 + Number(T.wakeTime.slice(3, 5)) : 390);
  const [pages, setPages] = useState(20);
  const habitsTouched = useRef(set_);
  const [goalWeight, setGoalWeight] = useState(set_ && T.goalWeight ? T.goalWeight : 65);
  const [water, setWater] = useState(set_ && T.water ? T.water / 1000 : 2.5);
  const [steps, setSteps] = useState(set_ && T.steps ? T.steps : 8000);
  const [sleep, setSleep] = useState(set_ && T.sleep ? T.sleep : 7.5);
  const [workoutMin, setWorkoutMin] = useState(set_ && T.workoutMin ? T.workoutMin : 30);
  const [protein, setProtein] = useState(set_ && T.protein ? T.protein : 80);
  // habits + workouts
  const [habits, setHabits] = useState(haveH.length && set_ ? haveH : ['water', 'workout', 'sleep']);
  const [wos, setWos] = useState(haveW.length ? haveW : ['walk']);
  const firstRun = useRef(set_);
  // partner
  const [code, setCode] = useState('');
  const [mine, setMine] = useState('');

  // sensible defaults follow the goal and weight
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }   // keep saved targets until you change goal or weight
    setGoalWeight(goal === 'lose' ? Math.round((weight - 5) * 2) / 2 : weight);
    setProtein(Math.round((weight * (goal === 'strong' || goal === 'lose' ? 1.6 : 1.1)) / 5) * 5);
  }, [goal, weight]);
  // the habits follow your goals until you pick them yourself
  useEffect(() => {
    if (habitsTouched.current || !goals.length) return;
    const want = [...new Set(goals.flatMap((g) => GOALS.find((x) => x[0] === g)?.[3] || []))].slice(0, MAX_HABITS);
    setHabits(want.length ? want : ['water', 'workout', 'sleep']);
  }, [goals]);

  useEffect(() => {
    if (step === 'together' && S.couple && !mine && !S.partner) A.inviteCode().then(setMine).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const pickHabit = (id) => { habitsTouched.current = true; toggle(habits, setHabits, id, MAX_HABITS); };
  const toggle = (list, set, id, max) => set(list.includes(id) ? list.filter((x) => x !== id) : list.length >= max ? (toast(`Start with up to ${max}. You can add more later.`), list) : [...list, id]);
  const next = () => { setI((x) => Math.min(STEPS.length - 1, x + 1)); window.scrollTo(0, 0); };
  const back = () => setI((x) => Math.max(0, x - 1));

  const bmr = () => {
    const base = 10 * weight + 6.25 * height - 5 * age;
    return Math.round(sex === 'f' ? base - 161 : sex === 'm' ? base + 5 : base - 78);
  };

  const finish = async () => {
    setBusy(true);
    try {
      // habits: keep the ones that already exist, add the rest, put away everything else
      const active = S.tasks.filter((t) => !t.archived && t.type !== 'todo');
      const keep = new Set();
      for (const id of habits) {
        const h = HABITS.find((x) => x.id === id);
        const have = active.find((t) => !keep.has(t.id) && h.match(t));
        if (have) { keep.add(have.id); continue; }
        const spec = id === 'read' ? { ...h.habit, target: pages, name: `Read ${pages} pages` } : id === 'wake' ? { ...h.habit, name: `Wake up by ${ampm(wake)}` } : h.habit;
        const row = await A.saveTask({ ...spec, weight: h.w, days: h.days || [0, 1, 2, 3, 4, 5, 6] });
        keep.add(row.id);
      }
      // put away: catalogue habits you didn't pick, and (on a fresh account) the old starter set.
      // Your own habits (e.g. "Apply to 20 jobs") are never touched.
      const fresh = Object.keys(S.days || {}).length < 7;
      const starter = (t) => (t.type === 'auto' && ['burn', 'calories', 'deficit', 'closed'].includes(t.auto_key)) || t.type === 'avoid'
        || (t.type === 'checklist' && /morning routine/i.test(t.name || ''));
      for (const t of active) {
        if (keep.has(t.id)) continue;
        if (HABITS.some((h) => h.match(t)) || (fresh && starter(t))) await A.archiveTask(t.id);
      }
      // workouts: find or create each, and make them favourites
      const fav = [];
      for (const id of wos) {
        const w = WORKOUTS.find((x) => x.id === id);
        const have = S.wtypes.find((x) => !x.archived && w.re.test(x.name));
        const row = have || await A.createWorkoutType({ name: w.name, area: w.area, kcal_per_min: w.kcal_per_min });
        fav.push(row.id);
      }
      const b = bmr(), deficit = goal === 'lose' ? 500 : 0;
      await A.saveProfile({
        name: name.trim() || S.profile.name,
        ...(photo !== (S.profile.avatar_url || null) ? { avatar_url: photo } : {}),
        targets: { ...(S.profile.targets || {}), bmr: b, deficit, kcal: Math.round((b * 1.35 - deficit) / 50) * 50, water: Math.round(water * 1000), steps, sleep, workoutMin, protein,
          activeKcal: Math.round((workoutMin * 7) / 50) * 50 || 200, goalWeight, startWeight: weight, ...(goals.includes('early') ? { wakeTime: hhmm(wake) } : {}) },
        prefs: { ...(S.profile.prefs || {}), onboarded: true, goal, goals, about: { sex, age, height }, fav_workouts: fav },
      });
      if (weight) await A.saveDay(today, { weight });
      toast("You're all set. Day 1 starts now 🌱");
      if (manual) close();
    } catch (e) { toast(e.message || 'Something went wrong. Try again.'); }
    setBusy(false);
  };
  const skipAll = async () => { if (manual) { close(); return; } setBusy(true); try { await A.savePrefs({ onboarded: true }); } finally { setBusy(false); } };

  const pair = async () => { try { await A.pair(code.trim().toUpperCase()); next(); } catch { /* toast shown */ } };
  const link = mine ? `${window.location.origin}/?invite=${mine}` : '';
  const share = async () => {
    const text = `Let's build our habits together on Daily Hundred. Open this link, make your account, and we're paired: ${link}`;
    try { if (navigator.share) await navigator.share({ title: 'Daily Hundred', text, url: link }); else { await navigator.clipboard.writeText(text); toast('Invite link copied'); } } catch { /* cancelled */ }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); } };

  let body, cta = 'Continue', ctaOk = true, onCta = next;
  if (step === 'hello') {
    body = <>
      <h1>Welcome{first ? `, ${first}` : ''}</h1>
      <p className="ob-lead">Let's set up your Daily Hundred. About a minute.</p>
      <ul className="ob-pts">
        <li><i>1</i>Pick a few habits that matter to you</li>
        <li><i>2</i>Do them daily for a score out of 100</li>
        <li><i>3</i>Build streaks, together with your partner</li>
      </ul>
    </>;
    cta = "Let's start";
  } else if (step === 'you') {
    body = <>
      <h2>About you</h2>
      <p className="ob-lead">For your calorie and protein targets. Only you see this.</p>
      <div className="ob-photo"><PhotoField value={photo} onChange={setPhoto} icon="lotus" kind="avatar" /><small>Add a photo. Your partner sees it when you race.</small></div>
      <div className="field"><label htmlFor="ob-n">Your name</label><input id="ob-n" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" /></div>
      <div className="ob-lbl">I am</div>
      <div className="ob-seg">{[['f', 'Female'], ['m', 'Male'], ['x', 'Prefer not to say']].map(([k, l]) => <button key={k} type="button" aria-pressed={sex === k} onClick={() => setSex(k)}>{l}</button>)}</div>
      <div className="ob-nums">
        <Num label="Age" v={age} set={setAge} min={14} max={90} unit=" yrs" />
        <Num label="Height" v={height} set={setHeight} min={120} max={220} unit=" cm" />
        <Num label="Weight today" v={weight} set={setWeight} step={0.5} min={30} max={200} unit=" kg" fmt={(x) => x.toFixed(1)} />
      </div>
    </>;
  } else if (step === 'goal') {
    body = <>
      <h2>What do you want to work on?</h2>
      <p className="ob-lead">Pick as many as you like. We'll suggest targets and habits for them. <b>{goals.length ? `${goals.length} picked` : ''}</b></p>
      <div className="ob-grid three">{GOALS.map(([k, l, img]) => {
        const on = goals.includes(k);
        return (
          <button key={k} type="button" className="ob-card sm" aria-pressed={on} onClick={() => setGoals((g) => (on ? g.filter((x) => x !== k) : [...g, k]))}>
            <img src={img} alt="" /><b>{l}</b>{on && <span className="ob-tick">✓</span>}
          </button>
        );
      })}</div>
    </>;
    ctaOk = goals.length > 0;
  } else if (step === 'targets') {
    body = <>
      <h2>Your daily targets</h2>
      <p className="ob-lead">Set from your goals. Start a bit easier than you think: hitting it daily beats a big number.</p>
      <div className="ob-nums">
        {has('lose') && goals.includes('lose') && <Num label="Goal weight" v={goalWeight} set={setGoalWeight} step={0.5} min={30} max={200} unit=" kg" fmt={(x) => x.toFixed(1)} />}
        {has('water', 'lose', 'healthy', 'eat') && <Num label="Water" v={water} set={setWater} step={0.25} min={1} max={6} unit=" L" fmt={(x) => x.toFixed(2).replace(/0$/, '')} />}
        {has('move', 'lose', 'healthy') && <Num label="Steps" v={steps} set={setSteps} step={1000} min={2000} max={30000} fmt={(x) => x.toLocaleString('en-IN')} />}
        {has('sleep', 'early', 'calm', 'healthy') && <Num label="Sleep" v={sleep} set={setSleep} step={0.5} min={5} max={10} unit=" h" />}
        {goals.includes('early') && <Num label="Wake up by" v={wake} set={setWake} step={15} min={240} max={600} fmt={ampm} />}
        {has('strong', 'lose', 'move') && <Num label="Workout" v={workoutMin} set={setWorkoutMin} step={5} min={10} max={180} unit=" min" />}
        {goals.includes('read') && <Num label="Reading" v={pages} set={setPages} step={5} min={5} max={100} unit=" pages" />}
        <Num label="Protein" v={protein} set={setProtein} step={5} min={30} max={250} unit=" g" />
      </div>
    </>;
  } else if (step === 'habits') {
    body = <>
      <h2>Pick your habits</h2>
      <p className="ob-lead">We picked a few from your goals. Keep 3 to 5: fewer habits, done daily, beat a long list. <b>{habits.length} picked</b></p>
      <div className="ob-grid three">{HABITS.map((h) => {
        const on = habits.includes(h.id);
        return (
          <button key={h.id} type="button" className="ob-card sm hb" aria-pressed={on} onClick={() => pickHabit(h.id)}>
            <img src={habitArt(h.habit)} alt="" /><b>{h.id === 'read' ? `Read ${pages} pages` : h.id === 'wake' && goals.includes('early') ? `Up by ${ampm(wake)}` : h.name}</b>{on && <span className="ob-tick">✓</span>}
          </button>
        );
      })}</div>
    </>;
    ctaOk = habits.length > 0;
  } else if (step === 'workouts') {
    body = <>
      <h2>How do you like to move?</h2>
      <p className="ob-lead">Pick what you do or want to do. They'll be one tap away when you log.</p>
      <div className="ob-grid three">{WORKOUTS.map((w) => {
        const on = wos.includes(w.id);
        return (
          <button key={w.id} type="button" className="ob-card sm" aria-pressed={on} onClick={() => toggle(wos, setWos, w.id, 8)}>
            <img src={workoutArt(w)} alt="" /><b>{w.name}</b>{on && <span className="ob-tick">✓</span>}
          </button>
        );
      })}</div>
    </>;
  } else if (step === 'together') {
    body = <>
      <h2>Better together</h2>
      <p className="ob-lead">Habits are easier to keep when someone walks the path with you.</p>
      <ul className="ob-pts why">
        <li><i>1</i><div><b>You show up for them</b><small>When someone is counting on you, skipping gets harder.</small></div></li>
        <li><i>2</i><div><b>Wins feel bigger, shared</b><small>A streak you celebrate together is one you look forward to.</small></div></li>
        <li><i>3</i><div><b>One carries the other</b><small>On a low day, a nudge from your partner keeps you going.</small></div></li>
      </ul>
      {S.partner ? <p className="ob-ok">You're paired with <b>{S.partner.name}</b> ✓</p> : S.couple ? <>
        <div className="ob-link">
          <small>Your invite link</small>
          <code>{link ? link.replace(/^https?:\/\//, '') : 'making your link…'}</code>
          <div className="ob-link-b"><button type="button" className="btn" onClick={share} disabled={!mine}>Share link</button><button type="button" className="btn ghost" onClick={copy} disabled={!mine}>Copy</button></div>
          <span className="hint">They open it, make an account, and you're paired. No code to type.</span>
        </div>
        <div className="ob-join">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Or enter their code" aria-label="Partner's invite code" maxLength={12} />
          <button type="button" className="btn ghost" onClick={pair} disabled={code.trim().length < 4}>Pair</button>
        </div>
      </> : <p className="hint">You can pair later from the Together tab.</p>}
    </>;
    cta = S.partner ? 'Continue' : 'Maybe later';
  } else {
    const picked = HABITS.filter((h) => habits.includes(h.id));
    body = <>
      <h1>You're all set</h1>
      <p className="ob-lead">Here's your starting point. Log a little every day; the app does the counting.</p>
      <div className="ob-sum">
        <div className="ob-sum-h">Your habits</div>
        <div className="ob-sum-row">{picked.map((h) => <span key={h.id}><img src={habitArt(h.habit)} alt="" />{h.name}</span>)}</div>
        <div className="ob-sum-h">Daily targets</div>
        <div className="ob-sum-t">
          {has('water', 'lose', 'healthy', 'eat') && <span><small>Water</small>{water} L</span>}
          {has('move', 'lose', 'healthy') && <span><small>Steps</small>{steps.toLocaleString('en-IN')}</span>}
          {has('sleep', 'early', 'calm', 'healthy') && <span><small>Sleep</small>{sleep} h</span>}
          {goals.includes('early') && <span><small>Wake</small>{ampm(wake)}</span>}
          {has('strong', 'lose', 'move') && <span><small>Workout</small>{workoutMin} min</span>}
          <span><small>Protein</small>{protein} g</span>
        </div>
        <div className="ob-sum-h">Next</div>
        <p className="hint">Do all {picked.length} habits today for a 100. Seven days in a row wins your first badge.</p>
      </div>
    </>;
    cta = busy ? 'Setting up…' : 'Start day 1';
    onCta = finish;
  }

  return (
    <div className="ob">
      <div className="ob-top">
        {i > 0 ? <button type="button" className="ob-back" onClick={back} aria-label="Back">‹</button> : <span />}
        <div className="ob-prog" aria-label={`Step ${i + 1} of ${STEPS.length}`}>{STEPS.map((s, j) => <i key={s} className={j <= i ? 'on' : ''} />)}</div>
        {i < STEPS.length - 1 || manual ? <button type="button" className="ob-skip" onClick={skipAll} disabled={busy}>{manual ? 'Close' : 'Skip'}</button> : <span />}
      </div>
      <div className="ob-body card" key={step}>
        <div className={`ob-hero${['hello', 'together', 'done'].includes(step) ? ' big' : ''}`}><img src={`/art/${ART[step]}.svg`} alt="" /></div>
        {body}
      </div>
      <div className="ob-foot"><button type="button" className="btn ob-cta" onClick={onCta} disabled={!ctaOk || busy}>{cta}</button></div>
    </div>
  );
}
