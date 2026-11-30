# Implementation Plan: Voice-First OPD Intake

**Branch**: `001-voice-opd-intake` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-voice-opd-intake/spec.md`

## Summary

A single Node.js web service serves two mobile-first pages: `/patient` (WhatsApp-style voice
chat) and `/doctor` (queue, profile, dictation). Speech-to-text and text-to-speech run in the
browser through the Web Speech API. A server-side, rule-based intake engine drives the
conversation as slot filling with multilingual keyword lexicons, so every flow works with no API
keys. An optional Anthropic key adds AI understanding for answers the rules cannot parse.
Prescriptions are parsed from dictated English by rules and rendered back to the patient through
per-language templates. Data is stored in one JSON file.

## Technical Context

**Language/Version**: Node.js 22 (ES modules); browser JavaScript (ES2022)
**Primary Dependencies**: express (HTTP), qrcode (QR SVG generation)
**Storage**: JSON file at `data/db.json` (Docker volume)
**Testing**: `node --test` unit tests for the engine and parsers; manual browser checks per story
**Target Platform**: Linux container; Chrome on Android and desktop as reference browser
**Project Type**: Web application (one service, static frontend)
**Performance Goals**: next question returned in < 300 ms without AI; < 3 s with AI
**Constraints**: starts with no `.env` and no keys; no native modules; no frontend build step
**Scale/Scope**: prototype; one OPD, hundreds of visits; 5 languages

## Constitution Check

| Principle | How the design complies | Status |
|-----------|-------------------------|--------|
| I. Voice-First | Every assistant message is spoken through `speechSynthesis` with a replay icon; mic is the primary input; text box only as fallback | PASS |
| II. Runs Without Secret Keys | Rule-based engine is the default path; AI is used only when `ANTHROPIC_API_KEY` is set; `/api/config` reports status and the UI shows "AI key not set" | PASS |
| III. Never Diagnose | Engine only asks questions from a fixed bank; red-flag lexicon checked before every turn; AI prompt forbids diagnosis and its output is restricted to slot JSON | PASS |
| IV. Verify What Was Heard | Duration and age slots go through a confirm sub-state; transcript stored and shown; empty or low-confidence input returns a retry prompt | PASS |
| V. Simple and Self-Contained | One service, two dependencies, plain static files, JSON storage | PASS |

Post-design re-check: PASS (no violations; Complexity Tracking not needed).

## Project Structure

### Documentation (this feature)

```text
specs/001-voice-opd-intake/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── index.js          # Express app, routes, static serving
├── store.js          # JSON-file persistence + demo seed
├── engine/
│   ├── lexicon.js    # multilingual keywords: complaints, red flags, yes/no, numbers, units
│   ├── i18n.js       # question bank and UI phrases in 5 languages
│   ├── intake.js     # slot-filling state machine (next question, confirm, summary)
│   ├── profile.js    # builds structured profile from slots
│   └── prescription.js # parses dictation, renders patient-language instructions
└── ai.js             # optional Anthropic call; no-op without a key
public/
├── index.html        # landing: choose Patient or Doctor
├── patient.html / patient.js
├── doctor.html / doctor.js
├── speech.js         # Web Speech wrapper (listen, speak, silence timers)
└── styles.css
tests/
└── engine.test.js
Dockerfile
docker-compose.yml
.env.example
```

**Structure Decision**: single web service; frontend is static files served by the same
Express app, so `docker compose up` starts everything on port 3000.

## Complexity Tracking

Not applicable.
