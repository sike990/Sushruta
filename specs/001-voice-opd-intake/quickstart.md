# Quickstart Validation

## Prerequisites
Docker Desktop running. Chrome for voice.

## Start
```bash
docker compose up --build
```
Open http://localhost:3000. No `.env` needed.

## Scenarios
1. **Keyless start**: home page loads; patient page shows "AI key not set — using built-in engine".
2. **Story 1**: Patient → Hindi → say "तीन हफ्ते से खांसी है" → answer follow-ups → confirm
   "हाँ" → ID `SUS-xxxx` and QR shown.
3. **Story 2**: new intake → say "सीने में दर्द है" → red full-screen alert, spoken.
4. **Story 3**: Doctor page → queue shows the visit (urgent first) → open → all sections and
   transcript visible → play summary.
5. **Story 4**: dictate "Paracetamol 650 twice daily after food for five days" → table filled →
   Confirm → patient page shows it in Hindi within 5 s and reads it aloud.
6. **Story 5**: open demo patient `SUS-1001` → timeline shows the earlier visit.
7. **Unit tests**: `npm test` passes.
