// Workout tab: how training is going (overview), the plan, and strength (sets, personal bests).
import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { ComboChart } from '../components/Charts.jsx';
import { PlanCalendar, PlanCard } from '../components/Plan.jsx';
import { workoutArt } from '../lib/art.js';
import { DOW, lastN, parse, short } from '../lib/dates.js';

const f0 = (n) => Math.round(n || 0).toLocaleString('en-IN');
const COMMON = ['Bench press', 'Incline dumbbell press', 'Squat', 'Goblet squat', 'Deadlift', 'Romanian deadlift', 'Leg press', 'Lat pulldown',
  'Pull-up', 'Seated cable row', 'Dumbbell row', 'Shoulder press', 'Lateral raise', 'Biceps curl', 'Triceps pushdown', 'Lunges', 'Leg curl', 'Plank', 'Push-up'];
/** Estimated one-rep max (Epley). Bodyweight moves count reps. */
export const e1rm = (s) => (Number(s.weight) > 0 ? Number(s.weight) * (1 + Number(s.reps) / 30) : Number(s.reps));
const setLabel = (s) => (Number(s.weight) > 0 ? `${s.weight} kg × ${s.reps}` : `${s.reps} reps`) + (s.sets > 1 ? ` · ${s.sets} sets` : '');

/** Per exercise: best set ever, last session, and whether the best is recent. */
export function exerciseStats(sets = [], today) {
  const by = {};
  sets.forEach((s) => { (by[s.exercise.trim().toLowerCase()] ||= []).push(s); });
  return Object.values(by).map((xs) => {
    const best = xs.reduce((a, s) => (e1rm(s) > e1rm(a) ? s : a), xs[0]);
    const last = xs.reduce((a, s) => (s.day > a.day ? s : a), xs[0]);
    const days = [...new Set(xs.map((s) => s.day))].sort();
    const firstBest = Math.max(...xs.filter((s) => s.day === days[0]).map(e1rm));
    return { name: xs[0].exercise, sets: xs, best, last, days: days.length, gain: e1rm(best) - firstBest, fresh: best.day >= lastN(14, parse(today))[0] };
  }).sort((a, b) => b.last.day.localeCompare(a.last.day));
}

