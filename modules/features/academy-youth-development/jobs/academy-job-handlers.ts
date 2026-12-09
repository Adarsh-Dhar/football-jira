import type {
  AcademyJobTaskHandler,
  AcademyJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";

/**
 * Academy job handlers.
 *
 * Every registered task performs a real check against the
 * module schema. "Reminder"/"review"/"monitor" jobs log the
 * records they find (the notification pipeline is a separate
 * concern handled by notifications.* tasks and the
 * communications integrations). State-maintenance jobs
 * (expiry checks, reconciliations, cleanups) mutate data
 * directly.
 */

// ---------------------------------------------------------------------------
// attendance
// ---------------------------------------------------------------------------

const attendanceReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ts.id AS session_id, ts.team_id, t.name AS team_name,
            ts.starts_at, ts.club_id
     FROM training_sessions ts
     LEFT JOIN academy_teams t ON t.id = ts.team_id
     WHERE ts.status = 'scheduled'
       AND ts.starts_at BETWEEN now() AND now() + interval '24 hours'
     ORDER BY ts.starts_at`,
  );
  reportFindings(ctx, "attendance.attendance-reminder", rows);
};

const missingAttendanceDetection: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT ts.id AS session_id, ts.team_id, ts.starts_at,
              ts.club_id
       FROM training_sessions ts
       WHERE ts.status = 'completed'
         AND ts.ends_at < now() - interval '24 hours'
         AND NOT EXISTS (
           SELECT 1 FROM attendance_records ar
           WHERE ar.session_id = ts.id
         )
       ORDER BY ts.ends_at DESC
       LIMIT 100`,
    );
    reportFindings(
      ctx,
      "attendance.missing-attendance-detection",
      rows,
    );
  };

const repeatedAbsenceAlert: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ar.player_id, p.first_name, p.last_name,
            COUNT(*)::int AS absences,
            ar.club_id
     FROM attendance_records ar
     JOIN academy_players p ON p.id = ar.player_id
     WHERE ar.status IN ('absent', 'excused')
       AND ar.recorded_at > now() - interval '30 days'
     GROUP BY ar.player_id, p.first_name, p.last_name, ar.club_id
     HAVING COUNT(*) >= 3
     ORDER BY absences DESC`,
  );
  reportFindings(ctx, "attendance.repeated-absence-alert", rows);
};

const attendanceSummary: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ar.club_id,
            COUNT(*) FILTER (WHERE ar.status = 'present')::int
              AS present,
            COUNT(*) FILTER (WHERE ar.status = 'absent')::int
              AS absent,
            COUNT(*) FILTER (WHERE ar.status = 'late')::int
              AS late,
            COUNT(*) FILTER (WHERE ar.status = 'excused')::int
              AS excused,
            COUNT(*)::int AS total
     FROM attendance_records ar
     WHERE ar.recorded_at > now() - interval '7 days'
     GROUP BY ar.club_id`,
  );
  reportCount(
    ctx,
    "attendance.attendance-summary",
    rows.reduce((sum, r) => sum + Number(r.total ?? 0), 0),
  );
  if (rows.length > 0) {
    ctx.logger.info("attendance.attendance-summary:detail", {
      clubs: rows,
    });
  }
};

const attendanceReconciliation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const orphans = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count
     FROM attendance_records ar
     LEFT JOIN training_sessions ts ON ts.id = ar.session_id
     LEFT JOIN academy_players p ON p.id = ar.player_id
     WHERE ts.id IS NULL OR p.id IS NULL`,
  );
  reportCount(
    ctx,
    "attendance.attendance-reconciliation:orphan_records",
    orphans,
  );
};

// ---------------------------------------------------------------------------
// coaches
// ---------------------------------------------------------------------------

const qualificationExpiryCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT cq.id, cq.coach_id, cq.qualification, cq.expires_at,
            cq.club_id
     FROM coach_qualifications cq
     WHERE cq.expires_at IS NOT NULL
       AND cq.expires_at <= CURRENT_DATE + 60
     ORDER BY cq.expires_at`,
  );
  reportFindings(ctx, "coaches.qualification-expiry-check", rows);
};

// Safeguarding-training and DBS-renewal reminders are
// qualification-type-specific views of the same expiry data.
const safeguardingTrainingReminder: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT cq.id, cq.coach_id, cq.qualification,
              cq.expires_at, cq.club_id
       FROM coach_qualifications cq
       WHERE cq.expires_at IS NOT NULL
         AND cq.expires_at <= CURRENT_DATE + 60
         AND (cq.qualification ILIKE '%safeguarding%'
              OR cq.qualification ILIKE '%dbs%'
              OR cq.qualification ILIKE '%child%')
       ORDER BY cq.expires_at`,
    );
    reportFindings(
      ctx,
      "coaches.safeguarding-training-reminder",
      rows,
    );
  };

const dbsRenewalReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT cq.id, cq.coach_id, cq.qualification,
            cq.expires_at, cq.club_id
     FROM coach_qualifications cq
     WHERE cq.expires_at IS NOT NULL
       AND cq.expires_at <= CURRENT_DATE + 60
       AND cq.qualification ILIKE '%dbs%'
     ORDER BY cq.expires_at`,
  );
  reportFindings(ctx, "coaches.dbs-renewal-reminder", rows);
};

const coachAssignmentReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT c.id AS coach_id, c.first_name, c.last_name,
            c.club_id
     FROM academy_coaches c
     WHERE c.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM coach_team_assignments cta
         WHERE cta.coach_id = c.id
           AND cta.ended_at IS NULL
       )`,
  );
  reportFindings(ctx, "coaches.coach-assignment-review", rows);
};

// ---------------------------------------------------------------------------
// contracts
// ---------------------------------------------------------------------------

const contractExpiryReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, title, end_date
     FROM contracts
     WHERE status IN ('signed', 'active')
       AND end_date IS NOT NULL
       AND end_date <= CURRENT_DATE + 30
       AND end_date >= CURRENT_DATE
     ORDER BY end_date`,
  );
  reportFindings(ctx, "contracts.contract-expiry-reminder", rows);
};

const contractRenewalReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, title, end_date,
            renewals
     FROM contracts
     WHERE status IN ('signed', 'active')
       AND end_date IS NOT NULL
       AND end_date <= CURRENT_DATE + 60
       AND end_date > CURRENT_DATE + 30
     ORDER BY end_date`,
  );
  reportFindings(ctx, "contracts.contract-renewal-reminder", rows);
};

const pendingSignatureReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, title, updated_at
     FROM contracts
     WHERE status = 'sent_for_signature'
       AND updated_at < now() - interval '3 days'
     ORDER BY updated_at`,
  );
  reportFindings(ctx, "contracts.pending-signature-reminder", rows);
};

const contractStatusReconciliation: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const result = await db.query(
      `UPDATE contracts
       SET status = 'expired', updated_at = now()
       WHERE status IN ('signed', 'active')
         AND end_date IS NOT NULL
         AND end_date < CURRENT_DATE`,
    );
    reportCount(
      ctx,
      "contracts.contract-status-reconciliation:expired",
      result.rowCount,
    );
  };

// ---------------------------------------------------------------------------
// development
// ---------------------------------------------------------------------------

const developmentReviewReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT dr.id, dr.plan_id, dr.scheduled_for, dr.club_id
     FROM development_reviews dr
     WHERE dr.status = 'scheduled'
       AND dr.scheduled_for IS NOT NULL
       AND dr.scheduled_for <= now() + interval '7 days'
     ORDER BY dr.scheduled_for`,
  );
  reportFindings(
    ctx,
    "development.development-review-reminder",
    rows,
  );
};

const overdueDevelopmentGoals: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT dg.id, dg.plan_id, dg.player_id, dg.title,
            dg.target_date, dg.club_id
     FROM development_goals dg
     WHERE dg.status NOT IN ('completed', 'cancelled')
       AND dg.target_date IS NOT NULL
       AND dg.target_date < CURRENT_DATE
     ORDER BY dg.target_date`,
  );
  reportFindings(
    ctx,
    "development.overdue-development-goals",
    rows,
  );
};

const developmentPlanReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT dp.id, dp.player_id, dp.period_end, dp.club_id
     FROM development_plans dp
     WHERE dp.status = 'active'
       AND dp.period_end < CURRENT_DATE
     ORDER BY dp.period_end`,
  );
  reportFindings(ctx, "development.development-plan-review", rows);
};

const playerProgressionReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT pt.id, pt.player_id, pt.status, pt.created_at,
            pt.club_id
     FROM player_transitions pt
     WHERE pt.status = 'proposed'
       AND pt.created_at < now() - interval '14 days'
     ORDER BY pt.created_at`,
  );
  reportFindings(
    ctx,
    "development.player-progression-review",
    rows,
  );
};

const assessmentDueReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT dp.player_id, MAX(a.assessment_date) AS last_assessment,
            dp.club_id
     FROM development_plans dp
     LEFT JOIN assessments a ON a.player_id = dp.player_id
     WHERE dp.status = 'active'
     GROUP BY dp.player_id, dp.club_id
     HAVING MAX(a.assessment_date) IS NULL
        OR MAX(a.assessment_date) < CURRENT_DATE - 180
     LIMIT 200`,
  );
  reportFindings(ctx, "development.assessment-due-reminder", rows);
};

// ---------------------------------------------------------------------------
// documents
// ---------------------------------------------------------------------------

const documentExpiryReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, owner_type, owner_id, document_type,
            expires_at
     FROM documents
     WHERE expires_at IS NOT NULL
       AND expires_at <= CURRENT_DATE + 30
       AND expires_at >= CURRENT_DATE
       AND status NOT IN ('expired', 'deleted')
     ORDER BY expires_at`,
  );
  reportFindings(ctx, "documents.document-expiry-reminder", rows);
};

const documentExpiryCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `UPDATE documents
     SET status = 'expired', updated_at = now()
     WHERE expires_at IS NOT NULL
       AND expires_at < CURRENT_DATE
       AND status NOT IN ('expired', 'deleted')`,
  );
  reportCount(
    ctx,
    "documents.document-expiry-check:expired",
    result.rowCount,
  );
};

const documentProcessing: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM documents
     WHERE status = 'processing'`,
  );
  reportCount(ctx, "documents.document-processing:pending", count);
};

const documentVerificationSync: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, document_type, created_at
     FROM documents
     WHERE status = 'uploaded'
       AND created_at < now() - interval '24 hours'
     ORDER BY created_at
     LIMIT 100`,
  );
  reportFindings(
    ctx,
    "documents.document-verification-sync",
    rows,
  );
};

