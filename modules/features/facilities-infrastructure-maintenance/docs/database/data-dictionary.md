# Data dictionary — facilities infrastructure maintenance

## `fac_facilities` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `facility_type` | text | no | — |
| `location` | text | yes | — |
| `status` | text | no | 'operational' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_bookings` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | no | — |
| `title` | text | no | — |
| `starts_at` | timestamptz | no | — |
| `ends_at` | timestamptz | no | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_repair_requests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | yes | — |
| `title` | text | no | — |
| `description` | text | yes | — |
| `priority` | text | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_maintenance_schedules` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | no | — |
| `task` | text | no | — |
| `next_due_on` | date | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_inspections` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | no | — |
| `inspection_type` | text | no | — |
| `inspected_on` | date | yes | — |
| `result` | text | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_assets` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `asset_tag` | text | yes | — |
| `category` | text | yes | — |
| `location` | text | yes | — |
| `status` | text | no | 'in_service' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_contractors` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `trade` | text | yes | — |
| `contact_name` | text | yes | — |
| `contact_email` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_incidents` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | yes | — |
| `title` | text | no | — |
| `description` | text | yes | — |
| `occurred_at` | timestamptz | yes | — |
| `status` | text | no | 'reported' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_cleaning_schedules` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `facility_id` | uuid | no | — |
| `task` | text | no | — |
| `scheduled_for` | date | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_vehicles` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `registration` | text | no | — |
| `vehicle_type` | text | no | — |
| `next_service_on` | date | yes | — |
| `status` | text | no | 'available' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fac_audit_logs` (infrastructure)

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

## `fac_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
