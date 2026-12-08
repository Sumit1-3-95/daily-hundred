// Motivation layer for Home: a rotating quote, 7-day challenges with medals, and a 30-day recap.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon } from './Icons.jsx';
import { habitArt } from '../lib/art.js';
import { QUOTES } from '../lib/quotes.js';
import { LIBRARY, byTitle } from '../lib/challenges.js';
import { calcDay, challengeProgress, habitStreaks, taskName } from '../lib/calc.js';
import { DOW, addDays, key, lastN, parse, short } from '../lib/dates.js';

const f0 = (n) => Math.round(n || 0).toLocaleString('en-IN');
const MEDAL_TONES = [['#F6C343', '#C9921B', '#E2483B'], ['#5FD3C0', '#1E9C88', '#2F6FDB'], ['#B9A6FF', '#6B4FE0', '#F2A33A'], ['#FF9F80', '#D9573A', '#2D9C6E']];
const toneOf = (id = '') => MEDAL_TONES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % MEDAL_TONES.length];

/** Quote of the moment: changes every 9 s, tap for the next one. */
export function QuoteCard() {
  const start = useMemo(() => Math.floor(Date.now() / 864e5) % QUOTES.length, []);
  const [i, setI] = useState(start);
  const [fade, setFade] = useState(false);
  const next = () => { setFade(true); setTimeout(() => { setI((x) => (x + 1) % QUOTES.length); setFade(false); }, 220); };
  useEffect(() => { const t = setInterval(next, 45000); return () => clearInterval(t); }, []);
  const [text, who] = QUOTES[i];
  return (
    <button className="quote" onClick={next} aria-label="Next quote">
      <img className="q-art" src={`/art/zen-hero-${Math.floor(Date.now() / 864e5) % 7}.svg`} alt="" />
      <span className="q-mark" aria-hidden="true">“</span>
      <span className={`q-body${fade ? ' out' : ''}`}><span className="q-t">{text}</span><span className="q-w">{who}</span></span>
      <span className="q-dots" aria-hidden="true">{[0, 1, 2, 3, 4].map((d) => <i key={d} className={i % 5 === d ? 'on' : ''} />)}</span>
    </button>
  );
}

/** A medal for one habit. Locked ones are grey with a progress ring; won ones shine. */
export function MedalBadge({ ch, task, run = 0, goal = 7, size = 84, won, shine }) {
  const [fill, edge, ribbon] = toneOf(ch.id);
  const id = `m${ch.id.slice(0, 8)}`;
  const pts = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 36 : 40; return `${50 + r * Math.sin(a)},${62 - r * Math.cos(a)}`; }).join(' ');
  const C = 2 * Math.PI * 44, p = Math.min(1, run / goal);
  return (
    <svg className={`mbadge${won ? ' won' : ' locked'}${shine ? ' shine' : ''}`} viewBox="0 0 100 110" width={size} height={size * 1.1} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><circle cx="50" cy="62" r="26" /></clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <path d="M30 2h16l10 30-14 6zM70 2H54L44 32l14 6z" fill={won ? ribbon : '#C9CED8'} />
      <path d="M38 2h8l4 18zM62 2h-8l-4 18z" fill="#000" opacity=".12" />
      {!won && <circle cx="50" cy="62" r="44" fill="none" stroke="var(--line)" strokeWidth="4" />}
      {!won && p > 0 && <circle cx="50" cy="62" r="44" fill="none" stroke={edge} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 50 62)" />}
      <polygon points={pts} fill={won ? fill : '#E3E6EC'} stroke={won ? edge : '#C2C7D1'} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="50" cy="62" r="29" fill={won ? edge : '#CDD2DA'} />
      {task && <image href={habitArt(task)} x="22" y="28" width="56" height="70" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} style={won ? null : { filter: 'grayscale(1)', opacity: 0.55 }} />}
      {won && <circle cx="50" cy="62" r="29" fill={`url(#${id}g)`} />}
      {!won && <g transform="translate(50 62)"><rect x="-9" y="-3" width="18" height="14" rx="3" fill="#8A90A0" /><path d="M-5 -3v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#8A90A0" strokeWidth="3" /></g>}
    </svg>
  );
}

