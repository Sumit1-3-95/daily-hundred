// Health → Body: a check-up calendar, what's due next, and every test's history in one place.
import { useState } from 'react';
import { useStore } from '../store.jsx';
import { CHECKUPS, RANGES, checkupPlan, doneDates, dueLabel, inRange } from '../lib/checkups.js';
import { addDays, key, parse, short } from '../lib/dates.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function CheckupCalendar() {
  const { S, today, open } = useStore();
  const [off, setOff] = useState(0);
  const plan = checkupPlan(S, today);
  const T = parse(today), first = new Date(T.getFullYear(), T.getMonth() + off, 1);
  const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const due = {}, done = {};
  plan.forEach((x) => { (due[x.next] ||= []).push(x); });
  Object.keys(CHECKUPS).forEach((t) => doneDates(S, t).forEach((d) => { (done[d] ||= []).push(CHECKUPS[t]); }));
  return (
    <section className="card ck-cal">
      <div className="row-h"><h3>Check-up calendar</h3>
        <div className="ck-nav"><button onClick={() => setOff((o) => o - 1)} aria-label="Previous month">‹</button><b>{MONTHS[first.getMonth()]} {first.getFullYear()}</b><button onClick={() => setOff((o) => o + 1)} aria-label="Next month">›</button></div></div>
      <div className="ck-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((h, i) => <span key={`h${i}`} className="h">{h}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: dim }, (_, i) => {
          const k = key(new Date(first.getFullYear(), first.getMonth(), i + 1));
          const d = due[k], dn = done[k];
          return (
            <button key={k} className={`ck-d${k === today ? ' today' : ''}${d ? ' due' : ''}${dn ? ' done' : ''}`} disabled={!d && !dn}
              onClick={() => d && open('checkup', { type: d[0].type })} aria-label={`${i + 1}${d ? `: ${d.map((x) => x.name).join(', ')} due` : ''}`}>
              <span>{i + 1}</span>{(d || dn) && <em>{(d || dn).map((x) => x.emoji).join('')}</em>}
            </button>
          );
        })}
      </div>
      <div className="ck-next">{plan.map((x) => (
        <button key={x.type} className={`ck-row ${x.status}`} onClick={() => open('checkup', { type: x.type })}>
          <span className="ck-e">{x.emoji}</span>
          <span className="ck-b"><b>{x.name}</b><small>every {x.every === 12 ? 'year' : x.every === 1 ? 'month' : `${x.every} months`}{x.last ? ` · last ${short(x.last)}` : ''}</small></span>
          <span className={`ck-due ${x.status}`}>{dueLabel(x)}<small>{x.status !== 'never' ? short(x.next) : ''}</small></span>
        </button>
      ))}</div>
      <p className="hint">Suggested intervals, not medical advice. Tap a check-up to change its schedule or add results.</p>
    </section>
  );
}

/** Blood results grouped by marker: latest value, change since last time, healthy range. */
export function BloodPanel() {
  const { S, open } = useStore();
  const by = {};
  (S.blood || []).forEach((r) => { (by[r.name] ||= []).push(r); });
  const names = Object.keys(by);
  if (!names.length) return null;
  return (
    <section className="card">
      <div className="row-h"><h3>🩸 Blood markers</h3><button className="link" onClick={() => open('checkup', { type: 'blood' })}>+ Results</button></div>
      <div className="bl-list">{names.map((n) => {
        const rs = by[n], last = rs[rs.length - 1], prev = rs[rs.length - 2], ok = inRange(n, Number(last.value)), r = RANGES[n];
        return (
          <div key={n} className={`bl ${ok == null ? '' : ok ? 'ok' : 'out'}`}>
            <span className="bl-n"><b>{n}</b><small>{short(last.date)}{r ? ` · healthy ${r[0] ?? '<'}${r[0] != null && r[1] != null ? '–' : ''}${r[1] ?? '+'}` : ''}</small></span>
            <span className="bl-v"><b>{last.value}</b><small>{last.unit}</small>{prev && <em>{Number(last.value) > Number(prev.value) ? '▲' : Number(last.value) < Number(prev.value) ? '▼' : '='} {prev.value}</em>}</span>
          </div>
        );
      })}</div>
    </section>
  );
}

/** Other records (BP, dental, eyes, full body): newest first. */
export function RecordsCard() {
  const { S, open } = useStore();
  const rs = [...(S.records || [])].reverse();
  if (!rs.length) return null;
  return (
    <section className="card">
      <div className="row-h"><h3>Other check-ups</h3></div>
      <div className="rec-list">{rs.slice(0, 12).map((r) => {
        const c = CHECKUPS[r.type] || { name: r.type, emoji: '📋' };
        const v = r.type === 'bp' ? `${r.vals.sys}/${r.vals.dia}${r.vals.pulse ? ` · ${r.vals.pulse} bpm` : ''}` : r.note || 'Done';
        return <button key={r.id} className="rec" onClick={() => open('checkup', { type: r.type })}><span>{c.emoji}</span><b>{c.name}</b><small>{v}</small><em>{short(r.date)}</em></button>;
      })}</div>
    </section>
  );
}

