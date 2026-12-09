# player-welfare-personal-support

Status: scaffold (all endpoints return 501).
Guide source: Section 4 - Player Welfare & Personal Support.
Permission prefix: `welf.` (restricted resources use `welf.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Player welfare profiles (authorised support information) | `/profiles` | `welf_profiles` | restricted |
| Regular welfare check-ins | `/check-ins` | `welf_check_ins` | restricted |
| Confidential support requests | `/support-requests` | `welf_support_requests` | restricted |
| Counselling appointment coordination (booking only) | `/counselling-appointments` | `welf_counselling_appointments` | restricted |
| Flag concerns for authorised professionals | `/workload-concerns` | `welf_workload_concerns` | restricted |
| Family-related assistance | `/family-support` | `welf_family_support` | restricted |
| Relocation for new players | `/relocation-assistance` | `welf_relocation_assistance` |  |
| Language assistance | `/language-support` | `welf_language_support` |  |
| Financial education sessions | `/financial-education` | `welf_financial_education` |  |
| Career and personal development planning | `/career-development` | `welf_career_development` |  |
| Retirement transition support | `/retirement-transition` | `welf_retirement_transition` | restricted |
| Confidential player complaints | `/grievances` | `welf_grievances` | restricted |

Also generated: `welf_audit_logs`, `welf_event_outbox`.

## Notes

Sensitive welfare and counselling records live in restricted specialist systems; this module coordinates access and scheduling only.

Not built: services, repositories, jobs, events, integrations, tests.