/** A shield that fills up day by day; gold when the 7 days are done. */
export function Shield({ run = 0, goal = 7, art, size = 74, won, empty }) {
  const p = Math.min(1, run / goal), id = `s${Math.random().toString(36).slice(2, 8)}`;
  const d = 'M50 6 L88 18 V52 C88 78 70 96 50 104 C30 96 12 78 12 52 V18 Z';
  return (
    <svg className={`shield${won ? ' won' : ''}${empty ? ' empty' : ''}`} viewBox="0 0 100 110" width={size} height={size * 1.1} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><path d={d} /></clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F9D976" /><stop offset="1" stopColor="#E3A33A" /></linearGradient>
      </defs>
      <path d={d} fill={empty ? 'none' : 'var(--surface-2)'} stroke={empty ? 'var(--line)' : won ? '#C9921B' : 'color-mix(in srgb,var(--ink) 25%,transparent)'} strokeWidth="5" strokeDasharray={empty ? '7 6' : null} />
      {!empty && art && <image href={art} x="6" y="2" width="88" height="106" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} opacity={won ? 0.35 : 0.9} />}
      {!empty && !won && <rect x="0" y={110 - 110 * p} width="100" height={110 * p} fill="color-mix(in srgb,var(--st-part) 55%,transparent)" clipPath={`url(#${id}c)`} />}
      {won && <path d={d} fill={`url(#${id}g)`} opacity=".85" />}
      {won && <path d="M34 54l11 11 22-24" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
      {!empty && !won && <text x="50" y="68" textAnchor="middle" className="sh-n">{run}<tspan className="sh-g">/{goal}</tspan></text>}
      {empty && <text x="50" y="66" textAnchor="middle" className="sh-plus">+</text>}
    </svg>
  );
}

