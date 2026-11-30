# Research: Voice-First OPD Intake

## Speech-to-text
- **Decision**: Browser Web Speech API (`SpeechRecognition`) with `lang` set to `hi-IN`, `en-IN`,
  `ta-IN`, `bn-IN`, `mr-IN`.
- **Rationale**: free, no key, supports all five Indian locales in Chrome, returns a confidence
  score used for the retry rule.
- **Alternatives**: hosted STT APIs (need keys, violate Principle II); on-device Whisper (too
  heavy for a phone browser).

## Text-to-speech
- **Decision**: `speechSynthesis` choosing a voice whose `lang` matches the locale, falling back
  to the default voice. Text is always shown as well.
- **Alternatives**: cloud TTS (needs keys).

## Conversation engine
- **Decision**: rule-based slot filling. Slots: complaint, duration, severity, pattern,
  related symptoms (chosen by complaint category), past illnesses, medicines, allergies, age.
  Answers are matched against per-language keyword lexicons in native script and romanised form.
- **Rationale**: deterministic, instant, works offline, cannot diagnose by construction.
- **AI enhancement**: when `ANTHROPIC_API_KEY` is set and the rules extract nothing from an
  answer, the answer is sent to Claude with a prompt that returns only slot JSON.

## Prescription parsing
- **Decision**: regex parser for dictated English: medicine name, dose (number + unit),
  frequency (once/twice/thrice, OD/BD/TDS, 1-0-1), food timing, days/weeks. Names are checked
  against a list of common Indian medicines; unknown names are flagged for confirmation.
- **Patient rendering**: per-language templates ("दिन में दो बार, खाने के बाद, 5 दिन").

## QR codes
- **Decision**: `qrcode` npm package renders SVG on the server. The doctor page uses
  `BarcodeDetector` when the browser has it; typing the ID or tapping the queue always works.

## Real-time delivery
- **Decision**: the patient page polls the visit every 3 seconds after intake ends.
- **Alternatives**: WebSockets (more moving parts for no visible gain in a demo).

## Storage
- **Decision**: one JSON file, written after each change, mounted as a Docker volume; seeded with
  two demo patients on first start.
