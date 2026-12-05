import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Field, fmt } from '../components/ui.jsx';
import { CloseBlock, RoutineBlock, WakeBlock, WaterBlock, WeightBlock } from '../components/Nudges.jsx';
import FoodPicker from '../components/FoodPicker.jsx';
import PhotoField from '../components/PhotoField.jsx';
import { TASK_ART, workoutArt } from '../lib/art.js';
import { Tile, TileGrid } from '../components/Tile.jsx';
import { FOOD_ICONS, IconTile, iconForWorkout } from '../components/Icons.jsx';

const TASK_ICONS = ['drink', 'smoke', 'check', 'book', 'sun', 'moon', 'water', 'bolt', 'dumbbell', 'shoe', 'lotus', 'steps', 'fire', 'list', 'flag', 'chai', 'bed', 'target'];
import { DOW, MEALS, lastN, mealNow, parse } from '../lib/dates.js';
import { AUTO_LABEL } from '../lib/calc.js';

const AREAS = ['Full body', 'Upper body', 'Lower body', 'Core', 'Cardio', 'Mobility', 'Sport', 'Other'];
const n = (v) => (v === '' || v == null ? null : Number(v));

export function LogFood() {
  const { today } = useStore();
  return <><h2>Log food</h2><FoodPicker k={today} /></>;
}

export function NewFood({ name = '', meal }) {
  const { today, A, close, toast } = useStore();
  const [icon, setIcon] = useState('bowl');
  const [meals, setMeals] = useState([meal || mealNow()]);
  const tog = (m) => setMeals((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));
  return (
    <>
      <h2>New food item</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        const row = await A.createFood({ name: fd.get('name').trim(), serving: fd.get('serving').trim(), kcal: Number(fd.get('kcal')),
          protein: Number(fd.get('protein')), carbs: n(fd.get('carbs')), fat: n(fd.get('fat')), icon, quick: !!fd.get('quick'),
          meals, image_url: (fd.get('img') || '').trim() || null });
        if (fd.get('log')) await A.logFood(today, row.id, meals[0] || mealNow());
        toast(`Saved ${row.name}`); close();
      }}>
        <Field label="Name" id="nfName"><input id="nfName" name="name" required defaultValue={name} placeholder="e.g. Rajma chawal" /></Field>
        <Field label="One serving is" id="nfServ"><input id="nfServ" name="serving" required placeholder="e.g. 1 plate, 2 roti + sabzi, 1 piece" /></Field>
        <div className="two">
          <Field label="Calories (kcal)" id="nfK"><input id="nfK" name="kcal" type="number" inputMode="decimal" min="0" required /></Field>
          <Field label="Protein (g)" id="nfP"><input id="nfP" name="protein" type="number" inputMode="decimal" min="0" step="0.1" required /></Field>
        </div>
        <div className="two">
          <Field label="Carbs (g, optional)" id="nfC"><input id="nfC" name="carbs" type="number" min="0" step="0.1" /></Field>
          <Field label="Fat (g, optional)" id="nfF"><input id="nfF" name="fat" type="number" min="0" step="0.1" /></Field>
        </div>
        <div className="field"><span className="lb">Picture</span>
          <div className="iconpick">{FOOD_ICONS.map((ic) => (
            <button type="button" key={ic} aria-pressed={icon === ic} onClick={() => setIcon(ic)} aria-label={ic}><IconTile name={ic} size="sm" /></button>
          ))}</div></div>
        <div className="field"><span className="lb">Usually eaten at</span>
          <div className="weights">{MEALS.map((m) => (
            <label key={m}><input type="checkbox" checked={meals.includes(m)} onChange={() => tog(m)} /><span>{m}</span></label>
          ))}</div></div>
        <Field label="Photo link (optional, add later)" id="nfImg"><input id="nfImg" name="img" type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="Leave empty to use the drawing" /></Field>
        <label className="toggle" htmlFor="nfQuick"><span>Show in quick picks</span><input id="nfQuick" name="quick" type="checkbox" defaultChecked /></label>
        <label className="toggle" htmlFor="nfLog"><span>Also log 1 serving now</span><input id="nfLog" name="log" type="checkbox" defaultChecked /></label>
        <button className="btn">Save food item</button>
      </form>
    </>
  );
}

