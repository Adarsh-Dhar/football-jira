import { describe, expect, it } from "vitest";

import { PAGES } from "../workflows/workflow-catalog";
import { PAGE_PERMISSIONS } from "../workflows/permissions";
import { WORKSPACE_MODULES } from "../feature-catalog";
import {
  AREAS,
  defaultLanding,
  resolvePicks,
  sectionTargets,
  visibleAreas,
  visibleSections,
} from "../workflows/navigation-catalog";
import { matches, searchClub, SEARCH_SOURCES } from "../components/navigation/global-search";
import { toActionRows, ACTION_SOURCES } from "../components/navigation/my-actions-utils";

const targets = AREAS.flatMap((area) => area.sections.flatMap(sectionTargets));

describe("navigation catalogue", () => {
  it("has exactly six primary destinations", () => {
    expect(AREAS.map((a) => a.id)).toEqual([
      "overview", "first-team", "players", "recruitment", "club-operations", "club-office",
    ]);
  });

  it("keeps all 18 previous pages reachable", () => {
    const reachable = new Set(targets.filter((t) => t.kind === "page").map((t) => t.pageId));
    for (const page of PAGES) expect(reachable.has(page.id), page.id).toBe(true);
  });

  it("makes every module reachable via a page or a records section", () => {
    const viaPages = new Set(
      targets.filter((t) => t.kind === "page").flatMap((t) => PAGES.find((p) => p.id === t.pageId).modules),
    );
    const viaPicks = new Set(
      targets.filter((t) => t.kind === "records").flatMap((t) => resolvePicks(t.picks).map((s) => s.moduleId)),
    );
    // Remaining modules are covered by the Advanced Data Explorer.
    const missing = WORKSPACE_MODULES.map((m) => m.id).filter((id) => !viaPages.has(id) && !viaPicks.has(id));
    expect(missing).toEqual([]);
  });

  it("resolves every pick to at least one resource", () => {
    for (const t of targets.filter((x) => x.kind === "records")) {
      expect(resolvePicks(t.picks).length, t.title || t.id).toBeGreaterThan(0);
    }
  });

  it("uses only known access gates", () => {
    for (const area of AREAS) for (const s of area.sections) {
      if (s.access) expect(Object.keys(PAGE_PERMISSIONS)).toContain(s.access);
    }
  });

  it("hides gated sections from viewers", () => {
    const sections = visibleAreas(["viewer"]).flatMap((a) => visibleSections(a, ["viewer"]));
    expect(sections.map((s) => s.id)).not.toContain("finance");
    expect(sections.map((s) => s.id)).not.toContain("governance");
  });

  it("lands roles on a sensible area", () => {
    expect(defaultLanding(["coach"])).toBe("first-team");
    expect(defaultLanding(["medical"])).toBe("players");
    expect(defaultLanding(["admin"])).toBe("overview");
  });
});

describe("global search", () => {
  it("only queries sources the role may see and survives failures", async () => {
    const calls = [];
    const request = async (path) => {
      calls.push(path);
      if (path.includes("/players")) return { items: [{ id: "1", fullName: "Ada Striker", position: "ST" }] };
      throw new Error("403");
    };
    const groups = await searchClub("ada", ["coach"], { request });
    expect(groups).toHaveLength(1);
    expect(groups[0].source.id).toBe("players");
    expect(calls.some((c) => c.includes("staff-management"))).toBe(false);
  });

  it("filters locally when the backend ignores the search parameter", () => {
    const source = SEARCH_SOURCES[0];
    expect(matches({ fullName: "Ada Striker" }, source, "ada")).toBe(true);
    expect(matches({ fullName: "Bob Keeper" }, source, "ada")).toBe(false);
  });
});

describe("my actions", () => {
  it("drops closed items, flags overdue and keeps original status", () => {
    const rows = toActionRows(ACTION_SOURCES[0], [
      { id: "a", title: "Late", status: "open", dueOn: "2000-01-01" },
      { id: "b", title: "Done", status: "done", dueOn: "2000-01-01" },
    ], Date.parse("2026-12-18"));
    expect(rows).toHaveLength(1);
    expect(rows[0].overdue).toBe(true);
    expect(rows[0].status).toBe("open");
  });

  it("restricts approval sources to pending items", () => {
    const src = ACTION_SOURCES.find((s) => s.only === "pending");
    expect(toActionRows(src, [{ id: "1", title: "x", status: "approved" }, { id: "2", title: "y", status: "pending" }])).toHaveLength(1);
  });
});
