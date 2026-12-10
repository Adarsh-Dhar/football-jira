import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LeaveRequestsService } from "../../services/leave-requests.service.ts";
import { HR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedLeaveRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "leave_requests-1",
    club_id: CLUB,
    staff_id: null,
    starts_on: null,
    ends_on: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("hr_leave_requests", [row]);
  return row;
}

describe("LeaveRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new LeaveRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      staffId: "test-staffId",
      startsOn: "test-startsOn",
      endsOn: "test-endsOn",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "hr.leave_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedLeaveRequests(db);
    const service = new LeaveRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new LeaveRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedLeaveRequests(db, { status: "requested" });
    const service = new LeaveRequestsService(db);

    const record = await service.approve(CLUB, "user-1", "leave_requests-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.leave_requests.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedLeaveRequests(db, { status: "requested" });
    const service = new LeaveRequestsService(db);

    const record = await service.reject(CLUB, "user-1", "leave_requests-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.leave_requests.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedLeaveRequests(db, { status: "rejected" });
    const service = new LeaveRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "leave_requests-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === HR_ERROR_CODES.LEAVE_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedLeaveRequests(db, { status: "requested" });
    const service = new LeaveRequestsService(db);

    const record = await service.update(CLUB, "user-1", "leave_requests-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.leave_requests.approved"),
    );
  });
});
