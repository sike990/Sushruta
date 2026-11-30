# Feature Specification: Voice-First OPD Intake

**Feature Branch**: `001-voice-opd-intake`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Sushruta: while waiting in an Indian OPD, patients speak their symptoms in their own language to an assistant that takes their history and builds a one-screen profile for the doctor. The doctor dictates the prescription, which returns to the patient in their language, spoken aloud. Must handle noise, accents, mixed languages and misheard input, and must never diagnose."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Patient gives history by voice (Priority: P1)

A patient waiting in the OPD queue opens Sushruta on their phone, picks their language, and
speaks their problem ("Teen hafte se khaansi hai, shaam ko bukhar aata hai"). The assistant asks
one short follow-up question at a time, spoken aloud, each chosen from the previous answers. At
the end it reads a summary back, the patient confirms or corrects it, and receives a patient ID
and QR code to show the doctor.

**Why this priority**: This is the core value: it turns idle waiting time into history-taking.
Without it, nothing else exists.

**Independent Test**: Open the patient page, complete an intake for a cough complaint using
voice only, and confirm a profile with an ID and QR code is produced.

**Acceptance Scenarios**:

1. **Given** the patient picked Hindi, **When** they say their main complaint, **Then** the
   transcript appears as a chat bubble and the next question is spoken in Hindi within 3 seconds.
2. **Given** the patient said "teen hafte", **When** the duration is captured, **Then** the
   assistant asks "Teen hafte, sahi hai?" before saving it.
3. **Given** at most eight questions have been asked, **When** the history is complete, **Then**
   the assistant reads back a summary and asks the patient to confirm.
4. **Given** the patient confirms, **Then** an ID in the format `SUS-1234` and a QR code are shown
   and the assistant says "Show this code to the doctor" in the patient's language.

---

### User Story 2 - Red-flag safety stop (Priority: P1)

If at any point the patient mentions a danger sign (chest pain, breathlessness, blood in cough,
fainting, heavy bleeding, one-sided weakness, suicidal thoughts), the interview stops and a
full-screen red alert tells them, aloud, to go to the emergency counter now.

**Why this priority**: Patient safety; the product targets non-urgent OPD but cannot ignore
urgent cases that arrive there.

**Independent Test**: Start an intake and say "seene mein dard hai"; the alert must appear
within one reply.

**Acceptance Scenarios**:

1. **Given** an intake in progress, **When** the patient mentions chest pain in any supported
   language, **Then** a full-screen red alert appears and is spoken aloud.
2. **Given** a red flag was raised, **Then** the saved profile is marked Urgent and appears at
   the top of the doctor's list.

---

### User Story 3 - Doctor reads the profile (Priority: P2)

The doctor scans the patient's QR code or types the ID and sees one screen: red flags at the top,
then chief complaint, duration, symptoms, history, medicines, allergies, suggested next
questions, and the original transcript. A play button reads a short spoken summary.

**Why this priority**: The profile only creates value once the doctor can read it in seconds.

**Independent Test**: Open the doctor page, enter a seeded demo ID, and verify every profile
section is shown.

**Acceptance Scenarios**:

1. **Given** a completed intake, **When** the doctor enters its ID, **Then** the full profile is
   shown on one screen, labelled "Patient-reported history".
2. **Given** the profile is open, **When** the doctor presses play, **Then** a spoken summary of
   about 30 seconds plays.
3. **Given** an unknown ID, **Then** the doctor sees "No patient found" and can try again.

---

### User Story 4 - Doctor dictates, patient hears the prescription (Priority: P2)

The doctor presses "Dictate prescription" and says "Paracetamol 650, twice daily after food,
five days". The app turns it into an editable table. After the doctor confirms, the patient's
screen shows the prescription in their language with a "Read aloud" button.

**Why this priority**: Closes the loop and removes illegible handwriting, but depends on
Stories 1 and 3.

**Independent Test**: Dictate one medicine line on the doctor page, confirm it, and verify the
patient page shows and speaks it in Hindi.

**Acceptance Scenarios**:

1. **Given** the doctor dictates one medicine line, **Then** the table is filled with medicine,
   dose, frequency, food timing and days.
