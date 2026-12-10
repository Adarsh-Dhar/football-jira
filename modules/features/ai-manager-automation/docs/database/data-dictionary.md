# Data dictionary — ai manager automation

## `autom_automation_rules` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `trigger_event` | text | yes | — |
| `definition` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `autom_workflow_runs` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `rule_id` | uuid | yes | — |
| `subject_id` | uuid | yes | — |
| `started_at` | timestamptz | yes | — |
| `finished_at` | timestamptz | yes | — |
| `status` | text | no | 'queued' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `autom_proposed_actions` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `run_id` | uuid | yes | — |
| `action_type` | text | yes | — |
| `decided_by_id` | uuid | yes | — |
| `status` | text | no | 'proposed' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `autom_audit_logs` (infrastructure)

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

## `autom_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
