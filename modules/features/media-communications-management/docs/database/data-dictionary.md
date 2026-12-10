# Data dictionary — media communications management

## `media_media_requests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `outlet` | text | yes | — |
| `requested_by` | text | yes | — |
| `due_at` | timestamptz | yes | — |
| `status` | text | no | 'received' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `media_press_conferences` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `fixture_id` | uuid | yes | — |
| `starts_at` | timestamptz | yes | — |
| `spokesperson_id` | uuid | yes | — |
| `status` | text | no | 'scheduled' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `media_accreditations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `outlet` | text | yes | — |
| `fixture_id` | uuid | yes | — |
| `applicant` | text | yes | — |
| `status` | text | no | 'applied' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `media_statements` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `body` | text | yes | — |
| `spokesperson_id` | uuid | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `media_audit_logs` (infrastructure)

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

## `media_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
