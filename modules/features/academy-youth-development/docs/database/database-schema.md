# Database Schema

Migrations live in `database/migrations/` and run in order.
All tables are PostgreSQL-flavoured SQL carried as ordered
string arrays; the driver is chosen separately
(see `decisions/001-database-choice.md`).

## Table groups

### Players & guardians

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `academy_players` | 001 | Player profiles, status, DOB |
| `guardians` | 002 | Guardian profiles |
| `player_guardians` | 003 | Player↔guardian relationships |
| `guardian_consents` | 004 | Consent records per type |

### Teams & coaches

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `academy_teams` | 005 | Teams by season/age group |
| `team_players` | 006 | Roster membership |
| `academy_coaches` | 007 | Coach profiles |
| `coach_qualifications` | 008 | Qualifications + verification |
| `coach_team_assignments` | 008 | Coach↔team assignments |

### Training & attendance

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `training_sessions` | 009 | Scheduled sessions |
| `training_plans` | 010 | Period training plans |
| `session_participants` | 011 | Invited players per session |
| `attendance_records` | 011 | Present/absent/late/excused |

### Development

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `development_plans` | 012 | Per-player development plans |
| `development_goals` | 013 | Goals with progress |
| `development_reviews` | 014 | Coach reviews |
| `assessments` | 015 | Assessment instances |
| `assessment_templates` | 016 | Reusable templates/criteria |

### Recruitment & progression

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `trials` | 017 | Trial applications |
| `trial_feedback` | 018 | Assessor feedback |
| `registrations` | 019 | Season registrations |
| `contracts` | 020 | Agreements & e-signature state |
| `pathways` | 021 | Progression pathways |
| `player_transitions` | 022 | Stage transitions |

### Administration

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `safeguarding_cases` | 023 | Restricted case records |
| `documents` | 024 | Document metadata & verification |
| `academy_events` | 025 | Camps, tournaments, meetings |
| `event_participants` | 026 | RSVPs and check-ins |

### Infrastructure

| Table | Migration | Purpose |
| ----- | --------- | ------- |
| `notifications` | 027 | Outbound notification queue/state |
| `audit_logs` | 028 | Access & mutation audit trail |
| `integration_sync_records` | 029 | Provider sync state |
| `event_outbox` | 030 | Transactional event outbox |
| `idempotency_records` | 030 | Request idempotency keys |
| `academy_reference_data` | 030 | Club/global lookup values |

## Design rules

- Every club-owned row carries `club_id` (enforced in application
  layer until shared `clubs` table FK is wired).
- Foreign keys use `ON DELETE CASCADE` for owned children and
  `SET NULL` for optional references.
- Status columns have `CHECK` constraints; uniqueness via
  `UNIQUE`/partial unique indexes.
- `safeguarding_cases.restricted_details` is access-restricted —
  see `security/safeguarding-access.md`.
- Children's medical data is **not** stored in full here;
  documents hold references to external/verified storage.
