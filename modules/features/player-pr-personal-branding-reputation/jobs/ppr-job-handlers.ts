import type {
  PprJobTaskHandler,
  PprJobTaskHandlerMap,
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
 * Ppr job handlers.
 *
 * Every registered task performs a real check against the
 * ppr_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains ppr_event_outbox
 * through the module event runtime.
 */

const AssetlibraryStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_asset_library
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "asset-library.stale-record-review", rows);
};

const BrandpartnershipsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_brand_partnerships
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "brand-partnerships.stale-record-review", rows);
};

const BrandprofilesStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_brand_profiles
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "brand-profiles.stale-record-review", rows);
};

const BriefingsRecordCount: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ppr_briefings`,
  );
  reportCount(ctx, "briefings.record-count.weekly", count);
};

const ContentcalendarStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_content_calendar
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "content-calendar.stale-record-review", rows);
};

const ImagerightsconsentsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_image_rights_consents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('expired')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "image-rights-consents.stale-record-review", rows);
};

const MediaappearancesStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_media_appearances
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "media-appearances.stale-record-review", rows);
};

const MediarequestsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_media_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "media-requests.stale-record-review", rows);
};

const MediatrainingRecordCount: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ppr_media_training`,
  );
  reportCount(ctx, "media-training.record-count.weekly", count);
};

const ReputationincidentsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_reputation_incidents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "reputation-incidents.stale-record-review", rows);
};

const SponsorobligationsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_sponsor_obligations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "sponsor-obligations.stale-record-review", rows);
};

const StatementsStaleRecordReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM ppr_statements
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "statements.stale-record-review", rows);
};

const outboxBacklog: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ppr_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ppr_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: PprJobTaskHandler = async (ctx) => {
  const { createPprEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createPprEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: PprJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM ppr_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const pprJobHandlers: PprJobTaskHandlerMap = {
  "asset-library.stale-record-review": AssetlibraryStaleRecordReview,
  "brand-partnerships.stale-record-review": BrandpartnershipsStaleRecordReview,
  "brand-profiles.stale-record-review": BrandprofilesStaleRecordReview,
  "briefings.record-count": BriefingsRecordCount,
  "content-calendar.stale-record-review": ContentcalendarStaleRecordReview,
  "image-rights-consents.stale-record-review": ImagerightsconsentsStaleRecordReview,
  "media-appearances.stale-record-review": MediaappearancesStaleRecordReview,
  "media-requests.stale-record-review": MediarequestsStaleRecordReview,
  "media-training.record-count": MediatrainingRecordCount,
  "reputation-incidents.stale-record-review": ReputationincidentsStaleRecordReview,
  "sponsor-obligations.stale-record-review": SponsorobligationsStaleRecordReview,
  "statements.stale-record-review": StatementsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
