# Data dictionary — club events hospitality community engagement

## `cevent_events` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `event_type` | text | no | — |
| `starts_at` | timestamptz | no | — |
| `venue` | text | yes | — |
| `description` | text | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_registrations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `attendee_name` | text | no | — |
| `attendee_type` | text | yes | — |
| `status` | text | no | 'registered' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_guests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `guest_name` | text | no | — |
| `organisation` | text | yes | — |
| `invited_by` | text | yes | — |
| `status` | text | no | 'invited' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_appearances` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | yes | — |
| `player_id` | uuid | no | — |
| `commitment_type` | text | no | — |
| `starts_at` | timestamptz | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_hospitality_packages` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `description` | text | yes | — |
| `capacity` | integer | yes | — |
| `price` | numeric(14,2) | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_partners` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `partner_type` | text | yes | — |
| `contact_name` | text | yes | — |
| `contact_email` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_expenditure` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `description` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `currency` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_event_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_id` | uuid | no | — |
| `title` | text | no | — |
| `summary` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `cevent_audit_logs` (infrastructure)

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

## `cevent_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
