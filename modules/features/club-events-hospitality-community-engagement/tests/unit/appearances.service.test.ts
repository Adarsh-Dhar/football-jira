import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AppearancesService } from "../../services/appearances.service.ts";
import { CEVENT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAppearances(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "appearances-1",
    club_id: CLUB,
    event_id: null,
    player_id: null,
    commitment_type: null,
    starts_at: null,
    status: "requested",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("cevent_appearances", [row]);
  return row;
}

describe("AppearancesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AppearancesService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      commitmentType: "test-commitmentType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "requested");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "cevent.appearances.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAppearances(db);
    const service = new AppearancesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AppearancesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a completed event", async () => {
    const db = new FakeSqlClient();
    seedAppearances(db, { status: "requested" });
    const service = new AppearancesService(db);

    const record = await service.approve(CLUB, "user-1", "appearances-1");

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.appearances.completed"),
    );
  });

  it("Reject emits a completed event", async () => {
    const db = new FakeSqlClient();
    seedAppearances(db, { status: "requested" });
    const service = new AppearancesService(db);

    const record = await service.reject(CLUB, "user-1", "appearances-1");

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.appearances.completed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAppearances(db, { status: "completed" });
    const service = new AppearancesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "appearances-1", {
          status: "requested",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CEVENT_ERROR_CODES.APPEARANCES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAppearances(db, { status: "requested" });
    const service = new AppearancesService(db);

    const record = await service.update(CLUB, "user-1", "appearances-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cevent.appearances.confirmed"),
    );
  });
});