function Overview() {
  const { S, today, calc, open } = useStore();
  const t = S.targets;
  const ks = lastN(14, parse(today)), cs = ks.map(calc);
  const wk = cs.slice(-7);
  const min = wk.reduce((a, c) => a + c.wMin, 0), kcal = wk.reduce((a, c) => a + c.active, 0), sessions = wk.reduce((a, c) => a + c.d.workouts.length, 0);
  const goal = t.workoutMin * 5;
  const areas = {};
  cs.forEach((c) => c.d.workouts.forEach((w) => { areas[w.area] = (areas[w.area] || 0) + Number(w.minutes); }));
  const amax = Math.max(1, ...Object.values(areas));
  // the workouts you do most: last 30 days, top 5
  const k30 = lastN(30, parse(today))[0];
  const most = {};
  Object.keys(S.days).filter((k) => k >= k30 && k <= today).forEach((k) => (S.days[k].workouts || []).forEach((w) => {
    const id = w.type_id || w.name;
    const m = (most[id] ||= { id, w, n: 0, min: 0, kcal: 0 });
    m.n += 1; m.min += Number(w.minutes) || 0; m.kcal += Number(w.kcal) || 0;
  }));
  const top = Object.values(most).sort((a, b) => b.n - a.n || b.min - a.min).slice(0, 5);
  const topMax = Math.max(1, ...top.map((x) => x.n));
  return (
    <>
      <section className="card wo-hero">
        <div className="wo-big"><b>{f0(min)}</b><span>of {goal} min this week</span></div>
        <div className="wo-bar"><i style={{ width: `${Math.min(1, min / goal) * 100}%` }} /></div>
        <div className="wo-stats"><span><b>{sessions}</b> sessions</span><span><b>{f0(kcal)}</b> active kcal</span><span><b>{(S.sets || []).filter((s) => s.day >= ks[7]).length}</b> sets</span></div>
        <div className="kc-rings" aria-label="Workout calories, last 7 days">{wk.map((c, i) => {
          const k = ks[7 + i], goal = t.activeKcal || 400, p = Math.min(1, c.wKcal / goal), C = 2 * Math.PI * 18;
          return (
            <button key={k} className={`kc-r${k === today ? ' today' : ''}`} onClick={() => open('day', { k })} aria-label={`${short(k)}: ${f0(c.wKcal)} kcal from workouts`}>
              <svg viewBox="0 0 44 44" className={p >= 1 ? 'full' : ''}><circle cx="22" cy="22" r="18" className="tk" />
                {p > 0 && <circle cx="22" cy="22" r="18" className="ar" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 22 22)" />}
                {c.rest && !c.wKcal && <text x="22" y="26" textAnchor="middle" fontSize="11">☾</text>}</svg>
              <b>{c.wKcal ? f0(c.wKcal) : '–'}</b><small>{DOW[parse(k).getDay()][0]}</small>
            </button>
          );
        })}</div>
        <p className="hint">Rings: calories burned in workouts each day (goal {t.activeKcal || 400} kcal). Walking and daily activity aren't counted here.</p>
        <button className="btn" onClick={() => open('logWorkout')}>+ Log a workout</button>
      </section>
      <section className="card">
        <div className="row-h"><h3>Minutes and calories</h3><span className="sub">14 days</span></div>
        <ComboChart rows={ks.map((k, i) => ({ k, label: parse(k).getDate(), title: short(k), bar: cs[i].active || null, line: cs[i].wMin }))}
          barColor="var(--r2)" lineColor="var(--r1)" barUnit=" kcal" lineUnit=" min" barName="burned" lineName="minutes" aria="Workout, 14 days" />
      </section>
      <section className="card"><div className="row-h"><h3>Areas trained</h3><span className="sub">min · 14 days</span></div>
        {Object.keys(areas).length ? <div className="wo-areas">{Object.entries(areas).sort((a, b) => b[1] - a[1]).map(([a, m]) => (
          <div key={a} className="wo-area"><span>{a}</span><i><em style={{ width: `${(m / amax) * 100}%` }} /></i><b>{f0(m)}</b></div>
        ))}</div> : <p className="hint">No workouts in the last 14 days.</p>}
      </section>
      <section className="card"><div className="row-h"><h3>Your top workouts</h3><span className="sub">sessions · 30 days</span></div>
        {top.length ? <div className="wo-top">{top.map((x, i) => {
          const wt = S.wtypes.find((y) => y.id === x.w.type_id) || x.w;
          return (
            <div key={x.id} className="wo-t">
              <img src={workoutArt(wt)} alt="" />
              <div className="wo-tb">
                <div className="wo-tt"><b>{i + 1}. {wt.name || x.w.name}</b><span><b>{x.n}</b>×</span></div>
                <i className="wo-tbar"><em style={{ width: `${(x.n / topMax) * 100}%` }} /></i>
                <small>{f0(x.min)} min · {f0(x.kcal)} kcal</small>
              </div>
            </div>
          );
        })}</div> : <p className="hint">Log a few workouts and your favourites show up here.</p>}
      </section>
    </>
  );
}

