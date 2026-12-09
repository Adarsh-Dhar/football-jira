import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RegistrationService } from "../../services/registration.service.ts";
import { TrialService } from "../../services/trial.service.ts";
import { PathwayService } from "../../services/pathway.service.ts";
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
    {
      id: "player-2",
      club_id: CLUB,
      player_reference: "AC-2",
      first_name: "Jo",
      last_name: "Vale",
      date_of_birth: "2011-03-01",
      status: "withdrawn",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
  return {
    db,
    registrations: new RegistrationService(db),
    trials: new TrialService(db),
    pathways: new PathwayService(db),
  };
}

describe("RegistrationService", () => {
  it("walks draft -> submitted -> approved and supports renew", async () => {
    const { registrations } = setup();
    const r = await registrations.create(CLUB, ACTOR, {
      playerId: "player-1",
      season: "2026-2027",
      details: { category: "academy" },
    });
    assert.equal(r.status, "draft");

    // approve before submit is allowed from draft per service rules,
    // but submit must come first for the canonical flow.
    const submitted = await registrations.submit(CLUB, ACTOR, r.id);
    assert.equal(submitted.status, "submitted");

    // Cannot submit twice.
    await assert.rejects(
      registrations.submit(CLUB, ACTOR, r.id),
      (e: any) => e.status === 400,
    );

    const approved = await registrations.approve(CLUB, ACTOR, r.id);
    assert.equal(approved.status, "approved");

    const renewed = await registrations.renew(CLUB, ACTOR, r.id);
    assert.equal(renewed.status, "draft");
    assert.equal(renewed.season, "2027-2028");
  });

  it("rejects withdrawn players and bad reject flow", async () => {
    const { registrations } = setup();
    await assert.rejects(
      registrations.create(CLUB, ACTOR, { playerId: "player-2" }),
    );
    await assert.rejects(
      registrations.create(CLUB, ACTOR, { playerId: "ghost" }),
      (e: any) => e.status === 404,
    );

    const r = await registrations.create(CLUB, ACTOR, {
      playerId: "player-1",
    });
    await registrations.submit(CLUB, ACTOR, r.id);
    const rejected = await registrations.reject(
      CLUB,
      ACTOR,
      r.id,
      "incomplete paperwork",
    );
    assert.equal(rejected.status, "rejected");
    // Terminal: cannot approve a rejected registration.
    await assert.rejects(
      registrations.approve(CLUB, ACTOR, r.id),
    );
  });
});

describe("TrialService", () => {
  it("dedupes applications and walks to conversion", async () => {
    const { trials, db } = setup();
    const app = await trials.createApplication(CLUB, {
      firstName: "Casey",
      lastName: "Brooks",
      dateOfBirth: "2011-01-01",
      guardianName: "Pat Brooks",
      guardianEmail: "pat@example.com",
    });
    assert.equal(app.status, "applied");

    // Duplicate guardian email rejected.
    await assert.rejects(
      trials.createApplication(CLUB, {
        firstName: "Casey",
        lastName: "Brooks",
        dateOfBirth: "2011-01-01",
        guardianName: "Pat Brooks",
        guardianEmail: "pat@example.com",
      }),
      (e: any) => e.status === 409,
    );

    await trials.schedule(CLUB, ACTOR, app.id, {
      scheduledAt: "2026-08-10T10:00:00Z",
      location: "Main pitch",
    });
    await trials.recordFeedback(CLUB, ACTOR, app.id, "coach", {
      scores: { technique: 8 },
      notes: "strong feet",
    });
    await trials.approve(CLUB, ACTOR, app.id);

    const { player } = await trials.convertToPlayer(CLUB, ACTOR, app.id);
    assert.ok(player.id);
    assert.equal(player.firstName, "Casey");

    // Second conversion conflicts.
    await assert.rejects(
      trials.convertToPlayer(CLUB, ACTOR, app.id),
      (e: any) => e.status === 409,
    );
    assert.ok(
      db.tables.event_outbox.some(
        (e: any) => e.event_name === "academy.trial.decision_recorded",
      ),
    );
  });
});

describe("PathwayService", () => {
  it("creates a pathway with stages and decides transitions", async () => {
    const { pathways } = setup();
    const path = await pathways.create(CLUB, ACTOR, {
      name: "Academy to First Team",
    });
    const withFirst = await pathways.createStage(CLUB, ACTOR, path.id, {
      name: "First Team",
      order: 2,
    });
    await pathways.createStage(CLUB, ACTOR, path.id, {
      name: "U18",
      order: 1,
    });
    const stage = withFirst.stages.find((s) => s.order === 2);
    assert.ok(stage);

    const t = await pathways.requestTransition(CLUB, ACTOR, {
      playerId: "player-1",
      toStageId: stage.id,
      notes: "ready",
    });
    assert.equal(t.status, "proposed");

    const approved = await pathways.approveTransition(
      CLUB,
      ACTOR,
      t.id,
      { decision: "approved" },
    );
    assert.equal(approved.status, "approved");

    // Terminal: cannot decide again.
    await assert.rejects(
      pathways.rejectTransition(CLUB, ACTOR, t.id, {
        decision: "rejected",
      }),
    );
  });
});
