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

// Hindi versions of the doctor's suggested questions (shown in the हिन्दी view).
const SUGGESTED_HI = {
  'Contact with anyone who has TB?': 'किसी टीबी मरीज़ के संपर्क में रहे?', 'Night sweats?': 'रात को पसीना आता है?',
  'Smoking history?': 'धूम्रपान करते हैं?', 'Sputum colour?': 'बलगम का रंग?',
  'Highest temperature recorded?': 'सबसे ज़्यादा कितना बुखार नापा?', 'Travel or mosquito exposure?': 'कहीं यात्रा या मच्छरों से संपर्क?',
  'Urine colour / burning?': 'पेशाब का रंग / जलन?', 'Allergy history?': 'एलर्जी का इतिहास?', 'Ear pain or discharge?': 'कान में दर्द या पानी?',
  'Last dental visit?': 'पिछली बार दांत कब दिखाए?', 'Bleeding gums?': 'मसूड़ों से खून?', 'Pain on biting?': 'चबाने पर दर्द?',
  'Blood in stool?': 'मल में खून?', 'Recent outside food or water?': 'हाल में बाहर का खाना या पानी?', 'Pain location?': 'दर्द कहाँ है?',
  'Worst headache of life?': 'अब तक का सबसे तेज़ सिरदर्द?', 'Neck stiffness?': 'गर्दन में अकड़न?', 'Screen time / sleep?': 'स्क्रीन टाइम / नींद?',
  'Morning stiffness?': 'सुबह जकड़न?', 'Which joints?': 'कौन से जोड़?', 'Occupation / lifting?': 'काम / भारी सामान उठाना?',
  'New soap or detergent?': 'नया साबुन या डिटर्जेंट?', 'Family members itching?': 'घर में और किसी को खुजली?',
  'Onset and trigger?': 'कब और कैसे शुरू हुआ?', 'Any similar episode before?': 'पहले भी ऐसा हुआ है?',
  'Which earlier problem got better? See earlier visits': 'कौन सी पुरानी तकलीफ़ ठीक हुई? पिछली विज़िट देखें',
  'Finished the full course of medicines?': 'दवा का पूरा कोर्स किया?',
};
const VALUE_HI = { None: 'कोई नहीं', "Doesn't know": 'पता नहीं' };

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
    pastIllness: p.past ? (p.past.conditions?.length ? `${p.past.conditions.join(', ')} (“${p.past.text}”)` : (lang === 'hi' ? VALUE_HI[p.past.text] ?? p.past.text : p.past.text)) : '—',
    medicines: (lang === 'hi' ? VALUE_HI[p.meds] : null) ?? p.meds ?? '—',
    allergies: (lang === 'hi' ? VALUE_HI[p.allergies] : null) ?? p.allergies ?? '—',
    age: p.age ?? '—',
    corrections: p.corrections ?? [],
    redFlags: (p.redFlags ?? []).map((f) => RED_FLAG_LABELS[f] ?? f).map((f) => (lang === 'hi' ? HI.redFlags[f] ?? f : f)),
    screening: (p.screening ?? []).map((f) => (lang === 'hi' ? HI.screening[f] ?? f : f)),
    suggestedQuestions: (p.suggestedQuestions ?? []).map((q) => (lang === 'hi' ? SUGGESTED_HI[q] ?? q : q)),
  };
}

// Hindi versions of the fixed English strings, so the Hindi view and summary are fully Hindi.
const HI = {
  redFlags: {
    'Chest pain': 'सीने में दर्द', 'Difficulty breathing': 'सांस में तकलीफ़', 'Bleeding / blood in cough': 'खून आना',
    Fainting: 'बेहोशी', 'One-sided weakness': 'एक तरफ़ कमज़ोरी', 'Suicidal thoughts': 'आत्महत्या के विचार',
  },
  screening: {
    'Cough for 2 weeks or more: meets the standard screening rule for a sputum test': '2 हफ्ते या ज़्यादा से खांसी: बलगम जांच का सामान्य नियम लागू होता है',
    'Reports unexplained weight loss': 'बिना वजह वज़न कम होना बताया',
    'Fever for 7 days or more': '7 दिन या ज़्यादा से बुखार',
  },
  values: { None: 'कोई नहीं', "Doesn't know": 'पता नहीं', '—': 'नहीं बताया' },
};

/** Short summary the doctor can listen to (about 30 seconds), in English or Hindi. */
export function spokenSummary(p, lang = 'en') {
  const r = renderProfile(p, lang);
  if (lang === 'hi') {
    const v = (x) => HI.values[x] ?? x;
    const parts = [`${r.chiefComplaint}, ${r.duration} से।`];
    if (r.symptomsPresent.length) parts.push(`साथ में: ${r.symptomsPresent.join(', ')}।`);
    // Said as "X की शिकायत नहीं है": a leading "नहीं है:" sounds like a stray "no" when spoken.
    if (r.symptomsAbsent.length) parts.push(`${r.symptomsAbsent.join(', ')} की शिकायत नहीं है।`);
    if (r.severity !== '—') parts.push(`तकलीफ़: ${r.severity}।`);
    parts.push(`पुरानी बीमारी: ${v(p.past?.conditions?.join(', ') || p.past?.text || '—')}।`);
    parts.push(`चल रही दवाएँ: ${v(r.medicines)}। एलर्जी: ${v(r.allergies)}।`);
    if (r.age !== '—') parts.push(`उम्र ${r.age} साल।`);
    if (r.redFlags.length) parts.push(`चेतावनी: ${r.redFlags.map((f) => HI.redFlags[f] ?? f).join(', ')}।`);
    if (r.screening.length) parts.push(`${r.screening.map((f) => HI.screening[f] ?? f).join('। ')}।`);
    return parts.join(' ');
  }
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