function LogSet() {
  const { S, today, A } = useStore();
  const known = useMemo(() => [...new Set([...(S.sets || []).map((s) => s.exercise), ...COMMON])], [S.sets]);
  const [ex, setEx] = useState('');
  const last = [...(S.sets || [])].reverse().find((s) => s.exercise.toLowerCase() === ex.trim().toLowerCase());
  const [w, setW] = useState(20);
  const [r, setR] = useState(10);
  const [n, setN] = useState(3);
  const pick = (name) => { setEx(name); const l = [...(S.sets || [])].reverse().find((s) => s.exercise.toLowerCase() === name.toLowerCase()); if (l) { setW(Number(l.weight)); setR(Number(l.reps)); setN(Number(l.sets) || 3); } };
  const todays = (S.sets || []).filter((s) => s.day === today);
  const Step = ({ v, set, step, label, unit, min = 0 }) => (
    <div className="st-box"><span>{label}</span>
      <b className="st-v">{v}<small>{unit}</small></b>
      <div className="st-btns"><button type="button" onClick={() => set(Math.max(min, Math.round((v - step) * 10) / 10))} aria-label={`Less ${label}`}>−</button>
        <button type="button" onClick={() => set(Math.round((v + step) * 10) / 10)} aria-label={`More ${label}`}>+</button></div></div>
  );
  return (
    <section className="card log-set">
      <h3>Log your best set</h3>
      <input list="ex-list" value={ex} onChange={(e) => pick(e.target.value)} placeholder="Exercise, e.g. Bench press" aria-label="Exercise" />
      <datalist id="ex-list">{known.map((x) => <option key={x} value={x} />)}</datalist>
      <div className="ex-chips">{known.slice(0, 8).map((x) => <button key={x} type="button" className={`chip${ex === x ? ' on' : ''}`} onClick={() => pick(x)}>{x}</button>)}</div>
      {last && <p className="hint">Last time: {setLabel(last)} on {short(last.day)}. Beat it by one rep or 2.5 kg.</p>}
      <div className="st-row">
        <Step v={w} set={setW} step={2.5} label="Weight" unit="kg" />
        <Step v={r} set={setR} step={1} label="Reps" unit="" min={1} />
        <Step v={n} set={setN} step={1} label="Sets" unit="" min={1} />
      </div>
      <button className="btn" disabled={!ex.trim()} onClick={() => A.addSet({ exercise: ex.trim(), weight: w, reps: r, sets: n })}>Save set</button>
      {todays.length > 0 && <div className="today-sets">{todays.map((s) => (
        <div key={s.id} className="ts"><b>{s.exercise}</b><span>{setLabel(s)}</span><button className="del" onClick={() => A.deleteSet(s.id)} aria-label="Delete set">×</button></div>
      ))}</div>}
    </section>
  );
}

function Strength() {
  const { S, today, open } = useStore();
  if (S.sets == null) return <section className="card"><h3>Strength log</h3><p className="hint">Run supabase/migrations/0015_strength_checkups.sql in Supabase to switch this on.</p></section>;
  const stats = exerciseStats(S.sets, today);
  return (
    <>
      <LogSet />
      <section className="card">
        <div className="row-h"><h3>Personal bests</h3><span className="sub">{stats.length} exercises</span></div>
        {stats.length ? <div className="pb-list">{stats.map((x) => {
          const pts = [...new Set(x.sets.map((s) => s.day))].sort().slice(-8).map((d) => Math.max(...x.sets.filter((s) => s.day === d).map(e1rm)));
          const mx = Math.max(...pts), mn = Math.min(...pts);
          return (
            <button key={x.name} className="pb" onClick={() => open('exercise', { name: x.name })}>
              <span className="pb-b"><b>{x.name}{x.fresh && <em>PB</em>}</b><small>best {setLabel(x.best)} · {x.days} session{x.days > 1 ? 's' : ''}</small></span>
              <svg className="pb-spark" viewBox="0 0 80 28" aria-hidden="true">
                <polyline fill="none" stroke="var(--r2)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                  points={pts.map((v, i) => `${pts.length > 1 ? (i / (pts.length - 1)) * 76 + 2 : 40},${mx === mn ? 14 : 24 - ((v - mn) / (mx - mn)) * 20}`).join(' ')} />
              </svg>
              <span className={`pb-gain${x.gain > 0 ? ' up' : ''}`}>{x.gain > 0 ? `+${Math.round(x.gain)}` : '—'}</span>
            </button>
          );
        })}</div> : <p className="hint">Log a set after each exercise. Your best sets and progress show up here.</p>}
      </section>
    </>
  );
}

