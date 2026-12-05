// Catch up: days you forgot to log. Fill a day with your usual numbers in one tap, or tick what you did.
// "Usual" = your own medians from the days you did log (last 60 days), so the charts stay honest.
import { useState } from 'react';
import { useStore } from '../store.jsx';
import { habitArt } from '../lib/art.js';
import { calcDay, taskName } from '../lib/calc.js';
import { lastN, parse } from '../lib/dates.js';
import { frequentWorkouts } from './Forms.jsx';

const med = (a) => { const v = a.filter((x) => x != null && x > 0).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
const title = (k) => parse(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** Your typical day, from what you've logged. */
export function usualDay(S, today) {
  const ks = lastN(60, parse(today)).slice(0, -1);
  const logs = ks.map((k) => S.days[k]?.log).filter(Boolean);
  const cs = ks.map((k) => calcDay(S, k, today));
  const water = med(logs.map((l) => l.water_ml)), steps = med(logs.map((l) => l.steps)), sleep = med(logs.map((l) => Number(l.sleep_hours)));
  const score = med(logs.map((l) => l.sleep_score));
  const extra = med(cs.filter((c) => c.d.food.length).map((c) => c.proteinExtra));
  // the protein add-on you log most
  const count = {};
  ks.forEach((k) => (S.days[k]?.food || []).filter((f) => !f.is_default).forEach((f) => { count[f.food_id] = (count[f.food_id] || 0) + Number(f.qty); }));
  const foodId = Object.entries(count).filter(([id]) => (S.foodsById[id]?.protein || 0) >= 10).sort((a, b) => b[1] - a[1])[0]?.[0]
    || S.foods.find((f) => !f.archived && /protein shake|whey/i.test(f.name))?.id;
  return { water: water ? Math.round(water / 250) * 250 : S.targets.water, steps, sleep, score, extra, foodId };
}

/** Last 30 days (not today): missed = nothing logged; partial = some habits not done. */
export function catchUpDays(S, today) {
  return lastN(31, parse(today)).slice(0, -1).map((k) => {
    const c = calcDay(S, k, today);
    const left = c.scored.filter((x) => x.credit < 0.999);
    return { k, c, missed: !c.hasData, partial: c.hasData && left.length > 0 && c.score < 0.6, left };
  }).filter((d) => d.missed || d.partial).reverse();
}

/** Fill one day with your usual: water, steps, sleep, protein add-on, the planned/usual workout, habits ticked. */
export async function fillUsual(S, A, k, today, U) {
  const c = calcDay(S, k, today);
  const log = c.log || {};
  const patch = {};
  if (!log.water_ml && U.water) patch.water_ml = U.water;
  if (log.steps == null && U.steps) patch.steps = U.steps;
  if (!log.sleep_hours && U.sleep) patch.sleep_hours = U.sleep;
  if (log.sleep_score == null && U.score) patch.sleep_score = Math.round(U.score);
  const plan = S.plan?.[k];
  const rest = plan?.kind === 'rest' || (!plan && parse(k).getDay() === 0);
  if (rest) patch.rest = true;
  if (Object.keys(patch).length) await A.saveDay(k, patch);
  // protein add-on to roughly your usual
  const food = U.foodId && S.foodsById[U.foodId];
  if (food && !c.d.food.some((f) => !f.is_default) && c.pMode) {
    const qty = Math.max(1, Math.round((U.extra || c.pExtraTarget) / Math.max(1, food.protein)));
    await A.logFood(k, food.id, 'Snack', qty);
  }
  // workout: the plan's, else your most frequent
  if (!rest && !c.d.workouts.length) {
    const logs = plan?.items?.some((i) => i.log) ? plan.items.filter((i) => i.log).map((i) => i.log) : plan?.logs?.length ? plan.logs : frequentWorkouts(S, today, 1);
    for (const l of logs) {
      const type = S.wtypes.find((w) => w.name.toLowerCase() === l.name.toLowerCase());
      await A.logWorkout(k, { type_id: l.type_id || type?.id || null, name: l.name, area: l.area, minutes: l.minutes, kcal: l.kcal, source: 'manual' });
    }
  }
  // habits you tick or count
  for (const x of calcDay(S, k, today).scored) {
    if (x.credit >= 0.999) continue;
    if (x.task.type === 'check') await A.setTaskLog(k, x.task, { done: true });
    if (x.task.type === 'number') await A.setTaskLog(k, x.task, { value: x.task.target });
  }
}

export default function CatchUp() {
  const { S, A, today, toast } = useStore();
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);
  const days = catchUpDays(S, today);
  const U = usualDay(S, today);
  const food = U.foodId && S.foodsById[U.foodId];
  const fill = async (ks) => {
    for (const k of ks) { setBusy(k); await fillUsual(S, A, k, today, U); }
    setBusy(null); toast(ks.length > 1 ? `Filled ${ks.length} days with your usual` : 'Day filled');
  };
  const missed = days.filter((d) => d.missed);
  return (
    <>
      <h2>Catch up</h2>
      <p className="hint">Forgot to log? Fill a day with your usual in one tap, or tick only what you did. Logging even roughly keeps your streaks and charts true.</p>
      <div className="cu-usual">
        <b>Your usual day</b>
        <span>💧 {(U.water / 1000).toFixed(2)} L</span>{U.steps && <span>👣 {Math.round(U.steps).toLocaleString('en-IN')}</span>}
        {U.sleep && <span>🌙 {U.sleep} h</span>}{food && <span>🥛 {food.name}</span>}<span>🏋️ planned workout</span><span>✓ habits done</span>
      </div>
      {missed.length > 1 && <button className="btn" disabled={!!busy} onClick={() => fill(missed.map((d) => d.k))}>{busy ? `Filling ${title(busy)}…` : `Fill all ${missed.length} missed days`}</button>}
      {!days.length && <div className="empty">Nothing to catch up. Every day of the last month is logged. 🎉</div>}
      <div className="cu-list">{days.map((d) => (
        <div key={d.k} className={`cu-day${d.missed ? ' missed' : ''}`}>
          <button className="cu-h" onClick={() => setOpen(open === d.k ? null : d.k)} aria-expanded={open === d.k}>
            <span className="cu-d"><b>{title(d.k)}</b><small>{d.missed ? 'nothing logged' : `${d.left.length} habit${d.left.length > 1 ? 's' : ''} open · ${Math.round(d.c.score * 100)}%`}</small></span>
            <span className="cu-go">{open === d.k ? '−' : '+'}</span>
          </button>
          {open === d.k && <div className="cu-body">
            <div className="cu-habits">{d.c.scored.map((x) => {
              const done = x.credit >= 0.999;
              const can = x.task.type === 'check' || x.task.type === 'number';
              return (
                <button key={x.task.id} className={`cu-h2${done ? ' on' : ''}`} disabled={!can || done}
                  onClick={() => A.setTaskLog(d.k, x.task, x.task.type === 'number' ? { value: x.task.target } : { done: true })}>
                  <img src={habitArt(x.task)} alt="" /><span>{taskName(x.task, S.targets)}</span><i>{done ? '✓' : can ? '+' : Math.round(x.credit * 100) + '%'}</i>
                </button>
              );
            })}</div>
            <button className="btn" disabled={!!busy} onClick={() => fill([d.k])}>{busy === d.k ? 'Filling…' : 'Fill with my usual'}</button>
          </div>}
        </div>
      ))}</div>
    </>
  );
}