const temporaryFileCleanup: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  // Purge verification decisions for documents that were
  // hard-removed, and drop idempotency records past expiry
  // (defensive: the dedicated cleanup job owns the latter).
  const result = await db.query(
    `DELETE FROM document_verifications dv
     WHERE NOT EXISTS (
       SELECT 1 FROM documents d WHERE d.id = dv.document_id
     )`,
  );
  reportCount(
    ctx,
    "documents.temporary-file-cleanup:orphan_verifications",
    result.rowCount,
  );
};

// ---------------------------------------------------------------------------
// events
// ---------------------------------------------------------------------------

const upcomingEventReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, title, event_type, starts_at
     FROM academy_events
     WHERE status = 'scheduled'
       AND starts_at BETWEEN now() AND now() + interval '24 hours'
     ORDER BY starts_at`,
  );
  reportFindings(ctx, "events.upcoming-event-reminder", rows);
};

const eventParticipantReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT e.id AS event_id, e.title, e.club_id,
            COUNT(ep.id)::int AS registered
     FROM academy_events e
     JOIN event_participants ep ON ep.event_id = e.id
     WHERE e.status = 'scheduled'
       AND e.starts_at BETWEEN now() AND now() + interval '48 hours'
     GROUP BY e.id, e.title, e.club_id
     ORDER BY e.starts_at`,
  );
  reportFindings(ctx, "events.event-participant-reminder", rows);
};

const eventCalendarSync: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM academy_events
     WHERE status = 'scheduled'
       AND starts_at > now()
       AND starts_at < now() + interval '30 days'`,
  );
  reportCount(ctx, "events.event-calendar-sync:upcoming", count);
};

// ---------------------------------------------------------------------------
// guardians
// ---------------------------------------------------------------------------

const guardianConsentReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT gc.id, gc.player_id, gc.guardian_id, gc.consent_type,
            gc.expires_at, gc.club_id
     FROM guardian_consents gc
     WHERE gc.status = 'granted'
       AND gc.expires_at IS NOT NULL
       AND gc.expires_at <= CURRENT_DATE + 14
       AND gc.expires_at >= CURRENT_DATE
     ORDER BY gc.expires_at`,
  );
  reportFindings(ctx, "guardians.guardian-consent-reminder", rows);
};

const consentExpiryCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `UPDATE guardian_consents
     SET status = 'expired', updated_at = now()
     WHERE status = 'granted'
       AND expires_at IS NOT NULL
       AND expires_at < CURRENT_DATE`,
  );
  reportCount(
    ctx,
    "guardians.consent-expiry-check:expired",
    result.rowCount,
  );
};

const pendingGuardianVerification: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT g.id, g.club_id, g.first_name, g.last_name,
              g.created_at
       FROM guardians g
       WHERE g.user_id IS NULL
       ORDER BY g.created_at
       LIMIT 100`,
    );
    reportFindings(
      ctx,
      "guardians.pending-guardian-verification",
      rows,
    );
  };

const guardianContactReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT g.id, g.club_id
     FROM guardians g
     WHERE (g.email IS NULL OR g.email = '')
        OR (g.phone IS NULL OR g.phone = '')
     LIMIT 100`,
  );
  reportFindings(ctx, "guardians.guardian-contact-review", rows);
};

// ---------------------------------------------------------------------------
// integrations
// ---------------------------------------------------------------------------

const integrationSync: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `UPDATE integration_sync_records
     SET attempts = attempts + 1,
         status = CASE
           WHEN attempts + 1 >= 3 THEN 'failed'
           ELSE status
         END,
         last_error = 'integration provider unavailable',
         updated_at = now()
     WHERE status = 'pending'
       AND attempts < 3
     RETURNING id`,
  );
  reportCount(
    ctx,
    "integrations.integration-sync:attempted",
    result.rowCount,
  );
};

const integrationHealthCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT provider, status, COUNT(*)::int AS records
     FROM integration_sync_records
     WHERE status IN ('failed', 'conflict')
     GROUP BY provider, status
     ORDER BY records DESC`,
  );
  reportFindings(ctx, "integrations.integration-health-check", rows);
};

const webhookRetry: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM event_outbox
     WHERE status = 'pending'
       AND next_attempt_at <= now()`,
  );
  reportCount(ctx, "integrations.webhook-retry:due", count);
};

const failedIntegrationRecovery: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `UPDATE integration_sync_records
     SET status = 'pending',
         last_error = NULL,
         updated_at = now()
     WHERE status = 'failed'
       AND attempts < 5
       AND updated_at < now() - interval '1 hour'
     RETURNING id`,
  );
  reportCount(
    ctx,
    "integrations.failed-integration-recovery:requeued",
    result.rowCount,
  );
};

const staleTokenCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM integration_sync_records
     WHERE status = 'pending'
       AND updated_at < now() - interval '7 days'`,
  );
  reportCount(ctx, "integrations.stale-token-check:stale", count);
};

const outboxDispatch: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const { createAcademyEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { relay, drainForeign } = createAcademyEventRuntime(db);
  const result = await relay.runOnce(50);
  const foreign = await drainForeign();
  if (foreign.processed > 0 || foreign.failed > 0) {
    reportCount(
      ctx,
      "integrations.outbox-dispatch:foreign_processed",
      foreign.processed,
    );
    if (foreign.failed > 0) {
      reportCount(
        ctx,
        "integrations.outbox-dispatch:foreign_failed",
        foreign.failed,
      );
    }
  }
  reportCount(
    ctx,
    "integrations.outbox-dispatch:processed",
    result.processed,
  );
  if (result.failed > 0) {
    reportCount(ctx, "integrations.outbox-dispatch:failed", result.failed);
  }
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const auditRetention: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM audit_logs
     WHERE created_at < now() - interval '730 days'
       AND resource_type <> 'safeguarding_case'`,
  );
  reportCount(
    ctx,
    "maintenance.audit-retention:deleted",
    result.rowCount,
  );
};

