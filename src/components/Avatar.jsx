// A round photo, or the first letter of the name on a soft colour.
export default function Avatar({ url, name = '', size = 40, color = 'var(--r1)', className = '' }) {
  return (
    <span className={`avt ${className}`} style={{ width: size, height: size, '--avc': color, fontSize: size * 0.42 }}>
      {url ? <img src={url} alt="" /> : <b>{(name || '?').trim()[0]?.toUpperCase()}</b>}
    </span>
  );
}
/** Your first name, capitalised. */
export const firstName = (n) => (n || '').trim().split(' ')[0].replace(/^./, (c) => c.toUpperCase()) || 'You';