/** A small trophy for a won challenge. */
export function Trophy({ size = 34 }) {
  return (
    <svg viewBox="0 0 40 44" width={size} height={size * 1.1} aria-hidden="true" className="trophy">
      <path d="M11 4h18v10a9 9 0 0 1-18 0z" fill="#F2C14E" stroke="#B9861E" strokeWidth="2" />
      <path d="M11 7H5a6 6 0 0 0 7 8M29 7h6a6 6 0 0 1-7 8" fill="none" stroke="#B9861E" strokeWidth="2" />
      <path d="M17 23h6l1 7h-8z" fill="#E3A33A" /><rect x="11" y="30" width="18" height="6" rx="2" fill="#8C6A3E" />
      <path d="M15 8c0 4 1 7 3 8" stroke="#fff" strokeWidth="2" opacity=".6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const GENERIC = [['#FFD59E', '#E0922B'], ['#B9A6FF', '#6B4FE0'], ['#8FD9B6', '#2FA584'], ['#FFB3C1', '#E0567A']];
/** The look of a challenge's badge: from the library, or a generic one for your own habits. */
export function badgeDef(title = '', task) {
  const lib = byTitle(title);
  if (lib) return lib;
  const i = [...title].reduce((a, c) => a + c.charCodeAt(0), 0);
  return { title, emoji: task ? null : '⭐', art: task ? habitArt(task) : null, colors: GENERIC[i % 4], shape: ['circle', 'hex', 'shield', 'star'][i % 4] };
}
const SHAPES = {
  circle: 'M50 8a44 44 0 1 1 0 88a44 44 0 1 1 0-88z',
  hex: 'M50 6l40 22v48L50 98 10 76V28z',
  shield: 'M50 6l38 12v34c0 26-18 42-38 48-20-6-38-22-38-48V18z',
  star: 'M50 4l11 14 17-4 2 18 15 9-9 16 9 16-15 9-2 18-17-4-11 14-11-14-17 4-2-18-15-9 9-16-9-16 15-9 2-18 17 4z',
  drop: 'M50 6c18 22 38 40 38 60a38 38 0 0 1-76 0c0-20 20-38 38-60z',
};
/** A collectible badge: colour when won, a progress ring while you're on it, grey and locked when not started. */
export function Badge({ def, run = 0, goal = 7, size = 76, state = 'locked' }) {
  const id = `b${Math.random().toString(36).slice(2, 8)}`;
  const [a, b] = def.colors || ['#ccc', '#999'];
  const won = state === 'won', on = state === 'active';
  const C = 2 * Math.PI * 47, p = Math.min(1, run / goal);
  return (
    <svg className={`badge2 ${state}`} viewBox="0 0 100 104" width={size} height={size * 1.04} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><path d={SHAPES[def.shape] || SHAPES.circle} /></clipPath>
      </defs>
      {on && <circle cx="50" cy="52" r="47" fill="none" stroke="color-mix(in srgb,var(--ink) 10%,transparent)" strokeWidth="4" />}
      {on && <circle cx="50" cy="52" r="47" fill="none" stroke={b} strokeWidth="4.5" strokeLinecap="round" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 50 52)" />}
      <g transform={on ? 'translate(12 14) scale(.76)' : undefined}>
        <path d={SHAPES[def.shape] || SHAPES.circle} fill={won || on ? `url(#${id}g)` : 'color-mix(in srgb,var(--ink) 9%,var(--surface))'} stroke={won ? '#fff' : 'none'} strokeWidth="4" />
        {def.art && <image href={def.art} x="0" y="0" width="100" height="104" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} opacity={won || on ? 0.55 : 0.25} />}
        {won && <path d={SHAPES[def.shape] || SHAPES.circle} fill={`url(#${id}s)`} />}
        {def.emoji && <text x="50" y="66" textAnchor="middle" fontSize="40" style={won || on ? null : { filter: 'grayscale(1)', opacity: 0.45 }}>{def.emoji}</text>}
      </g>
      {on && <g><rect x="30" y="88" width="40" height="16" rx="8" fill={b} /><text x="50" y="100" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{run}/{goal}</text></g>}
      {goal >= 21 && (won || on) && <g transform="translate(80 14)"><circle r="12" fill="#F2C14E" stroke="#fff" strokeWidth="2.5" /><text y="4.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#5A3D0B">II</text></g>}
      {state === 'locked' && <g transform="translate(70 70)"><circle r="12" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" /><path d="M-4 0v-3a4 4 0 0 1 8 0v3M-6 0h12v7h-12z" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinejoin="round" /></g>}
    </svg>
  );
}

/** Up to 3 shields in progress, a trophy shelf, and what's lined up. Compact. */
export function Challenges() {
  const { S, today, A, open } = useStore();
  const all = S.challenges;
  const active = (all || []).filter((c) => c.status === 'active');
  const prog = active.map((ch) => ({ ch, ...challengeProgress(S, ch, today) }));
  const sent = useRef(new Set());
  useEffect(() => {
    prog.filter((p) => p.run >= p.goal && !sent.current.has(p.ch.id)).forEach((p) => { sent.current.add(p.ch.id); A.winChallenge(p.ch.id); });
  }, [prog.map((p) => `${p.ch.id}:${p.run}`).join()]);
  if (all == null) return null;
  const won = all.filter((c) => c.status === 'won').sort((a, b) => (b.won_on || '').localeCompare(a.won_on || ''));
  const next = all.filter((c) => c.status === 'next').sort((a, b) => a.sort - b.sort);
  const taskOf = (c) => S.tasks.find((t) => t.id === c.task_id);
  const used = new Set(all.map((c) => c.title.toLowerCase()));
  const suggest = [...next.map((c) => ({ ...badgeDef(c.title, taskOf(c)), id: c.id })), ...LIBRARY.filter((d) => !used.has(d.title.toLowerCase()))];
  return (
    <section className="card chal2">
      <div className="ch2-h">
        <div><h3>7-day challenges</h3><span className="sub">Collect badges: 7 days in a row wins one</span></div>
        <button className="ch2-trophies" onClick={() => won[0] && open('challenge', { id: won[0].id })} aria-label={`${won.length} trophies`}>
          <Trophy size={26} /><b>{won.length}</b>
        </button>
      </div>
      <div className="ch2-row">
        {prog.map(({ ch, run, goal, doneToday, task }) => (
          <button key={ch.id} className={`ch2-slot${doneToday ? ' today' : ''}`} onClick={() => open('challenge', { id: ch.id })}>
            <Badge def={badgeDef(ch.title, task)} run={run} goal={goal} state="active" />
            <span className="ch2-t">{ch.title}</span>
            <span className="ch2-s">{doneToday ? '✓ today' : run ? `${goal - run} to go` : 'starts today'}</span>
          </button>
        ))}
        {suggest.slice(0, 3 - active.length).map((d) => (
          <button key={d.id} className="ch2-slot sug" onClick={() => open('challengePick')}>
            <Badge def={d} state="locked" /><span className="ch2-t">{d.title}</span><span className="ch2-s">tap to start</span>
          </button>
        ))}
      </div>
      {won.length > 0 && <div className="ch2-shelf">{won.slice(0, 6).map((c) => (
        <button key={c.id} onClick={() => open('challenge', { id: c.id })} title={c.title}><Badge def={badgeDef(c.title, taskOf(c))} state="won" goal={c.goal} size={26} /><span>{c.title}</span></button>
      ))}</div>}
      {next.length > 0 && <button className="ch2-next" onClick={() => open('challengePick', { queue: true })}>Up next: {next.map((c) => c.title).join(' · ')} ›</button>}
    </section>
  );
}

/** Detail of one challenge: the 7 days, the medal and the rule. */
export function ChallengeSheet({ id }) {
  const { S, today, A, close } = useStore();
  const ch = (S.challenges || []).find((c) => c.id === id);
  if (!ch) return <h2>Challenge not found</h2>;
  const p = challengeProgress(S, ch, today);
  const won = ch.status === 'won';
  // the 7 slots of the current run: Day 1 … Day 7
  const runStart = won ? addDays(parse(ch.won_on), -6)
    : ch.started_on ? addDays(parse(today), -(p.run - (p.doneToday ? 1 : 0))) : null;
  const days = runStart ? Array.from({ length: 7 }, (_, i) => key(addDays(runStart, i))) : [];
  return (
    <>
      <div className="ch-hero">
        <Badge def={badgeDef(ch.title, p.task || S.tasks.find((t) => t.id === ch.task_id))} run={p.run} goal={7} state={won ? 'won' : ch.status === 'active' ? 'active' : 'locked'} goal={ch.goal || 7} size={120} />
        <h2>{ch.title}</h2>
        <p className="sub">{won ? `${(ch.goal || 7) >= 21 ? 'Level 2 · habit built' : 'Level 1 badge'} · won ${short(ch.won_on)} 🏆` : ch.status === 'active' ? `${(ch.goal || 7) >= 21 ? 'Level 2' : 'Level 1'} · day ${p.run} of ${ch.goal || 7} · started ${short(ch.started_on)}` : 'Lined up next'}</p>
      </div>
      {days.length > 0 && <div className="ch-days">{days.map((k, i) => {
        const s = won ? true : calcDone(S, p.task, k, today);
        return <span key={k} className={`chd ${s === true ? 'on' : s === false ? 'miss' : ''}${k === today ? ' today' : ''}${k > today ? ' future' : ''}`}>
          <small>Day {i + 1}</small><b>{s === true ? '✓' : parse(k).getDate()}</b><small>{DOW[parse(k).getDay()].slice(0, 2)}</small></span>;
      })}</div>}
      {p.restarts > 0 && !won && <p className="hint">Restarted {p.restarts}× so far. That's normal: the run that counts is the one you're on.</p>}
      <p className="hint">{won ? 'Keep the habit going. Your streak still counts on the Today page.' : 'Do it every day. A missed day restarts the count, so the shield means 7 days in a row.'}</p>
      {won && (ch.goal || 7) < 21 && !(S.challenges || []).some((c) => c.status === 'active' && c.task_id === ch.task_id) && (
        <div className="lvl-up">
          <b>Take it to level 2</b><span>21 days in a row turns it into a habit. Your 7 days already count.</span>
          <button className="btn" onClick={async () => { await A.continueChallenge(ch); close(); }}>Go for 21 days</button>
        </div>
      )}
      {ch.status === 'next' && <div className="sheet-actions">
        <button className="btn" disabled={(S.challenges || []).filter((c) => c.status === 'active').length >= 3} onClick={async () => { await A.startChallenge(ch.id); close(); }}>Start now</button>
        <button className="btn ghost" onClick={async () => { await A.removeChallenge(ch.id); close(); }}>Remove</button>
      </div>}
    </>
  );
}
function calcDone(S, task, k, today) {
  if (!task || k > today) return null;
  const c = calcDay(S, k, today);
  const x = c.scored.find((y) => y.task.id === task.id);
  if (x && x.credit >= 0.999) return true;
  return k === today ? null : x ? false : null;
}

/** Choose a habit for a challenge (or line one up). */
export function ChallengePick({ queue }) {
  const { S, today, calc, A, close } = useStore();
  const [title, setTitle] = useState('');
  const taken = new Set((S.challenges || []).filter((c) => c.status !== 'won').map((c) => c.task_id));
  const habits = calc(today).scored.map((x) => x.task).filter((t) => !taken.has(t.id));
  const active = (S.challenges || []).filter((c) => c.status === 'active').length;
  const startNow = !queue && active < 3;
  const go = async (row) => { const c = await A.addChallenge(row); if (startNow) await A.startChallenge(c.id); close(); };
  return (
    <>
      <h2>{startNow ? 'Start a 7-day challenge' : 'Up next'}</h2>
      <p className="hint">{startNow ? `${3 - active} of 3 slots free. It starts today.` : 'Habits wait here until a shield slot is free.'}</p>
      {!startNow && (S.challenges || []).filter((c) => c.status === 'next').map((c) => (
        <div key={c.id} className="un-row"><span className="un-t">{c.title}</span>
          <button className="btn sm" disabled={active >= 3} onClick={async () => { await A.startChallenge(c.id); close(); }}>Start</button>
          <button className="del" onClick={() => A.removeChallenge(c.id)} aria-label={`Remove ${c.title}`}>×</button></div>
      ))}
      <h3 className="pick-h">{startNow ? 'Pick a badge to chase' : 'Add to the line'}</h3>
      <div className="lib-grid">{LIBRARY.filter((d) => !(S.challenges || []).some((c) => c.status !== 'won' && c.title.toLowerCase() === d.title.toLowerCase())).map((d) => {
        const won = (S.challenges || []).filter((c) => c.status === 'won' && c.title.toLowerCase() === d.title.toLowerCase()).length;
        return (
          <button key={d.id} className="lib-b" onClick={() => go({ title: d.title })}>
            <Badge def={d} state={won ? 'won' : 'locked'} size={64} />
            <b>{d.title}</b><small>{d.why}</small>{won > 0 && <em>won ×{won}</em>}
          </button>
        );
      })}</div>
      <h3 className="pick-h">Or one of your habits</h3>
      <div className="pick-grid">{habits.map((t) => (
        <button key={t.id} className="pick" onClick={() => go({ task_id: t.id, title: taskName(t, S.targets) })}>
          <img src={habitArt(t)} alt="" /><span>{taskName(t, S.targets)}</span>
        </button>
      ))}</div>
      <form className="pick-new" onSubmit={(e) => { e.preventDefault(); if (title.trim()) go({ title: title.trim() }); }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Or a new habit: no sugar after 8 pm…" aria-label="New habit" />
        <button className="btn sm" disabled={!title.trim()}>Add</button>
      </form>
    </>
  );
}

/** Pops up when a challenge is won. Once per challenge. */
export function WinCelebration() {
  const { S, A, open } = useStore();
  const seen = (id) => { try { return localStorage.getItem(`dh.won.${id}`) === '1'; } catch { return true; } };
  const fresh = (S.challenges || []).find((c) => c.status === 'won' && c.won_on && !seen(c.id) && Date.now() - new Date(c.won_on).getTime() < 2 * 864e5);
  const [, force] = useState(0);
  useEffect(() => { if (fresh && navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 80]); }, [fresh?.id]);
  if (!fresh) return null;
  const shut = () => { try { localStorage.setItem(`dh.won.${fresh.id}`, '1'); } catch { /* ignore */ } force((n) => n + 1); };
  return (
    <div className="celebrate" role="dialog" aria-label="Medal won" onClick={shut}>
      <div className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--i': i, left: `${(i * 37) % 100}%`, animationDelay: `${(i * 53) % 900}ms` }} />)}</div>
      <div className="cel-card">
        <div className="cel-pair"><Badge def={badgeDef(fresh.title, S.tasks.find((t) => t.id === fresh.task_id))} state="won" goal={fresh.goal} size={130} /></div>
        <h2>{(fresh.goal || 7) >= 21 ? 'Habit built!' : 'Badge earned!'}</h2>
        <p><b>{fresh.title}</b>: {fresh.goal || 7} days in a row.{(fresh.goal || 7) >= 21 ? ' Level 2 done. This one is yours now.' : ' Take it to level 2 (21 days), or pick a new habit.'}</p>
        {(fresh.goal || 7) < 21 ? <div className="sheet-actions">
          <button className="btn" onClick={(e) => { e.stopPropagation(); A.continueChallenge(fresh); shut(); }}>Go for 21 days</button>
          <button className="btn ghost" onClick={(e) => { e.stopPropagation(); shut(); open('challengePick'); }}>New habit</button>
        </div> : <button className="btn">Keep going</button>}
      </div>
    </div>
  );
}

/** The last 30 days in numbers: what all that logging adds up to. */
export function Recap() {
  const { S, today, calc, open } = useStore();
  const T = parse(today);
  const [off, setOff] = useState(0);               // 0 = this month, -1 = last month …
  const m0 = new Date(T.getFullYear(), T.getMonth() + off, 1);
  const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
  const all = Array.from({ length: dim }, (_, i) => key(new Date(m0.getFullYear(), m0.getMonth(), i + 1)));
  const ks = all.filter((k) => k <= today);
  const cs = ks.map(calc);
  const tracked = cs.filter((c) => c.hasData);
  const oldest = Object.keys(S.days || {}).sort()[0];
  const canBack = oldest && oldest < key(m0);
  const entries = cs.reduce((a, c) => a + c.d.food.filter((f) => !f.is_default).length + c.d.workouts.length + Object.keys(c.d.tlogs).length
    + (c.log ? ['water_ml', 'weight', 'sleep_hours', 'steps'].filter((f) => c.log[f]).length : 0), 0);
  const perfect = tracked.filter((c) => c.score >= 0.999).length;
  const avgScore = tracked.length ? tracked.reduce((a, c) => a + c.score, 0) / tracked.length : 0;
  // best run of 80%+ days inside the month
  let best = 0, run = 0; cs.forEach((c) => { run = c.hasData && c.score >= 0.8 ? run + 1 : 0; best = Math.max(best, run); });
  const ws = cs.map((c) => c.weight).filter((w) => w != null);
  const wchg = ws.length > 1 ? ws[ws.length - 1] - ws[0] : null;
  const prot = tracked.filter((c) => c.pMode || c.d.food.length).map((c) => c.protein);
  const wk = cs.reduce((a, c) => a + c.d.workouts.length, 0), wmin = cs.reduce((a, c) => a + c.wMin, 0);
  const pages = cs.reduce((a, c) => a + Object.entries(c.d.tlogs).reduce((b, [id, tl]) => b + (/read|book|page/i.test(S.tasks.find((t) => t.id === id)?.name || '') ? Number(tl.value) || 0 : 0), 0), 0);
  const stats = [
    ['Days tracked', `${tracked.length}`, `/${ks.length}`, 'score'], ['Avg score', `${Math.round(avgScore * 100)}`, '%', 'score'], ['Perfect days', `${perfect}`, '', 'score'],
    ['Best run', `${best}`, ' days', 'habits'], ['Workouts', `${wk}`, ` · ${f0(wmin / 60)} h`, 'workout'], ['Protein', prot.length ? f0(prot.reduce((a, b) => a + b, 0) / prot.length) : '—', ' g/day', 'protein'],
    ['Weight', wchg != null ? `${wchg > 0 ? '+' : '−'}${Math.abs(wchg).toFixed(1)}` : '—', ' kg', 'weight'], ['Pages read', f0(pages), '', 'habits'],
  ];
  const lead = (m0.getDay() + 6) % 7;              // weeks start on Monday
  const tierOf = (c) => (!c || !c.hasData || !c.score ? 0 : c.score >= 0.999 ? 4 : c.score >= 0.75 ? 3 : c.score >= 0.4 ? 2 : 1);
  const name = m0.toLocaleDateString('en-IN', { month: 'long', year: m0.getFullYear() === T.getFullYear() ? undefined : 'numeric' });
  return (
    <section className="card recap">
      <div className="rc-h">
        <button className="rc-nav" onClick={() => setOff((o) => o - 1)} disabled={!canBack} aria-label="Previous month">‹</button>
        <h3>{name}</h3>
        <button className="rc-nav" onClick={() => setOff((o) => Math.min(0, o + 1))} disabled={off === 0} aria-label="Next month">›</button>
        <span className="pct">{f0(entries)} entries</span>
      </div>
      <div className="rc-cal" aria-label={`Day scores, ${name}`}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {all.map((k, i) => {
          const c = k <= today ? cs[i] : null;
          return <button key={k} className={`t${tierOf(c)}${k === today ? ' today' : ''}${k > today ? ' fut' : ''}`} disabled={k > today}
            onClick={() => open('day', { k })} title={c ? `${short(k)}: ${Math.round(c.score * 100)}%` : short(k)}>{i + 1}</button>;
        })}
      </div>
      <div className="rc-key"><span><i className="t1" />under 40%</span><span><i className="t2" />40–75%</span><span><i className="t3" />75–99%</span><span><i className="t4" />100</span></div>
      <div className="rc-grid">{stats.map(([l, v, u, m]) => <button key={l} onClick={() => open('insights', { m })}><span>{l}</span><b>{v}<small>{u}</small></b></button>)}</div>
      <p className="rc-msg">{off === 0 ? (perfect ? `${perfect} perfect day${perfect > 1 ? 's' : ''} so far. Every green square is a vote for who you're becoming.` : 'Every day you log adds a square. Aim to fill the month with green.') : `${tracked.length} days tracked in ${name}.`}</p>
    </section>
  );
}


/** Habit levels: Spark (7 days in a row), Built (21), Second nature (66). Earned by your best run. */
export const HABIT_LEVELS = [
  { n: 1, days: 7, name: 'Spark', c: ['#F3B07A', '#C8743A'] },
  { n: 2, days: 21, name: 'Built', c: ['#D9DEE8', '#8C96AA'] },
  { n: 3, days: 66, name: 'Second nature', c: ['#FFE07A', '#D49A12'] },
];
/** A small medal with the habit's picture in it: coloured when earned, a progress ring while you're on the way, faint when locked. */
export function LevelMedal({ lv, art, best = 0, run = 0, size = 44 }) {
  const id = `lm${lv.n}${Math.random().toString(36).slice(2, 7)}`;
  const won = best >= lv.days;
  const prev = HABIT_LEVELS[lv.n - 2]?.days || 0;
  const p = won ? 1 : Math.max(0, Math.min(1, (run - prev) / (lv.days - prev)));
  const C = 2 * Math.PI * 46;
  return (
    <svg className={`lmedal${won ? ' won' : ''}`} viewBox="0 0 100 100" width={size} height={size} aria-label={`Level ${lv.n} ${lv.name}${won ? ', earned' : ''}`}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={lv.c[0]} /><stop offset="1" stopColor={lv.c[1]} /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="50" cy="50" r="31" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="color-mix(in srgb,var(--ink) 12%,transparent)" strokeWidth="6" />
      {p > 0 && <circle cx="50" cy="50" r="46" fill="none" stroke={won ? `url(#${id}g)` : lv.c[1]} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 50 50)" />}
      <circle cx="50" cy="50" r="38" fill={won ? `url(#${id}g)` : 'color-mix(in srgb,var(--ink) 8%,var(--card-bg))'} />
      {art && <image href={art} x="19" y="19" width="62" height="62" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} style={won ? null : { filter: 'grayscale(1)', opacity: 0.4 }} />}
      <g transform="translate(72 74)"><circle r="15" fill={won ? lv.c[1] : '#9AA0B2'} stroke="var(--card-bg)" strokeWidth="4" />
        <text y="5.5" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff" fontFamily="var(--body)">{lv.n}</text></g>
    </svg>
  );
}

/** On a habit card: the levels you've earned for it, plus the next one. */
export function LevelMarks({ best = 0 }) {
  const got = HABIT_LEVELS.filter((l) => best >= l.days);
  if (!got.length) return null;
  return (
    <span className="lv-marks" title={got.map((l) => `Level ${l.n} · ${l.name}`).join(', ')}>
      {got.map((l) => <span key={l.n} className={`lv-m l${l.n}`}>{l.n === 3 ? '★' : `L${l.n}`}<small>{l.name}</small></span>)}
    </span>
  );
}

/** Your trophy cabinet: every habit's three levels, and the challenge badges you've won. */
export function Collection() {
  const { S, today, calc, open } = useStore();
  const st = habitStreaks(S, today);
  const habits = calc(today).scored.map((x) => x.task);
  if (!habits.length) return null;
  const earned = habits.reduce((a, h) => a + HABIT_LEVELS.filter((l) => (st[h.id]?.best || 0) >= l.days).length, 0);
  const wonCh = (S.challenges || []).filter((c) => c.status === 'won');
  const first = (S.profile.name || '').trim().split(' ')[0].replace(/^./, (c) => c.toUpperCase());
  const total = habits.length * 3;
  const near = habits.map((h) => {
    const o = st[h.id] || { run: 0, best: 0 };
    const lv = HABIT_LEVELS.find((l) => o.best < l.days);
    return lv ? { h, lv, left: lv.days - o.run } : null;
  }).filter(Boolean).sort((a, b) => a.left - b.left)[0];
  return (
    <section className="card coll">
      <div className="coll-h">
        <div><h3>{first ? `${first}'s collection` : 'Your collection'}</h3>
          <small>{earned} of {total} habit badges · {wonCh.length} challenge trophies</small></div>
        <span className="coll-n"><b>{earned + wonCh.length}</b><small>earned</small></span>
      </div>
      <div className="coll-bar"><i style={{ width: `${(earned / total) * 100}%` }} /></div>
      {near && <p className="coll-next">Next up: <b>{taskName(near.h, S.targets)}</b>, {near.left} more day{near.left === 1 ? '' : 's'} in a row for Level {near.lv.n} · {near.lv.name}.</p>}
      <div className="coll-rows">{habits.map((h) => {
        const o = st[h.id] || { run: 0, best: 0 };
        return (
          <div key={h.id} className="coll-r">
            <span className="coll-t"><b>{taskName(h, S.targets)}</b><small>{o.run ? `${o.run}-day run` : 'no run yet'} · best {o.best}</small></span>
            <span className="coll-m">{HABIT_LEVELS.map((l) => <LevelMedal key={l.n} lv={l} art={habitArt(h)} best={o.best} run={o.run} size={40} />)}</span>
          </div>
        );
      })}</div>
      {wonCh.length > 0 && <>
        <div className="coll-sub">Challenge trophies</div>
        <div className="coll-tro">{wonCh.map((c) => {
          const t = S.tasks.find((x) => x.id === c.task_id);
          return <button key={c.id} onClick={() => open('challenge', { id: c.id })} title={c.title}><Badge def={badgeDef(c.title, t)} state="won" size={52} /><small>{c.title}</small></button>;
        })}</div>
      </>}
      <div className="coll-key">{HABIT_LEVELS.map((l) => <span key={l.n}><i style={{ background: `linear-gradient(135deg,${l.c[0]},${l.c[1]})` }} />L{l.n} {l.name} · {l.days} days</span>)}</div>
    </section>
  );
}
