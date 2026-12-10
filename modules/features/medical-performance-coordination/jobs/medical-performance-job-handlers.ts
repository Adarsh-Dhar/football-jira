import type {
  MedicalPerformanceJobTaskHandler,
  MedicalPerformanceJobTaskHandlerMap,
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
 * Medical-performance job handlers.
 *
 * Every registered task performs a real check against the
 * medp_* schema. "Reminder"/"review" jobs log the records
 * they find; the notification pipeline is a separate
 * concern handled by the consuming modules' own jobs.
 * maintenance.outbox-dispatch drains medp_event_outbox
 * through the module event runtime.
 *
 * No clinical data is queried or logged - only scheduling,
 * coverage, inventory and workflow metadata.
 */

// ---------------------------------------------------------------------------
// appointments
// ---------------------------------------------------------------------------

const upcomingAppointments: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, appointment_type, scheduled_at,
              clinician_id, club_id
       FROM medp_appointments
       WHERE status = 'scheduled'
         AND scheduled_at BETWEEN now() AND now() + interval '48 hours'
       ORDER BY scheduled_at`,
    );
    reportFindings(ctx, "appointments.upcoming-appointments", rows);
  };

const unresolvedPastAppointments: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, appointment_type, scheduled_at, club_id
       FROM medp_appointments
       WHERE status = 'scheduled'
         AND scheduled_at < now() - interval '24 hours'
       ORDER BY scheduled_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "appointments.unresolved-past-appointments",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// staff rosters
// ---------------------------------------------------------------------------

const upcomingShifts: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, staff_id, shift_date, role, club_id
     FROM medp_staff_rosters
     WHERE shift_date BETWEEN CURRENT_DATE
         AND CURRENT_DATE + interval '7 days'
     ORDER BY shift_date, staff_id`,
  );
  reportFindings(ctx, "staff-rosters.upcoming-shifts", rows);
};

const rosterReview: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, staff_id, shift_date, role, club_id
     FROM medp_staff_rosters
     WHERE shift_date < CURRENT_DATE - interval '30 days'
     ORDER BY shift_date
     LIMIT 200`,
  );
  reportFindings(ctx, "staff-rosters.roster-review", rows);
};

// ---------------------------------------------------------------------------
// availability feed
// ---------------------------------------------------------------------------

const pendingAvailabilityReview: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, availability_status, received_at,
              created_at, club_id
       FROM medp_availability_feed
       WHERE status = 'received'
         AND created_at < now() - interval '24 hours'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "availability-feed.pending-review",
      rows,
    );
  };

const staleReceivedAvailability: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, player_id, availability_status, created_at, club_id
       FROM medp_availability_feed
       WHERE status = 'received'
         AND created_at < now() - interval '7 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "availability-feed.stale-received",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// clearance requests
// ---------------------------------------------------------------------------

const pendingClearanceDecision: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, subject_id, request_type, requested_on,
              created_at, club_id
       FROM medp_clearance_requests
       WHERE status = 'requested'
         AND created_at < now() - interval '3 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "clearance-requests.pending-decision",
      rows,
    );
  };

const upcomingClearanceAssessment: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, subject_id, request_type, requested_on, club_id
       FROM medp_clearance_requests
       WHERE status = 'scheduled'
         AND requested_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '14 days'
       ORDER BY requested_on`,
    );
    reportFindings(
      ctx,
      "clearance-requests.upcoming-assessment",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// screening schedules
// ---------------------------------------------------------------------------

const upcomingScreening: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, scheduled_on, audience, club_id
       FROM medp_screening_schedules
       WHERE status = 'planned'
         AND scheduled_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '14 days'
       ORDER BY scheduled_on`,
    );
    reportFindings(ctx, "screening-schedules.upcoming-screening", rows);
  };

const unclosedScreening: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, title, scheduled_on, club_id
       FROM medp_screening_schedules
       WHERE status = 'planned'
         AND scheduled_on < CURRENT_DATE
       ORDER BY scheduled_on
       LIMIT 100`,
    );
    reportFindings(ctx, "screening-schedules.unclosed-screening", rows);
  };

// ---------------------------------------------------------------------------
// matchday cover
// ---------------------------------------------------------------------------

const unconfirmedCover: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, fixture_id, staff_id, coverage_type,
              created_at, club_id
       FROM medp_matchday_cover
       WHERE status = 'requested'
         AND created_at < now() - interval '24 hours'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "matchday-cover.unconfirmed-cover", rows);
  };

