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
import { Challenges, Collection, LevelMarks, Recap, WinCelebration } from '../components/Gamify.jsx';
import { DOW, addDays, key, lastN, parse } from '../lib/dates.js';
import { race } from '../lib/couple.js';
import { Enso, flyCheer } from './Together.jsx';
import Avatar, { firstName } from '../components/Avatar.jsx';
import { cheerArt, cheerOf } from '../lib/cheers.js';
import { mySupps, takenOn } from '../lib/supplements.js';
import { isDemo } from '../lib/demo.js';
import ZenCards from '../components/ZenCards.jsx';

const SHORT = { water: 'Water', protein: 'Protein', workout: 'Workout', steps: 'Steps', sleep: 'Sleep' };
const shortName = (t) => SHORT[t.auto_key] || (/^read/i.test(t.name) ? 'Reading' : /job/i.test(t.name) ? 'Jobs' : t.name.split(' ')[0]);
/** 0 nothing, 1 under 40%, 2 under 75%, 3 under 100%, 4 a perfect day */
export const tier = (s, has = true) => (!has || !s ? 0 : s >= 0.999 ? 4 : s >= 0.75 ? 3 : s >= 0.4 ? 2 : 1);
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
  if (/supplement|vitamin/i.test(task.name || '')) {
    const favs = mySupps(S), took = takenOn(S, today);
    const n = favs.filter((x) => took.includes(x.id)).length;
    return { line: favs.length ? `${n} of ${favs.length} taken` : 'Pick your supplements', btn: done ? null : 'Log', act: () => open('supps'), tap: () => open('supps') };
  }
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
        <LevelMarks best={st?.best || 0} run={run} />
        {run > 0 && <span className="hc2-fire"><Icon name="fire" size={13} />{run}</span>}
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
      <span className="lvl-top"><b>{name}</b><span>{run ? `${run}-day streak` : "No streak"} · best {best}</span></span>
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
      <button key={x.task.id} className={`hd${x.credit >= 0.999 ? ' on' : ''}`} onClick={() => go(x.task.id)} aria-label={x.name}>
        <span className="hd-r" style={{ '--p': Math.min(1, x.credit) }}><img src={habitArt(x.task)} alt="" />{x.credit >= 0.999 && <em>✓</em>}</span>
        <small>{shortName(x.task)}</small>
      </button>
    ))}</div>
  );
}

/** Your partner's high-five lands on your screen: the picture pops, little copies float up, and you can send one back. */
function CheerBurst() {
  const { S, A } = useStore();
  const P = S.partner;
  const shown = useRef(new Set());
  const [c, setC] = useState(null);
  const next = P && (S.cheers || []).find((x) => x.from_id === P.id && !x.seen_at && !shown.current.has(x.id));
  useEffect(() => {
    if (!next || c) return undefined;
    shown.current.add(next.id); setC(next);
    return undefined;
  }, [next?.id, c]);
  useEffect(() => { if (!c) return undefined; const t = setTimeout(() => done(), 7000); return () => clearTimeout(t); }, [c]);
  if (!c) return null;
  const ch = cheerOf(c.kind);
  const done = () => { setC(null); A.seeCheers(); };
  const bits = Array.from({ length: 14 }, (_, i) => ({ l: 4 + ((i * 37) % 92), d: (i % 7) * 0.18, s: 26 + ((i * 13) % 26), r: ((i * 47) % 60) - 30 }));
  return (
    <div className="burst" role="dialog" aria-label={`${P.name}: ${c.text || ch.text}`} onClick={done}>
      {bits.map((b, i) => <img key={i} className="burst-bit" src={cheerArt(c.kind)} alt="" style={{ left: `${b.l}%`, width: b.s, animationDelay: `${b.d}s`, '--r': `${b.r}deg` }} />)}
      <div className="burst-card" onClick={(e) => e.stopPropagation()}>
        <div className="burst-who"><Avatar url={P.avatar_url} name={P.name} size={44} color="var(--r2)" /><b>{P.name}</b><span>sent you</span></div>
        <img className="burst-art" src={cheerArt(c.kind)} alt="" />
        <p className="burst-t">{c.text || ch.text}</p>
        <div className="burst-btns">
          <button className="btn" onClick={(e) => { flyCheer(e.currentTarget, 'highfive'); A.sendCheer('highfive', 'High-five back! ✋'); setTimeout(done, 500); }}>✋ High-five back</button>
          <button className="btn ghost" onClick={done}>Thanks!</button>
        </div>
      </div>
    </div>
  );
}

