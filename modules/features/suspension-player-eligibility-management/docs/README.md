# suspension-player-eligibility-management

Status: scaffold (all endpoints return 501).
Guide source: Section 2 - Suspension & Player Eligibility.
Permission prefix: `elig.` (restricted resources use `elig.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Yellow and red card tracking | `/card-events` | `elig_card_events` |  |
| Configurable, versioned accumulation rules | `/threshold-rules` | `elig_threshold_rules` |  + approval |
| Suspension calculation, history and served | `/suspensions` | `elig_suspensions` |  |
| Suspension calendar | `/suspension-matches` | `elig_suspension_matches` |  |
| Appeal management | `/appeals` | `elig_appeals` |  |
| Competition eligibility before a fixture | `/eligibility-checks` | `elig_eligibility_checks` |  |
| Club-imposed restrictions (separate from official) | `/internal-restrictions` | `elig_internal_restrictions` | restricted + approval |
| Warn when an ineligible player is selected | `/squad-alerts` | `elig_squad_alerts` |  |
| Squad eligibility reports | `/reports` | `elig_reports` |  |

Also generated: `elig_audit_logs`, `elig_event_outbox`.

## Notes

Competition regulations differ, so thresholds and ban lengths come from versioned rule records, not hard-coded logic.

Not built: services, repositories, jobs, events, integrations, tests.
