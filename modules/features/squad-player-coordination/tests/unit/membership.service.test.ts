import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadMembershipService } from "../../services/membership.service.ts";
import { SquadService } from "../../services/squad.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

async function seedClub(db: FakeSqlClient) {
  const squads = new SquadService(db);
  const players = new SquadPlayerService(db);
  const squad = await squads.create(CLUB, "user-1", {
    name: "First Team",
    season: "2025/26",
  });
  const player = await players.create(CLUB, "user-1", {
    fullName: "Member Player",
  });
  return { squad, player };
}

describe("SquadMembershipService", () => {
  it("creates a membership and emits squad.membership.joined", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad, player } = await seedClub(db);

    const membership = await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
      joinedOn: "2026-01-10",
    });

    assert.equal(membership.status, "active");
    assert.equal(membership.joinedOn, "2026-01-10");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.membership.joined"),
    );
  });

  it("rejects a duplicate active membership", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad, player } = await seedClub(db);

    await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          squadId: squad.id,
          playerId: player.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.MEMBERSHIP_ALREADY_ACTIVE,
    );
  });

  it("ends a membership and allows re-joining", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad, player } = await seedClub(db);

    const membership = await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
    });

    const ended = await service.update(
      CLUB,
      "user-1",
      membership.id,
      { status: "ended" },
    );
    assert.equal(ended.status, "ended");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.membership.ended"),
    );

    const rejoined = await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
    });
    assert.equal(rejoined.status, "active");
  });

  it("persists and updates a non-negative integer depth order", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad, player } = await seedClub(db);

    const membership = await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
      depthOrder: 2,
    });
    assert.equal(membership.depthOrder, 2);

    const updated = await service.update(
      CLUB,
      "user-1",
      membership.id,
      { depthOrder: 1 },
    );
    assert.equal(updated.depthOrder, 1);
  });

  it("rejects a negative or non-integer depth order", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad, player } = await seedClub(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          squadId: squad.id,
          playerId: player.id,
          depthOrder: -1,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.VALIDATION_ERROR,
    );

    const membership = await service.create(CLUB, "user-1", {
      squadId: squad.id,
      playerId: player.id,
    });
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", membership.id, {
          depthOrder: 1.5,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.VALIDATION_ERROR,
    );
  });

  it("rejects membership for a non-active player", async () => {
    const db = new FakeSqlClient();
    const service = new SquadMembershipService(db);
    const { squad } = await seedClub(db);
    const players = new SquadPlayerService(db);
    const inactive = await players.create(CLUB, "user-1", {
      fullName: "Inactive Player",
    });
    await players.update(CLUB, "user-1", inactive.id, {
      status: "inactive",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          squadId: squad.id,
          playerId: inactive.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.MEMBERSHIP_PLAYER_NOT_ACTIVE,
    );
  });
});
