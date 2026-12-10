import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SupplementApprovalsService } from "../../services/supplement-approvals.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSupplementApprovals(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "supplement_approvals-1",
    club_id: CLUB,
    player_id: null,
    product: null,
    reason: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_supplement_approvals", [row]);
  return row;
}

describe("SupplementApprovalsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SupplementApprovalsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      product: "test-product",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.supplement_approvals.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSupplementApprovals(db);
    const service = new SupplementApprovalsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SupplementApprovalsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedSupplementApprovals(db, { status: "requested" });
    const service = new SupplementApprovalsService(db);

    const record = await service.approve(CLUB, "user-1", "supplement_approvals-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.supplement_approvals.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedSupplementApprovals(db, { status: "requested" });
    const service = new SupplementApprovalsService(db);

    const record = await service.reject(CLUB, "user-1", "supplement_approvals-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.supplement_approvals.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSupplementApprovals(db, { status: "rejected" });
    const service = new SupplementApprovalsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "supplement_approvals-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === NUTR_ERROR_CODES.SUPPLEMENT_APPROVALS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSupplementApprovals(db, { status: "requested" });
    const service = new SupplementApprovalsService(db);

    const record = await service.update(CLUB, "user-1", "supplement_approvals-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.supplement_approvals.approved"),
    );
  });
});
