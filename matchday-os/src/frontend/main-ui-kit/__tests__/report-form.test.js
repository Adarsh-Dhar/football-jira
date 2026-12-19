import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getFormDefinition } from "../workflows/form-definitions";

const read = (rel) => fs.readFileSync(path.resolve(__dirname, "..", rel), "utf8");

describe("scouting report evaluation form", () => {
  const def = getFormDefinition("scouting-report-evaluation");
  const byName = Object.fromEntries(def.fields.map((f) => [f.name, f]));

  it("groups fields under five section headings", () => {
    const sections = def.fields.filter((f) => f.type === "section");
    expect(sections.map((s) => s.label)).toEqual([
      "Player and assignment",
      "Technical assessment",
      "Other assessment categories",
      "Scout observations",
      "Recommendation",
    ]);
  });

  it("offers 1-10 pick lists for all nine ratings", () => {
    for (const key of [
      "firstTouch", "passing", "dribbling", "finishing",
      "tacticalUnderstanding", "physical", "mental",
      "positionalSuitability", "potential",
    ]) {
      expect(byName[key].type, key).toBe("select");
      expect(byName[key].options.map((o) => o.value)).toEqual(
        Array.from({ length: 10 }, (_, i) => String(i + 1)),
      );
    }
  });

  it("restricts recommendation to the three allowed values", () => {
    expect(byName.recommendation.type).toBe("select");
    expect(byName.recommendation.options.map((o) => o.value)).toEqual([
      "recommend", "monitor", "do_not_recommend",
    ]);
  });

  it("sends numeric ratings and the recommendation enum", () => {
    const body = def.build({
      title: " Report ", firstTouch: "8", passing: "", recommendation: "monitor",
      confidence: "high",
    });
    expect(body.title).toBe("Report");
    expect(body.firstTouch).toBe(8);
    expect(body.passing).toBeUndefined();
    expect(body.recommendation).toBe("monitor");
    expect(Object.keys(body)).not.toContain("sectionPlayer");
  });
});

describe("scout account linking UI", () => {
  it("is mounted in the admin-only Configuration settings panel", () => {
    expect(read("jira-global-page.jsx")).toContain("<ScoutAccountsPanel />");
  });

  it("calls the members and link endpoints", () => {
    const src = read("components/recruitment/ScoutAccountsPanel.jsx");
    expect(src).toContain("/scouts/members");
    expect(src).toContain("/scouts/link");
  });

  it("warns an unlinked scout on the Assignments screen", () => {
    const src = read("components/recruitment/AssignmentsWorkspace.jsx");
    expect(src).toContain("/scouts/me");
    expect(src).toContain("not linked to a staff record");
  });
});

describe("removed Jira department-mapping UI", () => {
  it("no longer ships the old department mapping components", () => {
    expect(fs.existsSync(path.resolve(__dirname, "../components/navigation/JiraStaffMapSettings.jsx"))).toBe(false);
    expect(fs.existsSync(path.resolve(__dirname, "../components/navigation/JiraStaffInvites.jsx"))).toBe(false);
  });
});