2. **Given** a medicine name not in the known list, **Then** that row is highlighted and must be
   confirmed by the doctor.
3. **Given** the doctor confirms, **Then** within 5 seconds the patient's screen shows the
   prescription in the patient's language and can read it aloud.

---

### User Story 5 - Returning patient history (Priority: P3)

When a returning patient's ID is opened, the doctor sees earlier visits on a timeline, including
visits to other specialists, so the patient does not repeat their story.

**Why this priority**: Valuable but not needed for a first demo.

**Independent Test**: Open a seeded demo patient with two visits and verify the timeline.

**Acceptance Scenarios**:

1. **Given** a patient with an earlier visit, **When** the doctor opens their ID, **Then** past
   visits are listed newest first with date, complaint and prescription.

---

### Edge Cases

- **Background noise / empty transcript**: assistant says "I couldn't hear clearly, please hold
  the phone closer and speak again". After two failures it shows Yes / No / Don't know buttons.
- **Strong accents**: recognised text is interpreted by meaning, not exact spelling; the
  read-back step catches errors.
- **Mixed language** (Hinglish, Tanglish): accepted at any point; replies stay in the chosen
  language.
- **Silence**: after 8 seconds the question is repeated once; after 20 seconds progress is saved
  and the patient is told to press the mic when ready.
- **Unrelated answer**: the question is rephrased more simply, once.
- **Browser without speech recognition**: a text box appears instead and a notice explains it.
- **No AI key configured**: the built-in engine runs every flow and a small notice says so.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Patients MUST be able to choose Hindi, English, Tamil, Bengali or Marathi.
- **FR-002**: The system MUST capture patient speech and show it as text.
- **FR-003**: The system MUST speak every assistant message aloud and offer replay.
- **FR-004**: The assistant MUST ask one follow-up question at a time, chosen from previous
  answers, covering complaint, duration, severity, pattern, related symptoms, past illnesses,
  medicines, allergies and age, with at most eight questions.
- **FR-005**: The system MUST read back durations and ages for confirmation before saving.
- **FR-006**: The system MUST detect red-flag phrases in every supported language and stop the
  interview with a spoken full-screen alert.
- **FR-007**: The assistant MUST NOT name a disease, suggest a medicine or reassure.
- **FR-008**: The system MUST generate a structured profile and a unique patient ID with QR code.
- **FR-009**: Doctors MUST be able to open a profile by scanning the QR code or typing the ID.
- **FR-010**: The system MUST list waiting patients for the doctor with Urgent ones first.
- **FR-011**: The system MUST convert a dictated prescription into an editable table.
- **FR-012**: The system MUST deliver the confirmed prescription to the patient's screen in the
  patient's language, readable aloud.
- **FR-013**: The system MUST store visits per patient and show them as a timeline.
- **FR-014**: The system MUST start and run all flows without any secret keys.

### Key Entities

- **Patient**: ID, optional name, age, sex, preferred language, list of visits.
- **Visit**: date, status (in progress, waiting, urgent, done), conversation transcript,
  structured profile, red flags, prescription.
- **Profile**: chief complaint, duration, symptoms, severity, pattern, history, medicines,
  allergies, suggested next questions.
- **Prescription item**: medicine, dose, frequency, food timing, days, confidence flag.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A patient can complete an intake with voice alone, without typing or reading.
- **SC-002**: An intake takes under 4 minutes for a single complaint.
- **SC-003**: The doctor sees the full profile within 5 seconds of entering the ID.
- **SC-004**: 100% of red-flag phrases in the test list trigger the alert within one reply.
- **SC-005**: A dictated prescription reaches the patient's screen in their language within
  5 seconds of confirmation.
- **SC-006**: The app starts from a clean clone with one command and no keys.

## Assumptions

- Patients use a smartphone browser; the real WhatsApp channel is out of scope for the prototype
  and the chat only looks like WhatsApp.
- Speech recognition uses what the browser provides; Chrome is the reference browser.
- No login for the prototype; possession of the patient ID grants access to that profile.
- Diagnosis, appointment booking and payments are out of scope.
- An optional AI provider key can improve phrasing and translation but is never required.
