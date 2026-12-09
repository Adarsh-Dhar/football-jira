# team-culture-social-activities-team-bonding

Status: scaffold (all endpoints return 501).
Guide source: Section 6 - Team Culture, Social Activities & Team Bonding.
Permission prefix: `culture.` (restricted resources use `culture.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Team dinners, outings, lunches, recovery breakfasts, end-of-season events | `/events` | `culture_events` |  |
| Team dinner planner | `/dinner-plans` | `culture_dinner_plans` |  |
| Attendance and RSVPs | `/rsvps` | `culture_rsvps` |  |
| Dietary and allergy requirements (restricted) | `/dietary-requirements` | `culture_dietary_requirements` | restricted |
| Event transport | `/transport` | `culture_transport` |  |
| Event expenditure and payment arrangements | `/expenses` | `culture_expenses` |  |
| Birthday calendar | `/birthdays` | `culture_birthdays` |  |
| Welcome, farewell and milestone events | `/celebrations` | `culture_celebrations` |  |
| Event feedback | `/feedback` | `culture_feedback` |  |
| Team traditions | `/traditions` | `culture_traditions` |  |
| Recognition events | `/recognitions` | `culture_recognitions` |  |
| Social budget | `/social-budgets` | `culture_social_budgets` |  |

Also generated: `culture_audit_logs`, `culture_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
