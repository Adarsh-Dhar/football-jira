import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EligibilityCheckService } from "../../services/eligibility-check.service.ts";
import { SuspensionService } from "../../services/suspension.service.ts";
import { InternalRestrictionService } from "../../services/internal-restriction.service.ts";

const CLUB = "club-1";

describe("EligibilityCheckService", () => {
  it("marks a clean player eligible and emits completed", async () => {
    const db = new FakeSqlClient();
    const service = new EligibilityCheckService(db);

    const check = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
    });

    assert.equal(check.status, "eligible");
    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("elig.eligibility_check.created"));
    assert.ok(eventTypes.includes("elig.eligibility_check.completed"));
  });

  it("marks a player with an active suspension ineligible", async () => {
    const db = new FakeSqlClient();
    const suspensions = new SuspensionService(db);
    const suspension = await suspensions.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      reason: "test",
      matchesBanned: 1,
    });
    await suspensions.update(CLUB, "user-1", suspension.id, {
      status: "active",
    });

    const service = new EligibilityCheckService(db);
    const check = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
    });

    assert.equal(check.status, "ineligible");
    assert.match(String(check.result), /Active suspension/);
  });

  it("warns on pending suspensions", async () => {
    const db = new FakeSqlClient();
    const suspensions = new SuspensionService(db);
    await suspensions.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      reason: "test",
      matchesBanned: 1,
    });

    const service = new EligibilityCheckService(db);
    const check = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
    });

    assert.equal(check.status, "warning");
  });

  it("only approved internal restrictions affect eligibility", async () => {
    const db = new FakeSqlClient();
    const restrictions = new InternalRestrictionService(db);
    const pending = await restrictions.create(CLUB, "user-1", {
      playerId: "player-1",
      restrictionType: "fitness",
    });

    const service = new EligibilityCheckService(db);
    const before = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      playerId: "player-1",
    });
    assert.equal(before.status, "eligible");

    await restrictions.approve(CLUB, "approver-1", pending.id);
    const after = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-2",
      playerId: "player-1",
    });
    assert.equal(after.status, "ineligible");
  });
});
