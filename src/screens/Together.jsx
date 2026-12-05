// Together: habits with your partner. A friendly race, habits you fill as a team, and cheers.
// Your partner only ever sees the habits you choose to share, as done / not done with a short line.
import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Icon } from '../components/Icons.jsx';
import { habitArt } from '../lib/art.js';
import { taskName } from '../lib/calc.js';
import { race, teamWeek } from '../lib/couple.js';
import { DOW, parse } from '../lib/dates.js';
import { CHEERS, cheerArt } from '../lib/cheers.js';
import Avatar, { firstName } from '../components/Avatar.jsx';

/** The picture flies up from the button you tapped: your cheer is on its way. */
export function flyCheer(el, kind) {
  if (!el?.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 5; i++) {
    const img = document.createElement('img');
    img.src = cheerArt(kind); img.className = 'cheer-fly';
    img.style.left = `${r.left + r.width / 2 - 22}px`; img.style.top = `${r.top + r.height / 2 - 22}px`;
    document.body.appendChild(img);
    const dx = (Math.random() - 0.5) * 160, rot = (Math.random() - 0.5) * 60;
    img.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: `translate(${dx}px,-${220 + i * 40}px) scale(${1.1 + Math.random() * 0.5}) rotate(${rot}deg)`, opacity: 0 }],
      { duration: 900 + i * 120, delay: i * 70, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = () => img.remove();
  }
}

/** An ink enso: the day's progress drawn as a brush circle. */
export function Enso({ v = 0, size = 86, label, sub, color = 'var(--r1)', crown }) {
  const R = 38, C = 2 * Math.PI * R;
  return (
    <div className="enso" style={{ width: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <circle cx="50" cy="50" r={R} className="en-trk" />
        {v > 0.001 && <circle cx="50" cy="50" r={R} className="en-arc" stroke={color} strokeDasharray={`${Math.min(1, v) * C * 0.96} ${C}`} transform="rotate(-80 50 50)" />}
      </svg>
      <span className="en-c"><b>{label}</b>{sub && <small>{sub}</small>}</span>
      {crown && <span className="en-crown" title="Finished first today">👑</span>}
    </div>
  );
}

function Invite() {
  const { A, S } = useStore();
  const [code, setCode] = useState(null);
  const [theirs, setTheirs] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { A.inviteCode().then(setCode).catch(() => {}); }, []);
  const share = () => {
    const text = `Let's build habits together on Daily 100. Open ${window.location.origin}, sign up with your phone, then enter my code: ${code}`;
    if (navigator.share) navigator.share({ text }).catch(() => {}); else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };
  return (
    <>
      <section className="card tg-intro">
        <img src="/art/zen-hero.svg" alt="" className="tg-intro-art" />
        <h2>Better together</h2>
        <p>Habits stick when someone is in it with you. Pair with your partner to race each other, fill shared goals, and send a high-five on the hard days.</p>
      </section>
      <section className="card">
        <h3>Your invite code</h3>
        <div className="code-big">{code || '······'}</div>
        <button className="btn" onClick={share} disabled={!code}>Share with {S.profile.name ? 'your partner' : 'partner'}</button>
      </section>
      <section className="card">
        <h3>Got a code?</h3>
        <form className="code-in" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await A.pair(theirs); } catch { /* toast shown */ } setBusy(false); }}>
          <input value={theirs} onChange={(e) => setTheirs(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" aria-label="Partner's code" autoCapitalize="characters" />
          <button className="btn" disabled={busy || theirs.trim().length < 6}>Pair</button>
        </form>
        <p className="hint">You choose which habits your partner can see. Weight, food, sleep and to-dos are never shared.</p>
      </section>
    </>
  );
}

function Player({ url, name, v, label, color, crown, lead }) {
  return (
    <div className={`player${lead ? ' lead' : ''}`}>
      <div className="pl-ring">
        <Enso v={v} size={96} label="" color={color} crown={crown} />
        <Avatar url={url} name={name} size={64} color={color} className="pl-av" />
      </div>
      <b className="pl-n">{name}</b>
      <span className="pl-s">{label}</span>
    </div>
  );
}

