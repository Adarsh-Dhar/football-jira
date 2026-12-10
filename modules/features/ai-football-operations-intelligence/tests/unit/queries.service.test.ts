import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { QueriesService } from "../../services/queries.service.ts";
import { AIOPS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedQueries(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "queries-1",
    club_id: CLUB,
    title: null,
    user_id: null,
    agent_id: null,
    question: null,
    answer: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("aiops_queries", [row]);
  return row;
}

describe("QueriesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new QueriesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "aiops.queries.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedQueries(db);
    const service = new QueriesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new QueriesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedQueries(db, { status: "refused" });
    const service = new QueriesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "queries-1", {
          status: "refused",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AIOPS_ERROR_CODES.QUERIES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedQueries(db, { status: "received" });
    const service = new QueriesService(db);

    const record = await service.update(CLUB, "user-1", "queries-1", {
      status: "answered",
    });

    assert.equal(record.status, "answered");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.queries.answered"),
    );
  });
});
