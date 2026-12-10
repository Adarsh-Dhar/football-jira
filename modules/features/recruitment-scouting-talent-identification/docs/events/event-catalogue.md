# Event catalogue — recruitment scouting talent identification

Domain events emitted by this module (49 types).

| Event key | Name |
|---|---|
| `approvals.created` | `recruit.approvals.created` |
| `approvals.updated` | `recruit.approvals.updated` |
| `approvals.pending` | `recruit.approvals.pending` |
| `approvals.approved` | `recruit.approvals.approved` |
| `approvals.rejected` | `recruit.approvals.rejected` |
| `dueDiligence.created` | `recruit.due_diligence.created` |
| `dueDiligence.updated` | `recruit.due_diligence.updated` |
| `dueDiligence.open` | `recruit.due_diligence.open` |
| `dueDiligence.cleared` | `recruit.due_diligence.cleared` |
| `dueDiligence.flagged` | `recruit.due_diligence.flagged` |
| `medicalRequests.created` | `recruit.medical_requests.created` |
| `medicalRequests.updated` | `recruit.medical_requests.updated` |
| `medicalRequests.requested` | `recruit.medical_requests.requested` |
| `medicalRequests.scheduled` | `recruit.medical_requests.scheduled` |
| `medicalRequests.completed` | `recruit.medical_requests.completed` |
| `meetings.created` | `recruit.meetings.created` |
| `meetings.updated` | `recruit.meetings.updated` |
| `meetings.scheduled` | `recruit.meetings.scheduled` |
| `meetings.held` | `recruit.meetings.held` |
| `meetings.cancelled` | `recruit.meetings.cancelled` |
| `reports.created` | `recruit.reports.created` |
| `reports.updated` | `recruit.reports.updated` |
| `reports.requested` | `recruit.reports.requested` |
| `reports.ready` | `recruit.reports.ready` |
| `scoutingAssignments.created` | `recruit.scouting_assignments.created` |
| `scoutingAssignments.updated` | `recruit.scouting_assignments.updated` |
| `scoutingAssignments.assigned` | `recruit.scouting_assignments.assigned` |
| `scoutingAssignments.completed` | `recruit.scouting_assignments.completed` |
| `scoutingAssignments.cancelled` | `recruit.scouting_assignments.cancelled` |
| `scoutingReports.created` | `recruit.scouting_reports.created` |
| `scoutingReports.updated` | `recruit.scouting_reports.updated` |
| `scoutingReports.draft` | `recruit.scouting_reports.draft` |
| `scoutingReports.submitted` | `recruit.scouting_reports.submitted` |
| `shortlists.created` | `recruit.shortlists.created` |
| `shortlists.updated` | `recruit.shortlists.updated` |
| `shortlists.open` | `recruit.shortlists.open` |
| `shortlists.closed` | `recruit.shortlists.closed` |
| `targets.created` | `recruit.targets.created` |
| `targets.updated` | `recruit.targets.updated` |
| `targets.discovered` | `recruit.targets.discovered` |
| `targets.monitoring` | `recruit.targets.monitoring` |
| `targets.shortlisted` | `recruit.targets.shortlisted` |
| `targets.rejected` | `recruit.targets.rejected` |
| `targets.signed` | `recruit.targets.signed` |
| `trials.created` | `recruit.trials.created` |
| `trials.updated` | `recruit.trials.updated` |
| `trials.planned` | `recruit.trials.planned` |
| `trials.active` | `recruit.trials.active` |
| `trials.completed` | `recruit.trials.completed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
