// Multilingual keyword lexicons used by the rule-based intake engine.
// Every list mixes native script and romanised forms, because speech recognisers
// return either depending on the locale and on how the patient mixes languages.

/** Normalise text so lexicon matching is tolerant of nukta, chandrabindu and case. */
export function normalize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFC')
    .replace(/़/g, '') // Devanagari nukta (ज़ → ज)
    .replace(/ँ/g, 'ं') // chandrabindu → anusvara (हाँ → हां)
    .replace(/[’']/g, '')
    .replace(/[.,!?;:।|"()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokens(text) {
  return normalize(text).split(' ').filter(Boolean);
}

const isAscii = (s) => /^[\x00-\x7f]+$/.test(s);
// Short words must match a whole token: "sir" must not fire inside "sirf", nor "না" inside "নাম".
const wholeWordOnly = (k) => !k.includes(' ') && (isAscii(k) ? k.length <= 4 : k.length <= 2);

/**
 * True when `keyword` occurs in `text`. Short ASCII keywords ("sir", "pet", "ha") must
 * match a whole token so they don't fire inside longer words ("sirf", "petrol").
 */
export function hasKeyword(text, keyword) {
  const t = normalize(text);
  const k = normalize(keyword);
  if (!k) return false;
  if (wholeWordOnly(k)) return tokens(t).includes(k);
  return t.includes(k);
}

export const hasAny = (text, list) => list.some((k) => hasKeyword(text, k));

/** Position of the first keyword match, or -1. Used to pick the earliest of yes/no. */
function firstIndex(text, list) {
  const t = normalize(text);
  let best = -1;
  for (const k of list) {
    const nk = normalize(k);
    let idx;
    if (wholeWordOnly(nk)) {
      const toks = t.split(' ');
      const ti = toks.indexOf(nk);
      idx = ti < 0 ? -1 : toks.slice(0, ti).join(' ').length;
    } else idx = t.indexOf(nk);
    if (idx >= 0 && (best < 0 || idx < best)) best = idx;
  }
  return best;
}

// ---------------------------------------------------------------- complaints
export const COMPLAINTS = {
  cough: ['khansi', 'khaansi', 'khasi', 'khaasi', 'खांसी', 'खासी', 'खोकला', 'cough', 'இருமல்', 'কাশি'],
  fever: ['bukhar', 'bukhaar', 'बुखार', 'fever', 'taap', 'ताप', 'ज्वर', 'காய்ச்சல்', 'জ্বর'],
  tooth: ['daant', 'dant', 'दांत', 'दात', 'tooth', 'teeth', 'toothache', 'பல்', 'দাঁত', 'দাত'],
  stomach: ['पेट', 'pet dard', 'pet me', 'pet mein', 'stomach', 'belly', 'loose motion', 'dast', 'दस्त', 'ulti', 'उल्टी', 'vomit', 'पोट', 'வயிறு', 'வயிற்று', 'পেট'],
  head: ['sir dard', 'sar dard', 'sir me', 'sir mein', 'सिर', 'सिरदर्द', 'headache', 'head', 'डोके', 'डोकं', 'தலை', 'মাথা'],
  cold: ['zukam', 'jukam', 'जुकाम', 'sardi', 'सर्दी', 'cold', 'runny nose', 'சளி', 'সর্দি'],
  body: ['joint', 'ghutna', 'ghutne', 'घुटन', 'kamar', 'कमर', 'back pain', 'body pain', 'badan', 'बदन', 'सांधे', 'पाठ', 'மூட்டு', 'முதுகு', 'গাঁট', 'কোমর'],
  skin: ['khujli', 'खुजली', 'rash', 'itching', 'दाने', 'खाज', 'அரிப்பு', 'চুলকানি'],
};

/** All complaint categories mentioned, in the order they appear in the text. */
export function detectCategories(text) {
  return Object.entries(COMPLAINTS)
    .map(([cat, words]) => [cat, firstIndex(text, words)])
    .filter(([, i]) => i >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([cat]) => cat);
}

// ---------------------------------------------------------------- red flags
export const RED_FLAGS = {
  chest_pain: ['chest pain', 'chest', 'seene', 'seena', 'सीने', 'सीना', 'छाती', 'chhati', 'chhaati', 'नेञ्चु', 'நெஞ்சு', 'நெஞ்சுவலி', 'বুকে ব্যথা', 'বুকে', 'छातीत'],
  breathless: ['saans', 'sans phool', 'सांस', 'breathless', 'cant breathe', 'can not breathe', 'short of breath', 'breathing problem', 'श्वास', 'दम घुट', 'மூச்சு', 'শ্বাস'],
  blood: ['khoon', 'खून', 'blood', 'रक्त', 'ரத்தம்', 'இரத்தம்', 'রক্ত'],
  fainting: ['behosh', 'बेहोश', 'faint', 'fainted', 'unconscious', 'बेशुद्ध', 'மயக்கம்', 'অজ্ঞান'],
  one_side_weakness: ['lakwa', 'लकवा', 'paralysis', 'ek taraf', 'एक तरफ', 'one side weak', 'अर्धांगवायू', 'பக்கவாதம்', 'পক্ষাঘাত'],
  suicidal: ['suicide', 'marna chahta', 'marna chahti', 'मरना चाहता', 'मरना चाहती', 'khudkushi', 'आत्महत्या', 'जीना नहीं', 'தற்கொலை', 'আত্মহত্যা'],
};

export const RED_FLAG_LABELS = {
  chest_pain: 'Chest pain',
  breathless: 'Difficulty breathing',
  blood: 'Bleeding / blood in cough',
  fainting: 'Fainting',
  one_side_weakness: 'One-sided weakness',
  suicidal: 'Suicidal thoughts',
};

// Phrases that contain a red-flag word but are not emergencies.
const RED_FLAG_EXCEPTIONS = ['blood pressure', 'blood sugar', 'ब्लड प्रेशर', 'ब्लड शुगर', 'रक्तचाप', 'রক্তচাপ'];

export function detectRedFlags(text) {
  let t = normalize(text);
  for (const e of RED_FLAG_EXCEPTIONS) t = t.split(normalize(e)).join(' ');
  return Object.entries(RED_FLAGS)
    .filter(([, words]) => hasAny(t, words))
    .map(([id]) => id);
}

// ---------------------------------------------------------------- yes / no
const YES = ['haan', 'han', 'haa', 'ha', 'ji', 'जी', 'हां', 'हा', 'हो', 'yes', 'yeah', 'yep', 'sahi', 'सही', 'correct', 'right', 'theek', 'ठीक', 'बरोबर', 'ஆம்', 'ஆமா', 'ஆமாம்', 'சரி', 'হ্যাঁ', 'হাঁ', 'ঠিক'];
const NO = ['nahi', 'nahin', 'nahee', 'नहीं', 'नही', 'no', 'nope', 'not', 'नाही', 'नको', 'இல்லை', 'இல்ல', 'না', 'নেই'];
const DONT_KNOW = ['pata nahi', 'pata nahin', 'पता नहीं', 'पता नही', 'dont know', 'do not know', 'not sure', 'माहीत नाही', 'माहित नाही', 'தெரியாது', 'জানি না'];

/** Returns 'yes' | 'no' | 'dontknow' | null. */
export function parseYesNo(text) {
  if (hasAny(text, DONT_KNOW)) return 'dontknow';
  const y = firstIndex(text, YES);
  const n = firstIndex(text, NO);
  if (y < 0 && n < 0) return null;
  if (y < 0) return 'no';
  if (n < 0) return 'yes';
  return y <= n ? 'yes' : 'no';
}

// "None" style answers for history questions ("koi nahi", "nothing").
const NONE = ['koi nahi', 'कोई नहीं', 'कुछ नहीं', 'kuch nahi', 'nothing', 'none', 'no', 'nahi', 'नहीं', 'नाही', 'काही नाही', 'இல்லை', 'எதுவும் இல்லை', 'না', 'কিছু না', 'নেই'];
export const isNone = (text) => {
  const toks = tokens(text);
  return toks.length <= 3 && hasAny(text, NONE);
};

// ---------------------------------------------------------------- severity
const SEVERITY = {
  severe: ['bahut', 'बहुत', 'zyada', 'jyada', 'ज्यादा', 'severe', 'very', 'tez', 'तेज', 'अधिक', 'खूप', 'जास्त', 'ரொம்ப', 'அதிகம்', 'மிக', 'খুব', 'বেশি'],
  moderate: ['medium', 'beech', 'बीच', 'मध्यम', 'moderate', 'normal', 'நடுத்தர', 'சுமார்', 'মাঝারি'],
  mild: ['thoda', 'halka', 'हल्का', 'थोड़ा', 'थोडा', 'कम', 'mild', 'little', 'less', 'slight', 'கொஞ்சம்', 'லேசா', 'একটু', 'অল্প', 'কম'],
};

export function parseSeverity(text) {
  // Only digits count here: number words like "a" or "do" are too common in speech.
  const d = asciiDigits(normalize(text)).match(/\b\d+\b/);
  const n = d ? Number(d[0]) : null;
  if (n != null && n >= 0 && n <= 10) return n >= 7 ? 'severe' : n >= 4 ? 'moderate' : 'mild';
  for (const level of ['severe', 'moderate', 'mild']) if (hasAny(text, SEVERITY[level])) return level;
  return null;
}

// ---------------------------------------------------------------- numbers
const DIGIT_SETS = ['०१२३४५६७८९', '০১২৩৪৫৬৭৮৯', '௦௧௨௩௪௫௬௭௮௯'];

function asciiDigits(text) {
  let out = text;
  for (const set of DIGIT_SETS) [...set].forEach((d, i) => { out = out.split(d).join(String(i)); });
  return out;
}

const NUMBER_WORDS = {
  1: ['one', 'a', 'an', 'ek', 'एक', 'ஒரு', 'ஒன்று', 'এক'],
  2: ['two', 'do', 'दो', 'दोन', 'இரண்டு', 'ரெண்டு', 'দুই', 'দু'],
  3: ['three', 'teen', 'tin', 'तीन', 'மூன்று', 'மூணு', 'তিন'],
  4: ['four', 'char', 'chaar', 'चार', 'நான்கு', 'நாலு', 'চার'],
  5: ['five', 'paanch', 'panch', 'पांच', 'पाच', 'ஐந்து', 'அஞ்சு', 'পাঁচ'],
  6: ['six', 'chhe', 'chah', 'छह', 'छः', 'सहा', 'ஆறு', 'ছয়'],
  7: ['seven', 'saat', 'सात', 'ஏழு', 'সাত'],
  8: ['eight', 'aath', 'आठ', 'எட்டு', 'আট'],
  9: ['nine', 'nau', 'नौ', 'नऊ', 'ஒன்பது', 'নয়'],
  10: ['ten', 'das', 'दस', 'दहा', 'பத்து', 'দশ'],
  15: ['fifteen', 'pandrah', 'पंद्रह', 'पंधरा', 'பதினைந்து', 'পনেরো'],
  20: ['twenty', 'bees', 'बीस', 'वीस', 'இருபது', 'কুড়ি'],
};

/** First number in the text, from digits in any Indian script or from number words. */
export function parseNumber(text) {
  const digits = asciiDigits(normalize(text)).match(/\d+(\.\d+)?/);
  if (digits) return Number(digits[0]);
  const toks = tokens(text);
  for (const tok of toks) {
    for (const [n, words] of Object.entries(NUMBER_WORDS)) {
      if (words.some((w) => normalize(w) === tok)) return Number(n);
    }
  }
  return null;
}

// ---------------------------------------------------------------- durations
const UNITS = {
  day: ['din', 'dino', 'dinon', 'दिन', 'दिवस', 'day', 'days', 'நாள', 'நாட்க', 'দিন'],
  week: ['hafta', 'hafte', 'hafton', 'हफ्त', 'हप्त', 'सप्ताह', 'आठवड', 'week', 'weeks', 'வாரம', 'வார', 'সপ্তাহ'],
  month: ['mahina', 'mahine', 'महीन', 'महिन', 'month', 'months', 'மாதம', 'மாச', 'মাস'],
  year: ['saal', 'sal', 'साल', 'वर्ष', 'year', 'years', 'வருட', 'ஆண்டு', 'বছর'],
};
const SINCE_YESTERDAY = ['kal se', 'कल से', 'yesterday', 'काल पासून', 'நேற்று', 'কাল থেকে', 'গতকাল'];

/** Parse "teen hafte se", "3 days", "இரண்டு வாரமாக" → { value, unit, days } or null. */
export function parseDuration(text) {
  if (hasAny(text, SINCE_YESTERDAY)) return { value: 1, unit: 'day', days: 1 };
  const unitHit = Object.entries(UNITS).find(([, words]) => words.some((w) => normalize(text).includes(normalize(w))));
  if (!unitHit) return null;
  const unit = unitHit[0];
  const value = parseNumber(text) ?? 1; // "a week", "hafte bhar"
  if (value <= 0 || value > 100) return null;
  const factor = { day: 1, week: 7, month: 30, year: 365 }[unit];
  return { value, unit, days: value * factor };
}

export function parseAge(text) {
  const n = parseNumber(text);
  return n != null && n > 0 && n <= 120 ? Math.round(n) : null;
}

// ---------------------------------------------------------------- history
export const CONDITIONS = {
  Diabetes: ['sugar', 'शुगर', 'diabetes', 'मधुमेह', 'சர்க்கரை', 'சுகர்', 'সুগার', 'ডায়াবেটিস'],
  'High BP': ['bp', 'बीपी', 'blood pressure', 'ब्लड प्रेशर', 'रक्तचाप', 'பிபி', 'ரத்த அழுத்தம்', 'প্রেসার', 'রক্তচাপ'],
  'TB (past)': ['tb', 'टीबी', 'tuberculosis', 'क्षय', 'காசநோய்', 'டிபி', 'টিবি', 'যক্ষ্মা'],
  Asthma: ['asthma', 'दमा', 'अस्थमा', 'ஆஸ்துமா', 'হাঁপানি'],
  Thyroid: ['thyroid', 'थायराइड', 'தைராய்டு', 'থাইরয়েড'],
  'Heart disease': ['heart', 'दिल', 'हृदय', 'இதய', 'হার্ট'],
};

export function detectConditions(text) {
  return Object.entries(CONDITIONS)
    .filter(([, words]) => hasAny(text, words))
    .map(([name]) => name);
}
