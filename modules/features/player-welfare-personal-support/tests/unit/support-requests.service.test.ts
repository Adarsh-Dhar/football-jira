import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SupportRequestsService } from "../../services/support-requests.service.ts";
import { WELF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSupportRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "support_requests-1",
    club_id: CLUB,
    player_id: null,
    request_type: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("welf_support_requests", [row]);
  return row;
}

describe("SupportRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SupportRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      requestType: "test-requestType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "welf.support_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSupportRequests(db);
    const service = new SupportRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SupportRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSupportRequests(db, { status: "closed" });
    const service = new SupportRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "support_requests-1", {
          status: "received",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === WELF_ERROR_CODES.SUPPORT_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSupportRequests(db, { status: "received" });
    const service = new SupportRequestsService(db);

    const record = await service.update(CLUB, "user-1", "support_requests-1", {
      status: "assigned",
    });

    assert.equal(record.status, "assigned");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "welf.support_requests.assigned"),
    );
  });
});
