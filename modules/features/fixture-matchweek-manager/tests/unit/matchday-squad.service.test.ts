import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchdaySquadService } from "../../services/matchday-squad.service.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const PLAYER = "11111111-1111-4111-8111-111111111111";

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

describe("MatchdaySquadService", () => {
  it("selects a player for a scheduled fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "captain",
    });

    assert.equal(selection.approvalStatus, "pending");
    assert.equal(selection.status, "selected");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.selected"),
    );
  });

  it("rejects duplicate selections for the same player+fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db);

    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          playerId: PLAYER,
        }),
      HttpError,
    );
  });

  it("rejects selections for played fixtures", async () => {
    const db = new FakeSqlClient();
    seedFixture(db, { status: "played" });
    const service = new MatchdaySquadService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          playerId: PLAYER,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_FIXTURE_NOT_SELECTABLE,
    );
  });

  it("approves a pending selection", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    const approved = await service.approve(
      CLUB,
      "approver-1",
      selection.id,
    );

    assert.equal(approved.approvalStatus, "approved");
    assert.equal(approved.reviewedBy, "approver-1");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.approved"),
    );
  });

  it("rejects a pending selection and excludes the player", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    const rejected = await service.reject(
      CLUB,
      "approver-1",
      selection.id,
    );

    assert.equal(rejected.approvalStatus, "rejected");
    assert.equal(rejected.status, "excluded");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.rejected"),
    );
  });

  it("cannot approve twice", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    await service.approve(CLUB, "approver-1", selection.id);

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", selection.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION,
    );
  });
});
