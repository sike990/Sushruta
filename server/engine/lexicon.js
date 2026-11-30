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
// Order matters: "don't know" and "not at all" are checked before plain yes/no, and
// "not much" / "a little" before "no", because they contain a negation but mean "yes, a bit".
const DONT_KNOW = ['pata nahi', 'pata nahin', 'pta nahi', 'पता नहीं', 'पता नही', 'मालूम नहीं', 'maloom nahi', 'याद नहीं', 'yaad nahi',
  'कह नहीं सकता', 'कह नहीं सकती', 'shayad', 'शायद', 'maybe', 'may be', 'not sure', 'dont know', 'do not know', 'no idea',
  'माहीत नाही', 'माहित नाही', 'आठवत नाही', 'தெரியாது', 'தெரியலை', 'জানি না', 'মনে নেই'];
const STRONG_NO = ['bilkul nahi', 'बिल्कुल नहीं', 'बिलकुल नहीं', 'kabhi nahi', 'कभी नहीं', 'zara bhi nahi', 'jara bhi nahi', 'ज़रा भी नहीं', 'जरा भी नहीं',
  'थोड़ा भी नहीं', 'थोडा भी नहीं', 'ekdum nahi', 'एकदम नहीं', 'not at all', 'never', 'no no', 'अजिबात नाही', 'कधीच नाही',
  'சுத்தமா இல்லை', 'ஒருபோதும் இல்லை', 'একদম না', 'কখনো না'];
const PARTIAL_YES = ['zyada nahi', 'jyada nahi', 'ज्यादा नहीं', 'बहुत नहीं', 'bahut nahi', 'not much', 'not a lot', 'not too much',
  'थोड़ा', 'थोडा', 'thoda', 'thora', 'हल्का', 'हल्की', 'halka', 'thoda sa', 'kabhi kabhi', 'कभी कभी', 'कभी-कभी', 'कभी कभार',
  'sometimes', 'occasionally', 'a little', 'little bit', 'slightly', 'a bit', 'थोडं', 'कधी कधी', 'जास्त नाही',
  'கொஞ்சம்', 'சில நேரம்', 'அப்பப்போ', 'একটু', 'মাঝে মাঝে', 'বেশি না'];
const YES = ['haan', 'han', 'haa', 'ha', 'haanji', 'haji', 'ji', 'जी', 'हां', 'हांजी', 'हा', 'हो', 'होय', 'yes', 'yeah', 'yep', 'yup',
  'sahi', 'सही', 'correct', 'right', 'theek', 'ठीक', 'bilkul', 'बिल्कुल', 'zaroor', 'ज़रूर', 'of course', 'बरोबर',
  'ஆம்', 'ஆமா', 'ஆமாம்', 'சரி', 'இருக்கு', 'হ্যাঁ', 'হাঁ', 'ঠিক', 'আছে'];
const NO = ['nahi', 'nahin', 'nahee', 'nhi', 'nai', 'नहीं', 'नही', 'no', 'nope', 'nah', 'not', 'dont', 'doesnt', 'didnt', 'नाही', 'नको', 'नाय',
  'இல்லை', 'இல்ல', 'না', 'নেই', 'নাহ'];
// A statement with no yes/no word and no negation ("खांसी में खून आता है") still affirms.
const AFFIRMING_ENDINGS = ['है', 'हैं', 'था', 'थी', 'रहा', 'रही', 'होता', 'होती', 'आता', 'आती', 'लगता', 'लगती', 'हुआ', 'हुई',
  'आहे', 'येते', 'होते', 'it does', 'i do', 'i have', 'there is', 'comes', 'happens',
  'வருது', 'இருக்கு', 'ஆகுது', 'আছে', 'হয়', 'আসে'];

/** "Yes, a little / sometimes" answers. The intake notes them so the doctor sees the nuance. */
export const isPartialYes = (text) => !hasAny(text, STRONG_NO) && hasAny(text, PARTIAL_YES);

/** Returns 'yes' | 'no' | 'dontknow' | null. */
export function parseYesNo(text) {
  if (hasAny(text, DONT_KNOW)) return 'dontknow';
  if (hasAny(text, STRONG_NO)) return 'no';
  if (hasAny(text, PARTIAL_YES)) return 'yes';
  const y = firstIndex(text, YES);
  const n = firstIndex(text, NO);
  if (y < 0 && n < 0) return hasAny(text, AFFIRMING_ENDINGS) ? 'yes' : null;
  if (y < 0) return 'no';
  if (n < 0) return 'yes';
  return y <= n ? 'yes' : 'no';
}

