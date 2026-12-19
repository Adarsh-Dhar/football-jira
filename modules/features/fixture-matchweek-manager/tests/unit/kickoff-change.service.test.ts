import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { KickoffChangeService } from "../../services/kickoff-change.service.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFixture(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  db.seed("fixt_fixtures", [
    {
      id: "fx-1",
      club_id: CLUB,
      competition_id: null,
      opponent: "Rivals FC",
      kickoff_at: "2026-03-01T15:00:00.000Z",
      venue: null,
      home_away: "home",
      status: "scheduled",
      created_at: "2026-02-01T00:00:00.000Z",
      updated_at: "2026-02-01T00:00:00.000Z",
      ...overrides,
    },
  ]);
}

describe("KickoffChangeService", () => {
  it("proposes a kickoff change for an editable fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new KickoffChangeService(db);

    const change = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-02T18:30:00.000Z",
      reason: "Weather",
    });

    assert.equal(change.status, "proposed");
    assert.equal(
      change.previousKickoff,
      "2026-03-01T15:00:00.000Z",
    );
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.kickoff_change.proposed"),
    );
  });

  it("rejects a second proposal for the same fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new KickoffChangeService(db);

    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-02T18:30:00.000Z",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          newKickoff: "2026-03-03T18:30:00.000Z",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.KICKOFF_CHANGE_INVALID_TRANSITION,
    );
  });

  it("confirms a proposal and applies the new kickoff to the fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new KickoffChangeService(db);

    const change = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-02T18:30:00.000Z",
      reason: "Weather",
    });

    const confirmed = await service.update(
      CLUB,
      "user-1",
      change.id,
      { status: "confirmed" },
    );

    assert.equal(confirmed.status, "confirmed");

    const fixture = db.tables.fixt_fixtures[0]!;
    assert.equal(fixture.kickoff_at, "2026-03-02T18:30:00.000Z");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("fixt.kickoff_change.confirmed"));
    assert.ok(eventTypes.includes("fixt.fixture.kickoff_changed"));
  });

  it("rejects a proposal, emits the event and frees the fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new KickoffChangeService(db);

    const change = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-02T18:30:00.000Z",
      reason: "Wrong slot",
    });

    const rejected = await service.update(
      CLUB,
      "user-1",
      change.id,
      { status: "rejected" },
    );

    assert.equal(rejected.status, "rejected");
    // The fixture kickoff is untouched.
    assert.equal(
      db.tables.fixt_fixtures[0]!.kickoff_at,
      "2026-03-01T15:00:00.000Z",
    );
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.kickoff_change.rejected"),
    );

    // A rejected proposal no longer blocks a fresh one.
    const next = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-04T18:30:00.000Z",
    });
    assert.equal(next.status, "proposed");
  });

  it("cannot reject an already-confirmed change", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new KickoffChangeService(db);

    const change = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      newKickoff: "2026-03-02T18:30:00.000Z",
    });
    await service.update(CLUB, "user-1", change.id, {
      status: "confirmed",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", change.id, { status: "rejected" }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.KICKOFF_CHANGE_INVALID_TRANSITION,
    );
  });

  it("rejects proposals for played fixtures", async () => {
    const db = new FakeSqlClient();
    seedFixture(db, { status: "played" });
    const service = new KickoffChangeService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          newKickoff: "2026-03-02T18:30:00.000Z",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.KICKOFF_CHANGE_FIXTURE_NOT_EDITABLE,
    );
  });
});
