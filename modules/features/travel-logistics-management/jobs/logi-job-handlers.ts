import type {
  LogiJobTaskHandler,
  LogiJobTaskHandlerMap,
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
 * Logi job handlers.
 *
 * Every registered task performs a real check against the
 * logi_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains logi_event_outbox
 * through the module event runtime.
 */

const BookingsStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_bookings
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "bookings.stale-record-review", rows);
};

const DisruptionsStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_disruptions
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "disruptions.stale-record-review", rows);
};

const EquipmentshipmentsStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_equipment_shipments
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "equipment-shipments.stale-record-review", rows);
};

const ItinerariesStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_itineraries
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "itineraries.stale-record-review", rows);
};

const TransfersStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_transfers
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "transfers.stale-record-review", rows);
};

const TraveldocumentsStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_travel_documents
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "travel-documents.stale-record-review", rows);
};

const TravelsafetyplansStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_travel_safety_plans
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "travel-safety-plans.stale-record-review", rows);
};

const TravellermanifestStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_traveller_manifest
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "traveller-manifest.stale-record-review", rows);
};

const TripsStaleRecordReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM logi_trips
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('completed', 'cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "trips.stale-record-review", rows);
};

const outboxBacklog: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM logi_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM logi_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: LogiJobTaskHandler = async (ctx) => {
  const { createLogiEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createLogiEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: LogiJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM logi_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: LogiJobTaskHandler = async (ctx) => {
  const { createLogiEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createLogiEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const logiJobHandlers: LogiJobTaskHandlerMap = {
  "bookings.stale-record-review": BookingsStaleRecordReview,
  "disruptions.stale-record-review": DisruptionsStaleRecordReview,
  "equipment-shipments.stale-record-review": EquipmentshipmentsStaleRecordReview,
  "itineraries.stale-record-review": ItinerariesStaleRecordReview,
  "transfers.stale-record-review": TransfersStaleRecordReview,
  "travel-documents.stale-record-review": TraveldocumentsStaleRecordReview,
  "travel-safety-plans.stale-record-review": TravelsafetyplansStaleRecordReview,
  "traveller-manifest.stale-record-review": TravellermanifestStaleRecordReview,
  "trips.stale-record-review": TripsStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
