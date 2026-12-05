// Home = Habits. A few daily habits, each with a streak: 7 days first, then 21 days for a medal.
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Alerts } from '../components/Nudges.jsx';
import { Icon } from '../components/Icons.jsx';
import { isReading } from '../components/Habits.jsx';
import { progState } from '../components/ui.jsx';
import { habitArt } from '../lib/art.js';
import { runShortcut } from '../sheets/Settings.jsx';
import { challengeProgress, habitStreaks, streak, taskName } from '../lib/calc.js';
import { Challenges, QuoteCard, Recap, WinCelebration } from '../components/Gamify.jsx';
import { DOW, lastN, parse } from '../lib/dates.js';
import { race } from '../lib/couple.js';
import { catchUpDays } from '../sheets/CatchUp.jsx';
import { Enso } from './Together.jsx';

const SHORT = { water: 'Water', protein: 'Protein', workout: 'Workout', steps: 'Steps', sleep: 'Sleep' };
const shortName = (t) => SHORT[t.auto_key] || (/^read/i.test(t.name) ? 'Reading' : /job/i.test(t.name) ? 'Jobs' : t.name.split(' ')[0]);
const pct = (v) => `${Math.round(Math.max(0, v || 0) * 100)}%`;
const f0 = (n) => Math.round(n || 0).toLocaleString('en-IN');

export function Medal({ n = 21, size = 44, dim }) {
  return (
    <svg className={`medal${dim ? ' dim' : ''}`} viewBox="0 0 48 56" width={size} height={size * 56 / 48} aria-hidden="true">
      <path d="M14 2h8l4 18-8 2zM34 2h-8l-4 18 8 2z" fill={dim ? '#C9CED8' : '#E2483B'} />
      <path d="M22 2h4l-2 16z" fill={dim ? '#B4BAC6' : '#B8302A'} />
      <circle cx="24" cy="36" r="17" fill={dim ? '#DDE1E8' : '#F6C343'} stroke={dim ? '#B4BAC6' : '#C9921B'} strokeWidth="3" />
      <circle cx="24" cy="36" r="11.5" fill="none" stroke={dim ? '#C2C7D1' : '#FBE08A'} strokeWidth="2" />
      <text x="24" y="40.5" textAnchor="middle" fontFamily="var(--display)" fontWeight="800" fontSize="12" fill={dim ? '#8A90A0' : '#7A5308'}>{n}</text>
    </svg>
  );
}

/** What a habit shows and what its button does. */
function useHabit(task, credit) {
  const { S, today, calc, A, open } = useStore();
  const c = calc(today), t = S.targets, tl = c.d.tlogs[task.id] || {};
  const plan = S.plan?.[today];
  const done = credit >= 0.999;
  if (task.type === 'auto') {
    switch (task.auto_key) {
      case 'water': return { line: `${(c.water / 1000).toFixed(2)} of ${t.water / 1000} L`, btn: '+250', act: () => A.addWater(today, 250), tap: () => open('water') };
      case 'protein': return { line: c.pMode ? `${f0(c.protein)} of ${t.protein} g · added ${f0(c.proteinExtra)}/${f0(c.pExtraTarget)}` : `${f0(c.protein)} of ${t.protein} g`, btn: '+ Add', act: () => open('logFood') };
      case 'workout': return { line: c.rest ? 'Rest day' : `${f0(c.wMin)} of ${t.workoutMin} min${plan && plan.status !== 'done' ? ` · ${plan.title}` : ''}`, btn: done ? null : plan && plan.status === 'planned' ? 'Plan' : 'Log',
        act: () => (plan && plan.status === 'planned' ? open('planDay', { k: today }) : open('logWorkout')) };
      case 'sleep': return { line: `${c.sleep || 0} of ${t.sleep} h`, btn: 'Log', act: () => open('sleep') };
      case 'steps': return { line: c.steps != null ? `${f0(c.steps)} of ${f0(t.steps || 10000)} · from Apple Watch` : 'Syncs from your Apple Watch', btn: done ? null : 'Sync', act: runShortcut };
      default: return { line: pct(credit), btn: null, act: () => {} };
    }
  }
  if (task.type === 'number') {
    const go = () => (isReading(task) ? open('books') : open('taskOne', { id: task.id }));
    const line = `${tl.value || 0} of ${task.target} ${task.unit || (isReading(task) ? 'pages' : '')}`;
    if (isReading(task)) return { line, btn: done ? null : 'Log', act: go };
    const step = task.target >= 10 ? 5 : 1;      // jobs: +5 at a time; tap the row for the exact number
    return { line, btn: done ? null : `+${step}`, act: () => A.setTaskLog(today, task, { value: (Number(tl.value) || 0) + step }), tap: go };
  }
  if (task.type === 'checklist') return { line: `${Math.round(credit * 100)}% of steps`, btn: 'Open', act: () => open('taskOne', { id: task.id }) };
  const toggle = () => A.setTaskLog(today, task, { done: !tl.done });
  return { line: done ? 'Done today' : 'Not done yet', btn: done ? null : 'Done', act: toggle, tap: toggle };
}

