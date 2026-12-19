import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { getFormDefinition } from "../workflows/form-definitions";
import { canPerform } from "../workflows/permissions";

const read = (rel) => fs.readFileSync(path.resolve(__dirname, "..", rel), "utf8");

describe("Add player form", () => {
  const def = getFormDefinition("scouting-target-create");

  it("posts to the existing recruit targets resource", () => {
    expect(def.title).toBe("Add player");
    expect(def.endpoint).toEqual({
      module: "recruitment-scouting-talent-identification",
      resource: "targets",
    });
  });

  it("requires a name and trims optional fields", () => {
    const required = def.fields.filter((f) => f.required).map((f) => f.name ?? f.key ?? f.id);
    expect(required).toContain("title");
    expect(def.build({ title: "  A. Player ", position: " CM ", currentClub: "", providerRef: "" })).toEqual({
      title: "A. Player",
      position: "CM",
    });
  });
});

describe("Players workspace wiring", () => {
  it("pipeline renders a permission-gated Add player button using the form", () => {
    const src = read("components/recruitment/RecruitmentPipeline.jsx");
    expect(src).toContain("Add player");
    expect(src).toContain("PermissionGate");
    expect(src).toContain("scouting-target-create");
    expect(src).toContain("targets.reload()");
  });

  it("roles are threaded page -> workspace -> pipeline", () => {
    expect(read("pages/RecruitmentPage.jsx")).toContain("roles={props.roles}");
    expect(read("components/recruitment/RecruitmentWorkspace.jsx")).toContain("roles={roles}");
  });

  it("admin and staff may create players; the backend stays authoritative", () => {
    for (const role of ["admin", "staff"]) {
      expect(canPerform("recruitment-scouting-talent-identification/targets", "create", [role])).toBe(true);
    }
  });

  it("page is branded as Players, not Recruitment & Scouting", () => {
    const src = read("pages/RecruitmentPage.jsx");
    expect(src).toContain("<Heading as=\"h2\">Players</Heading>");
    expect(src).not.toMatch(/MATCHDAY/i);
  });
});
