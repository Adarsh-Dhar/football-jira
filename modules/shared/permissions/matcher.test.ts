import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canDelegatePermissions,
  hasAllPermissions,
  hasPermission,
  permissionMatches,
} from "./matcher.ts";
import {
  DEFAULT_ROLE_PERMISSIONS,
  permissionsForRoles,
} from "./roles.ts";
import {
  filterConfidentialFields,
  registerSensitiveFields,
} from "./field-policy.ts";
import {
  PERMISSION_ACTIONS,
  restrictedFieldPermission,
} from "./actions.ts";

describe("permission matcher", () => {
  it("matches exact permissions and dot-boundary wildcards", () => {
    assert.ok(hasPermission(["squad.players.read"], "squad.players.read"));
    assert.ok(hasPermission(["squad.*"], "squad.players.read"));
    assert.ok(hasPermission(["*"], "anything.at.all"));
    assert.ok(!hasPermission(["squad*"], "squadball.x"));
    assert.ok(!hasPermission(["squad.players.read"], "squad.players.update"));
    assert.ok(!hasPermission([], "squad.players.read"));
    assert.ok(!hasPermission(null, "squad.players.read"));
  });

  it("matches middle-segment wildcards on dot boundaries", () => {
    // "<domain>.*.read" style grants used by the default role
    // bundles must reach exactly one intermediate segment.
    assert.ok(
      permissionMatches("injury.*.read", "injury.clearances.read"),
    );
    assert.ok(
      permissionMatches("fixture.*.read", "fixture.fixtures.read"),
    );
    assert.ok(
      permissionMatches("coaching.*.read", "coaching.sessions.read"),
    );
    assert.ok(
      permissionMatches("performance.*.read", "performance.load.read"),
    );
    // The wildcard is exactly one segment: deeper paths do not match.
    assert.ok(
      !permissionMatches("injury.*.read", "injury.a.b.read"),
    );
    // It does not leak into other actions or domains.
    assert.ok(!permissionMatches("injury.*.read", "injury.clearances.update"));
    assert.ok(!permissionMatches("injury.*.read", "medical.clearances.read"));
    // Trailing wildcards still consume multiple segments.
    assert.ok(permissionMatches("squad.*", "squad.players.availability.read"));
    assert.ok(!permissionMatches("squad.*", "squad"));
  });

  it("hasAllPermissions requires every grant", () => {
    assert.ok(
      hasAllPermissions(["a.b", "c.d"], ["a.b", "c.d"]),
    );
    assert.ok(!hasAllPermissions(["a.b"], ["a.b", "c.d"]));
  });

  it("never lets a domain wildcard unlock restricted classes", () => {
    // "medical.*" must not imply "medical.restricted.clinical.read".
    assert.ok(
      !permissionMatches("medical.*", "medical.restricted.clinical.read"),
    );
    assert.ok(
      !hasPermission(
        ["medical.*"],
        "medical.restricted.clinical.read",
      ),
    );
    // A grant that names the restricted segment still works.
    assert.ok(
      permissionMatches(
        "medical.restricted.*",
        "medical.restricted.clinical.read",
      ),
    );
    assert.ok(
      permissionMatches(
        "medical.restricted.clinical.read",
        "medical.restricted.clinical.read",
      ),
    );
    // The superuser wildcard still covers everything.
    assert.ok(
      permissionMatches("*", "medical.restricted.clinical.read"),
    );
    // Non-restricted permissions are unaffected.
    assert.ok(permissionMatches("medical.*", "medical.notes.read"));
  });

  it("canDelegatePermissions only allows grants the grantor holds", () => {
    assert.ok(canDelegatePermissions(["*"], ["anything.at.all"]));
    assert.ok(
      canDelegatePermissions(
        ["squad.*"],
        ["squad.players.read", "squad.availability.read"],
      ),
    );
    assert.ok(
      !canDelegatePermissions(
        ["squad.*"],
        ["squad.players.read", "finance.budgets.read"],
      ),
    );
    // Restricted classes are not delegable through domain wildcards.
    assert.ok(
      !canDelegatePermissions(
        ["medical.*"],
        ["medical.restricted.clinical.read"],
      ),
    );
    assert.ok(
      canDelegatePermissions(
        ["medical.restricted.clinical.read"],
        ["medical.restricted.clinical.read"],
      ),
    );
    assert.ok(canDelegatePermissions([], []));
    assert.ok(!canDelegatePermissions([], ["squad.players.read"]));
  });

  it("exposes the canonical action vocabulary", () => {
    for (const action of [
      "read",
      "view",
      "create",
      "update",
      "approve",
      "reject",
      "publish",
      "export",
      "delete",
      "archive",
    ]) {
      assert.ok(PERMISSION_ACTIONS.includes(action as never));
    }
    assert.equal(
      restrictedFieldPermission("medical", "clinical"),
      "medical.restricted.clinical.read",
    );
  });
});

