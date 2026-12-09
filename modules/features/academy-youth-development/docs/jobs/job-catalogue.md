# Job Catalogue

Jobs are defined per domain in `jobs/<domain>/index.ts` using
`defineAcademyJob()` (`jobs/job.types.ts`). Each has an id
(`<category>.<task>`), interval, timeout, maxAttempts and an
`enabled` flag. `jobs/job-registry.ts` aggregates them;
`job-scheduler.ts`/`job-runner.ts` execute them.

## By category

### players
`player-status-sync`, `inactive-player-review`,
`age-group-review`, `player-record-review`,
`player-history-archive`

### guardians
`guardian-consent-reminder`, `consent-expiry-check`,
`guardian-contact-review`, `pending-guardian-verification`

### teams
`team-assignment-review`, `team-roster-reconciliation`,
`age-group-transition`, `season-rollover`

### coaches
`coach-assignment-review`, `qualification-expiry-check`,
`safeguarding-training-reminder`, `dbs-renewal-reminder`

### training
`training-session-preparation`, `upcoming-training-reminder`,
`incomplete-session-review`, `training-session-cancellation`,
`missing-training-plan`

### attendance
`attendance-reminder`, `missing-attendance-detection`,
`repeated-absence-alert`, `attendance-reconciliation`,
`attendance-summary`

### development
`development-plan-review`, `development-review-reminder`,
`overdue-development-goals`, `assessment-due-reminder`,
`player-progression-review`

### trials
`upcoming-trial-reminder`, `trial-feedback-reminder`,
`incomplete-trial-review`, `trial-outcome-followup`

### registrations
`incomplete-registration-reminder`, `registration-expiry-check`,
`registration-renewal-reminder`, `registration-reconciliation`,
`external-registration-sync`

### contracts
`pending-signature-reminder`, `contract-expiry-reminder`,
`contract-renewal-reminder`, `contract-status-reconciliation`

### pathways
`progression-eligibility-check`, `transition-review-reminder`,
`pathway-milestone-review`

### safeguarding
`safeguarding-deadline-monitor`, `safeguarding-escalation`,
`safeguarding-review-reminder`

### documents
`document-processing`, `document-verification-sync`,
`document-expiry-check`, `document-expiry-reminder`,
`temporary-file-cleanup`

### events
`upcoming-event-reminder`, `event-participant-reminder`,
`event-calendar-sync`

### notifications
`notification-dispatch`, `notification-retry`,
`notification-digest`

### integrations
`integration-sync`, `integration-health-check`,
`failed-integration-recovery`, `stale-token-check`,
`webhook-retry`

### reports
`academy-report-generation`, `team-report-generation`,
`player-report-generation`, `scheduled-report-delivery`

### education
`commitment-review`, `enrollment-status-review`

### scholarships
`expiry-check`, `application-review`

### placements
`end-date-review`, `pending-approval-review`

### fixtures
`upcoming-fixture-reminder`, `stale-fixture-review`

### maintenance
`data-retention`, `audit-retention`,
`expired-idempotency-cleanup`, `failed-job-cleanup`,
`integration-log-cleanup`
