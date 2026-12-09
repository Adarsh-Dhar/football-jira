# staff-management-human-resources

Status: scaffold (all endpoints return 501).
Guide source: Section 21 - Staff Management & Human Resources.
Permission prefix: `hr.` (restricted resources use `hr.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Staff directory | `/staff` | `hr_staff` |  |
| Staff contracts | `/contracts` | `hr_contracts` | restricted |
| Leave management | `/leave-requests` | `hr_leave_requests` |  + approval |
| Shift scheduling | `/shifts` | `hr_shifts` |  |
| Staff training; Professional development | `/training-records` | `hr_training_records` |  |
| Performance reviews | `/performance-reviews` | `hr_performance_reviews` | restricted |
| Staff feedback | `/feedback` | `hr_feedback` | restricted |
| Staff grievances | `/grievances` | `hr_grievances` | restricted |
| Disciplinary processes | `/disciplinary-cases` | `hr_disciplinary_cases` | restricted |
| Recruitment and onboarding | `/onboarding-tasks` | `hr_onboarding_tasks` |  |
| Offboarding | `/offboarding-tasks` | `hr_offboarding_tasks` |  |
| Department transfers | `/department-transfers` | `hr_department_transfers` |  + approval |
| Employee documentation | `/documents` | `hr_documents` | restricted |

Also generated: `hr_audit_logs`, `hr_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