export function frequentWorkouts(S, today, n = 4) {
  const by = {};
  lastN(30, parse(today)).forEach((k) => (S.days[k]?.workouts || []).forEach((w) => {
    (by[w.name] ||= { name: w.name, area: w.area, type_id: w.type_id, mins: [], kcals: [] });
    by[w.name].mins.push(Number(w.minutes)); by[w.name].kcals.push(Number(w.kcal));
  }));
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const ranked = Object.values(by).sort((a, b) => b.mins.length - a.mins.length).map((x) => ({ ...x, minutes: med(x.mins), kcal: med(x.kcals) }));
  if (ranked.length) return ranked.slice(0, n);
  return S.wtypes.filter((w) => !w.archived).slice(0, n).map((w) => ({ name: w.name, area: w.area, type_id: w.id, minutes: 45, kcal: Math.round(45 * w.kcal_per_min) }));
}

/** Every workout type is a picture tile. Tap one, adjust time and calories, log it. */
export function LogWorkout({ k: k0 }) {
  const { S, today, A, open, close, toast } = useStore();
  const k = k0 || today;
  const picks = frequentWorkouts(S, today);
  const favs = S.profile.prefs?.fav_workouts || [];
  const types = S.wtypes.filter((x) => !x.archived).sort((a, b) => (favs.includes(b.id) - favs.includes(a.id)) || a.name.localeCompare(b.name));
  const [sel, setSel] = useState(null);       // { type, minutes, kcal }
  const [kcalEdited, setKE] = useState(false);
  const usual = (w) => picks.find((p) => p.type_id === w.id || p.name === w.name);
  const pick = (w) => { const u = usual(w); setKE(!!u); setSel({ type: w, minutes: u?.minutes || 45, kcal: u?.kcal ?? Math.round(45 * (w.kcal_per_min || 6)) }); };
  const setMin = (m) => setSel((x) => ({ ...x, minutes: m, kcal: kcalEdited ? x.kcal : Math.round((Number(m) || 0) * (x.type.kcal_per_min || 6)) }));
  const [sets, setSets] = useState([]);          // best sets to log with this workout
  const [ex, setEx] = useState({ exercise: '', weight: 20, reps: 10, sets: 3 });
  const known = [...new Set([...(S.sets || []).map((x) => x.exercise), 'Bench press', 'Squat', 'Deadlift', 'Lat pulldown', 'Shoulder press', 'Leg press', 'Seated cable row', 'Biceps curl'])];
  const save = async (src) => {
    const w = sel.type;
    const row = await A.logWorkout(k, { type_id: w.id, name: w.name, area: w.area || 'Other', minutes: Number(sel.minutes) || 0, kcal: Number(sel.kcal) || 0, source: src });
    const all = ex.exercise.trim() ? [...sets, ex] : sets;
    if (S.sets != null) for (const x of all) await A.addSet({ day: k, workout_id: row?.id ?? null, exercise: x.exercise.trim(), weight: Number(x.weight) || 0, reps: Number(x.reps) || 0, sets: Number(x.sets) || 1 });
    toast(`Logged ${w.name} · ${sel.minutes} min${all.length ? ` · ${all.length} best set${all.length > 1 ? 's' : ''}` : ''}`); close();
  };
  if (sel) {
    const w = sel.type;
    return (
      <>
        <div className="lhead"><button className="back" onClick={() => setSel(null)} aria-label="Back to workouts">‹</button><h2>{w.name}</h2></div>
        <div className="lw-hero"><img src={workoutArt(w)} alt="" /><span className="sub">{w.area}</span></div>
        <div className="field"><span className="lb">Minutes</span>
          <div className="stepper">
            <button type="button" onClick={() => setMin(Math.max(5, Number(sel.minutes) - 5))} aria-label="5 minutes less">−</button>
            <input type="number" inputMode="numeric" min="1" value={sel.minutes} onChange={(e) => setMin(e.target.value)} aria-label="Minutes" />
            <button type="button" onClick={() => setMin(Number(sel.minutes) + 5)} aria-label="5 minutes more">+</button>
          </div>
          <div className="chips">{[20, 30, 45, 60, 90].map((m) => <button type="button" key={m} className={`chip${Number(sel.minutes) === m ? ' on' : ''}`} onClick={() => setMin(m)}>{m}</button>)}</div>
        </div>
        <Field label="Calories burned (from your watch or Cult app)" id="lwK">
          <input id="lwK" type="number" inputMode="numeric" min="0" value={sel.kcal} onChange={(e) => { setKE(true); setSel((x) => ({ ...x, kcal: e.target.value })); }} />
        </Field>
        <p className="hint">{kcalEdited ? 'Using your number.' : `Estimated at ${w.kcal_per_min || 6} kcal a minute. Type the real number if you have it.`}</p>
        {S.sets != null && <div className="lw-sets">
          <div className="row-h"><h3>Best sets <span className="sub">optional</span></h3></div>
          {sets.map((x, i) => <div key={i} className="ts"><b>{x.exercise}</b><span>{x.weight} kg × {x.reps} · {x.sets} sets</span><button className="del" onClick={() => setSets((a) => a.filter((_, j) => j !== i))} aria-label="Remove">×</button></div>)}
          <input list="lw-ex" value={ex.exercise} onChange={(e) => setEx((x) => ({ ...x, exercise: e.target.value }))} placeholder="Exercise, e.g. Bench press" aria-label="Exercise" />
          <datalist id="lw-ex">{known.map((n) => <option key={n} value={n} />)}</datalist>
          <div className="lw-set-row">
            {[['weight', 'kg', 2.5], ['reps', 'reps', 1], ['sets', 'sets', 1]].map(([f, u, st]) => (
              <div key={f} className="mini-step"><button type="button" onClick={() => setEx((x) => ({ ...x, [f]: Math.max(0, Number(x[f]) - st) }))} aria-label={`Less ${f}`}>−</button>
                <span><b>{ex[f]}</b><small>{u}</small></span><button type="button" onClick={() => setEx((x) => ({ ...x, [f]: Number(x[f]) + st }))} aria-label={`More ${f}`}>+</button></div>
            ))}
          </div>
          <button type="button" className="btn ghost sm" disabled={!ex.exercise.trim()} onClick={() => { setSets((a) => [...a, ex]); setEx({ exercise: '', weight: ex.weight, reps: ex.reps, sets: ex.sets }); }}>+ Add another exercise</button>
        </div>}
        <button className="btn" onClick={() => save(/cult/i.test(w.name) ? 'cult' : 'manual')}>Log {w.name}</button>
      </>
    );
  }
  return (
    <>
      <h2>Log workout</h2>
      {picks.length > 0 && S.days && <>
        <div className="row-h"><h3>One tap · your usual</h3></div>
        <TileGrid>{picks.map((p) => {
          const w = S.wtypes.find((x) => x.id === p.type_id) || { name: p.name, area: p.area };
          return <Tile key={p.name} img={workoutArt(w)} light tone="teal" num={`${fmt(p.minutes)}m`} label={p.name} sub={`${fmt(p.kcal)} kcal`}
            onClick={async () => { await A.logWorkout(k, { type_id: p.type_id, name: p.name, area: p.area, minutes: p.minutes, kcal: p.kcal, source: 'manual' }); toast(`Logged ${p.name}`); close(); }} />;
        })}</TileGrid>
      </>}
      <div className="row-h"><h3>All workouts</h3><span className="sub">tap to set time</span></div>
      <TileGrid>
        {types.map((w) => <Tile key={w.id} img={workoutArt(w)} light className={favs.includes(w.id) ? 'fav' : ''} tone="teal" label={w.name} sub={favs.includes(w.id) ? '★ favourite' : w.area} onClick={() => pick(w)} />)}
        <button className="tile2 add" onClick={() => open('newWorkout', { back: 'logWorkout' })}><span>+</span>New</button>
      </TileGrid>
    </>
  );
}