function Race() {
  const { S, today } = useStore();
  const r = race(S, today), P = S.partner;
  const me = firstName(S.profile.name);
  const lead = r.week.me === r.week.them ? 'Neck and neck this week' : r.week.me > r.week.them ? `${me} leads by ${r.week.me - r.week.them}` : `${P.name} leads by ${r.week.them - r.week.me}`;
  const max = Math.max(1, ...r.me.map((x) => x || 0), ...r.them.map((x) => x || 0));
  return (
    <section className="card race">
      <div className="race-top">
        <Player url={S.profile.avatar_url} name={me} v={r.mineToday.score} label={`${r.mineToday.done}/${r.mineToday.total} today`} color="var(--r1)" crown={r.first === 'me'} lead={r.mineToday.score > r.theirsToday.score} />
        <div className="race-vs"><span>today</span><b>vs</b>{r.first ? <small>{r.first === 'me' ? me : P.name} finished first</small> : <small>first to 100% wins the day</small>}</div>
        <Player url={P.avatar_url} name={P.name} v={r.theirsToday.score} label={`${r.theirsToday.done}/${r.theirsToday.total} today`} color="var(--r2)" crown={r.first === 'them'} lead={r.theirsToday.score > r.mineToday.score} />
      </div>
      <div className="race-week">
        <div className="rw-h"><b>{lead}</b><span>this week: {me} {r.week.me} · {P.name} {r.week.them}</span></div>
        <div className="rw-bars">{r.ks.map((k, i) => (
          <div key={k} className={`rw-d${k === today ? ' today' : ''}`}>
            <span className="rw-pair"><i className="me" style={{ height: `${((r.me[i] || 0) / max) * 100}%` }} /><i className="them" style={{ height: `${((r.them[i] || 0) / max) * 100}%` }} /></span>
            <small>{DOW[parse(k).getDay()][0]}</small>
          </div>
        ))}</div>
        <div className="rw-key"><span><i className="me" />{me}</span><span><i className="them" />{P.name}</span>{r.bothRun > 0 && <span className="both">🔥 {r.bothRun} perfect day{r.bothRun > 1 ? 's' : ''} together</span>}</div>
      </div>
    </section>
  );
}

function Cheers() {
  const { S, A } = useStore();
  const [grp, setGrp] = useState('cheer');
  const P = S.partner;
  useEffect(() => { const t = setTimeout(() => A.seeCheers(), 2500); return () => clearTimeout(t); }, []);
  const send = (e, c) => { flyCheer(e.currentTarget, c.id); A.sendCheer(c.id, c.text); };
  return (
    <section className="card cheers sm">
      <div className="row-h"><h3>Cheer {P.name}</h3>
        <div className="ch-tabs" role="group">{[['cheer', 'High-fives'], ['nudge', 'Nudges']].map(([k, l]) => <button key={k} aria-pressed={grp === k} onClick={() => setGrp(k)}>{l}</button>)}</div></div>
      <div className="ch-row">{CHEERS.filter((c) => c.group === grp).map((c) => (
        <button key={c.id} className="ch-c" onClick={(e) => send(e, c)} title={c.text}><img src={cheerArt(c.id)} alt="" /><span>{c.label}</span></button>
      ))}</div>
    </section>
  );
}

