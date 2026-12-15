import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DbMatchdayEligibilityChecker } from "../../../../shared/eligibility/matchday-eligibility.ts";

interface Fixture {
  player?: { status: string } | null;
  availability?: { availability_status: string; source_module: string }[];
  suspensions?: {
    id?: string;
    competition: string | null;
    competition_id?: string | null;
    reason: string;
    matches_banned?: number | null;
    starts_on?: string | null;
    ends_on?: string | null;
    served?: number;
  }[];
  injuries?: { id: string; status: string; clearance_status: string | null }[];
  registrations?: {
    status: string;
    competition: string | null;
    competition_id?: string | null;
    effective_from?: string | null;
  }[];
  contracts?: { status: string; starts_on: string | null; expires_on: string | null }[];
  permits?: {
    status: string;
    expires_on: string | null;
    effective_from?: string | null;
  }[];
  competitionName?: string | null;
  competitionId?: string | null;
  /** Fixture row resolved through fixt_fixtures (null = no row). */
  fixture?: {
    kickoff_at?: string | null;
    competition_id?: string | null;
    name?: string | null;
  } | null;
  rules?: {
    rule_key: string;
    rule_data: unknown;
    competition?: string | null;
    competition_id?: string | null;
  }[];
  /** Simulate a missing module table (Postgres 42P01). */
  missingTables?: string[];
}

/** Scripted SQL client keyed on the table each query reads. */
function dbWith(f: Fixture) {
  const missing = new Set(f.missingTables ?? []);
  const fail = (table: string) => {
    if (missing.has(table)) {
      const e = new Error(`relation "${table}" does not exist`) as Error & {
        code?: string;
      };
      e.code = "42P01";
      throw e;
    }
  };
  return {
    async query(text: string) {
      if (text.includes("FROM squad_players"))
        return { rows: f.player === null ? [] : [f.player ?? { status: "active" }] };
      if (text.includes("FROM squad_availability"))
        return { rows: f.availability ?? [] };
      if (text.includes("FROM elig_suspension_matches")) {
        fail("elig_suspension_matches");
        return {
          rows: (f.suspensions ?? [])
            .filter((s) => (s.served ?? 0) > 0)
            .map((s) => ({
              suspension_id: s.id ?? "susp-1",
              served: s.served ?? 0,
            })),
        };
      }
      if (text.includes("FROM elig_suspensions")) {
        fail("elig_suspensions");
        return {
          rows: (f.suspensions ?? []).map((s, i) => ({
            id: s.id ?? `susp-${i + 1}`,
            competition: s.competition,
            competition_id: s.competition_id ?? null,
            reason: s.reason,
            matches_banned: s.matches_banned ?? 1,
            starts_on: s.starts_on ?? null,
            ends_on: s.ends_on ?? null,
          })),
        };
      }
      if (text.includes("FROM injury_injuries")) {
        fail("injury_injuries");
        return { rows: f.injuries ?? [] };
      }
      if (text.includes("FROM ctr_registrations")) {
        fail("ctr_registrations");
        return { rows: f.registrations ?? [] };
      }
      if (text.includes("FROM ctr_contracts")) {
        fail("ctr_contracts");
        return { rows: f.contracts ?? [] };
      }
      if (text.includes("FROM ctr_work_permits")) {
        fail("ctr_work_permits");
        return { rows: f.permits ?? [] };
      }
      if (text.includes("FROM comp_competition_rules")) {
        fail("comp_competition_rules");
        return { rows: f.rules ?? [] };
      }
      if (text.includes("FROM fixt_fixtures")) {
        fail("fixt_fixtures");
        if (f.fixture === null) return { rows: [] };
        return {
          rows: [
            f.fixture ?? {
              kickoff_at: null,
              competition_id: f.competitionId ?? null,
              name: f.competitionName ?? null,
            },
          ],
        };
      }
      if (text.includes("FROM fixt_competitions")) {
        fail("fixt_fixtures");
        return { rows: f.competitionName ? [{ name: f.competitionName }] : [] };
      }
      throw new Error(`unexpected query: ${text}`);
    },
  } as never;
}

const evaluate = (
  f: Fixture,
  context?: {
    competition?: string;
    competitionId?: string;
    fixtureId?: string;
    fixtureDate?: string;
  },
) =>
  new DbMatchdayEligibilityChecker(dbWith(f)).evaluate(
    "club",
    "player",
    context,
  );

