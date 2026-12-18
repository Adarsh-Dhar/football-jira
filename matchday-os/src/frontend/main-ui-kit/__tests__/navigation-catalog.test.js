import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { PAGES } from "../workflows/workflow-catalog";
import { PAGE_PERMISSIONS } from "../workflows/permissions";
import { WORKSPACE_MODULES } from "../feature-catalog";
import { canSeeRecordsTab } from "../workflows/permissions";
import {
  ADMIN_AREA,
  AREAS,
  defaultLanding,
  resolvePicks,
  sectionTargets,
  viewVisible,
  visibleAreas,
  visibleSections,
} from "../workflows/navigation-catalog";
import { matches, searchClub, SEARCH_SOURCES } from "../components/navigation/global-search";
import { toActionRows, ACTION_SOURCES } from "../components/navigation/my-actions-utils";

const ALL = [...AREAS, ADMIN_AREA];
const targets = ALL.flatMap((area) => area.sections.flatMap(sectionTargets));

describe("navigation catalogue", () => {
  it("has exactly five manager destinations", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["home", "squad", "matchday", "training", "recruitment"]);
  });

  it("keeps back-office pages out of manager destinations", () => {
    const managerPages = AREAS.flatMap((a) => a.sections.flatMap(sectionTargets)).filter((t) => t.kind === "page").map((t) => t.pageId);
    for (const hidden of ["management", "finance", "governance", "media", "administration", "intelligence", "club-operations", "people-academy"]) {
      expect(managerPages, hidden).not.toContain(hidden);
    }
  });

  it("restricts Admin sections to the right roles", () => {
    const ids = (roles) => visibleSections(ADMIN_AREA, roles).map((s) => s.id);
    expect(ids(["staff", "coach"])).toEqual([]);
    expect(ids(["finance"])).toEqual(["finance"]);
    expect(ids(["admin"])).toContain("explorer");
    expect(ids(["finance"])).not.toContain("explorer");
  });

  it("shows the generic records tab to administrators only", () => {
    expect(canSeeRecordsTab(["admin"])).toBe(true);
    expect(canSeeRecordsTab(["staff", "coach"])).toBe(false);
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
    const known = Object.keys(PAGE_PERMISSIONS);
    for (const area of ALL) for (const s of area.sections) {
      const gates = s.access ? (Array.isArray(s.access) ? s.access : [s.access]) : [];
      for (const gate of gates) expect(known).toContain(gate);
      for (const v of s.views || []) {
        if (v.access) expect(known).toContain(v.access);
      }
    }
  });

  it("hides gated sections from viewers", () => {
    const sections = visibleAreas(["viewer"]).flatMap((a) => visibleSections(a, ["viewer"]));
    expect(sections.map((s) => s.id)).not.toContain("squad");
  });

  it("lands roles on a sensible area", () => {
    expect(defaultLanding(["coach"])).toBe("matchday");
    expect(defaultLanding(["medical"])).toBe("squad");
    expect(defaultLanding(["admin"])).toBe("home");
  });

  it("gives managers one view per destination and keeps specialist queues role-scoped", () => {
    const viewsOf = (areaId, sectionId, roles) => {
      const section = AREAS.find((a) => a.id === areaId).sections.find((s) => s.id === sectionId);
      return sectionTargets(section).filter((v) => viewVisible(v, roles)).map((v) => v.id || v.pageId);
    };
    // Ordinary managers see exactly one squad view.
    expect(viewsOf("squad", "squad", ["staff", "coach"])).toEqual(["profiles"]);
    // Specialist roles keep their own queue; admins keep everything.
    expect(viewsOf("squad", "squad", ["medical"])).toEqual(["medical"]);
    expect(viewsOf("squad", "squad", ["finance"])).toEqual(["contracts"]);
    expect(viewsOf("squad", "squad", ["admin"])).toContain("welfare");
    // Matchday: managers get only the Fixture Centre; admins also get
    // the standalone workspace pages.
    expect(viewsOf("matchday", "match-centre", ["coach"])).toEqual(["fixture-centre"]);
    expect(viewsOf("matchday", "match-centre", ["admin"])).toContain("matchweek");
    // Recruitment is a single page section (no sibling views at all).
    const recruitment = AREAS.find((a) => a.id === "recruitment").sections[0];
    expect(sectionTargets(recruitment)).toHaveLength(1);
    expect(recruitment.pageId).toBe("recruitment");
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

describe("navigation integrity", () => {
  it("every go-target in actions and search resolves to a real section", () => {
    const exists = ([areaId, sectionId]) => ALL.find((a) => a.id === areaId)?.sections.some((x) => x.id === sectionId);
    for (const src of ACTION_SOURCES) expect(exists(src.go), src.id).toBe(true);
    for (const src of SEARCH_SOURCES) expect(exists(src.go), src.id).toBe(true);
  });

  it("has no dangling relative imports in the UI source tree", () => {
    const root = path.resolve(__dirname, "..");
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { if (entry.name !== "__tests__") walk(full); }
        else if (/\.(js|jsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(root);
    const bad = [];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      for (const match of text.matchAll(/from\s+["'](\.{1,2}\/[^"']+)["']/g)) {
        const base = path.resolve(path.dirname(file), match[1]);
        const ok = [base, `${base}.js`, `${base}.jsx`, path.join(base, "index.js"), path.join(base, "index.jsx")].some((p) => fs.existsSync(p) && fs.statSync(p).isFile());
        if (!ok) bad.push(`${path.relative(root, file)} -> ${match[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
