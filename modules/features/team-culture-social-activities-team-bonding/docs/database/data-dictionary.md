# Data dictionary — team culture social activities team bonding

## `culture_events` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `event_type` | text | no | — |
| `starts_at` | timestamptz | no | — |
| `venue` | text | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_dinner_plans` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `restaurant` | text | no | — |
| `reservation_ref` | text | yes | — |
| `seating` | jsonb | yes | — |
| `menu` | jsonb | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_rsvps` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `status` | text | no | 'invited' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_dietary_requirements` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `event_id` | uuid | yes | — |
| `requirement` | text | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_transport` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `transport_ref` | text | yes | — |
| `pickup_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_expenses` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `description` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_birthdays` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `person_name` | text | no | — |
| `birthday` | date | no | — |
| `person_id` | uuid | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_celebrations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `celebration_type` | text | no | — |
| `occurs_on` | date | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_feedback` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `rating` | integer | yes | — |
| `comments` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_traditions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `description` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_recognitions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `person_id` | uuid | yes | — |
| `title` | text | no | — |
| `awarded_on` | date | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_social_budgets` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `season` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `currency` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `culture_audit_logs` (infrastructure)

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

## `culture_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
