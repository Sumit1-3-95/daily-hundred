// App data store. Loads everything for the signed-in user once, keeps it in memory,
// and writes every change to Supabase. Small, frequent actions (ticks, water, quantities)
// update the screen first and roll back if the save fails.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAll, supabase } from './lib/supabase.js';
import { addDays, key, parse, todayKey } from './lib/dates.js';
import { calcDay, emptyDay, taskName } from './lib/calc.js';
import { habitArt } from './lib/art.js';
import { byTitle } from './lib/challenges.js';
import { cheerOf } from './lib/cheers.js';
import { MEAL_DUE, mealPlan } from './lib/mealplan.js';
import { MEALS } from './lib/dates.js';

const DEFAULT_TARGETS = { bmr: 1605, deficit: 500, workoutMin: 45, protein: 100, kcal: 2000, water: 3000, sleep: 8, activeKcal: 400, steps: 8000, goalWeight: 71.5, startWeight: 77.1 };
const HISTORY_DAYS = 120;

/** A short, partner-safe line for a shared habit: progress only, no private numbers beyond the habit itself. */
function shareLine(task, c, S, credit) {
  if (credit >= 0.999) return 'Done';
  if (task.type === 'number') return `${Number(c.d.tlogs[task.id]?.value) || 0} of ${task.target}${task.unit ? ` ${task.unit}` : ''}`;
  if (task.type === 'auto') return `${Math.round(credit * 100)}%`;
  return credit > 0 ? `${Math.round(credit * 100)}%` : 'Not yet';
}

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ session, children }) {
  const uid = session.user.id;
  const ref = useRef(null);
  const [, setTick] = useState(0);
  const [status, setStatus] = useState('loading');
  const [toastMsg, setToastMsg] = useState('');
  const [sheet, setSheet] = useState(null);
  const [today, setToday] = useState(todayKey());
  const toastTimer = useRef();

  const render = () => setTick((t) => t + 1);
  const commit = (fn) => { fn(ref.current); render(); };
  const toast = useCallback((m) => {
    setToastMsg(m); clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2200);
  }, []);
  const track = (name, props = {}) => { supabase.from('events').insert({ user_id: uid, name, props }).then(() => {}); };

  // roll over to the new day while the app stays open
  const [tick, setTick2] = useState(0);
  useEffect(() => { const i = setInterval(() => { setToday(todayKey()); setTick2((n) => n + 1); }, 60000); return () => clearInterval(i); }, []);
  const filling = useRef(false);
  // log default meals once their time has passed (today, and yesterday if it wasn't closed)
  useEffect(() => {
    if (status !== 'ready' || filling.current) return;
    filling.current = true;
    A.autofill().catch(() => {}).then(() => A.rollover()).catch(() => {}).finally(() => { filling.current = false; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, today, Math.floor(tick / 5)]);

  async function load() {
    const since = key(addDays(new Date(), -HISTORY_DAYS));
    const own = (t) => () => supabase.from(t).select('*').eq('user_id', uid);
    const ranged = (t, col = 'day') => () => supabase.from(t).select('*').eq('user_id', uid).gte(col, since).order(col);
    const [profile, foods, wtypes, tasks, lists, items, nudges, dayLogs, foodLogs, workouts, taskLogs, scans, blood] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle().then((r) => { if (r.error) throw r.error; return r.data; }),
      fetchAll(own('foods')), fetchAll(own('workout_types')), fetchAll(own('tasks')), fetchAll(own('lists')),
      fetchAll(own('list_items')), fetchAll(own('nudges')),
      fetchAll(ranged('day_logs')), fetchAll(ranged('food_logs')), fetchAll(ranged('workouts')), fetchAll(ranged('task_logs')),
      fetchAll(() => supabase.from('body_scans').select('*').eq('user_id', uid).order('date')),
      fetchAll(() => supabase.from('blood_results').select('*').eq('user_id', uid).order('date')),
    ]);
    // the plan table is optional (migration 0006); the app works without it
    let plan = [];
    try { plan = await fetchAll(() => supabase.from('plan_days').select('*').eq('user_id', uid).order('day')); } catch { plan = []; }
    // books are optional too (migration 0009)
    let books = [], bookNotes = [];
    try {
      [books, bookNotes] = await Promise.all([
        fetchAll(() => supabase.from('books').select('*').eq('user_id', uid).order('sort')),
        fetchAll(() => supabase.from('book_notes').select('*').eq('user_id', uid).order('created_at', { ascending: false })),
      ]);
    } catch { books = null; bookNotes = []; }
    // challenges are optional (migration 0013)
    let challenges = null;
    try { challenges = await fetchAll(() => supabase.from('challenges').select('*').eq('user_id', uid).order('sort')); } catch { challenges = null; }
    const couple = await loadCouple();
    // strength sets and check-ups are optional (migration 0015)
    let sets = null, records = null;
    try { sets = await fetchAll(() => supabase.from('workout_sets').select('*').eq('user_id', uid).order('day')); } catch { sets = null; }
    try { records = await fetchAll(() => supabase.from('health_records').select('*').eq('user_id', uid).order('date')); } catch { records = null; }
    const S = {
      uid, email: session.user.email, ...couple, sets, records, profile: profile || { id: uid, name: '' },
      targets: { ...DEFAULT_TARGETS, ...(profile?.targets || {}) },
      foods, foodsById: Object.fromEntries(foods.map((f) => [f.id, f])),
      wtypes, tasks, lists: lists.sort((a, b) => a.sort - b.sort), items: items.sort((a, b) => a.sort - b.sort),
      nudges: nudges.sort((a, b) => a.at_time.localeCompare(b.at_time)), scans, blood, days: {},
      plan: Object.fromEntries(plan.map((p) => [p.day, p])),
      books, bookNotes, challenges,
    };
    const day = (k) => (S.days[k] ||= emptyDay());
    dayLogs.forEach((r) => { day(r.day).log = r; });
    foodLogs.forEach((r) => day(r.day).food.push(r));
    workouts.forEach((r) => day(r.day).workouts.push(r));
    taskLogs.forEach((r) => { day(r.day).tlogs[r.task_id] = r; });
    ref.current = S;
    // name given at sign-up
    const nm = session.user.user_metadata?.name;
    if (!S.profile.name && nm) supabase.from('profiles').update({ name: nm }).eq('id', uid).then(() => { S.profile.name = nm; render(); });
  }

  /** Partner, their shared habits and day scores, together habits and cheers (migration 0014; optional). */
  async function loadCouple() {
    const since = key(addDays(new Date(), -35));
    const pi = await supabase.rpc('partner_info');
    if (pi.error) return { couple: false, partner: null, pDays: {}, pScores: {}, teams: [], cheers: [], myScores: {} };
    const partner = pi.data?.[0] ? { id: pi.data[0].id, name: pi.data[0].name, avatar_url: pi.data[0].avatar_url || null } : null;
    const [teams, cheers, myScores, pRows, pScores] = await Promise.all([
      fetchAll(() => supabase.from('team_habits').select('*').eq('archived', false).order('created_at')).catch(() => []),
      fetchAll(() => supabase.from('cheers').select('*').gte('created_at', new Date(Date.now() - 14 * 864e5).toISOString()).order('created_at', { ascending: false })).catch(() => []),
      fetchAll(() => supabase.from('daily_scores').select('*').eq('user_id', uid).gte('day', since)).catch(() => []),
      partner ? fetchAll(() => supabase.from('habit_days').select('*').eq('user_id', partner.id).gte('day', since)).catch(() => []) : [],
      partner ? fetchAll(() => supabase.from('daily_scores').select('*').eq('user_id', partner.id).gte('day', since)).catch(() => []) : [],
    ]);
    const pDays = {};
    pRows.forEach((r) => { (pDays[r.day] ||= []).push(r); });
    return { couple: true, partner, pDays, pScores: Object.fromEntries(pScores.map((r) => [r.day, r])), myScores: Object.fromEntries(myScores.map((r) => [r.day, r])),
      teams: teams.filter((t) => !partner || t.members.includes(partner.id)), cheers };
  }
  const refreshCouple = async () => { if (!ref.current) return; Object.assign(ref.current, await loadCouple()); render(); };
  // a partner's high-five should land while the app is open: check every 30 s when visible
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const tick = () => { if (document.visibilityState === 'visible' && ref.current?.partner) refreshCouple().catch(() => {}); };
    const t = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Publish today's (and yesterday's) summary of SHARED habits for the partner to see. Only the summary leaves this phone.
  const sent = useRef({});
  const publish = useRef(null);
  useEffect(() => {
    const S0 = ref.current;
    if (status !== 'ready' || !S0?.couple) return;
    clearTimeout(publish.current);
    publish.current = setTimeout(async () => {
      const S = ref.current;
      for (const k of [key(addDays(parse(today), -1)), today]) {
        const c = calcDay(S, k, today);
        const rows = c.scored.filter((x) => x.task.shared !== false).map((x) => ({
          user_id: uid, day: k, task_id: x.task.id, team_id: x.task.team_id || null, name: taskName(x.task, S.targets),
          art: habitArt(x.task), credit: Math.round(x.credit * 1000) / 1000, line: shareLine(x.task, c, S, x.credit),
        }));
        const fresh = rows.filter((r) => sent.current[`${k}|${r.task_id}`] !== JSON.stringify(r));
        if (fresh.length) {
          const { error } = await supabase.from('habit_days').upsert(fresh, { onConflict: 'user_id,day,task_id' });
          if (!error) fresh.forEach((r) => { sent.current[`${k}|${r.task_id}`] = JSON.stringify(r); });
        }
        const hidden = c.scored.filter((x) => x.task.shared === false && sent.current[`${k}|${x.task.id}|hidden`] !== true);
        if (hidden.length) {
          await supabase.from('habit_days').delete().eq('user_id', uid).eq('day', k).in('task_id', hidden.map((x) => x.task.id));
          hidden.forEach((x) => { sent.current[`${k}|${x.task.id}|hidden`] = true; delete sent.current[`${k}|${x.task.id}`]; });
        }
        const done = c.scored.filter((x) => x.credit >= 0.999).length;
        const prev = S.myScores?.[k];
        const sc = { user_id: uid, day: k, score: Math.round(c.score * 1000) / 1000, done, total: c.scored.length,
          finished_at: prev?.finished_at || (c.scored.length && done === c.scored.length ? new Date().toISOString() : null) };
        if (JSON.stringify(sc) !== sent.current[`score|${k}`]) {
          const { data, error } = await supabase.from('daily_scores').upsert(sc, { onConflict: 'user_id,day' }).select().single();
          if (!error) { sent.current[`score|${k}`] = JSON.stringify(sc); (S.myScores ||= {})[k] = data || sc; }
        }
      }
    }, 1500);
  });
  // partner updates: refresh every 2 minutes while open
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const i = setInterval(() => { if (document.visibilityState === 'visible') refreshCouple().catch(() => {}); }, 120000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // coming back to the app (e.g. after the Apple Health Shortcut ran): refresh, at most once a minute
  useEffect(() => {
    let last = Date.now();
    const h = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60000 || !ref.current) return;
      last = Date.now();
      load().then(render).catch(() => {});
    };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load().then(() => { setStatus('ready'); track('app_open'); })
      .catch((e) => { console.error(e); setStatus(e.message || 'Could not load your data'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // ---------- helpers ----------
  const day = (k) => (ref.current.days[k] ||= emptyDay());
  async function q(p) {
    const { data, error } = await p;
    if (error) { toast(`Not saved: ${error.message}`); throw error; }
    return data;
  }
  const cheer = (k, before) => {
    const after = calcDay(ref.current, k, today).score;
    if (before < 0.999 && after >= 0.999) { toast('100%. Perfect day!'); track('perfect_day', { day: k }); }
  };
  const scoreOf = (k) => calcDay(ref.current, k, today).score;

  // ---------- actions ----------
  const A = {
    reload: async () => { await load(); render(); },

    saveDay: async (k, patch) => {
      const d = day(k), prev = d.log, before = scoreOf(k);
      commit(() => { d.log = { water_ml: 0, closed: false, rest: false, ...(prev || {}), user_id: uid, day: k, ...patch }; });
      try {
        const row = await q(supabase.from('day_logs').upsert({ user_id: uid, day: k, ...patch, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,day' }).select().single());
        commit(() => { d.log = row; });
        cheer(k, before);
      } catch { commit(() => { d.log = prev; }); }
    },
    /** Tick a supplement for the day. When all your supplements are in, the Supplements habit is done. */
    toggleSupp: async (k, id) => {
      const S = ref.current, cur = day(k).log?.supps || [];
      const supps = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      await A.saveDay(k, { supps });
      const favs = S.profile.prefs?.supps || [];
      const task = S.tasks.find((t) => !t.archived && t.type === 'check' && /supplement|vitamin/i.test(t.name || ''));
      if (task && favs.length) {
        const all = favs.every((f) => supps.includes(f));
        if (!!day(k).tlogs[task.id]?.done !== all) await A.setTaskLog(k, task, { done: all });
      }
      track('supp_toggled', {});
    },
    addWater: (k, ml) => {
      const cur = day(k).log?.water_ml || 0;
      track('water_logged', { ml });
      return A.saveDay(k, { water_ml: Math.max(0, cur + ml) });
    },
    closeDay: async (k) => {
      if (!day(k).food.length) { toast('Log at least one meal before closing the day'); return false; }
      await A.saveDay(k, { closed: true });
      const c = calcDay(ref.current, k, today);
      const moved = await A.carryTodos(k, key(addDays(parse(k), 1)));
      toast(`Day closed. Deficit: ${Math.round(c.deficit).toLocaleString('en-IN')} kcal${moved ? ` · ${moved} to-do${moved > 1 ? 's' : ''} moved to tomorrow` : ''}`);
      track('day_closed', { deficit: Math.round(c.deficit) });
      return true;
    },

    logFood: async (k, foodId, meal, qty = 1) => {
      const d = day(k), before = scoreOf(k);
      const same = d.food.find((f) => f.food_id === foodId && f.meal === meal);
      track('food_logged', { meal });
      if (same) return A.setFoodQty(k, same, Number(same.qty) + qty);
      const row = await q(supabase.from('food_logs').insert({ user_id: uid, day: k, food_id: foodId, meal, qty }).select().single());
      commit(() => d.food.push(row));
      cheer(k, before);
    },
    setFoodQty: async (k, row, qty) => {
      const d = day(k), prevQty = row.qty;
      if (qty <= 0) {
        commit(() => { d.food = d.food.filter((f) => f.id !== row.id); });
        try { await q(supabase.from('food_logs').delete().eq('id', row.id)); } catch { commit(() => d.food.push(row)); }
        return;
      }
      commit(() => { row.qty = qty; });
      try { await q(supabase.from('food_logs').update({ qty, is_default: false }).eq('id', row.id)); row.is_default = false; } catch { commit(() => { row.qty = prevQty; }); }
    },
    // ---------- one-time to-dos ----------
    addTodo: async (name, weight = 1, k = today) => {
      const sort = Math.min(0, ...ref.current.tasks.filter((x) => x.type === 'todo').map((x) => x.sort)) - 1;   // newest on top
      const row = await q(supabase.from('tasks').insert({ user_id: uid, name, type: 'todo', weight, on_day: k, days: [0, 1, 2, 3, 4, 5, 6], sort }).select().single());
      commit((S) => S.tasks.push(row));
      track('todo_added', { weight });
    },
    /** Move unfinished to-dos of `fromK` to `toK` (to-dos aren't scored, so they just move). */
    carryTodos: async (fromK, toK) => {
      const S = ref.current;
      const open = S.tasks.filter((t) => t.type === 'todo' && !t.archived && t.on_day === fromK && !S.days[fromK]?.tlogs[t.id]?.done
        && !S.tasks.some((x) => x.carried_from === t.id));
      if (!open.length) return 0;
      const ids = open.map((t) => t.id);
      await q(supabase.from('tasks').update({ on_day: toK }).in('id', ids));
      commit((S2) => { S2.tasks = S2.tasks.map((t) => (ids.includes(t.id) ? { ...t, on_day: toK } : t)); });
      return ids.length;
    },
    /** Change a to-do: rename, move to a day (null = someday), or reorder. */
    updateTodo: async (id, patch) => {
      const prev = ref.current.tasks.find((t) => t.id === id);
      commit((S) => { S.tasks = S.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)); });
      try { await q(supabase.from('tasks').update(patch).eq('id', id)); } catch { commit((S) => { S.tasks = S.tasks.map((t) => (t.id === id ? prev : t)); }); }
    },
    /** Tick / untick a to-do. Someday to-dos land on today when you tick them. */
    toggleTodo: async (task) => {
      const k = task.on_day || today;
      if (!task.on_day) await A.updateTodo(task.id, { on_day: today });
      const done = !!day(k).tlogs[task.id]?.done;
      await A.setTaskLog(k, task, { done: !done });
      if (!done) track('todo_done', {});
    },
    /** When the date changes, bring forward anything left from earlier days. */
    rollover: async () => {
      const S = ref.current;
      const past = [...new Set(S.tasks.filter((t) => t.type === 'todo' && !t.archived && t.on_day && t.on_day < today).map((t) => t.on_day))].sort();
      let n = 0;
      for (const d of past) n += await A.carryTodos(d, today);
      if (n) track('todos_rolled', { n });
    },
    autofill: async () => {
      if (!ref.current.profile.prefs?.autofill) return;   // protein mode: no default meals logged for you
      const S = ref.current, plan = mealPlan(S), now = new Date();
      const hour = now.getHours() + now.getMinutes() / 60;
      const yday = key(addDays(new Date(), -1));
      const added = [];
      for (const [k, isToday] of [[yday, false], [today, true]]) {
        const d = S.days[k];
        if (!isToday && (!d || d.log?.closed)) continue;   // only fill yesterday if you were tracking it
        const done = d?.log?.autofilled || [];
        const fill = MEALS.filter((m) => (!isToday || hour >= MEAL_DUE[m]) && !done.includes(m)
          && !(d?.food || []).some((f) => f.meal === m) && (plan[m] || []).length);
        if (!fill.length) continue;
        for (const m of fill) {
          const rows = plan[m].filter((x) => S.foodsById[x.food_id] && !S.foodsById[x.food_id].archived)
            .map((x) => ({ user_id: uid, day: k, food_id: x.food_id, qty: x.qty, meal: m, is_default: true }));
          if (!rows.length) continue;
          const ins = await q(supabase.from('food_logs').insert(rows).select());
          commit(() => day(k).food.push(...ins));
          if (isToday) added.push(m.toLowerCase());
        }
        await A.saveDay(k, { autofilled: [...done, ...fill] });
      }
      if (added.length) { toast(`Logged your usual ${added.join(', ')}. Tap Food to change.`); track('meals_autofilled', { meals: added }); }
    },
    repeatMeal: async (fromK, meal, toK) => {
      const src = day(fromK).food.filter((f) => f.meal === meal);
      for (const f of src) await A.logFood(toK, f.food_id, meal, Number(f.qty));
      track('meal_repeated', { meal });
      toast(`Added yesterday's ${meal.toLowerCase()}`);
    },
    /** Take one serving of a food off today's log (newest entry first, preferring the given meal). */
    removeOneFood: (k, foodId, meal) => {
      const rows = day(k).food.filter((f) => f.food_id === foodId);
      const row = rows.filter((f) => f.meal === meal).pop() || rows.pop();
      if (row) return A.setFoodQty(k, row, Number(row.qty) - 1);
    },
    createFood: async (f) => {
      const clean = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== null && v !== undefined && v !== ''));
      const row = await q(supabase.from('foods').insert({ user_id: uid, ...clean }).select().single());
      commit((S) => { S.foods.push(row); S.foodsById[row.id] = row; });
      track('food_created');
      return row;
    },

    logWorkout: async (k, w) => {
      const before = scoreOf(k);
      const row = await q(supabase.from('workouts').insert({ user_id: uid, day: k, ...w }).select().single());
      commit(() => day(k).workouts.push(row));
      track('workout_logged', { source: w.source, minutes: w.minutes });
      cheer(k, before);
      return row;
    },
    deleteWorkout: async (k, row) => {
      await q(supabase.from('workouts').delete().eq('id', row.id));
      commit(() => { day(k).workouts = day(k).workouts.filter((w) => w.id !== row.id); });
    },
    createWorkoutType: async (w) => {
      const row = await q(supabase.from('workout_types').insert({ user_id: uid, ...w }).select().single());
      commit((S) => S.wtypes.push(row));
      return row;
    },

    setTaskLog: async (k, task, patch) => {
      const d = day(k), prev = d.tlogs[task.id], before = scoreOf(k);
      const next = { done: false, value: null, items: [], ...(prev || {}), ...patch };
      if (task.type === 'number') next.done = (Number(next.value) || 0) >= (task.target || 1);
      if (task.type === 'checklist') {
        const its = ref.current.items.filter((i) => i.list_id === task.list_id);
        next.done = its.length > 0 && its.every((i) => next.items.includes(i.id));
      }
      commit(() => { d.tlogs[task.id] = { ...next, user_id: uid, day: k, task_id: task.id }; });
      try {
        const row = await q(supabase.from('task_logs').upsert({
          user_id: uid, day: k, task_id: task.id, done: next.done, value: next.value, items: next.items, updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id,day,task_id' }).select().single());
        commit(() => { d.tlogs[task.id] = row; });
        track('task_updated', { type: task.type, done: next.done });
        cheer(k, before);
      } catch { commit(() => { if (prev) d.tlogs[task.id] = prev; else delete d.tlogs[task.id]; }); }
    },
    toggleChecklistItem: (k, task, itemId) => {
      const cur = day(k).tlogs[task.id]?.items || [];
      return A.setTaskLog(k, task, { items: cur.includes(itemId) ? cur.filter((x) => x !== itemId) : [...cur, itemId] });
    },
    saveTask: async (t) => {
      if (t.id) {
        const { id, ...rest } = t;
        const row = await q(supabase.from('tasks').update(rest).eq('id', id).select().single());
        commit((S) => { S.tasks = S.tasks.map((x) => (x.id === id ? row : x)); });
        return row;
      }
      const sort = Math.max(0, ...ref.current.tasks.map((x) => x.sort)) + 1;
      const row = await q(supabase.from('tasks').insert({ user_id: uid, sort, ...t }).select().single());
      commit((S) => S.tasks.push(row));
      track('task_created', { type: t.type, weight: t.weight });
      return row;
    },
    archiveTask: async (id) => {
      await q(supabase.from('tasks').update({ archived: true }).eq('id', id));
      commit((S) => { S.tasks = S.tasks.map((x) => (x.id === id ? { ...x, archived: true } : x)); });
    },

    createList: async ({ title, kind }) => {
      const sort = Math.max(0, ...ref.current.lists.map((x) => x.sort)) + 1;
      const row = await q(supabase.from('lists').insert({ user_id: uid, title, kind, sort }).select().single());
      commit((S) => S.lists.push(row));
      track('list_created', { kind });
      return row;
    },
    updateList: async (id, patch) => {
      const row = await q(supabase.from('lists').update(patch).eq('id', id).select().single());
      commit((S) => { S.lists = S.lists.map((x) => (x.id === id ? row : x)); });
    },
    deleteList: async (id) => {
      await q(supabase.from('lists').delete().eq('id', id));
      commit((S) => { S.lists = S.lists.filter((x) => x.id !== id); S.items = S.items.filter((i) => i.list_id !== id); });
    },
    addItem: async (listId, text) => {
      const sort = Math.max(0, ...ref.current.items.filter((i) => i.list_id === listId).map((i) => i.sort)) + 1;
      const row = await q(supabase.from('list_items').insert({ user_id: uid, list_id: listId, text, sort }).select().single());
      commit((S) => S.items.push(row));
      track('list_item_added');
    },
    updateItem: async (item, patch) => {
      const prev = { ...item };
      commit(() => Object.assign(item, patch));
      try { await q(supabase.from('list_items').update(patch).eq('id', item.id)); } catch { commit(() => Object.assign(item, prev)); }
    },
    deleteItem: async (id) => {
      await q(supabase.from('list_items').delete().eq('id', id));
      commit((S) => { S.items = S.items.filter((i) => i.id !== id); });
    },
    uncheckAll: async (listId) => {
      await q(supabase.from('list_items').update({ checked: false }).eq('list_id', listId));
      commit((S) => S.items.forEach((i) => { if (i.list_id === listId) i.checked = false; }));
    },

    addScan: async (s) => {
      const row = await q(supabase.from('body_scans').insert({ user_id: uid, ...s }).select().single());
      commit((S) => { S.scans.push(row); S.scans.sort((a, b) => a.date.localeCompare(b.date)); });
      track('body_scan_added');
    },
    addBlood: async (b) => {
      const row = await q(supabase.from('blood_results').insert({ user_id: uid, ...b }).select().single());
      commit((S) => { S.blood.push(row); S.blood.sort((a, b2) => a.date.localeCompare(b2.date)); });
    },

    saveProfile: async (patch) => {
      const row = await q(supabase.from('profiles').update(patch).eq('id', uid).select().single());
      commit((S) => { S.profile = row; S.targets = { ...DEFAULT_TARGETS, ...(row.targets || {}) }; });
    },
    /** Shrink a photo on the device (max 480 px JPEG) and upload it to the public "photos" bucket. Returns its URL. */
    uploadPhoto: async (file, kind = 'misc') => {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.82));
      const path = `${uid}/${kind}-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true });
      if (error) { toast(`Photo not uploaded: ${error.message}`); throw error; }
      track('photo_uploaded', { kind });
      return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl;
    },
    updateWorkoutType: async (id, patch) => {
      const row = await q(supabase.from('workout_types').update(patch).eq('id', id).select().single());
      commit((S) => { S.wtypes = S.wtypes.map((x) => (x.id === id ? row : x)); });
    },
    // ---------- books ----------
    saveBook: async (b) => {
      if (b.id) {
        const { id, ...rest } = b;
        const row = await q(supabase.from('books').update(rest).eq('id', id).select().single());
        commit((S) => { S.books = S.books.map((x) => (x.id === id ? row : x)); });
        return row;
      }
      const sort = Math.max(0, ...(ref.current.books || []).map((x) => x.sort)) + 1;
      const row = await q(supabase.from('books').insert({ user_id: uid, sort, ...b }).select().single());
      commit((S) => { S.books = [...(S.books || []), row]; });
      track('book_added', { status: b.status });
      return row;
    },
    deleteBook: async (id) => {
      await q(supabase.from('books').delete().eq('id', id));
      commit((S) => { S.books = S.books.filter((x) => x.id !== id); S.bookNotes = S.bookNotes.filter((n) => n.book_id !== id); });
    },
    /** A reading session: pages + a note. Moves the book forward, and adds the pages to today's Read habit. */
    logReading: async (book, pages, note) => {
      const S = ref.current;
      const p = Math.max(0, Math.round(Number(pages) || 0));
      const n = await q(supabase.from('book_notes').insert({ user_id: uid, book_id: book.id, day: today, pages: p, note: note?.trim() || null }).select().single());
      commit((S2) => { S2.bookNotes = [n, ...S2.bookNotes]; });
      const read = Math.min(book.total_pages || Infinity, (book.pages_read || 0) + p);
      const done = book.total_pages > 0 && read >= book.total_pages;
      await A.saveBook({ id: book.id, pages_read: read, status: done ? 'read' : 'reading',
        started_on: book.started_on || today, ...(done ? { finished_on: today } : {}) });
      const habit = S.tasks.find((t) => !t.archived && t.type === 'number' && /read|book|page/i.test(t.name));
      if (habit && p) await A.setTaskLog(today, habit, { value: (Number(day(today).tlogs[habit.id]?.value) || 0) + p });
      toast(done ? `Finished ${book.title}!` : `+${p} pages · ${book.title}`);
      track('reading_logged', { pages: p, note: !!note });
    },
    deleteNote: async (id) => {
      await q(supabase.from('book_notes').delete().eq('id', id));
      commit((S) => { S.bookNotes = S.bookNotes.filter((n) => n.id !== id); });
    },
    // ---------- workout plan ----------
    savePlan: async (k, patch) => {
      const prev = ref.current.plan[k];
      commit((S) => { S.plan[k] = { ...prev, ...patch }; });
      try {
        const row = await q(supabase.from('plan_days').update({ ...patch, updated_at: new Date().toISOString() }).eq('user_id', uid).eq('day', k).select().single());
        commit((S) => { S.plan[k] = row; });
      } catch { commit((S) => { S.plan[k] = prev; }); }
    },
    togglePlanItem: (k, itemId) => {
      const p = ref.current.plan[k], cur = p.checked || [];
      return A.savePlan(k, { checked: cur.includes(itemId) ? cur.filter((x) => x !== itemId) : [...cur, itemId] });
    },
    /** Finish the day's plan: log its workouts and mark it done. */
    completePlan: async (k) => {
      const p = ref.current.plan[k];
      // new plans: each activity card carries its own log; log the ones you ticked (or all, if you ticked none)
      const cards = (p.items || []).filter((i) => i.log);
      const ticked = cards.filter((i) => (p.checked || []).includes(i.id));
      const logs = cards.length ? (ticked.length ? ticked : cards).map((i) => i.log) : p.logs || [];
      for (const l of logs) {
        const type = ref.current.wtypes.find((w) => w.name.toLowerCase() === l.name.toLowerCase());
        await A.logWorkout(k, { type_id: type?.id ?? null, name: l.name, area: l.area, minutes: l.minutes, kcal: l.kcal, source: p.place?.includes('Cult') ? 'cult' : 'manual' });
      }
      if (p.kind === 'rest' && k === today) await A.saveDay(k, { rest: true });
      await A.savePlan(k, { status: 'done', checked: (p.items || []).map((i) => i.id) });
      toast(logs.length ? `Done! Logged ${logs.map((l) => l.name).join(' + ')}` : 'Done!');
      track('plan_done', { kind: p.kind });
    },
    skipPlan: (k) => A.savePlan(k, { status: 'skipped' }),
    reopenPlan: (k) => A.savePlan(k, { status: 'planned' }),
    // ---------- challenges: up to 3 at a time, 7 days in a row wins the medal ----------
    addChallenge: async ({ task_id = null, title }) => {
      const sort = Math.max(0, ...(ref.current.challenges || []).map((c) => c.sort)) + 1;
      const row = await q(supabase.from('challenges').insert({ user_id: uid, task_id, title, status: 'next', sort }).select().single());
      commit((S) => { S.challenges = [...(S.challenges || []), row]; });
      track('challenge_added', {});
      return row;
    },
    startChallenge: async (id) => {
      const S = ref.current, ch = S.challenges.find((c) => c.id === id);
      if (S.challenges.filter((c) => c.status === 'active').length >= 3) { toast('Finish one of your 3 challenges first'); return; }
      let task_id = ch.task_id;
      if (!task_id || !S.tasks.some((t) => t.id === task_id && !t.archived)) {
        const lib = byTitle(ch.title);
        const have = lib && S.tasks.find((t) => !t.archived && t.type !== 'todo' && lib.match(t));
        const t = have || await A.saveTask({ name: ch.title, type: 'check', weight: 1, days: [0, 1, 2, 3, 4, 5, 6], ...(lib?.habit || {}) });
        task_id = t.id;
      }
      const row = await q(supabase.from('challenges').update({ status: 'active', started_on: today, task_id }).eq('id', id).select().single());
      commit((S2) => { S2.challenges = S2.challenges.map((c) => (c.id === id ? row : c)); });
      toast(`Challenge on: ${ch.title}, 7 days in a row`);
      track('challenge_started', {});
    },
    /** Level 2: the same habit, now for 21 days; the 7 already done count. */
    continueChallenge: async (ch) => {
      const S = ref.current;
      if ((S.challenges || []).filter((c) => c.status === 'active').length >= 3) { toast('All 3 slots are busy. Finish one first.'); return; }
      const start = ch.won_on ? key(addDays(parse(ch.won_on), -6)) : today;
      const sort = Math.max(0, ...S.challenges.map((c) => c.sort)) + 1;
      const row = await q(supabase.from('challenges').insert({ user_id: uid, task_id: ch.task_id, title: ch.title, status: 'active', goal: 21, started_on: start, sort }).select().single());
      commit((S2) => { S2.challenges = [...S2.challenges, row]; });
      toast(`Level 2: ${ch.title}, 21 days`); track('challenge_level2', {});
    },
    winChallenge: async (id) => {
      const row = await q(supabase.from('challenges').update({ status: 'won', won_on: today }).eq('id', id).select().single());
      commit((S) => { S.challenges = S.challenges.map((c) => (c.id === id ? row : c)); });
      track('challenge_won', {});
    },
    removeChallenge: async (id) => {
      await q(supabase.from('challenges').delete().eq('id', id));
      commit((S) => { S.challenges = S.challenges.filter((c) => c.id !== id); });
    },
    savePrefs: (patch) => A.saveProfile({ prefs: { ...(ref.current.profile.prefs || {}), ...patch } }),
    updateFood: async (id, patch) => {
      const row = await q(supabase.from('foods').update(patch).eq('id', id).select().single());
      commit((S) => { S.foods = S.foods.map((x) => (x.id === id ? row : x)); S.foodsById[id] = row; });
    },
    saveNudge: async (n) => {
      if (n.id) {
        const { id, ...rest } = n;
        const row = await q(supabase.from('nudges').update(rest).eq('id', id).select().single());
        commit((S) => { S.nudges = S.nudges.map((x) => (x.id === id ? row : x)); });
      } else {
        const row = await q(supabase.from('nudges').insert({ user_id: uid, ...n }).select().single());
        commit((S) => { S.nudges.push(row); S.nudges.sort((a, b) => a.at_time.localeCompare(b.at_time)); });
      }
    },
    deleteNudge: async (id) => {
      await q(supabase.from('nudges').delete().eq('id', id));
      commit((S) => { S.nudges = S.nudges.filter((x) => x.id !== id); });
    },
    savePushSub: async (sub) => {
      await q(supabase.from('push_subscriptions').upsert({ user_id: uid, ...sub }, { onConflict: 'endpoint' }));
      track('push_enabled');
    },
    createToken: async () => {
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const token = 'dh_' + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))]
        .map((b) => b.toString(16).padStart(2, '0')).join('');
      await q(supabase.from('api_tokens').insert({ user_id: uid, token_hash: h, label: 'Apple Health Shortcut' }));
      track('token_created');
      return token;
    },
    signOut: async () => { await supabase.auth.signOut(); },

    // ---------- strength: exercise sets ----------
    addSet: async (row) => {
      const r = await q(supabase.from('workout_sets').insert({ user_id: uid, day: today, ...row }).select().single());   // row may carry its own day
      commit((S) => { S.sets = [...(S.sets || []), r]; });
      const prev = (ref.current.sets || []).filter((x) => x.exercise.toLowerCase() === r.exercise.toLowerCase() && x.id !== r.id);
      const best = Math.max(0, ...prev.map((x) => Number(x.weight) * (1 + Number(x.reps) / 30)));
      if (prev.length && Number(r.weight) * (1 + Number(r.reps) / 30) > best) toast(`New personal best: ${r.exercise} 🏆`);
      track('set_logged', {});
      return r;
    },
    deleteSet: async (id) => {
      await q(supabase.from('workout_sets').delete().eq('id', id));
      commit((S) => { S.sets = S.sets.filter((x) => x.id !== id); });
    },
    // ---------- check-ups ----------
    addRecord: async (row) => {
      const r = await q(supabase.from('health_records').insert({ user_id: uid, ...row }).select().single());
      commit((S) => { S.records = [...(S.records || []), r].sort((a, b) => a.date.localeCompare(b.date)); });
      track('record_added', { type: row.type });
      return r;
    },
    deleteRecord: async (id) => {
      await q(supabase.from('health_records').delete().eq('id', id));
      commit((S) => { S.records = S.records.filter((x) => x.id !== id); });
    },

    // ---------- couples ----------
    inviteCode: async () => { const { data, error } = await supabase.rpc('my_invite_code'); if (error) { toast(error.message); throw error; } return data; },
    pair: async (code) => {
      const { data, error } = await supabase.rpc('pair_with', { code });
      if (error) { toast(error.message); throw error; }
      await refreshCouple(); toast(`You're paired with ${data}`); track('paired');
    },
    unpair: async () => { await supabase.rpc('unpair'); await refreshCouple(); toast('Unpaired'); },
    refreshCouple,
    setShared: async (taskId, shared) => {
      commit((S) => { S.tasks = S.tasks.map((t) => (t.id === taskId ? { ...t, shared } : t)); });
      await q(supabase.from('tasks').update({ shared }).eq('id', taskId));
      Object.keys(sent.current).filter((k2) => k2.includes(taskId)).forEach((k2) => delete sent.current[k2]);
      render();
    },
    sendCheer: async (kind, text) => {
      const S = ref.current;
      if (!S.partner) return;
      const row = await q(supabase.from('cheers').insert({ from_id: uid, to_id: S.partner.id, kind, text }).select().single());
      commit((S2) => { S2.cheers = [row, ...(S2.cheers || [])]; });
      const c = cheerOf(kind);
      toast(`${c.label} sent to ${S.partner.name}`);
      track('cheer_sent', { kind });
    },
    seeCheers: async () => {
      const unseen = (ref.current.cheers || []).filter((c) => c.to_id === uid && !c.seen_at).map((c) => c.id);
      if (!unseen.length) return;
      const now = new Date().toISOString();
      commit((S) => { S.cheers = S.cheers.map((c) => (unseen.includes(c.id) ? { ...c, seen_at: now } : c)); });
      await supabase.from('cheers').update({ seen_at: now }).in('id', unseen);
    },
    /** A habit you build together: you create it, link one of your habits; your partner links one of theirs. */
    createTeam: async ({ title, weekly_target = 10, task_id, newTask }) => {
      const S = ref.current;
      if (!S.partner) return;
      let tid = task_id;
      if (!tid) tid = (await A.saveTask({ name: newTask || title, type: 'check', weight: 1, days: [0, 1, 2, 3, 4, 5, 6] })).id;
      const task = ref.current.tasks.find((t) => t.id === tid);
      const row = await q(supabase.from('team_habits').insert({ members: [uid, S.partner.id], title, weekly_target, art: habitArt(task || {}) }).select().single());
      await A.saveTask({ id: tid, team_id: row.id });
      commit((S2) => { S2.teams = [...(S2.teams || []), row]; });
      toast(`Together: ${title}`); track('team_created');
      return row;
    },
    joinTeam: async (team, task_id, newTask) => {
      let tid = task_id;
      if (!tid) tid = (await A.saveTask({ name: newTask || team.title, type: 'check', weight: 1, days: [0, 1, 2, 3, 4, 5, 6] })).id;
      await A.saveTask({ id: tid, team_id: team.id });
      toast(`Joined: ${team.title}`); track('team_joined');
    },
    leaveTeam: async (team) => {
      const mine = ref.current.tasks.filter((t) => t.team_id === team.id);
      for (const t of mine) await A.saveTask({ id: t.id, team_id: null });
      await q(supabase.from('team_habits').update({ archived: true }).eq('id', team.id));
      commit((S) => { S.teams = S.teams.filter((x) => x.id !== team.id); });
    },
  };

  const value = useMemo(() => ({}), []);
  Object.assign(value, {
    S: ref.current, status, today, toast, toastMsg, track, A,
    sheet, open: (name, props = {}) => setSheet({ name, props }), close: () => setSheet(null),
    calc: (k) => calcDay(ref.current, k, today),
  });
  return <Ctx.Provider value={{ ...value }}>{children}</Ctx.Provider>;
}
