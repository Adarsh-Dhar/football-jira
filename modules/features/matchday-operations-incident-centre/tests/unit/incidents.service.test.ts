import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { IncidentsService } from "../../services/incidents.service.ts";
import { MDAY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedIncidents(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "incidents-1",
    club_id: CLUB,
    title: null,
    fixture_id: null,
    severity: null,
    location: null,
    occurred_at: null,
    status: "reported",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("mday_incidents", [row]);
  return row;
}

describe("IncidentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new IncidentsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "reported");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "mday.incidents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db);
    const service = new IncidentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new IncidentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Resolve emits a resolved event", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db, { status: "reported" });
    const service = new IncidentsService(db);

    const record = await service.resolve(CLUB, "user-1", "incidents-1");

    assert.equal(record.status, "resolved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mday.incidents.resolved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db, { status: "resolved" });
    const service = new IncidentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "incidents-1", {
          status: "reported",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MDAY_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db, { status: "reported" });
    const service = new IncidentsService(db);

    const record = await service.update(CLUB, "user-1", "incidents-1", {
      status: "triaged",
    });

    assert.equal(record.status, "triaged");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "mday.incidents.triaged"),
    );
  });
});