function HabitRow({ task, credit, st, chal }) {
  const { S } = useStore();
  const h = useHabit(task, credit);
  const done = credit >= 0.999;
  const run = st?.run || 0;
  return (
    <div className={`hrow ${progState(credit)}${done ? ' done' : ''}`}>
      <button className="hr-main" onClick={h.tap || h.act}>
        <span className="hr-art"><img src={habitArt(task)} alt="" />{done && <span className="hr-ok"><Icon name="check" size={16} /></span>}</span>
        <span className="hr-b">
          <span className="hr-n">{taskName(task, S.targets)}</span>
          <span className="hr-l">{h.line}</span>
          <span className="hr-bar"><i style={{ width: `${Math.min(1, credit) * 100}%` }} /></span>
          <span className="hr-st">
            <span className={`hr-fire${run ? '' : ' off'}`}><Icon name="fire" size={12} />{run ? `${run}-day streak` : 'No streak yet'}</span>
            {chal && <span className="hr-chal">Challenge · day {chal.run}/7</span>}
          </span>
        </span>
      </button>
      {h.btn && <button className="hr-btn" onClick={h.act}>{h.btn}</button>}
    </div>
  );
}

/** A big, swipeable habit card: the painting, the progress, one clear action. */
function HabitCard({ task, credit, st, chal }) {
  const { S, today, calc, open } = useStore();
  const h = useHabit(task, credit);
  const done = credit >= 0.999;
  const run = st?.run || 0;
  const week = lastN(7, parse(today)).map((k) => {
    const x = calc(k).scored.find((y) => y.task.id === task.id);
    return { k, v: x ? x.credit : null };
  });
  const wDone = week.filter((d) => d.v != null && d.v >= 0.999).length;
  return (
    <article className={`hc2${done ? ' done' : ''}`} id={`hc-${task.id}`} aria-label={taskName(task, S.targets)}>
      <button className="hc2-art" onClick={() => open('habitImage', { id: task.id })} style={{ backgroundImage: `url(${habitArt(task)})` }} aria-label={`Change the picture for ${taskName(task, S.targets)}`}>
        <span className="hc2-edit" aria-hidden="true">✎</span>
        {run > 0 && <span className="hc2-fire">🔥 {run}</span>}
        {task.team_id && <span className="hc2-team">together</span>}
        {done && <span className="hc2-ok"><Icon name="check" size={26} /></span>}
      </button>
      <div className="hc2-b">
        <h3>{taskName(task, S.targets)}</h3>
        <span className="hc2-l">{h.line}</span>
        <span className="brush"><i style={{ width: `${Math.max(done ? 1 : 0.04, Math.min(1, credit)) * 100}%` }} /></span>
        <span className="hc2-week" aria-label={`${wDone} of the last 7 days`}>{week.map((d) => (
          <span key={d.k} className={`hw ${d.v == null ? 'na' : d.v >= 0.999 ? 'on' : d.v > 0 ? 'part' : 'off'}${d.k === today ? ' today' : ''}`}>
            <i>{d.v != null && d.v >= 0.999 ? '✓' : ''}</i><small>{DOW[parse(d.k).getDay()][0]}</small></span>
        ))}<b>{wDone}/7</b></span>
        <Level run={run} best={st?.best || 0} done={done} />
        {done ? <span className="hc2-done">Done for today</span> : h.btn && <button className="hc2-btn" onClick={h.act}>{h.btn}</button>}
      </div>
    </article>
  );
}

