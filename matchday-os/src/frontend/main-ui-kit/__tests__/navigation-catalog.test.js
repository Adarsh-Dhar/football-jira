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
import { toActionRows, ACTION_SOURCES, jiraKeyOf } from "../components/navigation/my-actions-utils";

const ALL = [...AREAS, ADMIN_AREA];
const targets = ALL.flatMap((area) => area.sections.flatMap(sectionTargets));

describe("navigation catalogue", () => {
  it("exposes only Matches and Action Queue as operational destinations", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["matches", "action-queue"]);
  });

  it("keeps Configuration as the single admin-only destination", () => {
    expect(ADMIN_AREA.id).toBe("configuration");
    expect(visibleSections(ADMIN_AREA, ["staff", "coach"])).toEqual([]);
    expect(visibleSections(ADMIN_AREA, ["admin"]).map((s) => s.id)).toEqual(["settings"]);
  });

  it("lands every operational role on Matches", () => {
    expect(defaultLanding(["admin"])).toBe("matches");
    expect(defaultLanding(["staff"])).toBe("matches");
    expect(defaultLanding(["coach"])).toBe("matches");
    expect(defaultLanding(["medical"])).toBe("matches");
    expect(defaultLanding(["finance"])).toBe("matches");
    expect(defaultLanding(["viewer"])).toBe("matches");
  });

  it("does not expose specialist club-management areas", () => {
    const areaIds = ALL.map((a) => a.id);
    for (const hidden of ["home", "squad", "matchday", "training", "recruitment", "admin"]) {
      expect(areaIds, hidden).not.toContain(hidden);
    }
    // No specialist page is reachable through normal navigation.
    const pageIds = targets.filter((t) => t.kind === "page").map((t) => t.pageId);
    for (const hidden of [
      "squad", "medical", "training", "performance", "tactical", "matchweek",
      "recruitment", "contracts", "eligibility", "player-relations",
      "club-operations", "people-academy", "finance", "governance",
      "media", "intelligence", "administration", "management",
    ]) {
      expect(pageIds, hidden).not.toContain(hidden);
    }
    // The Advanced Data Explorer is gone from Configuration too.
    const panels = targets.filter((t) => t.kind === "panel").map((t) => t.panel);
    expect(panels).not.toContain("explorer");
    expect(panels).toEqual(["settings"]);
  });

  it("renders the fixture centre and action queue for matchweek roles", () => {
    const kinds = targets.map((t) => t.kind);
    expect(kinds).toContain("fixture-centre");
    expect(kinds).toContain("actions");
    expect(visibleAreas(["viewer"])).toEqual([]);
    expect(visibleAreas(["coach"]).map((a) => a.id)).toEqual(["matches", "action-queue"]);
  });
});

describe("action queue sources", () => {
  it("only covers matchday work", () => {
    expect(ACTION_SOURCES.map((s) => s.id)).toEqual([
      "matchweek-tasks",
      "checklist",
      "change-action-plans",
    ]);
    for (const source of ACTION_SOURCES) {
      expect(source.path, source.id).toMatch(/^\/modules\//);
    }
    const plans = ACTION_SOURCES.find((s) => s.id === "change-action-plans");
    expect(plans.path).toContain("sourceModule=fixture-matchweek-manager");
  });

  it("drops closed items, flags overdue and keeps original status", () => {
    const rows = toActionRows(ACTION_SOURCES[0], [
      { id: "a", title: "Late", status: "open", dueAt: "2000-01-01" },
      { id: "b", title: "Done", status: "done", dueAt: "2000-01-01" },
    ], Date.parse("2026-12-18"));
    expect(rows).toHaveLength(1);
    expect(rows[0].overdue).toBe(true);
    expect(rows[0].status).toBe("open");
  });

  it("surfaces jiraIssueKey from fixture change action plans", () => {
    expect(jiraKeyOf({ jiraIssueKey: "MD-42" })).toBe("MD-42");
    expect(jiraKeyOf({ jiraIssueKey: "not a key" })).toBe("");
    const [row] = toActionRows(ACTION_SOURCES[2], [
      { id: "p1", title: "Reconfirm travel", status: "open", dueOn: "2026-12-20", jiraIssueKey: "MD-42" },
    ]);
    expect(row.jiraKey).toBe("MD-42");
  });
});

describe("navigation integrity", () => {
  it("every go-target in actions resolves to a real section", () => {
    const exists = ([areaId, sectionId]) => ALL.find((a) => a.id === areaId)?.sections.some((x) => x.id === sectionId);
    for (const src of ACTION_SOURCES) expect(exists(src.go), src.id).toBe(true);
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
