// Optional AI layer. Only used when ANTHROPIC_API_KEY is set; every caller has a rule-based
// path that works without it (constitution Principle II).
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-5';
let client = null;

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY?.trim());

function getClient() {
  if (!client) client = new Anthropic({ timeout: 20_000, maxRetries: 1 });
  return client;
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
