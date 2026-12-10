# Data dictionary — travel logistics management

## `logi_trips` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `trip_type` | text | no | — |
| `departs_at` | timestamptz | no | — |
| `returns_at` | timestamptz | yes | — |
| `destination` | text | yes | — |
| `status` | text | no | 'planning' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_itineraries` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `title` | text | no | — |
| `items` | jsonb | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_bookings` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `booking_type` | text | no | — |
| `provider` | text | yes | — |
| `reference` | text | yes | — |
| `starts_at` | timestamptz | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_traveller_manifest` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `person_type` | text | yes | — |
| `status` | text | no | 'confirmed' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_transfers` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `pickup_at` | timestamptz | yes | — |
| `pickup_location` | text | yes | — |
| `vehicle_ref` | text | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_equipment_shipments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `description` | text | no | — |
| `status` | text | no | 'packed' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_travel_documents` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `doc_type` | text | no | — |
| `expires_on` | date | yes | — |
| `status` | text | no | 'pending' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_disruptions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `description` | text | no | — |
| `reported_at` | timestamptz | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_travel_safety_plans` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `trip_id` | uuid | no | — |
| `plan_ref` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `logi_audit_logs` (infrastructure)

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

## `logi_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