function TeamCard({ team }) {
  const { S, today, open } = useStore();
  const w = teamWeek(S, team, today), P = S.partner;
  const p = Math.min(1, w.pot / w.target);
  return (
    <div className="team">
      <div className="team-art" style={{ backgroundImage: `url(${team.art || '/art/plant.svg'})` }}>
        <span className="team-pot"><b>{w.pot}</b>/{w.target}</span>
      </div>
      <div className="team-b">
        <div className="team-t">{team.title}</div>
        <div className="team-bar"><i style={{ width: `${p * 100}%` }} /></div>
        <div className="team-days">{w.days.map((d) => (
          <span key={d.k} className={`td${d.me && d.them ? ' both' : ''}${d.future ? ' fut' : ''}`}>
            <i className={d.me ? 'me on' : 'me'} /><i className={d.them ? 'them on' : 'them'} /><small>{DOW[parse(d.k).getDay()][0]}</small>
          </span>
        ))}</div>
        <div className="team-s">{p >= 1 ? '🎉 Weekly goal reached together!' : `${w.target - w.pot} to go this week`}{w.both > 0 ? ` · ${w.both} day${w.both > 1 ? 's' : ''} you both did it` : ''}</div>
        {!w.mine && <button className="btn sm" onClick={() => open('teamJoin', { id: team.id })}>Join with one of my habits</button>}
        {w.mine && !w.partnerLinked && <span className="hint">Waiting for {P.name} to link a habit</span>}
      </div>
    </div>
  );
}

function PartnerToday() {
  const { S, today, A } = useStore();
  const rows = (S.pDays?.[today] || []).slice().sort((a, b) => (b.credit >= 0.999) - (a.credit >= 0.999) || b.credit - a.credit);
  const P = S.partner;
  const done = rows.filter((r) => r.credit >= 0.999).length;
  const p = rows.length ? rows.reduce((a, r) => a + Math.min(1, r.credit), 0) / rows.length : 0;
  const R = 22, C = 2 * Math.PI * R;
  const left = rows.filter((r) => r.credit < 0.999);
  return (
    <section className="card ptoday2">
      <div className="pd-h">
        <span className="pd-ring">
          <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r={R} className="tk" /><circle cx="26" cy="26" r={R} className="ar" strokeDasharray={`${p * C} ${C}`} transform="rotate(-90 26 26)" /></svg>
          <Avatar url={P.avatar_url} name={P.name} size={36} color="var(--r2)" />
        </span>
        <span className="pd-t"><b>{P.name}'s day</b><small>{rows.length ? (done === rows.length ? 'All done today 🎉' : `${done} of ${rows.length} done · ${Math.round(p * 100)}%`) : 'Nothing shared yet today'}</small></span>
        {left.length > 0 && <button className="pd-nudge" onClick={(e) => { flyCheer(e.currentTarget, 'nudge'); A.sendCheer('nudge', `Your move! ${left[0].name} is waiting`); }}>Nudge</button>}
      </div>
      {rows.length > 0 && <div className="pd-list">{rows.map((r) => {
        const ok = r.credit >= 0.999;
        return (
          <div key={r.task_id} className={`pd-r${ok ? ' done' : ''}`}>
            <img src={r.art || '/art/plant.svg'} alt="" />
            <span className="pd-b"><b>{r.name}</b><i><em style={{ width: `${Math.max(ok ? 1 : 0.03, Math.min(1, r.credit)) * 100}%` }} /></i></span>
            <span className="pd-s">{ok ? <Icon name="check" size={14} /> : r.line || `${Math.round(r.credit * 100)}%`}</span>
          </div>
        );
      })}</div>}
    </section>
  );
}

export default function Together() {
  const { S, open, A } = useStore();
  useEffect(() => { A.refreshCouple().catch(() => {}); }, []);
  if (S.couple === false) return <section className="card"><h3>Couples mode is almost ready</h3><p className="hint">Run supabase/migrations/0014_couples.sql in Supabase to switch it on.</p></section>;
  if (!S.partner) return <Invite />;
  return (
    <>
      <Race />
      <Cheers />
      <section className="card teams">
        <div className="row-h"><h3>Together habits</h3><button className="link" onClick={() => open('teamNew')}>+ New</button></div>
        <p className="tg-rule">One weekly goal you fill as a team. If one of you has an off day, the other carries it.</p>
        {(S.teams || []).length ? S.teams.map((t) => <TeamCard key={t.id} team={t} />)
          : <button className="team-empty" onClick={() => open('teamNew')}><img src="/art/read.svg" alt="" /><span><b>Start your first together habit</b><small>e.g. Read together, 10 days a week between you</small></span></button>}
      </section>
      <PartnerToday />
      <button className="link tg-share" onClick={() => open('sharing')}><Icon name="target" size={14} /> What {S.partner.name} can see</button>
    </>
  );
}

