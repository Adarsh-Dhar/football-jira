import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadSelectionService } from "../../services/selection.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SquadAvailabilityService } from "../../services/availability.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const FIXTURE = "fixture-1";

async function seedPlayer(db: FakeSqlClient, name = "Selected Player") {
  const players = new SquadPlayerService(db);
  return players.create(CLUB, "user-1", { fullName: name });
}

describe("SquadSelectionService", () => {
  it("proposes a selection and emits squad.selection.proposed", async () => {
    const db = new FakeSqlClient();
    const service = new SquadSelectionService(db);
    const player = await seedPlayer(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: FIXTURE,
      playerId: player.id,
      selectionType: "starter",
    });

    assert.equal(selection.status, "proposed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.selection.proposed"),
    );
  });

  it("approve confirms a proposed selection", async () => {
    const db = new FakeSqlClient();
    // Final confirmation requires VERIFIED eligibility, so the
    // fixture's competition and at least one active rule row must
    // resolve for canFinalize to be true.
    db.seed("fixt_fixtures", [
      {
        id: FIXTURE,
        club_id: CLUB,
        competition_id: "comp-1",
        kickoff_at: "2026-03-01T15:00:00.000Z",
        status: "scheduled",
      },
    ]);
    db.seed("fixt_competitions", [
      { id: "comp-1", club_id: CLUB, name: "League", status: "active" },
    ]);
    db.seed("comp_competition_rules", [
      {
        club_id: CLUB,
        competition_id: "comp-1",
        competition: "League",
        rule_key: "max.squad.size",
        rule_data: { size: 25 },
        status: "active",
      },
    ]);
    const service = new SquadSelectionService(db);
    const player = await seedPlayer(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: FIXTURE,
      playerId: player.id,
    });
    const confirmed = await service.approve(
      CLUB,
      "approver-1",
      selection.id,
    );

    assert.equal(confirmed.status, "confirmed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.selection.confirmed"),
    );
  });

  it("reject moves a proposed selection to rejected", async () => {
    const db = new FakeSqlClient();
    const service = new SquadSelectionService(db);
    const player = await seedPlayer(db);

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: FIXTURE,
      playerId: player.id,
    });
    const rejected = await service.reject(
      CLUB,
      "approver-1",
      selection.id,
    );
    assert.equal(rejected.status, "rejected");
  });

  it("blocks selection when the player is unavailable", async () => {
    const db = new FakeSqlClient();
    const service = new SquadSelectionService(db);
    const player = await seedPlayer(db);

    const availability = new SquadAvailabilityService(db);
    await availability.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "injury",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: FIXTURE,
          playerId: player.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.SELECTION_PLAYER_UNAVAILABLE,
    );
  });

  it("keeps blocking a suspended player after an injury clearance", async () => {
    const db = new FakeSqlClient();
    const service = new SquadSelectionService(db);
    const availability = new SquadAvailabilityService(db);
    const player = await seedPlayer(db, "Suspended And Cleared");

    await availability.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "suspension",
    });
    await availability.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "unavailable",
      sourceModule: "injury",
    });
    await availability.create(CLUB, "user-1", {
      playerId: player.id,
      availabilityStatus: "available",
      sourceModule: "injury",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: FIXTURE,
          playerId: player.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.SELECTION_PLAYER_UNAVAILABLE,
    );
  });

  it("rejects duplicate selections for the same fixture+player", async () => {
    const db = new FakeSqlClient();
    const service = new SquadSelectionService(db);
    const player = await seedPlayer(db);

    await service.create(CLUB, "user-1", {
      fixtureId: FIXTURE,
      playerId: player.id,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: FIXTURE,
          playerId: player.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.SELECTION_DUPLICATE,
    );
  });
});
