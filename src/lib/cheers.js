// High-fives and nudges you can send your partner. Each has its own little picture (public/cheer).
export const CHEERS = [
  { id: 'highfive', group: 'cheer', label: 'High-five', text: 'High-five! Great day ✋' },
  { id: 'fire', group: 'cheer', label: 'On fire', text: "You're on fire this week!" },
  { id: 'proud', group: 'cheer', label: 'Proud of you', text: 'So proud of you' },
  { id: 'trophy', group: 'cheer', label: 'Champion', text: 'Champion move today 🏆' },
  { id: 'strong', group: 'cheer', label: 'Strong', text: 'Look at you getting stronger' },
  { id: 'star', group: 'cheer', label: 'Star', text: "You're a star today" },
  { id: 'nudge', group: 'nudge', label: 'Your move', text: "Your move. Don't break the streak!" },
  { id: 'rocket', group: 'nudge', label: "Let's go", text: "Let's go! Finish strong today" },
  { id: 'water', group: 'nudge', label: 'Water break', text: 'Water break! Drink up 💧' },
  { id: 'walk', group: 'nudge', label: 'Walk?', text: 'Evening walk together?' },
  { id: 'read', group: 'nudge', label: 'Read tonight', text: 'Reading together tonight?' },
  { id: 'sleep', group: 'nudge', label: 'Early night', text: 'Early night tonight? 🌙' },
];
const LEGACY = { clap: 'highfive', heart: 'proud' };
/** The cheer for a stored kind (old rows used 'clap' / 'nudge' / 'heart'). */
export const cheerOf = (kind) => CHEERS.find((c) => c.id === (LEGACY[kind] || kind)) || CHEERS[0];
export const cheerArt = (kind) => `/cheer/${cheerOf(kind).id}.svg`;