/** New accounts that haven't been set up yet: one tap to the setup pages. */
function SetupTouch() {
  const { S, open } = useStore();
  if (S.profile.prefs?.onboarded === true || isDemo({ user: { email: S.email } })) return null;
  return (
    <button className="setup-touch" onClick={() => open('onboarding')}>
      <span className="st-ic">🌱</span>
      <span className="st-b"><b>Set up your Daily Hundred</b><small>Your goal, targets, habits and partner. About a minute.</small></span>
      <span className="st-go">›</span>
    </button>
  );
}

/** You and your partner today: a little face-off. Photos, a tug-of-war bar, who leads, and a one-tap high-five. */
function PartnerStrip({ goTab }) {
  const { S, today, A } = useStore();
  if (!S.couple) return null;
  if (!S.partner) {
    return (
      <button className="duo invite" onClick={() => goTab?.('together')}>
        <img className="duo-bg" src="/art/zen-together.svg" alt="" />
        <span className="duo-inv"><b>Build habits together</b><small>Pair with your partner: a daily race, shared goals and high-fives.</small><em>Invite your partner ›</em></span>
      </button>
    );
  }
  const r = race(S, today), P = S.partner, me = firstName(S.profile.name);
  const a = r.mineToday.score || 0, b = r.theirsToday.score || 0;
  const lead = a === b ? null : a > b ? 'me' : 'them';
  const share = a + b > 0 ? a / (a + b) : 0.5;
  const line = r.first ? `${r.first === 'me' ? me : P.name} finished first today` : lead ? `${lead === 'me' ? me : P.name} is ahead today` : a > 0 ? 'Neck and neck today' : 'Who goes first today?';
  const week = r.week.me === r.week.them ? 'Tied this week' : r.week.me > r.week.them ? `${me} leads the week by ${r.week.me - r.week.them}` : `${P.name} leads the week by ${r.week.them - r.week.me}`;
  const Side = ({ who, url, name, v, done, total, color }) => (
    <span className={`duo-p ${who}${lead === who ? ' lead' : ''}`}>
      <span className="duo-ring">
        <Enso v={v} size={70} label="" color={color} crown={r.first === who} />
        <Avatar url={url} name={name} size={50} color={color} className="duo-av" />
      </span>
      <b>{name}</b><small>{done}/{total}</small>
    </span>
  );
  return (
    <section className="duo" onClick={() => goTab?.('together')} role="button" tabIndex={0} aria-label="Open Together">
      <div className="duo-top">
        <Side who="me" url={S.profile.avatar_url} name={me} v={a} done={r.mineToday.done} total={r.mineToday.total} color="var(--r1)" />
        <span className="duo-vs"><i>VS</i><small>today</small></span>
        <Side who="them" url={P.avatar_url} name={P.name} v={b} done={r.theirsToday.done} total={r.theirsToday.total} color="var(--r2)" />
      </div>
      <div className="duo-tug" aria-hidden="true"><i className="me" style={{ width: `${share * 100}%` }} /><i className="them" /><em style={{ left: `${share * 100}%` }} /></div>
      <div className="duo-foot">
        <span><b>{line}</b><small>{week}{r.bothRun > 0 ? ` · 🔥 ${r.bothRun} perfect together` : ''}</small></span>
        <button className="duo-hi" onClick={(e) => { e.stopPropagation(); flyCheer(e.currentTarget, 'highfive'); A.sendCheer('highfive', 'High-five! Keep going ✋'); }}>
          <img src="/cheer/highfive.svg" alt="" />High-five</button>
      </div>
    </section>
  );
}

/** Open to-dos: not part of the score, they just live next to the things to record. */
function useOpenTodos() {
  const { S, today } = useStore();
  const open_ = S.tasks.filter((t) => t.type === 'todo' && !t.archived && !S.tasks.some((x) => x.carried_from === t.id)
    && t.on_day && t.on_day <= today && !S.days[t.on_day]?.tlogs[t.id]?.done);
  return open_;
}

