// The event calendar and each event's look. Moving feasts are computed or listed by year.

const day = (y, m, d) => new Date(y, m - 1, d);
const plus = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const fixed = (m1, d1, m2, d2) => (y) => [day(y, m1, d1), day(y, m2, d2)];
const around = (find, before, after) => (y) => {
  const d = find(y);
  return d && [plus(d, -before), plus(d, after)];
};

export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return day(y, Math.floor(n / 31), (n % 31) + 1);
}

function thanksgiving(y) {
  const first = day(y, 11, 1).getDay();
  return day(y, 11, 1 + ((4 - first + 7) % 7) + 21);
}

// Finds the day of a year that reads as `month`/`dayOfMonth` in another calendar.
const cache = new Map();
function inCalendar(calendar, month, dayOfMonth) {
  return (y) => {
    const key = `${calendar}/${month}/${dayOfMonth}/${y}`;
    if (cache.has(key)) return cache.get(key);
    const fmt = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { month: calendar === 'hebrew' ? 'long' : 'numeric', day: 'numeric' });
    let found = null;
    for (let d = day(y, 1, 1); d.getFullYear() === y; d = plus(d, 1)) {
      const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
      if (parts.month === String(month) && parts.day === String(dayOfMonth)) { found = d; break; }
    }
    cache.set(key, found);
    return found;
  };
}

const listed = (table) => (y) => table[y] && day(y, ...table[y]);
const HOLI = { 2026: [3, 4], 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20] };
const DIWALI = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };

