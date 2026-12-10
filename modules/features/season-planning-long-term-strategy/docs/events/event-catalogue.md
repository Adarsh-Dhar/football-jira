# Event catalogue — season planning long term strategy

Domain events emitted by this module (33 types).

| Event key | Name |
|---|---|
| `budgetPlans.created` | `season.budget_plans.created` |
| `budgetPlans.updated` | `season.budget_plans.updated` |
| `budgetPlans.draft` | `season.budget_plans.draft` |
| `budgetPlans.approved` | `season.budget_plans.approved` |
| `calendarEntries.created` | `season.calendar_entries.created` |
| `calendarEntries.updated` | `season.calendar_entries.updated` |
| `calendarEntries.planned` | `season.calendar_entries.planned` |
| `calendarEntries.confirmed` | `season.calendar_entries.confirmed` |
| `calendarEntries.cancelled` | `season.calendar_entries.cancelled` |
| `initiatives.created` | `season.initiatives.created` |
| `initiatives.updated` | `season.initiatives.updated` |
| `initiatives.proposed` | `season.initiatives.proposed` |
| `initiatives.active` | `season.initiatives.active` |
| `initiatives.completed` | `season.initiatives.completed` |
| `objectives.created` | `season.objectives.created` |
| `objectives.updated` | `season.objectives.updated` |
| `objectives.draft` | `season.objectives.draft` |
| `objectives.approved` | `season.objectives.approved` |
| `objectives.achieved` | `season.objectives.achieved` |
| `objectives.missed` | `season.objectives.missed` |
| `reviews.created` | `season.reviews.created` |
| `reviews.updated` | `season.reviews.updated` |
| `reviews.scheduled` | `season.reviews.scheduled` |
| `reviews.completed` | `season.reviews.completed` |
| `seasons.created` | `season.seasons.created` |
| `seasons.updated` | `season.seasons.updated` |
| `seasons.planning` | `season.seasons.planning` |
| `seasons.active` | `season.seasons.active` |
| `seasons.closed` | `season.seasons.closed` |
| `squadPlans.created` | `season.squad_plans.created` |
| `squadPlans.updated` | `season.squad_plans.updated` |
| `squadPlans.draft` | `season.squad_plans.draft` |
| `squadPlans.approved` | `season.squad_plans.approved` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
