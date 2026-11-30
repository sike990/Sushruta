# Data Model: Voice-First OPD Intake

## Patient
| Field | Type | Rules |
|-------|------|-------|
| id | string | `SUS-` + 4 digits, unique |
| name | string? | optional |
| age | number? | 0–120, confirmed by read-back |
| sex | string? | optional |
| lang | enum | `hi`, `en`, `ta`, `bn`, `mr` |
| visits | Visit[] | newest last |

## Visit
| Field | Type | Rules |
|-------|------|-------|
| id | string | unique |
| createdAt | ISO date | |
| status | enum | `intake` → `waiting` / `urgent` → `done` |
| state | object | engine state: current step, slots, retries, pending confirm |
| transcript | Message[] | `{from: 'patient'|'assistant', text, at}` |
| redFlags | string[] | red-flag ids detected |
| profile | Profile? | set when intake completes |
| prescription | Item[] | set when doctor confirms |

State transitions: `intake` → `urgent` (red flag) or `waiting` (confirmed summary) → `done`
(doctor confirms prescription).

## Profile
chiefComplaint, complaintCategory, duration `{value, unit, text}`, severity, pattern,
symptoms[], pastIllness, medicines, allergies, age, suggestedQuestions[], label
"Patient-reported history".

## Prescription Item
medicine, dose, frequency (per day), timing (`before_food` | `after_food` | `any`), days,
known (boolean), raw (dictated text).
