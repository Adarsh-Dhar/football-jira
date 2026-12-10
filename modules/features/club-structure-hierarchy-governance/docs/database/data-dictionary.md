# Data dictionary — club structure hierarchy governance

## `gov_organisation_units` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `unit_type` | text | no | — |
| `parent_id` | uuid | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_roles` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `unit_id` | uuid | yes | — |
| `responsibilities` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_role_assignments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `role_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `starts_on` | date | yes | — |
| `ends_on` | date | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_raci_assignments` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `subject` | text | no | — |
| `role_id` | uuid | no | — |
| `raci_type` | text | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_decision_rights` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `decision_type` | text | no | — |
| `role_id` | uuid | no | — |
| `approval_level` | integer | yes | — |
| `limit_amount` | numeric(14,2) | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_delegations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `delegator_id` | uuid | no | — |
| `delegate_id` | uuid | no | — |
| `scope` | text | no | — |
| `starts_on` | date | yes | — |
| `ends_on` | date | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_policies` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `version` | text | yes | — |
| `owner_id` | uuid | yes | — |
| `review_on` | date | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_governance_calendar` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `due_on` | date | no | — |
| `owner_id` | uuid | yes | — |
| `status` | text | no | 'upcoming' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_board_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `period_start` | date | yes | — |
| `period_end` | date | yes | — |
| `content_ref` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_org_changes` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `change_type` | text | no | — |
| `description` | text | yes | — |
| `effective_on` | date | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `gov_audit_logs` (infrastructure)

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

## `gov_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
