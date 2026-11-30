// Thin wrapper over the browser Web Speech API: listen once, speak, and voice selection.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export const canListen = Boolean(Recognition);
export const canSpeak = 'speechSynthesis' in window;

let voices = [];
function loadVoices() { voices = canSpeak ? speechSynthesis.getVoices() : []; }
if (canSpeak) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }

function pickVoice(locale) {
  const base = locale.split('-')[0];
  return voices.find((v) => v.lang === locale)
    || voices.find((v) => v.lang.replace('_', '-').startsWith(`${base}-`))
    || voices.find((v) => v.lang.startsWith(base))
    || null;
}

// Optional natural voice: when the server has a Sarvam key, audio comes from /api/tts.
// Any failure (no key, network, quota) falls back to the browser's own voice.
let serverVoice = false;
let currentAudio = null;
let speakToken = 0;
export function useServerVoice(on) { serverVoice = Boolean(on); }

function browserSpeak(text, locale) {
  return new Promise((resolve) => {
    if (!canSpeak || !text) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale;
    const voice = pickVoice(locale);
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
    // Safety net: some browsers never fire onend.
    setTimeout(resolve, Math.min(30000, 1500 + text.length * 90));
  });
}

// Long text is spoken one sentence at a time with a short pause in between, so a summary
// or a prescription doesn't run together as one breathless stream.
const SENTENCE_PAUSE_MS = 700;
const splitSentences = (text) => String(text).split(/(?<=[।.!?])\s+/).map((x) => x.trim()).filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Download one sentence of natural voice; resolves to a blob URL, or null on any failure. */
async function fetchVoice(text, locale) {
  try {
    const res = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, locale }) });
    if (!res.ok) return null;
    return URL.createObjectURL(await res.blob());
  } catch { return null; }
}

function playUrl(url) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    currentAudio = audio;
    const done = () => { URL.revokeObjectURL(url); if (currentAudio === audio) currentAudio = null; resolve(); };
    audio.onended = done;
    audio.onpause = done; // stopSpeaking() pauses it
    audio.onerror = () => { URL.revokeObjectURL(url); reject(new Error('audio playback failed')); };
    audio.play().catch(reject);
  });
}

/** Speak text in the given locale. Resolves when speech ends (or immediately if unsupported). */
export async function speak(text, locale) {
  if (!text) return;
  stopSpeaking();
  const token = ++speakToken;
  const parts = splitSentences(text);
  // Ask for every sentence's audio at once, so later sentences are ready when their turn comes.
  const voices = serverVoice ? parts.map((p) => fetchVoice(p, locale)) : [];
  for (let i = 0; i < parts.length; i++) {
    if (token !== speakToken) break; // stopped, or a newer speak() took over
    const url = serverVoice ? await voices[i] : null;
    if (token !== speakToken) { if (url) URL.revokeObjectURL(url); break; }
    let spoken = false;
    if (url) {
      try { await playUrl(url); spoken = true; } catch (err) { console.warn('Natural voice unavailable, using browser voice:', err.message); }
    }
    if (!spoken && token === speakToken) await browserSpeak(parts[i], locale);
    if (i < parts.length - 1 && token === speakToken) await sleep(SENTENCE_PAUSE_MS);
  }
  // Free any audio that was fetched but never played.
  voices.slice(1).forEach((v) => v.then((u) => u && token !== speakToken && URL.revokeObjectURL(u)));
}

export function stopSpeaking() {
  speakToken += 1; // a voice clip still downloading will not start playing
  if (currentAudio) { const a = currentAudio; currentAudio = null; a.pause(); }
  if (canSpeak) speechSynthesis.cancel();
}

/**
 * Listen for one utterance.
 * @returns {{ promise: Promise<{text: string, confidence: number|undefined}>, stop: () => void }}
 * Empty text means nothing usable was heard (silence or noise).
 */
// Known speech-recognition mishearings, fixed before the text is shown or sent.
// Chrome often hears "कम हुआ" (reduced) as "काम हुआ" (work done) in the weight-loss answer.
const HEARD_FIXES = [[/काम(\s+(?:हुआ|हुई|हो\s+गया|हो\s+गई|हो\s+रहा|हो\s+रही))/g, 'कम$1']];
export const fixHeard = (text) => HEARD_FIXES.reduce((t, [re, to]) => t.replace(re, to), String(text));

export function listen(locale, { onInterim, continuous = false } = {}) {
  let rec;
  const promise = new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('unsupported'));
    stopSpeaking();
    rec = new Recognition();
    rec.lang = locale;
    rec.interimResults = true;
    rec.continuous = continuous;
    rec.maxAlternatives = 1;
    let finalText = '';
    let confidences = [];
    let failed = null;
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          finalText += `${r[0].transcript} `;
          if (r[0].confidence > 0) confidences.push(r[0].confidence);
        } else interim += r[0].transcript;
      }
      onInterim?.(fixHeard((finalText + interim).trim()));
    };
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') failed = e.error; };
    rec.onend = () => {
      if (failed === 'not-allowed' || failed === 'service-not-allowed') return reject(new Error('mic-blocked'));
      const confidence = confidences.length ? confidences.reduce((a, b) => a + b, 0) / confidences.length : undefined;
      resolve({ text: fixHeard(finalText.trim()), confidence });
    };
    rec.start();
  });
  return { promise, stop: () => rec?.stop() };
}
