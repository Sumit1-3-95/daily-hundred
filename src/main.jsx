import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { applyTheme } from './lib/theme.js';

applyTheme();
// an invite link (/?invite=CODE) is remembered until the person has an account, then they're paired
try {
  const inv = new URLSearchParams(window.location.search).get('invite');
  if (inv) { localStorage.setItem('dh.invite', inv.trim().toUpperCase()); window.history.replaceState(null, '', '/'); }
} catch { /* private mode */ }

createRoot(document.getElementById('root')).render(<App />);
