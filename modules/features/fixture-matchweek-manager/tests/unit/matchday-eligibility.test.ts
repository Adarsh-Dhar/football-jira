import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DbMatchdayEligibilityChecker } from "../../../../shared/eligibility/matchday-eligibility.ts";

interface Fixture {
  player?: { status: string } | null;
  availability?: { availability_status: string; source_module: string }[];
  suspensions?: { competition: string; reason: string }[];
  injuries?: { id: string; status: string; clearance_status: string | null }[];
}

/** Scripted SQL client keyed on the table each query reads. */
function dbWith(f: Fixture) {
  return {
    async query(text: string) {
      if (text.includes("FROM squad_players"))
        return { rows: f.player === null ? [] : [f.player ?? { status: "active" }] };
      if (text.includes("FROM squad_availability"))
        return { rows: f.availability ?? [] };
      if (text.includes("FROM elig_suspensions"))
        return { rows: f.suspensions ?? [] };
      if (text.includes("FROM injury_injuries"))
        return { rows: f.injuries ?? [] };
      throw new Error(`unexpected query: ${text}`);
    },
  } as never;
}

const evaluate = (f: Fixture) =>
  new DbMatchdayEligibilityChecker(dbWith(f)).evaluate("club", "player");

describe("DbMatchdayEligibilityChecker", () => {
  it("passes a healthy active player but reports unchecked rules", async () => {
    const r = await evaluate({});
    assert.equal(r.eligible, true);
    assert.deepEqual(r.blockers, []);
    assert.ok(r.unchecked.includes("competition_registration"));
  });

  it("blocks a player with no squad record or a non-active status", async () => {
    assert.equal((await evaluate({ player: null })).eligible, false);
    assert.equal(
      (await evaluate({ player: { status: "departed" } })).blockers[0]?.code,
      "PLAYER_NOT_ACTIVE",
    );
  });

  it("blocks on an active suspension even with no availability event", async () => {
    const r = await evaluate({
      suspensions: [{ competition: "League", reason: "red card" }],
    });
    assert.equal(r.eligible, false);
    assert.equal(r.blockers[0]?.code, "ACTIVE_SUSPENSION");
  });

  it("an injury clearance does not lift a suspension", async () => {
    const r = await evaluate({
      suspensions: [{ competition: "Cup", reason: "accumulated cards" }],
      injuries: [{ id: "i1", status: "recovered", clearance_status: "cleared" }],
      availability: [{ availability_status: "available", source_module: "injury" }],
    });
    assert.equal(r.eligible, false);
  });

  it("handles injury lifecycle: uncleared blocks, withheld blocks, cleared passes, modified warns", async () => {
    const one = (status: string, clearance: string | null) =>
      evaluate({ injuries: [{ id: "i", status, clearance_status: clearance }] });

    assert.equal((await one("assessing", null)).blockers[0]?.code, "INJURY_NOT_CLEARED");
    assert.equal(
      (await one("modified_training", "withheld")).blockers[0]?.code,
      "MEDICAL_CLEARANCE_WITHHELD",
    );
    assert.equal((await one("rehabilitating", "cleared")).eligible, true);

    const modified = await one("modified_training", null);
    assert.equal(modified.eligible, true);
    assert.equal(modified.warnings[0]?.code, "INJURY_MODIFIED_TRAINING");
  });

  it("any single unavailable source blocks; restricted only warns", async () => {
    const r = await evaluate({
      availability: [
        { availability_status: "restricted", source_module: "injury" },
        { availability_status: "unavailable", source_module: "contracts" },
      ],
    });
    assert.equal(r.eligible, false);
    assert.equal(r.warnings.length, 1);
    assert.equal(r.blockers[0]?.source, "contracts");
  });
});
