import { canListen, canSpeak, listen, speak, stopSpeaking } from './speech.js';

const $ = (id) => document.getElementById(id);
const UI = {
  hi: { speak: 'माइक दबाकर बोलिए', listening: 'सुन रहा हूँ…', thinking: '…', ready: 'जब तैयार हों, माइक दबाइए।', wait: 'डॉक्टर की पर्ची का इंतज़ार…', listen: 'सुनिए', type: 'यहाँ लिखें…' },
  en: { speak: 'Press the mic and speak', listening: 'Listening…', thinking: '…', ready: 'Press the mic when you are ready.', wait: "Waiting for the doctor's prescription…", listen: 'Listen', type: 'Type here…' },
  ta: { speak: 'மைக்கை அழுத்திப் பேசுங்கள்', listening: 'கேட்கிறேன்…', thinking: '…', ready: 'தயாரானதும் மைக்கை அழுத்துங்கள்.', wait: 'மருத்துவரின் சீட்டுக்காக காத்திருக்கிறது…', listen: 'கேளுங்கள்', type: 'இங்கே எழுதுங்கள்…' },
  bn: { speak: 'মাইক চেপে বলুন', listening: 'শুনছি…', thinking: '…', ready: 'তৈরি হলে মাইক চাপুন।', wait: 'ডাক্তারের প্রেসক্রিপশনের অপেক্ষা…', listen: 'শুনুন', type: 'এখানে লিখুন…' },
  mr: { speak: 'माइक दाबून बोला', listening: 'ऐकत आहे…', thinking: '…', ready: 'तयार झाल्यावर माइक दाबा.', wait: 'डॉक्टरांच्या चिठ्ठीची वाट पाहत आहे…', listen: 'ऐका', type: 'येथे लिहा…' },
};

const SILENCE_REPEAT_MS = 8000;
const SILENCE_PAUSE_MS = 20000;

const s = {
  lang: null, locale: 'hi-IN', visitId: null, patientId: null,
  lastQuestion: '', listening: null, busy: false, silenceTimers: [], poll: null, rxLines: [],
};
const ui = () => UI[s.lang] ?? UI.en;

// ---------------------------------------------------------------- setup
async function init() {
  const cfg = await fetch('/api/config').then((r) => r.json()).catch(() => ({ ai: false, languages: [] }));
  const notes = [];
  if (!cfg.ai) notes.push('AI key not set — using the built-in engine.');
  if (!canListen) notes.push('This browser cannot listen. Use Chrome for voice, or type your answers.');
  if (notes.length) { $('notice').textContent = notes.join(' '); $('notice').classList.remove('hidden'); }

  for (const l of cfg.languages) {
    const b = document.createElement('button');
    b.className = 'lang-btn';
    b.innerHTML = `${l.name}<small>${l.code.toUpperCase()}</small>`;
    b.onclick = () => start(l.code, l.speech);
    $('langGrid').append(b);
  }

  $('mic').onclick = onMic;
  $('kbd').onclick = () => toggleKeyboard();
  $('typeForm').onsubmit = (e) => { e.preventDefault(); const v = $('typeInput').value.trim(); if (v) { $('typeInput').value = ''; send(v); } };
  $('restart').onclick = () => { localStorage.removeItem('sushruta.visit'); location.reload(); };
  $('alertRepeat').onclick = () => speak($('alertText').textContent, s.locale);
  $('rxSpeak').onclick = () => speak(s.rxLines.join('. '), s.locale);
  if (!canListen) toggleKeyboard(true);

  // Resume a finished intake after a refresh, so the QR code and prescription stay reachable.
  const saved = JSON.parse(localStorage.getItem('sushruta.visit') || 'null');
  if (saved?.visitId) {
    Object.assign(s, saved);
    const v = await fetch(`/api/visits/${s.visitId}`).then((r) => (r.ok ? r.json() : null));
    if (v && v.status !== 'intake') return showDone(saved.doneText ?? '');
    localStorage.removeItem('sushruta.visit');
  }
}

async function start(lang, locale) {
  s.lang = lang; s.locale = locale;
  document.documentElement.lang = lang;
  const body = { lang };
  const ret = $('returningId').value.trim();
  if (ret) body.patientId = ret;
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
  localStorage.setItem('sushruta.visit', JSON.stringify({ visitId: s.visitId, patientId: s.patientId, lang: s.lang, locale: s.locale, doneText: text }));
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
