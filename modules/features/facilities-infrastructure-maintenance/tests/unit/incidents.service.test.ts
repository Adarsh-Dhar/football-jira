import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { IncidentsService } from "../../services/incidents.service.ts";
import { FAC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedIncidents(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "incidents-1",
    club_id: CLUB,
    facility_id: null,
    title: null,
    description: null,
    occurred_at: null,
    status: "reported",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fac_incidents", [row]);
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
    assert.equal(events[0]!.event_type, "fac.incidents.created");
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

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db, { status: "closed" });
    const service = new IncidentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "incidents-1", {
          status: "reported",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FAC_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedIncidents(db, { status: "reported" });
    const service = new IncidentsService(db);

    const record = await service.update(CLUB, "user-1", "incidents-1", {
      status: "investigating",
    });

    assert.equal(record.status, "investigating");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "fac.incidents.investigating"),
    );
  });
});
