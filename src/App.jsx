import { useEffect, useState } from 'react';
import { configured, supabase } from './lib/supabase.js';
import { StoreProvider, useStore } from './store.jsx';
import { Login, NotConfigured } from './screens/Auth.jsx';
import Home from './screens/Home.jsx';
import Health from './screens/Health.jsx';
import Todos from './screens/Todos.jsx';
import Together from './screens/Together.jsx';
import WorkoutTab from './screens/Workout.jsx';
import Lists from './screens/Lists.jsx';
import { SHEETS } from './sheets/index.jsx';
import { weightTrend } from './sheets/WeightPage.jsx';
import { Sheet, Toast } from './components/ui.jsx';
import { isDemo } from './lib/demo.js';
import { NEXT, getTheme, setTheme } from './lib/theme.js';
import Onboarding, { needsOnboarding } from './screens/Onboarding.jsx';

const TABS = [
  ['home', 'Today', <><path d="M4 18c3-6 6-9 8-9s5 3 8 9" /><circle cx="15.5" cy="7" r="2.2" /></>],
  ['together', 'Together', <><circle cx="9" cy="9" r="3" /><circle cx="16" cy="10" r="2.5" /><path d="M3.5 19c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5M14 15.2c.6-.3 1.3-.5 2-.5 2 0 3.7 1.3 4.3 4.3" /></>],
  ['workout', 'Workout', <><path d="M6.5 8v8M17.5 8v8M3.5 10.5v3M20.5 10.5v3M6.5 12h11" /></>],
  ['health', 'Health', <path d="M3 12h4l2-5 4 10 2-5h6" />],
];
const NUDGE_SHEET = { sleep: 'sleep', weight: 'weight', water: 'water', routine: 'routine', close: 'closeDay' };

/** Latest weight with its 7-day change: green going down, amber flat, red going up. Opens the weight page. */
function WeightChip() {
  const { S, open } = useStore();
  const tr = weightTrend(S, 7);
  return (
    <button className={`wchip ${tr?.status || 'flat'}`} onClick={() => open('weightPage')} aria-label="Weight details">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M8.5 9.5a5 5 0 0 1 7 0M12 12.2l1.6-2.4" /></svg>
      <b>{tr ? tr.now.toFixed(1) : '—'}<small>kg</small></b>
      {tr?.delta != null && Math.abs(tr.delta) >= 0.05 && <span>{tr.delta > 0 ? '▲' : '▼'}{Math.abs(tr.delta).toFixed(1)}</span>}
    </button>
  );
}

/** Light, dark, or follow the phone. */
function ThemeButton() {
  const [t, setT] = useState(getTheme());
  const label = { auto: 'Theme: follows your phone', light: 'Theme: light', dark: 'Theme: dark' }[t];
  return (
    <button className="theme-btn" onClick={() => { const n = NEXT[t]; setTheme(n); setT(n); }} aria-label={label} title={label}>
      {t === 'dark' ? <svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
        : t === 'light' ? <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        : <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></svg>}
    </button>
  );
}

