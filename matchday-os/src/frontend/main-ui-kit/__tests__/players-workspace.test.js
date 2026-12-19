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

describe("Add / edit player profile forms", () => {
  const create = getFormDefinition("scouting-target-create");
  const edit = getFormDefinition("scouting-target-edit");

  it("collects the Phase 4 profile fields", () => {
    const names = create.fields.map((f) => f.name);
    for (const n of ["title", "position", "currentClub", "currentLeague", "dateOfBirth", "nationality", "preferredFoot", "heightCm", "profileUrl", "providerRef"]) {
      expect(names).toContain(n);
    }
    expect(edit.fields).toBe(create.fields);
    expect(edit.endpoint).toEqual(create.endpoint);
  });

  it("builds the extended payload with typed values", () => {
    expect(
      create.build({
        title: " A. Player ", position: "CM", currentClub: "", currentLeague: " Serie A ",
        dateOfBirth: "2004-03-09", nationality: "Brazil", preferredFoot: "left",
        heightCm: "181", profileUrl: " https://example.com/p/1 ", providerRef: "",
      }),
    ).toEqual({
      title: "A. Player", position: "CM", currentLeague: "Serie A", dateOfBirth: "2004-03-09",
      nationality: "Brazil", preferredFoot: "left", heightCm: 181, profileUrl: "https://example.com/p/1",
    });
  });

  it("rejects an out-of-range height and non-http URLs before sending", () => {
    expect(() => create.build({ title: "A", heightCm: "50" })).toThrow(/Height/);
    expect(() => create.build({ title: "A", heightCm: "180.5" })).toThrow(/Height/);
    expect(() => create.build({ title: "A", profileUrl: "javascript:alert(1)" })).toThrow(/http/);
  });
});

describe("Phase 4 Players wiring", () => {
  it("pipeline has search plus position, club and stage filters", () => {
    const src = read("components/recruitment/RecruitmentPipeline.jsx");
    for (const id of ["recruitment-search", "recruitment-position-filter", "recruitment-club-filter", "recruitment-stage-filter"]) {
      expect(src).toContain(id);
    }
    expect(src).toContain("filterPlayers");
  });

  it("profile gates edits and stage moves, and shows history", () => {
    const src = read("components/recruitment/CandidateProfile.jsx");
    expect(src).toContain('action="update"');
    expect(src).toContain("scouting-target-edit");
    expect(src).toContain("Scouting history");
    expect(read("components/recruitment/RecruitmentWorkspace.jsx")).toMatch(/CandidateProfile[\s\S]*roles=\{roles\}/);
  });

  it("admin and staff may update players; others may not", () => {
    const key = "recruitment-scouting-talent-identification/targets";
    expect(canPerform(key, "update", ["staff"])).toBe(true);
    expect(canPerform(key, "update", ["admin"])).toBe(true);
    expect(canPerform(key, "update", ["coach"])).toBe(false);
    expect(canPerform(key, "create", ["viewer"])).toBe(false);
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
