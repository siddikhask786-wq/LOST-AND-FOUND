// ---------------------------------------------------------------------------
// Demo seed data. Clearly labelled as demo everywhere in the UI.
// Photos are generated SVG placeholders (no fake stock photography).
// ---------------------------------------------------------------------------

import { makeId } from './utils.js';

export function svgPhoto(bg, accent, label) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='360'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='${bg}'/><stop offset='1' stop-color='${accent}'/>
    </linearGradient></defs>
    <rect width='480' height='360' fill='url(#g)'/>
    <circle cx='380' cy='70' r='110' fill='rgba(255,255,255,0.12)'/>
    <circle cx='90' cy='300' r='140' fill='rgba(255,255,255,0.08)'/>
    <text x='50%' y='52%' text-anchor='middle' font-family='Segoe UI, sans-serif' font-size='26' fill='rgba(255,255,255,0.92)' font-weight='600'>${label}</text>
    <text x='50%' y='62%' text-anchor='middle' font-family='Segoe UI, sans-serif' font-size='12' fill='rgba(255,255,255,0.6)'>demo photo</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const iso = (daysAgo, h = 10, m = 30) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(h)}:${pad(m)}`;
};

export function buildSeedData() {
  const reports = [
    {
      id: makeId('L'),
      type: 'lost',
      createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
      status: 'Searching',
      itemName: 'HP Pavilion Laptop',
      category: 'Electronics',
      colour: 'Silver',
      brand: 'HP',
      photo: svgPhoto('#4c5f96', '#2b3a67', 'HP Laptop'),
      dateTime: iso(6, 9, 15),
      location: 'Central Library, 2nd floor reading hall',
      description: 'HP Pavilion 15 laptop with a blue sticker on the lid, small dent near the left USB port. Left it on a study desk near the window while going for lunch.',
      visibleMarks: 'Blue sticker on the lid, dent near the left USB port',
      ownerName: 'Aisha Rahman',
      contact: 'aisha.rahman@campus.edu',
      privateClues: [
        { label: 'What is engraved on the bottom plate of the laptop?', answer: 'AR 2023' },
        { label: 'What is the desktop wallpaper?', answer: 'mountains' },
      ],
    },
    {
      id: makeId('L'),
      type: 'lost',
      createdAt: new Date(Date.now() - 3 * 864e5).toISOString(),
      status: 'Searching',
      itemName: 'Black Leather Wallet',
      category: 'Accessories',
      colour: 'Black',
      brand: 'Fossil',
      photo: svgPhoto('#33334d', '#141425', 'Black Wallet'),
      dateTime: iso(3, 18, 45),
      location: 'Riverside Park, near the jogging track',
      description: 'Small black Fossil leather bifold wallet, slight scratch on the corner, contains a bus pass and a family photo inside.',
      visibleMarks: 'Scratch on the bottom-right corner',
      ownerName: 'Daniel Okoro',
      contact: '+1 555 0142',
      privateClues: [
        { label: 'What photo is kept inside the wallet?', answer: 'family photo' },
        { label: 'What colour is the bus pass?', answer: 'yellow' },
      ],
    },
    {
      id: makeId('L'),
      type: 'lost',
      createdAt: new Date(Date.now() - 10 * 864e5).toISOString(),
      status: 'Searching',
      itemName: 'Samsung Galaxy Buds',
      category: 'Electronics',
      colour: 'White',
      brand: 'Samsung',
      photo: svgPhoto('#8ea3c8', '#e8eef8', 'Galaxy Buds'),
      dateTime: iso(10, 16, 20),
      location: 'Gym changing room, block C',
      description: 'White Galaxy Buds 2 in a white charging case, one bud has a tiny black mark. Possibly left in the changing room locker area.',
      visibleMarks: 'Tiny black mark on the right bud',
      ownerName: 'Mia Chen',
      contact: 'mia.chen@mail.com',
      privateClues: [
        { label: 'What engraving is inside the charging case lid?', answer: 'MC' },
      ],
    },
    {
      id: makeId('F'),
      type: 'found',
      createdAt: new Date(Date.now() - 5 * 864e5).toISOString(),
      status: 'Waiting for Possible Match',
      itemName: 'Laptop HP',
      category: 'Electronics',
      colour: 'Silver',
      brand: 'HP',
      photo: svgPhoto('#5b6fa8', '#33345c', 'HP Laptop'),
      dateTime: iso(5, 12, 10),
      location: 'Central Library, 2nd floor reading hall',
      description: 'Found an HP silver laptop on a study desk by the window on the 2nd floor. Has a sticker and a dent near the USB port. Handed to library help desk.',
      visibleMarks: 'Blue sticker on lid, dent near the left USB port',
      ownerName: 'Peter Novak',
      contact: 'peter.novak@campus.edu',
      privateClues: [],
    },
    {
      id: makeId('F'),
      type: 'found',
      createdAt: new Date(Date.now() - 2 * 864e5).toISOString(),
      status: 'Waiting for Possible Match',
      itemName: 'Leather Bifold Wallet',
      category: 'Accessories',
      colour: 'Black',
      brand: 'Fossil',
      photo: svgPhoto('#3b3b58', '#191932', 'Black Wallet'),
      dateTime: iso(2, 8, 5),
      location: 'Riverside Park, jogging track near the fountain',
      description: 'Found a black leather Fossil wallet near the jogging track in the morning. Corner is scratched. No cash inside, some cards and a photo. With the park security office.',
      visibleMarks: 'Scratch on the bottom-right corner',
      ownerName: 'Grace Lim',
      contact: 'grace.lim@citymail.com',
      privateClues: [],
    },
    {
      id: makeId('F'),
      type: 'found',
      createdAt: new Date(Date.now() - 1 * 864e5).toISOString(),
      status: 'Waiting for Possible Match',
      itemName: 'Blue Backpack',
      category: 'Bags',
      colour: 'Blue',
      brand: 'Nike',
      photo: svgPhoto('#2e6bb0', '#1b2f52', 'Blue Backpack'),
      dateTime: iso(1, 17, 40),
      location: 'Bus stop outside Central Library',
      description: 'Nike blue backpack left on the bench at the bus stop. Contains textbooks and a water bottle. Kept at the campus lost-and-found.',
      visibleMarks: 'White zip pull with a star',
      ownerName: 'Tom Baker',
      contact: 'tom.baker@campus.edu',
      privateClues: [],
    },
    {
      id: makeId('F'),
      type: 'found',
      createdAt: new Date(Date.now() - 9 * 864e5).toISOString(),
      status: 'Waiting for Possible Match',
      itemName: 'Wireless Earbuds',
      category: 'Electronics',
      colour: 'White',
      brand: 'Samsung',
      photo: svgPhoto('#93a9cf', '#dfe7f4', 'White Earbuds'),
      dateTime: iso(9, 7, 55),
      location: 'Gym changing room, block C',
      description: 'Found white Samsung earbuds case on the bench in the block C gym changing room. One bud has a small mark.',
      visibleMarks: 'Small black mark on the right bud',
      ownerName: 'Rita Alvarez',
      contact: '+1 555 0930',
      privateClues: [],
    },
  ];

  return {
    reports,
    cases: {},
    mine: {},
  };
}
