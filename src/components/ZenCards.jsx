// Daily Zen: one card a day, today first. Swipe left for yesterday and the days before.
import { useState } from 'react';
import { zenFor } from '../lib/zen.js';
import { addDays, parse } from '../lib/dates.js';

const DAYS = 14;
const label = (d, i) => (i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }));

export default function ZenCards({ today }) {
  const [at, setAt] = useState(0);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(parse(today), -i));
  const onScroll = (e) => { const el = e.currentTarget; const w = el.firstChild?.getBoundingClientRect().width || 1; setAt(Math.round(el.scrollLeft / (w + 12))); };
  return (
    <section className="zen" aria-label="Daily Zen">
      <div className="zen-h"><h3>Daily Zen</h3><span className="sub">{at === 0 ? 'swipe for earlier days ›' : label(days[at], at)}</span></div>
      <div className="zen-row" onScroll={onScroll}>
        {days.map((d, i) => {
          const z = zenFor(d);
          return (
            <article key={i} className={`zen-c${i === 0 ? ' today' : ''}`}>
              <div className="zen-art" style={{ backgroundImage: `url(${z.art})` }}>
                <span className="zen-date">{label(d, i)}</span>
                <span className="zen-kind">{z.kind}</span>
              </div>
              <div className="zen-b">
                <h4>{z.title}</h4>
                <span className="zen-jp">{z.jp}</span>
                <p>{z.body}</p>
                {z.try && <div className="zen-try"><span>Try today</span>{z.try}</div>}
                {z.link && <a className="zen-link" href={z.link} target="_blank" rel="noreferrer">Read more ↗</a>}
              </div>
            </article>
          );
        })}
      </div>
      <div className="zen-dots" aria-hidden="true">{days.slice(0, 7).map((_, i) => <i key={i} className={Math.min(at, 6) === i ? 'on' : ''} />)}</div>
    </section>
  );
}
