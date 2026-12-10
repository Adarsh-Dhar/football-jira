import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RepairRequestsService } from "../../services/repair-requests.service.ts";
import { FAC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRepairRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "repair_requests-1",
    club_id: CLUB,
    facility_id: null,
    title: null,
    description: null,
    priority: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fac_repair_requests", [row]);
  return row;
}

describe("RepairRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RepairRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "fac.repair_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRepairRequests(db);
    const service = new RepairRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RepairRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRepairRequests(db, { status: "resolved" });
    const service = new RepairRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "repair_requests-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FAC_ERROR_CODES.REPAIR_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRepairRequests(db, { status: "open" });
    const service = new RepairRequestsService(db);

    const record = await service.update(CLUB, "user-1", "repair_requests-1", {
      status: "assigned",
    });

    assert.equal(record.status, "assigned");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fac.repair_requests.assigned"),
    );
  });
});
