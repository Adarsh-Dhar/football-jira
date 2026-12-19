import { describe, expect, it } from "vitest";

import {
  ageFromDob,
  buildHistory,
  distinctValues,
  filterPlayers,
  hasActiveFilters,
  profileDetails,
  safeProfileUrl,
} from "../components/recruitment/player-utils";

const players = [
  { id: "1", title: "Ana Silva", position: "CM", currentClub: "Santos FC", nationality: "Brazil", status: "discovered" },
  { id: "2", title: "Bruno Costa", position: "ST", currentClub: "santos fc", currentLeague: "Serie A", status: "monitoring" },
  { id: "3", title: "Carla Ruiz", position: "CB", currentClub: "Porto", nationality: "Spain", status: "monitoring" },
];

describe("filterPlayers", () => {
  it("matches everything with empty criteria", () => {
    expect(filterPlayers(players)).toHaveLength(3);
    expect(hasActiveFilters({})).toBe(false);
  });

  it("searches name, nationality, club, league and position case-insensitively", () => {
    expect(filterPlayers(players, { search: "SILVA" }).map((p) => p.id)).toEqual(["1"]);
    expect(filterPlayers(players, { search: "spain" }).map((p) => p.id)).toEqual(["3"]);
    expect(filterPlayers(players, { search: "serie" }).map((p) => p.id)).toEqual(["2"]);
  });

  it("filters by position and by club ignoring case", () => {
    expect(filterPlayers(players, { position: "st" }).map((p) => p.id)).toEqual(["2"]);
    expect(filterPlayers(players, { club: "Santos FC" }).map((p) => p.id)).toEqual(["1", "2"]);
  });

  it("filters by effective stage and combines criteria", () => {
    const stageOf = (t) => (t.id === "3" ? "trial" : t.status);
    expect(filterPlayers(players, { stage: "trial" }, stageOf).map((p) => p.id)).toEqual(["3"]);
    expect(filterPlayers(players, { stage: "monitoring" }, stageOf).map((p) => p.id)).toEqual(["2"]);
    expect(filterPlayers(players, { club: "santos fc", stage: "monitoring" }, stageOf).map((p) => p.id)).toEqual(["2"]);
    expect(hasActiveFilters({ stage: "trial" })).toBe(true);
  });
});

describe("distinctValues", () => {
  it("returns sorted unique non-empty values, case-insensitively", () => {
    expect(distinctValues(players, "currentClub")).toEqual(["Porto", "Santos FC"]);
    expect(distinctValues([{}, { position: " " }], "position")).toEqual([]);
  });
});

describe("profile helpers", () => {
  it("computes age from date of birth", () => {
    const today = new Date("2026-12-19T00:00:00Z");
    expect(ageFromDob("2004-12-19", today)).toBe(22);
    expect(ageFromDob("2004-12-20", today)).toBe(21);
    expect(ageFromDob("", today)).toBeNull();
    expect(ageFromDob("garbage", today)).toBeNull();
  });

  it("lists only populated profile rows", () => {
    const rows = profileDetails(
      { dateOfBirth: "2004-03-09", preferredFoot: "left", heightCm: 181 },
      new Date("2026-12-19T00:00:00Z"),
    );
    expect(rows).toEqual([
      { label: "Date of birth", value: "2004-03-09 (22)" },
      { label: "Preferred foot", value: "Left" },
      { label: "Height", value: "181 cm" },
    ]);
    expect(profileDetails({})).toEqual([]);
  });

  it("only allows http(s) profile links", () => {
    expect(safeProfileUrl("https://example.com/p/1")).toBe("https://example.com/p/1");
    expect(safeProfileUrl("javascript:alert(1)")).toBe("");
    expect(safeProfileUrl("ftp://example.com")).toBe("");
    expect(safeProfileUrl(undefined)).toBe("");
  });
});

describe("buildHistory", () => {
  it("merges linked records newest first and withholds medical detail", () => {
    const history = buildHistory({
      assignments: [{ id: "a1", title: "Watch at Sat fixture", scoutName: "Sam", createdAt: "2026-12-01T10:00:00Z", dueOn: "2026-12-05", status: "assigned" }],
      reports: [{ id: "r1", title: "First look", summary: "Quick winger", createdAt: "2026-12-06T10:00:00Z", status: "submitted" }],
      trials: [{ id: "t1", title: "Trial week", startsOn: "2026-12-10", status: "planned" }],
      dueDiligence: [{ id: "d1", title: "Background check", createdAt: "2026-12-12T00:00:00Z", status: "open" }],
      medical: [{ id: "m1", title: "Knee scan results", notes: "secret", scheduledAt: "2026-12-15T09:00:00Z", status: "requested" }],
    });
    expect(history.map((h) => h.kind)).toEqual(["Medical request", "Due diligence", "Trial", "Report", "Assignment"]);
    const medical = history[0];
    expect(medical.title).toBe("Medical request");
    expect(JSON.stringify(medical)).not.toMatch(/secret|Knee/);
    expect(history[4].detail).toBe("Sam · due 2026-12-05");
  });

  it("handles no records", () => {
    expect(buildHistory()).toEqual([]);
  });
});
