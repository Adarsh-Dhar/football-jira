# Data dictionary — match officials competition administration

## `comp_competition_registrations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `competition` | text | no | — |
| `season` | text | no | — |
| `deadline_on` | date | yes | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_match_officials` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `official_name` | text | no | — |
| `role` | text | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_correspondence` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `subject` | text | no | — |
| `direction` | text | yes | — |
| `sent_on` | date | yes | — |
| `content_ref` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_match_documents` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | yes | — |
| `doc_type` | text | no | — |
| `file_ref` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_competition_rules` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `competition` | text | no | — |
| `rule_key` | text | no | — |
| `version` | text | no | — |
| `rule_data` | jsonb | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_disciplinary_notices` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `notice_ref` | text | no | — |
| `issued_on` | date | yes | — |
| `status` | text | no | 'received' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_appeal_deadlines` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `notice_id` | uuid | no | — |
| `due_on` | date | no | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_eligibility_checks` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `result` | text | yes | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_deadlines` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `due_on` | date | no | — |
| `status` | text | no | 'upcoming' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_admin_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `period_start` | date | yes | — |
| `period_end` | date | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `comp_audit_logs` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `actor_id` | uuid | yes | — |
| `action` | text | no | — |
| `resource_type` | text | no | — |
| `resource_id` | text | yes | — |
| `metadata` | jsonb | yes | — |
| `created_at` | timestamptz | no | now() |

## `comp_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
