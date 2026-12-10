# Event catalogue — club command centre

Domain events emitted by this module (24 types).

| Event key | Name |
|---|---|
| `briefings.created` | `cmd.briefing.created` |
| `briefings.updated` | `cmd.briefing.updated` |
| `briefings.published` | `cmd.briefing.published` |
| `briefings.archived` | `cmd.briefing.archived` |
| `calendarEvents.created` | `cmd.calendar_event.created` |
| `calendarEvents.updated` | `cmd.calendar_event.updated` |
| `calendarEvents.completed` | `cmd.calendar_event.completed` |
| `calendarEvents.cancelled` | `cmd.calendar_event.cancelled` |
| `notifications.created` | `cmd.notification.created` |
| `notifications.updated` | `cmd.notification.updated` |
| `notifications.read` | `cmd.notification.read` |
| `notifications.dismissed` | `cmd.notification.dismissed` |
| `kpis.created` | `cmd.kpi.created` |
| `kpis.updated` | `cmd.kpi.updated` |
| `kpis.archived` | `cmd.kpi.archived` |
| `kpis.targetReached` | `cmd.kpi.target_reached` |
| `widgets.created` | `cmd.widget.created` |
| `widgets.updated` | `cmd.widget.updated` |
| `widgets.enabled` | `cmd.widget.enabled` |
| `widgets.disabled` | `cmd.widget.disabled` |
| `reports.requested` | `cmd.report.requested` |
| `reports.generated` | `cmd.report.generated` |
| `reports.failed` | `cmd.report.failed` |
| `reports.updated` | `cmd.report.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
