# Event catalogue — coaching training management

Domain events emitted by this module (35 types).

| Event key | Name |
|---|---|
| `sessions.created` | `coach.session.created` |
| `sessions.updated` | `coach.session.updated` |
| `sessions.rescheduled` | `coach.session.rescheduled` |
| `sessions.cancelled` | `coach.session.cancelled` |
| `sessions.reinstated` | `coach.session.reinstated` |
| `sessions.completed` | `coach.session.completed` |
| `sessionPlans.created` | `coach.session_plan.created` |
| `sessionPlans.updated` | `coach.session_plan.updated` |
| `sessionPlans.approved` | `coach.session_plan.approved` |
| `sessionPlans.rejected` | `coach.session_plan.rejected` |
| `drills.created` | `coach.drill.created` |
| `drills.updated` | `coach.drill.updated` |
| `drills.retired` | `coach.drill.retired` |
| `drills.reactivated` | `coach.drill.reactivated` |
| `attendance.recorded` | `coach.attendance.recorded` |
| `attendance.updated` | `coach.attendance.updated` |
| `attendance.statusChanged` | `coach.attendance.status_changed` |
| `trainingGroups.created` | `coach.training_group.created` |
| `trainingGroups.updated` | `coach.training_group.updated` |
| `trainingGroups.archived` | `coach.training_group.archived` |
| `trainingGroups.reactivated` | `coach.training_group.reactivated` |
| `coachAssignments.assigned` | `coach.coach_assignment.assigned` |
| `coachAssignments.updated` | `coach.coach_assignment.updated` |
| `coachAssignments.confirmed` | `coach.coach_assignment.confirmed` |
| `coachAssignments.declined` | `coach.coach_assignment.declined` |
| `coachAssignments.reassigned` | `coach.coach_assignment.reassigned` |
| `developmentObjectives.created` | `coach.development_objective.created` |
| `developmentObjectives.updated` | `coach.development_objective.updated` |
| `developmentObjectives.achieved` | `coach.development_objective.achieved` |
| `developmentObjectives.dropped` | `coach.development_objective.dropped` |
| `trainingProgrammes.created` | `coach.training_programme.created` |
| `trainingProgrammes.updated` | `coach.training_programme.updated` |
| `trainingProgrammes.activated` | `coach.training_programme.activated` |
| `trainingProgrammes.completed` | `coach.training_programme.completed` |
| `system.trainingReviewRequested` | `coach.training.review_requested` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