describe("confidential field policy", () => {
  it("drops restricted fields without the class permission", () => {
    registerSensitiveFields("medical-test", [
      { field: "diagnosis", cls: "clinical" },
      { field: "caseNotes", cls: "welfare" },
    ]);
    const record = {
      id: "n1",
      diagnosis: "sprain",
      caseNotes: "private",
      summary: "ok",
    };
    const filtered = filterConfidentialFields(
      "medical-test",
      record,
      ["medical-test.read"],
    );
    assert.equal(filtered.id, "n1");
    assert.equal(filtered.summary, "ok");
    assert.equal("diagnosis" in filtered, false);
    assert.equal("caseNotes" in filtered, false);
  });

  it("keeps restricted fields when the class permission is granted", () => {
    const record = { diagnosis: "sprain" };
    const filtered = filterConfidentialFields("medical-test", record, [
      "medical-test.restricted.clinical.read",
    ]);
    assert.equal(filtered.diagnosis, "sprain");
  });

  it("filters nested records and arrays", () => {
    const record = {
      items: [{ diagnosis: "x", label: "y" }],
      nested: { diagnosis: "z", label: "w" },
    };
    const filtered = filterConfidentialFields("medical-test", record, []);
    assert.equal(filtered.items[0].diagnosis, undefined);
    assert.equal(filtered.items[0].label, "y");
    assert.equal(filtered.nested.diagnosis, undefined);
    assert.equal(filtered.nested.label, "w");
  });
});

