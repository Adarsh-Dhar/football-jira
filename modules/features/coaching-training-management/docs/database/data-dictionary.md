# Data dictionary — coaching training management

## `coach_sessions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `session_date` | date | no | — |
| `start_time` | time | yes | — |
| `location` | text | yes | — |
| `focus` | text | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_session_plans` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `session_id` | uuid | no | — |
| `objectives` | text | yes | — |
| `drills` | jsonb | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_drills` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `category` | text | yes | — |
| `description` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_attendance` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `session_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `note` | text | yes | — |
| `status` | text | no | 'expected' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_training_groups` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `coach_id` | uuid | yes | — |
| `description` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_coach_assignments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `session_id` | uuid | no | — |
| `coach_id` | uuid | no | — |
| `role` | text | yes | — |
| `status` | text | no | 'assigned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_development_objectives` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `objective` | text | no | — |
| `review_on` | date | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_training_programmes` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `start_on` | date | no | — |
| `end_on` | date | no | — |
| `matchweek_ref` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `coach_reference_data` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | yes | — |
| `domain` | text | no | — |
| `key` | text | no | — |
| `label` | text | no | — |
| `sort_order` | integer | no | 0 |
| `active` | boolean | no | true |
| `created_at` | timestamptz | no | now() |

## `coach_audit_logs` (infrastructure)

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

## `coach_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
