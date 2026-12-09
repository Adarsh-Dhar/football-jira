# player-discipline-fines-behaviour-management

Status: scaffold (all endpoints return 501).
Guide source: Section 3 - Player Discipline, Fines & Behaviour Management.
Permission prefix: `disc.` (restricted resources use `disc.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Fine policy; approved club disciplinary policies | `/policies` | `disc_policies` | restricted + approval |
| Fine categories (attendance, conduct, media, equipment) | `/categories` | `disc_categories` | restricted |
| Incident records (late, absence, conduct breaches) | `/incidents` | `disc_incidents` | restricted |
| Fine records, calculation and approval | `/sanctions` | `disc_sanctions` | restricted + approval |
| Notify the affected player | `/sanction-notifications` | `disc_sanction_notifications` | restricted |
| Appeal process | `/appeals` | `disc_appeals` | restricted + approval |
| Fine exemptions | `/exemptions` | `disc_exemptions` | restricted + approval |
| Fine fund destination and use | `/fine-fund-entries` | `disc_fine_fund_entries` | restricted |
| Restricted disciplinary reports | `/reports` | `disc_reports` | restricted |

Also generated: `disc_audit_logs`, `disc_event_outbox`.

## Notes

Fines must follow contracts, employment rules, collective agreements and a fair review. Nothing here auto-deducts wages and no endpoint touches payroll.

Not built: services, repositories, jobs, events, integrations, tests.
