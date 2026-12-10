import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ApprovalsService } from "../../services/approvals.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedApprovals(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "approvals-1",
    club_id: CLUB,
    title: null,
    target_id: null,
    approver_id: null,
    decided_at: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_approvals", [row]);
  return row;
}

describe("ApprovalsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ApprovalsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.approvals.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedApprovals(db);
    const service = new ApprovalsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ApprovalsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedApprovals(db, { status: "pending" });
    const service = new ApprovalsService(db);

    const record = await service.approve(CLUB, "user-1", "approvals-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.approvals.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedApprovals(db, { status: "pending" });
    const service = new ApprovalsService(db);

    const record = await service.reject(CLUB, "user-1", "approvals-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.approvals.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedApprovals(db, { status: "rejected" });
    const service = new ApprovalsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "approvals-1", {
          status: "pending",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.APPROVALS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedApprovals(db, { status: "pending" });
    const service = new ApprovalsService(db);

    const record = await service.update(CLUB, "user-1", "approvals-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.approvals.approved"),
    );
  });
});
