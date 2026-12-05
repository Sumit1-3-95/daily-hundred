// Health check-ups: what to test, how often, and when it's next due.
// Suggested intervals for a healthy adult who is losing fat and training. Not medical advice: ask your doctor.
import { addDays, key, parse } from './dates.js';

export const CHECKUPS = {
  inbody: { name: 'Body composition', short: 'InBody', emoji: '🧍', every: 1, why: 'Fat %, muscle and visceral fat. Monthly shows the trend without the noise of daily weight.' },
  blood: { name: 'Blood tests', short: 'Blood', emoji: '🩸', every: 6, why: 'Lipids, HbA1c, vitamin D, B12, thyroid, liver and kidney. Every 6 months while you are changing diet and weight.',
    panel: [['HbA1c', '%'], ['Fasting glucose', 'mg/dL'], ['LDL', 'mg/dL'], ['HDL', 'mg/dL'], ['Triglycerides', 'mg/dL'], ['Total cholesterol', 'mg/dL'],
      ['Vitamin D', 'ng/mL'], ['Vitamin B12', 'pg/mL'], ['TSH', 'µIU/mL'], ['SGPT (ALT)', 'U/L'], ['Creatinine', 'mg/dL'], ['Haemoglobin', 'g/dL']] },
  bp: { name: 'Blood pressure', short: 'BP', emoji: '❤️', every: 1, why: 'A home cuff once a month: morning, seated, two readings.', fields: [['sys', 'Systolic', 'mmHg'], ['dia', 'Diastolic', 'mmHg'], ['pulse', 'Pulse', 'bpm']] },
  dental: { name: 'Dental check-up', short: 'Dental', emoji: '🦷', every: 6, why: 'Clean and check every 6 months.' },
  eye: { name: 'Eye check-up', short: 'Eyes', emoji: '👁️', every: 12, why: 'Once a year, more often with long screen hours.' },
  fullbody: { name: 'Full body check-up', short: 'Full body', emoji: '🩺', every: 12, why: 'Yearly with a doctor: ECG, urine, a full blood panel.' },
};

/** Healthy ranges for common blood markers (adult male). [low, high]; null = no bound. */
export const RANGES = {
  'HbA1c': [null, 5.7], 'Fasting glucose': [70, 100], 'LDL': [null, 100], 'HDL': [40, null], 'Triglycerides': [null, 150], 'Total cholesterol': [null, 200],
  'Vitamin D': [30, 100], 'Vitamin B12': [200, 900], 'TSH': [0.4, 4.5], 'SGPT (ALT)': [null, 40], 'Creatinine': [0.7, 1.3], 'Haemoglobin': [13.5, 17.5],
};
export const inRange = (name, v) => { const r = RANGES[name]; if (!r) return null; return !((r[0] != null && v < r[0]) || (r[1] != null && v > r[1])); };

const FIRST = { inbody: 3, bp: 7, blood: 14, dental: 30, eye: 45, fullbody: 60 };
const addMonths = (k, m) => { const d = parse(k); d.setMonth(d.getMonth() + m); return key(d); };

/** Dates each check-up was done, newest last. */
export function doneDates(S, type) {
  if (type === 'inbody') return [...new Set((S.scans || []).map((x) => x.date))].sort();
  if (type === 'blood') return [...new Set((S.blood || []).map((x) => x.date))].sort();
  return [...new Set((S.records || []).filter((r) => r.type === type).map((r) => r.date))].sort();
}

/** The plan: every type with its interval, last date, next due date and status. */
export function checkupPlan(S, today) {
  const saved = S.profile.prefs?.checkups || {};
  return Object.entries(CHECKUPS).map(([type, c]) => {
    const p = saved[type] || {};
    const every = p.every ?? c.every;
    const done = doneDates(S, type), last = done[done.length - 1] || null;
    // first-timers are spread out over the coming weeks so they don't all land on one day
    const next = p.next && (!last || p.next > last) ? p.next : last ? addMonths(last, every) : key(addDays(parse(today), FIRST[type] ?? 7));
    const days = Math.round((parse(next) - parse(today)) / 864e5);
    const status = days < 0 ? 'overdue' : days <= 14 ? 'soon' : 'ok';
    const first = !last;
    return { type, ...c, every, last, next, days, status, first, count: done.length, off: p.off };
  }).filter((x) => !x.off).sort((a, b) => a.next.localeCompare(b.next));
}
export const dueLabel = (x) => (x.first && x.days > 0 ? `First one in ${x.days <= 31 ? `${x.days} days` : `${Math.round(x.days / 30)} months`}` : x.days < 0 ? `${-x.days} day${x.days === -1 ? '' : 's'} overdue` : x.days === 0 ? 'Due today'
  : x.days <= 31 ? `In ${x.days} days` : `In ${Math.round(x.days / 30)} months`);
export const nextFrom = (k) => key(addDays(parse(k), 0));
