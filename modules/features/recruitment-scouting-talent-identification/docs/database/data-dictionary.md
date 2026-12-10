# Data dictionary — recruitment scouting talent identification

## `recruit_scouting_assignments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `scout_id` | uuid | yes | — |
| `target_id` | uuid | yes | — |
| `fixture_id` | uuid | yes | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'assigned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_targets` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `position` | text | yes | — |
| `current_club` | text | yes | — |
| `provider_ref` | text | yes | — |
| `status` | text | no | 'discovered' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_scouting_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `target_id` | uuid | yes | — |
| `author_id` | uuid | yes | — |
| `technical` | text | yes | — |
| `tactical` | text | yes | — |
| `summary` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_shortlists` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `position` | text | yes | — |
| `requirements` | text | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_meetings` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `starts_at` | timestamptz | yes | — |
| `minutes` | text | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_approvals` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `target_id` | uuid | yes | — |
| `approver_id` | uuid | yes | — |
| `decided_at` | timestamptz | yes | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_trials` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `target_id` | uuid | yes | — |
| `starts_on` | date | yes | — |
| `ends_on` | date | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_due_diligence` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `target_id` | uuid | yes | — |
| `findings` | text | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_medical_requests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `target_id` | uuid | yes | — |
| `scheduled_at` | timestamptz | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `period` | text | yes | — |
| `storage_key` | text | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `recruit_audit_logs` (infrastructure)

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

## `recruit_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
