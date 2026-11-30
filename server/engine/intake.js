// Rule-based intake engine: a slot-filling state machine that asks one question at a time.
// It never diagnoses: it can only ask questions from the fixed bank in server/templates/.
import {
  detectCategories, detectRedFlags, parseYesNo, parseDuration, parseAge,
  parseSeverity, detectConditions, isNone, isPartialYes, saysNoProblem, saysNothingElse,
} from './lexicon.js';
import { t, options, formatDuration, PLANS, RED_FLAG_ON_YES, complaintLabel, symptomQuestion, symptomLabel, ageUnit } from './i18n.js';

const LOW_CONFIDENCE = 0.4;
const MAX_NOISE_RETRIES = 2;

export function newState(lang) {
  return {
    lang,
    phase: 'complaint', // complaint | no_problem | ask | confirm | summary | correction | done | urgent
    plan: [],
    idx: 0,
    pending: null, // { slot: 'duration' | 'age', value }
    noiseRetries: 0,
    rephrased: false,
    slots: {
      complaintText: '', categories: [], category: null, duration: null, durationText: null,
      severity: null, related: {}, relatedNotes: {}, past: null, meds: null, allergies: null, age: null,
      corrections: [],
    },
    redFlags: [],
  };
}

export const greeting = (lang) => ({ text: t('greet', lang), kind: 'question' });

function buildPlan(category) {
  const p = PLANS[category] ?? PLANS.other;
  return ['duration', ...(p.severity ? ['severity'] : []), ...p.related.map((r) => `rel:${r}`), 'past', 'meds', 'allergy', 'age'];
}

const isYesNoStep = (step) => step?.startsWith('rel:');

/** What kind of answer the engine is waiting for. Used by the optional AI reader. */
export function expecting(state) {
  if (state.phase === 'complaint') return 'complaint';
  if (state.phase === 'no_problem' || state.phase === 'summary') return 'yesno';
  if (state.phase === 'correction') return 'free';
  if (state.phase === 'confirm') return state.pending?.slot === 'age' ? 'confirm_age' : 'confirm_duration';
  const step = state.plan[state.idx];
  if (isYesNoStep(step)) return 'yesno';
  if (step === 'duration' || step === 'age' || step === 'severity') return step;
  return 'free'; // past illness, medicines, allergies: kept word for word
}

function ask(state, simple = false) {
  const step = state.plan[state.idx];
  const { lang } = state;
  if (step === 'duration') return { text: t(simple ? 'duration_simple' : 'duration', lang), kind: 'question' };
  if (step === 'severity') return { text: t('severity', lang), kind: 'question', options: options(['mild', 'moderate', 'severe'], lang) };
  if (step === 'age') return { text: t(simple ? 'age_simple' : 'age', lang), kind: 'question' };
  if (step === 'past' || step === 'meds' || step === 'allergy') {
    return { text: t(step, lang), kind: 'question', options: options(['no', 'dontknow'], lang) };
  }
  const q = symptomQuestion(step.slice(4), lang);
  const text = simple ? `${t('retry_yesno', lang)} ${q}` : q;
  return { text, kind: 'question', options: options(['yes', 'no', 'dontknow'], lang) };
}

function confirmReply(state) {
  const { lang, pending } = state;
  const x = pending.slot === 'duration'
    ? formatDuration(pending.value, lang)
    : `${pending.value} ${ageUnit(lang)}`;
  return { text: t('confirm', lang, { x }), kind: 'confirm', options: options(['yes', 'no'], lang) };
}

export function summaryText(state) {
  const { lang, slots } = state;
  const positives = Object.entries(slots.related).filter(([, v]) => v === true).map(([id]) => symptomLabel(id, lang));
  const extra = slots.categories.slice(1).map((c) => complaintLabel(c, lang));
  const also = [...extra, ...positives];
  return t('summary', lang, {
    complaint: complaintLabel(slots.category, lang),
    duration: slots.duration ? formatDuration(slots.duration, lang) : '?',
    also: also.length ? t('summary_also', lang, { x: also.join(', ') }) : '',
    age: slots.age ? t('summary_age', lang, { x: String(slots.age) }) : '',
  });
}

