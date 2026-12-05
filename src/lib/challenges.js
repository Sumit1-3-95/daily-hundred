// Ready-made 7-day challenges. Each is a collectible badge you win by doing it 7 days in a row.
// `habit` is how it's tracked: an existing habit if you have one (match), else a new one is created.
export const LIBRARY = [
  { id: 'water', title: 'Drink 3 L water', emoji: '💧', colors: ['#7FC4F5', '#2F74C8'], shape: 'drop', why: 'Steady energy, fewer cravings.', match: (t) => t.auto_key === 'water', habit: { type: 'auto', auto_key: 'water', name: 'Drink water' } },
  { id: 'steps', title: '10,000 steps', emoji: '👣', colors: ['#8FD9B6', '#2FA584'], shape: 'hex', why: 'The easiest fat-loss lever there is.', match: (t) => t.auto_key === 'steps', habit: { type: 'auto', auto_key: 'steps', name: '10,000 steps' } },
  { id: 'read', title: 'Read 20 pages', emoji: '📖', colors: ['#B9A6FF', '#6B4FE0'], shape: 'shield', why: 'A book every two weeks.', match: (t) => t.type === 'number' && /read|page|book/i.test(t.name), habit: { type: 'number', target: 20, unit: 'pages', name: 'Read 20 pages' } },
  { id: 'sleep', title: 'Sleep 7.5 hours', emoji: '🌙', colors: ['#9FB0F5', '#3B4BB8'], shape: 'circle', why: 'Recovery, mood and appetite all improve.', match: (t) => t.auto_key === 'sleep', habit: { type: 'auto', auto_key: 'sleep', name: 'Sleep target' } },
  { id: 'nosugar', title: 'No added sugar', emoji: '🍬', colors: ['#FFB3C1', '#E0567A'], shape: 'star', why: 'Resets your sweet tooth in a week.', match: (t) => /sugar/i.test(t.name), habit: { type: 'check', name: 'No added sugar' } },
  { id: 'meditate', title: 'Meditate 10 min', emoji: '🧘', colors: ['#FFD59E', '#E0922B'], shape: 'circle', why: 'Ten quiet minutes, calmer days.', match: (t) => /meditat/i.test(t.name), habit: { type: 'check', name: 'Meditate 10 min', image_url: '/art/meditate.svg' } },
  { id: 'nophone', title: 'No phone first hour', emoji: '📵', colors: ['#C3C8D4', '#5E6478'], shape: 'hex', why: 'Own your morning before the feed does.', match: (t) => /phone/i.test(t.name), habit: { type: 'check', name: 'No phone first hour', image_url: '/art/routine.svg' } },
  { id: 'move', title: 'Move 30 minutes', emoji: '🔥', colors: ['#FFB38A', '#E0604E'], shape: 'shield', why: 'Any movement counts: gym, walk, sport.', match: (t) => t.auto_key === 'workout', habit: { type: 'auto', auto_key: 'workout', name: 'Workout' } },
  { id: 'bed11', title: 'In bed by 11 pm', emoji: '🛏️', colors: ['#A9C0E6', '#4A6FA5'], shape: 'star', why: 'Early nights make early wins.', match: (t) => /bed|11/i.test(t.name) && t.type === 'check', habit: { type: 'check', name: 'In bed by 11 pm', image_url: '/art/sleep.svg' } },
  { id: 'journal', title: 'Journal 3 lines', emoji: '✍️', colors: ['#D7C2A0', '#9A6E3A'], shape: 'drop', why: 'Three lines a night; clearer head.', match: (t) => /journal|write/i.test(t.name), habit: { type: 'check', name: 'Journal 3 lines', image_url: '/art/write.svg' } },
];
export const byTitle = (title = '') => LIBRARY.find((c) => c.title.toLowerCase() === title.toLowerCase());
