// Light / dark / follow the phone. Saved on this device.
const KEY = 'dh.theme';
export const getTheme = () => { try { return localStorage.getItem(KEY) || 'auto'; } catch { return 'auto'; } };
export function applyTheme(t = getTheme()) {
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#141631' : '#EEF0FB'));
}
export function setTheme(t) { try { localStorage.setItem(KEY, t); } catch { /* ignore */ } applyTheme(t); }
export const NEXT = { auto: 'light', light: 'dark', dark: 'auto' };
