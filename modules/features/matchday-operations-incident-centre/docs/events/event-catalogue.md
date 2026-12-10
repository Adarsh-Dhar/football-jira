# Event catalogue — matchday operations incident centre

Domain events emitted by this module (21 types).

| Event key | Name |
|---|---|
| `checklistItems.created` | `mday.checklist_items.created` |
| `checklistItems.updated` | `mday.checklist_items.updated` |
| `checklistItems.open` | `mday.checklist_items.open` |
| `checklistItems.done` | `mday.checklist_items.done` |
| `checklistItems.blocked` | `mday.checklist_items.blocked` |
| `emergencyProcedures.created` | `mday.emergency_procedures.created` |
| `emergencyProcedures.updated` | `mday.emergency_procedures.updated` |
| `emergencyProcedures.draft` | `mday.emergency_procedures.draft` |
| `emergencyProcedures.approved` | `mday.emergency_procedures.approved` |
| `emergencyProcedures.retired` | `mday.emergency_procedures.retired` |
| `incidents.created` | `mday.incidents.created` |
| `incidents.updated` | `mday.incidents.updated` |
| `incidents.reported` | `mday.incidents.reported` |
| `incidents.triaged` | `mday.incidents.triaged` |
| `incidents.resolved` | `mday.incidents.resolved` |
| `matchdayPlans.created` | `mday.matchday_plans.created` |
| `matchdayPlans.updated` | `mday.matchday_plans.updated` |
| `matchdayPlans.draft` | `mday.matchday_plans.draft` |
| `matchdayPlans.approved` | `mday.matchday_plans.approved` |
| `matchdayPlans.live` | `mday.matchday_plans.live` |
| `matchdayPlans.closed` | `mday.matchday_plans.closed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
