import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { VisitorsService } from "../../services/visitors.service.ts";
import { SEC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedVisitors(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "visitors-1",
    club_id: CLUB,
    title: null,
    host_id: null,
    visit_at: null,
    status: "expected",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sec_visitors", [row]);
  return row;
}

describe("VisitorsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new VisitorsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "expected");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sec.visitors.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedVisitors(db);
    const service = new VisitorsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new VisitorsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedVisitors(db, { status: "checked_out" });
    const service = new VisitorsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "visitors-1", {
          status: "checked_out",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEC_ERROR_CODES.VISITORS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedVisitors(db, { status: "expected" });
    const service = new VisitorsService(db);

    const record = await service.update(CLUB, "user-1", "visitors-1", {
      status: "checked_in",
    });

    assert.equal(record.status, "checked_in");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.visitors.checked_in"),
    );
  });
});
