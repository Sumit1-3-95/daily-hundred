// Common supplements with a short, plain note: what it does, when to take it, one tip.
// General information, not medical advice. Ask your doctor about doses and what suits you.
export const SUPPS = [
  { id: 'multi', name: 'Multivitamin', emoji: '🌈', color: '#F5A524', when: 'Morning, with breakfast',
    what: 'Fills small gaps in your diet: vitamins A, C, D, E, B and minerals in one tablet.', tip: 'Take it with food: some vitamins need fat to be absorbed. It backs up a good diet; it doesn\'t replace one.' },
  { id: 'vitd', name: 'Vitamin D3', emoji: '☀️', color: '#F0A11E', when: 'With your biggest meal',
    what: 'Bones, immunity and mood. Made by your skin in sunlight; many people who work indoors run low.', tip: 'Fat-soluble, so take it with a meal that has some fat. A blood test tells you if you need it.' },
  { id: 'b12', name: 'Vitamin B12', emoji: '⚡', color: '#E0567A', when: 'Morning',
    what: 'Nerves, energy and making red blood cells.', tip: 'Found mostly in animal foods, so vegetarians are often low. Morning is best; it can feel energising.' },
  { id: 'omega3', name: 'Omega-3 fish oil', emoji: '🐟', color: '#2F8FE0', when: 'With a meal',
    what: 'Heart, brain and joints. Can lower triglycerides.', tip: 'Taking it with food cuts the fishy burps. Check the label for EPA + DHA, not just "fish oil" mg.' },
  { id: 'magnesium', name: 'Magnesium', emoji: '🌙', color: '#6B4FE0', when: 'Evening, before bed',
    what: 'Muscles, nerves and sleep. Helps you relax and can ease cramps.', tip: 'Glycinate is gentle on the stomach; citrate can loosen it. Evening suits most people.' },
  { id: 'biotin', name: 'Biotin', emoji: '💇', color: '#C4407A', when: 'Morning, with food',
    what: 'A B vitamin for hair, skin and nails. Helps most if you are actually low.', tip: 'It can throw off some blood tests (thyroid, heart). Stop it 2 to 3 days before a blood test and tell the lab.' },
  { id: 'zinc', name: 'Zinc', emoji: '🛡️', color: '#5E6478', when: 'With a meal',
    what: 'Immunity, skin healing and hormones.', tip: 'On an empty stomach it can cause nausea. Keep it apart from iron and calcium.' },
  { id: 'iron', name: 'Iron', emoji: '🩸', color: '#D4533E', when: 'Morning, empty stomach',
    what: 'Carries oxygen in your blood. Low iron feels like tiredness and breathlessness.', tip: 'Take it with vitamin C (or orange juice). Keep tea, coffee and calcium 2 hours away.' },
  { id: 'calcium', name: 'Calcium', emoji: '🦴', color: '#8A90A0', when: 'With food, split doses',
    what: 'Bones and teeth, muscles and nerves.', tip: 'The body absorbs about 500 mg at a time, so split bigger doses. Keep it apart from iron.' },
  { id: 'creatine', name: 'Creatine', emoji: '💪', color: '#25A27F', when: 'Any time, every day',
    what: 'More strength and power in the gym; one of the best-studied supplements.', tip: '3 to 5 g a day. Timing matters less than taking it daily. Drink enough water.' },
  { id: 'whey', name: 'Whey protein', emoji: '🥛', color: '#3B8FE0', when: 'After a workout, or any time',
    what: 'An easy 20 to 25 g of protein for muscle repair.', tip: 'Count it toward your daily protein. Use it when meals fall short, not instead of meals.' },
  { id: 'probiotic', name: 'Probiotic', emoji: '🦠', color: '#3E8A35', when: 'Morning, before breakfast',
    what: 'Good bacteria for your gut and digestion.', tip: 'Curd and other fermented foods do a similar job. Follow the label; some need the fridge.' },
  { id: 'vitc', name: 'Vitamin C', emoji: '🍊', color: '#F0705C', when: 'Any time',
    what: 'Immunity, skin (collagen) and helps you absorb iron.', tip: 'Water-soluble: what you don\'t use leaves your body. Pair it with iron.' },
  { id: 'ashwagandha', name: 'Ashwagandha', emoji: '🌿', color: '#9A6E3A', when: 'Evening',
    what: 'An Ayurvedic herb used for stress and sleep.', tip: 'Check with your doctor if you have a thyroid condition or are pregnant.' },
  { id: 'collagen', name: 'Collagen', emoji: '✨', color: '#E39A1B', when: 'Any time',
    what: 'Skin elasticity and joints.', tip: 'Works best with vitamin C, which your body needs to make collagen.' },
  { id: 'electrolytes', name: 'Electrolytes', emoji: '🧂', color: '#16876A', when: 'During or after sweaty workouts',
    what: 'Sodium, potassium and magnesium you lose in sweat.', tip: 'Useful on hot days and long sessions. Most days, water and food are enough.' },
  { id: 'melatonin', name: 'Melatonin', emoji: '😴', color: '#3B4BB8', when: '30 to 60 min before bed',
    what: 'Tells your body it\'s night; helps with jet lag and shifting your sleep time.', tip: 'Small doses (0.5 to 1 mg) often work as well as big ones. Best for short-term use.' },
  { id: 'folate', name: 'Folic acid', emoji: '🌱', color: '#2FA584', when: 'Any time',
    what: 'Cell growth and red blood cells. Important before and during pregnancy.', tip: 'Often paired with B12; the two work together.' },
];
export const suppOf = (id) => SUPPS.find((s) => s.id === id) || (id?.startsWith('c:') ? { id, name: id.slice(2), emoji: '💊', color: '#5B67E0', custom: true } : null);
/** Your supplements (favourites), in the order you added them. */
export const mySupps = (S) => (S.profile.prefs?.supps || []).map(suppOf).filter(Boolean);
export const takenOn = (S, k) => S.days[k]?.log?.supps || [];
