import type {
  EligJobTaskHandler,
  EligJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { createSuspensionEvent } from "../events/suspensions.events.ts";
import { domainEventMeta } from "../utils/index.ts";

/**
 * Eligibility-module job handlers.
 *
 * Reminder/review jobs log the records they find; the
 * notification pipeline is a separate concern handled by the
 * consuming modules' own jobs. suspensions.expiry-scan and
 * reports.generate-pending perform real mutations through
 * the module services/outbox; maintenance.outbox-dispatch
 * drains elig_event_outbox through the module event runtime.
 */

// ---------------------------------------------------------------------------
// card events
// ---------------------------------------------------------------------------

const thresholdReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT c.club_id, c.player_id, c.competition,
            COUNT(*)::int AS yellows,
            r.yellow_threshold, r.ban_matches
     FROM elig_card_events c
     JOIN elig_threshold_rules r
       ON r.club_id = c.club_id
      AND r.competition = c.competition
      AND r.status = 'active'
     WHERE c.card_type = 'yellow'
       AND c.occurred_on > CURRENT_DATE - 365
     GROUP BY c.club_id, c.player_id, c.competition,
              r.yellow_threshold, r.ban_matches
     HAVING COUNT(*) >= r.yellow_threshold - 1
     ORDER BY yellows DESC
     LIMIT 200`,
  );
  reportFindings(ctx, "card-events.threshold-review", rows);
};

// ---------------------------------------------------------------------------
// threshold rules
// ---------------------------------------------------------------------------

const draftReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, competition, rule_version,
            yellow_threshold, ban_matches, created_at
     FROM elig_threshold_rules
     WHERE status = 'draft'
       AND created_at < now() - interval '14 days'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "threshold-rules.draft-review", rows);
};

// ---------------------------------------------------------------------------
// suspensions
// ---------------------------------------------------------------------------

const expiryScan: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const candidates = await queryRows(
    db,
    `SELECT s.id, s.club_id, s.player_id, s.competition,
            s.matches_banned
     FROM elig_suspensions s
     WHERE s.status IN ('pending', 'active')
       AND (SELECT COUNT(*) FROM elig_suspension_matches m
             WHERE m.suspension_id = s.id
               AND m.served = true) >= s.matches_banned`,
  );

  if (candidates.length === 0) {
    ctx.logger.info("suspensions.expiry-scan: nothing to report");
    return;
  }

  const outbox = new EventOutboxWriter(db);
  let served = 0;

  for (const candidate of candidates) {
    const suspensionId = String(candidate.id);
    const clubId = String(candidate.club_id);
    await db.query(
      `UPDATE elig_suspensions
       SET status = 'served', updated_at = now()
       WHERE club_id = $1 AND id = $2`,
      [clubId, suspensionId],
    );
    await outbox.append(
      createSuspensionEvent(
        "served",
        {
          suspensionId,
          matchesBanned: candidate.matches_banned,
          source: "suspensions.expiry-scan",
        },
        domainEventMeta(clubId, undefined, "suspension", suspensionId),
      ),
    );
    served += 1;
  }

  reportCount(ctx, "suspensions.expiry-scan.served", served);
};

const stalePendingReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, competition,
            matches_banned, created_at
     FROM elig_suspensions
     WHERE status = 'pending'
       AND created_at < now() - interval '7 days'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "suspensions.stale-pending-review", rows);
};

// ---------------------------------------------------------------------------
// suspension matches
// ---------------------------------------------------------------------------

const unservedReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT m.id, m.club_id, m.suspension_id, m.fixture_id,
            m.created_at, s.matches_banned
     FROM elig_suspension_matches m
     JOIN elig_suspensions s ON s.id = m.suspension_id
     WHERE m.served = false
       AND s.status IN ('pending', 'active')
     ORDER BY m.created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "suspension-matches.unserved-review", rows);
};

// ---------------------------------------------------------------------------
// appeals
// ---------------------------------------------------------------------------

const deadlineReminder: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const today = new Date().toISOString().slice(0, 10);
  const horizon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const rows = await queryRows(
    db,
    `SELECT id, club_id, suspension_id, deadline_on
     FROM elig_appeals
     WHERE status = 'open'
       AND deadline_on >= $1
       AND deadline_on <= $2
     ORDER BY deadline_on`,
    [today, horizon],
  );
  reportFindings(ctx, "appeals.deadline-reminder", rows);
};

const overdueReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const today = new Date().toISOString().slice(0, 10);
  const rows = await queryRows(
    db,
    `SELECT id, club_id, suspension_id, deadline_on, filed_on
     FROM elig_appeals
     WHERE status = 'open'
       AND deadline_on < $1
     ORDER BY deadline_on
     LIMIT 200`,
    [today],
  );
  reportFindings(ctx, "appeals.overdue-review", rows);
};

// ---------------------------------------------------------------------------
// eligibility checks
// ---------------------------------------------------------------------------

const warningReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, fixture_id, player_id, status,
            created_at
     FROM elig_eligibility_checks
     WHERE status IN ('ineligible', 'warning')
       AND created_at > now() - interval '7 days'
     ORDER BY created_at DESC
     LIMIT 200`,
  );
  reportFindings(ctx, "eligibility-checks.warning-review", rows);
};

