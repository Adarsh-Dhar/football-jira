import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MaintenanceSchedulesService } from "../../services/maintenance-schedules.service.ts";
import { FAC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMaintenanceSchedules(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "maintenance_schedules-1",
    club_id: CLUB,
    facility_id: null,
    task: null,
    next_due_on: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fac_maintenance_schedules", [row]);
  return row;
}

describe("MaintenanceSchedulesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MaintenanceSchedulesService(db);

    const record = await service.create(CLUB, "user-1", {
      facilityId: "test-facilityId",
      task: "test-task",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fac.maintenance_schedules.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMaintenanceSchedules(db);
    const service = new MaintenanceSchedulesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MaintenanceSchedulesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMaintenanceSchedules(db, { status: "done" });
    const service = new MaintenanceSchedulesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "maintenance_schedules-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FAC_ERROR_CODES.MAINTENANCE_SCHEDULES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMaintenanceSchedules(db, { status: "scheduled" });
    const service = new MaintenanceSchedulesService(db);

    const record = await service.update(CLUB, "user-1", "maintenance_schedules-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fac.maintenance_schedules.done"),
    );
  });
});
