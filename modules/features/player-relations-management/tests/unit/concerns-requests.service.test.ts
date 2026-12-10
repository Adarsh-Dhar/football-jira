import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ConcernsRequestsService } from "../../services/concerns-requests.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedConcernsRequests(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "concerns_requests-1",
    club_id: CLUB,
    player_id: null,
    summary: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_concerns_requests", [row]);
  return row;
}

describe("ConcernsRequestsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ConcernsRequestsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      summary: "test-summary",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.concerns_requests.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedConcernsRequests(db);
    const service = new ConcernsRequestsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ConcernsRequestsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedConcernsRequests(db, { status: "resolved" });
    const service = new ConcernsRequestsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "concerns_requests-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.CONCERNS_REQUESTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedConcernsRequests(db, { status: "open" });
    const service = new ConcernsRequestsService(db);

    const record = await service.update(CLUB, "user-1", "concerns_requests-1", {
      status: "in_progress",
    });

    assert.equal(record.status, "in_progress");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.concerns_requests.in_progress"),
    );
  });
});
