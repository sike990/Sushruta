# Tasks: Voice-First OPD Intake

**Input**: Design documents from `/specs/001-voice-opd-intake/`
**Format**: `[ID] [P?] [Story] Description` — `[P]` = can run in parallel (different files)

## Phase 1: Setup

- [ ] T001 Create `package.json` (ESM, scripts: start, test) and install express, qrcode
- [ ] T002 [P] Create `Dockerfile`, `docker-compose.yml` (port 3000, data volume), `.env.example`
- [ ] T003 [P] Create `server/index.js` serving `public/` and `GET /api/config`

## Phase 2: Foundational

- [ ] T004 Create `server/store.js` (JSON persistence, ID generation, demo seed SUS-1001/1002)
- [ ] T005 [P] Create `server/engine/lexicon.js` (complaints, red flags, yes/no, numbers, units in 5 languages)
- [ ] T006 [P] Create `server/engine/i18n.js` (question bank and UI phrases in 5 languages)
- [ ] T007 [P] Create `public/speech.js` (listen with confidence, speak, silence timers, fallback)
- [ ] T008 [P] Create `public/styles.css` and `public/index.html` landing page

**Checkpoint**: server boots with no keys and serves the landing page.

## Phase 3: User Story 1 + 2 — Patient voice intake with red-flag stop (P1) 🎯 MVP

- [ ] T009 [US1] Implement `server/engine/intake.js` slot-filling state machine with confirm and retry
- [ ] T010 [US2] Add red-flag check before every turn in `intake.js`; status `urgent`
- [ ] T011 [US1] Implement `server/engine/profile.js` (structured profile + suggested questions)
- [ ] T012 [US1] Add routes `POST /api/intake`, `POST /api/intake/:visitId/answer`, `GET /api/patients/:id/qr`
- [ ] T013 [US1] Build `public/patient.html` + `patient.js` (language pick, chat, mic, tap fallbacks, QR screen)
- [ ] T014 [US2] Full-screen spoken red alert in `patient.js`
- [ ] T015 [P] [US1] Unit tests for lexicon, duration parsing and red flags in `tests/engine.test.js`

**Checkpoint**: Stories 1 and 2 verified in browser.

## Phase 4: User Story 3 — Doctor reads the profile (P2)

- [ ] T016 [US3] Add `GET /api/queue`, `GET /api/patients/:id`
- [ ] T017 [US3] Build `public/doctor.html` + `doctor.js` (queue, ID entry, QR scan, profile view, spoken summary)

## Phase 5: User Story 4 — Dictated prescription (P2)

- [ ] T018 [US4] Implement `server/engine/prescription.js` (parse dictation, known-medicine check, patient-language render)
- [ ] T019 [US4] Add routes `POST /api/prescription/parse`, `POST /api/visits/:id/prescription`, `GET /api/visits/:id`
- [ ] T020 [US4] Doctor dictation UI with editable table; patient page polling + read-aloud
- [ ] T021 [P] [US4] Unit tests for prescription parsing

## Phase 6: User Story 5 — Visit history (P3)

- [ ] T022 [US5] Timeline of past visits on doctor profile view

## Phase 7: Polish

- [ ] T023 [P] Optional AI understanding in `server/ai.js` (Anthropic, only with key)
- [ ] T024 README with run instructions, architecture and dependency notes
- [ ] T025 Verify clean `docker compose up` and run quickstart scenarios

## Dependencies

Setup → Foundational → US1/US2 → US3 → US4 → US5 → Polish. Commit after each task group.