// ---------------------------------------------------------------------------
// internal restrictions
// ---------------------------------------------------------------------------

const expiryReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const horizon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, restriction_type,
            ends_on
     FROM elig_internal_restrictions
     WHERE status = 'active'
       AND approval_status = 'approved'
       AND ends_on IS NOT NULL
       AND ends_on <= $1
     ORDER BY ends_on
     LIMIT 200`,
    [horizon],
  );
  reportFindings(ctx, "internal-restrictions.expiry-review", rows);
};

const pendingApprovalReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, player_id, restriction_type,
            created_at
     FROM elig_internal_restrictions
     WHERE approval_status = 'pending'
       AND created_at < now() - interval '48 hours'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(
    ctx,
    "internal-restrictions.pending-approval-review",
    rows,
  );
};

// ---------------------------------------------------------------------------
// squad alerts
// ---------------------------------------------------------------------------

const openReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, fixture_id, player_id, alert_type,
            created_at
     FROM elig_squad_alerts
     WHERE status = 'open'
       AND created_at < now() - interval '24 hours'
     ORDER BY created_at
     LIMIT 200`,
  );
  reportFindings(ctx, "squad-alerts.open-review", rows);
};

// ---------------------------------------------------------------------------
// reports
// ---------------------------------------------------------------------------

const generatePending: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryRows(
    db,
    `SELECT DISTINCT club_id FROM elig_reports
     WHERE status = 'requested'`,
  );

  if (pending.length === 0) {
    ctx.logger.info("reports.generate-pending: nothing to report");
    return;
  }

  const { ReportService } = await import(
    "../services/report.service.ts"
  );
  const service = new ReportService(db);
  let generated = 0;

  for (const club of pending) {
    const clubId = String(club.club_id);
    const requested = await queryRows(
      db,
      `SELECT id FROM elig_reports
       WHERE club_id = $1 AND status = 'requested'
       ORDER BY created_at
       LIMIT 50`,
      [clubId],
    );
    for (const report of requested) {
      try {
        await service.generate(
          clubId,
          undefined,
          String(report.id),
        );
        generated += 1;
      } catch (error) {
        ctx.logger.warn("reports.generate-pending: failed", {
          reportId: report.id,
          error:
            error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  reportCount(ctx, "reports.generate-pending.generated", generated);
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM elig_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM elig_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: EligJobTaskHandler = async (ctx) => {
  const { createEligEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createEligEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: EligJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM elig_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const eligJobHandlers: EligJobTaskHandlerMap = {
  "card-events.threshold-review": thresholdReview,

  "threshold-rules.draft-review": draftReview,

  "suspensions.expiry-scan": expiryScan,
  "suspensions.stale-pending-review": stalePendingReview,

  "suspension-matches.unserved-review": unservedReview,

  "appeals.deadline-reminder": deadlineReminder,
  "appeals.overdue-review": overdueReview,

  "eligibility-checks.warning-review": warningReview,

  "internal-restrictions.expiry-review": expiryReview,
  "internal-restrictions.pending-approval-review":
    pendingApprovalReview,

  "squad-alerts.open-review": openReview,

  "reports.generate-pending": generatePending,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
