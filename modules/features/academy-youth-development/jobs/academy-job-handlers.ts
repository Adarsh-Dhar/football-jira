import { HttpError } from "../errors/app-error.ts";

import type {
  AcademyJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

function pendingTask(
  task: string,
): (context: JobExecutionContext) => Promise<void> {
  return async () => {
    throw new HttpError(
      501,
      `Job task ${task} is not implemented yet`,
    );
  };
}

/**
 * Placeholder handler map covering every registered Academy
 * job task so createAcademyJobSystem() passes its
 * completeness assertion. Replace each entry with a call
 * into the corresponding service in services/ as those
 * are implemented.
 */
export const academyJobHandlers: AcademyJobTaskHandlerMap = {
  "attendance.attendance-reminder": pendingTask("attendance.attendance-reminder"),
  "attendance.missing-attendance-detection": pendingTask("attendance.missing-attendance-detection"),
  "attendance.repeated-absence-alert": pendingTask("attendance.repeated-absence-alert"),
  "attendance.attendance-summary": pendingTask("attendance.attendance-summary"),
  "attendance.attendance-reconciliation": pendingTask("attendance.attendance-reconciliation"),
  "coaches.qualification-expiry-check": pendingTask("coaches.qualification-expiry-check"),
  "coaches.safeguarding-training-reminder": pendingTask("coaches.safeguarding-training-reminder"),
  "coaches.dbs-renewal-reminder": pendingTask("coaches.dbs-renewal-reminder"),
  "coaches.coach-assignment-review": pendingTask("coaches.coach-assignment-review"),
  "contracts.contract-expiry-reminder": pendingTask("contracts.contract-expiry-reminder"),
  "contracts.contract-renewal-reminder": pendingTask("contracts.contract-renewal-reminder"),
  "contracts.pending-signature-reminder": pendingTask("contracts.pending-signature-reminder"),
  "contracts.contract-status-reconciliation": pendingTask("contracts.contract-status-reconciliation"),
  "development.development-review-reminder": pendingTask("development.development-review-reminder"),
  "development.overdue-development-goals": pendingTask("development.overdue-development-goals"),
  "development.development-plan-review": pendingTask("development.development-plan-review"),
  "development.player-progression-review": pendingTask("development.player-progression-review"),
  "development.assessment-due-reminder": pendingTask("development.assessment-due-reminder"),
  "documents.document-expiry-reminder": pendingTask("documents.document-expiry-reminder"),
  "documents.document-expiry-check": pendingTask("documents.document-expiry-check"),
  "documents.document-processing": pendingTask("documents.document-processing"),
  "documents.document-verification-sync": pendingTask("documents.document-verification-sync"),
  "documents.temporary-file-cleanup": pendingTask("documents.temporary-file-cleanup"),
  "events.upcoming-event-reminder": pendingTask("events.upcoming-event-reminder"),
  "events.event-participant-reminder": pendingTask("events.event-participant-reminder"),
  "events.event-calendar-sync": pendingTask("events.event-calendar-sync"),
  "guardians.guardian-consent-reminder": pendingTask("guardians.guardian-consent-reminder"),
  "guardians.consent-expiry-check": pendingTask("guardians.consent-expiry-check"),
  "guardians.pending-guardian-verification": pendingTask("guardians.pending-guardian-verification"),
  "guardians.guardian-contact-review": pendingTask("guardians.guardian-contact-review"),
  "integrations.integration-sync": pendingTask("integrations.integration-sync"),
  "integrations.integration-health-check": pendingTask("integrations.integration-health-check"),
  "integrations.webhook-retry": pendingTask("integrations.webhook-retry"),
  "integrations.failed-integration-recovery": pendingTask("integrations.failed-integration-recovery"),
  "integrations.stale-token-check": pendingTask("integrations.stale-token-check"),
  "maintenance.audit-retention": pendingTask("maintenance.audit-retention"),
  "maintenance.data-retention": pendingTask("maintenance.data-retention"),
  "maintenance.expired-idempotency-cleanup": pendingTask("maintenance.expired-idempotency-cleanup"),
  "maintenance.failed-job-cleanup": pendingTask("maintenance.failed-job-cleanup"),
  "maintenance.integration-log-cleanup": pendingTask("maintenance.integration-log-cleanup"),
  "notifications.notification-dispatch": pendingTask("notifications.notification-dispatch"),
  "notifications.notification-retry": pendingTask("notifications.notification-retry"),
  "notifications.notification-digest": pendingTask("notifications.notification-digest"),
  "pathways.progression-eligibility-check": pendingTask("pathways.progression-eligibility-check"),
  "pathways.transition-review-reminder": pendingTask("pathways.transition-review-reminder"),
  "pathways.pathway-milestone-review": pendingTask("pathways.pathway-milestone-review"),
  "players.player-status-sync": pendingTask("players.player-status-sync"),
  "players.age-group-review": pendingTask("players.age-group-review"),
  "players.player-record-review": pendingTask("players.player-record-review"),
  "players.inactive-player-review": pendingTask("players.inactive-player-review"),
  "players.player-history-archive": pendingTask("players.player-history-archive"),
  "registrations.registration-expiry-check": pendingTask("registrations.registration-expiry-check"),
  "registrations.registration-renewal-reminder": pendingTask("registrations.registration-renewal-reminder"),
  "registrations.incomplete-registration-reminder": pendingTask("registrations.incomplete-registration-reminder"),
  "registrations.external-registration-sync": pendingTask("registrations.external-registration-sync"),
  "registrations.registration-reconciliation": pendingTask("registrations.registration-reconciliation"),
  "reports.academy-report-generation": pendingTask("reports.academy-report-generation"),
  "reports.scheduled-report-delivery": pendingTask("reports.scheduled-report-delivery"),
  "reports.player-report-generation": pendingTask("reports.player-report-generation"),
  "reports.team-report-generation": pendingTask("reports.team-report-generation"),
  "safeguarding.safeguarding-review-reminder": pendingTask("safeguarding.safeguarding-review-reminder"),
  "safeguarding.safeguarding-escalation": pendingTask("safeguarding.safeguarding-escalation"),
  "safeguarding.safeguarding-deadline-monitor": pendingTask("safeguarding.safeguarding-deadline-monitor"),
  "teams.age-group-transition": pendingTask("teams.age-group-transition"),
  "teams.team-roster-reconciliation": pendingTask("teams.team-roster-reconciliation"),
  "teams.team-assignment-review": pendingTask("teams.team-assignment-review"),
  "teams.season-rollover": pendingTask("teams.season-rollover"),
  "training.upcoming-training-reminder": pendingTask("training.upcoming-training-reminder"),
  "training.training-session-preparation": pendingTask("training.training-session-preparation"),
  "training.training-session-cancellation": pendingTask("training.training-session-cancellation"),
  "training.missing-training-plan": pendingTask("training.missing-training-plan"),
  "training.incomplete-session-review": pendingTask("training.incomplete-session-review"),
  "trials.upcoming-trial-reminder": pendingTask("trials.upcoming-trial-reminder"),
  "trials.trial-feedback-reminder": pendingTask("trials.trial-feedback-reminder"),
  "trials.incomplete-trial-review": pendingTask("trials.incomplete-trial-review"),
  "trials.trial-outcome-followup": pendingTask("trials.trial-outcome-followup"),
};
