import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GuardianService } from "../../services/guardian.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seed(db: FakeSqlClient) {
  db.seed("academy_players", [
    {
      id: "p-1",
      club_id: CLUB,
      first_name: "Amy",
      last_name: "Able",
      date_of_birth: "2014-05-01",
      gender: null,
      status: "active",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
  db.seed("guardians", [
    {
      id: "g-1",
      club_id: CLUB,
      user_id: null,
      first_name: "Pat",
      last_name: "Parent",
      email: "pat@example.com",
      phone: null,
      address: null,
      emergency_contact: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
}

describe("GuardianService", () => {
  it("links a guardian to a player and emits event", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new GuardianService(db);

    const link = await service.linkToPlayer(CLUB, "staff-1", "g-1", {
      playerId: "p-1",
      relationship: "parent",
      contactPermissions: ["email"],
    });

    assert.equal(link.playerId, "p-1");
    assert.equal(link.guardianId, "g-1");
    assert.deepEqual(link.contactPermissions, ["email"]);
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_name === "academy.guardian.linked_to_player",
      ),
    );
  });

  it("unlinks an active relationship", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new GuardianService(db);
    await service.linkToPlayer(CLUB, "staff-1", "g-1", {
      playerId: "p-1",
      relationship: "parent",
    });

    const result = await service.unlinkFromPlayer(
      CLUB,
      "staff-1",
      "g-1",
      "p-1",
    );
    assert.equal(result.unlinked, true);
    assert.equal(db.tables.player_guardians[0]?.active, false);
    assert.ok(
      db.outboxEvents().some(
        (e) =>
          e.event_name === "academy.guardian.unlinked_from_player",
      ),
    );
  });

  it("404s when linking to an unknown player", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new GuardianService(db);

    await assert.rejects(
      service.linkToPlayer(CLUB, "staff-1", "g-1", {
        playerId: "missing",
        relationship: "parent",
      }),
      (err: unknown) => err instanceof HttpError,
    );
  });

  it("404s when unlinking a relationship that does not exist", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new GuardianService(db);

    await assert.rejects(
      service.unlinkFromPlayer(CLUB, "staff-1", "g-1", "p-1"),
      (err: unknown) =>
        err instanceof HttpError && err.status === 404,
    );
  });
});
