import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SeasonsService } from "../../services/seasons.service.ts";
import { SEASON_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSeasons(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "seasons-1",
    club_id: CLUB,
    title: null,
    starts_on: null,
    ends_on: null,
    status: "planning",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("season_seasons", [row]);
  return row;
}

describe("SeasonsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SeasonsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planning");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "season.seasons.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSeasons(db);
    const service = new SeasonsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SeasonsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSeasons(db, { status: "closed" });
    const service = new SeasonsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "seasons-1", {
          status: "planning",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEASON_ERROR_CODES.SEASONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSeasons(db, { status: "planning" });
    const service = new SeasonsService(db);

    const record = await service.update(CLUB, "user-1", "seasons-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.seasons.active"),
    );
  });
});
