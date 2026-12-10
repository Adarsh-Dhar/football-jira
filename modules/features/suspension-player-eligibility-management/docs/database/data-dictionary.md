# Data dictionary — suspension player eligibility management

## `elig_card_events` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `competition` | text | no | — |
| `card_type` | text | no | — |
| `fixture_id` | uuid | yes | — |
| `occurred_on` | date | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_threshold_rules` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `competition` | text | no | — |
| `rule_version` | text | no | — |
| `yellow_threshold` | integer | yes | — |
| `ban_matches` | integer | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_suspensions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `competition` | text | no | — |
| `reason` | text | no | — |
| `matches_banned` | integer | no | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_suspension_matches` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `suspension_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `served` | boolean | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_appeals` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `suspension_id` | uuid | no | — |
| `deadline_on` | date | yes | — |
| `filed_on` | date | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_eligibility_checks` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `result` | text | yes | — |
| `status` | text | no | 'eligible' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_internal_restrictions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `restriction_type` | text | no | — |
| `reason` | text | yes | — |
| `starts_on` | date | yes | — |
| `ends_on` | date | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |
| `approval_status` | text | yes | 'pending' |

## `elig_squad_alerts` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `fixture_id` | uuid | no | — |
| `player_id` | uuid | no | — |
| `alert_type` | text | no | — |
| `raised_at` | timestamptz | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `fixture_id` | uuid | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `elig_audit_logs` (infrastructure)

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

## `elig_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
