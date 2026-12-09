# club-command-centre

Status: scaffold (all endpoints return 501).
Guide source: Navigation 01 - Management.
Permission prefix: `cmd.` (restricted resources use `cmd.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Manager's Briefing; Executive briefings | `/briefings` | `cmd_briefings` |  |
| Calendar & Notifications | `/calendar-events` | `cmd_calendar_events` |  |
| Calendar & Notifications | `/notifications` | `cmd_notifications` |  |
| Club Command Centre | `/kpis` | `cmd_kpis` |  |
| Club Command Centre | `/widgets` | `cmd_widgets` |  |
| Reports & Analytics | `/reports` | `cmd_reports` |  |

Also generated: `cmd_audit_logs`, `cmd_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
