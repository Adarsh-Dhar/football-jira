# Data dictionary — fixture matchweek manager

## `fixt_competitions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `season` | text | no | — |
| `competition_type` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_fixtures` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `competition_id` | uuid | yes | — |
| `opponent` | text | no | — |
| `kickoff_at` | timestamptz | no | — |
| `venue` | text | yes | — |
| `home_away` | text | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_matchweeks` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `label` | text | no | — |
| `starts_on` | date | no | — |
| `ends_on` | date | no | — |
| `status` | text | no | 'planning' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_matchweek_tasks` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `matchweek_id` | uuid | no | — |
| `title` | text | no | — |
| `department_id` | uuid | yes | — |
| `due_at` | timestamptz | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_kickoff_changes` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `previous_kickoff` | timestamptz | yes | — |
| `new_kickoff` | timestamptz | no | — |
| `reason` | text | yes | — |
| `status` | text | no | 'proposed' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_matchday_squads` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `role` | text | yes | — |
| `status` | text | no | 'selected' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |
| `approval_status` | text | yes | 'pending' |

## `fixt_match_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `summary` | text | yes | — |
| `score` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fixt_reference_data` (domain)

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

## `fixt_audit_logs` (infrastructure)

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

## `fixt_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
