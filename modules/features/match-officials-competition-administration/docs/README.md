# match-officials-competition-administration

Status: scaffold (all endpoints return 501).
Guide source: Section 19 - Match Officials & Competition Administration.
Permission prefix: `comp.` (restricted resources use `comp.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Competition registration | `/competition-registrations` | `comp_competition_registrations` |  |
| Match official information | `/match-officials` | `comp_match_officials` |  |
| Official correspondence | `/correspondence` | `comp_correspondence` |  |
| Match documentation | `/match-documents` | `comp_match_documents` |  |
| Competition rule library (versioned, configurable) | `/competition-rules` | `comp_competition_rules` |  + approval |
| Disciplinary notices | `/disciplinary-notices` | `comp_disciplinary_notices` | restricted |
| Appeal deadlines | `/appeal-deadlines` | `comp_appeal_deadlines` | restricted |
| Player eligibility checks | `/eligibility-checks` | `comp_eligibility_checks` |  |
| Competition deadline calendar | `/deadlines` | `comp_deadlines` |  |
| Match administration reporting | `/admin-reports` | `comp_admin_reports` |  |

Also generated: `comp_audit_logs`, `comp_event_outbox`.

## Notes

Rules must be configurable and versioned per competition. Never hard-code one universal suspension calculation.

Not built: services, repositories, jobs, events, integrations, tests.
