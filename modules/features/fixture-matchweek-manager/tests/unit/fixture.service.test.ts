import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FixtureService } from "../../services/fixture.service.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFixture(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "fx-1",
    club_id: CLUB,
    competition_id: null,
    opponent: "Rivals FC",
    kickoff_at: "2026-03-01T15:00:00.000Z",
    venue: "Home Park",
    home_away: "home",
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("fixt_fixtures", [row]);
  return row;
}

describe("FixtureService", () => {
  it("creates a scheduled fixture and emits created+scheduled events", async () => {
    const db = new FakeSqlClient();
    const service = new FixtureService(db);

    const fixture = await service.create(CLUB, "user-1", {
      opponent: "Rivals FC",
      kickoffAt: "2026-03-01T15:00:00.000Z",
      venue: "Home Park",
      homeAway: "home",
    });

    assert.equal(fixture.status, "scheduled");
    assert.equal(fixture.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 2);
    assert.equal(events[0]!.event_type, "fixt.fixture.created");
    assert.equal(events[1]!.event_type, "fixt.fixture.scheduled");
  });

  it("rejects creation against an unknown competition", async () => {
    const db = new FakeSqlClient();
    const service = new FixtureService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          competitionId: "missing-comp",
          opponent: "Rivals FC",
          kickoffAt: "2026-03-01T15:00:00.000Z",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.COMPETITION_NOT_FOUND,
    );
  });

  it("postpones a scheduled fixture and emits a postponed event", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new FixtureService(db);

    const updated = await service.update(CLUB, "user-1", "fx-1", {
      status: "postponed",
    });

    assert.equal(updated.status, "postponed");
    const events = db.outboxEvents();
    assert.ok(
      events.some((e) => e.event_type === "fixt.fixture.postponed"),
    );
  });

  it("reinstates a postponed fixture back to scheduled", async () => {
    const db = new FakeSqlClient();
    seedFixture(db, { status: "postponed" });
    const service = new FixtureService(db);

    const updated = await service.update(CLUB, "user-1", "fx-1", {
      status: "scheduled",
    });

    assert.equal(updated.status, "scheduled");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.fixture.reinstated"),
    );
  });

  it("records a confirmed kickoff change when kickoffAt changes", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new FixtureService(db);

    const updated = await service.update(CLUB, "user-1", "fx-1", {
      kickoffAt: "2026-03-02T18:30:00.000Z",
    });

    assert.equal(updated.kickoffAt, "2026-03-02T18:30:00.000Z");

    const changes = db.tables.fixt_kickoff_changes;
    assert.equal(changes.length, 1);
    assert.equal(changes[0]!.status, "confirmed");
    assert.equal(
      changes[0]!.previous_kickoff,
      "2026-03-01T15:00:00.000Z",
    );

    const events = db.outboxEvents();
    assert.ok(
      events.some((e) => e.event_type === "fixt.fixture.rescheduled"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedFixture(db, { status: "played" });
    const service = new FixtureService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "fx-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.FIXTURE_INVALID_STATUS,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new FixtureService(db);

    await assert.rejects(
      () => service.get("other-club", "fx-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.FIXTURE_NOT_FOUND,
    );
  });
});
