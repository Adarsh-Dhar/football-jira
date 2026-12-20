import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  ADMIN_AREA,
  AREAS,
  defaultLanding,
  sectionTargets,
  visibleAreas,
  visibleSections,
} from "../workflows/navigation-catalog";
import { getPage } from "../workflows/workflow-catalog";
import { rolesForPage } from "../workflows/permissions";

const ALL = [...AREAS, ADMIN_AREA];
const targets = ALL.flatMap((area) => area.sections.flatMap(sectionTargets));

describe("navigation catalogue (SCOUT DESK phase 3)", () => {
  it("exposes the operational destinations in order", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["dashboard", "players", "assignments", "reports", "shortlists", "videos"]);
  });

  it("completes the destinations with Configuration last", () => {
    expect([...AREAS, ADMIN_AREA].map((a) => a.title)).toEqual([
      "Dashboard", "Players", "Assignments", "Reports", "Shortlists", "Videos", "Configuration",
    ]);
  });

  it("has no matchday destinations or section kinds", () => {
    const ids = ALL.map((a) => a.id);
    for (const gone of ["matches", "action-queue"]) expect(ids, gone).not.toContain(gone);
    const kinds = targets.map((t) => t.kind);
    for (const gone of ["fixture-centre", "actions"]) expect(kinds, gone).not.toContain(gone);
  });

  it("keeps Configuration restricted to admin and head-scout sections", () => {
    expect(ADMIN_AREA.id).toBe("configuration");
    expect(visibleSections(ADMIN_AREA, ["staff", "coach"])).toEqual([]);
    expect(visibleSections(ADMIN_AREA, ["admin"]).map((s) => s.id)).toEqual([
      "settings",
      "evaluation-templates",
    ]);
    // Head scouts manage evaluation templates but not club setup.
    expect(visibleSections(ADMIN_AREA, ["head_scout"]).map((s) => s.id)).toEqual([
      "evaluation-templates",
    ]);
    expect(visibleSections(ADMIN_AREA, ["scout"])).toEqual([]);
  });

  it("lands every role on the Dashboard", () => {
    for (const role of ["admin", "staff", "coach", "medical", "finance", "viewer"]) {
      expect(defaultLanding([role]), role).toBe("dashboard");
    }
  });

  it("shows all operational destinations to admin and staff only", () => {
    const expected = ["dashboard", "players", "assignments", "reports", "shortlists", "videos"];
    expect(visibleAreas(["admin"]).map((a) => a.id)).toEqual(expected);
    expect(visibleAreas(["staff"]).map((a) => a.id)).toEqual(expected);
    expect(visibleAreas(["viewer"])).toEqual([]);
    expect(visibleAreas(["coach"])).toEqual([]);
  });

  it("renders only scouting pages through navigation", () => {
    const pageIds = targets.filter((t) => t.kind === "page").map((t) => t.pageId);
    expect(pageIds).toEqual(["scout-dashboard", "recruitment", "assignments", "reports", "shortlists", "videos"]);
    const panels = targets.filter((t) => t.kind === "panel").map((t) => t.panel);
    expect(panels).toEqual(["settings", "evaluationTemplates"]);
  });

  it("every navigation page id is registered, catalogued and gated", () => {
    const root = path.resolve(__dirname, "..");
    const registry = fs.readFileSync(path.join(root, "pages/page-registry.js"), "utf8");
    const pageIds = targets.filter((t) => t.kind === "page").map((t) => t.pageId);
    for (const id of pageIds) {
      expect(getPage(id), `catalog ${id}`).not.toBeNull();
      expect(rolesForPage(id), `permission ${id}`).toBeTruthy();
      expect(registry, `registry ${id}`).toMatch(new RegExp(`["']?${id}["']?:\\s`));
    }
  });

  it("reuses the existing recruitment resources for each destination", () => {
    const M = "recruitment-scouting-talent-identification";
    const resources = (id) => getPage(id).sections.map((s) => `${s.moduleId}/${s.resourceId}`);
    expect(resources("assignments")).toEqual([`${M}/scouting-assignments`]);
    expect(resources("reports")).toEqual([`${M}/scouting-reports`]);
    expect(resources("shortlists")).toEqual([`${M}/shortlists`]);
  });
});

describe("source tree integrity", () => {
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

  it("has no dangling relative imports in the UI source tree", () => {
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

  it("does not import the removed matchday components", () => {
    const banned = /(FixtureCentre|FixtureImpactReview|MyActions|AskMatchdayAI|my-actions-utils|fixture-readiness)["']/;
    const offenders = files.filter((f) => banned.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(root, f));
    expect(offenders).toEqual([]);
  });
});
