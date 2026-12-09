# injury-management-rehabilitation

Status: scaffold (all endpoints return 501).
Guide source: Section 1 - Injury Management & Rehabilitation.
Permission prefix: `injury.` (restricted resources use `injury.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Injury registry; Injury reporting; Re-injury tracking | `/injuries` | `injury_injuries` | restricted |
| Initial assessment coordination | `/assessments` | `injury_assessments` | restricted |
| Treatment planning (link to medical platform) | `/treatment-plans` | `injury_treatment_plans` | restricted |
| Rehabilitation plans | `/rehab-plans` | `injury_rehab_plans` | restricted |
| Rehab schedules and attendance | `/rehab-sessions` | `injury_rehab_sessions` | restricted |
| Recovery milestones | `/milestones` | `injury_milestones` | restricted |
| Training restrictions | `/training-restrictions` | `injury_training_restrictions` |  |
| Injury status / authorised availability | `/availability` | `injury_availability` |  |
| Return-to-training stages | `/return-to-training` | `injury_return_to_training` |  |
| Return-to-match medical clearance | `/clearances` | `injury_clearances` | restricted + approval |
| Medical staff assignments | `/staff-assignments` | `injury_staff_assignments` | restricted |
| Departmental injury reports | `/reports` | `injury_reports` |  |

Also generated: `injury_audit_logs`, `injury_event_outbox`.

## Notes

Clinical diagnoses, confidential notes and treatment records live in the secured medical platform. This module stores references and workflow state only; only availability and training restrictions are visible to non-medical staff.

Not built: services, repositories, jobs, events, integrations, tests.
