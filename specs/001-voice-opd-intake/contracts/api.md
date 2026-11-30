# HTTP API Contract

All bodies are JSON. Errors return `{ "error": "message" }` with a 4xx status.

| Method | Path | Body | Returns |
|--------|------|------|---------|
| GET | `/api/config` | – | `{ ai: boolean, languages: [...] }` |
| POST | `/api/intake` | `{ lang }` | `{ patientId, visitId, reply }` – starts a visit |
| POST | `/api/intake/:visitId/answer` | `{ text, confidence? }` | `{ reply, done, urgent, profile? }` |
| GET | `/api/patients/:id` | – | patient with visits |
| GET | `/api/patients/:id/qr` | – | `image/svg+xml` QR of the ID |
| GET | `/api/queue` | – | today's visits, urgent first, then waiting by time |
| POST | `/api/prescription/parse` | `{ text }` | `{ items: Item[] }` |
| POST | `/api/visits/:visitId/prescription` | `{ items }` | `{ ok, patientText }` |
| GET | `/api/visits/:visitId` | – | visit with prescription rendered in patient language |

`reply` shape: `{ text, kind: 'question'|'confirm'|'retry'|'summary'|'done'|'urgent',
options?: string[] }`. `options` are tap fallbacks (Yes / No / Don't know).
