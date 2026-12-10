# Event catalogue — club structure hierarchy governance

Domain events emitted by this module (37 types).

| Event key | Name |
|---|---|
| `boardReports.created` | `gov.board_reports.created` |
| `boardReports.updated` | `gov.board_reports.updated` |
| `boardReports.draft` | `gov.board_reports.draft` |
| `boardReports.final` | `gov.board_reports.final` |
| `decisionRights.created` | `gov.decision_rights.created` |
| `decisionRights.updated` | `gov.decision_rights.updated` |
| `delegations.created` | `gov.delegations.created` |
| `delegations.updated` | `gov.delegations.updated` |
| `delegations.active` | `gov.delegations.active` |
| `delegations.expired` | `gov.delegations.expired` |
| `delegations.revoked` | `gov.delegations.revoked` |
| `governanceCalendar.created` | `gov.governance_calendar.created` |
| `governanceCalendar.updated` | `gov.governance_calendar.updated` |
| `governanceCalendar.upcoming` | `gov.governance_calendar.upcoming` |
| `governanceCalendar.done` | `gov.governance_calendar.done` |
| `governanceCalendar.overdue` | `gov.governance_calendar.overdue` |
| `orgChanges.created` | `gov.org_changes.created` |
| `orgChanges.updated` | `gov.org_changes.updated` |
| `organisationUnits.created` | `gov.organisation_units.created` |
| `organisationUnits.updated` | `gov.organisation_units.updated` |
| `organisationUnits.active` | `gov.organisation_units.active` |
| `organisationUnits.archived` | `gov.organisation_units.archived` |
| `policies.created` | `gov.policies.created` |
| `policies.updated` | `gov.policies.updated` |
| `policies.draft` | `gov.policies.draft` |
| `policies.active` | `gov.policies.active` |
| `policies.retired` | `gov.policies.retired` |
| `raciAssignments.created` | `gov.raci_assignments.created` |
| `raciAssignments.updated` | `gov.raci_assignments.updated` |
| `roleAssignments.created` | `gov.role_assignments.created` |
| `roleAssignments.updated` | `gov.role_assignments.updated` |
| `roleAssignments.active` | `gov.role_assignments.active` |
| `roleAssignments.ended` | `gov.role_assignments.ended` |
| `roles.created` | `gov.roles.created` |
| `roles.updated` | `gov.roles.updated` |
| `roles.active` | `gov.roles.active` |
| `roles.retired` | `gov.roles.retired` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
