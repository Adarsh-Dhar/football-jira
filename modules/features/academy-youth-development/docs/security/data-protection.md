# Data Protection

The academy handles children's data — heightened obligations.

## Classification

| Class | Examples | Handling |
| ----- | -------- | -------- |
| Public | Event listings | Normal access |
| Internal | Attendance summaries, plans | Staff + related guardians |
| Restricted | Safeguarding details, medical docs | Safeguarding roles only |
| Highly sensitive | DOB, health notes | Minimal collection, redacted logs |

## Rules

- **Minimisation** — collect only what workflows need; do not
  duplicate full medical records (store document references).
- **Club isolation** — every query is `club_id`-scoped;
  cross-club access is impossible by policy.
- **Log redaction** — `config/logging.config.ts` redacts
  passwords, tokens, DOB, medical notes and safeguarding
  details.
- **Retention** — children's records need defined retention and
  deletion rules; implement archival jobs before go-live
  (see `operations/` and `jobs/`).
- **Encryption** — TLS in transit; storage credentials via env/
  secrets manager only.
- **Uploads** — `config/storage.config.ts` caps size (25 MB) and
  MIME types; `middleware/validate-upload.ts` enforces.
