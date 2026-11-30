// Tiny JSON-file store. One file, rewritten after every change; good enough for a prototype
// and needs no database or native module.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { newState, answer } from './engine/intake.js';
import { buildProfile } from './engine/profile.js';
import { parsePrescription } from './engine/prescription.js';

const DATA_DIR = process.env.DATA_DIR ?? path.resolve('data');
const FILE = path.join(DATA_DIR, 'db.json');

let db = { patients: {}, visits: {} };

export function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(FILE)) {
    try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { db = { patients: {}, visits: {} }; }
  }
  if (!Object.keys(db.patients).length) seed();
}

/** Demo helper: forget every visit and re-create the two demo patients. */
export function reset() {
  db = { patients: {}, visits: {} };
  seed();
}

export function save() {
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

function newPatientId() {
  let id;
  do id = `SUS-${crypto.randomInt(2000, 10000)}`; while (db.patients[id]);
  return id;
}

export function createPatient(lang, id = newPatientId(), extra = {}) {
  db.patients[id] = { id, lang, name: null, age: null, createdAt: new Date().toISOString(), visits: [], ...extra };
  return db.patients[id];
}

export function createVisit(patientId, lang, at = new Date()) {
  const id = crypto.randomUUID();
  db.visits[id] = {
    id, patientId, lang, createdAt: at.toISOString(), status: 'intake',
    state: newState(lang), transcript: [], redFlags: [], profile: null, prescription: null,
  };
  db.patients[patientId].visits.push(id);
  return db.visits[id];
}

export const getPatient = (id) => db.patients[String(id ?? '').toUpperCase().trim()] ?? null;
export const getVisit = (id) => db.visits[id] ?? null;
export const visitsOf = (patient) => patient.visits.map((v) => db.visits[v]).filter(Boolean);

/** Called after the engine finishes or raises a red flag: freeze the profile and status. */
export function finalizeVisit(visit) {
  const { phase } = visit.state;
  if (phase !== 'done' && phase !== 'urgent') return;
  visit.status = phase === 'urgent' ? 'urgent' : 'waiting';
  visit.redFlags = visit.state.redFlags;
  visit.profile = buildProfile(visit.state);
  const p = db.patients[visit.patientId];
  if (visit.profile.age) p.age = visit.profile.age;
}

/** Visits waiting for a doctor: urgent first, then oldest first. */
export function queue() {
  const open = Object.values(db.visits).filter((v) => v.status === 'urgent' || v.status === 'waiting');
  return open.sort((a, b) => (a.status === b.status ? a.createdAt.localeCompare(b.createdAt) : a.status === 'urgent' ? -1 : 1));
}

// ---------------------------------------------------------------- demo data
function scriptedVisit(patientId, lang, lines, at, rx) {
  const v = createVisit(patientId, lang, at);
  v.transcript.push({ from: 'assistant', text: '(greeting)', at: v.createdAt });
  for (const text of lines) {
    v.transcript.push({ from: 'patient', text, at: v.createdAt });
    const reply = answer(v.state, text);
    v.transcript.push({ from: 'assistant', text: reply.text, at: v.createdAt });
  }
  finalizeVisit(v);
  if (rx) { v.prescription = parsePrescription(rx); v.status = 'done'; }
  return v;
}

function seed() {
  const daysAgo = (n) => new Date(Date.now() - n * 86400000);
  createPatient('hi', 'SUS-1001', { name: 'Ramesh' });
  scriptedVisit('SUS-1001', 'hi', ['दो दिन से बुखार है', 'हाँ', 'हाँ', 'हाँ', 'नहीं', 'कोई नहीं', 'नहीं', 'नहीं', '42', 'हाँ', 'हाँ'],
    daysAgo(60), 'Paracetamol 650 thrice daily after food for 3 days');
  scriptedVisit('SUS-1001', 'hi', ['तीन हफ्ते से खांसी है', 'हाँ', 'हाँ', 'हाँ', 'नहीं', 'कोई नहीं', 'नहीं', 'नहीं', '42', 'हाँ', 'हाँ'],
    daysAgo(0));
  createPatient('ta', 'SUS-1002', { name: 'Priya' });
  scriptedVisit('SUS-1002', 'ta', ['ஐந்து நாட்களாக பல் வலி', 'ஆம்', 'ரொம்ப அதிகம்', 'ஆம்', 'இல்லை', 'இல்லை', 'இல்லை', 'இல்லை', '29', 'ஆம்', 'ஆம்'],
    daysAgo(0));
  save();
}