/** One exercise: progress chart (estimated 1-rep max per session) and history. */
export function ExerciseSheet({ name }) {
  const { S, A } = useStore();
  const xs = (S.sets || []).filter((s) => s.exercise.toLowerCase() === name.toLowerCase()).sort((a, b) => a.day.localeCompare(b.day));
  const days = [...new Set(xs.map((s) => s.day))];
  const rows = days.map((d) => { const ds = xs.filter((s) => s.day === d); const b = ds.reduce((a, s) => (e1rm(s) > e1rm(a) ? s : a), ds[0]);
    return { label: parse(d).getDate(), title: `${short(d)} · ${setLabel(b)}`, bar: Math.round(e1rm(b)), line: Number(b.weight) || null }; });
  const best = xs.reduce((a, s) => (!a || e1rm(s) > e1rm(a) ? s : a), null);
  return (
    <>
      <h2>{name}</h2>
      {best && <div className="ex-best"><span>🏆 Best set</span><b>{setLabel(best)}</b><small>{short(best.day)} · est. 1-rep max {Math.round(e1rm(best))}{Number(best.weight) > 0 ? ' kg' : ''}</small></div>}
      {rows.length > 1 ? <ComboChart rows={rows} barColor="var(--r2)" lineColor="var(--r1)" barName="est. max" lineName="weight" barUnit="" lineUnit=" kg" aria={`${name} progress`} />
        : <p className="hint">Log this exercise on another day to see your progress line.</p>}
      <div className="ex-hist">{[...xs].reverse().map((s) => (
        <div key={s.id} className="ts"><b>{short(s.day)}</b><span>{setLabel(s)}</span><button className="del" onClick={() => A.deleteSet(s.id)} aria-label="Delete set">×</button></div>
      ))}</div>
    </>
  );
}

/** Your workout types: photo, favourite, edit. Favourites show first when logging. */
function Library() {
  const { S, A, open } = useStore();
  const favs = S.profile.prefs?.fav_workouts || [];
  const types = S.wtypes.filter((w) => !w.archived).sort((a, b) => (favs.includes(b.id) - favs.includes(a.id)) || a.name.localeCompare(b.name));
  const star = (id) => A.savePrefs({ fav_workouts: favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id] });
  return (
    <section className="card">
      <div className="row-h"><h3>Your workouts</h3><button className="link" onClick={() => open('workoutEdit')}>+ New</button></div>
      <p className="hint">Tap one to change its photo, name or calories. ★ marks the ones you do most: they come first when you log.</p>
      <div className="wl-grid">{types.map((w) => (
        <div key={w.id} className={`wl${favs.includes(w.id) ? ' fav' : ''}`}>
          <button className="wl-main" onClick={() => open('workoutEdit', { id: w.id })}>
            <img src={workoutArt(w)} alt="" /><b>{w.name}</b><small>{w.area} · {w.kcal_per_min} kcal/min</small>
          </button>
          <button className="wl-star" onClick={() => star(w.id)} aria-pressed={favs.includes(w.id)} aria-label={`Favourite ${w.name}`}>{favs.includes(w.id) ? '★' : '☆'}</button>
        </div>
      ))}</div>
    </section>
  );
}

export default function WorkoutTab() {
  const [sub, setSub] = useState(() => { try { return localStorage.getItem('dh.wsub') || 'overview'; } catch { return 'overview'; } });
  const pick = (v) => { setSub(v); try { localStorage.setItem('dh.wsub', v); } catch { /* ignore */ } };
  const { today } = useStore();
  return (
    <>
      <div className="seg seg4t" role="group" aria-label="Workout sections">
        {[['overview', 'Overview'], ['plan', 'Plan'], ['strength', 'Strength'], ['library', 'Workouts']].map(([id, l]) => <button key={id} aria-pressed={sub === id} onClick={() => pick(id)}>{l}</button>)}
      </div>
      {sub === 'overview' && <Overview />}
      {sub === 'plan' && <><PlanCard k={today} /><PlanCalendar /></>}
      {sub === 'strength' && <Strength />}
      {sub === 'library' && <Library />}
    </>
  );
}
