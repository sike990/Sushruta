import './env.js';
import express from 'express';
import path from 'node:path';
import QRCode from 'qrcode';
import * as store from './store.js';
import { answer, greeting, expecting } from './engine/intake.js';
import { canonicalAnswer } from './engine/understand.js';
import { detectRedFlags, parseYesNo } from './engine/lexicon.js';
import { renderProfile, spokenSummary } from './engine/profile.js';
import { parsePrescription, renderPrescription } from './engine/prescription.js';
import { LANGS, t, screenText } from './engine/i18n.js';
import { aiEnabled, understandPrescription, interpretAnswer } from './ai.js';
import { ttsEnabled, synthesize } from './tts.js';
import { requestKeys } from './keys.js';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);
const PUBLIC = path.resolve('public');

app.use(express.json({ limit: '100kb' }));
app.use('/api', requestKeys);
app.use(express.static(PUBLIC, { extensions: ['html'] }));

const bad = (res, status, error) => res.status(status).json({ error });

app.get('/api/config', (_req, res) => {
  res.json({ ai: aiEnabled(), voice: ttsEnabled() ? 'sarvam' : 'browser', languages: Object.entries(LANGS).map(([code, l]) => ({ code, ...l, screen: screenText(code) })) });
});

// ---------------------------------------------------------------- natural voice (optional)
app.post('/api/tts', async (req, res) => {
  if (!ttsEnabled()) return bad(res, 404, 'Voice key not set');
  try {
    const audio = await synthesize(req.body?.text ?? '', req.body?.locale);
    res.type('audio/wav').set('cache-control', 'private, max-age=86400').send(audio);
  } catch (err) {
    console.warn('TTS failed:', err.message);
    bad(res, 502, 'Voice service unavailable');
  }
});

// ---------------------------------------------------------------- patient intake
app.post('/api/intake', (req, res) => {
  const lang = LANGS[req.body?.lang] ? req.body.lang : 'hi';
  const returning = req.body?.patientId ? store.getPatient(req.body.patientId) : null;
  const patient = returning ?? store.createPatient(lang);
  const visit = store.createVisit(patient.id, lang);
  const reply = greeting(lang);
  visit.transcript.push({ from: 'assistant', text: reply.text, at: new Date().toISOString() });
  store.save();
  res.json({ patientId: patient.id, visitId: visit.id, lang, reply });
});

app.post('/api/intake/:visitId/answer', async (req, res) => {
  const visit = store.getVisit(req.params.visitId);
  if (!visit) return bad(res, 404, 'Visit not found');
  // Same mishearing fix as public/speech.js, for typed or older clients: "काम हुआ" → "कम हुआ".
  const text = String(req.body?.text ?? '').slice(0, 500).replace(/काम(\s+(?:हुआ|हुई|हो\s+गया|हो\s+गई|हो\s+रहा|हो\s+रही))/g, 'कम$1');
  const confidence = typeof req.body?.confidence === 'number' ? req.body.confidence : undefined;
  const now = new Date().toISOString();
  if (text.trim()) visit.transcript.push({ from: 'patient', text, at: now, confidence });

  // Optional AI reader: classifies the answer, then the rule engine decides what happens next.
  let engineText = text;
  let extraRedFlags = [];
  if (aiEnabled() && text.trim()) {
    const expect = expecting(visit.state);
    const question = [...visit.transcript].reverse().find((m) => m.from === 'assistant')?.text ?? '';
    const verdict = await interpretAnswer({ question, expect, answer: text, lang: visit.lang });
    if (verdict) {
      engineText = canonicalAnswer(expect, verdict, text);
      extraRedFlags = verdict.red_flags ?? [];
      // Never lose a keyword red flag because the AI rewrote the answer.
      if (engineText !== text && parseYesNo(text) !== 'no') extraRedFlags = [...extraRedFlags, ...detectRedFlags(text)];
      visit.transcript[visit.transcript.length - 1].aiReading = engineText === text ? undefined : engineText;
    }
  }
  const reply = answer(visit.state, engineText, confidence, { extraRedFlags });
  visit.transcript.push({ from: 'assistant', text: reply.text, at: now });
  store.finalizeVisit(visit);
  store.save();
  res.json({ reply, done: reply.kind === 'done', urgent: reply.kind === 'urgent', patientId: visit.patientId });
});