function Shell() {
  const { S, A, status, sheet, open, track } = useStore();
  const [tab, setTab] = useState(() => { try { const v = localStorage.getItem('dh.tab'); return ['home', 'together', 'workout', 'health'].includes(v) ? v : 'home'; } catch { return 'home'; } });
  const go = (t) => { setTab(t); try { localStorage.setItem('dh.tab', t); } catch { /* ignore */ } window.scrollTo(0, 0); };

  // Typing: hide the bottom bar and bring the field above the keyboard.
  useEffect(() => {
    const isField = (el) => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(el.type)) || el.tagName === 'SELECT');
    let tm;
    const onIn = (e) => {
      if (!isField(e.target)) return;
      document.documentElement.classList.add('kb-open');
      clearTimeout(tm);
      tm = setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320);   // after the keyboard has slid up
    };
    const onOut = () => setTimeout(() => { if (!isField(document.activeElement)) document.documentElement.classList.remove('kb-open'); }, 80);
    document.addEventListener('focusin', onIn); document.addEventListener('focusout', onOut);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); clearTimeout(tm); };
  }, []);

  // invited by link: pair as soon as the account is ready
  useEffect(() => {
    if (status !== 'ready' || !S?.couple) return;
    let code = null;
    try { code = localStorage.getItem('dh.invite'); } catch { /* ignore */ }
    if (!code) return;
    try { localStorage.removeItem('dh.invite'); } catch { /* ignore */ }
    if (!S.partner) A.pair(code).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, S?.couple]);

  // a tapped push notification opens /?nudge=<kind>
  useEffect(() => {
    if (status !== 'ready') return;
    const p = new URLSearchParams(window.location.search).get('nudge');
    if (p && NUDGE_SHEET[p]) { go('home'); open(NUDGE_SHEET[p]); track('nudge_opened', { kind: p }); }
    if (p) window.history.replaceState(null, '', '/');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (status === 'loading') return <div className="spinner">Loading your data…</div>;
  if (status !== 'ready') return <div className="center"><div className="auth"><h1>Something went wrong</h1><p className="err">{status}</p>
    <button className="btn" onClick={() => window.location.reload()}>Try again</button></div></div>;

  if (needsOnboarding(S) || sheet?.name === 'onboarding') return <><div className="bgart" aria-hidden="true" /><Onboarding /><Toast /></>;

  const hello = S.profile.name ? `Hi ${S.profile.name.split(' ')[0].replace(/^./, (c) => c.toUpperCase())}` : 'Hi';
  const title = { home: hello, together: S.partner ? `${(S.profile.name || 'You').split(' ')[0].replace(/^./, (c) => c.toUpperCase())} & ${S.partner.name}` : 'Together', workout: 'Workout', health: 'Health', todo: 'To-do', lists: 'Lists' }[tab];
  const Body = { home: Home, together: Together, workout: WorkoutTab, health: Health, todo: Todos, lists: Lists }[tab];
  const unseen = (S.cheers || []).filter((c) => S.partner && c.from_id === S.partner.id && !c.seen_at).length;
  const SheetBody = sheet && SHEETS[sheet.name];
  return (
    <>
      <div className="bgart" aria-hidden="true" />
      <div className="app">
        <header className="top">
          <h1>{title}</h1>
          <div className="top-r">
            {isDemo({ user: { email: S.email } }) && <span className="demo-chip">Demo</span>}
            {tab === 'home' && <WeightChip />}
            <ThemeButton />
            <button className="avatar" onClick={() => open('settings')} aria-label="Settings">{S.profile.avatar_url ? <img src={S.profile.avatar_url} alt="" /> : (S.profile.name || 'S')[0].toUpperCase()}</button>
          </div>
        </header>
        <main><Body goTab={go} /></main>
      </div>
      <nav className="tabs" aria-label="Main"><div className="tabs-in">
        {TABS.map(([id, l, icon]) => (
          <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <svg viewBox="0 0 24 24">{icon}</svg>{l}{id === 'together' && unseen > 0 && <span className="tab-dot">{unseen}</span>}</button>
        ))}
      </div></nav>
      {SheetBody && <Sheet><SheetBody {...sheet.props} /></Sheet>}
      <Toast />
    </>
  );
}

/** The demo account fills itself with 30 days of data on first sign-in, and refreshes when stale. */
function DemoPrep({ onReady }) {
  const [msg, setMsg] = useState('Setting up the demo…');
  useEffect(() => {
    (async () => {
      const { data: fresh, error } = await supabase.rpc('seed_demo');
      if (error) { setMsg(`Demo data not ready (${error.message}). Opening anyway…`); setTimeout(onReady, 1500); return; }
      // the demo partner (Meera) is rebuilt with the data; also if she's missing
      const { data: p } = await supabase.rpc('partner_info');
      if (fresh || !p?.length) await supabase.rpc('seed_demo_partner');
      if (fresh) await supabase.rpc('seed_demo_extra');   // strength sets + check-ups (migration 0015)
      onReady();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="spinner">{msg}</div>;
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [demoReady, setDemoReady] = useState(null);

  useEffect(() => {
    if (!configured) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured) return <NotConfigured />;
  if (session === undefined) return <div className="spinner">Loading…</div>;
  if (!session) return <Login />;
  if (isDemo(session) && demoReady !== session.user.id) return <DemoPrep session={session} onReady={() => setDemoReady(session.user.id)} />;
  return (
    <StoreProvider session={session}>
      <Shell />
    </StoreProvider>
  );
}
