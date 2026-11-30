// Turns engine slots into the structured, doctor-facing profile.
// Values are stored as ids and rendered per display language, so the doctor can switch
// between English and Hindi without re-running the intake.
import { RED_FLAG_LABELS } from './lexicon.js';
import { complaintLabel, symptomLabel, formatDuration } from './i18n.js';

const SUGGESTED = {
  cough: ['Contact with anyone who has TB?', 'Night sweats?', 'Smoking history?', 'Sputum colour?'],
  fever: ['Highest temperature recorded?', 'Travel or mosquito exposure?', 'Urine colour / burning?'],
  cold: ['Allergy history?', 'Ear pain or discharge?'],
  tooth: ['Last dental visit?', 'Bleeding gums?', 'Pain on biting?'],
  stomach: ['Blood in stool?', 'Recent outside food or water?', 'Pain location?'],
  head: ['Worst headache of life?', 'Neck stiffness?', 'Screen time / sleep?'],
  body: ['Morning stiffness?', 'Which joints?', 'Occupation / lifting?'],
  skin: ['New soap or detergent?', 'Family members itching?'],
  other: ['Onset and trigger?', 'Any similar episode before?'],
  followup: ['Which earlier problem got better? See earlier visits', 'Finished the full course of medicines?'],
};

const SEVERITY_LABELS = {
  mild: { en: 'Mild', hi: 'हल्की' },
  moderate: { en: 'Moderate', hi: 'मध्यम' },
  severe: { en: 'Severe', hi: 'बहुत ज़्यादा' },
};

/** Standard screening rules the doctor may want to act on. These are prompts, not diagnoses. */
function screeningFlags(slots) {
  const flags = [];
  const days = slots.duration?.days ?? 0;
  if (slots.categories.includes('cough') && days >= 14) flags.push('Cough for 2 weeks or more: meets the standard screening rule for a sputum test');
  if (slots.related.weight_loss === true) flags.push('Reports unexplained weight loss');
  if (slots.categories.includes('fever') && days >= 7) flags.push('Fever for 7 days or more');
  return flags;
}

export function buildProfile(state) {
  const { slots, redFlags, lang } = state;
  return {
    label: 'Patient-reported history',
    patientLang: lang,
    category: slots.category,
    categories: slots.categories,
    complaintText: slots.complaintText,
    duration: slots.duration,
    durationText: slots.durationText,
    severity: slots.severity,
    related: slots.related,
    relatedNotes: slots.relatedNotes ?? {},
    past: slots.past,
    meds: slots.meds,
    allergies: slots.allergies,
    age: slots.age,
    corrections: slots.corrections,
    redFlags,
    screening: screeningFlags(slots),
    suggestedQuestions: SUGGESTED[slots.category] ?? SUGGESTED.other,
  };
}

/** Render a stored profile for display in `lang` ('en' or 'hi'). */
export function renderProfile(p, lang = 'en') {
  const yes = Object.entries(p.related ?? {}).filter(([, v]) => v === true)
    .map(([id]) => (p.relatedNotes?.[id] ? `${symptomLabel(id, lang)} (“${p.relatedNotes[id]}”)` : symptomLabel(id, lang)));
  const no = Object.entries(p.related ?? {}).filter(([, v]) => v === false).map(([id]) => symptomLabel(id, lang));
  return {
    label: lang === 'hi' ? 'मरीज़ द्वारा बताया गया इतिहास' : p.label,
    chiefComplaint: (p.categories ?? []).map((c) => complaintLabel(c, lang)).join(' + ') || p.complaintText || '—',
    patientWords: p.complaintText,
    duration: p.duration ? formatDuration(p.duration, lang) : (p.durationText ?? '—'),
    severity: p.severity ? (SEVERITY_LABELS[p.severity]?.[lang] ?? SEVERITY_LABELS[p.severity]?.en ?? p.severity) : '—',
    symptomsPresent: yes,
    symptomsAbsent: no,
    pastIllness: p.past ? (p.past.conditions?.length ? `${p.past.conditions.join(', ')} (“${p.past.text}”)` : p.past.text) : '—',
    medicines: p.meds ?? '—',
    allergies: p.allergies ?? '—',
    age: p.age ?? '—',
    corrections: p.corrections ?? [],
    redFlags: (p.redFlags ?? []).map((f) => RED_FLAG_LABELS[f] ?? f),
    screening: p.screening ?? [],
    suggestedQuestions: p.suggestedQuestions ?? [],
  };
}

/** Short English summary the doctor can listen to (about 30 seconds). */
export function spokenSummary(p) {
  const r = renderProfile(p, 'en');
  const parts = [`${r.chiefComplaint} for ${r.duration}.`];
  if (r.symptomsPresent.length) parts.push(`Also reports ${r.symptomsPresent.join(', ')}.`);
  if (r.symptomsAbsent.length) parts.push(`Denies ${r.symptomsAbsent.join(', ')}.`);
  if (r.severity !== '—') parts.push(`Severity ${r.severity}.`);
  parts.push(`Past illness: ${p.past?.conditions?.join(', ') || p.past?.text || 'not stated'}.`);
  parts.push(`Current medicines: ${r.medicines}. Allergies: ${r.allergies}.`);
  if (r.age !== '—') parts.push(`Age ${r.age}.`);
  if (r.redFlags.length) parts.push(`Warning: ${r.redFlags.join(', ')}.`);
  if (r.screening.length) parts.push(r.screening.join('. ') + '.');
  return parts.join(' ');
}
