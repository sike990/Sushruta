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

/** Speak text in the given locale. Resolves when speech ends (or immediately if unsupported). */
export function speak(text, locale) {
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

export const stopSpeaking = () => canSpeak && speechSynthesis.cancel();

/**
 * Listen for one utterance.
 * @returns {{ promise: Promise<{text: string, confidence: number|undefined}>, stop: () => void }}
 * Empty text means nothing usable was heard (silence or noise).
 */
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
      onInterim?.((finalText + interim).trim());
    };
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') failed = e.error; };
    rec.onend = () => {
      if (failed === 'not-allowed' || failed === 'service-not-allowed') return reject(new Error('mic-blocked'));
      const confidence = confidences.length ? confidences.reduce((a, b) => a + b, 0) / confidences.length : undefined;
      resolve({ text: finalText.trim(), confidence });
    };
    rec.start();
  });
  return { promise, stop: () => rec?.stop() };
}
