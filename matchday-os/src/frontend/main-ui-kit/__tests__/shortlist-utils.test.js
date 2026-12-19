import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  MAX_COMPARE,
  addablePlayers,
  canCompare,
  comparisonRows,
  playerOptions,
  pruneSelection,
  ratingText,
  recommendationTally,
  toggleSelection,
} from "../components/recruitment/shortlist-utils";

const read = (rel) => fs.readFileSync(path.resolve(__dirname, "..", rel), "utf8");

describe("shortlist membership helpers", () => {
  const targets = [
    { id: "b", title: "Bea", position: "RW", currentClub: "Ajax" },
    { id: "a", title: "Al", position: "CM" },
    { id: "c", title: "Cy" },
  ];

  it("offers only players not already on the shortlist, sorted by name", () => {
    const out = addablePlayers(targets, [{ targetId: "b" }]);
    expect(out.map((t) => t.id)).toEqual(["a", "c"]);
  });

  it("builds readable select options", () => {
    expect(playerOptions([targets[0]])).toEqual([{ label: "Bea · RW · Ajax", value: "b" }]);
  });

  it("toggles selection and caps it at the maximum", () => {
    expect(toggleSelection(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleSelection(["a", "b"], "a")).toEqual(["b"]);
    const full = Array.from({ length: MAX_COMPARE }, (_, i) => `p${i}`);
    expect(toggleSelection(full, "extra")).toEqual(full);
  });

  it("prunes selected ids that are no longer members and gates comparing on 2-6", () => {
    expect(pruneSelection(["a", "gone"], [{ targetId: "a" }])).toEqual(["a"]);
    expect(canCompare(["a"])).toBe(false);
    expect(canCompare(["a", "b"])).toBe(true);
  });
});

describe("comparison display helpers", () => {
  const data = {
    leaders: { passing: ["a"], firstTouch: ["a", "b"] },
    players: [
      {
        targetId: "a",
        overallAverage: 7.5,
        recommendations: { recommend: 2, monitor: 0, do_not_recommend: 1 },
        ratings: { passing: { average: 8, count: 2, spread: 4 }, firstTouch: { average: 7, count: 1, spread: null } },
      },
      {
        targetId: "b",
        overallAverage: null,
        recommendations: { recommend: 0, monitor: 0, do_not_recommend: 0 },
        ratings: { firstTouch: { average: 7, count: 1, spread: null } },
      },
    ],
  };

  it("formats a rating with its report count, or a dash when unrated", () => {
    expect(ratingText({ average: 7.5, count: 2 })).toBe("7.5 (2)");
    expect(ratingText({ average: null, count: 0 })).toBe("—");
    expect(ratingText(undefined)).toBe("—");
  });

  it("marks leaders and wide disagreements per cell", () => {
    const rows = comparisonRows(data);
    const passing = rows.find((r) => r.key === "passing");
    expect(passing.cells[0]).toMatchObject({ text: "8 (2)", leader: true, wide: true });
    expect(passing.cells[1]).toMatchObject({ text: "—", leader: false });
    const touch = rows.find((r) => r.key === "firstTouch");
    expect(touch.cells.map((c) => c.leader)).toEqual([true, true]);
    const overall = rows.at(-1);
    expect(overall.cells.map((c) => c.text)).toEqual(["7.5", "—"]);
  });

  it("summarises recommendations, including no reports", () => {
    expect(recommendationTally(data.players[0])).toBe("2 recommend · 1 do not recommend");
    expect(recommendationTally(data.players[1])).toBe("No submitted reports");
  });
});

describe("Phase 7 Shortlists wiring", () => {
  it("renders the dedicated workspace instead of the generic resource page", () => {
    const page = read("pages/ShortlistsPage.jsx");
    expect(page).toContain("ShortlistsWorkspace");
    expect(page).not.toContain("DepartmentPage");
  });

  it("uses the membership and compare endpoints and the position filter", () => {
    const src = read("components/recruitment/ShortlistsWorkspace.jsx");
    expect(src).toContain("/targets");
    expect(src).toContain("/compare?targetIds=");
    expect(src).toContain('method: "DELETE"');
    expect(src).toContain("shortlist-position-filter");
  });
});
