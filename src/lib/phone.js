// Phone sign-in without SMS: the phone number is the username, the 6-digit PIN is the password.
// Supabase stores it as <digits>@phone.daily100.app.
export const PHONE_DOMAIN = 'phone.daily100.app';
/** "98765 43210" → "919876543210" (adds India's 91 to 10-digit numbers). null if it doesn't look like a phone. */
export function normPhone(v = '') {
  const d = String(v).replace(/\D/g, '');
  if (d.length === 10) return `91${d}`;
  if (d.length >= 11 && d.length <= 15) return d;
  return null;
}
export const phoneEmail = (v) => { const p = normPhone(v); return p ? `${p}@${PHONE_DOMAIN}` : null; };
/** What to show for an account: the phone for phone accounts, else the email. */
export function loginLabel(email = '') {
  const m = email.match(/^(\d+)@phone\.daily100\.app$/i);
  if (!m) return email;
  const d = m[1];
  return d.startsWith('91') && d.length === 12 ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`;
}
