# Event catalogue — fixture matchweek manager

Domain events emitted by this module (29 types).

| Event key | Name |
|---|---|
| `competitions.created` | `fixt.competition.created` |
| `competitions.updated` | `fixt.competition.updated` |
| `competitions.completed` | `fixt.competition.completed` |
| `fixtures.created` | `fixt.fixture.created` |
| `fixtures.updated` | `fixt.fixture.updated` |
| `fixtures.scheduled` | `fixt.fixture.scheduled` |
| `fixtures.rescheduled` | `fixt.fixture.rescheduled` |
| `fixtures.kickoffChanged` | `fixt.fixture.kickoff_changed` |
| `fixtures.postponed` | `fixt.fixture.postponed` |
| `fixtures.reinstated` | `fixt.fixture.reinstated` |
| `fixtures.cancelled` | `fixt.fixture.cancelled` |
| `fixtures.played` | `fixt.fixture.played` |
| `matchweeks.created` | `fixt.matchweek.created` |
| `matchweeks.updated` | `fixt.matchweek.updated` |
| `matchweeks.activated` | `fixt.matchweek.activated` |
| `matchweeks.completed` | `fixt.matchweek.completed` |
| `matchweekTasks.created` | `fixt.matchweek_task.created` |
| `matchweekTasks.updated` | `fixt.matchweek_task.updated` |
| `matchweekTasks.statusChanged` | `fixt.matchweek_task.status_changed` |
| `kickoffChanges.proposed` | `fixt.kickoff_change.proposed` |
| `kickoffChanges.updated` | `fixt.kickoff_change.updated` |
| `kickoffChanges.confirmed` | `fixt.kickoff_change.confirmed` |
| `matchdaySquads.selected` | `fixt.matchday_squad.selected` |
| `matchdaySquads.updated` | `fixt.matchday_squad.updated` |
| `matchdaySquads.approved` | `fixt.matchday_squad.approved` |
| `matchdaySquads.rejected` | `fixt.matchday_squad.rejected` |
| `matchReports.created` | `fixt.match_report.created` |
| `matchReports.updated` | `fixt.match_report.updated` |
| `matchReports.finalised` | `fixt.match_report.finalised` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
