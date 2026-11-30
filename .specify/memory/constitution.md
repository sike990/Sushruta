# Sushruta Constitution

## Core Principles

### I. Voice-First
Every patient-facing step MUST be completable by speaking and listening alone. Every question
and message the app shows a patient MUST also be spoken aloud and have a replay button. Text
and tap buttons are fallbacks, never the primary path. Rationale: many OPD patients cannot read
or type comfortably.

### II. Runs Without Secret Keys
The app MUST start with `docker compose up` and show its main screen with no `.env` file and
no API keys. The full demo flow (intake, profile, QR, prescription) MUST work offline using the
built-in rule-based engine. An AI provider key, when present, MAY improve questioning and
translation; when absent, the UI MUST say "AI key not set — using built-in engine" rather than
failing. Rationale: judges start the app without keys.

### III. Never Diagnose (NON-NEGOTIABLE)
The assistant MUST only collect, structure and translate patient-reported history. It MUST NOT
name a disease, suggest a medicine, or reassure. Red-flag symptoms MUST stop the interview and
show an emergency alert immediately. Every profile MUST be labelled "Patient-reported history".

### IV. Verify What Was Heard
Durations, ages and doses MUST be read back for confirmation before they are saved. The
original transcript MUST always be visible to the doctor. Low-confidence or empty speech input
MUST trigger a retry, never a silent wrong entry.

### V. Simple and Self-Contained
One Node.js service, no frontend build step, no native modules, no external database. Prefer
browser APIs (Web Speech, BarcodeDetector) over third-party services. New dependencies need a
clear reason.

## Technical Constraints

- Runtime: Node.js 22, Express. Frontend: plain HTML, CSS and ES modules served statically.
- Storage: a JSON file under `data/`, mounted as a Docker volume.
- Delivery: `docker-compose.yml` exposing port 3000; `.env.example` with placeholders only.
- Languages supported at launch: Hindi, English, Tamil, Bengali, Marathi.
- Patient health data stays on the server instance; no third-party analytics.

## Development Workflow

- Work follows Spec Kit: constitution → spec → plan → tasks → implement.
- Commit after every completed step with a Conventional Commit message
  (`feat:`, `fix:`, `docs:`, `chore:`).
- Each user story is verified in a real browser against its acceptance scenarios before the
  next story starts.
- The app is checked to boot from a clean clone with `docker compose up` before submission.

## Governance

This constitution overrides other practices in this repository. Amendments are made by editing
this file with a version bump (MAJOR for removed or redefined principles, MINOR for new
principles or sections, PATCH for wording) and a commit that explains the change. Every plan
MUST include a Constitution Check against Principles I–V.

**Version**: 1.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
