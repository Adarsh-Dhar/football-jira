# Data Dictionary

Key columns and constraints per table. Full DDL lives in
`database/migrations/`.

## academy_players

| Column | Type | Notes |
| ------ | ---- | ----- |
| id | uuid PK | `gen_random_uuid()` |
| club_id | uuid NOT NULL | Tenant scope |
| first_name / last_name | text NOT NULL | |
| date_of_birth | date NOT NULL | Drives age-group calc |
| status | text | CHECK: active, inactive, withdrawn, graduated |
| joined_at | timestamptz | |

## guardians / player_guardians / guardian_consents

- `guardians`: profile + `emergency_contact` flag; unique
  `(club_id, lower(email))` partial index.
- `player_guardians`: relationship enum (parent, legal_guardian,
  grandparent, sibling, other); flags `is_primary`,
  `can_collect`, `can_consent`; `active` soft-delete.
- `guardian_consents`: `consent_type` + `status`
  (pending/granted/withdrawn/expired/rejected), `granted_at`,
  `expires_at`, `withdrawn_at`.

## academy_teams / team_players

- `academy_teams`: unique `(club_id, season, age_group, name)`.
- `team_players`: unique `(team_id, player_id)`; `left_at` marks
  departure; jersey 1–99.

## training_sessions / attendance

- `training_sessions`: `status` scheduled/completed/cancelled/
  postponed; `ends_at > starts_at` enforced.
- `session_participants`: invite list per session.
- `attendance_records`: unique `(session_id, player_id)`;
  status present/absent/late/excused.

## development_*

- `development_plans`: per player, period-bounded, status
  draft/active/completed/archived.
- `development_goals`: `progress` 0–100, status enum incl.
  partially_achieved.
- `development_reviews`: JSONB strengths/areas/next_steps.

## assessments

- `assessment_templates`: versioned per `(club_id, name)`;
  `club_id` NULL = global template.
- `assessments`: `overall_score numeric(5,2)`, `results` JSONB.

## trials / registrations / contracts / pathways

- `trials`: applicant fields support unauthenticated intake;
  status applied→invited→attended→offered/rejected/withdrawn.
- `registrations`: unique `(player_id, season, category)`;
  fee_status unpaid/paid/waived/refunded.
- `contracts`: e-signature fields (`signature_provider`,
  `signature_envelope_id`, `signed_at`).
- `pathways` + `player_transitions`: transitions carry
  from/to stage, approval fields, status workflow.

## safeguarding_cases / documents / academy_events

- `safeguarding_cases`: `case_reference` unique per club;
  severity low→critical; `restricted_details` is sensitive.
- `documents`: polymorphic owner; status incl. verified/expired;
  `expires_at` for renewals.
- `academy_events` + `event_participants`: RSVP workflow,
  `checked_in_at`.

## Infrastructure

- `notifications`: channel email/sms/whatsapp/push; queued→sent.
- `guardian_device_tokens`: push tokens per guardian;
  `UNIQUE (club_id, token)`, `active` flag, `last_seen_at`.
- `player_availability`: cross-module availability signals
  (injury/suspension/leave); append-only history per player.
- `audit_logs`: actor, action, resource, outcome, request_id.
- `integration_sync_records`: dedupe key
  `(provider, entity_type, entity_id, direction)`.
- `event_outbox`: pending→published with retry fields.
- `idempotency_records`: unique `(club_id, idempotency_key)`,
  `expires_at` for cleanup.
- `academy_reference_data`: `(domain, key)` lookups;
  `club_id` NULL = global.