/** Level 1 is 7 days in a row (habit started), level 2 is 21 (habit built), then 66 (second nature). */
const LEVELS = [[7, 'Level 1 · Spark'], [21, 'Level 2 · Built'], [66, 'Level 3 · Second nature']];
function Level({ run, best, done }) {
  const i = LEVELS.findIndex(([g]) => run < g);
  const [goal, name] = LEVELS[i < 0 ? 2 : i];
  const from = i > 0 ? LEVELS[i - 1][0] : 0;
  const p = Math.min(1, (run - from) / (goal - from));
  const left = goal - run;
  const msg = i < 0 ? 'Mastered. This one is part of you now.'
    : run === 0 ? (best ? `Best was ${best} days. Day 1 starts today.` : 'Day 1 starts today. Seven in a row lights the first badge.')
    : !done ? `${run}-day streak. Do it today or it resets.`
    : left === 1 ? `One more day to ${i === 0 ? 'your first badge' : `level ${i + 2}`}!` : `${left} days to ${i === 0 ? 'your first badge' : `level ${i + 2}`}`;
  return (
    <span className="lvl">
      <span className="lvl-top"><b>{name}</b><span>🔥 {run} · best {best}</span></span>
      <span className="lvl-bar"><i style={{ width: `${p * 100}%` }} /><em style={{ left: '100%' }}>{goal}</em></span>
      <span className={`lvl-msg${run > 0 && !done ? ' warn' : ''}`}>{msg}</span>
    </span>
  );
}

