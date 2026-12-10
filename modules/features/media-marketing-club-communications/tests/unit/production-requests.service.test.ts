import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ProductionRequestsService } from "../../services/production-requests.service.ts";
import { MKTG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedProductionRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "production_requests-1",
    club_id: CLUB,
    title: null,
    request_type: null,
    due_on: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("mktg_production_requests", [row]);
  return row;
}

describe("ProductionRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ProductionRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "mktg.production_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedProductionRequests(db);
    const service = new ProductionRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ProductionRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedProductionRequests(db, { status: "delivered" });
    const service = new ProductionRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "production_requests-1", {
          status: "delivered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MKTG_ERROR_CODES.PRODUCTION_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedProductionRequests(db, { status: "requested" });
    const service = new ProductionRequestsService(db);

    const record = await service.update(CLUB, "user-1", "production_requests-1", {
      status: "assigned",
    });

    assert.equal(record.status, "assigned");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mktg.production_requests.assigned"),
    );
  });
});
