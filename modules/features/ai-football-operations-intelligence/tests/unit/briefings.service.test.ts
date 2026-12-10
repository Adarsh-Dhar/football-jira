import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BriefingsService } from "../../services/briefings.service.ts";
import { AIOPS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedBriefings(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "briefings-1",
    club_id: CLUB,
    title: null,
    period_on: null,
    storage_key: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("aiops_briefings", [row]);
  return row;
}

describe("BriefingsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BriefingsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "aiops.briefings.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedBriefings(db);
    const service = new BriefingsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new BriefingsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedBriefings(db, { status: "ready" });
    const service = new BriefingsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "briefings-1", {
          status: "ready",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AIOPS_ERROR_CODES.BRIEFINGS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedBriefings(db, { status: "requested" });
    const service = new BriefingsService(db);

    const record = await service.update(CLUB, "user-1", "briefings-1", {
      status: "ready",
    });

    assert.equal(record.status, "ready");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.briefings.ready"),
    );
  });
});
