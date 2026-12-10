import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { StaffService } from "../../services/staff.service.ts";
import { HR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedStaff(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "staff-1",
    club_id: CLUB,
    full_name: null,
    job_title: null,
    department_id: null,
    start_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("hr_staff", [row]);
  return row;
}

describe("StaffService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new StaffService(db);

    const record = await service.create(CLUB, "user-1", {
      fullName: "test-fullName",
      jobTitle: "test-jobTitle",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "hr.staff.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedStaff(db);
    const service = new StaffService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new StaffService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedStaff(db, { status: "left" });
    const service = new StaffService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "staff-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === HR_ERROR_CODES.STAFF_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedStaff(db, { status: "active" });
    const service = new StaffService(db);

    const record = await service.update(CLUB, "user-1", "staff-1", {
      status: "on_leave",
    });

    assert.equal(record.status, "on_leave");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.staff.on_leave"),
    );
  });
});