/** One check-up: why, schedule, add a result, history. */
export function CheckupSheet({ type }) {
  const { S, today, A, open, toast, close } = useStore();
  const c = CHECKUPS[type];
  const plan = checkupPlan(S, today).find((x) => x.type === type) || { every: c.every, next: today };
  const [every, setEvery] = useState(plan.every);
  const [next, setNext] = useState(plan.next);
  const [date, setDate] = useState(today);
  const [vals, setVals] = useState({});
  const [note, setNote] = useState('');
  const saveSchedule = async (e2, n2) => {
    const cur = S.profile.prefs?.checkups || {};
    await A.savePrefs({ checkups: { ...cur, [type]: { ...(cur[type] || {}), every: e2, next: n2 } } });
  };
  const saveResult = async () => {
    if (type === 'blood') {
      const rows = c.panel.filter(([n]) => vals[n] !== undefined && vals[n] !== '');
      if (!rows.length) return toast('Add at least one value');
      for (const [n, u] of rows) await A.addBlood({ name: n, value: Number(vals[n]), unit: u, date });
    } else {
      if (S.records == null) return toast('Run migration 0015 first');
      const v = {}; (c.fields || []).forEach(([f]) => { if (vals[f]) v[f] = Number(vals[f]); });
      await A.addRecord({ type, date, vals: v, note: note.trim() || null });
    }
    const cur = S.profile.prefs?.checkups || {};
    const nx = new Date(parse(date)); nx.setMonth(nx.getMonth() + every);
    await A.savePrefs({ checkups: { ...cur, [type]: { ...(cur[type] || {}), every, next: key(nx) } } });
    toast(`Saved. Next ${c.short.toLowerCase()} around ${short(key(nx))}`); close();
  };
  const hist = type === 'inbody' ? (S.scans || []).map((x) => ({ id: x.id, date: x.date, v: `${x.weight} kg · fat ${x.pbf}% · muscle ${x.smm} kg` }))
    : type === 'blood' ? doneDates(S, 'blood').map((d) => ({ id: d, date: d, v: (S.blood || []).filter((b) => b.date === d).map((b) => `${b.name} ${b.value}`).join(' · ') }))
    : (S.records || []).filter((r) => r.type === type).map((r) => ({ id: r.id, date: r.date, v: r.type === 'bp' ? `${r.vals.sys}/${r.vals.dia}` : r.note || 'Done', del: true }));
  return (
    <>
      <div className="ck-head"><span>{c.emoji}</span><div><h2>{c.name}</h2><p className="sub">{c.why}</p></div></div>
      <div className="ck-box">
        <div className="field"><span className="lb">How often</span>
          <div className="chips">{[1, 3, 6, 12].map((m) => <button key={m} type="button" className={`chip${every === m ? ' on' : ''}`} onClick={() => { setEvery(m); saveSchedule(m, next); }}>{m === 12 ? 'Yearly' : m === 1 ? 'Monthly' : `${m} months`}</button>)}</div></div>
        <div className="field"><label htmlFor="ckn">Next one on</label>
          <input id="ckn" type="date" value={next} onChange={(e) => { setNext(e.target.value); saveSchedule(every, e.target.value); }} /></div>
      </div>
      <h3>Add a result</h3>
      {type === 'inbody' ? <button className="btn" onClick={() => open('measure')}>Add InBody numbers</button> : <>
        <div className="field"><label htmlFor="ckd">Date</label><input id="ckd" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        {(type === 'blood' ? c.panel.map(([n, u]) => [n, n, u]) : c.fields || []).length > 0 && <div className="ck-fields">
          {(type === 'blood' ? c.panel.map(([n, u]) => [n, n, u]) : c.fields).map(([f, l, u]) => (
            <label key={f} className="ckf"><span>{l}<small>{u}</small></span>
              <input type="number" inputMode="decimal" step="any" value={vals[f] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [f]: e.target.value }))} placeholder="—" /></label>
          ))}</div>}
        {type !== 'blood' && <div className="field"><label htmlFor="ckt">Notes</label><textarea id="ckt" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What the doctor said, next steps…" /></div>}
        <button className="btn" onClick={saveResult}>Save and schedule the next one</button>
      </>}
      {hist.length > 0 && <><h3>History</h3><div className="ck-hist">{[...hist].reverse().map((h) => (
        <div key={h.id} className="ts"><b>{short(h.date)}</b><span>{h.v}</span>{h.del && <button className="del" onClick={() => A.deleteRecord(h.id)} aria-label="Delete">×</button>}</div>
      ))}</div></>}
    </>
  );
}

export { addDays };
