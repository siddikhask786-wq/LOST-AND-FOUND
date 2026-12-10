// ---------------------------------------------------------------------------
// Data layer.
//
// SUPABASE / external services are NOT configured in this build, so the app
// runs in DEMO MODE: reports live in this browser's localStorage. Every
// screen that relies on this is labelled "Demo Data" in the UI. The shape of
// the records below mirrors what a `reports` table would store in Supabase,
// so swapping in a real client later is a small change.
//
// Nothing in this demo pretends to be a secure server: there is no server.
// Private fields are filtered out before anything is rendered publicly.
// ---------------------------------------------------------------------------

import { makeId } from './utils.js';
import { buildSeedData } from './seed.js';

const KEY = 'lfd-demo-db-v1';

let listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* corrupted -> reseed */
  }
  const seeded = buildSeedData();
  localStorage.setItem(KEY, JSON.stringify(seeded));
  return seeded;
}

function save(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((fn) => fn());
}

export function getDb() {
  return load();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ------------------------------ reports ------------------------------------

export function addReport(type, payload) {
  const db = load();
  const now = new Date().toISOString();
  const report = {
    id: makeId(type === 'lost' ? 'L' : 'F'),
    type, // 'lost' | 'found'
    createdAt: now,
    updatedAt: now,
    status: type === 'lost' ? 'Searching' : 'Waiting for Possible Match',
    // public fields (safe to show everyone)
    itemName: payload.itemName,
    category: payload.category,
    colour: payload.colour,
    brand: payload.brand || '',
    photo: payload.photo || null, // data-url in demo mode
    dateTime: payload.dateTime,
    location: payload.location,
    description: payload.description,
    visibleMarks: payload.visibleMarks || '',
    // private fields — never rendered in public listings
    ownerName: payload.ownerName,
    contact: payload.contact,
    privateClues: type === 'lost' ? payload.privateClues || [] : [],
  };
  db.reports.push(report);

  // remember which reports were created from this browser (demo "accounts")
  const mine = db.mine[report.id] = { role: type === 'lost' ? 'owner' : 'finder', at: now };
  save(db);
  return report;
}

export function getReport(id) {
  return load().reports.find((r) => r.id === id) || null;
}

/** Public-safe version of a report (private data stripped) */
export function publicReport(r) {
  if (!r) return null;
  const { ownerName, contact, privateClues, ...rest } = r;
  return {
    ...rest,
    reporter: r.type === 'lost' ? 'Owner' : 'Finder',
    hasPrivateInfo: Boolean(contact),
  };
}

export function isMine(id) {
  return Boolean(getDb().mine[id]);
}

/** Demo access: lets a judge "become" the owner/finder of any report to try flows */
export function grantDemoAccess(id) {
  const db = load();
  const r = db.reports.find((x) => x.id === id);
  if (!r) return false;
  db.mine[id] = { role: r.type === 'lost' ? 'owner' : 'finder', at: new Date().toISOString(), demo: true };
  save(db);
  return true;
}

export function myReports() {
  const db = load();
  return db.reports.filter((r) => db.mine[r.id]).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function listReports(type) {
  return load().reports.filter((r) => r.type === type).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------- case / match state ---------------------------
// Matches are *suggested* by the demo matching engine but the relationship
// then persists as a "case" so statuses survive reloads.

export function ensureCase(lostId, foundId, score) {
  const db = load();
  const id = `${lostId}|${foundId}`;
  if (!db.cases[id]) {
    db.cases[id] = {
      id,
      lostId,
      foundId,
      suggestedScore: score,
      status: 'Suggested', // Suggested | Claim Submitted | Under Review | Verified | Rejected
      claim: null, // { answers: [{label, expected(bool)}], submittedAt }
      review: null, // { reviewer, note, at, approved }
      handover: null,
      createdAt: new Date().toISOString(),
    };
    save(db);
  } else if (score !== undefined) {
    db.cases[id].suggestedScore = score;
    save(db);
  }
  return db.cases[id];
}

export function getCase(lostId, foundId) {
  return load().cases[`${lostId}|${foundId}`] || null;
}

export function updateCase(lostId, foundId, patch) {
  const db = load();
  const id = `${lostId}|${foundId}`;
  if (!db.cases[id]) return null;
  db.cases[id] = { ...db.cases[id], ...patch, updatedAt: new Date().toISOString() };
  save(db);
  return db.cases[id];
}

// ------------------------------- handover ----------------------------------

export function scheduleHandover(lostId, foundId, details) {
  return updateCase(lostId, foundId, {
    handover: {
      location: details.location,
      dateTime: details.dateTime,
      notes: details.notes || '',
      initiatedBy: details.initiatedBy,
      scheduledAt: new Date().toISOString(),
      status: 'Awaiting Both Confirmations',
      finderConfirmed: false,
      ownerConfirmed: false,
      disputes: [],
    },
  });
}

export function confirmHandover(lostId, foundId, who) {
  const c = getCase(lostId, foundId);
  if (!c?.handover) return null;
  const h = { ...c.handover };
  if (who === 'finder') h.finderConfirmed = true;
  if (who === 'owner') h.ownerConfirmed = true;
  if (h.finderConfirmed && h.ownerConfirmed) {
    h.status = 'Returned to Owner';
    h.completedAt = new Date().toISOString();
    markReturned(lostId, foundId);
  } else {
    h.status = 'Awaiting Both Confirmations';
  }
  return updateCase(lostId, foundId, { handover: h });
}

export function cancelHandover(lostId, foundId, reason) {
  const c = getCase(lostId, foundId);
  if (!c?.handover) return null;
  return updateCase(lostId, foundId, {
    handover: {
      ...c.handover,
      status: 'Handover Cancelled',
      disputes: [...c.handover.disputes, { reason, at: new Date().toISOString() }],
    },
  });
}

function markReturned(lostId, foundId) {
  const db = load();
  const set = (id, status) => {
    const r = db.reports.find((x) => x.id === id);
    if (r) {
      r.status = status;
      r.updatedAt = new Date().toISOString();
    }
  };
  set(lostId, 'Returned to Owner');
  set(foundId, 'Returned to Owner');
  db.reports.find((r) => r.id === lostId) && save(db);
  const case_ = db.cases[`${lostId}|${foundId}`];
  if (case_) case_.status = 'Closed — Returned';
  save(db);
}

// -------------------------------- stats ------------------------------------

export function getStats() {
  const db = load();
  const lost = db.reports.filter((r) => r.type === 'lost');
  const found = db.reports.filter((r) => r.type === 'found');
  const returned = db.reports.filter((r) => r.status === 'Returned to Owner');
  const cases = Object.values(db.cases);
  const verified = cases.filter((c) => c.status === 'Verified' || c.status?.startsWith('Closed')).length;
  return {
    lost: lost.length,
    found: found.length,
    returned: returned.length,
    verified,
    matchRate: lost.length ? Math.round((returned.length / lost.length) * 100) : 0,
  };
}

export function resetDemoData() {
  localStorage.removeItem(KEY);
  load();
  listeners.forEach((fn) => fn());
}
