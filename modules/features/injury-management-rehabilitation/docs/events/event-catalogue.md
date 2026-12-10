# Event catalogue — injury management rehabilitation

Domain events emitted by this module (44 types).

| Event key | Name |
|---|---|
| `injuries.created` | `injury.injury.created` |
| `injuries.updated` | `injury.injury.updated` |
| `injuries.statusChanged` | `injury.injury.status_changed` |
| `injuries.recovered` | `injury.injury.recovered` |
| `assessments.created` | `injury.assessment.created` |
| `assessments.updated` | `injury.assessment.updated` |
| `assessments.completed` | `injury.assessment.completed` |
| `assessments.cancelled` | `injury.assessment.cancelled` |
| `treatmentPlans.created` | `injury.treatment_plan.created` |
| `treatmentPlans.updated` | `injury.treatment_plan.updated` |
| `treatmentPlans.activated` | `injury.treatment_plan.activated` |
| `treatmentPlans.completed` | `injury.treatment_plan.completed` |
| `rehabPlans.created` | `injury.rehab_plan.created` |
| `rehabPlans.updated` | `injury.rehab_plan.updated` |
| `rehabPlans.activated` | `injury.rehab_plan.activated` |
| `rehabPlans.completed` | `injury.rehab_plan.completed` |
| `rehabSessions.created` | `injury.rehab_session.created` |
| `rehabSessions.updated` | `injury.rehab_session.updated` |
| `rehabSessions.attended` | `injury.rehab_session.attended` |
| `rehabSessions.missed` | `injury.rehab_session.missed` |
| `milestones.created` | `injury.milestone.created` |
| `milestones.updated` | `injury.milestone.updated` |
| `milestones.achieved` | `injury.milestone.achieved` |
| `trainingRestrictions.created` | `injury.training_restriction.created` |
| `trainingRestrictions.updated` | `injury.training_restriction.updated` |
| `trainingRestrictions.lifted` | `injury.training_restriction.lifted` |
| `availability.created` | `injury.availability.created` |
| `availability.updated` | `injury.availability.updated` |
| `availability.changed` | `injury.availability.changed` |
| `availability.superseded` | `injury.availability.superseded` |
| `returnToTraining.created` | `injury.return_to_training.created` |
| `returnToTraining.updated` | `injury.return_to_training.updated` |
| `returnToTraining.stageStarted` | `injury.return_to_training.stage_started` |
| `returnToTraining.completed` | `injury.return_to_training.completed` |
| `clearances.created` | `injury.clearance.created` |
| `clearances.updated` | `injury.clearance.updated` |
| `clearances.approved` | `injury.clearance.approved` |
| `clearances.rejected` | `injury.clearance.rejected` |
| `staffAssignments.created` | `injury.staff_assignment.created` |
| `staffAssignments.updated` | `injury.staff_assignment.updated` |
| `staffAssignments.ended` | `injury.staff_assignment.ended` |
| `reports.created` | `injury.report.created` |
| `reports.updated` | `injury.report.updated` |
| `reports.generated` | `injury.report.generated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