export function NewWorkout() {
  const { A, open, toast } = useStore();
  return (
    <>
      <h2>New workout type</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        await A.createWorkoutType({ name: fd.get('name').trim(), area: fd.get('area'), kcal_per_min: Number(fd.get('kpm')) });
        toast('Saved. Tap it to log.'); open('logWorkout');
      }}>
        <Field label="Name" id="nwN"><input id="nwN" name="name" required placeholder="e.g. Cult Boxing" /></Field>
        <div className="two">
          <Field label="Area" id="nwA"><select id="nwA" name="area">{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="kcal per minute" id="nwK"><input id="nwK" name="kpm" type="number" step="0.5" min="1" required defaultValue="7" /></Field>
        </div>
        <button className="btn">Save workout type</button>
      </form>
    </>
  );
}

export const Water = () => { const { today } = useStore(); return <><h2>Water</h2><WaterBlock k={today} /></>; };
export const Weight = () => { const { today, close } = useStore(); return <><h2>Today's weight</h2><WeightBlock k={today} onDone={close} /></>; };
export const Sleep = () => { const { today, close } = useStore(); return <><h2>Good morning</h2><WakeBlock k={today} onDone={close} /></>; };
export const Routine = () => { const { today } = useStore(); return <><h2>Morning routine</h2><RoutineBlock k={today} /></>; };
export const CloseDay = () => { const { today, close } = useStore(); return <><h2>Sign off for today</h2><CloseBlock k={today} onDone={close} /></>; };

export function TaskForm({ task, preset }) {
  const { S, A, close, toast } = useStore();
  const t0 = task || { name: '', type: 'check', weight: 1, days: [0, 1, 2, 3, 4, 5, 6], ...(preset || {}) };
  const [type, setType] = useState(t0.type);
  const [icon, setIcon] = useState(t0.icon || 'check');
  const [img, setImg] = useState(t0.image_url || null);
  const [sure, setSure] = useState(false);
  const routines = S.lists;
  return (
    <>
      <h2>{task ? 'Edit task' : 'New task or goal'}</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        const days = fd.getAll('d').map(Number);
        if (!days.length) { toast('Pick at least one day'); return; }
        const autoKey = type === 'auto' ? fd.get('auto') : null;
        const row = {
          ...(task ? { id: task.id } : {}), type, days, weight: Number(fd.get('weight')), icon, image_url: img,
          name: type === 'auto' ? (fd.get('name') || '').trim() || AUTO_LABEL[autoKey](S.targets) : fd.get('name').trim(),
          auto_key: autoKey,
          target: type === 'number' ? Number(fd.get('target')) || 1 : null,
          unit: type === 'number' || type === 'avoid' ? (fd.get('unit') || '').trim() : null,
          list_id: type === 'checklist' ? fd.get('list') : null,
        };
        await A.saveTask(row); toast(task ? 'Task updated' : 'Task added'); close();
      }}>
        <Field label="Type" id="tT"><select id="tT" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="check">Tick when done</option>
          <option value="number">Number target (pages, minutes, steps)</option>
          <option value="checklist">Checklist from a list (e.g. morning routine)</option>
          <option value="auto">Automatic from my data</option>
          <option value="avoid">Avoid (takes points off, e.g. alcohol)</option>
        </select></Field>
        {type !== 'auto' && <Field label="Task" id="tN"><input id="tN" name="name" required defaultValue={t0.name} placeholder="e.g. Read, 10 min meditation, no phone after 11" /></Field>}
        {type === 'avoid' && <Field label="Counted in" id="tUa"><input id="tUa" name="unit" defaultValue={t0.unit || ''} placeholder="drinks, cigarettes" /></Field>}
        {type === 'number' && <div className="two">
          <Field label="Target" id="tG"><input id="tG" name="target" type="number" min="1" required defaultValue={t0.target || 25} /></Field>
          <Field label="Unit" id="tU"><input id="tU" name="unit" defaultValue={t0.unit || ''} placeholder="pages" /></Field></div>}
        {type === 'checklist' && (routines.length
          ? <Field label="List" id="tL"><select id="tL" name="list" defaultValue={t0.list_id || routines[0].id}>{routines.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></Field>
          : <p className="hint">Create a list in the Lists tab first.</p>)}
        {type === 'auto' && <Field label="Completes when" id="tA"><select id="tA" name="auto" defaultValue={t0.auto_key || 'protein'}>
          {Object.entries(AUTO_LABEL).map(([k2, f]) => <option key={k2} value={k2}>{f(S.targets)}</option>)}</select></Field>}
        <div className="field"><span className="lb">Picture</span>
          <div className="art-pick">
            {TASK_ART.map((a) => <button type="button" key={a} aria-pressed={img === a} onClick={() => setImg(a)}><img src={a} alt="" /></button>)}
          </div>
          <PhotoField value={img && !img.startsWith('/art/') ? img : null} onChange={setImg} icon={icon} kind="task" />
        </div>
        <div className="field"><span className="lb">Icon</span>
          <div className="iconpick">{TASK_ICONS.map((ic) => (
            <button type="button" key={ic} aria-pressed={icon === ic} onClick={() => setIcon(ic)} aria-label={ic}><IconTile name={ic} size="sm" /></button>
          ))}</div></div>
        <div className="field"><span className="lb">{type === 'avoid' ? 'Points taken off for each one' : 'Points in the day score'}</span>
          <div className="weights">{[1, 2, 3, 5].map((w) => (
            <label key={w}><input type="radio" name="weight" value={w} defaultChecked={(t0.weight || 1) === w} /><span>×{w}</span></label>
          ))}</div>
          <p className="hint">×1 for small habits, ×3 or ×5 for the ones that matter most.</p></div>
        <div className="field"><span className="lb">Repeat on</span>
          <div className="days">{[1, 2, 3, 4, 5, 6, 0].map((i) => (
            <label key={i}><input type="checkbox" name="d" value={i} defaultChecked={t0.days.includes(i)} /><span>{DOW[i].slice(0, 2)}</span></label>
          ))}</div></div>
        <button className="btn">{task ? 'Save changes' : 'Add task'}</button>
      </form>
      {task && (sure
        ? <button className="btn" style={{ background: 'var(--bad)' }} onClick={async () => { await A.archiveTask(task.id); toast('Task removed'); close(); }}>Tap again to remove this task</button>
        : <button className="btn ghost" onClick={() => setSure(true)}>Remove task</button>)}
    </>
  );
}