/** Today's habits as a row of small paintings; tap one to jump to its card. */
function HabitDots({ list }) {
  const go = (id) => document.getElementById(`hc-${id}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  return (
    <div className="hb-dots">{list.map((x) => (
      <button key={x.task.id} className={x.credit >= 0.999 ? 'on' : ''} onClick={() => go(x.task.id)} aria-label={x.name} style={{ '--p': Math.min(1, x.credit) }}>
        <img src={habitArt(x.task)} alt="" />
      </button>
    ))}</div>
  );
}

/** A note from your partner, once. */
function CheerBanner({ goTab }) {
  const { S, A } = useStore();
  const P = S.partner;
  const c = P && (S.cheers || []).find((x) => x.from_id === P.id && !x.seen_at);
  if (!c) return null;
  return (
    <section className="cheer-banner">
      <span className="cb-i">{c.kind === 'nudge' ? '🔔' : '👏'}</span>
      <button className="cb-b" onClick={() => goTab?.('together')}><b>{P.name}</b><span>{c.text || (c.kind === 'nudge' ? 'nudged you. Your move!' : 'sent you a high-five')}</span></button>
      <button className="cb-back" onClick={() => { A.sendCheer('clap', 'Thank you!'); A.seeCheers(); }}>👏 Back</button>
    </section>
  );
}

/** You and your partner today, in one glance. */
function PartnerStrip({ goTab }) {
  const { S, today } = useStore();
  if (!S.couple) return null;
  if (!S.partner) {
    return (
      <button className="pstrip invite" onClick={() => goTab?.('together')}>
        <span className="ps-ic">👫</span><span className="ps-b"><b>Build habits together</b><small>Pair with your partner: race, share goals, cheer each other on</small></span><span className="ps-go">›</span>
      </button>
    );
  }
  const r = race(S, today), P = S.partner;
  return (
    <button className="pstrip" onClick={() => goTab?.('together')}>
      <Enso v={r.mineToday.score} size={52} label={`${r.mineToday.done}`} />
      <span className="ps-b"><b>You {r.mineToday.done}/{r.mineToday.total} · {P.name} {r.theirsToday.done}/{r.theirsToday.total}</b>
        <small>{r.first ? `${r.first === 'me' ? 'You' : P.name} finished first today 👑` : r.week.me === r.week.them ? 'Tied this week' : r.week.me > r.week.them ? `You lead the week by ${r.week.me - r.week.them}` : `${P.name} leads the week by ${r.week.them - r.week.me}`}</small></span>
      <Enso v={r.theirsToday.score} size={52} label={`${r.theirsToday.done}`} color="var(--r2)" />
    </button>
  );
}

/** To-dos live in a sheet now; this is the way in. Not part of the score. */
function TodoTouch() {
  const { S, today, open } = useStore();
  const open_ = S.tasks.filter((t) => t.type === 'todo' && !t.archived && !S.tasks.some((x) => x.carried_from === t.id)
    && !(t.on_day && S.days[t.on_day]?.tlogs[t.id]?.done) && (!t.on_day || t.on_day <= today));
  const done = S.tasks.filter((t) => t.type === 'todo' && !t.archived && t.on_day === today && S.days[today]?.tlogs[t.id]?.done).length;
  return (
    <button className="todo-touch" onClick={() => open('todos')}>
      <span className="tt-ic">☑︎</span>
      <span className="tt-b"><b>To-do</b><small>{open_.length ? open_.slice(0, 2).map((t) => t.name).join(' · ') + (open_.length > 2 ? ` +${open_.length - 2}` : '') : done ? `${done} done today. Nice.` : 'Nothing on the list'}</small></span>
      <span className="tt-n">{open_.length || '+'}</span>
    </button>
  );
}

/** What the app still needs from you today. Each item disappears once it's logged. */
function ToRecord() {
  const { S, today, calc, open } = useStore();
  const seen = useRef({});          // last render's items, so a logged one can pop before it goes
  const [, force] = useState(0);
  const c = calc(today);
  const h = new Date().getHours();
  const items = [];
  if (!c.sleep && h >= 4) items.push(['sleep', '🌙', 'Sleep', 'hours and sleep score', () => open('sleep')]);
  else if (c.sleep && c.log.sleep_score == null) items.push(['score', '✨', 'Sleep score', `${c.sleep} h logged, add the score`, () => open('sleep')]);
  if (c.weight == null && h >= 4) items.push(['weight', '⚖️', 'Weight', 'before breakfast is best', () => open('weightPage')]);
  if (c.steps == null && h >= 18) items.push(['steps', '👣', 'Steps', 'sync from Apple Watch', runShortcut]);
  const miss = catchUpDays(S, today).filter((d) => d.k >= lastN(14, parse(today))[0]);
  if (miss.length) items.push(['catch', '🗓️', `Catch up ${miss.length}`, 'fill missed days in one tap', () => open('catchUp')]);
  const ids = items.map((x) => x[0]);
  const leaving = Object.values(seen.current).filter((x) => !ids.includes(x[0]) && !x.gone);
  useEffect(() => {
    if (!leaving.length) { seen.current = Object.fromEntries(items.map((x) => [x[0], x])); return undefined; }
    const tm = setTimeout(() => { leaving.forEach((x) => { x.gone = true; }); seen.current = Object.fromEntries(items.map((x) => [x[0], x])); force((n) => n + 1); }, 450);
    return () => clearTimeout(tm);
  });
  const show = [...items.map((x) => [...x, false]), ...leaving.map((x) => [...x.slice(0, 5), true])];
  if (!show.length) return null;
  return (
    <section className="to-record">
      <div className="tr-h"><h3>To record</h3><span className="sub">{items.length ? `${items.length} left` : 'all done ✓'}</span></div>
      <div className="tr-row">{show.map(([id, e, l, sub, go, pop]) => (
        <button key={id} className={`tr-item${pop ? ' pop' : ''}`} onClick={go} title={sub}><span className="tr-e">{e}</span><b>{l}</b><span className="tr-plus">+</span></button>
      ))}</div>
    </section>
  );
}

export default function Home({ goTab }) {
  const { S, today, calc, open } = useStore();
  const c = calc(today), t = S.targets;
  const sts = habitStreaks(S, today);
  const list = c.scored.map((x) => ({ ...x, name: taskName(x.task, t), st: sts[x.task.id] && { ...sts[x.task.id], id: x.task.id } }));
  const sorted = [...list].sort((a, b) => (a.credit >= 0.999) - (b.credit >= 0.999) || a.task.sort - b.task.sort);
  const doneN = list.filter((x) => x.credit >= 0.999).length;
  const perfect = streak(S, today);
  const days = lastN(7, parse(today));
  const msg = !list.length ? 'Add a habit to start.' : doneN === list.length ? 'Everything done. Perfect day!' : list.length - doneN === 1 ? 'One left. Finish it.' : doneN ? `${list.length - doneN} left today.` : 'Start with the easiest one.';
  const R = 40, C = 2 * Math.PI * R;
  const streaks = list.filter((x) => x.st?.run >= 2).sort((a, b) => (a.credit >= 0.999) - (b.credit >= 0.999) || b.st.run - a.st.run).slice(0, 4);
  const chals = Object.fromEntries((S.challenges || []).filter((x) => x.status === 'active').map((x) => [x.task_id, challengeProgress(S, x, today)]));

  return (
    <>
      <QuoteCard />
      <CheerBanner goTab={goTab} />
      <Alerts k={today} />
      <section className={`card hb-hero${doneN === list.length && list.length ? ' perfect' : ''}`} onClick={(e) => { if (!e.target.closest('.hb-week')) open('insights', { m: 'score' }); }} role="button" tabIndex={0} aria-label="See your numbers">
        <span className="hb-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} className="sr-trk" />
            {c.score > 0.001 && <circle cx="50" cy="50" r={R} className="sr-arc" strokeDasharray={`${(Math.min(1, c.score) * C).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 50 50)" />}
          </svg>
          <b>{doneN}<small>/{list.length}</small></b>
        </span>
        <div className="hb-b">
          <div className="hb-msg">{msg}</div>
          <div className="sub">Day score {pct(c.score)}{perfect ? ` · ${perfect} perfect day${perfect > 1 ? 's' : ''} in a row` : ''}</div>
          {streaks.length > 0 && <div className="hb-streaks">{streaks.map((x) => (
            <span key={x.task.id} className={x.credit >= 0.999 ? 'safe' : 'risk'} title={x.credit >= 0.999 ? 'Done today' : 'Not done yet today'}>🔥 {x.st.run} <em>{shortName(x.task)}</em></span>
          ))}</div>}
          <div className="hb-week">{days.map((k) => {
            const s = calc(k).score;
            return (
              <button key={k} className={`${k === today ? 'today ' : ''}${s >= 0.999 ? 'full' : s >= 0.5 ? 'half' : s > 0 ? 'low' : ''}`} onClick={() => open('day', { k })} aria-label={`${k}: ${pct(s)}`}>
                <i style={{ '--p': Math.min(1, s) }} /><span>{DOW[parse(k).getDay()][0]}</span>
              </button>
            );
          })}</div>
        </div>
      </section>

      <ToRecord />
      <TodoTouch />

      <section className="hb-sec" aria-label="Today's habits">
        <div className="hb-lh"><h3>Today's practice</h3><button className="link" onClick={() => open('task')}>+ Habit</button></div>
        <HabitDots list={sorted} />
        <div className="hb-carousel">
          {sorted.map((x, i) => <HabitCard key={x.task.id} task={x.task} credit={x.credit} st={x.st} chal={chals[x.task.id]} />)}
          <button className="hc2 hc2-add" onClick={() => open('task')}><span>+</span>Add a habit</button>
        </div>
      </section>

      <PartnerStrip goTab={goTab} />

      <Challenges />
      <Recap />
      <WinCelebration />
    </>
  );
}