// ---------------------------------------------------------------- "no problem" / "already cured"
const NO_PROBLEM = ['कोई तकलीफ नहीं', 'कुछ तकलीफ नहीं', 'तकलीफ नहीं है', 'कोई दिक्कत नहीं', 'कोई परेशानी नहीं', 'कुछ नहीं हुआ',
  'ठीक हो गया', 'ठीक हो गई', 'ठीक हो गए', 'ठीक हूं', 'ठीक हूँ', 'अब ठीक', 'सही हो गया', 'सही हो गई', 'आराम है', 'आराम हो गया',
  'koi takleef nahi', 'kuch nahi hai', 'theek ho gaya', 'theek ho gayi', 'thik ho gaya', 'ab theek', 'aaram hai',
  'no problem', 'nothing wrong', 'i am fine', 'im fine', 'i am okay', 'cured', 'recovered', 'got better', 'feeling better', 'all good',
  'बरा झालो', 'बरी झाले', 'बरा झाला', 'काही त्रास नाही', 'சரியாகிவிட்டது', 'சரியாயிடுச்சு', 'ஒன்றும் இல்லை', 'பிரச்சனை இல்லை',
  'সেরে গেছে', 'ভালো আছি', 'কোনো সমস্যা নেই'];

const NOTHING_ELSE = ['और कुछ नहीं', 'aur kuch nahi', 'बस इतना', 'bas itna', 'bas', 'बस', 'nothing else', 'that is all', 'thats all',
  'आणखी काही नाही', 'வேறு எதுவும் இல்லை', 'আর কিছু না'];
export const saysNothingElse = (text) => hasAny(text, NOTHING_ELSE);

/** The patient says they have no complaint, or that the earlier one is cured. */
export const saysNoProblem = (text) => hasAny(text, NO_PROBLEM);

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

const FRACTION_WORDS = { 1.5: ['dedh', 'derh', 'डेढ़', 'डेढ', 'दीड', 'ডেড়'], 2.5: ['dhai', 'ढाई', 'अडीच', 'আড়াই'] };

function wordNumber(tok) {
  for (const [n, words] of Object.entries({ ...NUMBER_WORDS, ...FRACTION_WORDS })) {
    if (words.some((w) => normalize(w) === tok)) return Number(n);
  }
  return null;
}

/**
 * The number the patient meant. Digits in any Indian script, number words, "डेढ़" / "ढाई".
 * A range ("2-3 दिन", "दो तीन दिन", "2 से 3") gives the larger value, the safer reading for a doctor.
 */
export function parseNumber(text) {
  const t = asciiDigits(normalize(text));
  const range = t.match(/(\d+(?:\.\d+)?)\s*(?:–|से|to|or|ya|या|ते)?\s+(\d+(?:\.\d+)?)/); // normalize() turned '-' into a space
  if (range) return Math.max(Number(range[1]), Number(range[2]));
  const digits = t.match(/\d+(\.\d+)?/);
  if (digits) return Number(digits[0]);
  const toks = tokens(text);
  for (let i = 0; i < toks.length; i++) {
    const n = wordNumber(toks[i]);
    if (n == null) continue;
    const next = toks[i + 1] ? wordNumber(toks[i + 1]) : null;
    return next != null && next > n ? next : n; // "do teen" → 3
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
const SINCE_YESTERDAY = ['kal se', 'कल से', 'kal raat', 'कल रात', 'yesterday', 'काल पासून', 'நேற்று', 'কাল থেকে', 'গতকাল'];
const SINCE_DAY_BEFORE = ['parso', 'परसों', 'day before yesterday', 'परवा', 'நேற்று முன்தினம்', 'পরশু'];
const SINCE_TODAY = ['aaj se', 'आज से', 'aaj subah', 'आज सुबह', 'since morning', 'since today', 'this morning', 'आज सकाळ', 'இன்று காலை', 'আজ সকাল'];

/** Parse "teen hafte se", "3 days", "இரண்டு வாரமாக" → { value, unit, days } or null. */
export function parseDuration(text) {
  if (hasAny(text, SINCE_DAY_BEFORE)) return { value: 2, unit: 'day', days: 2 };
  if (hasAny(text, SINCE_YESTERDAY) || hasAny(text, SINCE_TODAY)) return { value: 1, unit: 'day', days: 1 };
  const unitHit = Object.entries(UNITS).find(([, words]) => words.some((w) => normalize(text).includes(normalize(w))));
  if (!unitHit) return null;
  const unit = unitHit[0];
  const value = parseNumber(text) ?? 1; // "a week", "hafte bhar"
  if (value <= 0 || value > 100) return null;
  const factor = { day: 1, week: 7, month: 30, year: 365 }[unit];
  return { value, unit, days: Math.round(value * factor) };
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