/** New together habit: name it, set the weekly team goal, link one of your habits. */
export function TeamNew() {
  const { S, today, calc, A, close } = useStore();
  const [title, setTitle] = useState('Read together');
  const [target, setTarget] = useState(10);
  const [tid, setTid] = useState('');
  const habits = calc(today).scored.map((x) => x.task).filter((t) => !t.team_id);
  return (
    <>
      <h2>New together habit</h2>
      <div className="field"><label htmlFor="tn">Name</label><input id="tn" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="field"><span className="lb">Weekly team goal (days, both of you added up)</span>
        <div className="chips">{[7, 10, 12, 14].map((n) => <button key={n} type="button" className={`chip${target === n ? ' on' : ''}`} onClick={() => setTarget(n)}>{n}{n === 14 ? ' · every day, both' : ''}</button>)}</div></div>
      <div className="field"><span className="lb">Which of your habits counts?</span>
        <div className="pick-grid">{habits.map((t) => (
          <button key={t.id} className={`pick${tid === t.id ? ' on' : ''}`} onClick={() => setTid(t.id)}><img src={habitArt(t)} alt="" /><span>{taskName(t, S.targets)}</span></button>
        ))}
          <button className={`pick${tid === '' ? ' on' : ''}`} onClick={() => setTid('')}><img src="/art/plant.svg" alt="" /><span>New habit: {title}</span></button>
        </div></div>
      <button className="btn" disabled={!title.trim()} onClick={async () => { await A.createTeam({ title: title.trim(), weekly_target: target, task_id: tid || null }); close(); }}>Start together</button>
      <p className="hint">{S.partner?.name} links one of their habits from their Together tab.</p>
    </>
  );
}

export function TeamJoin({ id }) {
  const { S, today, calc, A, close } = useStore();
  const team = (S.teams || []).find((t) => t.id === id);
  const [tid, setTid] = useState('');
  if (!team) return <h2>Not found</h2>;
  const habits = calc(today).scored.map((x) => x.task).filter((t) => !t.team_id);
  return (
    <>
      <h2>Join “{team.title}”</h2>
      <p className="hint">Pick the habit of yours that counts towards it.</p>
      <div className="pick-grid">{habits.map((t) => (
        <button key={t.id} className={`pick${tid === t.id ? ' on' : ''}`} onClick={() => setTid(t.id)}><img src={habitArt(t)} alt="" /><span>{taskName(t, S.targets)}</span></button>
      ))}
        <button className={`pick${tid === '' ? ' on' : ''}`} onClick={() => setTid('')}><img src="/art/plant.svg" alt="" /><span>New habit: {team.title}</span></button>
      </div>
      <button className="btn" onClick={async () => { await A.joinTeam(team, tid || null); close(); }}>Join</button>
    </>
  );
}

/** Choose what your partner sees, habit by habit. */
export function SharingSheet() {
  const { S, A, today, calc, close } = useStore();
  const P = S.partner;
  const habits = calc(today).scored.map((x) => x.task);
  return (
    <>
      <h2>What {P?.name || 'your partner'} can see</h2>
      <p className="hint">Shared habits show as done or not, with a short progress line. Nothing else leaves your phone: no weight, food, sleep, workouts or to-dos.</p>
      <div className="share-list">{habits.map((t) => (
        <label key={t.id} className="share-row">
          <img src={habitArt(t)} alt="" />
          <span>{taskName(t, S.targets)}{t.team_id && <small>together habit</small>}</span>
          <input type="checkbox" checked={t.shared !== false} onChange={(e) => A.setShared(t.id, e.target.checked)} aria-label={`Share ${taskName(t, S.targets)}`} />
        </label>
      ))}</div>
      {P && <button className="btn ghost danger-t" onClick={async () => { await A.unpair(); close(); }}>Unpair from {P.name}</button>}
    </>
  );
}
