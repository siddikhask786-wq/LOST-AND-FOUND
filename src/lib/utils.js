// ---------------------------------------------------------------------------
// Shared helpers: IDs, text similarity, dates, formatting
// ---------------------------------------------------------------------------

/** Generate a readable unique report / match id, e.g. LFD-L-4F7K2Q */
export function makeId(prefix = 'X') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LFD-${prefix}-${code}`;
}

/** Normalise a free-text value for comparison */
export function norm(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tokenise a string into a set of lowercase words (stop words removed) */
const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'or', 'in', 'on', 'at', 'to', 'with', 'my', 'is', 'was', 'it', 'for', 'by', 'from', 'near', 'some', 'black', 'i']);
export function tokens(value) {
  return norm(value)
    .split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** Jaccard similarity between two token sets: 0..1 */
export function similarity(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((t) => {
    if (B.has(t)) inter += 1;
  });
  return inter / (A.size + B.size - inter);
}

/** Colour normalisation so "navy blue" ~ "blue" */
const COLOUR_ALIASES = {
  'navy blue': 'blue', 'sky blue': 'blue', 'dark blue': 'blue', 'light blue': 'blue',
  'off white': 'white', 'cream': 'white', 'ivory': 'white', 'milky': 'white',
  'jet black': 'black', 'grey': 'gray', 'light gray': 'gray', 'dark gray': 'gray',
  'maroon': 'red', 'crimson': 'red', 'golden': 'yellow', 'olive': 'green', 'mint': 'green',
  'beige': 'brown', 'tan': 'brown', 'chocolate': 'brown', 'silver': 'gray', 'graphite': 'gray',
};
export function normColour(value) {
  const n = norm(value);
  return COLOUR_ALIASES[n] ?? n;
}

export function colourSimilar(a, b) {
  const A = normColour(a);
  const B = normColour(b);
  if (!A || !B) return 0;
  if (A === B) return 1;
  const aw = new Set(A.split(' '));
  const bw = new Set(B.split(' '));
  let inter = 0;
  aw.forEach((w) => {
    if (bw.has(w)) inter += 1;
  });
  return inter > 0 ? 0.8 : 0;
}

/** Days between two datetimes (found should be >= lost for a plausible pickup) */
export function daysBetween(lostAt, foundAt) {
  const a = new Date(lostAt).getTime();
  const b = new Date(foundAt).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return (b - a) / 86400000;
}

export function fmtDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Distance in km between two {lat,lng} points (haversine), if coordinates exist */
export function haversineKm(a, b) {
  if (!a?.lat || !a?.lng || !b?.lat || !b?.lng) return null;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

export function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());
}

export function isPhone(v) {
  return /^[+]?[\d\s\-()]{7,15}$/.test(String(v).trim());
}

export function validContact(v) {
  return isEmail(v) || isPhone(v);
}

/** Contact is masked everywhere except private views */
export function maskContact(v) {
  if (!v) return '—';
  const s = String(v).trim();
  if (isEmail(s)) {
    const [u, d] = s.split('@');
    return `${u.slice(0, 2)}${'•'.repeat(Math.max(u.length - 2, 2))}@${d}`;
  }
  if (s.includes('@')) {
    const [u, d] = s.split('@');
    return `${u.slice(0, 2)}${'•'.repeat(Math.max(u.length - 2, 2))}@${d}`;
  }
  return `${s.slice(0, 3)}${'•'.repeat(Math.max(s.length - 4, 3))}${s.slice(-2)}`;
}
