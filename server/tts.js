// Optional natural voice via Sarvam AI text-to-speech (Bulbul). Without SARVAM_API_KEY,
// or if Sarvam fails, the browser's built-in voice is used instead.
const URL_TTS = 'https://api.sarvam.ai/text-to-speech';
const MODEL = process.env.SARVAM_MODEL || 'bulbul:v3';
const SPEAKER = process.env.SARVAM_SPEAKER || 'shubh';
const LANGS = new Set(['hi-IN', 'en-IN', 'ta-IN', 'bn-IN', 'mr-IN']);
const MAX_CHARS = 2500;
const CACHE_LIMIT = 300;

export const ttsEnabled = () => Boolean(process.env.SARVAM_API_KEY?.trim());

// Questions repeat across patients, so cache audio by language + text.
const cache = new Map();

/** Returns WAV audio as a Buffer, or throws. */
export async function synthesize(text, locale) {
  const language = LANGS.has(locale) ? locale : 'hi-IN';
  const clean = String(text).replace(/[🔊🎤]/gu, '').trim().slice(0, MAX_CHARS);
  if (!clean) throw new Error('empty text');
  const key = `${language}|${clean}`;
  if (cache.has(key)) return cache.get(key);

  const res = await fetch(URL_TTS, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'api-subscription-key': process.env.SARVAM_API_KEY.trim() },
    body: JSON.stringify({ text: clean, language_code: language, model: MODEL, speaker: SPEAKER, pace: 0.95 }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(`Sarvam ${res.status}: ${detail?.error?.message ?? res.statusText}`);
  }
  const body = await res.json();
  const audio = Buffer.concat((body.audios ?? []).map((b64) => Buffer.from(b64, 'base64')));
  if (!audio.length) throw new Error('Sarvam returned no audio');
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(key, audio);
  return audio;
}
