# Event catalogue — match officials competition administration

Domain events emitted by this module (44 types).

| Event key | Name |
|---|---|
| `adminReports.created` | `comp.admin_reports.created` |
| `adminReports.updated` | `comp.admin_reports.updated` |
| `adminReports.requested` | `comp.admin_reports.requested` |
| `adminReports.generated` | `comp.admin_reports.generated` |
| `appealDeadlines.created` | `comp.appeal_deadlines.created` |
| `appealDeadlines.updated` | `comp.appeal_deadlines.updated` |
| `appealDeadlines.open` | `comp.appeal_deadlines.open` |
| `appealDeadlines.submitted` | `comp.appeal_deadlines.submitted` |
| `appealDeadlines.expired` | `comp.appeal_deadlines.expired` |
| `competitionRegistrations.created` | `comp.competition_registrations.created` |
| `competitionRegistrations.updated` | `comp.competition_registrations.updated` |
| `competitionRegistrations.pending` | `comp.competition_registrations.pending` |
| `competitionRegistrations.submitted` | `comp.competition_registrations.submitted` |
| `competitionRegistrations.accepted` | `comp.competition_registrations.accepted` |
| `competitionRegistrations.rejected` | `comp.competition_registrations.rejected` |
| `competitionRules.created` | `comp.competition_rules.created` |
| `competitionRules.updated` | `comp.competition_rules.updated` |
| `competitionRules.draft` | `comp.competition_rules.draft` |
| `competitionRules.active` | `comp.competition_rules.active` |
| `competitionRules.superseded` | `comp.competition_rules.superseded` |
| `correspondence.created` | `comp.correspondence.created` |
| `correspondence.updated` | `comp.correspondence.updated` |
| `deadlines.created` | `comp.deadlines.created` |
| `deadlines.updated` | `comp.deadlines.updated` |
| `deadlines.upcoming` | `comp.deadlines.upcoming` |
| `deadlines.done` | `comp.deadlines.done` |
| `deadlines.missed` | `comp.deadlines.missed` |
| `disciplinaryNotices.created` | `comp.disciplinary_notices.created` |
| `disciplinaryNotices.updated` | `comp.disciplinary_notices.updated` |
| `disciplinaryNotices.received` | `comp.disciplinary_notices.received` |
| `disciplinaryNotices.acknowledged` | `comp.disciplinary_notices.acknowledged` |
| `disciplinaryNotices.appealed` | `comp.disciplinary_notices.appealed` |
| `disciplinaryNotices.closed` | `comp.disciplinary_notices.closed` |
| `eligibilityChecks.created` | `comp.eligibility_checks.created` |
| `eligibilityChecks.updated` | `comp.eligibility_checks.updated` |
| `eligibilityChecks.pending` | `comp.eligibility_checks.pending` |
| `eligibilityChecks.eligible` | `comp.eligibility_checks.eligible` |
| `eligibilityChecks.ineligible` | `comp.eligibility_checks.ineligible` |
| `matchDocuments.created` | `comp.match_documents.created` |
| `matchDocuments.updated` | `comp.match_documents.updated` |
| `matchDocuments.draft` | `comp.match_documents.draft` |
| `matchDocuments.submitted` | `comp.match_documents.submitted` |
| `matchOfficials.created` | `comp.match_officials.created` |
| `matchOfficials.updated` | `comp.match_officials.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
