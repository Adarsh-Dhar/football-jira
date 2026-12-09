# club-ethics-conduct-compliance

Status: scaffold (all endpoints return 501).
Guide source: Section 7 - Club Ethics, Conduct & Compliance.
Permission prefix: `ethics.` (restricted resources use `ethics.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Code of conduct; Player/Staff ethics; Anti-discrimination; Betting; Confidentiality | `/policies` | `ethics_policies` |  + approval |
| Policy acknowledgement | `/acknowledgements` | `ethics_acknowledgements` |  |
| Conflicts of interest | `/declarations` | `ethics_declarations` | restricted |
| Gifts and hospitality | `/gifts-hospitality` | `ethics_gifts_hospitality` |  + approval |
| Whistleblowing - protected channel | `/whistleblowing-reports` | `ethics_whistleblowing_reports` | restricted |
| Investigations - restricted case management | `/investigations` | `ethics_investigations` | restricted |
| Safeguarding; Anti-harassment | `/safeguarding-cases` | `ethics_safeguarding_cases` | restricted |
| Match integrity; Anti-bribery; Anti-doping workflow | `/integrity-reports` | `ethics_integrity_reports` | restricted |
| Ethics training; Anti-doping education | `/training-courses` | `ethics_training_courses` |  |
| Mandatory education completion | `/training-completions` | `ethics_training_completions` |  |
| Compliance audits | `/audits` | `ethics_audits` |  |
| Outstanding audit actions | `/audit-actions` | `ethics_audit_actions` |  |

Also generated: `ethics_audit_logs`, `ethics_event_outbox`.

## Notes

Whistleblowing, safeguarding, investigations and integrity cases are restricted and must have independent reporting routes. The manager must NOT automatically hold these permissions.

Not built: services, repositories, jobs, events, integrations, tests.
