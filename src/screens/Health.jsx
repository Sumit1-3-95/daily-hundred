import { useState } from 'react';
import { useStore } from '../store.jsx';
import { ComboChart, WeightSimple } from '../components/Charts.jsx';
import { suppOf } from '../lib/supplements.js';
import { fmt } from '../components/ui.jsx';
import { lastN, parse, short } from '../lib/dates.js';
import { BloodPanel, CheckupCalendar, RecordsCard } from './Checkups.jsx';

const SUBS = [['overview', 'Overview'], ['body', 'Body & tests']];

export default function Health() {
  const [sub, setSub] = useState(() => { try { return localStorage.getItem('dh.sub') || 'overview'; } catch { return 'overview'; } });
  const pick = (s) => { setSub(s); try { localStorage.setItem('dh.sub', s); } catch { /* ignore */ } };
  const View = { overview: Overview, body: Body }[sub] || Overview;
  return (
    <>
      <div className="seg seg2" role="group" aria-label="Health sections">
        {SUBS.map(([id, l]) => <button key={id} aria-pressed={sub === id} onClick={() => pick(id)}>{l}</button>)}
      </div>
      <View />
    </>
  );
}

// ---------- Overview: your body numbers, each with a small chart ----------
const dayTitle = (k) => parse(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const mean = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const f1 = (n) => (n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('en-IN'));

function Metric({ title, emoji, big, unit, sub, chips, onOpen, children }) {
  return (
    <section className="card hm">
      <button className="hm-h" onClick={onOpen}>
        <span className="hm-e">{emoji}</span>
        <span className="hm-t"><span>{title}</span><b>{big}<small>{unit}</small></b></span>
        <span className="hm-go">›</span>
      </button>
      {sub && <p className="hm-sub">{sub}</p>}
      {chips && <div className="hm-chips">{chips.map(([l, v]) => <span key={l}><small>{l}</small><b>{v}</b></span>)}</div>}
      {children}
    </section>
  );
}

function Overview() {
  const { S, today, calc, open } = useStore();
  const [n, setN] = useState(30);
  const t = S.targets;
  const ks = lastN(n, parse(today)), cs = ks.map(calc);
  const k7 = cs.slice(-7);
  const lab = (k) => parse(k).getDate();
  const ws = cs.map((c) => c.weight).filter((x) => x != null);
  const wchg = ws.length > 1 ? ws[ws.length - 1] - ws[0] : null;
  const perWeek = ws.length > 4 ? (wchg / n) * 7 : null;
  const sup = S.tasks.find((x) => !x.archived && /supplement|vitamin/i.test(x.name || ''));
  const favs = S.profile.prefs?.supps || [];
  const supDays = favs.length ? cs.map((c) => (favs.every((f) => (c.log?.supps || []).includes(f)) ? 1 : (c.log?.supps || []).length ? 0.5 : 0))
    : sup ? cs.map((c) => (c.d.tlogs[sup.id]?.done ? 1 : 0)) : [];
  const has = favs.length || sup;
  let supRun = 0; if (supDays.length) { for (let i = supDays.length - 1; i >= 0; i--) { if (supDays[i] === 1) supRun++; else if (i < supDays.length - 1) break; } }
  return (
    <>
      <div className="in-range ov-range" role="group" aria-label="Days">{[7, 30, 90].map((d) => <button key={d} aria-pressed={n === d} onClick={() => setN(d)}>{d} days</button>)}</div>

      <Metric title="Weight" emoji="⚖️" big={ws.length ? f1(ws[ws.length - 1]) : '—'} unit=" kg" onOpen={() => open('weightPage')}
        chips={[['Change', wchg != null ? `${wchg > 0 ? '+' : '−'}${f1(Math.abs(wchg))} kg` : '—'], ['Per week', perWeek != null ? `${perWeek > 0 ? '+' : '−'}${f1(Math.abs(perWeek))}` : '—'], ['Goal', `${t.goalWeight} kg`]]}>
        <WeightSimple pts={ks.map((k, i) => ({ k, label: lab(k), title: dayTitle(k), v: cs[i].weight }))} goal={t.goalWeight} />
      </Metric>

      <Metric title="Sleep" emoji="🌙" big={f1(mean(k7.map((c) => c.sleep || null)))} unit=" h a night" onOpen={() => open('insights', { m: 'sleep' })}
        chips={[['Avg score', f1(mean(cs.map((c) => c.log?.sleep_score ?? null)))], [`${n}-day avg`, `${f1(mean(cs.map((c) => c.sleep || null)))} h`], [`${t.sleep} h nights`, cs.filter((c) => c.sleep >= t.sleep).length]]}>
        <ComboChart rows={ks.map((k, i) => ({ k, label: lab(k), title: dayTitle(k), bar: cs[i].sleep || null, line: cs[i].log?.sleep_score ?? null }))}
          target={t.sleep} barColor="var(--r1)" lineColor="var(--r2)" barUnit=" h" barName="sleep" lineName="score" aria="Sleep" />
      </Metric>

      <Metric title="Supplements" emoji="💊" big={has ? supRun : '—'} unit={has ? ` day${supRun === 1 ? '' : 's'} in a row` : ''}
        sub={has ? `All taken on ${supDays.filter((x) => x === 1).length} of the last ${n} days.${favs.length ? ` Your ${favs.length}: ${favs.map((f) => suppOf(f)?.name).filter(Boolean).join(', ')}.` : ''}` : 'Pick the supplements you take, and read what each one does.'} onOpen={() => open('supps')}>
        {has && <div className="sup-dots">{supDays.map((d, i) => <i key={ks[i]} className={d === 1 ? 'on' : d ? 'part' : ''} title={dayTitle(ks[i])} />)}</div>}
      </Metric>

      <Metric title="Water" emoji="💧" big={f1(mean(k7.map((c) => (c.water ? c.water / 1000 : null))))} unit=" L a day" onOpen={() => open('insights', { m: 'water' })}
        chips={[[`${n}-day avg`, `${f1(mean(cs.map((c) => (c.water ? c.water / 1000 : null))))} L`], ['Days on target', cs.filter((c) => c.water >= t.water).length], ['Target', `${t.water / 1000} L`]]}>
        <ComboChart rows={ks.map((k, i) => ({ k, label: lab(k), title: dayTitle(k), bar: cs[i].water ? cs[i].water / 1000 : null }))} target={t.water / 1000} barColor="var(--water)" barUnit=" L" barName="water" avgLine aria="Water" />
      </Metric>

      <Metric title="Steps" emoji="👣" big={Math.round(mean(k7.map((c) => c.steps)) || 0).toLocaleString('en-IN')} unit=" a day" onOpen={() => open('insights', { m: 'steps' })}
        chips={[[`${n}-day avg`, Math.round(mean(cs.map((c) => c.steps)) || 0).toLocaleString('en-IN')], ['10k days', cs.filter((c) => c.steps >= (t.steps || 10000)).length], ['Best', Math.max(0, ...cs.map((c) => c.steps || 0)).toLocaleString('en-IN')]]}>
        <ComboChart rows={ks.map((k, i) => ({ k, label: lab(k), title: dayTitle(k), bar: cs[i].steps }))} target={t.steps || 10000} barColor="var(--r3)" barName="steps" avgLine aria="Steps" />
      </Metric>

      <Metric title="Active energy & workouts" emoji="🔥" big={fmt(mean(k7.map((c) => c.active || null)))} unit=" kcal a day" onOpen={() => open('insights', { m: 'workout' })}
        chips={[['Workout min', fmt(cs.reduce((a, c) => a + c.wMin, 0))], ['Sessions', cs.reduce((a, c) => a + c.d.workouts.length, 0)], ['Total kcal', fmt(cs.reduce((a, c) => a + c.active, 0))]]}>
        <ComboChart rows={ks.map((k, i) => ({ k, label: lab(k), title: dayTitle(k), bar: cs[i].active || null, line: cs[i].wMin }))}
          barColor="var(--r2)" lineColor="var(--r1)" barUnit=" kcal" lineUnit=" min" barName="active" lineName="workout" aria="Active energy" />
      </Metric>
    </>
  );
}

// ---------- Body ----------
/** A friendly figure coloured by where the fat sits (InBody segmental fat). */
function FatFigure({ seg }) {
  const lim = { la: 1.0, ra: 1.0, tr: 8.5, ll: 3.0, rl: 3.0 };
  const cls = (s) => (seg[s] == null ? 'na' : seg[s] > lim[s] ? 'over' : 'ok');
  const v = (s) => (seg[s] == null ? '–' : seg[s]);
  return (
    <svg className="figure" viewBox="0 0 220 250" role="img" aria-label="Body fat by segment">
      <g className="fig-head"><circle cx="110" cy="30" r="20" /><circle cx="103" cy="27" r="2" className="eye" /><circle cx="117" cy="27" r="2" className="eye" />
        <path d="M103 36q7 5 14 0" className="smile" /></g>
      <rect className={`seg ${cls('la')}`} x="44" y="62" width="24" height="88" rx="12" transform="rotate(10 56 66)" />
      <rect className={`seg ${cls('ra')}`} x="152" y="62" width="24" height="88" rx="12" transform="rotate(-10 164 66)" />
      <rect className={`seg ${cls('tr')}`} x="74" y="56" width="72" height="96" rx="26" />
      <rect className={`seg ${cls('ll')}`} x="78" y="150" width="28" height="92" rx="14" />
      <rect className={`seg ${cls('rl')}`} x="114" y="150" width="28" height="92" rx="14" />
      <text x="110" y="100" className="fig-v">{v('tr')}</text><text x="110" y="116" className="fig-l">trunk</text>
      <text x="48" y="112" className="fig-v sm">{v('la')}</text><text x="172" y="112" className="fig-v sm">{v('ra')}</text>
      <text x="92" y="200" className="fig-v sm">{v('ll')}</text><text x="128" y="200" className="fig-v sm">{v('rl')}</text>
      <text x="22" y="246" className="fig-l">Left</text><text x="198" y="246" className="fig-l">Right</text>
    </svg>
  );
}

function Body() {
  const { S, open } = useStore();
  const b = S.scans[S.scans.length - 1], prev = S.scans.length > 1 ? S.scans[S.scans.length - 2] : null;
  if (!b) return (
    <><CheckupCalendar /><BloodPanel /><RecordsCard /></>
  );
  const st = (v, ok, warn) => (v <= ok ? 'good' : v <= warn ? 'warn' : 'bad');
  const delta = (f, dec = 1) => prev && b[f] != null && prev[f] != null
    ? <small>{b[f] - prev[f] > 0 ? '+' : ''}{(b[f] - prev[f]).toFixed(dec)} since {short(prev.date)}</small> : null;
  const M = ({ l, v, pill, cls, f, dec }) => <div className="metric"><span>{l}</span><b>{v}</b><span className={`pill ${cls}`}>{pill}</span>{f && delta(f, dec)}</div>;
  const sg = b.seg || {};
  const over = ['la', 'ra', 'tr', 'll', 'rl'].filter((s) => sg[s] != null && sg[s] > { la: 1, ra: 1, tr: 8.5, ll: 3, rl: 3 }[s]);
  return (
    <>
      <CheckupCalendar />
      <section className="card"><div className="row-h"><h3>🧍 Body composition</h3><span className="sub">{short(b.date)}</span></div>
        <div className="metrics">
          <M l="Body fat" v={`${b.pbf}%`} pill={b.pbf > 20 ? 'Over · aim 20%' : 'Healthy'} cls={st(b.pbf, 20, 24)} f="pbf" />
          <M l="Muscle (SMM)" v={`${b.smm} kg`} pill={b.smm >= 29 ? 'Normal' : 'Low'} cls={b.smm >= 29 ? 'good' : 'warn'} f="smm" />
          <M l="Visceral fat" v={`Level ${b.visceral}`} pill={b.visceral < 10 ? 'Under 10' : '10 or more'} cls={st(b.visceral, 9, 12)} f="visceral" dec={0} />
          <M l="Waist-hip" v={b.whr} pill={b.whr > 0.9 ? 'High · aim < 0.90' : 'Healthy'} cls={st(b.whr, 0.9, 0.95)} f="whr" dec={2} />
        </div>
        <p className="hint">{b.weight} kg · fat mass {b.fat_mass} kg{b.score ? ` · InBody score ${b.score}` : ''}.</p>
        <button className="btn sm ghost" onClick={() => open('measure')}>Add measurement</button></section>
      <section className="card"><div className="row-h"><h3>Where the fat sits</h3><span className="sub">kg of fat</span></div>
        <div className="fig-wrap"><FatFigure seg={sg} />
          <div className="fig-key"><span><i className="over" />Over</span><span><i className="ok" />Normal</span></div></div>
        <p className="hint">{over.includes('tr') ? 'Most of the extra fat is around your middle. Trunk fat and waist-hip ratio are the numbers to watch.' : over.length ? 'Some segments are over the normal range.' : 'All segments are in the normal range.'}</p></section>
      <section className="card"><h3>Scan history</h3><div className="tbl-wrap"><table>
        <thead><tr><th>Date</th><th>Weight</th><th>Fat %</th><th>SMM</th><th>Visceral</th><th>WHR</th><th>Trunk</th></tr></thead>
        <tbody>{[...S.scans].reverse().map((x) => (
          <tr key={x.id}><td>{short(x.date)}</td><td>{x.weight}</td><td>{x.pbf}</td><td>{x.smm}</td><td>{x.visceral}</td><td>{x.whr}</td><td>{x.seg?.tr ?? '—'}</td></tr>
        ))}</tbody></table></div></section>
      <BloodPanel />
      <RecordsCard />
    </>
  );
}

