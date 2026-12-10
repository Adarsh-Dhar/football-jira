import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReputationIncidentsService } from "../../services/reputation-incidents.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedReputationIncidents(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "reputation_incidents-1",
    club_id: CLUB,
    title: null,
    severity: null,
    reported_at: null,
    status: "reported",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_reputation_incidents", [row]);
  return row;
}

describe("ReputationIncidentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ReputationIncidentsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "reported");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.reputation_incidents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedReputationIncidents(db);
    const service = new ReputationIncidentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ReputationIncidentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedReputationIncidents(db, { status: "closed" });
    const service = new ReputationIncidentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "reputation_incidents-1", {
          status: "reported",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.REPUTATION_INCIDENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedReputationIncidents(db, { status: "reported" });
    const service = new ReputationIncidentsService(db);

    const record = await service.update(CLUB, "user-1", "reputation_incidents-1", {
      status: "assessing",
    });

    assert.equal(record.status, "assessing");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.reputation_incidents.assessing"),
    );
  });
});
