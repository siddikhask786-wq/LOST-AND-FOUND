// ---------------------------------------------------------------------------
// Matching engine (DEMO MATCHING — honest, rule-based)
//
// No external AI vision service is configured in this build, so image
// similarity is NOT claimed anywhere. This engine compares structured fields
// and free text with transparent, explainable rules. Every match card in the
// UI is labelled "Demo Matching" so nobody mistakes it for real AI.
//
// If an AI vision service is configured later, `imageSimilarity(lost, found)`
// below is the single place to plug it in — the rest of the pipeline already
// weights its result.
// ---------------------------------------------------------------------------

import {
  similarity, colourSimilar, norm, daysBetween, tokens, haversineKm,
} from './utils.js';

/** Stub for a real AI vision service. Returns null => "not available". */
export function imageSimilarity(lost, found) {
  // A real implementation would POST both photos to a vision endpoint and
  // return a similarity in [0,1]. Without configuration we return null and
  // the UI shows "Image AI not configured — text evidence only".
  return null;
}

const WEIGHTS = {
  category: 12,
  name: 16,
  colour: 10,
  brand: 8,
  description: 16,
  location: 16,
  time: 12,
  marks: 10,
};

function evalDimension(dimension) {
  return dimension.score;
}

/**
 * Compare one lost report with one found report.
 * Returns { score, dimensions: [...], reasons: [...], flags: [...] }
 */
export function compareReports(lost, found) {
  const dimensions = [];
  const reasons = [];

  const push = (key, label, lostValue, foundValue, score, note) => {
    const weight = WEIGHTS[key] || 0;
    dimensions.push({ key, label, lostValue, foundValue, score, weight, note });
    if (score >= 0.65) {
      reasons.push({ ok: true, label, detail: note });
    } else if (score > 0) {
      reasons.push({ ok: 'partial', label, detail: note });
    } else {
      reasons.push({ ok: false, label, detail: note });
    }
  };

  // 1. Category — exact match expected
  const catScore = norm(lost.category) === norm(found.category) ? 1 : similarity(lost.category, found.category) * 0.5;
  push('category', 'Category', lost.category, found.category, catScore,
    catScore === 1 ? 'Both reports are in the same category' : 'Categories differ');

  // 2. Item name
  const nameScore = Math.max(similarity(lost.itemName, found.itemName), catScore === 1 ? 0.2 : 0);
  push('name', 'Item name', lost.itemName, found.itemName, nameScore,
    nameScore > 0.4 ? 'Item names share key words' : 'Item names differ');

  // 3. Colour
  const colScore = colourSimilar(lost.colour, found.colour);
  push('colour', 'Colour', lost.colour, found.colour, colScore,
    colScore === 1 ? 'Colours match' : colScore > 0 ? 'Colours are related' : 'Colours do not match');

  // 4. Brand
  const brandScore = norm(lost.brand) && norm(found.brand)
    ? similarity(lost.brand, found.brand) || (norm(lost.brand) === norm(found.brand) ? 1 : 0)
    : 0;
  push('brand', 'Brand', lost.brand || '—', found.brand || '—', brandScore,
    !norm(lost.brand) || !norm(found.brand) ? 'Brand missing in one report — not counted' :
    brandScore > 0.5 ? 'Brands match' : 'Brands differ');

  // 5. Description overlap
  const descScore = similarity(lost.description, found.description);
  push('description', 'Description', `${lost.description.slice(0, 60)}…`, `${found.description.slice(0, 60)}…`, descScore,
    descScore > 0.15 ? 'Descriptions share distinctive words' : 'Little overlap between descriptions');

  // 6. Location
  let locScore = similarity(lost.location, found.location);
  let locNote = 'Location names share words';
  const dist = haversineKm(lost.coords, found.coords);
  if (dist != null) {
    locScore = dist <= 1 ? 1 : dist <= 5 ? 0.8 : dist <= 15 ? 0.4 : 0.1;
    locNote = `Coordinates available — approx ${dist.toFixed(1)} km apart`;
  } else if (locScore > 0.3) {
    locNote = 'Location names overlap (no map service configured)';
  } else {
    locNote = 'Locations appear different';
  }
  push('location', 'Location', lost.location, found.location, locScore, locNote);

  // 7. Time plausibility — item should be found after (or around when) it was lost
  const days = daysBetween(lost.dateTime, found.dateTime);
  let timeScore = 0;
  let timeNote = 'Dates could not be compared';
  if (days != null) {
    if (days >= 0 && days <= 3) { timeScore = 1; timeNote = `Found ${days === 0 ? 'the same day' : `${days.toFixed(0)} day(s) after`} it was lost`; }
    else if (days >= 0 && days <= 14) { timeScore = 0.7; timeNote = `Found ${days.toFixed(0)} days after the loss — plausible`; }
    else if (days < 0 && days >= -2) { timeScore = 0.4; timeNote = 'Found date is slightly before the lost date — check both reports'; }
    else if (days < 0) { timeScore = 0; timeNote = 'Found before the item was reported lost — unlikely'; }
    else { timeScore = 0.2; timeNote = `Found ${days.toFixed(0)} days later — possible but less likely`; }
  }
  push('time', 'Timing', lost.dateTime, found.dateTime, timeScore, timeNote);

  // 8. Visible identification marks
  const markScore = lost.visibleMarks && found.visibleMarks
    ? similarity(lost.visibleMarks, found.visibleMarks)
    : 0;
  push('marks', 'Visible marks', lost.visibleMarks || '—', found.visibleMarks || '—', markScore,
    markScore > 0.3 ? 'Visible marks description overlaps' : 'Visible marks do not overlap (private clues checked separately during verification)');

  // Image evidence (never faked)
  const img = imageSimilarity(lost, found);
  if (img != null) {
    dimensions.push({ key: 'image', label: 'Image AI', lostValue: 'photo', foundValue: 'photo', score: img, weight: 10, note: 'AI vision service comparison' });
  } else {
    dimensions.push({ key: 'image', label: 'Image AI', lostValue: 'photo', foundValue: 'photo', score: null, weight: 0, note: 'Not configured — text evidence only (honest demo mode)' });
  }

  const totalWeight = dimensions.filter((d) => d.score != null).reduce((s, d) => s + d.weight, 0);
  const raw = dimensions.filter((d) => d.score != null).reduce((s, d) => s + d.score * d.weight, 0);
  const score = totalWeight ? Math.round((raw / totalWeight) * 100) : 0;

  const flags = [];
  if (lost.photo && found.photo && img == null) flags.push('Photos available — image AI not configured, compared on text evidence only');
  if (catScore < 0.5) flags.push('Different categories — match unlikely to be genuine');
  if (days != null && days < 0) flags.push('Found before lost — timeline conflict');
  if (score >= 55 && days != null && days >= 0 && locScore > 0.2) flags.push('Timeline and location are consistent');

  return { score, dimensions, reasons, flags };
}

/** All cross pairs, best first, above a floor score */
export function findMatches(threshold = 35) {
  // computed lazily by the dashboard: needs live reports
  return { threshold };
}
