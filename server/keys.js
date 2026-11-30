// Bring-your-own-key: a visitor (e.g. a judge on the hosted demo) can paste their own
// Anthropic or Sarvam key on the home page. The browser sends it with each request in a
// header; it is used for that request only and is never stored or logged on the server.
// Without a header, the server's own environment key is used (none on the hosted demo).
import { AsyncLocalStorage } from 'node:async_hooks';

const store = new AsyncLocalStorage();
const clean = (v) => {
  const s = String(v ?? '').trim();
  return /^[\x21-\x7e]{10,300}$/.test(s) ? s : '';
};

/** Express middleware: makes this request's keys visible to anthropicKey()/sarvamKey(). */
export function requestKeys(req, _res, next) {
  store.run({ anthropic: clean(req.get('x-anthropic-key')), sarvam: clean(req.get('x-sarvam-key')) }, next);
}

export const anthropicKey = () => store.getStore()?.anthropic || process.env.ANTHROPIC_API_KEY?.trim() || '';
export const sarvamKey = () => store.getStore()?.sarvam || process.env.SARVAM_API_KEY?.trim() || '';
