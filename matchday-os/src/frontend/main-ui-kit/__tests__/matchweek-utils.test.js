import { describe, expect, it } from "vitest";
import {
  approvalRelevant,
  isMatchdaySquadMember,
} from "../components/matchweek/matchweek-utils";

const FIXTURE = "11111111-1111-1111-1111-111111111111";
const MATCHWEEK = "22222222-2222-2222-2222-222222222222";

describe("approvalRelevant", () => {
  it("matches a bare fixture id in sourceRef", () => {
    expect(
      approvalRelevant({ sourceRef: FIXTURE }, FIXTURE, MATCHWEEK),
    ).toBe(true);
  });

  it("matches the uuid tail of an '<entity>:<uuid>' sourceRef", () => {
    expect(
      approvalRelevant(
        { sourceRef: `matchday_squad:${FIXTURE}` },
        FIXTURE,
        MATCHWEEK,
      ),
    ).toBe(true);
  });

  it("matches fixture/matchweek ids inside the payload", () => {
    expect(
      approvalRelevant(
        { payload: { fixture_id: FIXTURE } },
        FIXTURE,
        MATCHWEEK,
      ),
    ).toBe(true);
    expect(
      approvalRelevant(
        { payload: { matchweekId: MATCHWEEK } },
        FIXTURE,
        MATCHWEEK,
      ),
    ).toBe(true);
  });

  it("rejects approvals for other fixtures and missing ids", () => {
    expect(
      approvalRelevant(
        { sourceRef: "33333333-3333-3333-3333-333333333333" },
        FIXTURE,
        MATCHWEEK,
      ),
    ).toBe(false);
    expect(approvalRelevant({ sourceRef: FIXTURE }, "", "")).toBe(false);
    expect(approvalRelevant({}, FIXTURE, MATCHWEEK)).toBe(false);
  });
});

describe("isMatchdaySquadMember", () => {
  it("counts starters and substitutes", () => {
    expect(isMatchdaySquadMember({ classification: "starter" })).toBe(true);
    expect(isMatchdaySquadMember({ classification: "substitute" })).toBe(true);
  });

  it("excludes reserves and excluded players", () => {
    expect(isMatchdaySquadMember({ classification: "reserve" })).toBe(false);
    expect(isMatchdaySquadMember({ classification: "excluded" })).toBe(false);
  });

  it("falls back to legacy status/role for pre-migration rows", () => {
    expect(isMatchdaySquadMember({ status: "bench" })).toBe(false);
    expect(isMatchdaySquadMember({ status: "excluded" })).toBe(false);
    expect(isMatchdaySquadMember({ status: "selected", role: "GK" })).toBe(true);
    expect(isMatchdaySquadMember({ status: "selected" })).toBe(true);
  });
});