// First match wins, so short events come before the seasons around them.
// sky: top, bottom · hill: back, front · a: main colour · b: second colour · ink: outlines
// props: [drawing, % from the left, size]
export const THEMES = [
  { id: 'christmas', when: fixed(12, 1, 12, 31), hat: 'santa', fall: 'snow', top: 'lights', cap: true, fly: 'sleigh',
    sky: ['#12304a', '#3f86ad'], hill: ['#b9dcef', '#f7fcff'], a: '#e23b3b', b: '#ffc845', ink: '#10233a',
    props: [['tree', 4, 1.35], ['tree', 12, 0.95], ['snowman', 21, 0.9], ['gift', 74, 0.6], ['gift2', 80, 0.8], ['tree', 87, 1.1], ['tree', 95, 1.5]] },
  { id: 'newyear', when: fixed(1, 1, 1, 5), hat: 'party', fall: 'confetti', top: 'bunting', fly: 'fireworks',
    sky: ['#1b1650', '#6b3fa8'], hill: ['#3a2a7c', '#2a1f63'], a: '#ff4f8b', b: '#ffd447', ink: '#150f3d',
    props: [['balloons', 6, 1.2], ['cake', 16, 0.8], ['gift', 82, 0.8], ['balloons', 93, 1.3]] },
  { id: 'valentine', when: fixed(2, 10, 2, 14), hat: 'hearts', fall: 'heart', top: 'bunting',
    sky: ['#ff8fb1', '#ffd3dd'], hill: ['#ff9dbb', '#f76c98'], a: '#f0386b', b: '#ff9ec0', ink: '#5a1236',
    props: [['heart', 5, 1.1], ['flowers', 13, 0.9], ['envelope', 82, 0.8], ['heart', 92, 1.4]] },
  { id: 'lunar', when: around(inCalendar('chinese', 1, 1), 2, 7), hat: 'lunar', fall: 'petal', top: 'lanterns',
    sky: ['#8f1220', '#e8573a'], hill: ['#b32a2a', '#7a1420'], a: '#d92b2b', b: '#ffcf4a', ink: '#3d0a12',
    props: [['blossom', 6, 1.4], ['envelope', 18, 0.7], ['envelope', 80, 0.8], ['blossom', 93, 1.5]] },
  { id: 'carnival', when: around(easter, 51, -46), hat: 'jester', fall: 'confetti', top: 'bunting',
    sky: ['#4b2a9b', '#e0559f'], hill: ['#6b38b8', '#49248c'], a: '#18a884', b: '#ffcf3d', ink: '#26104f',
    props: [['balloons', 6, 1.3], ['mask', 17, 0.8], ['mask', 82, 0.9], ['balloons', 93, 1.1]] },
  { id: 'holi', when: around(listed(HOLI), 1, 1), hat: 'flower', fall: 'powder', top: 'bunting',
    sky: ['#ffb92e', '#ff7eb6'], hill: ['#36c2ce', '#8e5bd6'], a: '#e8368f', b: '#ffe14a', ink: '#43175a',
    props: [['powder', 7, 1.1], ['flowers', 17, 0.9], ['powder', 82, 0.9], ['flowers', 93, 1.2]] },
  { id: 'patrick', when: fixed(3, 15, 3, 17), hat: 'leprechaun', fall: 'clover', top: 'bunting',
    sky: ['#5cc4a5', '#d8f5c8'], hill: ['#54b35c', '#2f8f46'], a: '#1e9a4b', b: '#ffc933', ink: '#0f3a24',
    props: [['clover', 5, 1.1], ['pot', 15, 0.9], ['clover', 83, 0.8], ['pot', 92, 1.1]] },
  { id: 'eid', when: around(inCalendar('islamic-umalqura', 10, 1), 0, 2), hat: 'crescent', fall: 'star', top: 'lanterns',
    sky: ['#0d4a52', '#48b3a0'], hill: ['#16697a', '#0d4455'], a: '#0fa07f', b: '#ffd25c', ink: '#062c36',
    props: [['dome', 7, 1.4], ['fanous', 19, 0.8], ['gift', 80, 0.7], ['dome', 92, 1.5]] },
  { id: 'ramadan', when: (y) => { const s = inCalendar('islamic-umalqura', 9, 1)(y); return s && [s, plus(s, 29)]; }, hat: 'crescent', fall: 'star', top: 'lanterns',
    sky: ['#1a1f5c', '#6a57b5'], hill: ['#2c2f7d', '#1b1c56'], a: '#7a55d9', b: '#ffcf5c', ink: '#0f1140',
    props: [['fanous', 5, 1], ['dome', 14, 1.2], ['fanous', 82, 0.8], ['dome', 92, 1.5]] },
  { id: 'aprilfools', when: fixed(4, 1, 4, 1), hat: 'propeller', fall: 'fish', top: 'bunting',
    sky: ['#27c3d9', '#f6f28a'], hill: ['#ff8a5c', '#f2559a'], a: '#ff5d3b', b: '#b7e83d', ink: '#25305c',
    props: [['fish', 6, 1], ['balloons', 16, 1], ['mask', 82, 0.8], ['fish', 92, 1.2]] },
  { id: 'easter', when: around(easter, 7, 1), hat: 'bunny', fall: 'petal', top: 'bunting',
    sky: ['#8fd3f5', '#fdf3c9'], hill: ['#a5dc86', '#6fc163'], a: '#f0699a', b: '#ffd95a', ink: '#33406b',
    props: [['egg', 5, 0.9], ['egg2', 11, 0.65], ['flowers', 18, 0.9], ['flowers', 80, 0.8], ['egg2', 88, 0.8], ['egg', 95, 1]] },
  { id: 'earth', when: fixed(4, 22, 4, 22), hat: 'sprout', fall: 'leaf', top: null,
    sky: ['#4fb8e8', '#d3f4e3'], hill: ['#6cc36a', '#3d9b52'], a: '#23935a', b: '#8fdc5a', ink: '#123d3a',
    props: [['roundtree', 5, 1.3], ['flowers', 16, 0.9], ['roundtree', 85, 1], ['roundtree', 94, 1.4]] },
  { id: 'blossom', when: fixed(3, 20, 4, 20), hat: 'flower', fall: 'petal', top: null,
    sky: ['#9ddcf5', '#ffe3ee'], hill: ['#b8e6a0', '#83cc7d'], a: '#ec6a9c', b: '#ffd166', ink: '#4a2b50',
    props: [['blossom', 6, 1.5], ['flowers', 18, 0.8], ['flowers', 81, 0.9], ['blossom', 93, 1.3]] },
  { id: 'ocean', when: fixed(6, 8, 6, 8), hat: 'snorkel', fall: 'bubble', top: null,
    sky: ['#0b6fae', '#4fd0d8'], hill: ['#1c8fb0', '#f2d68c'], a: '#ff7a59', b: '#ffe07a', ink: '#083457',
    props: [['fish', 6, 1], ['coral', 14, 1], ['coral', 84, 1.2], ['fish', 93, 0.9]] },
  { id: 'music', when: fixed(6, 21, 6, 21), hat: 'headphones', fall: 'note', top: 'lights',
    sky: ['#2a1b6b', '#e2568e'], hill: ['#4c2c97', '#2f1c6e'], a: '#ff5a7a', b: '#3fe0d0', ink: '#1a0f47',
    props: [['speaker', 6, 1.2], ['speaker', 15, 0.8], ['speaker', 84, 0.9], ['speaker', 93, 1.3]] },
  { id: 'pride', when: fixed(6, 1, 6, 30), hat: 'rainbow', fall: 'confetti', top: 'bunting',
    sky: ['#5fb9ff', '#ffe5f4'], hill: ['#b28cf0', '#8a63dc'], a: '#8b4fe0', b: '#ffd43b', ink: '#33205f',
    props: [['rainbow', 8, 1.4], ['balloons', 20, 0.9], ['heart', 81, 0.8], ['rainbow', 92, 1.5]] },
  { id: 'moon', when: fixed(7, 20, 7, 20), hat: 'astronaut', fall: 'star', top: null, fly: 'rocket',
    sky: ['#0b1038', '#3a2f86'], hill: ['#8f93b8', '#c9cce0'], a: '#ff6a3d', b: '#ffd65a', ink: '#0a0d2b',
    props: [['planet', 7, 1.1], ['rocket', 18, 1], ['rocket', 83, 0.8], ['planet', 93, 1.3]] },
  { id: 'cats', when: fixed(8, 8, 8, 8), hat: 'cat', fall: 'paw', top: 'bunting',
    sky: ['#ffb974', '#fff0cf'], hill: ['#f59f63', '#e5794a'], a: '#e8603c', b: '#ffd36e', ink: '#4a2417',
    props: [['cat', 6, 1.1], ['yarn', 15, 0.7], ['yarn', 84, 0.8], ['cat', 93, 1.3]] },
  { id: 'summer', when: fixed(7, 1, 8, 31), hat: 'shades', fall: 'bubble', top: null,
    sky: ['#23b5e8', '#c9f3f0'], hill: ['#2f9fd0', '#ffe2a0'], a: '#ff7043', b: '#ffd33d', ink: '#12355b',
    props: [['palm', 5, 1.5], ['umbrella', 17, 1], ['icecream', 83, 0.8], ['palm', 94, 1.7]] },
  { id: 'birthday', when: fixed(9, 1, 9, 1), hat: 'party', fall: 'confetti', top: 'bunting',
    sky: ['#4aa8ff', '#ffe9b8'], hill: ['#ff8f6b', '#f0584f'], a: '#ef4444', b: '#ffd23f', ink: '#2b2350',
    props: [['balloons', 5, 1.3], ['cake', 16, 1], ['gift', 82, 0.8], ['balloons', 93, 1.4]] },
  { id: 'school', when: fixed(9, 2, 9, 14), hat: 'grad', fall: 'leaf', top: 'bunting',
    sky: ['#5fb6e6', '#fdeec4'], hill: ['#8fc46b', '#5a9e4d'], a: '#f0703a', b: '#ffcd3c', ink: '#23325c',
    props: [['books', 6, 1], ['pencil', 15, 1], ['pencil', 84, 0.9], ['books', 93, 1.2]] },
  { id: 'pirate', when: fixed(9, 19, 9, 19), hat: 'pirate', fall: 'bubble', top: null,
    sky: ['#1b6f8f', '#ffd9a0'], hill: ['#1f86a5', '#f0cd87'], a: '#d2452f', b: '#ffc93f', ink: '#1c2340',
    props: [['palm', 5, 1.4], ['chest', 16, 0.9], ['ship', 85, 1.4], ['chest', 95, 0.7]] },
  { id: 'midautumn', when: around(inCalendar('chinese', 8, 15), 2, 1), hat: 'bunny', fall: 'star', top: 'lanterns',
    sky: ['#1d2a66', '#e58a55'], hill: ['#3a3576', '#2a2558'], a: '#ef7a34', b: '#ffd970', ink: '#171540',
    props: [['mooncake', 6, 0.9], ['blossom', 16, 1.1], ['mooncake', 82, 0.8], ['blossom', 93, 1.3]] },
  { id: 'space', when: fixed(10, 4, 10, 10), hat: 'astronaut', fall: 'star', top: null, fly: 'rocket',
    sky: ['#141047', '#7a3fa5'], hill: ['#5a4aa0', '#3d3180'], a: '#f0557a', b: '#5ce1e6', ink: '#0e0b33',
    props: [['planet', 6, 1.2], ['rocket', 16, 0.9], ['planet', 83, 0.8], ['rocket', 93, 1.2]] },
  { id: 'diwali', when: around(listed(DIWALI), 2, 2), hat: 'flower', fall: 'spark', top: 'lights', fly: 'fireworks',
    sky: ['#2b1055', '#c2477f'], hill: ['#58217a', '#3b1560'], a: '#f2742c', b: '#ffd34d', ink: '#1f0a40',
    props: [['diya', 5, 0.9], ['diya', 12, 0.7], ['flowers', 20, 0.8], ['diya', 81, 0.7], ['flowers', 88, 0.8], ['diya', 95, 1]] },
  { id: 'autumn', when: fixed(9, 22, 10, 14), hat: 'leaf', fall: 'leaf', top: null,
    sky: ['#f7a35c', '#ffe6b8'], hill: ['#d9793a', '#b2572a'], a: '#d8542b', b: '#ffc247', ink: '#45221a',
    props: [['falltree', 5, 1.4], ['mushroom', 16, 0.8], ['pumpkin', 82, 0.7], ['falltree', 93, 1.5]] },
  { id: 'halloween', when: fixed(10, 15, 10, 31), hat: 'witch', fall: 'bat', top: 'bunting',
    sky: ['#25124a', '#e0682c'], hill: ['#3b1d63', '#241040'], a: '#f57a1f', b: '#9be23c', ink: '#170a30',
    props: [['deadtree', 5, 1.5], ['pumpkin', 15, 1], ['ghost', 22, 0.8], ['ghost', 80, 0.7], ['pumpkin', 87, 0.8], ['deadtree', 95, 1.4]] },
  { id: 'muertos', when: fixed(11, 1, 11, 2), hat: 'marigold', fall: 'marigold', top: 'bunting',
    sky: ['#3a1a6e', '#ee5f93'], hill: ['#6b2a92', '#47186e'], a: '#f0801f', b: '#2fd0c0', ink: '#230c47',
    props: [['skull', 6, 1], ['marigolds', 15, 1], ['marigolds', 84, 0.9], ['skull', 93, 1.1]] },
  { id: 'thanksgiving', when: around(thanksgiving, 3, 1), hat: 'leaf', fall: 'leaf', top: 'bunting',
    sky: ['#e58f4e', '#ffeac2'], hill: ['#b8683a', '#8f4a2a'], a: '#c2482b', b: '#f7b83c', ink: '#40201a',
    props: [['falltree', 5, 1.3], ['pumpkin', 15, 1], ['pumpkin', 80, 0.7], ['pie', 87, 0.8], ['falltree', 95, 1.3]] },
  { id: 'hanukkah', when: around(inCalendar('hebrew', 'Kislev', 25), 0, 7), hat: 'star', fall: 'star', top: 'lights',
    sky: ['#12296b', '#5f93df'], hill: ['#3d64b8', '#264a99'], a: '#2f6fe0', b: '#ffd45e', ink: '#0d1c4d',
    props: [['menorah', 7, 1.2], ['dreidel', 18, 0.8], ['dreidel', 82, 0.7], ['menorah', 92, 1.3]] },
  { id: 'winter', when: fixed(1, 6, 2, 20), hat: 'beanie', fall: 'snow', top: null, cap: true,
    sky: ['#4f8fcb', '#dff1fb'], hill: ['#c3e0f3', '#f8fdff'], a: '#2f7fd6', b: '#ff9f5a', ink: '#17375c',
    props: [['snowtree', 5, 1.4], ['snowman', 16, 1], ['snowtree', 84, 1], ['snowtree', 94, 1.6]] },
  { id: 'classic', when: () => null, hat: 'propeller', fall: null, top: null,
    sky: ['#3fa9f5', '#cdeeff'], hill: ['#8fd46a', '#5cb85a'], a: '#f04f3e', b: '#ffcf33', ink: '#1d2f57',
    props: [['roundtree', 5, 1.3], ['flowers', 15, 0.8], ['flowers', 82, 0.7], ['roundtree', 93, 1.5]] },
];

export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES.at(-1);

// The event for a date, with its last day (null outside of events).
export function eventOn(date) {
  const today = day(date.getFullYear(), date.getMonth() + 1, date.getDate());
  for (const theme of THEMES) {
    const range = theme.when(today.getFullYear());
    if (range && today >= range[0] && today <= range[1]) return { theme, until: range[1] };
  }
  return { theme: themeById('classic'), until: null };
}
