# Event catalogue — squad player coordination

Domain events emitted by this module (26 types).

| Event key | Name |
|---|---|
| `players.created` | `squad.player.created` |
| `players.updated` | `squad.player.updated` |
| `players.statusChanged` | `squad.player.status_changed` |
| `players.loanStarted` | `squad.player.loan_started` |
| `players.returned` | `squad.player.returned` |
| `squads.created` | `squad.squad.created` |
| `squads.updated` | `squad.squad.updated` |
| `squads.archived` | `squad.squad.archived` |
| `memberships.joined` | `squad.membership.joined` |
| `memberships.ended` | `squad.membership.ended` |
| `memberships.updated` | `squad.membership.updated` |
| `availability.recorded` | `squad.availability.recorded` |
| `availability.superseded` | `squad.availability.superseded` |
| `availability.updated` | `squad.availability.updated` |
| `selections.proposed` | `squad.selection.proposed` |
| `selections.confirmed` | `squad.selection.confirmed` |
| `selections.rejected` | `squad.selection.rejected` |
| `selections.updated` | `squad.selection.updated` |
| `selections.flagged` | `squad.selection.flagged` |
| `onboardingTasks.created` | `squad.onboarding_task.created` |
| `onboardingTasks.statusChanged` | `squad.onboarding_task.status_changed` |
| `onboardingTasks.updated` | `squad.onboarding_task.updated` |
| `calendars.created` | `squad.calendar.created` |
| `calendars.updated` | `squad.calendar.updated` |
| `emergencyContacts.created` | `squad.emergency_contact.created` |
| `emergencyContacts.updated` | `squad.emergency_contact.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