function next(state) {
  state.idx += 1;
  state.rephrased = false;
  if (state.idx < state.plan.length) {
    state.phase = 'ask';
    return ask(state);
  }
  state.phase = 'summary';
  return { text: summaryText(state), kind: 'summary', options: options(['yes', 'no'], state.lang) };
}

function urgent(state, flags) {
  state.redFlags = [...new Set([...state.redFlags, ...flags])];
  state.phase = 'urgent';
  return { text: t('urgent', state.lang), kind: 'urgent' };
}

/** Ask once more in simpler words; the second time, accept "unknown" and move on. */
function rephraseOrSkip(state, slot, raw) {
  if (!state.rephrased) {
    state.rephrased = true;
    return ask(state, true);
  }
  state.slots[slot] = state.slots[slot] ?? `Unclear: "${raw}"`;
  return next(state);
}

/**
 * Process one patient answer. Returns the assistant reply; mutates `state`.
 * @param {object} state engine state from newState()
 * @param {string} text recognised speech (or typed / tapped text)
 * @param {number} [confidence] recogniser confidence 0..1, when available
 */
export function answer(state, text, confidence, { extraRedFlags = [] } = {}) {
  const { lang, slots } = state;
  if (state.phase === 'done' || state.phase === 'urgent') return { text: t(state.phase === 'done' ? 'done' : 'urgent', lang), kind: state.phase };

  // 1. Noise: empty or low-confidence speech is never guessed at.
  const clean = String(text ?? '').trim();
  if (!clean || (typeof confidence === 'number' && confidence > 0 && confidence < LOW_CONFIDENCE)) {
    state.noiseRetries += 1;
    const reply = { text: t('retry_noise', lang), kind: 'retry' };
    if (state.noiseRetries >= MAX_NOISE_RETRIES) {
      reply.options = isYesNoStep(state.plan[state.idx]) || state.phase === 'confirm' || state.phase === 'summary'
        ? options(['yes', 'no', 'dontknow'], lang)
        : options(['dontknow'], lang);
    }
    return reply;
  }
  state.noiseRetries = 0;

  // 2. Safety first: any red flag stops the interview. A plain "no" to a yes/no question
  // ("nahi, khoon nahi aata") repeats the symptom word but denies it, so it is not a flag.
  const deniedYesNo = (isYesNoStep(state.plan[state.idx]) && state.phase === 'ask' || state.phase === 'summary')
    && parseYesNo(clean) === 'no';
  // The optional AI reader may add flags the keyword lists missed; it can never remove one.
  const flags = deniedYesNo ? [] : [...new Set([...detectRedFlags(clean), ...extraRedFlags])];
  if (flags.length) {
    if (!slots.complaintText) slots.complaintText = clean; // keep the patient's own words for the doctor
    return urgent(state, flags);
  }

  // 3a. "No problem" / "already cured": ask once if there is anything else, else record a follow-up.
  if (state.phase === 'no_problem') {
    const cats = detectCategories(clean);
    const yn = parseYesNo(clean);
    if (cats.length && !saysNoProblem(clean)) { state.phase = 'complaint'; return answer(state, clean); }
    // "ठीक हो गई" contains a yes-word (ठीक) but means "nothing else", so check it first.
    if (yn === 'yes' && !saysNoProblem(clean) && !saysNothingElse(clean)) {
      state.phase = 'complaint'; state.rephrased = true;
      return { text: t('ask_new_problem', lang), kind: 'question' };
    }
    slots.category = 'followup';
    slots.categories = ['followup', ...slots.categories.filter((c) => c !== 'followup')];
    state.phase = 'done';
    return { text: t('followup_done', lang), kind: 'done' };
  }

  // 3. Opening complaint.
  if (state.phase === 'complaint') {
    const cats = detectCategories(clean);
    if (saysNoProblem(clean)) {
      slots.complaintText = slots.complaintText ? `${slots.complaintText} / ${clean}` : clean;
      slots.categories = cats; // remember what got better, e.g. "खांसी ठीक हो गई"
      state.phase = 'no_problem';
      return { text: t('no_problem', lang), kind: 'question', options: options(['yes', 'no'], lang) };
    }
    if (!cats.length && !state.rephrased) {
      state.rephrased = true;
      return { text: t('complaint_simple', lang), kind: 'question' };
    }
    slots.complaintText = slots.complaintText ? `${slots.complaintText} / ${clean}` : clean;
    slots.categories = cats.length ? cats : ['other'];
    slots.category = slots.categories[0];
    state.plan = buildPlan(slots.category);
    state.idx = 0;
    state.rephrased = false;
    const d = parseDuration(clean);
    if (d) {
      state.pending = { slot: 'duration', value: d };
      state.phase = 'confirm';
      return confirmReply(state);
    }
    state.phase = 'ask';
    return ask(state);
  }

  // 4. Read-back confirmation of a heard number.
  if (state.phase === 'confirm') {
    const { slot } = state.pending;
    const parse = slot === 'duration' ? parseDuration : parseAge;
    const yn = parseYesNo(clean);
    const corrected = parse(clean);
    if (corrected && (yn === 'no' || yn === null)) { // "nahi, do hafte" → confirm the new value
      state.pending.value = corrected;
      return confirmReply(state);
    }
    if (yn === 'yes' || yn === 'dontknow') {
      slots[slot] = state.pending.value;
      state.pending = null;
      // The duration may have been confirmed straight from the complaint, before its own step.
      if (slot === 'duration' && state.plan[state.idx] === 'duration') return next(state);
      if (slot === 'duration') { state.phase = 'ask'; return ask(state); }
      return next(state);
    }
    if (yn === 'no') {
      state.pending = null;
      state.phase = 'ask';
      state.rephrased = true;
      if (state.plan[state.idx] !== slot) state.idx = state.plan.indexOf(slot);
      return ask(state, true);
    }
    return { text: t('retry_yesno', lang), kind: 'confirm', options: options(['yes', 'no'], lang) };
  }

  // 5. Summary read-back.
  if (state.phase === 'summary' || state.phase === 'correction') {
    const yn = state.phase === 'summary' ? parseYesNo(clean) : null;
    if (yn === 'yes') { state.phase = 'done'; return { text: t('done', lang), kind: 'done' }; }
    const d = parseDuration(clean);
    const age = d ? null : parseAge(clean);
    if (d) slots.duration = d;
    else if (age) slots.age = age;
    else if (state.phase === 'correction' || (yn === null && clean.split(' ').length > 2)) slots.corrections.push(clean);
    else { state.phase = 'correction'; return { text: t('correction', lang), kind: 'question' }; }
    state.phase = 'summary';
    return { text: summaryText(state), kind: 'summary', options: options(['yes', 'no'], lang) };
  }

  // 6. Regular question for the current step.
  const step = state.plan[state.idx];
  if (step === 'duration') {
    const d = parseDuration(clean);
    if (!d) return rephraseOrSkip(state, 'durationText', clean);
    state.pending = { slot: 'duration', value: d };
    state.phase = 'confirm';
    return confirmReply(state);
  }
  if (step === 'age') {
    const a = parseAge(clean);
    if (!a) return rephraseOrSkip(state, 'ageText', clean);
    state.pending = { slot: 'age', value: a };
    state.phase = 'confirm';
    return confirmReply(state);
  }
  if (step === 'severity') {
    const s = parseSeverity(clean);
    if (!s) return rephraseOrSkip(state, 'severity', clean);
    slots.severity = s;
    return next(state);
  }
  if (step === 'past') {
    slots.past = isNone(clean) ? { conditions: [], text: 'None' } : { conditions: detectConditions(clean), text: clean };
    return next(state);
  }
  if (step === 'meds' || step === 'allergy') {
    const key = step === 'meds' ? 'meds' : 'allergies';
    const yn = parseYesNo(clean);
    slots[key] = yn === 'dontknow' ? "Doesn't know" : isNone(clean) ? 'None' : clean;
    return next(state);
  }
  if (isYesNoStep(step)) {
    const id = step.slice(4);
    const yn = parseYesNo(clean);
    if (!yn) {
      if (!state.rephrased) { state.rephrased = true; return ask(state, true); }
      slots.related[id] = null;
      return next(state);
    }
    slots.related[id] = yn === 'yes' ? true : yn === 'no' ? false : null;
    if (yn === 'yes' && isPartialYes(clean)) slots.relatedNotes[id] = clean; // "ज़्यादा नहीं", "कभी कभी"
    if (yn === 'yes' && RED_FLAG_ON_YES[id]) return urgent(state, [RED_FLAG_ON_YES[id]]);
    return next(state);
  }
  return next(state);
}
