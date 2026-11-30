# Sushruta — voice-first OPD intake

Patients in a busy Indian OPD wait for hours and then get about two minutes with the doctor.
Sushruta uses the waiting time: the patient **speaks** their symptoms in their own language, a
voice assistant takes their history one question at a time, and the doctor opens a one-screen
profile by scanning a QR code. The doctor then **dictates** the prescription, and the patient
receives it in their own language, read aloud.

Sushruta never diagnoses. It only collects, structures and translates patient-reported history.

## Run it

```bash
docker compose up --build
```

Open <http://localhost:3000>. No `.env` file and no API keys are needed.

- **Patient:** <http://localhost:3000/patient> — pick a language, press the mic, speak.
- **Doctor:** <http://localhost:3000/doctor> — open a patient from the queue, by ID, or by QR scan.
- Demo patients are seeded on first start: `SUS-1001` (Hindi, 3-week cough, with an earlier
  visit) and `SUS-1002` (Tamil, toothache).

Use **Chrome** for voice: speech recognition and the QR camera scanner use built-in browser APIs.
On other browsers the app falls back to typing and ID entry. Microphone and camera need
`localhost` or HTTPS.

Without Docker: `npm install && npm start` (Node 22).

## What it does

| Step | Patient says | Sushruta does |
|------|--------------|---------------|
| 1 | Taps हिन्दी | "नमस्ते, मैं सुश्रुत हूँ। आपको क्या तकलीफ़ है?" (spoken) |
| 2 | "तीन हफ्ते से खांसी है" | Detects *cough* and *3 weeks*, reads back "3 हफ्ते, सही है?" |
| 3 | "हाँ" | Asks cough follow-ups: evening fever, weight loss, blood in cough |
| 4 | Answers history, medicines, allergies, age | Confirms age aloud, then reads back a full summary |
| 5 | "हाँ" | Shows ID `SUS-xxxx` + QR: "यह कोड डॉक्टर को दिखाइए" |
| 6 | — | Doctor dictates "Paracetamol 650 twice daily after food five days" |
| 7 | — | Patient's screen shows and speaks "Paracetamol 650, दिन में दो बार, खाने के बाद, 5 दिन तक" |

**Languages:** Hindi, English, Tamil, Bengali, Marathi (questions, replies and prescriptions).

### When things go wrong

- **Noise / nothing heard / low confidence:** "आवाज़ साफ़ नहीं आई…" — after two failures, tap buttons appear.
- **Accents and mixed language:** keyword lexicons cover native script and romanised forms
  (Hinglish works); numbers and durations are always read back for confirmation.
- **Misheard values:** "नहीं, दो हफ्ते" during a read-back corrects the value directly.
- **Silence:** the question is repeated after 8 s; after 20 s the assistant pauses politely.
- **Unclear medicine names:** fuzzy-matched against common Indian medicines; unknown ones are
  highlighted and must be confirmed by the doctor.
- **Red flags** (chest pain, breathlessness, blood in cough, fainting, one-sided weakness,
  suicidal thoughts): the interview stops, a full-screen red alert is spoken, and the patient
  moves to the top of the doctor's queue as **URGENT**.

## Architecture

```
public/           static frontend (no build step)
  patient.*       WhatsApp-style voice chat
  doctor.*        queue, profile, dictation, timeline, QR scan
  speech.js       Web Speech API wrapper (listen / speak)
server/
  index.js        Express API (see specs/001-voice-opd-intake/contracts/api.md)
  store.js        JSON-file storage + demo seed
  ai.js           optional Claude call (only with ANTHROPIC_API_KEY)
  engine/
    lexicon.js    multilingual keywords, numbers, durations, red flags
    i18n.js       question bank in 5 languages
    intake.js     slot-filling conversation state machine
    profile.js    doctor profile + screening prompts + spoken summary
    prescription.js  dictation parser + patient-language rendering
tests/            node --test unit tests (npm test)
specs/            Spec Kit artifacts: spec, plan, research, data model, tasks
```

## What it depends on

| Dependency | Used for | If it gets costly or stops working |
|------------|----------|-------------------------------------|
| Browser Web Speech API (speech-to-text, text-to-speech) | Listening and speaking | Free in the browser. If unavailable, the app switches to typing and tap buttons. Can be replaced by a self-hosted speech model later. |
| Sarvam AI text-to-speech (optional, `SARVAM_API_KEY`) | Natural Indian voices (Bulbul) for every question, prescription and the doctor's summary | Off without a key. If Sarvam fails, is slow (10 s) or runs out of quota, the browser voice speaks instead. Audio is cached per sentence, so repeated questions cost nothing. |
| Built-in rule engine | Questions, understanding answers, red flags, prescription parsing | Runs locally, costs nothing, no network. |
| Claude API (optional, `ANTHROPIC_API_KEY`) | Reading patient answers the rules can't (slang, unusual phrasing, off-topic replies) and unusual prescription dictation | Off by default. On any error, timeout or missing key, the built-in rules are used. |
| `qrcode` npm package | QR image generation | Pure JavaScript, no service. |

## Changing what Sushruta says

Every question, reply and button label is in `server/templates/<lang>.json`, one file per
language. See [`server/templates/README.md`](server/templates/README.md) for what each key means.

## The optional AI key: what it can and can't do

With `ANTHROPIC_API_KEY` set, Claude reads each patient answer and fills a fixed form: is the
answer relevant, yes/no, duration, age, severity, complaint category, danger signs. The rule
engine then decides what to ask next, from the same template files.

- The AI never writes anything the patient hears, so it cannot ask its own questions,
  name a disease or suggest a medicine.
- It can add a danger sign the keyword lists missed, but can never remove one.
- Off-topic answers ("माइकल जैक्सन 3 दिन से सो रहा है") are asked again instead of being saved.
- If the API is slow, fails or refuses, the rule-based reading is used for that turn.
- Each answer adds roughly 1–3 seconds of waiting while the AI reads it.

## Configuration

Copy `.env.example` to `.env` only if you want the optional layers: `ANTHROPIC_API_KEY` (AI answer reading) and `SARVAM_API_KEY` (natural voices, speaker set by `SARVAM_SPEAKER`, default `shubh`). The app starts and works without either. `docker compose up` reads the same `.env`.

**Bring your own key (hosted demo).** The public deployment has no keys. On the home page,
*Optional: use your own API keys* lets a visitor paste an Anthropic and/or Sarvam key. The keys
stay in that browser (localStorage) and are sent to this app's `/api` routes in the
`x-anthropic-key` / `x-sarvam-key` headers; the server uses them for that request only and
never stores or logs them (`server/keys.js`). A wrong key just falls back to the rules and
the browser voice.

**Deploy on Render.** `render.yaml` is a blueprint for a free Docker web service with no keys:
Render → New → Blueprint → this repo.

## Development

Built spec-first with [GitHub Spec Kit](https://github.com/github/spec-kit): see
`.specify/memory/constitution.md` and `specs/001-voice-opd-intake/`.

```bash
npm test
```
