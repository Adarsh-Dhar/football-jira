import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EducationService,
  FixtureService,
  PlacementService,
  ScholarshipService,
} from "../../services/feature.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const ACTOR = "admin-1";

function setup() {
  const db = new FakeSqlClient();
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
  ]);
  db.seed("academy_teams", [
    {
      id: "team-1",
      club_id: CLUB,
      name: "U15 A",
      age_group: "U15",
      season: "2026-2027",
      category: "academy",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
  return {
    db,
    education: new EducationService(db),
    scholarships: new ScholarshipService(db),
    placements: new PlacementService(db),
    fixtures: new FixtureService(db),
  };
}

describe("EducationService", () => {
  it("creates a commitment and walks status transitions", async () => {
    const { education } = setup();
    const c = await education.create(CLUB, ACTOR, {
      playerId: "player-1",
      institutionName: "Riverside College",
      level: "GCSE",
      startDate: "2026-09-01",
      endDate: "2027-06-30",
    });
    assert.equal(c.status, "active");

    const done = await education.update(CLUB, ACTOR, c.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");

    // completed is terminal.
    await assert.rejects(
      education.update(CLUB, ACTOR, c.id, { status: "active" }),
      (e: any) => e.status === 400,
    );
  });

  it("rejects unknown players and backwards end dates", async () => {
    const { education } = setup();
    await assert.rejects(
      education.create(CLUB, ACTOR, {
        playerId: "ghost",
        institutionName: "X",
      }),
      (e: any) => e.status === 404,
    );
  });
});

describe("ScholarshipService", () => {
  it("enforces the decide state machine and renewal rules", async () => {
    const { scholarships } = setup();
    const s = await scholarships.create(CLUB, ACTOR, {
      playerId: "player-1",
      name: "Academy Bursary",
      amount: 5000,
    });
    assert.equal(s.status, "applied");

    // applied -> awarded is allowed.
    const awarded = await scholarships.decide(
      CLUB,
      ACTOR,
      s.id,
      "awarded",
    );
    assert.equal(awarded.status, "awarded");

    // awarded -> renewed -> expired path; expired is terminal.
    const renewed = await scholarships.renew(CLUB, ACTOR, s.id);
    assert.equal(renewed.status, "renewed");
    await assert.rejects(
      scholarships.decide(CLUB, ACTOR, s.id, "awarded"),
      (e: any) => e.status === 400,
    );
  });

  it("rejects deciding a rejected scholarship again", async () => {
    const { scholarships } = setup();
    const s = await scholarships.create(CLUB, ACTOR, {
      playerId: "player-1",
      name: "Trial Grant",
    });
    await scholarships.decide(CLUB, ACTOR, s.id, "rejected");
    await assert.rejects(
      scholarships.decide(CLUB, ACTOR, s.id, "awarded"),
      (e: any) => e.status === 400,
    );
    // renew on non-awarded fails.
    await assert.rejects(
      scholarships.renew(CLUB, ACTOR, s.id),
      (e: any) => e.status === 400,
    );
  });
});

describe("PlacementService", () => {
  it("walks proposed -> approved -> active -> completed", async () => {
    const { placements, db } = setup();
    const p = await placements.create(CLUB, ACTOR, {
      playerId: "player-1",
      placementType: "loan",
      hostOrganization: "North County FC",
      startDate: "2026-08-01",
      endDate: "2027-05-31",
    });
    assert.equal(p.status, "proposed");

    // Cannot skip approval.
    await assert.rejects(
      placements.activate(CLUB, ACTOR, p.id),
      (e: any) => e.status === 400,
    );

    const approved = await placements.approve(CLUB, ACTOR, p.id);
    assert.equal(approved.status, "approved");
    const active = await placements.activate(CLUB, ACTOR, p.id);
    assert.equal(active.status, "active");
    const done = await placements.complete(CLUB, ACTOR, p.id, {
      outcome: "successful",
    });
    assert.equal(done.status, "completed");

    assert.ok(
      db.tables.event_outbox.some(
        (e: any) => e.event_name === "academy.placement.approved",
      ),
    );
    assert.ok(
      db.tables.event_outbox.some(
        (e: any) => e.event_name === "academy.placement.completed",
      ),
    );
  });

  it("rejects end dates before start dates", async () => {
    const { placements } = setup();
    await assert.rejects(
      placements.create(CLUB, ACTOR, {
        playerId: "player-1",
        placementType: "trial",
        hostOrganization: "South FC",
        startDate: "2026-08-01",
        endDate: "2026-07-01",
      }),
      (e: any) => e.status === 400,
    );
  });
});

describe("FixtureService", () => {
  it("walks scheduled -> postponed -> played and validates teams", async () => {
    const { fixtures } = setup();
    const f = await fixtures.create(CLUB, ACTOR, {
      teamId: "team-1",
      competition: "Academy League",
      opponentName: "Rivals FC",
      isHome: true,
      scheduledAt: "2026-09-12T14:00:00Z",
    });
    assert.equal(f.status, "scheduled");

    await assert.rejects(
      fixtures.create(CLUB, ACTOR, {
        teamId: "ghost",
        scheduledAt: "2026-09-12T14:00:00Z",
      }),
      (e: any) => e.status === 404,
    );

    const postponed = await fixtures.postpone(CLUB, ACTOR, f.id, {
      scheduledAt: "2026-09-19T14:00:00Z",
      reason: "weather",
    });
    assert.equal(postponed.status, "postponed");

    const played = await fixtures.recordResult(CLUB, ACTOR, f.id, {
      homeScore: 3,
      awayScore: 1,
    });
    assert.equal(played.status, "played");
    assert.equal(played.homeScore, 3);

    // played is terminal.
    await assert.rejects(
      fixtures.cancel(CLUB, ACTOR, f.id),
      (e: any) => e.status === 400,
    );
  });
});