/** What the app still needs from you today, plus your to-do list. Each record item pops once it's logged. */
function ToRecord() {
  const { S, today, calc, open } = useStore();
  const seen = useRef({});          // last render's items, so a logged one can pop before it goes
  const [, force] = useState(0);
  const c = calc(today);
  const h = new Date().getHours();
  const has = (k) => S.tasks.some((t) => !t.archived && t.type === 'auto' && t.auto_key === k);
  const items = [];
  if (has('sleep') && !c.sleep && h >= 4) items.push(['sleep', '🌙', 'Sleep', 'hours and sleep score', () => open('sleep')]);
  else if (has('sleep') && c.sleep && c.log.sleep_score == null) items.push(['score', '✨', 'Score', `${c.sleep} h logged, add the sleep score`, () => open('sleep')]);
  if (c.weight == null && h >= 4) items.push(['weight', '⚖️', 'Weight', 'before breakfast is best', () => open('weightPage')]);
  if (has('steps') && c.steps == null && h >= 18) items.push(['steps', '👣', 'Steps', 'sync from Apple Watch', runShortcut]);
  const todos = useOpenTodos();
  if (todos.length) items.push(['todo', '☑️', 'To-do', todos.map((t) => t.name).join(', '), () => open('todos'), todos.length]);
  const favs = mySupps(S), took = takenOn(S, today);
  const left = favs.filter((x) => !took.includes(x.id)).length;
  if (favs.length && left) items.push(['supps', '💊', 'Supplements', `${left} still to take`, () => open('supps'), left]);
  const ids = items.map((x) => x[0]);
  const leaving = Object.values(seen.current).filter((x) => !ids.includes(x[0]) && !x.gone);
  useEffect(() => {
    if (!leaving.length) { seen.current = Object.fromEntries(items.map((x) => [x[0], x])); return undefined; }
    const tm = setTimeout(() => { leaving.forEach((x) => { x.gone = true; }); seen.current = Object.fromEntries(items.map((x) => [x[0], x])); force((n) => n + 1); }, 450);
    return () => clearTimeout(tm);
  });
  const show_ = [...items.map((x) => ({ x, pop: false })), ...leaving.map((x) => ({ x, pop: true }))];
  const show = show_;
  if (!show.length) return null;   // nothing to record: no heading either
  return (
    <section className="to-record">
      <div className="tr-h"><h3>To record</h3><span className="sub">{items.length ? `${items.length} left` : 'all done ✓'}</span></div>
      <div className="tr-row">
        {show.map(({ x: [id, e, l, sub, go, n], pop }) => (
          <button key={id} className={`tr-item${pop ? ' pop' : ''}`} onClick={go} title={sub}>
            <span className="tr-e">{e}</span><b>{l}</b>{n ? <span className="tr-n">{n}</span> : <span className="tr-plus">+</span>}</button>
        ))}
      </div>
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
  // a fixed week, Monday to Sunday; days still ahead stay blank
  const T0 = parse(today), mon = addDays(T0, -((T0.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => key(addDays(mon, i)));
  const sub = !list.length ? 'Add a habit to start' : doneN === list.length ? 'Perfect day. All done!' : `${doneN} of ${list.length} habits done`;
  const R = 40, C = 2 * Math.PI * R;
  const chals = Object.fromEntries((S.challenges || []).filter((x) => x.status === 'active').map((x) => [x.task_id, challengeProgress(S, x, today)]));

  return (
    <>
      <SetupTouch />
      <CheerBurst />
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
          <div className="hb-msg">Today's score <b>{pct(c.score)}</b></div>
          <div className="sub">{sub}{perfect ? ` · ${perfect} perfect day${perfect > 1 ? 's' : ''}` : ''}</div>
          <div className="hb-week">{days.map((k) => {
            if (k > today) return <button key={k} className="fut" disabled aria-label={`${k}: ahead`}><i /><span>{DOW[parse(k).getDay()][0]}</span></button>;
            const s = calc(k).score;
            return (
              <button key={k} className={`${k === today ? 'today ' : ''}t${tier(s, calc(k).hasData)}`} onClick={() => open('day', { k })} aria-label={`${k}: ${pct(s)}`}>
                <i style={{ '--p': Math.min(1, s) }} /><span>{DOW[parse(k).getDay()][0]}</span>
              </button>
            );
          })}</div>
        </div>
      </section>

      <ToRecord />

      <section className="hb-sec" aria-label="Today's habits">
        <div className="hb-lh"><h3>Today's practice <small className="hb-n">{doneN}/{list.length}</small></h3><span className="hb-links"><button className="link" onClick={() => open('todos')}>☑ To-dos</button><button className="link" onClick={() => open('task')}>+ Habit</button></span></div>
        <HabitDots list={sorted} />
        <div className="hb-carousel">
          {sorted.map((x, i) => <HabitCard key={x.task.id} task={x.task} credit={x.credit} st={x.st} chal={chals[x.task.id]} />)}
          <button className="hc2 hc2-add" onClick={() => open('task')}><span>+</span>Add a habit</button>
        </div>
      </section>

      <PartnerStrip goTab={goTab} />

      <Collection />
      <Challenges />
      <Recap />
      <ZenCards today={today} />
      <WinCelebration />
    </>
  );
}
