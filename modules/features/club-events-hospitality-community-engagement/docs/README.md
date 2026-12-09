# club-events-hospitality-community-engagement

Status: scaffold (all endpoints return 501).
Guide source: Section 17 - Club Events, Hospitality & Community Engagement.
Permission prefix: `cevent.` (restricted resources use `cevent.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Sponsor, charity, season-launch, press and award events | `/events` | `cevent_events` |  |
| Event registrations | `/registrations` | `cevent_registrations` |  |
| Guest management | `/guests` | `cevent_guests` |  |
| Player school visits; Community appearances | `/appearances` | `cevent_appearances` |  + approval |
| Corporate hospitality | `/hospitality-packages` | `cevent_hospitality_packages` |  |
| Partner functions | `/partners` | `cevent_partners` |  |
| Event expenditure | `/expenditure` | `cevent_expenditure` |  |
| Event reporting | `/event-reports` | `cevent_event_reports` |  |

Also generated: `cevent_audit_logs`, `cevent_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
