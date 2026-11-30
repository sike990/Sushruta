// Turns the optional AI reader's structured verdict into text the rule engine already
// understands. The AI never speaks to the patient: it only classifies an answer into fixed
// options, and the engine still chooses every question from server/templates/.
import { parseYesNo, parseDuration, parseAge, parseSeverity, detectCategories } from './lexicon.js';

export const UNCLEAR = '(unclear answer)';

const CATEGORY_WORDS = {
  cough: 'cough', fever: 'fever', tooth: 'toothache', stomach: 'stomach pain', head: 'headache',
  cold: 'cold', body: 'body pain', skin: 'rash',
};

/** Can the rules already read this answer for what the engine expects? */
export function rulesUnderstand(expect, text) {
  switch (expect) {
    case 'complaint': return detectCategories(text).length > 0;
    case 'yesno': case 'confirm_duration': case 'confirm_age': return parseYesNo(text) != null;
    case 'duration': return parseDuration(text) != null;
    case 'age': return parseAge(text) != null;
    case 'severity': return parseSeverity(text) != null;
    default: return true;
  }
}

const durationText = (ai) => (ai.duration_value ? `${ai.duration_value} ${ai.duration_unit ?? 'day'}s` : '');
const yesNoWord = (v) => ({ yes: 'yes', no: 'no', dontknow: 'dont know' }[v] ?? '');

/**
 * @param {string} expect from intake.expecting()
 * @param {object} ai the AI verdict (see ANSWER_SCHEMA in server/ai.js)
 * @param {string} original what the patient actually said
 * @returns {string} text to feed into the engine
 */
export function canonicalAnswer(expect, ai, original) {
  if (!ai) return original;
  if (!ai.relevant) return UNCLEAR; // "माइकल जैक्सन 3 दिन से सो रहा है" → ask again
  // Keep the patient's own words whenever the rules can read them: they carry nuance
  // ("ज़्यादा नहीं") that a single canonical word would lose.
  if (rulesUnderstand(expect, original)) return original;
  switch (expect) {
    case 'complaint':
      if (ai.no_problem) return 'no problem';
      return [ai.complaint_categories.map((c) => CATEGORY_WORDS[c]).filter(Boolean).join(' and '),
        ai.duration_value ? `for ${durationText(ai)}` : ''].join(' ').trim() || original;
    case 'yesno': return yesNoWord(ai.yes_no) || original;
    case 'confirm_duration': return [yesNoWord(ai.yes_no), durationText(ai)].join(' ').trim() || original;
    case 'confirm_age': return [yesNoWord(ai.yes_no), ai.age ?? ''].join(' ').trim() || original;
    case 'duration': return durationText(ai) || original;
    case 'age': return ai.age ? String(ai.age) : original;
    case 'severity': return ai.severity ?? original;
    default: return original;
  }
}