app.get('/api/patients/:id/qr', async (req, res) => {
  const patient = store.getPatient(req.params.id);
  if (!patient) return bad(res, 404, 'No patient found');
  const svg = await QRCode.toString(patient.id, { type: 'svg', margin: 1, width: 240 });
  res.type('image/svg+xml').send(svg);
});

// ---------------------------------------------------------------- doctor
function visitView(v, lang) {
  return {
    id: v.id,
    createdAt: v.createdAt,
    status: v.status,
    patientLang: v.lang,
    profile: v.profile ? renderProfile(v.profile, lang) : null,
    spokenSummary: v.profile ? spokenSummary(v.profile, lang) : null,
    transcript: v.transcript,
    prescription: v.prescription,
  };
}

app.get('/api/patients/:id', (req, res) => {
  const patient = store.getPatient(req.params.id);
  if (!patient) return bad(res, 404, 'No patient found');
  const lang = req.query.lang === 'hi' ? 'hi' : 'en';
  const visits = store.visitsOf(patient).map((v) => visitView(v, lang)).reverse(); // newest first
  res.json({ id: patient.id, name: patient.name, age: patient.age, lang: patient.lang, langName: LANGS[patient.lang]?.name, visits });
});

app.get('/api/queue', (_req, res) => {
  res.json(store.queue().map((v) => {
    const p = store.getPatient(v.patientId);
    const r = v.profile ? renderProfile(v.profile, 'en') : null;
    return {
      visitId: v.id, patientId: v.patientId, name: p?.name, age: p?.age, status: v.status,
      lang: LANGS[v.lang]?.name, createdAt: v.createdAt,
      complaint: r?.chiefComplaint, duration: r?.duration, redFlags: r?.redFlags ?? [], screening: r?.screening ?? [],
    };
  }));
});

app.post('/api/prescription/parse', async (req, res) => {
  const text = String(req.body?.text ?? '').slice(0, 2000);
  let items = parsePrescription(text);
  let source = 'rules';
  if (aiEnabled() && (!items.length || items.some((i) => !i.frequency && !i.sos))) {
    const ai = await understandPrescription(text);
    if (ai?.length) { items = ai; source = 'ai'; }
  }
  res.json({ items, source });
});

app.post('/api/visits/:id/prescription', (req, res) => {
  const visit = store.getVisit(req.params.id);
  if (!visit) return bad(res, 404, 'Visit not found');
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 20) : null;
  if (!items?.length) return bad(res, 400, 'No medicines');
  visit.prescription = items.map((i) => ({
    medicine: String(i.medicine ?? '').slice(0, 80), dose: String(i.dose ?? '').slice(0, 30),
    frequency: Number(i.frequency) || null, sos: Boolean(i.sos), timing: ['after_food', 'before_food'].includes(i.timing) ? i.timing : 'any',
    days: Number(i.days) || null, known: Boolean(i.known),
  }));
  visit.status = 'done';
  store.save();
  res.json({ ok: true, patientText: renderPrescription(visit.prescription, visit.lang) });
});

// Patient polls this after intake to receive the prescription in their language.
app.get('/api/visits/:id', (req, res) => {
  const visit = store.getVisit(req.params.id);
  if (!visit) return bad(res, 404, 'Visit not found');
  res.json({
    id: visit.id, patientId: visit.patientId, status: visit.status, lang: visit.lang,
    prescription: visit.prescription ? {
      heading: t('rx_ready', visit.lang),
      lines: renderPrescription(visit.prescription, visit.lang),
    } : null,
  });
});

// Demo helper for recording: clears all visits and re-seeds, keeping cached voice audio.
// Only accepted from this machine.
app.post('/api/demo/reset', (req, res) => {
  // Behind a host's proxy (e.g. Render) requests also arrive from 127.0.0.1, so a forwarded
  // request is never treated as local.
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && !req.get('x-forwarded-for');
  if (!local) return bad(res, 403, 'Only available on the machine running Sushruta');
  store.reset();
  res.json({ ok: true, patients: ['SUS-1001', 'SUS-1002'] });
});

app.use('/api', (_req, res) => bad(res, 404, 'Not found'));

store.load();
app.listen(PORT, () => {
  console.log(`Sushruta running on http://localhost:${PORT} (AI ${aiEnabled() ? 'enabled' : 'key not set, using built-in engine'}; voice: ${ttsEnabled() ? 'Sarvam' : 'browser'})`);
});
