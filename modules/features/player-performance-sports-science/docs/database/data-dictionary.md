# Data dictionary — player performance sports science

## `perf_gps_imports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `source` | text | no | — |
| `session_ref` | text | yes | — |
| `imported_at` | timestamptz | yes | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_training_loads` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `load_date` | date | no | — |
| `load_value` | numeric(14,2) | yes | — |
| `load_unit` | text | yes | — |
| `source_ref` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_workload_alerts` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `alert_type` | text | no | — |
| `raised_at` | timestamptz | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_fitness_tests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `test_name` | text | no | — |
| `scheduled_on` | date | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_fitness_results` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `test_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `result_value` | numeric(14,2) | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_programmes` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | yes | — |
| `title` | text | no | — |
| `start_on` | date | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_objectives` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `title` | text | no | — |
| `review_on` | date | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_review_meetings` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | yes | — |
| `meeting_on` | date | no | — |
| `summary` | text | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_recovery_activities` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `activity` | text | no | — |
| `scheduled_at` | timestamptz | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_match_summaries` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `summary_ref` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `perf_reference_data` (domain)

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

## `perf_audit_logs` (infrastructure)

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

## `perf_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
