// Couples maths: weeks, together-habit progress, the daily race. Partner data is only their shared summaries.
import { calcDay } from './calc.js';
import { addDays, key, parse } from './dates.js';

/** Monday … Sunday of the week that holds `today`. */
export function weekKeys(today) {
  const t = parse(today), mon = addDays(t, -((t.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => key(addDays(mon, i)));
}
const myDone = (S, today, k, pred) => {
  if (k > today) return null;
  const c = calcDay(S, k, today);
  const xs = c.scored.filter((x) => pred(x.task));
  return xs.length ? xs.some((x) => x.credit >= 0.999) : null;
};
const theirDone = (S, k, pred) => {
  const rows = (S.pDays?.[k] || []).filter(pred);
  return rows.length ? rows.some((r) => r.credit >= 0.999) : null;
};

/** One together habit this week: each person's days, days you both did it, and the shared pot. */
export function teamWeek(S, team, today) {
  const ks = weekKeys(today);
  const mine = S.tasks.some((t) => t.team_id === team.id && !t.archived);
  const days = ks.map((k) => {
    const me = mine ? myDone(S, today, k, (t) => t.team_id === team.id) : null;
    const them = theirDone(S, k, (r) => r.team_id === team.id);
    return { k, me: !!me, them: !!them, future: k > today };
  });
  const pot = days.reduce((a, d) => a + (d.me ? 1 : 0) + (d.them ? 1 : 0), 0);
  const both = days.filter((d) => d.me && d.them).length;
  const partnerLinked = Object.values(S.pDays || {}).some((rows) => rows.some((r) => r.team_id === team.id));
  return { days, pot, both, target: team.weekly_target || 10, mine, partnerLinked };
}

/** Today's race and this week's tally. Points = habits completed. */
export function race(S, today) {
  const ks = weekKeys(today);
  const me = ks.map((k) => (k > today ? null : calcDay(S, k, today).scored.filter((x) => x.credit >= 0.999).length));
  const them = ks.map((k) => (k > today ? null : S.pScores?.[k]?.done ?? (S.pDays?.[k] || []).filter((r) => r.credit >= 0.999).length));
  const c = calcDay(S, today, today);
  const mineToday = { done: c.scored.filter((x) => x.credit >= 0.999).length, total: c.scored.length, score: c.score, finished: S.myScores?.[today]?.finished_at };
  const p = S.pScores?.[today];
  const pRows = S.pDays?.[today] || [];
  const theirsToday = { done: p?.done ?? pRows.filter((r) => r.credit >= 0.999).length, total: p?.total ?? pRows.length, score: p?.score ?? 0, finished: p?.finished_at };
  let first = null;
  if (mineToday.finished && theirsToday.finished) first = mineToday.finished < theirsToday.finished ? 'me' : 'them';
  else if (mineToday.finished) first = 'me'; else if (theirsToday.finished) first = 'them';
  const sum = (a) => a.reduce((x, y) => x + (y || 0), 0);
  // days you were both perfect, in a row, up to yesterday (today counts once both finish)
  let bothRun = 0;
  for (let i = 0; i < 60; i++) {
    const k = key(addDays(parse(today), -i));
    const a = calcDay(S, k, today), b = S.pScores?.[k];
    const ok = a.scored.length && a.score >= 0.999 && b && b.total && b.done >= b.total;
    if (ok) bothRun++; else if (i > 0) break;
  }
  return { ks, me, them, week: { me: sum(me), them: sum(them) }, mineToday, theirsToday, first, bothRun };
}
