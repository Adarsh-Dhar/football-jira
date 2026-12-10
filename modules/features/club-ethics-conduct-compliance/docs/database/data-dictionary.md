# Data dictionary — club ethics conduct compliance

## `ethics_policies` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `policy_type` | text | no | — |
| `version` | text | no | — |
| `effective_from` | date | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_acknowledgements` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `policy_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `acknowledged_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_declarations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `declarant_id` | uuid | no | — |
| `declaration_type` | text | no | — |
| `description` | text | yes | — |
| `status` | text | no | 'submitted' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_gifts_hospitality` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `giver` | text | no | — |
| `recipient_id` | uuid | no | — |
| `value_estimate` | numeric(14,2) | yes | — |
| `description` | text | yes | — |
| `status` | text | no | 'disclosed' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_whistleblowing_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `category` | text | no | — |
| `summary` | text | yes | — |
| `received_at` | timestamptz | yes | — |
| `status` | text | no | 'received' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_investigations` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `case_ref` | text | no | — |
| `lead_id` | uuid | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_safeguarding_cases` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `case_ref` | text | no | — |
| `summary` | text | yes | — |
| `reported_on` | date | yes | — |
| `status` | text | no | 'reported' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_integrity_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `integrity_type` | text | no | — |
| `summary` | text | yes | — |
| `reported_on` | date | yes | — |
| `status` | text | no | 'reported' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_training_courses` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `audience` | text | yes | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_training_completions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `course_id` | uuid | no | — |
| `person_id` | uuid | no | — |
| `completed_on` | date | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_audits` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `scope` | text | yes | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'planned' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_audit_actions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `audit_id` | uuid | no | — |
| `title` | text | no | — |
| `owner_id` | uuid | yes | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'open' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `ethics_audit_logs` (infrastructure)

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

## `ethics_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
