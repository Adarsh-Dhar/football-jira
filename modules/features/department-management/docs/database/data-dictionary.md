# Data dictionary — department management

## `dept_departments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `code` | text | no | — |
| `head_id` | uuid | yes | — |
| `parent_id` | uuid | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_members` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `department_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `role_title` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_responsibilities` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `department_id` | uuid | no | — |
| `title` | text | no | — |
| `description` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_objectives` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `department_id` | uuid | no | — |
| `title` | text | no | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_cross_department_requests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `from_department_id` | uuid | no | — |
| `to_department_id` | uuid | no | — |
| `title` | text | no | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_reference_data` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | yes | — |
| `domain` | text | no | — |
| `key` | text | no | — |
| `label` | text | no | — |
| `sort_order` | integer | no | 0 |
| `attributes` | jsonb | no | '{}' |
| `active` | boolean | no | true |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `dept_audit_logs` (infrastructure)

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

## `dept_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
