import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GrievancesService } from "../../services/grievances.service.ts";
import { WELF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedGrievances(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "grievances-1",
    club_id: CLUB,
    player_id: null,
    summary: null,
    status: "received",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("welf_grievances", [row]);
  return row;
}

describe("GrievancesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new GrievancesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      summary: "test-summary",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "received");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "welf.grievances.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedGrievances(db);
    const service = new GrievancesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new GrievancesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedGrievances(db, { status: "resolved" });
    const service = new GrievancesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "grievances-1", {
          status: "received",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === WELF_ERROR_CODES.GRIEVANCES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedGrievances(db, { status: "received" });
    const service = new GrievancesService(db);

    const record = await service.update(CLUB, "user-1", "grievances-1", {
      status: "under_review",
    });

    assert.equal(record.status, "under_review");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "welf.grievances.under_review"),
    );
  });
});