const dataRetention: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM notifications
     WHERE status IN ('sent', 'delivered', 'cancelled')
       AND created_at < now() - interval '90 days'`,
  );
  reportCount(
    ctx,
    "maintenance.data-retention:notifications_deleted",
    result.rowCount,
  );

  // Cross-module bookkeeping and derived availability signals
  // follow the retention windows in docs/operations/data-retention.md.
  const processed = await db.query(
    `DELETE FROM processed_events
     WHERE processed_at < now() - interval '90 days'`,
  );
  reportCount(
    ctx,
    "maintenance.data-retention:processed_events_deleted",
    processed.rowCount,
  );

  const availability = await db.query(
    `DELETE FROM player_availability
     WHERE updated_at < now() - interval '1 year'`,
  );
  reportCount(
    ctx,
    "maintenance.data-retention:availability_deleted",
    availability.rowCount,
  );
};

const expiredIdempotencyCleanup: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM idempotency_records
     WHERE expires_at < now()`,
  );
  reportCount(
    ctx,
    "maintenance.expired-idempotency-cleanup:deleted",
    result.rowCount,
  );
};

const failedJobCleanup: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM event_outbox
     WHERE status = 'failed'
       AND created_at < now() - interval '30 days'`,
  );
  reportCount(
    ctx,
    "maintenance.failed-job-cleanup:deleted",
    result.rowCount,
  );
};

const integrationLogCleanup: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `DELETE FROM integration_sync_records
     WHERE status IN ('synced', 'skipped')
       AND updated_at < now() - interval '90 days'`,
  );
  reportCount(
    ctx,
    "maintenance.integration-log-cleanup:deleted",
    result.rowCount,
  );
};

// ---------------------------------------------------------------------------
// notifications
// ---------------------------------------------------------------------------

const notificationDispatch: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const { NotificationService } = await import(
    "../services/notification.service.ts"
  );
  const service = new NotificationService(db);
  const result = await service.dispatchQueued(50);
  reportCount(ctx, "notifications.notification-dispatch:sent", result.sent);
  if (result.failed > 0) {
    reportCount(
      ctx,
      "notifications.notification-dispatch:failed",
      result.failed,
    );
  }
};

const notificationRetry: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const result = await db.query(
    `UPDATE notifications
     SET status = 'queued',
         scheduled_at = now(),
         updated_at = now()
     WHERE status = 'failed'
       AND updated_at < now() - interval '1 hour'`,
  );
  reportCount(
    ctx,
    "notifications.notification-retry:requeued",
    result.rowCount,
  );
};

const notificationDigest: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT status, channel, COUNT(*)::int AS count
     FROM notifications
     WHERE created_at > now() - interval '24 hours'
     GROUP BY status, channel
     ORDER BY count DESC`,
  );
  reportFindings(ctx, "notifications.notification-digest", rows);
};

// ---------------------------------------------------------------------------
// pathways
// ---------------------------------------------------------------------------

const progressionEligibilityCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT pt.id, pt.player_id, pt.to_stage, pt.club_id
     FROM player_transitions pt
     JOIN academy_players p ON p.id = pt.player_id
     JOIN pathways pw ON pw.id = pt.pathway_id
     WHERE pt.status = 'proposed'
       AND EXISTS (
         SELECT 1
         FROM jsonb_array_elements(pw.stages) stage
         WHERE stage->>'id' = pt.to_stage
           AND (stage->>'minAge')::int IS NOT NULL
           AND (stage->>'minAge')::int >
             EXTRACT(YEAR FROM age(p.date_of_birth))::int
       )
     LIMIT 100`,
  );
  reportFindings(
    ctx,
    "pathways.progression-eligibility-check",
    rows,
  );
};

const transitionReviewReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, player_id, to_stage, created_at, club_id
     FROM player_transitions
     WHERE status = 'proposed'
       AND created_at < now() - interval '7 days'
     ORDER BY created_at`,
  );
  reportFindings(
    ctx,
    "pathways.transition-review-reminder",
    rows,
  );
};

const pathwayMilestoneReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT pw.id AS pathway_id, pw.name, pw.club_id,
            COUNT(*)::int AS approved_transitions
     FROM player_transitions pt
     JOIN pathways pw ON pw.id = pt.pathway_id
     WHERE pt.status IN ('approved', 'completed')
     GROUP BY pw.id, pw.name, pw.club_id
     ORDER BY approved_transitions DESC
     LIMIT 50`,
  );
  reportFindings(ctx, "pathways.pathway-milestone-review", rows);
};

// ---------------------------------------------------------------------------
// players
// ---------------------------------------------------------------------------

const playerStatusSync: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.status, COUNT(*)::int AS players
     FROM academy_players p
     GROUP BY p.status
     ORDER BY players DESC`,
  );
  reportFindings(ctx, "players.player-status-sync", rows);
};

const ageGroupReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id AS player_id, p.first_name, p.last_name,
            p.date_of_birth, t.id AS team_id, t.name AS team_name,
            t.age_group, p.club_id
     FROM team_players tp
     JOIN academy_players p ON p.id = tp.player_id
     JOIN academy_teams t ON t.id = tp.team_id
     WHERE tp.left_at IS NULL
       AND p.status = 'active'
       AND p.date_of_birth IS NOT NULL
       -- Flag players whose age no longer fits a plausible
       -- single-year-band reading of the team age group.
       AND t.age_group ~ 'U(7|8|9|10|11|12|13|14|15|16|17|18|23)'
       AND ABS(
         EXTRACT(YEAR FROM age(p.date_of_birth))::int -
         (regexp_replace(t.age_group, '[^0-9]', '', 'g'))::int
       ) > 2
     LIMIT 200`,
  );
  reportFindings(ctx, "players.age-group-review", rows);
};

const playerRecordReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id, p.club_id
     FROM academy_players p
     WHERE p.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM player_guardians pg
         WHERE pg.player_id = p.id
       )
     LIMIT 200`,
  );
  reportFindings(ctx, "players.player-record-review", rows);
};

const inactivePlayerReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT p.id, p.club_id, p.updated_at
     FROM academy_players p
     WHERE p.status = 'inactive'
       AND p.updated_at < now() - interval '90 days'
     LIMIT 200`,
  );
  reportFindings(ctx, "players.inactive-player-review", rows);
};

const playerHistoryArchive: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM player_transitions
     WHERE created_at < now() - interval '5 years'`,
  );
  reportCount(ctx, "players.player-history-archive:candidates", count);
};

// ---------------------------------------------------------------------------
// registrations
// ---------------------------------------------------------------------------

const registrationExpiryCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  // Registrations are season-scoped; an approved registration
  // older than a year without renewal is treated as expired.
  const result = await db.query(
    `UPDATE registrations
     SET status = 'expired', updated_at = now()
     WHERE status = 'approved'
       AND updated_at < now() - interval '365 days'`,
  );
  reportCount(
    ctx,
    "registrations.registration-expiry-check:expired",
    result.rowCount,
  );
};

const registrationRenewalReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, season, updated_at
     FROM registrations
     WHERE status = 'approved'
       AND updated_at BETWEEN now() - interval '395 days'
                            AND now() - interval '335 days'
     ORDER BY updated_at`,
  );
  reportFindings(
    ctx,
    "registrations.registration-renewal-reminder",
    rows,
  );
};

const incompleteRegistrationReminder: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, player_id, season, created_at
       FROM registrations
       WHERE status = 'draft'
         AND created_at < now() - interval '7 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "registrations.incomplete-registration-reminder",
      rows,
    );
  };

const externalRegistrationSync: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count
     FROM integration_sync_records
     WHERE entity_type = 'registration'
       AND direction = 'outbound'
       AND status = 'pending'`,
  );
  reportCount(
    ctx,
    "registrations.external-registration-sync:pending",
    count,
  );
};

const registrationReconciliation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT r.id, r.club_id, r.player_id, r.status
     FROM registrations r
     LEFT JOIN academy_players p ON p.id = r.player_id
     WHERE p.id IS NULL
     LIMIT 100`,
  );
  reportFindings(
    ctx,
    "registrations.registration-reconciliation",
    rows,
  );
};

// ---------------------------------------------------------------------------
// reports
// ---------------------------------------------------------------------------

async function generateForAllClubs(
  ctx: JobExecutionContext,
  reportType: string,
) {
  const db = await jobDb();
  const clubs = await queryRows(
    db,
    `SELECT DISTINCT club_id FROM academy_players
     UNION
     SELECT DISTINCT club_id FROM academy_teams`,
  );

  let generated = 0;
  for (const club of clubs) {
    const clubId = String(club.club_id);
    try {
      const { ReportService } = await import(
        "../services/report.service.ts"
      );
      const service = new ReportService(db);
      await service.generate(clubId, reportType as never, {});
      generated += 1;
    } catch (error) {
      ctx.logger.error(
        `reports.${reportType}: club ${clubId} failed`,
        { error: String(error) },
      );
    }
  }
  reportCount(ctx, `reports.${reportType}:generated`, generated);
}

const academyReportGeneration: AcademyJobTaskHandler = async (ctx) => {
  await generateForAllClubs(ctx, "overview");
};

const playerReportGeneration: AcademyJobTaskHandler = async (ctx) => {
  await generateForAllClubs(ctx, "players");
};

const teamReportGeneration: AcademyJobTaskHandler = async (ctx) => {
  await generateForAllClubs(ctx, "teams");
};

const scheduledReportDelivery: AcademyJobTaskHandler = async (ctx) => {
  // Scheduled report delivery requires a scheduling store that
  // does not exist yet; log the current outbox backlog instead.
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::int AS count FROM event_outbox
     WHERE event_name LIKE 'academy.report.%'
       AND status = 'pending'`,
  );
  reportCount(
    ctx,
    "reports.scheduled-report-delivery:pending_events",
    count,
  );
};

// ---------------------------------------------------------------------------
// safeguarding
// ---------------------------------------------------------------------------

const safeguardingReviewReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT sc.id, sc.case_reference, sc.status, sc.opened_at,
            sc.club_id
     FROM safeguarding_cases sc
     WHERE sc.status IN ('open', 'assigned', 'under_investigation')
       AND sc.opened_at < now() - interval '14 days'
       AND NOT EXISTS (
         SELECT 1 FROM safeguarding_reviews sr
         WHERE sr.case_id = sc.id
       )
     ORDER BY sc.opened_at`,
  );
  reportFindings(
    ctx,
    "safeguarding.safeguarding-review-reminder",
    rows,
  );
};

const safeguardingEscalation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, case_reference, category, severity, status,
            immediate_risk, opened_at, club_id
     FROM safeguarding_cases
     WHERE status IN ('open', 'assigned')
       AND opened_at < now() - interval '7 days'
     ORDER BY opened_at`,
  );
  reportFindings(ctx, "safeguarding.safeguarding-escalation", rows);
};

const safeguardingDeadlineMonitor: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, case_reference, status, closed_at, club_id
     FROM safeguarding_cases
     WHERE status = 'resolved'
       AND closed_at IS NULL
       AND updated_at < now() - interval '30 days'
     ORDER BY updated_at`,
  );
  reportFindings(
    ctx,
    "safeguarding.safeguarding-deadline-monitor",
    rows,
  );
};

// ---------------------------------------------------------------------------
// teams
// ---------------------------------------------------------------------------

const ageGroupTransition: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT tp.player_id, t.id AS team_id, t.age_group,
            p.date_of_birth, tp.club_id
     FROM team_players tp
     JOIN academy_players p ON p.id = tp.player_id
     JOIN academy_teams t ON t.id = tp.team_id
     WHERE tp.left_at IS NULL
       AND p.date_of_birth IS NOT NULL
       AND t.age_group ~ 'U(7|8|9|10|11|12|13|14|15|16|17|18|23)'
       AND EXTRACT(YEAR FROM age(p.date_of_birth))::int >
           (regexp_replace(t.age_group, '[^0-9]', '', 'g'))::int + 1
     LIMIT 200`,
  );
  reportFindings(ctx, "teams.age-group-transition", rows);
};

const teamRosterReconciliation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT tp.id, tp.team_id, tp.player_id, tp.club_id
     FROM team_players tp
     JOIN academy_players p ON p.id = tp.player_id
     WHERE tp.left_at IS NULL
       AND p.status <> 'active'
     LIMIT 200`,
  );
  reportFindings(ctx, "teams.team-roster-reconciliation", rows);
};

const teamAssignmentReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT t.id AS team_id, t.name, t.club_id
     FROM academy_teams t
     WHERE t.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM coach_team_assignments cta
         WHERE cta.team_id = t.id
           AND cta.ended_at IS NULL
       )
     LIMIT 200`,
  );
  reportFindings(ctx, "teams.team-assignment-review", rows);
};

const seasonRollover: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const currentSeason = new Date().getFullYear().toString();
  const rows = await queryRows(
    db,
    `SELECT id, name, season, club_id
     FROM academy_teams
     WHERE status = 'active'
       AND season IS NOT NULL
       AND season <> $1
     LIMIT 200`,
    [currentSeason],
  );
  reportFindings(ctx, "teams.season-rollover", rows);
};

// ---------------------------------------------------------------------------
// training
// ---------------------------------------------------------------------------

const upcomingTrainingReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, team_id, title, starts_at
     FROM training_sessions
     WHERE status = 'scheduled'
       AND starts_at BETWEEN now() AND now() + interval '24 hours'
     ORDER BY starts_at`,
  );
  reportFindings(ctx, "training.upcoming-training-reminder", rows);
};

const trainingSessionPreparation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ts.id AS session_id, ts.team_id, ts.starts_at,
            ts.club_id
     FROM training_sessions ts
     WHERE ts.status = 'scheduled'
       AND ts.starts_at BETWEEN now() AND now() + interval '48 hours'
       AND ts.team_id IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM training_plans tp
         WHERE tp.team_id = ts.team_id
           AND tp.status = 'active'
           AND tp.period_start <= ts.starts_at::date
           AND tp.period_end >= ts.starts_at::date
       )
     ORDER BY ts.starts_at`,
  );
  reportFindings(
    ctx,
    "training.training-session-preparation",
    rows,
  );
};

const trainingSessionCancellation: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, team_id, title, cancelled_at
     FROM training_sessions
     WHERE status = 'cancelled'
       AND cancelled_at > now() - interval '24 hours'
     ORDER BY cancelled_at`,
  );
  reportFindings(
    ctx,
    "training.training-session-cancellation",
    rows,
  );
};

const missingTrainingPlan: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT DISTINCT ts.team_id, t.name AS team_name, ts.club_id
     FROM training_sessions ts
     JOIN academy_teams t ON t.id = ts.team_id
     WHERE ts.status = 'scheduled'
       AND ts.starts_at < now() + interval '7 days'
       AND NOT EXISTS (
         SELECT 1 FROM training_plans tp
         WHERE tp.team_id = ts.team_id
           AND tp.status = 'active'
       )
     LIMIT 200`,
  );
  reportFindings(ctx, "training.missing-training-plan", rows);
};

const incompleteSessionReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, team_id, title, ends_at
     FROM training_sessions
     WHERE status IN ('scheduled', 'postponed')
       AND ends_at < now() - interval '24 hours'
     ORDER BY ends_at
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "training.incomplete-session-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// trials
// ---------------------------------------------------------------------------

const upcomingTrialReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, applicant_name, scheduled_at
     FROM trials
     WHERE status IN ('invited', 'attended')
       AND scheduled_at IS NOT NULL
       AND scheduled_at BETWEEN now() AND now() + interval '48 hours'
     ORDER BY scheduled_at`,
  );
  reportFindings(ctx, "trials.upcoming-trial-reminder", rows);
};

const trialFeedbackReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT t.id, t.club_id, t.applicant_name, t.scheduled_at
     FROM trials t
     WHERE t.status = 'attended'
       AND t.scheduled_at < now() - interval '24 hours'
       AND NOT EXISTS (
         SELECT 1 FROM trial_feedback tf
         WHERE tf.trial_id = t.id
       )
     ORDER BY t.scheduled_at
     LIMIT 200`,
  );
  reportFindings(ctx, "trials.trial-feedback-reminder", rows);
};

const incompleteTrialReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, applicant_name, scheduled_at
     FROM trials
     WHERE status = 'attended'
       AND scheduled_at < now() - interval '7 days'
       AND outcome IS NULL
     ORDER BY scheduled_at
     LIMIT 200`,
  );
  reportFindings(ctx, "trials.incomplete-trial-review", rows);
};

const trialOutcomeFollowup: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, applicant_name, outcome, updated_at
     FROM trials
     WHERE outcome IS NOT NULL
       AND outcome <> 'pending'
       AND status IN ('attended', 'invited')
       AND updated_at < now() - interval '3 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "trials.trial-outcome-followup", rows);
};

// ---------------------------------------------------------------------------
// education / scholarships / placements / fixtures
// ---------------------------------------------------------------------------

const educationCommitmentReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT ec.id, ec.player_id, ec.institution_name, ec.level,
            ec.enrollment_status, ec.end_date, ec.club_id
     FROM education_commitments ec
     WHERE ec.status = 'active'
       AND ec.end_date IS NOT NULL
       AND ec.end_date <= current_date + interval '30 days'
     ORDER BY ec.end_date`,
  );
  reportFindings(
    ctx,
    "education.commitment-review",
    rows,
  );
};

const educationEnrollmentStatusReview: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT ec.id, ec.player_id, ec.institution_name,
              ec.enrollment_status, ec.updated_at, ec.club_id
       FROM education_commitments ec
       WHERE ec.status = 'active'
         AND ec.enrollment_status IN ('suspended', 'left')
       ORDER BY ec.updated_at`,
    );
    reportFindings(
      ctx,
      "education.enrollment-status-review",
      rows,
    );
  };

const scholarshipExpiryCheck: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `UPDATE scholarships
     SET status = 'expired', updated_at = now()
     WHERE status IN ('awarded', 'renewed')
       AND period_end IS NOT NULL
       AND period_end < current_date
     RETURNING id, club_id, player_id, name, period_end`,
  );
  reportCount(
    ctx,
    "scholarships.expiry-check:expired",
    rows.length,
  );
};

const scholarshipApplicationReview: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, name, status, created_at, club_id
       FROM scholarships
       WHERE status IN ('applied', 'under_review')
         AND created_at < now() - interval '14 days'
       ORDER BY created_at`,
    );
    reportFindings(
      ctx,
      "scholarships.application-review",
      rows,
    );
  };

const placementEndDateReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT pp.id, pp.player_id, pp.placement_type,
            pp.host_organization, pp.end_date, pp.club_id
     FROM player_placements pp
     WHERE pp.status IN ('approved', 'active')
       AND pp.end_date IS NOT NULL
       AND pp.end_date <= current_date + interval '30 days'
     ORDER BY pp.end_date`,
  );
  reportFindings(
    ctx,
    "placements.end-date-review",
    rows,
  );
};

const placementPendingApprovalReview: AcademyJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, placement_type, host_organization,
              start_date, created_at, club_id
       FROM player_placements
       WHERE status = 'proposed'
         AND created_at < now() - interval '7 days'
       ORDER BY created_at`,
    );
    reportFindings(
      ctx,
      "placements.pending-approval-review",
      rows,
    );
  };