describe("role permission bundles", () => {
  it("staff gets no confidential class reads", () => {
    const staff = permissionsForRoles(["staff"]);
    for (const cls of [
      "clinical",
      "welfare",
      "safeguarding",
      "financial",
      "employment",
      "personal",
    ]) {
      for (const domain of [
        "medical",
        "injury",
        "academy",
        "welfare",
        "hr",
        "finance",
        "fin",
        "contracts",
        "ctr",
        "discipline",
        "disc",
        "ethics",
        "ppr",
        "medp",
      ]) {
        const required = `${domain}.restricted.${cls}.read`;
        assert.ok(
          !hasPermission(staff, required),
          `staff must not hold ${required}`,
        );
      }
    }
    // ...but keeps ordinary operational reads.
    assert.ok(hasPermission(staff, "squad.players.read"));
    assert.ok(hasPermission(staff, "fixture.*"));
  });

  it("admin resolves to the superuser grant", () => {
    assert.deepEqual(permissionsForRoles(["admin"]), ["*"]);
    assert.ok(hasPermission(permissionsForRoles(["admin"]), "x.y.z"));
  });

  it("medical and finance hold their own restricted classes", () => {
    const medical = permissionsForRoles(["medical"]);
    assert.ok(
      hasPermission(medical, "medical.restricted.clinical.read"),
    );
    assert.ok(
      hasPermission(medical, "medp.restricted.clinical.read"),
    );
    const finance = permissionsForRoles(["finance"]);
    assert.ok(hasPermission(finance, "fin.restricted.financial.read"));
    assert.ok(
      hasPermission(finance, "ctr.restricted.employment.read"),
    );
    // ...and not other domains' confidential classes.
    assert.ok(
      !hasPermission(finance, "medical.restricted.clinical.read"),
    );
  });

  it("restricted write grants are separate from read grants", () => {
    const medical = permissionsForRoles(["medical"]);
    assert.ok(
      hasPermission(medical, "medical.restricted.clinical.update"),
    );
    assert.ok(
      hasPermission(medical, "injury.restricted.clinical.update"),
    );

    const finance = permissionsForRoles(["finance"]);
    assert.ok(
      hasPermission(finance, "fin.restricted.financial.update"),
    );
    // Finance reads employment terms but cannot rewrite them.
    assert.ok(
      hasPermission(finance, "ctr.restricted.employment.read"),
    );
    assert.ok(
      !hasPermission(finance, "ctr.restricted.employment.update"),
    );
    assert.ok(
      !hasPermission(finance, "hr.restricted.employment.update"),
    );

    // Roles without any restricted grant still cannot write
    // confidential fields, and domain wildcards never unlock them.
    for (const role of ["coach", "viewer", "staff", "media"] as const) {
      const perms = permissionsForRoles([role]);
      assert.ok(
        !hasPermission(perms, "medical.restricted.clinical.update"),
        `${role} must not write clinical fields`,
      );
    }
    assert.ok(
      !hasPermission(
        permissionsForRoles(["staff"]),
        "fin.restricted.financial.update",
      ),
    );
  });

  it("staff bundle contains no restricted reads beyond recruitment", () => {
    // Staff run scouting, so the recruitment confidential classes
    // (targets, scouting reports) are the deliberate exception to the
    // "no restricted reads" rule. Every other restricted grant must
    // still stay out of the staff bundle.
    const RECRUITMENT_EXCEPTION = new Set([
      "recruit.restricted.targets.read",
      "recruit.restricted.targets.manage",
      "recruit.restricted.scouting-reports.read",
      "recruit.restricted.scouting-reports.manage",
      "recruit.restricted.scouting-reports.submit",
    ]);
    for (const p of DEFAULT_ROLE_PERMISSIONS.staff) {
      if (RECRUITMENT_EXCEPTION.has(p)) continue;
      assert.ok(!p.includes("restricted"), p);
    }
    // And the exception is exactly the recruitment set - nothing
    // broader slipped in.
    const restricted = DEFAULT_ROLE_PERMISSIONS.staff.filter((p) =>
      p.includes("restricted"),
    );
    assert.deepEqual([...restricted].sort(), [...RECRUITMENT_EXCEPTION].sort());
  });

  it("staff can work the Changes approval flow; coach can only view", () => {
    const IMPACT_READS = [
      "impact.change-events.read",
      "impact.impact-assessments.read",
      "impact.affected-modules.read",
      "impact.action-plans.read",
    ];

    const staff = permissionsForRoles(["staff"]);
    for (const required of [...IMPACT_READS, "impact.action-plans.manage"]) {
      assert.ok(hasPermission(staff, required), `staff lacks ${required}`);
    }

    const coach = permissionsForRoles(["coach"]);
    for (const required of IMPACT_READS) {
      assert.ok(hasPermission(coach, required), `coach lacks ${required}`);
    }
    // Coaches review impact but must not approve operational
    // actions - the backend PATCH route requires .manage and
    // answers 403 without it.
    assert.ok(!hasPermission(coach, "impact.action-plans.manage"));

    // Roles outside the matchweek workflow hold none of the
    // impact permissions, so every impact route answers 403.
    for (const role of ["viewer", "media", "finance"] as const) {
      const perms = permissionsForRoles([role]);
      for (const required of [
        ...IMPACT_READS,
        "impact.action-plans.manage",
      ]) {
        assert.ok(
          !hasPermission(perms, required),
          `${role} must not hold ${required}`,
        );
      }
    }
  });

  it("staff can drive fixture changes; coach and viewer are read-only", () => {
    const staff = permissionsForRoles(["staff"]);
    for (const required of [
      "fixt.fixtures.read",
      "fixt.fixtures.manage",
      "fixt.matchweeks.read",
      "fixt.matchweek-tasks.read",
      "fixt.kickoff-changes.read",
      "fixt.kickoff-changes.manage",
    ]) {
      assert.ok(hasPermission(staff, required), `staff lacks ${required}`);
    }
    // Restricted matchday-squad grants stay behind their own
    // permission even for staff.
    assert.ok(
      !hasPermission(staff, "fixt.restricted.matchday-squads.read"),
    );

    const coach = permissionsForRoles(["coach"]);
    assert.ok(hasPermission(coach, "fixt.fixtures.read"));
    assert.ok(hasPermission(coach, "fixt.kickoff-changes.read"));
    assert.ok(!hasPermission(coach, "fixt.fixtures.manage"));
    assert.ok(!hasPermission(coach, "fixt.kickoff-changes.manage"));

    const viewer = permissionsForRoles(["viewer"]);
    assert.ok(hasPermission(viewer, "fixt.fixtures.read"));
    assert.ok(!hasPermission(viewer, "fixt.kickoff-changes.manage"));
  });

  it("every default role resolves its intended read permissions", () => {
    // The "<domain>.*.read" patterns must actually match through
    // the segment wildcard - a regression here silently strips
    // coach/viewer access.
    const coach = permissionsForRoles(["coach"]);
    for (const required of [
      "fixture.fixtures.read",
      "injury.injuries.read",
      "injury.clearances.read",
      "coaching.sessions.read",
      "performance.metrics.read",
      "squad.selections.matchday.read",
    ]) {
      assert.ok(hasPermission(coach, required), `coach lacks ${required}`);
    }
    // ...but the read-scoped patterns do not imply writes.
    // (fixture.*/coaching.*/tactical.* are full wildcards in the
    // coach bundle, so they legitimately cover updates.)
    assert.ok(!hasPermission(coach, "injury.injuries.update"));
    assert.ok(!hasPermission(coach, "performance.metrics.update"));

    const viewer = permissionsForRoles(["viewer"]);
    for (const required of [
      "fixture.fixtures.read",
      "injury.injuries.read",
      "coaching.sessions.read",
    ]) {
      assert.ok(hasPermission(viewer, required), `viewer lacks ${required}`);
    }
    assert.ok(!hasPermission(viewer, "fixture.fixtures.update"));
    assert.ok(!hasPermission(viewer, "squad.players.manage"));

    const staff = permissionsForRoles(["staff"]);
    for (const required of [
      "squad.players.read",
      "fixture.matchweeks.read",
      "injury.injuries.read",
      "medical.cases.read",
      "coaching.sessions.read",
      "tactical.formations.read",
      "performance.load.read",
      "shared.tasks.read",
    ]) {
      assert.ok(hasPermission(staff, required), `staff lacks ${required}`);
    }

    const media = permissionsForRoles(["media"]);
    assert.ok(hasPermission(media, "media.content.read"));
    assert.ok(hasPermission(media, "mktg.campaigns.read"));
    assert.ok(!hasPermission(media, "squad.players.update"));

    const finance = permissionsForRoles(["finance"]);
    assert.ok(hasPermission(finance, "fin.budgets.read"));
    assert.ok(hasPermission(finance, "ctr.contracts.read"));
    assert.ok(hasPermission(finance, "ctr.transfers.read"));

    const medical = permissionsForRoles(["medical"]);
    assert.ok(hasPermission(medical, "injury.injuries.read"));
    assert.ok(hasPermission(medical, "medical.cases.read"));
    assert.ok(hasPermission(medical, "squad.availability.read"));
  });
});
