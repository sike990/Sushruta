// Optional AI layer. Only used when ANTHROPIC_API_KEY is set; every caller has a rule-based
// path that works without it (constitution Principle II).
import Anthropic from '@anthropic-ai/sdk';
import { anthropicKey } from './keys.js';

const MODEL = 'claude-opus-5-5';
// One client per key: the server's own key, or a visitor's key sent with the request.
const clients = new Map();

export const aiEnabled = () => Boolean(anthropicKey());

function getClient() {
  const apiKey = anthropicKey();
  if (!clients.has(apiKey)) {
    if (clients.size >= 50) clients.delete(clients.keys().next().value);
    clients.set(apiKey, new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 }));
  }
  return clients.get(apiKey);
}

const ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['medicine', 'dose', 'frequency', 'sos', 'timing', 'days'],
        properties: {
          medicine: { type: 'string' },
          dose: { type: 'string' },
          frequency: { type: ['integer', 'null'] },
          sos: { type: 'boolean' },
          timing: { type: 'string', enum: ['after_food', 'before_food', 'any'] },
          days: { type: ['integer', 'null'] },
        },
      },
    },
  },
};

const SYSTEM = `You convert a doctor's dictated prescription (often Indian-accented English, sometimes Hinglish, with speech-recognition errors) into structured rows.
Only transcribe what the doctor said. Never add, remove or change a medicine, dose or duration. If a value was not said, use null or an empty string.
frequency is doses per day. sos is true only for "when needed" medicines.`;

/** Parse dictation with Claude. Returns items, or null on any failure so callers keep the rule result. */
export async function understandPrescription(text) {
  if (!aiEnabled() || !text?.trim()) return null;
  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ITEM_SCHEMA } },
      messages: [{ role: 'user', content: text }],
    });
    if (response.stop_reason === 'refusal') return null;
    const block = response.content.find((b) => b.type === 'text');
    const parsed = block ? JSON.parse(block.text) : null;
    return (parsed?.items ?? []).map((i) => ({ ...i, known: true, corrected: false, raw: text }));
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.warn(`AI parse failed (${err.status}): ${err.message}`);
    else console.warn('AI parse failed:', err.message);
    return null;
  }
}

// ---------------------------------------------------------------- reading patient answers
// The model only classifies one answer into fixed fields. It writes nothing the patient
// hears, so it cannot ask its own questions, name a disease or suggest a medicine.
const ANSWER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['relevant', 'red_flags', 'no_problem', 'complaint_categories', 'yes_no', 'duration_value', 'duration_unit', 'age', 'severity'],
  properties: {
    relevant: { type: 'boolean', description: 'false if the answer has nothing to do with the question or the patient\'s health' },
    red_flags: { type: 'array', items: { type: 'string', enum: ['chest_pain', 'breathless', 'blood', 'fainting', 'one_side_weakness', 'suicidal'] } },
    no_problem: { type: 'boolean', description: 'patient says they have no complaint or it is already cured' },
    complaint_categories: { type: 'array', items: { type: 'string', enum: ['cough', 'fever', 'tooth', 'stomach', 'head', 'cold', 'body', 'skin', 'other'] } },
    yes_no: { type: ['string', 'null'], enum: ['yes', 'no', 'dontknow', null] },
    duration_value: { type: ['number', 'null'] },
    duration_unit: { type: ['string', 'null'], enum: ['day', 'week', 'month', 'year', null] },
    age: { type: ['integer', 'null'] },
    severity: { type: ['string', 'null'], enum: ['mild', 'moderate', 'severe', null] },
  },
};

const READER_SYSTEM = `You read ONE answer from a patient during a pre-consultation intake in an Indian hospital OPD.
The answer comes from speech recognition, so expect Hindi, Hinglish, Tamil, Bengali or Marathi, accents and misheard words.
Your only job is to fill the JSON fields. You never diagnose, never suggest medicine, and never write a message to the patient.
- relevant: is this a sincere answer to the question (even partial, e.g. "थोड़ा सा")? Nonsense, jokes or unrelated talk = false.
- yes_no: "a little", "not much", "sometimes", "ज़्यादा नहीं" mean yes. "not at all" means no.
- red_flags: only if the patient reports one of these now. A denial ("खून नहीं आता") is not a red flag.
- Durations: convert words like "डेढ़ हफ्ता" to numbers (1.5 week). For ranges use the larger value.
- Leave a field null or empty when the answer does not say it.`;

/**
 * Classify a patient's answer. Returns the verdict object, or null when AI is off or fails,
 * in which case the caller simply uses the rule-based reading.
 */
export async function interpretAnswer({ question, expect, answer, lang }) {
  if (!aiEnabled() || !answer?.trim()) return null;
  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 1000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: READER_SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ANSWER_SCHEMA } },
      messages: [{
        role: 'user',
        content: `Language: ${lang}\nExpected answer type: ${expect}\nQuestion asked: ${question}\nPatient's answer: ${answer}`,
      }],
    });
    if (response.stop_reason === 'refusal') return null;
    const block = response.content.find((b) => b.type === 'text');
    return block ? JSON.parse(block.text) : null;
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.warn(`AI read failed (${err.status}): ${err.message}`);
    else console.warn('AI read failed:', err.message);
    return null;
  }
}
