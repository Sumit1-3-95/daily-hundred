// Supplements: tick off yours for today, star the ones you take, and read what each one does.
import { useState } from 'react';
import { useStore } from '../store.jsx';
import { SUPPS, mySupps, suppOf, takenOn } from '../lib/supplements.js';

function Row({ x, fav, took, onFav, onTake }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`sp-row${open ? ' open' : ''}`}>
      <div className="sp-h">
        <span className="sp-e" style={{ '--c': x.color }}>{x.emoji}</span>
        <button className="sp-b" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <b>{x.name}</b><small>{x.when || 'your own'}</small>
        </button>
        <button className={`sp-star${fav ? ' on' : ''}`} onClick={onFav} aria-label={fav ? `Remove ${x.name} from my supplements` : `Add ${x.name} to my supplements`}>{fav ? '★' : '☆'}</button>
        <button className="sp-more" onClick={() => setOpen((o) => !o)} aria-label="What it does">{open ? '−' : 'i'}</button>
      </div>
      {open && <div className="sp-info">
        {x.what && <p><span>What it does</span>{x.what}</p>}
        {x.when && <p><span>When to take it</span>{x.when}</p>}
        {x.tip && <p><span>Good to know</span>{x.tip}</p>}
        <button className={`btn sm${took ? ' ghost' : ''}`} onClick={onTake}>{took ? '✓ Taken today · undo' : 'Took it today'}</button>
      </div>}
    </div>
  );
}

export default function Supps() {
  const { S, A, today } = useStore();
  const favIds = S.profile.prefs?.supps || [];
  const mine = mySupps(S);
  const took = takenOn(S, today);
  const [q, setQ] = useState('');
  const n = mine.filter((x) => took.includes(x.id)).length;
  const setFavs = (ids) => A.savePrefs({ supps: ids });
  const fav = (id) => setFavs(favIds.includes(id) ? favIds.filter((x) => x !== id) : [...favIds, id]);
  const custom = favIds.filter((id) => id.startsWith('c:')).map(suppOf);
  const all = [...SUPPS, ...custom].filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  const add = () => { const nm = q.trim(); if (!nm) return; setFavs([...favIds, `c:${nm}`]); setQ(''); };
  return (
    <div className="supps">
      <h2>Supplements</h2>
      {mine.length ? <>
        <div className="sp-top"><b>Today</b><span>{n === mine.length ? 'All taken ✓' : `${n} of ${mine.length} taken`}</span></div>
        <div className="sp-today">{mine.map((x) => {
          const on = took.includes(x.id);
          return (
            <button key={x.id} className={`sp-t${on ? ' on' : ''}`} onClick={() => A.toggleSupp(today, x.id)} aria-pressed={on}>
              <span className="sp-e" style={{ '--c': x.color }}>{on ? '✓' : x.emoji}</span><b>{x.name}</b><small>{x.when?.split(',')[0] || ''}</small>
            </button>
          );
        })}</div>
        <p className="hint">Tap to mark as taken. When they're all in, your Supplements habit is done.</p>
      </> : <p className="hint">Star the supplements you take. They'll show up here and on Today as one-tap buttons.</p>}

      <div className="sp-top"><b>All supplements</b><span>tap one to read about it</span></div>
      <div className="sp-search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or add your own" aria-label="Search supplements" />
        {q.trim() && !all.some((x) => x.name.toLowerCase() === q.trim().toLowerCase()) && <button className="btn sm" onClick={add}>+ Add</button>}
      </div>
      <div className="sp-list">{[...all].sort((a, b) => favIds.includes(b.id) - favIds.includes(a.id)).map((x) => (
        <Row key={x.id} x={x} fav={favIds.includes(x.id)} took={took.includes(x.id)} onFav={() => fav(x.id)} onTake={() => A.toggleSupp(today, x.id)} />
      ))}</div>
      <p className="hint">General information, not medical advice. Check doses and combinations with your doctor.</p>
    </div>
  );
}