export function ListForm({ list }) {
  const { A, close, toast } = useStore();
  return (
    <>
      <h2>{list ? 'Rename list' : 'New list'}</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        if (list) await A.updateList(list.id, { title: fd.get('title').trim() });
        else await A.createList({ title: fd.get('title').trim(), kind: fd.get('kind') });
        toast(list ? 'List renamed' : 'List created'); close();
      }}>
        <Field label="Title" id="lT"><input id="lT" name="title" required defaultValue={list?.title || ''} placeholder="e.g. Jaipur packing" /></Field>
        {!list && <Field label="Kind" id="lK"><select id="lK" name="kind" defaultValue="note">
          <option value="note">List or note (packing, groceries)</option>
          <option value="routine">Routine (ticked daily as a task)</option></select></Field>}
        <button className="btn">{list ? 'Save' : 'Create list'}</button>
      </form>
    </>
  );
}

export function Measure() {
  const { S, today, A, close, toast } = useStore();
  const b = S.scans[S.scans.length - 1] || {};
  const F = ({ id, name, l, v, st }) => <Field label={l} id={id}><input id={id} name={name} type="number" step={st} defaultValue={v ?? ''} /></Field>;
  return (
    <>
      <h2>Add measurement</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        await A.addScan({ date: fd.get('date'), source: fd.get('source') || null, weight: n(fd.get('weight')), pbf: n(fd.get('pbf')),
          fat_mass: n(fd.get('fat_mass')), smm: n(fd.get('smm')), visceral: n(fd.get('visceral')), whr: n(fd.get('whr')),
          bmr: n(fd.get('bmr')), score: n(fd.get('score')),
          seg: { la: n(fd.get('la')), ra: n(fd.get('ra')), tr: n(fd.get('tr')), ll: n(fd.get('ll')), rl: n(fd.get('rl')) } });
        toast('Measurement saved'); close();
      }}>
        <div className="two">
          <Field label="Date" id="mD"><input id="mD" name="date" type="date" defaultValue={today} required /></Field>
          <Field label="Where" id="mSrc"><input id="mSrc" name="source" defaultValue={b.source || 'InBody at Cult'} /></Field></div>
        <div className="two"><F id="mW" name="weight" l="Weight (kg)" v={b.weight} st="0.1" /><F id="mP" name="pbf" l="Body fat %" v={b.pbf} st="0.1" /></div>
        <div className="two"><F id="mF" name="fat_mass" l="Fat mass (kg)" v={b.fat_mass} st="0.1" /><F id="mS" name="smm" l="Muscle SMM (kg)" v={b.smm} st="0.1" /></div>
        <div className="two"><F id="mV" name="visceral" l="Visceral level" v={b.visceral} st="1" /><F id="mR" name="whr" l="Waist-hip ratio" v={b.whr} st="0.01" /></div>
        <div className="two"><F id="mB" name="bmr" l="BMR (kcal)" v={b.bmr} st="1" /><F id="mSc" name="score" l="InBody score" v={b.score} st="1" /></div>
        <div className="qp-h">Segmental fat (kg)</div>
        <div className="two"><F id="mLa" name="la" l="Left arm" v={b.seg?.la} st="0.1" /><F id="mRa" name="ra" l="Right arm" v={b.seg?.ra} st="0.1" /></div>
        <div className="two"><F id="mTr" name="tr" l="Trunk" v={b.seg?.tr} st="0.1" /><F id="mLl" name="ll" l="Left leg" v={b.seg?.ll} st="0.1" /></div>
        <div className="two"><F id="mRl" name="rl" l="Right leg" v={b.seg?.rl} st="0.1" /><div /></div>
        <p className="hint">Prefilled with your last scan. Change what's different and save.</p>
        <button className="btn">Save measurement</button>
      </form>
    </>
  );
}

