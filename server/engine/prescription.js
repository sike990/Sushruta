import { rxText, rxNumberWord, TEMPLATES } from './i18n.js';

// Parses a doctor's dictated prescription into structured rows and renders it back
// to the patient in their own language.
export const KNOWN_MEDICINES = [
  'paracetamol', 'dolo', 'crocin', 'calpol', 'azithromycin', 'amoxicillin', 'augmentin', 'cetirizine',
  'levocetirizine', 'montelukast', 'pantoprazole', 'pan', 'omeprazole', 'rabeprazole', 'ranitidine',
  'ondansetron', 'domperidone', 'metformin', 'glimepiride', 'amlodipine', 'telmisartan', 'losartan',
  'atorvastatin', 'aspirin', 'ecosprin', 'ibuprofen', 'combiflam', 'diclofenac', 'aceclofenac',
  'metronidazole', 'ciprofloxacin', 'ofloxacin', 'norfloxacin', 'cefixime', 'doxycycline', 'ors', 'zinc',
  'multivitamin', 'calcium', 'iron', 'folic acid', 'salbutamol', 'budesonide', 'prednisolone',
  'chlorhexidine', 'clotrimazole', 'fluconazole', 'albendazole', 'thyroxine', 'ambroxol', 'benadryl',
  'rifampicin', 'isoniazid', 'vitamin d', 'b complex', 'sucralfate', 'mefenamic acid', 'tramadol',
];

const FORM_WORDS = ['tab', 'tablet', 'tablets', 'cap', 'capsule', 'capsules', 'syrup', 'syp', 'inj', 'injection', 'drops', 'gel', 'ointment', 'give', 'take', 'start'];

const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30 };

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

/** Match a spoken medicine name to the known list, tolerating small recognition errors. */
export function matchMedicine(name) {
  const n = name.toLowerCase().trim();
  if (!n) return { name: '', known: false };
  const exact = KNOWN_MEDICINES.find((m) => m === n || n.startsWith(`${m} `));
  if (exact) return { name: n, known: true };
  if (n.length >= 5) {
    let best = null;
    for (const m of KNOWN_MEDICINES) {
      const d = levenshtein(n.split(' ')[0], m);
      if (d <= 2 && (!best || d < best.d)) best = { m, d };
    }
    if (best) return { name: best.m, known: true, corrected: n !== best.m };
  }
  return { name: n, known: false };
}

/** Split dictation into one chunk per medicine ("..., next, ...", "and then", new lines). */
function splitLines(text) {
  return text
    .split(/\n|;|\bnext\b|\band then\b|\bthen\b|\bfollowed by\b|\balso\b/i)
    .map((s) => s.trim())
    .filter((s) => /[a-z]/i.test(s));
}

export function parseLine(raw) {
  let s = ` ${raw.toLowerCase().replace(/[.,]/g, ' ')} `.replace(/\s+/g, ' ');
  for (const [w, n] of Object.entries(WORD_NUM)) s = s.replace(new RegExp(`\\b${w}\\b`, 'g'), String(n));

  // Frequency
  let frequency = null;
  let sos = false;
  const pattern = s.match(/\b([01])\s*-\s*([01])\s*-\s*([01])\b/);
  if (pattern) frequency = Number(pattern[1]) + Number(pattern[2]) + Number(pattern[3]);
  else if (/\b(thrice|3 times|tds|tid)\b/.test(s)) frequency = 3;
  else if (/\b(twice|2 times|bd|bid)\b/.test(s)) frequency = 2;
  else if (/\b(4 times|qid)\b/.test(s)) frequency = 4;
  else if (/\b(once|1 time|od|daily|at night|bedtime|hs)\b/.test(s)) frequency = 1;
  if (/\b(sos|when needed|if needed|as needed)\b/.test(s)) sos = true;

  // Food timing
  let timing = 'any';
  if (/\b(after (food|meals?|eating|lunch|dinner|breakfast))\b/.test(s)) timing = 'after_food';
  else if (/\b(before (food|meals?|eating|lunch|dinner|breakfast)|empty stomach)\b/.test(s)) timing = 'before_food';

  // Duration
  let days = null;
  const dur = s.match(/\b(\d+)\s*(days?|weeks?|months?)\b/);
  if (dur) days = Number(dur[1]) * (dur[2].startsWith('week') ? 7 : dur[2].startsWith('month') ? 30 : 1);

  // Name = words before the first number or instruction keyword, minus form words.
  const stop = s.search(/\d|\b(once|twice|thrice|daily|after|before|for|sos|od|bd|tds|at night|when)\b/);
  const nameWords = (stop > 0 ? s.slice(0, stop) : s).trim().split(' ').filter((w) => w && !FORM_WORDS.includes(w));
  const match = matchMedicine(nameWords.join(' '));

  // Dose = first number (with unit) after the name, unless it is the day count.
  let dose = '';
  const afterName = stop > 0 ? s.slice(stop) : '';
  const doseMatch = afterName.match(/^\s*(\d+(?:\.\d+)?)\s*(mg|ml|mcg|g|iu)?\b/);
  if (doseMatch && !/^\s*\d+\s*(days?|weeks?|months?|times?)\b/.test(afterName)) dose = `${doseMatch[1]}${doseMatch[2] ? ` ${doseMatch[2]}` : ''}`;

  return {
    medicine: match.name.replace(/\b\w/g, (c) => c.toUpperCase()),
    dose,
    frequency,
    sos,
    timing,
    days,
    known: match.known,
    corrected: Boolean(match.corrected),
    raw: raw.trim(),
  };
}

export function parsePrescription(text) {
  return splitLines(String(text ?? '')).map(parseLine).filter((i) => i.medicine);
}

// ---------------------------------------------------------------- patient rendering
// Wording comes from the "prescription" section of server/templates/<lang>.json.
function timesText(n, lang) {
  // A language may give special wording for a count, e.g. English "twice a day" for 2.
  const special = TEMPLATES[lang]?.prescription?.[`times_${n}`];
  if (special) return special;
  return rxText('times', lang, { n: rxNumberWord(n, lang) });
}

export function renderItem(item, lang) {
  const parts = [`${item.medicine}${item.dose ? ` ${item.dose}` : ''}`];
  if (item.sos) parts.push(rxText('sos', lang));
  else if (item.frequency) parts.push(timesText(item.frequency, lang));
  if (item.timing !== 'any') parts.push(rxText(item.timing, lang));
  if (item.days) parts.push(rxText('days', lang, { d: item.days }));
  return parts.join(', ');
}

export const renderPrescription = (items, lang) => items.map((i) => renderItem(i, lang));
