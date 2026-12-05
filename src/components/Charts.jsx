import { useState } from 'react';
import { parse } from '../lib/dates.js';
const fmt = (n) => Math.round(n).toLocaleString('en-IN');

export function LineChart({ pts, color = 'var(--r2)', aria = 'Trend', goal }) {
  const W = 320, H = 150, pl = 34, pr = 34, pt = 12, pb = 22;
  const vs = pts.map((p) => p.v).filter((v) => v != null);
  if (vs.length < 2) return <div className="empty">Log at least two days to see the trend.</div>;
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (goal != null && goal >= lo - 1.2 && goal <= hi + 1.2) { lo = Math.min(lo, goal); hi = Math.max(hi, goal); }
  const pad = Math.max((hi - lo) * 0.18, 0.3), mn = lo - pad, mx = hi + pad;
  const x = (i) => pl + (i * (W - pl - pr)) / Math.max(1, pts.length - 1);
  const y = (v) => pt + ((mx - v) * (H - pt - pb)) / (mx - mn);
  const P = pts.map((p, i) => (p.v == null ? null : [x(i), y(p.v)])).filter(Boolean);
  const path = P.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${path} L${P[P.length - 1][0].toFixed(1)} ${H - pb} L${P[0][0].toFixed(1)} ${H - pb} Z`;
  const last = P[P.length - 1];
  const xi = [0, Math.floor((pts.length - 1) / 2), pts.length - 1];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
      {[lo, (lo + hi) / 2, hi].map((v, i) => (
        <g key={i}><line className="grid" x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} />
          <text x={pl - 6} y={y(v) + 3} textAnchor="end">{v.toFixed(1)}</text></g>
      ))}
      {goal != null && goal >= mn && goal <= mx && <line className="goal" x1={pl} x2={W - pr} y1={y(goal)} y2={y(goal)} />}
      <path d={area} fill={color} opacity=".1" />
      <path className="ln" d={path} stroke={color} />
      <circle cx={last[0]} cy={last[1]} r="4" fill={color} />
      <text className="end-lbl" x={last[0] + 7} y={last[1] + 4}>{vs[vs.length - 1].toFixed(1)}</text>
      {xi.map((i) => <text key={i} x={x(i)} y={H - 6} textAnchor="middle">{pts[i].label}</text>)}
    </svg>
  );
}

export function BarChart({ rows, target, color = 'var(--r2)', aria = 'Bars' }) {
  const W = 320, H = 150, pl = 34, pr = 8, pt = 12, pb = 22;
  const vs = rows.map((r) => r.v);
  let lo = Math.min(0, ...vs), hi = Math.max(target || 0, ...vs, 1);
  hi *= 1.08; if (lo < 0) lo *= 1.12;
  const y = (v) => pt + ((hi - v) * (H - pt - pb)) / (hi - lo);
  const bw = (W - pl - pr) / rows.length;
  const mxv = Math.max(...vs), mnv = Math.min(...vs);
  const every = Math.ceil(rows.length / 7);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
      <line className="grid" x1={pl} x2={W - pr} y1={y(0)} y2={y(0)} />
      <text x={pl - 6} y={y(0) + 3} textAnchor="end">0</text>
      {target ? <><line className="goal" x1={pl} x2={W - pr} y1={y(target)} y2={y(target)} />
        <text x={pl - 6} y={y(target) + 3} textAnchor="end">{fmt(target)}</text></> : null}
      {mxv > (target || 0) * 1.15 && <text x={pl - 6} y={y(mxv) + 3} textAnchor="end">{fmt(mxv)}</text>}
      {lo < 0 && <text x={pl - 6} y={y(mnv) + 3} textAnchor="end">{fmt(mnv)}</text>}
      {rows.map((r, i) => {
        const bx = pl + i * bw + bw * 0.18, w = bw * 0.64, y1 = y(Math.max(0, r.v)), y2 = y(Math.min(0, r.v));
        const hit = target ? r.v >= target : false;
        return (
          <g key={i}>
            <rect x={bx.toFixed(1)} y={y1.toFixed(1)} width={w.toFixed(1)} height={Math.max(1, y2 - y1).toFixed(1)} rx="3"
              fill={r.v < 0 ? 'var(--bad)' : color} opacity={r.dim ? 0.35 : hit ? 1 : 0.7} />
            {(i % every === 0 || i === rows.length - 1) &&
              <text x={(bx + w / 2).toFixed(1)} y={H - 6} textAnchor="middle">{r.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// ---------- daily charts with tap-to-read ----------

const rolling = (vals, n = 7) => vals.map((_, i) => {
  const w = vals.slice(Math.max(0, i - n + 1), i + 1).filter((v) => v != null);
  return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
});
const tickEvery = (len) => (len <= 8 ? 1 : len <= 16 ? 2 : len <= 31 ? 5 : 14);

/** Line between consecutive points (gaps skipped). */
const pathOf = (P) => P.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

/**
 * Bars for each day plus an optional line on its own scale.
 * rows: [{ label, title, bar, line }]  ·  bars with null are "no data".
 */
/** Round a max up to a friendly number and give 3 ticks: 0, half, max. */
function niceTicks(max) {
  if (!(max > 0)) return [0, 0.5, 1];
  const p = Math.pow(10, Math.floor(Math.log10(max))), m = max / p;
  const top = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  return [0, top / 2, top];
}
const tickFmt = (v) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : v < 10 && v % 1 ? (Math.round(v * 10) / 10).toString() : Math.round(v).toLocaleString('en-IN'));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Bars for each day plus an optional line on its own scale (right axis).
 * rows: [{ label, title, bar, line }]  ·  bars with null are "no data".
 * Units show on the axes; a legend sits under the chart.
 */
export function ComboChart({ rows, target, barColor = 'var(--r3)', lineColor = 'var(--r2)', barUnit = '', lineUnit = '', lineName, barName, avgLine, aria }) {
  const [sel, setSel] = useState(null);
  const W = 320, H = 170, pl = 34, pr = lineName ? 34 : 10, pt = 18, pb = 22;
  const bars = rows.map((r) => r.bar), lines = rows.map((r) => r.line);
  const avg = avgLine ? rolling(bars) : null;
  const bt = niceTicks(Math.max(target || 0, ...bars.filter((v) => v != null)) * 1.05);
  const lt = niceTicks(Math.max(0, ...lines.filter((v) => v != null)) * 1.05);
  const bhi = bt[2], lhi = lt[2];
  const yb = (v) => pt + ((bhi - v) * (H - pt - pb)) / bhi;
  const yl = (v) => pt + ((lhi - v) * (H - pt - pb)) / lhi;
  const bw = (W - pl - pr) / rows.length;
  const cx = (i) => pl + i * bw + bw / 2;
  const every = tickEvery(rows.length);
  const LP = lineName ? rows.map((r, i) => (r.line == null ? null : [cx(i), yl(r.line)])).filter(Boolean) : [];
  const AP = avg ? avg.map((v, i) => (v == null ? null : [cx(i), yb(v)])).filter(Boolean) : [];
  const s = sel != null ? rows[sel] : null;
  const bu = barUnit.trim(), lu = lineUnit.trim();
  const fmtV = (v, u) => (v == null ? '—' : `${v < 10 && v % 1 ? (Math.round(v * 10) / 10) : Math.round(v).toLocaleString('en-IN')}${u}`);
  const xLabel = (r, i) => (i === 0 && r.k ? `${parse(r.k).getDate()} ${MON[parse(r.k).getMonth()]}` : r.label);
  return (
    <div className="dchart">
      <div className="dc-read">{s
        ? <><b>{s.title}</b>{barName && <span><i style={{ background: barColor }} />{fmtV(s.bar, barUnit)} {barName}</span>}
          {lineName && <span><i className="ln" style={{ background: lineColor }} />{fmtV(s.line, lineUnit)} {lineName}</span>}</>
        : <span className="sub">Tap a bar to see that day</span>}</div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria}>
        {bu && <text x={pl - 5} y={9} textAnchor="end" className="ax-u">{bu}</text>}
        {lineName && lu && <text x={W - pr + 5} y={9} className="ax-u" style={{ fill: lineColor }}>{lu}</text>}
        {bt.map((v) => <g key={v}><line className="grid" x1={pl} x2={W - pr} y1={yb(v)} y2={yb(v)} /><text x={pl - 5} y={yb(v) + 3} textAnchor="end">{tickFmt(v)}</text></g>)}
        {lineName && lt.slice(1).map((v) => <text key={v} x={W - pr + 5} y={yl(v) + 3} style={{ fill: lineColor }}>{tickFmt(v)}</text>)}
        {target ? <><line className="goal" x1={pl} x2={W - pr} y1={yb(target)} y2={yb(target)} />
          <text x={pl + 4} y={yb(target) - 4} textAnchor="start" className="tg">target {tickFmt(target)}{bu ? ` ${bu}` : ''}</text></> : null}
        {rows.map((r, i) => {
          const w = Math.max(2, bw * 0.62), x = cx(i) - w / 2, v = r.bar || 0;
          return (
            <g key={i}>
              {r.bar != null && <rect x={x.toFixed(1)} y={yb(v).toFixed(1)} width={w.toFixed(1)} height={Math.max(1, yb(0) - yb(v)).toFixed(1)} rx={Math.min(3, w / 3)}
                fill={barColor} opacity={sel === i ? 1 : target && v >= target ? 0.95 : 0.6} />}
              {(i % every === 0 || i === rows.length - 1) && <text x={cx(i).toFixed(1)} y={H - 6} textAnchor="middle">{xLabel(r, i)}</text>}
              <rect x={(cx(i) - bw / 2).toFixed(1)} y="0" width={bw.toFixed(1)} height={H} fill="transparent" onClick={() => setSel(sel === i ? null : i)} />
            </g>
          );
        })}
        {AP.length > 1 && <path className="ln avg" d={pathOf(AP)} stroke={barColor} />}
        {LP.length > 1 && <path className="ln" d={pathOf(LP)} stroke={lineColor} pointerEvents="none" />}
        {LP.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={rows.length > 31 ? 1.5 : 2.6} fill={lineColor} pointerEvents="none" />)}
        {sel != null && <line x1={cx(sel)} x2={cx(sel)} y1={pt} y2={H - pb} stroke="var(--ink)" strokeOpacity=".25" pointerEvents="none" />}
      </svg>
      <div className="dc-legend">
        {barName && <span><i style={{ background: barColor }} />{barName}{bu ? ` (${bu})` : ''}</span>}
        {avgLine && <span><i className="ln" style={{ background: barColor }} />7-day average</span>}
        {lineName && <span><i className="ln dot" style={{ background: lineColor }} />{lineName}{lu ? ` (${lu}, right)` : ''}</span>}
        {target ? <span><i className="dash" />target</span> : null}
      </div>
    </div>
  );
}

/** Weight per day: a dot for every weigh-in, a 7-day average line, the goal. Tap a day to read it. */
export function WeightChart({ pts, goal }) {
  const [sel, setSel] = useState(null);
  const W = 320, H = 170, pl = 32, pr = 10, pt = 18, pb = 20;
  const vs = pts.map((p) => p.v).filter((v) => v != null);
  if (!vs.length) return <div className="empty">No weigh-ins in this period yet.</div>;
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (goal != null && goal >= lo - 1.5) lo = Math.min(lo, goal);
  const pad = Math.max((hi - lo) * 0.15, 0.4), mn = lo - pad, mx = hi + pad;
  const step = (W - pl - pr) / pts.length;
  const cx = (i) => pl + i * step + step / 2;
  const y = (v) => pt + ((mx - v) * (H - pt - pb)) / (mx - mn);
  const P = pts.map((p, i) => (p.v == null ? null : [cx(i), y(p.v), p.v, i])).filter(Boolean);
  const avg = rolling(pts.map((p) => p.v)).map((v, i) => (v == null || i < 2 ? null : [cx(i), y(v)])).filter(Boolean);
  const every = tickEvery(pts.length);
  const ticks = [lo, (lo + hi) / 2, hi];
  const showVals = P.length <= 12;
  const s = sel != null ? pts[sel] : null;
  return (
    <div className="dchart">
      <div className="dc-read">{s ? <><b>{s.title}</b><span>{s.v != null ? `${s.v.toFixed(1)} kg` : 'no weigh-in'}</span></>
        : <span className="sub"><i className="dot" /> weigh-in <i className="ln" /> 7-day average · tap a day</span>}</div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Weight each day">
        {ticks.map((v, i) => <g key={i}><line className="grid" x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} /><text x={pl - 5} y={y(v) + 3} textAnchor="end">{v.toFixed(1)}</text></g>)}
        {goal != null && goal >= mn && <><line className="goal" x1={pl} x2={W - pr} y1={y(goal)} y2={y(goal)} /><text x={W - pr} y={y(goal) - 4} textAnchor="end" className="tg">goal {goal}</text></>}
        {avg.length > 1 && <path className="ln avg" d={pathOf(avg)} stroke="var(--r1)" />}
        {P.length > 1 && <path className="ln thin" d={pathOf(P)} stroke="var(--r2)" />}
        {P.map(([x, yy, v, i]) => <g key={i}>
          <circle cx={x} cy={yy} r={sel === i ? 5 : pts.length > 45 ? 2.2 : 3.4} fill="var(--surface)" stroke="var(--r2)" strokeWidth="2" />
          {showVals && <text x={x} y={yy - 7} textAnchor="middle" className="val">{v.toFixed(1)}</text>}
        </g>)}
        {pts.map((p, i) => <g key={i}>
          {(i % every === 0 || i === pts.length - 1) && <text x={cx(i)} y={H - 5} textAnchor="middle">{p.label}</text>}
          <rect x={cx(i) - step / 2} y="0" width={step} height={H} fill="transparent" onClick={() => setSel(sel === i ? null : i)} />
        </g>)}
        {sel != null && <line x1={cx(sel)} x2={cx(sel)} y1={pt} y2={H - pb} stroke="var(--ink)" strokeOpacity=".25" pointerEvents="none" />}
      </svg>
    </div>
  );
}

/** Weight, kept simple: one smooth trend line with a soft fill, where you started, where you are, and your goal. Tap to read a day. */
export function WeightSimple({ pts, goal }) {
  const [sel, setSel] = useState(null);
  const W = 320, H = 140, pl = 8, pr = 8, pt = 22, pb = 18;
  const raw = pts.map((p) => p.v);
  const vs = raw.filter((v) => v != null);
  if (!vs.length) return <div className="empty">No weigh-ins in this period yet.</div>;
  // the 7-day average smooths out daily water swings; with few weigh-ins, use the weigh-ins themselves
  const trend = vs.length >= 5 ? rolling(raw).map((v, i) => (raw.slice(0, i + 1).some((x) => x != null) ? v : null)) : raw;
  const tv = trend.filter((v) => v != null);
  let lo = Math.min(...tv), hi = Math.max(...tv);
  const showGoal = goal != null && goal >= lo - 2;
  if (showGoal) lo = Math.min(lo, goal);
  const pad = Math.max((hi - lo) * 0.18, 0.4), mn = lo - pad, mx = hi + pad;
  const step = (W - pl - pr) / Math.max(1, pts.length - 1);
  const cx = (i) => pl + i * step;
  const y = (v) => pt + ((mx - v) * (H - pt - pb)) / (mx - mn);
  const P = trend.map((v, i) => (v == null ? null : [cx(i), y(v), v, i])).filter(Boolean);
  const first = P[0], last = P[P.length - 1];
  const area = P.length > 1 ? `${pathOf(P)} L${last[0].toFixed(1)} ${H - pb} L${first[0].toFixed(1)} ${H - pb} Z` : '';
  const down = last[2] <= first[2];
  const s = sel != null ? pts[sel] : null;
  return (
    <div className="dchart wsimple">
      <div className="dc-read">{s ? <><b>{s.title}</b><span>{s.v != null ? `${s.v.toFixed(1)} kg` : 'no weigh-in'}</span></>
        : <span className="sub">7-day average · tap a day</span>}</div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weight trend from ${first[2].toFixed(1)} to ${last[2].toFixed(1)} kg`}>
        <defs><linearGradient id="wsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={down ? 'var(--r3)' : 'var(--r2)'} stopOpacity=".28" /><stop offset="1" stopColor={down ? 'var(--r3)' : 'var(--r2)'} stopOpacity="0" /></linearGradient></defs>
        {showGoal && <><line className="goal" x1={pl} x2={W - pr} y1={y(goal)} y2={y(goal)} /><text x={W - pr} y={y(goal) - 5} textAnchor="end" className="tg">goal {goal} kg</text></>}
        {area && <path d={area} fill="url(#wsg)" />}
        {P.length > 1 && <path d={pathOf(P)} fill="none" stroke={down ? 'var(--r3)' : 'var(--r2)'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        <circle cx={first[0]} cy={first[1]} r="4" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2" />
        <text x={first[0] + 2} y={first[1] - 9} className="ws-l">{first[2].toFixed(1)}</text>
        <circle cx={last[0]} cy={last[1]} r="5.5" fill={down ? 'var(--r3)' : 'var(--r2)'} stroke="var(--surface)" strokeWidth="2.5" />
        <text x={last[0] - 2} y={last[1] - 10} textAnchor="end" className="ws-l now">{last[2].toFixed(1)}</text>
        {sel != null && trend[sel] != null && <circle cx={cx(sel)} cy={y(trend[sel])} r="5" fill="var(--ink)" />}
        <text x={pl} y={H - 3} className="ws-x">{pts[0].title?.split(',')[1]?.trim() || pts[0].label}</text>
        <text x={W - pr} y={H - 3} textAnchor="end" className="ws-x">today</text>
        {pts.map((p, i) => <rect key={i} x={cx(i) - step / 2} y="0" width={step} height={H} fill="transparent" onClick={() => setSel(sel === i ? null : i)} />)}
      </svg>
    </div>
  );
}