const staleCoverRequests: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, fixture_id, coverage_type, created_at, club_id
       FROM medp_matchday_cover
       WHERE status = 'requested'
         AND created_at < now() - interval '7 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(
      ctx,
      "matchday-cover.stale-cover-requests",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// treatment rooms
// ---------------------------------------------------------------------------

const upcomingRoomBookings: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, room, starts_at, ends_at, club_id
       FROM medp_treatment_rooms
       WHERE status = 'booked'
         AND starts_at BETWEEN now() AND now() + interval '48 hours'
       ORDER BY starts_at`,
    );
    reportFindings(
      ctx,
      "treatment-rooms.upcoming-bookings",
      rows,
    );
  };

const staleRoomBookings: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, room, starts_at, ends_at, club_id
       FROM medp_treatment_rooms
       WHERE status = 'booked'
         AND ends_at < now() - interval '24 hours'
       ORDER BY ends_at
       LIMIT 200`,
    );
    reportFindings(ctx, "treatment-rooms.stale-bookings", rows);
  };

// ---------------------------------------------------------------------------
// supplies
// ---------------------------------------------------------------------------

const lowStockSupplies: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, item, quantity, reorder_level, club_id
       FROM medp_supplies
       WHERE quantity IS NOT NULL
         AND reorder_level IS NOT NULL
         AND quantity <= reorder_level
       ORDER BY item`,
    );
    reportFindings(ctx, "supplies.low-stock", rows);
  };

const unmanagedSupplies: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, item, quantity, club_id
       FROM medp_supplies
       WHERE quantity IS NULL
       ORDER BY item
       LIMIT 200`,
    );
    reportFindings(ctx, "supplies.unmanaged-items", rows);
  };

// ---------------------------------------------------------------------------
// system links
// ---------------------------------------------------------------------------

const staleSystemLinks: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, external_system, player_id, created_at, club_id
       FROM medp_system_links
       WHERE status = 'active'
         AND created_at < now() - interval '90 days'
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "system-links.stale-links", rows);
  };

const orphanedSystemLinks: MedicalPerformanceJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, external_system, external_ref, club_id
       FROM medp_system_links
       WHERE status = 'active'
         AND player_id IS NULL
       ORDER BY created_at
       LIMIT 200`,
    );
    reportFindings(ctx, "system-links.orphaned-links", rows);
  };

// ---------------------------------------------------------------------------
// coordination tasks
// ---------------------------------------------------------------------------

const taskDueSoon: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, department_id, due_on, club_id
     FROM medp_coordination_tasks
     WHERE status = 'open'
       AND due_on BETWEEN CURRENT_DATE
           AND CURRENT_DATE + interval '2 days'
     ORDER BY due_on`,
  );
  reportFindings(ctx, "coordination-tasks.due-soon", rows);
};

const taskOverdue: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, title, department_id, due_on, club_id
     FROM medp_coordination_tasks
     WHERE status = 'open'
       AND due_on IS NOT NULL
       AND due_on < CURRENT_DATE
     ORDER BY due_on
     LIMIT 200`,
  );
  reportFindings(ctx, "coordination-tasks.overdue-tasks", rows);
};

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const outboxBacklog: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM medp_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM medp_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const { createMedicalPerformanceEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createMedicalPerformanceEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: MedicalPerformanceJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM medp_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const medicalPerformanceJobHandlers: MedicalPerformanceJobTaskHandlerMap = {
  "appointments.upcoming-appointments": upcomingAppointments,
  "appointments.unresolved-past-appointments":
    unresolvedPastAppointments,

  "staff-rosters.upcoming-shifts": upcomingShifts,
  "staff-rosters.roster-review": rosterReview,

  "availability-feed.pending-review": pendingAvailabilityReview,
  "availability-feed.stale-received": staleReceivedAvailability,

  "clearance-requests.pending-decision": pendingClearanceDecision,
  "clearance-requests.upcoming-assessment":
    upcomingClearanceAssessment,

  "screening-schedules.upcoming-screening": upcomingScreening,
  "screening-schedules.unclosed-screening": unclosedScreening,

  "matchday-cover.unconfirmed-cover": unconfirmedCover,
  "matchday-cover.stale-cover-requests": staleCoverRequests,

  "treatment-rooms.upcoming-bookings": upcomingRoomBookings,
  "treatment-rooms.stale-bookings": staleRoomBookings,

  "supplies.low-stock": lowStockSupplies,
  "supplies.unmanaged-items": unmanagedSupplies,

  "system-links.stale-links": staleSystemLinks,
  "system-links.orphaned-links": orphanedSystemLinks,

  "coordination-tasks.due-soon": taskDueSoon,
  "coordination-tasks.overdue-tasks": taskOverdue,

  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
