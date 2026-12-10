# Data dictionary — finance budgets club expenditure

## `fin_budgets` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `department_id` | uuid | yes | — |
| `name` | text | no | — |
| `fiscal_year` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `currency` | text | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_budget_lines` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `budget_id` | uuid | no | — |
| `category` | text | no | — |
| `planned_amount` | numeric(14,2) | no | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_expenditures` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `category` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `incurred_on` | date | yes | — |
| `matchweek_ref` | text | yes | — |
| `budget_id` | uuid | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_purchase_requests` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `requester_id` | uuid | yes | — |
| `budget_id` | uuid | yes | — |
| `status` | text | no | 'submitted' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_suppliers` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `name` | text | no | — |
| `category` | text | yes | — |
| `contact_name` | text | yes | — |
| `contact_email` | text | yes | — |
| `status` | text | no | 'active' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_invoices` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `supplier_id` | uuid | yes | — |
| `invoice_ref` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `due_on` | date | yes | — |
| `status` | text | no | 'received' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_expense_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `submitter_id` | uuid | no | — |
| `title` | text | no | — |
| `total` | numeric(14,2) | yes | — |
| `status` | text | no | 'draft' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_fine_fund_ledger` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `entry_type` | text | no | — |
| `amount` | numeric(14,2) | no | — |
| `description` | text | yes | — |
| `fine_ref` | text | yes | — |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_financial_reports` (domain)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `title` | text | no | — |
| `period_start` | date | yes | — |
| `period_end` | date | yes | — |
| `parameters` | jsonb | yes | — |
| `status` | text | no | 'requested' |
| `created_at` | timestamptz | no | now() |
| `updated_at` | timestamptz | no | now() |

## `fin_audit_logs` (infrastructure)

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

## `fin_event_outbox` (infrastructure)

| Column | Type | Nullable | Default |
|---|---|---|---|
| `id` | uuid | yes | gen_random_uuid() |
| `club_id` | uuid | no | — |
| `event_type` | text | no | — |
| `payload` | jsonb | no | — |
| `published_at` | timestamptz | yes | — |
| `created_at` | timestamptz | no | now() |
| `status` | text | yes | 'pending' |