describe("DbMatchdayEligibilityChecker", () => {
  it("passes a healthy active player with all sources readable", async () => {
    const r = await evaluate({});
    assert.equal(r.eligible, true);
    assert.deepEqual(r.blockers, []);
    assert.deepEqual(r.unchecked, []);
  });

  it("reports unchecked sources when module tables are missing", async () => {
    const r = await evaluate({
      missingTables: ["ctr_contracts", "ctr_work_permits"],
    });
    assert.ok(r.unchecked.includes("contract_and_work_permit"));
    // Missing entitlement data must never read as verified.
    assert.equal(r.eligible, true);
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

  it("a suspension in another competition does not block this fixture", async () => {
    // Name-scoped legacy row for a different competition.
    const other = await evaluate(
      {
        suspensions: [
          { competition: "Cup", reason: "red card" },
        ],
      },
      { competition: "League" },
    );
    assert.equal(other.eligible, true);

    // Same display name but a DIFFERENT competition_id: the id is
    // authoritative, so it must not match by name.
    const wrongId = await evaluate(
      {
        fixture: {
          kickoff_at: null,
          competition_id: "comp-league",
          name: "League",
        },
        suspensions: [
          {
            competition: "League",
            competition_id: "comp-cup",
            reason: "red card",
          },
        ],
      },
      { fixtureId: "fx-1" },
    );
    assert.equal(wrongId.eligible, true);

    // Matching competition_id does block.
    const rightId = await evaluate(
      {
        fixture: {
          kickoff_at: null,
          competition_id: "comp-league",
          name: "League",
        },
        suspensions: [
          {
            competition: "League",
            competition_id: "comp-league",
            reason: "red card",
          },
        ],
      },
      { fixtureId: "fx-1" },
    );
    assert.equal(rightId.eligible, false);
    assert.equal(rightId.blockers[0]?.code, "ACTIVE_SUSPENSION");
  });

  it("cross-competition suspensions block every fixture", async () => {
    for (const scope of ["all", "*", "club", "global"]) {
      const r = await evaluate(
        {
          suspensions: [
            { competition: scope, reason: "doping ban" },
          ],
        },
        { competition: "League" },
      );
      assert.equal(r.eligible, false, `scope ${scope} must block`);
    }
  });

  it("a fully served suspension no longer blocks", async () => {
    const r = await evaluate({
      suspensions: [
        {
          competition: "League",
          reason: "red card",
          matches_banned: 2,
          served: 2,
        },
      ],
    });
    assert.equal(r.eligible, true);
  });

  it("a suspension outside its effective window does not apply", async () => {
    const future = await evaluate(
      {
        suspensions: [
          {
            competition: "League",
            reason: "pending ban",
            starts_on: "2999-01-01",
          },
        ],
      },
      { competition: "League", fixtureDate: "2026-01-01" },
    );
    assert.equal(future.eligible, true);

    const past = await evaluate(
      {
        suspensions: [
          {
            competition: "League",
            reason: "expired ban",
            ends_on: "2020-01-01",
          },
        ],
      },
      { competition: "League", fixtureDate: "2026-01-01" },
    );
    assert.equal(past.eligible, true);
  });

  it("a registration id that differs never matches by name", async () => {
    const r = await evaluate(
      {
        fixture: {
          kickoff_at: null,
          competition_id: "comp-league",
          name: "League",
        },
        registrations: [
          {
            status: "registered",
            competition: "League",
            competition_id: "comp-other",
          },
        ],
      },
      { fixtureId: "fx-1" },
    );
    // The row belongs to a different competition, so it cannot
    // satisfy this fixture's registration requirement.
    assert.ok(
      !r.blockers.some((b) => b.code === "REGISTRATION_REJECTED") &&
        !r.warnings.some((w) => w.code === "REGISTRATION_PENDING"),
    );
  });

  it("a future-effective registration or permit is not yet applicable", async () => {
    const reg = await evaluate(
      {
        registrations: [
          {
            status: "rejected",
            competition: "League",
            effective_from: "2999-01-01",
          },
        ],
      },
      { competition: "League", fixtureDate: "2026-01-01" },
    );
    assert.ok(!reg.blockers.some((b) => b.code === "REGISTRATION_REJECTED"));

    const permit = await evaluate(
      {
        permits: [
          {
            status: "refused",
            expires_on: null,
            effective_from: "2999-01-01",
          },
        ],
      },
      { fixtureDate: "2026-01-01" },
    );
    assert.ok(!permit.blockers.some((b) => b.code === "WORK_PERMIT_INVALID"));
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

  it("a rejected competition registration blocks", async () => {
    const r = await evaluate(
      {
        registrations: [
          { status: "rejected", competition: "League" },
        ],
      },
      { competition: "League" },
    );
    assert.equal(r.eligible, false);
    assert.equal(r.blockers[0]?.code, "REGISTRATION_REJECTED");
  });

  it("a registered player passes; pending registration only warns", async () => {
    const ok = await evaluate(
      { registrations: [{ status: "registered", competition: "League" }] },
      { competition: "League" },
    );
    assert.equal(ok.eligible, true);

    const pending = await evaluate(
      { registrations: [{ status: "submitted", competition: "League" }] },
      { competition: "League" },
    );
    assert.equal(pending.eligible, true);
    assert.equal(pending.warnings[0]?.code, "REGISTRATION_PENDING");
  });

  it("competition rules make missing registration/contract/permit mandatory", async () => {
    const rules = [
      { rule_key: "requires.player_registration", rule_data: null, competition: "League" },
      { rule_key: "requires.player_contract", rule_data: null, competition: "League" },
      { rule_key: "requires.work_permit", rule_data: null, competition: "League" },
    ];
    const r = await evaluate({ rules }, { competition: "League" });
    const codes = r.blockers.map((b) => b.code);
    assert.ok(codes.includes("REGISTRATION_MISSING"));
    assert.ok(codes.includes("CONTRACT_REQUIRED"));
    assert.ok(codes.includes("WORK_PERMIT_REQUIRED"));
    assert.equal(r.eligible, false);
  });

  it("rule_data required:false waives a mandatory check", async () => {
    const rules = [
      {
        rule_key: "requires.player_contract",
        rule_data: { required: false },
        competition: "League",
      },
    ];
    const r = await evaluate({ rules }, { competition: "League" });
    assert.ok(!r.blockers.some((b) => b.code === "CONTRACT_REQUIRED"));
  });

  it("an expired contract warns but does not block without a rule", async () => {
    const r = await evaluate({
      contracts: [
        {
          status: "active",
          starts_on: "2020-01-01",
          expires_on: "2020-12-31",
        },
      ],
    });
    assert.equal(r.eligible, true);
    assert.ok(r.warnings.some((w) => w.code === "CONTRACT_LAPSED"));
  });

  it("a refused or expired work permit always blocks", async () => {
    const refused = await evaluate({
      permits: [{ status: "refused", expires_on: null }],
    });
    assert.equal(refused.eligible, false);
    assert.equal(refused.blockers[0]?.code, "WORK_PERMIT_INVALID");

    const expired = await evaluate({
      permits: [{ status: "granted", expires_on: "2020-01-01" }],
    });
    assert.equal(expired.eligible, false);
    assert.equal(expired.blockers[0]?.code, "WORK_PERMIT_INVALID");
  });

  it("a granted unexpired permit passes", async () => {
    const r = await evaluate({
      permits: [{ status: "granted", expires_on: "2999-01-01" }],
    });
    assert.ok(!r.blockers.some((b) => b.source === "contracts"));
  });

  it("verified and canFinalize distinguish incomplete verification", async () => {
    const incomplete = await evaluate({
      missingTables: ["ctr_contracts"],
    });
    assert.equal(incomplete.eligible, true);
    assert.equal(incomplete.verified, false);
    assert.equal(incomplete.canFinalize, false);

    const complete = await evaluate({});
    assert.equal(complete.verified, true);
    assert.equal(complete.canFinalize, true);
  });

  it("reports unchecked when a fixture's competition cannot be resolved", async () => {
    const r = await evaluate({ fixture: null }, { fixtureId: "fx-1" });
    assert.ok(r.unchecked.includes("fixture"));
    assert.equal(r.verified, false);
    assert.equal(r.canFinalize, false);
  });

  it("evaluates contract validity against the fixture date, not today", async () => {
    const r = await evaluate(
      {
        fixture: {
          kickoff_at: "2020-06-01T15:00:00.000Z",
          competition_id: null,
          name: null,
        },
        contracts: [
          {
            status: "active",
            starts_on: "2019-01-01",
            expires_on: "2020-12-31",
          },
        ],
      },
      { fixtureId: "fx-1" },
    );
    assert.equal(r.fixtureDate, "2020-06-01");
    // The contract covers kickoff even though it has long expired
    // relative to today, so it must not raise CONTRACT_LAPSED.
    assert.ok(!r.warnings.some((w) => w.code === "CONTRACT_LAPSED"));
    assert.equal(r.eligible, true);
  });
});
