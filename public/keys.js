// Optional "bring your own key". Keys pasted on the home page are kept only in this
// browser (localStorage) and sent to this app's own /api routes in request headers.
// The server uses them for that request only and never stores them.
const STORE = { anthropic: 'sushruta.key.anthropic', sarvam: 'sushruta.key.sarvam' };
const HEADER = { anthropic: 'x-anthropic-key', sarvam: 'x-sarvam-key' };

export const getKey = (name) => localStorage.getItem(STORE[name]) ?? '';
export function setKey(name, value) {
  const v = String(value ?? '').trim();
  if (v) localStorage.setItem(STORE[name], v);
  else localStorage.removeItem(STORE[name]);
}

const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return nativeFetch(input, init);
  const headers = new Headers(init.headers ?? (typeof input === 'string' ? undefined : input.headers));
  for (const name of Object.keys(STORE)) {
    const key = getKey(name);
    if (key) headers.set(HEADER[name], key);
  }
  return nativeFetch(input, { ...init, headers });
};
