// Insights: one page per metric. Pick a metric at the top, then 14 / 30 / 90 days.
import { useState } from 'react';
import { useStore } from '../store.jsx';
import { ComboChart, WeightChart } from '../components/Charts.jsx';
import { habitArt } from '../lib/art.js';
import { habitStreaks, taskName } from '../lib/calc.js';
import { lastN, parse } from '../lib/dates.js';

const f0 = (n) => (n == null ? '—' : Math.round(n).toLocaleString('en-IN'));
const f1 = (n) => (n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('en-IN'));
const mean = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const title = (k) => parse(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export const METRIC_LIST = [
  ['score', 'Day score', '🌸'], ['habits', 'Habits', '🎋'], ['protein', 'Protein', '🥛'], ['water', 'Water', '💧'],
  ['workout', 'Workout', '🔥'], ['steps', 'Steps', '👣'], ['sleep', 'Sleep', '🌙'], ['weight', 'Weight', '⚖️'],
];

function Stat({ l, v, u }) { return <div className="in-stat"><span>{l}</span><b>{v}<small>{u}</small></b></div>; }

export default function Insights({ m: m0 = 'score' }) {
  const { S, today, calc } = useStore();
  const [m, setM] = useState(m0);
  const [n, setN] = useState(30);
  const t = S.targets;
  const ks = lastN(n, parse(today));
  const cs = ks.map(calc);
  const lab = (k) => parse(k).getDate();
  let body;
  if (m === 'score') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].hasData ? Math.round(cs[i].score * 100) : null }));
    const vals = rows.map((r) => r.bar);
    body = <>
      <div className="in-stats"><Stat l="Average" v={f0(mean(vals))} u="%" /><Stat l="Perfect days" v={vals.filter((v) => v >= 99.9).length} u="" /><Stat l="Best" v={f0(Math.max(0, ...vals.filter((v) => v != null)))} u="%" /></div>
      <ComboChart rows={rows} target={100} barColor="var(--r1)" barUnit="%" barName="day score" avgLine aria="Day score" />
    </>;
  } else if (m === 'habits') {
    const sts = habitStreaks(S, today);
    const hs = calc(today).scored.map((x) => x.task);
    body = <div className="in-habits">{hs.map((h) => {
      const days = ks.map((k, i) => { const x = cs[i].scored.find((y) => y.task.id === h.id); return x ? x.credit : null; });
      const done = days.filter((d) => d != null && d >= 0.999).length, due = days.filter((d) => d != null).length;
      return (
        <div key={h.id} className="in-h">
          <img src={habitArt(h)} alt="" />
          <div className="in-hb">
            <div className="in-ht"><b>{taskName(h, t)}</b><span>{due ? Math.round((done / due) * 100) : 0}% · best {sts[h.id]?.best || 0}d</span></div>
            <div className="in-grid" style={{ gridTemplateColumns: `repeat(${Math.min(n, 30)}, 1fr)` }}>{days.slice(-30).map((d, i) => <i key={i} className={d == null ? 'na' : d >= 0.999 ? 'on' : d > 0 ? 'part' : ''} />)}</div>
          </div>
        </div>
      );
    })}</div>;
  } else if (m === 'protein') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].pMode || cs[i].d.food.length ? cs[i].protein : null }));
    const v = rows.map((r) => r.bar);
    body = <>
      <div className="in-stats"><Stat l="Average" v={f0(mean(v))} u=" g" /><Stat l="Days on target" v={v.filter((x) => x != null && x >= t.protein).length} u="" /><Stat l="Target" v={t.protein} u=" g" /></div>
      <ComboChart rows={rows} target={t.protein} barColor="var(--r3)" barUnit=" g" barName="protein" avgLine aria="Protein" />
    </>;
  } else if (m === 'water') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].water ? cs[i].water / 1000 : null }));
    const v = rows.map((r) => r.bar);
    body = <>
      <div className="in-stats"><Stat l="Average" v={f1(mean(v))} u=" L" /><Stat l="Days on target" v={v.filter((x) => x != null && x * 1000 >= t.water).length} u="" /><Stat l="Target" v={t.water / 1000} u=" L" /></div>
      <ComboChart rows={rows} target={t.water / 1000} barColor="var(--water)" barUnit=" L" barName="water" avgLine aria="Water" />
    </>;
  } else if (m === 'workout') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].active || null, line: cs[i].wMin }));
    body = <>
      <div className="in-stats"><Stat l="Avg minutes" v={f0(mean(cs.map((c) => c.wMin)))} u="" /><Stat l="Sessions" v={cs.reduce((a, c) => a + c.d.workouts.length, 0)} u="" /><Stat l="Avg active kcal" v={f0(mean(cs.map((c) => c.active)))} u="" /></div>
      <ComboChart rows={rows} barColor="var(--r2)" lineColor="var(--r1)" barUnit=" kcal" lineUnit=" min" barName="burned" lineName="minutes" aria="Workout" />
    </>;
  } else if (m === 'steps') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].steps }));
    const v = rows.map((r) => r.bar);
    body = <>
      <div className="in-stats"><Stat l="Average" v={f0(mean(v))} u="" /><Stat l="Days over goal" v={v.filter((x) => x != null && x >= (t.steps || 10000)).length} u="" /><Stat l="Best" v={f0(Math.max(0, ...v.filter((x) => x != null)))} u="" /></div>
      <ComboChart rows={rows} target={t.steps || 10000} barColor="var(--r3)" barName="steps" avgLine aria="Steps" />
    </>;
  } else if (m === 'sleep') {
    const rows = ks.map((k, i) => ({ k, label: lab(k), title: title(k), bar: cs[i].sleep || null, line: cs[i].log?.sleep_score ?? null }));
    const v = rows.map((r) => r.bar);
    body = <>
      <div className="in-stats"><Stat l="Average" v={f1(mean(v))} u=" h" /><Stat l="Avg score" v={f0(mean(rows.map((r) => r.line)))} u="" /><Stat l="8 h nights" v={v.filter((x) => x != null && x >= (t.sleep || 8)).length} u="" /></div>
      <ComboChart rows={rows} target={t.sleep || 8} barColor="var(--r1)" lineColor="var(--r2)" barUnit=" h" barName="sleep" lineName="score" aria="Sleep" />
    </>;
  } else {
    const pts = ks.map((k, i) => ({ k, label: lab(k), title: title(k), v: cs[i].weight }));
    const v = pts.map((p) => p.v).filter((x) => x != null);
    body = <>
      <div className="in-stats"><Stat l="Latest" v={v.length ? f1(v[v.length - 1]) : '—'} u=" kg" /><Stat l="Change" v={v.length > 1 ? `${v[v.length - 1] - v[0] > 0 ? '+' : '−'}${f1(Math.abs(v[v.length - 1] - v[0]))}` : '—'} u=" kg" /><Stat l="Goal" v={t.goalWeight} u=" kg" /></div>
      <WeightChart pts={pts} goal={t.goalWeight} />
    </>;
  }
  return (
    <div className="insights">
      <h2>Your numbers</h2>
      <div className="in-chips" role="tablist">{METRIC_LIST.map(([id, l, e]) => (
        <button key={id} role="tab" aria-selected={m === id} onClick={() => setM(id)}><span>{e}</span>{l}</button>
      ))}</div>
      <div className="in-range" role="group" aria-label="Days">{[14, 30, 90].map((d) => <button key={d} aria-pressed={n === d} onClick={() => setN(d)}>{d} days</button>)}</div>
      <div className="in-body">{body}</div>
      <p className="hint in-foot">Tap a bar to read that day.</p>
    </div>
  );
}
