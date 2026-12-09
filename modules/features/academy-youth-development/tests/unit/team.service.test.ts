import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TeamService } from "../../services/team.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const ACTOR = "admin-1";

function setup() {
  const db = new FakeSqlClient();
  db.seed("academy_reference_data", [
    {
      id: "ref-1",
      domain: "age_group",
      key: "U15",
      active: true,
      attributes: {},
      sort_order: 1,
    },
    {
      id: "ref-2",
      domain: "age_group",
      key: "U16",
      active: true,
      attributes: {},
      sort_order: 2,
    },
  ]);
  db.seed("academy_players", [
    {
      id: "player-1",
      club_id: CLUB,
      player_reference: "AC-1",
      first_name: "Sam",
      last_name: "Reid",
      date_of_birth: "2010-05-01",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "player-2",
      club_id: CLUB,
      player_reference: "AC-2",
      first_name: "Jo",
      last_name: "Vale",
      date_of_birth: "2010-06-01",
      status: "withdrawn",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
  db.seed("academy_coaches", [
    {
      id: "coach-1",
      club_id: CLUB,
      first_name: "Pat",
      last_name: "Lee",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "coach-2",
      club_id: CLUB,
      first_name: "Sam",
      last_name: "Okafor",
      status: "inactive",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
  return { db, service: new TeamService(db) };
}

describe("TeamService", () => {
  it("creates a team after validating the age group", async () => {
    const { service } = setup();
    const team = await service.create(CLUB, ACTOR, {
      name: "U15 Academy",
      ageGroup: "U15",
      season: "2026-2027",
    });
    assert.equal(team.name, "U15 Academy");
    assert.equal(team.ageGroup, "U15");
    assert.equal(team.status, "active");
  });

  it("rejects an unknown age group", async () => {
    const { service } = setup();
    await assert.rejects(
      service.create(CLUB, ACTOR, {
        name: "U99 Academy",
        ageGroup: "U99",
      }),
      (e: any) => e.status === 400,
    );
  });

  it("assigns a player and rejects double-booking in the same season/age group", async () => {
    const { db, service } = setup();
    const a = await service.create(CLUB, ACTOR, {
      name: "U15 A",
      ageGroup: "U15",
      season: "2026-2027",
    });
    const b = await service.create(CLUB, ACTOR, {
      name: "U15 B",
      ageGroup: "U15",
      season: "2026-2027",
    });
    const c = await service.create(CLUB, ACTOR, {
      name: "U16 A",
      ageGroup: "U16",
      season: "2026-2027",
    });

    await service.assignPlayer(CLUB, ACTOR, a.id, "player-1");

    // Same season + age group -> conflict.
    await assert.rejects(
      service.assignPlayer(CLUB, ACTOR, b.id, "player-1"),
      (e: any) => e.status === 409,
    );

    // Different age group -> allowed.
    const membership = await service.assignPlayer(
      CLUB,
      ACTOR,
      c.id,
      "player-1",
    );
    assert.equal(membership.playerId, "player-1");
    assert.equal(membership.teamId, c.id);
    assert.ok(
      db.tables.event_outbox.some(
        (e: any) => e.event_name === "academy.team.roster_changed",
      ),
    );
  });

  it("rejects withdrawn players and inactive teams", async () => {
    const { service } = setup();
    const team = await service.create(CLUB, ACTOR, {
      name: "U15 A",
      ageGroup: "U15",
      season: "2026-2027",
    });
    await service.update(CLUB, ACTOR, team.id, { status: "disbanded" });

    await assert.rejects(
      service.assignPlayer(CLUB, ACTOR, team.id, "player-1"),
      (e: any) => e.status === 422,
    );

    const active = await service.create(CLUB, ACTOR, {
      name: "U15 B",
      ageGroup: "U15",
      season: "2026-2027",
    });
    await assert.rejects(
      service.assignPlayer(CLUB, ACTOR, active.id, "player-2"),
      (e: any) => e.status === 422,
    );
  });

  it("removePlayer only succeeds for active members", async () => {
    const { service } = setup();
    const team = await service.create(CLUB, ACTOR, {
      name: "U15 A",
      ageGroup: "U15",
      season: "2026-2027",
    });
    await service.assignPlayer(CLUB, ACTOR, team.id, "player-1");

    await assert.rejects(
      service.removePlayer(CLUB, ACTOR, team.id, "player-2"),
    );
    const res = await service.removePlayer(CLUB, ACTOR, team.id, "player-1");
    assert.equal(res.removed, true);
    // Re-removal fails.
    await assert.rejects(
      service.removePlayer(CLUB, ACTOR, team.id, "player-1"),
    );
  });

  it("assigns active coaches and rejects inactive ones", async () => {
    const { service } = setup();
    const team = await service.create(CLUB, ACTOR, {
      name: "U15 A",
      ageGroup: "U15",
      season: "2026-2027",
    });
    const assignment = await service.assignCoach(
      CLUB,
      ACTOR,
      team.id,
      "coach-1",
      "assistant",
    );
    assert.equal(assignment.role, "assistant");

    await assert.rejects(
      service.assignCoach(CLUB, ACTOR, team.id, "coach-2"),
      (e: any) => e.status === 400,
    );
    await assert.rejects(
      service.assignCoach(CLUB, ACTOR, team.id, "coach-missing"),
      (e: any) => e.status === 404,
    );
  });
});
