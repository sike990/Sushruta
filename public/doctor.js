import './keys.js';
import { canListen, listen, speak, useServerVoice } from './speech.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (url, opts) => fetch(url, opts).then(async (r) => { const b = await r.json(); if (!r.ok) throw new Error(b.error || r.statusText); return b; });

const L = {
  en: { label: 'Patient-reported history', words: 'In their words', since: 'for', severity: 'Severity', age: 'Age', past: 'Past illness', meds: 'Current medicines', allergies: 'Allergies', present: 'Reports', absent: 'Denies', ask: 'Ask next', history: 'History', transcript: 'Full conversation', rx: 'Prescription', earlier: 'Earlier visits', play: '▶ Play summary', corrections: 'Patient corrected', notStated: 'not stated', speaks: 'speaks', years: 'y', notDone: 'This patient has not finished the voice intake yet.', urgent: 'sent to the emergency counter', rxHint: 'Press Dictate and speak the prescription, one medicine at a time. For example: “Paracetamol 650, twice daily after food, five days. Next, …”' },
  hi: { label: 'मरीज़ द्वारा बताया गया इतिहास', words: 'मरीज़ के शब्द', since: 'से', severity: 'तीव्रता', age: 'उम्र', past: 'पुरानी बीमारी', meds: 'चल रही दवाएँ', allergies: 'एलर्जी', present: 'है', absent: 'नहीं है', ask: 'आगे पूछें', history: 'इतिहास', transcript: 'पूरी बातचीत', rx: 'पर्ची', earlier: 'पिछली विज़िट', play: '▶ सारांश सुनें', corrections: 'मरीज़ का सुधार', notStated: 'नहीं बताया', speaks: 'भाषा', years: 'साल', notDone: 'इस मरीज़ ने अभी बातचीत पूरी नहीं की है।', urgent: 'इमरजेंसी काउंटर भेजा गया', rxHint: 'डिक्टेट दबाइए और पर्ची बोलिए, एक बार में एक दवा। उदाहरण: “Paracetamol 650, twice daily after food, five days. Next, …”' },
};
const TIMING = { after_food: 'After food', before_food: 'Before food', any: 'Any time' };

const s = { patientId: null, lang: 'en', patient: null, items: [], dictation: null };

// ---------------------------------------------------------------- queue
async function loadQueue() {
  const q = await json('/api/queue').catch(() => []);
  $('queue').innerHTML = q.length ? '' : '<p class="label-line">No one waiting.</p>';
  for (const v of q) {
    const b = document.createElement('button');
    b.className = `q-item ${v.status === 'urgent' ? 'urgent' : ''} ${v.patientId === s.patientId ? 'active' : ''}`;
    b.innerHTML = `<div class="row1"><span>${esc(v.patientId)}${v.name ? ` · ${esc(v.name)}` : ''}</span>${v.status === 'urgent' ? '<span class="badge red">URGENT</span>' : `<span class="badge">${esc(v.lang)}</span>`}</div>
      <div class="row2">${esc(v.complaint ?? '—')}${v.duration ? `, ${esc(v.duration)}` : ''}${v.age ? ` · ${esc(v.age)} y` : ''}</div>
      ${v.screening.length ? '<div class="row2"><span class="badge amber">screening rule met</span></div>' : ''}`;
    b.onclick = () => openPatient(v.patientId);
    $('queue').append(b);
  }
}

// ---------------------------------------------------------------- patient view
async function openPatient(id) {
  try {
    s.patient = await json(`/api/patients/${encodeURIComponent(id.trim().toUpperCase())}?lang=${s.lang}`);
  } catch (err) {
    $('main').innerHTML = `<div class="empty">No patient found for “${esc(id)}”. Check the ID and try again.</div>`;
    return;
  }
  s.patientId = s.patient.id;
  s.items = [];
  render();
  loadQueue();
}

const currentVisit = (p) => p.visits.find((v) => v.status === 'urgent' || v.status === 'waiting') ?? p.visits[0];

const STATUS = { waiting: 'Waiting', urgent: 'Urgent', done: 'Seen', intake: 'Talking now' };

function row(label, value, t) {
  const empty = value == null || value === '—' || value === '';
  return `<div class="dl-row"><dt>${esc(label)}</dt><dd class="${empty ? 'muted' : ''}">${esc(empty ? t.notStated : value)}</dd></div>`;
}

