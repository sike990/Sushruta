# Sushruta wording templates

Everything Sushruta says or shows to a patient is in these files, one per language:

| File | Language |
|------|----------|
| `hi.json` | Hindi |
| `en.json` | English |
| `ta.json` | Tamil |
| `bn.json` | Bengali |
| `mr.json` | Marathi |

Change the text between the quotes, save, and restart the app (`docker compose up --build`).
Don't rename the keys on the left. Run `npm test` afterwards: it checks that every language
has every key and that no `{placeholder}` was lost.

## Sections

| Section | What it is | Example (Hindi) |
|---------|------------|-----------------|
| `phrases` | Sentences the assistant speaks | `"duration": "यह तकलीफ़ कितने दिनों से है?"` |
| `answer_buttons` | Tap buttons shown under a question | `"yes": "हाँ"` |
| `complaints` | Name of each complaint, used in the summary | `"cough": "खांसी"` |
| `symptom_questions` | Follow-up yes/no questions | `"weight_loss": "क्या हाल में वज़न कम हुआ है?"` |
| `symptom_labels` | Short names of those symptoms, used in the summary | `"weight_loss": "वज़न कम होना"` |
| `units` | Duration units. English uses `singular\|plural` | `"week": "हफ्ते"` |
| `age_unit` | Word after the age in the read-back | `"साल"` |
| `prescription` | How a medicine line is read to the patient | `"times": "दिन में {n} बार"` |
| `screen` | Small on-screen hints (not spoken) | `"listening": "सुन रहा हूँ…"` |

## Placeholders

Words in curly brackets are filled in by the app. Keep them, but you can move them anywhere in
the sentence.

| Placeholder | Filled with | Used in |
|-------------|-------------|---------|
| `{x}` | The value being confirmed: "3 हफ्ते", "42 साल" | `confirm`, `summary_also`, `summary_age` |
| `{complaint}` | Complaint name | `summary` |
| `{duration}` | "3 हफ्ते" | `summary` |
| `{also}`, `{age}` | The `summary_also` and `summary_age` sentences, or nothing | `summary` |
| `{n}` | Times per day (Hindi uses the words in `number_words`) | `prescription.times` |
| `{d}` | Number of days | `prescription.days` |

## Phrases and when they are spoken

| Key | When |
|-----|------|
| `greet` | First message after choosing a language |
| `complaint_simple` | The first answer named no known complaint |
| `no_problem` | The patient says they have no problem or it is already cured |
| `ask_new_problem` | They then say they do have another problem |
| `followup_done` | They have no other problem; the visit is recorded as a follow-up |
| `duration`, `duration_simple` | How long; the simple version is used if the first answer was unclear |
| `severity` | Pain-type complaints only |
| `past`, `meds`, `allergy`, `age`, `age_simple` | History questions at the end |
| `confirm` | Read-back of a heard duration or age |
| `retry_noise` | Nothing heard, or the speech was unclear |
| `retry_yesno` | A yes/no answer was not understood |
| `summary` (+ `summary_also`, `summary_age`) | The full read-back at the end |
| `correction` | The patient said the summary is wrong |
| `done` | Intake finished; QR code shown |
| `urgent` | A danger sign was heard |
| `rx_ready` | Heading when the prescription arrives |

Which follow-up questions each complaint gets, and which "yes" answers count as emergencies, is
logic, not wording, so it stays in `server/engine/i18n.js` (`PLANS`, `RED_FLAG_ON_YES`).
