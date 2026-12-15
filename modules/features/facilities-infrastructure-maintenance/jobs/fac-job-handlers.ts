import type {
  FacJobTaskHandler,
  FacJobTaskHandlerMap,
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
 * Fac job handlers.
 *
 * Every registered task performs a real check against the
 * fac_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains fac_event_outbox
 * through the module event runtime.
 */

const AssetsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_assets
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "assets.stale-record-review", rows);
};

const BookingsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_bookings
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('cancelled')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "bookings.stale-record-review", rows);
};

const CleaningschedulesStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_cleaning_schedules
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "cleaning-schedules.stale-record-review", rows);
};

const ContractorsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_contractors
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "contractors.stale-record-review", rows);
};

const FacilitiesStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_facilities
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "facilities.stale-record-review", rows);
};

const IncidentsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_incidents
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('closed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "incidents.stale-record-review", rows);
};

const InspectionsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_inspections
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('failed')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "inspections.stale-record-review", rows);
};

const MaintenanceschedulesStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_maintenance_schedules
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "maintenance-schedules.stale-record-review", rows);
};

const RepairrequestsStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_repair_requests
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('resolved')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "repair-requests.stale-record-review", rows);
};

const VehiclesStaleRecordReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM fac_vehicles
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "vehicles.stale-record-review", rows);
};

const outboxBacklog: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fac_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fac_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: FacJobTaskHandler = async (ctx) => {
  const { createFacEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createFacEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: FacJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM fac_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};



const foreignOutboxDrain: FacJobTaskHandler = async (ctx) => {
  const { createFacEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createFacEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.drainForeign();
  reportCount(ctx, "maintenance.foreign-outbox-drain.processed", result.processed);
  reportCount(ctx, "maintenance.foreign-outbox-drain.failed", result.failed);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const facJobHandlers: FacJobTaskHandlerMap = {
  "assets.stale-record-review": AssetsStaleRecordReview,
  "bookings.stale-record-review": BookingsStaleRecordReview,
  "cleaning-schedules.stale-record-review": CleaningschedulesStaleRecordReview,
  "contractors.stale-record-review": ContractorsStaleRecordReview,
  "facilities.stale-record-review": FacilitiesStaleRecordReview,
  "incidents.stale-record-review": IncidentsStaleRecordReview,
  "inspections.stale-record-review": InspectionsStaleRecordReview,
  "maintenance-schedules.stale-record-review": MaintenanceschedulesStaleRecordReview,
  "repair-requests.stale-record-review": RepairrequestsStaleRecordReview,
  "vehicles.stale-record-review": VehiclesStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.foreign-outbox-drain": foreignOutboxDrain,
  "maintenance.audit-log-review": auditLogReview,
};