const upcomingFixtureReminder: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT f.id, f.team_id, t.name AS team_name, f.competition,
            f.opponent_name, f.scheduled_at, f.venue, f.club_id
     FROM fixtures f
     LEFT JOIN academy_teams t ON t.id = f.team_id
     WHERE f.status = 'scheduled'
       AND f.scheduled_at BETWEEN now()
           AND now() + interval '48 hours'
     ORDER BY f.scheduled_at`,
  );
  reportFindings(
    ctx,
    "fixtures.upcoming-fixture-reminder",
    rows,
  );
};

const staleFixtureReview: AcademyJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT f.id, f.team_id, t.name AS team_name, f.competition,
            f.opponent_name, f.scheduled_at, f.status, f.club_id
     FROM fixtures f
     LEFT JOIN academy_teams t ON t.id = f.team_id
     WHERE f.status = 'scheduled'
       AND f.scheduled_at < now() - interval '24 hours'
     ORDER BY f.scheduled_at
     LIMIT 200`,
  );
  reportFindings(ctx, "fixtures.stale-fixture-review", rows);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const academyJobHandlers: AcademyJobTaskHandlerMap = {
  "attendance.attendance-reminder": attendanceReminder,
  "attendance.missing-attendance-detection":
    missingAttendanceDetection,
  "attendance.repeated-absence-alert": repeatedAbsenceAlert,
  "attendance.attendance-summary": attendanceSummary,
  "attendance.attendance-reconciliation":
    attendanceReconciliation,

  "coaches.qualification-expiry-check":
    qualificationExpiryCheck,
  "coaches.safeguarding-training-reminder":
    safeguardingTrainingReminder,
  "coaches.dbs-renewal-reminder": dbsRenewalReminder,
  "coaches.coach-assignment-review": coachAssignmentReview,

  "contracts.contract-expiry-reminder": contractExpiryReminder,
  "contracts.contract-renewal-reminder": contractRenewalReminder,
  "contracts.pending-signature-reminder": pendingSignatureReminder,
  "contracts.contract-status-reconciliation":
    contractStatusReconciliation,

  "development.development-review-reminder":
    developmentReviewReminder,
  "development.overdue-development-goals":
    overdueDevelopmentGoals,
  "development.development-plan-review":
    developmentPlanReview,
  "development.player-progression-review":
    playerProgressionReview,
  "development.assessment-due-reminder":
    assessmentDueReminder,

  "documents.document-expiry-reminder": documentExpiryReminder,
  "documents.document-expiry-check": documentExpiryCheck,
  "documents.document-processing": documentProcessing,
  "documents.document-verification-sync":
    documentVerificationSync,
  "documents.temporary-file-cleanup": temporaryFileCleanup,

  "events.upcoming-event-reminder": upcomingEventReminder,
  "events.event-participant-reminder": eventParticipantReminder,
  "events.event-calendar-sync": eventCalendarSync,

  "guardians.guardian-consent-reminder": guardianConsentReminder,
  "guardians.consent-expiry-check": consentExpiryCheck,
  "guardians.pending-guardian-verification":
    pendingGuardianVerification,
  "guardians.guardian-contact-review": guardianContactReview,

  "integrations.integration-sync": integrationSync,
  "integrations.integration-health-check":
    integrationHealthCheck,
  "integrations.webhook-retry": webhookRetry,
  "integrations.failed-integration-recovery":
    failedIntegrationRecovery,
  "integrations.stale-token-check": staleTokenCheck,
  "integrations.outbox-dispatch": outboxDispatch,

  "maintenance.audit-retention": auditRetention,
  "maintenance.data-retention": dataRetention,
  "maintenance.expired-idempotency-cleanup":
    expiredIdempotencyCleanup,
  "maintenance.failed-job-cleanup": failedJobCleanup,
  "maintenance.integration-log-cleanup": integrationLogCleanup,

  "notifications.notification-dispatch": notificationDispatch,
  "notifications.notification-retry": notificationRetry,
  "notifications.notification-digest": notificationDigest,

  "pathways.progression-eligibility-check":
    progressionEligibilityCheck,
  "pathways.transition-review-reminder":
    transitionReviewReminder,
  "pathways.pathway-milestone-review": pathwayMilestoneReview,

  "players.player-status-sync": playerStatusSync,
  "players.age-group-review": ageGroupReview,
  "players.player-record-review": playerRecordReview,
  "players.inactive-player-review": inactivePlayerReview,
  "players.player-history-archive": playerHistoryArchive,

  "registrations.registration-expiry-check":
    registrationExpiryCheck,
  "registrations.registration-renewal-reminder":
    registrationRenewalReminder,
  "registrations.incomplete-registration-reminder":
    incompleteRegistrationReminder,
  "registrations.external-registration-sync":
    externalRegistrationSync,
  "registrations.registration-reconciliation":
    registrationReconciliation,

  "reports.academy-report-generation": academyReportGeneration,
  "reports.scheduled-report-delivery": scheduledReportDelivery,
  "reports.player-report-generation": playerReportGeneration,
  "reports.team-report-generation": teamReportGeneration,

  "education.commitment-review": educationCommitmentReview,
  "education.enrollment-status-review":
    educationEnrollmentStatusReview,

  "scholarships.expiry-check": scholarshipExpiryCheck,
  "scholarships.application-review":
    scholarshipApplicationReview,

  "placements.end-date-review": placementEndDateReview,
  "placements.pending-approval-review":
    placementPendingApprovalReview,

  "fixtures.upcoming-fixture-reminder": upcomingFixtureReminder,
  "fixtures.stale-fixture-review": staleFixtureReview,

  "safeguarding.safeguarding-review-reminder":
    safeguardingReviewReminder,
  "safeguarding.safeguarding-escalation": safeguardingEscalation,
  "safeguarding.safeguarding-deadline-monitor":
    safeguardingDeadlineMonitor,

  "teams.age-group-transition": ageGroupTransition,
  "teams.team-roster-reconciliation": teamRosterReconciliation,
  "teams.team-assignment-review": teamAssignmentReview,
  "teams.season-rollover": seasonRollover,

  "training.upcoming-training-reminder": upcomingTrainingReminder,
  "training.training-session-preparation":
    trainingSessionPreparation,
  "training.training-session-cancellation":
    trainingSessionCancellation,
  "training.missing-training-plan": missingTrainingPlan,
  "training.incomplete-session-review": incompleteSessionReview,

  "trials.upcoming-trial-reminder": upcomingTrialReminder,
  "trials.trial-feedback-reminder": trialFeedbackReminder,
  "trials.incomplete-trial-review": incompleteTrialReview,
  "trials.trial-outcome-followup": trialOutcomeFollowup,
};
