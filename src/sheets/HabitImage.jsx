// Change a habit's picture: pick a painting, or use your own photo.
import { useState } from 'react';
import { useStore } from '../store.jsx';
import PhotoField from '../components/PhotoField.jsx';
import { habitArt } from '../lib/art.js';
import { taskName } from '../lib/calc.js';

const PAINTINGS = ['water', 'protein', 'workout', 'read', 'steps', 'sleep', 'jobs', 'meditate', 'plant', 'routine', 'write', 'laundry',
  'supplements', 'todo', 'closeday', 'weight', 'eaten', 'burned'].map((n) => `/art/${n}.svg`);

export default function HabitImage({ id }) {
  const { S, A, close, toast } = useStore();
  const task = S.tasks.find((t) => t.id === id);
  const [photo, setPhoto] = useState(null);
  if (!task) return <h2>Habit not found</h2>;
  const cur = habitArt(task);
  const set = async (url) => { await A.saveTask({ id, image_url: url }); toast('Picture updated'); close(); };
  return (
    <>
      <h2>{taskName(task, S.targets)}</h2>
      <p className="hint">Pick a painting for this habit, or use a photo of your own.</p>
      <div className="img-grid">{PAINTINGS.map((u) => (
        <button key={u} className={u === cur ? 'on' : ''} onClick={() => set(u)} aria-label={u.split('/').pop()}><img src={u} alt="" /></button>
      ))}</div>
      <div className="img-own">
        <PhotoField value={photo} onChange={(u) => { setPhoto(u); if (u) set(u); }} icon="check" kind="habit" />
        <div><b>Your own photo</b><span className="sub">Opens your camera or photos</span></div>
      </div>
      {task.image_url && <button className="btn ghost" onClick={() => set(null)}>Back to the default painting</button>}
    </>
  );
}