export function Blood() {
  const { today, A, close, toast } = useStore();
  return (
    <>
      <h2>Blood test result</h2>
      <form onSubmit={async (e) => {
        e.preventDefault(); const fd = new FormData(e.currentTarget);
        await A.addBlood({ name: fd.get('name').trim(), value: Number(fd.get('value')), unit: fd.get('unit').trim() || null, date: fd.get('date') });
        toast('Result saved'); close();
      }}>
        <Field label="Test" id="bN"><input id="bN" name="name" required list="bList" placeholder="e.g. Vitamin D" />
          <datalist id="bList">{['HbA1c', 'Fasting glucose', 'Vitamin D', 'Vitamin B12', 'Total cholesterol', 'LDL', 'HDL', 'Triglycerides', 'TSH', 'Haemoglobin', 'Uric acid'].map((x) => <option key={x} value={x} />)}</datalist></Field>
        <div className="two">
          <Field label="Value" id="bV"><input id="bV" name="value" type="number" step="any" required inputMode="decimal" /></Field>
          <Field label="Unit" id="bU"><input id="bU" name="unit" placeholder="ng/mL" /></Field></div>
        <Field label="Date" id="bD"><input id="bD" name="date" type="date" defaultValue={today} required /></Field>
        <button className="btn">Save result</button>
      </form>
    </>
  );
}
