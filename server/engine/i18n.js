// Everything Sushruta says lives in server/templates/<lang>.json, so wording can be changed
// without touching code. This file loads those templates and keeps only the logic:
// which questions each complaint gets, and which "yes" answers are emergencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates');
const CODES = ['hi', 'en', 'ta', 'bn', 'mr'];

export const TEMPLATES = Object.fromEntries(
  CODES.map((code) => [code, JSON.parse(fs.readFileSync(path.join(TEMPLATE_DIR, `${code}.json`), 'utf8'))]),
);

export const LANGS = Object.fromEntries(
  CODES.map((code) => [code, { name: TEMPLATES[code].language.name, speech: TEMPLATES[code].language.speech_code }]),
);

/** Which follow-ups each complaint gets. Pain-type complaints also get a severity question. */
export const PLANS = {
  cough: { severity: false, related: ['fever_night', 'weight_loss', 'blood_cough'] },
  fever: { severity: false, related: ['chills', 'body_ache', 'rash'] },
  cold: { severity: false, related: ['fever', 'throat', 'breath'] },
  tooth: { severity: true, related: ['cold_hot', 'swelling'] },
  stomach: { severity: true, related: ['vomiting', 'loose'] },
  head: { severity: true, related: ['vision', 'vomiting'] },
  body: { severity: true, related: ['joint_swelling', 'injury'] },
  skin: { severity: true, related: ['spreading', 'fever'] },
  other: { severity: true, related: ['fever', 'sudden'] },
};

/** Symptom questions where a "yes" is itself an emergency. */
export const RED_FLAG_ON_YES = { blood_cough: 'blood', breath: 'breathless' };

/** Read a section/key from the language's template, falling back to English. */
function lookup(section, key, lang) {
  return TEMPLATES[lang]?.[section]?.[key] ?? TEMPLATES.en[section]?.[key];
}

const fill = (s, vars) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), s);

/** A spoken phrase from the "phrases" section, with {placeholders} filled. */
export function t(key, lang, vars = {}) {
  const s = lookup('phrases', key, lang);
  if (s == null) throw new Error(`Missing phrase "${key}" in templates`);
  return fill(s, vars);
}

export const option = (key, lang) => lookup('answer_buttons', key, lang);
export const options = (keys, lang) => keys.map((k) => option(k, lang));
export const complaintLabel = (cat, lang) => lookup('complaints', cat, lang);
export const symptomQuestion = (id, lang) => lookup('symptom_questions', id, lang);
export const symptomLabel = (id, lang) => lookup('symptom_labels', id, lang);
export const ageUnit = (lang) => TEMPLATES[lang]?.age_unit ?? TEMPLATES.en.age_unit;
export const rxText = (key, lang, vars = {}) => fill(String(lookup('prescription', key, lang) ?? ''), vars);
export const rxNumberWord = (n, lang) => TEMPLATES[lang]?.prescription?.number_words?.[n] ?? String(n);
export const screenText = (lang) => ({ ...TEMPLATES.en.screen, ...TEMPLATES[lang]?.screen });

/** "3 हफ्ते", "1 week" / "3 weeks". English units are written "week|weeks" (singular|plural). */
export function formatDuration(d, lang) {
  if (!d) return '';
  const [one, many = one] = String(lookup('units', d.unit, lang)).split('|');
  return `${d.value} ${d.value === 1 ? one : many}`;
}
