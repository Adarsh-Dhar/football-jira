import type {
  AccomJobTaskHandler,
  AccomJobTaskHandlerMap,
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
 * Accom job handlers.
 *
 * Every registered task performs a real check against the
 * accom_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains accom_event_outbox
 * through the module event runtime.
 */

const AccommodationsStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_accommodations
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "accommodations.stale-record-review", rows);
};

const FamilytravelStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_family_travel
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "family-travel.stale-record-review", rows);
};

const HousingsupportStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_housing_support
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "housing-support.stale-record-review", rows);
};

const RelocationcasesStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_relocation_cases
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "relocation-cases.stale-record-review", rows);
};

const RelocationtasksStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_relocation_tasks
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "relocation-tasks.stale-record-review", rows);
};

const ReservationsStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_reservations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "reservations.stale-record-review", rows);
};

const RoomallocationsRecordCount: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM accom_room_allocations`,
  );
  reportCount(ctx, "room-allocations.record-count.weekly", count);
};

const VisaapplicationsStaleRecordReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM accom_visa_applications
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('rejected')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "visa-applications.stale-record-review", rows);
};

const outboxBacklog: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM accom_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM accom_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: AccomJobTaskHandler = async (ctx) => {
  const { createAccomEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createAccomEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: AccomJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM accom_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: AccomJobTaskHandler = async (ctx) => {
  const { createAccomEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createAccomEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const accomJobHandlers: AccomJobTaskHandlerMap = {
  "accommodations.stale-record-review": AccommodationsStaleRecordReview,
  "family-travel.stale-record-review": FamilytravelStaleRecordReview,
  "housing-support.stale-record-review": HousingsupportStaleRecordReview,
  "relocation-cases.stale-record-review": RelocationcasesStaleRecordReview,
  "relocation-tasks.stale-record-review": RelocationtasksStaleRecordReview,
  "reservations.stale-record-review": ReservationsStaleRecordReview,
  "room-allocations.record-count": RoomallocationsRecordCount,
  "visa-applications.stale-record-review": VisaapplicationsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