function render() {
  const p = s.patient;
  const t = L[s.lang];
  const v = currentVisit(p);
  const pr = v?.profile;
  const older = p.visits.filter((x) => x !== v);
  const when = v ? new Date(v.createdAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const duration = pr && pr.duration !== '—' ? (s.lang === 'hi' ? `${pr.duration} ${t.since}` : `${t.since} ${pr.duration}`) : '';

  $('main').innerHTML = `
    <div class="pv">
      <header class="pv-head">
        <div class="pv-who">
          <h2>${esc(p.id)}${p.name ? ` <span>· ${esc(p.name)}</span>` : ''}</h2>
          <div class="pv-meta">${p.age ? `${esc(p.age)} ${esc(t.years)} · ` : ''}${esc(t.speaks)} ${esc(p.langName)} · ${esc(when)}
            ${v ? `<span class="status-pill ${esc(v.status)}">${esc(STATUS[v.status] ?? v.status)}</span>` : ''}</div>
        </div>
        <div class="pv-tools">
          ${pr ? `<button id="play" class="btn small ghost">${esc(t.play)}</button>` : ''}
          <div class="lang-toggle"><button data-l="en" class="${s.lang === 'en' ? 'on' : ''}">EN</button><button data-l="hi" class="${s.lang === 'hi' ? 'on' : ''}">हिन्दी</button></div>
        </div>
      </header>

      ${!pr ? `<div class="banner amber">${esc(t.notDone)}</div>` : `
      ${pr.redFlags.length ? `<div class="banner red">🚨 ${esc(pr.redFlags.join(', '))} — ${esc(t.urgent)}</div>` : ''}

      <section class="pv-hero">
        <div class="pv-eyebrow">${esc(t.label)}</div>
        <div class="pv-complaint">${esc(pr.chiefComplaint)}${duration ? ` <span>${esc(duration)}</span>` : ''}</div>
        ${pr.patientWords ? `<p class="pv-quote">“${esc(pr.patientWords)}”</p>` : ''}
        <div class="pv-chips">
          ${pr.severity !== '—' ? `<span class="chip-sev ${/severe|बहुत/i.test(pr.severity) ? 'severe' : ''}">${esc(t.severity)}: ${esc(pr.severity)}</span>` : ''}
          ${pr.symptomsPresent.map((x) => `<span class="chip-yes">✓ ${esc(x)}</span>`).join('')}
          ${pr.symptomsAbsent.map((x) => `<span class="chip-no">✕ ${esc(x)}</span>`).join('')}
        </div>
        ${pr.screening.length ? `<ul class="pv-flags">${pr.screening.map((f) => `<li>⚑ ${esc(f)}</li>`).join('')}</ul>` : ''}
      </section>

      <div class="pv-cols">
        <section class="pv-card">
          <h3>${esc(t.history)}</h3>
          <dl>
            ${row(t.past, pr.pastIllness, t)}
            ${row(t.meds, pr.medicines, t)}
            ${row(t.allergies, pr.allergies, t)}
            ${row(t.age, pr.age, t)}
            ${pr.corrections.length ? row(t.corrections, pr.corrections.map((c) => `“${c}”`).join(' · '), t) : ''}
          </dl>
        </section>
        <section class="pv-card">
          <h3>${esc(t.ask)}</h3>
          <ul class="checklist">${pr.suggestedQuestions.map((q, i) => `<li><input type="checkbox" id="ask-${i}" /><label for="ask-${i}">${esc(q)}</label></li>`).join('')}</ul>
        </section>
      </div>`}

      ${v ? rxSection(v, t) : ''}

      <div class="pv-cols">
        ${older.length ? `<section class="pv-card"><h3>${esc(t.earlier)}</h3><div class="timeline">${older.map((o) => `
          <div class="tl"><b>${new Date(o.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })} · ${esc(o.profile?.chiefComplaint ?? '—')}${o.profile && o.profile.duration !== '—' ? `, ${esc(o.profile.duration)}` : ''}</b>
          <span>${o.prescription?.length ? o.prescription.map((i) => esc(`${i.medicine} ${i.dose}`.trim())).join(', ') : '—'}</span></div>`).join('')}
        </div></section>` : ''}
        ${v ? `<section class="pv-card"><details><summary>${esc(t.transcript)} (${v.transcript.length})</summary><div class="transcript">
          ${v.transcript.map((m) => `<div class="${m.from === 'patient' ? 't-p' : 't-a'}"><b>${m.from === 'patient' ? 'Patient' : 'Sushruta'}:</b> ${esc(m.text)}${m.confidence ? ` <small>(${Math.round(m.confidence * 100)}%)</small>` : ''}</div>`).join('')}
        </div></details></section>` : ''}
      </div>
    </div>`;

  $('main').querySelectorAll('.lang-toggle button').forEach((b) => { b.onclick = () => { s.lang = b.dataset.l; openPatient(s.patientId); }; });
  $('play')?.addEventListener('click', () => speak(v.spokenSummary, s.lang === 'hi' ? 'hi-IN' : 'en-IN'));
  wireRx(v);
}

// ---------------------------------------------------------------- prescription
function rxSection(v, t) {
  if (v.prescription?.length && !s.items.length) {
    return `<section class="pv-card pv-rx"><h3>${esc(t.rx)} <span class="status-pill done">✓ sent</span></h3><ol>${v.prescription.map((i) => `<li>${esc(rowText(i))}</li>`).join('')}</ol>
      <a class="btn small ghost" href="/patient?visit=${encodeURIComponent(v.id)}">Open the patient's screen →</a></section>`;
  }
  return `<section class="pv-card pv-rx"><h3>${esc(t.rx)}</h3>
    <textarea id="rxText" class="rx-text" placeholder="${esc(t.rxHint)}"></textarea>
    <div class="rx-actions">
      ${canListen ? '<button id="dictate" class="btn small">🎙️ Dictate prescription</button>' : '<span class="label-line">Voice dictation needs Chrome; type instead.</span>'}
      <button id="parse" class="btn small ghost">Fill table</button>
      <span id="rxStatus" class="label-line" style="margin:0"></span>
    </div>
    <div id="rxTable"></div></section>`;
}

const rowText = (i) => [`${i.medicine} ${i.dose ?? ''}`.trim(), i.sos ? 'when needed' : i.frequency ? `${i.frequency}×/day` : '', i.timing !== 'any' ? TIMING[i.timing] : '', i.days ? `${i.days} days` : ''].filter(Boolean).join(', ');

function wireRx(v) {
  if (!v || !$('rxText')) return;
  $('parse').onclick = parse;
  $('dictate')?.addEventListener('click', () => {
    if (s.dictation) { s.dictation.stop(); return; }
    const box = $('rxText');
    const before = box.value ? `${box.value.trim()}\n` : '';
    $('dictate').textContent = '⏹ Stop';
    $('rxStatus').textContent = 'Listening… speak each medicine, say "next" between them.';
    s.dictation = listen('en-IN', { continuous: true, onInterim: (txt) => { box.value = before + txt; } });
    s.dictation.promise.then(({ text }) => { box.value = before + text; if (text) parse(); })
      .catch(() => { $('rxStatus').textContent = 'Microphone unavailable — type instead.'; })
      .finally(() => { s.dictation = null; if ($('dictate')) $('dictate').textContent = '🎙️ Dictate prescription'; });
  });
  if (s.items.length) renderTable(v);
}

async function parse() {
  const text = $('rxText').value.trim();
  if (!text) { $('rxStatus').textContent = 'Dictate or type the prescription first.'; return; }
  $('rxStatus').textContent = 'Reading…';
  let items; let source;
  try {
    ({ items, source } = await json('/api/prescription/parse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) }));
  } catch (err) {
    $('rxStatus').textContent = `Could not read the prescription (${err.message}). Check the server is running and try again.`;
    return;
  }
  s.items = items;
  s.confirmUnsure = false;
  $('rxStatus').textContent = items.length ? `Parsed by ${source === 'ai' ? 'AI' : 'built-in rules'}. Check yellow rows.` : 'Could not find a medicine. Try: "Paracetamol 650 twice daily after food 5 days".';
  renderTable(currentVisit(s.patient));
}

function renderTable(v) {
  const rows = s.items.map((i, n) => `
    <tr class="${i.known ? '' : 'unsure'}" data-n="${n}">
      <td><input data-k="medicine" value="${esc(i.medicine)}" title="${i.known ? '' : 'Not in the known medicine list — please confirm'}" /></td>
      <td><input data-k="dose" value="${esc(i.dose)}" style="width:80px" /></td>
      <td><input data-k="frequency" type="number" min="0" max="6" value="${esc(i.frequency ?? '')}" style="width:60px" /></td>
      <td><select data-k="timing">${Object.entries(TIMING).map(([k, l]) => `<option value="${k}" ${i.timing === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
      <td><input data-k="days" type="number" min="0" value="${esc(i.days ?? '')}" style="width:64px" /></td>
      <td><button class="btn small ghost" data-del="${n}">✕</button></td>
    </tr>`).join('');
  $('rxTable').innerHTML = s.items.length ? `
    <table class="rx"><thead><tr><th>Medicine</th><th>Dose</th><th>Times/day</th><th>Food</th><th>Days</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <div class="rx-actions"><button id="addRow" class="btn small ghost">+ Add medicine</button><button id="confirmRx" class="btn">Confirm &amp; send to patient</button><span id="confirmMsg" class="label-line" style="margin:0"></span></div>
    <div id="preview"></div>` : '';
  $('rxTable').querySelectorAll('input, select').forEach((el) => {
    el.oninput = () => {
      const item = s.items[el.closest('tr').dataset.n];
      const k = el.dataset.k;
      item[k] = ['frequency', 'days'].includes(k) ? (el.value ? Number(el.value) : null) : el.value;
      if (k === 'medicine') { item.known = true; el.closest('tr').classList.remove('unsure'); }
    };
  });
  $('rxTable').querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { s.items.splice(Number(b.dataset.del), 1); renderTable(v); }; });
  $('addRow')?.addEventListener('click', () => {
    s.items.push({ medicine: '', dose: '', frequency: null, sos: false, timing: 'any', days: null, known: false });
    renderTable(v);
  });
  $('confirmRx')?.addEventListener('click', async () => {
    s.items = s.items.filter((i) => i.medicine.trim());
    if (!s.items.length) { $('confirmMsg').textContent = 'Add at least one medicine.'; return; }
    // Unknown names need a second, deliberate press (browser confirm() dialogs are blocked in some views).
    const unsure = s.items.filter((i) => !i.known).map((i) => i.medicine);
    if (unsure.length && !s.confirmUnsure) {
      s.confirmUnsure = true;
      $('confirmMsg').textContent = `Check the yellow name${unsure.length > 1 ? 's' : ''} (${unsure.join(', ')}), then press Confirm again.`;
      return;
    }
    let res;
    try {
      res = await json(`/api/visits/${v.id}/prescription`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: s.items }) });
    } catch (err) { $('confirmMsg').textContent = `Not sent: ${err.message}`; return; }
    s.items = [];
    await openPatient(s.patientId);
    const box = document.createElement('div');
    box.className = 'preview';
    box.innerHTML = `<b>Sent. The patient sees and hears:</b><ol>${res.patientText.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>
      <a class="btn small" href="/patient?visit=${encodeURIComponent(v.id)}">Open the patient's screen →</a>`;
    $('main').append(box);
    box.scrollIntoView({ behavior: 'smooth' });
  });
}

// ---------------------------------------------------------------- QR scanning
const showMain = (msg) => { if (!s.patient) $('main').innerHTML = `<div class="empty">${esc(msg)}</div>`; else alertBar(msg); };
function alertBar(msg) { $('notice').textContent = msg; $('notice').classList.remove('hidden'); }
async function scan() {
  if (!('BarcodeDetector' in window)) { showMain('QR scanning is not supported in this browser. Type the patient ID in the box instead.'); return; }
  const detector = new BarcodeDetector({ formats: ['qr_code'] });
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { showMain('Camera permission was denied. Type the patient ID in the box instead.'); return; }
  $('scanner').classList.remove('hidden');
  const video = $('video');
  video.srcObject = stream;
  await video.play();
  let running = true;
  const stop = () => { running = false; stream.getTracks().forEach((tr) => tr.stop()); $('scanner').classList.add('hidden'); };
  $('scanClose').onclick = stop;
  const tick = async () => {
    if (!running) return;
    const codes = await detector.detect(video).catch(() => []);
    const hit = codes.find((c) => /^SUS-\d{4}$/i.test(c.rawValue));
    if (hit) { stop(); openPatient(hit.rawValue); return; }
    requestAnimationFrame(tick);
  };
  tick();
}

// ---------------------------------------------------------------- boot
(async () => {
  const cfg = await json('/api/config').catch(() => ({ ai: false }));
  useServerVoice(cfg.voice === 'sarvam');
  if (!cfg.ai) { $('notice').textContent = 'AI key not set — prescriptions are read by the built-in rules.'; $('notice').classList.remove('hidden'); }
  $('lookup').onsubmit = (e) => { e.preventDefault(); if ($('lookupId').value.trim()) openPatient($('lookupId').value); };
  $('scanBtn').onclick = scan;
  const fromUrl = new URLSearchParams(location.search).get('id');
  if (fromUrl) openPatient(fromUrl);
  loadQueue();
  setInterval(loadQueue, 5000);
})();
