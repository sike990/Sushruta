import './keys.js';
import { canListen, canSpeak, listen, speak, stopSpeaking, useServerVoice } from './speech.js';

const $ = (id) => document.getElementById(id);
const SILENCE_REPEAT_MS = 8000;
const SILENCE_PAUSE_MS = 20000;

const s = {
  lang: null, locale: 'hi-IN', visitId: null, patientId: null,
  lastQuestion: '', listening: null, busy: false, silenceTimers: [], poll: null, rxLines: [],
};
// On-screen hints come from server/templates/<lang>.json ("screen" section) via /api/config.
const screens = {};
const ui = () => ({ thinking: '…', ...(screens[s.lang] ?? screens.en ?? {}) });
const localeOf = {};

// ---------------------------------------------------------------- setup
async function init() {
  const cfg = await fetch('/api/config').then((r) => r.json()).catch(() => ({ ai: false, languages: [] }));
  useServerVoice(cfg.voice === 'sarvam');
  const notes = [];
  if (!cfg.ai) notes.push('AI key not set — using the built-in engine.');
  if (cfg.voice !== 'sarvam') notes.push('Voice key not set — using the browser voice.');
  if (!canListen) notes.push('This browser cannot listen. Use Chrome for voice, or type your answers.');
  if (notes.length) { $('notice').textContent = notes.join(' '); $('notice').classList.remove('hidden'); }

  for (const l of cfg.languages) {
    screens[l.code] = l.screen;
    localeOf[l.code] = l.speech;
    const b = document.createElement('button');
    b.className = 'lang-btn';
    b.innerHTML = `${l.name}<small>${l.code.toUpperCase()}</small>`;
    b.onclick = () => start(l.code, l.speech);
    $('langGrid').append(b);
  }

  $('returningForm').onsubmit = onReturning;
  $('mic').onclick = onMic;
  $('kbd').onclick = () => toggleKeyboard();
  $('typeForm').onsubmit = (e) => { e.preventDefault(); const v = $('typeInput').value.trim(); if (v) { $('typeInput').value = ''; send(v); } };
  $('restart').onclick = () => { try { localStorage.removeItem('sushruta.visit'); } catch { /* storage blocked */ } location.href = '/patient'; };
  $('alertRepeat').onclick = () => speak($('alertText').textContent, s.locale);
  $('rxSpeak').onclick = () => speak(s.rxLines.join('. '), s.locale);
  if (!canListen) toggleKeyboard(true);

  // Demo link from the doctor screen: /patient?visit=<id> opens that patient's prescription view.
  const linked = new URLSearchParams(location.search).get('visit');
  if (linked) {
    const v = await fetch(`/api/visits/${encodeURIComponent(linked)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (v) {
      Object.assign(s, { visitId: v.id, patientId: v.patientId, lang: v.lang, locale: localeOf[v.lang] ?? 'hi-IN' });
      return showDone('');
    }
  }

  // Resume a finished intake after a refresh, so the QR code and prescription stay reachable.
  let saved = null;
  // ?fresh (used by the demo tour) always shows the language screen.
  if (!new URLSearchParams(location.search).has('fresh')) {
    try { saved = JSON.parse(localStorage.getItem('sushruta.visit') || 'null'); } catch { saved = null; }
  }
  if (saved?.visitId) {
    Object.assign(s, saved);
    const v = await fetch(`/api/visits/${s.visitId}`).then((r) => (r.ok ? r.json() : null));
    if (v && v.status !== 'intake') return showDone(saved.doneText ?? '');
    try { localStorage.removeItem('sushruta.visit'); } catch { /* storage blocked */ }
  }
}

/** Returning patient: check the ID, greet them, and start in the language they used last time. */
async function onReturning(e) {
  e.preventDefault();
  const id = $('returningId').value.trim().toUpperCase();
  const msg = $('returningMsg');
  msg.classList.remove('error');
  if (!/^SUS-\d{4}$/.test(id)) {
    msg.textContent = 'IDs look like SUS-1234. Please check and try again.';
    msg.classList.add('error');
    return;
  }
  msg.textContent = 'Checking…';
  const res = await fetch(`/api/patients/${id}`);
  if (!res.ok) {
    msg.textContent = `No patient found with ${id}. Check the ID, or choose a language above to start fresh.`;
    msg.classList.add('error');
    return;
  }
  const p = await res.json();
  msg.textContent = `Welcome back, ${p.id}${p.name ? ` (${p.name})` : ''}. Starting in ${p.langName}…`;
  await start(p.lang, localeOf[p.lang] ?? 'hi-IN', p.id);
}

async function start(lang, locale, patientId) {
  s.lang = lang; s.locale = locale;
  document.documentElement.lang = lang;
  const body = { lang };
  if (patientId) body.patientId = patientId;
  const res = await fetch('/api/intake', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
  s.visitId = res.visitId; s.patientId = res.patientId;
  $('langScreen').classList.add('hidden');
  $('chatScreen').classList.remove('hidden');
  $('restart').classList.remove('hidden');
  $('typeInput').placeholder = ui().type;
  await assistantSays(res.reply);
}

// ---------------------------------------------------------------- chat rendering
function bubble(text, who, extra = '') {
  const b = document.createElement('div');
  b.className = `bubble ${who} ${extra}`;
  b.textContent = text;
  if (who === 'them') {
    const r = document.createElement('button');
    r.className = 'replay';
    r.textContent = '🔊';
    r.title = ui().listen;
    r.onclick = () => speak(text, s.locale);
    b.append(r);
  }
  $('chat').append(b);
  $('chat').scrollTop = $('chat').scrollHeight;
  return b;
}

function setChips(options = []) {
  $('chips').innerHTML = '';
  for (const o of options) {
    const c = document.createElement('button');
    c.className = 'chip';
    c.textContent = o;
    c.onclick = () => send(o);
    $('chips').append(c);
  }
}

const status = (text) => { $('statusLine').textContent = text; };

function clearSilence() { s.silenceTimers.forEach(clearTimeout); s.silenceTimers = []; }

/** After a question, nudge once at 8 s and pause politely at 20 s. */
function armSilence() {
  clearSilence();
  s.silenceTimers.push(setTimeout(() => speak(s.lastQuestion, s.locale), SILENCE_REPEAT_MS));
  s.silenceTimers.push(setTimeout(() => { status(ui().ready); speak(ui().ready, s.locale); }, SILENCE_PAUSE_MS));
}

async function assistantSays(reply) {
  setChips([]);
  if (reply.kind === 'urgent') return showUrgent(reply.text);
  bubble(reply.text, 'them');
  s.lastQuestion = reply.text;
  if (reply.kind === 'done') return finishSoon(reply.text);
  status(ui().speak);
  await speak(reply.text, s.locale);
  setChips(reply.options);
  armSilence();
}

// ---------------------------------------------------------------- input
async function onMic() {
  if (s.listening) { s.listening.stop(); return; }
  if (s.busy) return;
  clearSilence();
  stopSpeaking();
  const interim = bubble('', 'me', 'interim');
  $('mic').classList.add('listening');
  status(ui().listening);
  s.listening = listen(s.locale, { onInterim: (t) => { interim.textContent = t; } });
  try {
    const { text, confidence } = await s.listening.promise;
    interim.remove();
    await send(text, confidence);
  } catch (err) {
    interim.remove();
    status(err.message === 'mic-blocked' ? 'Microphone permission is blocked. Type instead.' : 'Voice not available. Type instead.');
    toggleKeyboard(true);
  } finally {
    s.listening = null;
    $('mic').classList.remove('listening');
  }
}

async function send(text, confidence) {
  if (s.busy) return;
  s.busy = true;
  clearSilence();
  setChips([]);
  if (text) bubble(text, 'me');
  status(ui().thinking);
  try {
    const res = await fetch(`/api/intake/${s.visitId}/answer`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, confidence }),
    }).then((r) => r.json());
    s.busy = false;
    await assistantSays(res.reply);
  } catch {
    s.busy = false;
    status('Network problem. Please try again.');
  }
}

function toggleKeyboard(force) {
  const show = force ?? $('typeForm').classList.contains('hidden');
  $('typeForm').classList.toggle('hidden', !show);
  $('micWrap').classList.toggle('hidden', show && !canListen);
  if (show) $('typeInput').focus();
}

// ---------------------------------------------------------------- endings
async function showUrgent(text) {
  clearSilence();
  $('alertText').textContent = text;
  $('alert').classList.remove('hidden');
  bubble(text, 'them', 'urgent');
  await speak(text, s.locale);
  setTimeout(() => speak(text, s.locale), 1500); // say it twice: it matters
}

async function finishSoon(text) {
  clearSilence();
  await speak(text, s.locale);
  try { localStorage.setItem('sushruta.visit', JSON.stringify({ visitId: s.visitId, patientId: s.patientId, lang: s.lang, locale: s.locale, doneText: text })); } catch { /* storage blocked */ }
  showDone(text);
}

function showDone(text) {
  $('langScreen').classList.add('hidden');
  $('chatScreen').classList.add('hidden');
  $('doneScreen').classList.remove('hidden');
  $('restart').classList.remove('hidden');
  $('doneText').textContent = text;
  $('pid').textContent = s.patientId;
  $('qr').src = `/api/patients/${s.patientId}/qr`;
  $('waitingText').textContent = ui().wait;
  $('rxSpeak').textContent = `🔊 ${ui().listen}`;
  pollPrescription();
}

function pollPrescription() {
  clearInterval(s.poll);
  const check = async () => {
    const v = await fetch(`/api/visits/${s.visitId}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!v?.prescription) return;
    clearInterval(s.poll);
    s.rxLines = v.prescription.lines;
    $('rxHeading').textContent = v.prescription.heading;
    $('rxList').innerHTML = '';
    for (const line of s.rxLines) { const li = document.createElement('li'); li.textContent = line; $('rxList').append(li); }
    $('rxCard').classList.remove('hidden');
    $('waitingText').classList.add('hidden');
    await speak(`${v.prescription.heading} ${s.rxLines.join('. ')}`, s.locale);
  };
  check();
  s.poll = setInterval(check, 3000);
}

if (!canSpeak) console.warn('speechSynthesis not available; text only');
init();
