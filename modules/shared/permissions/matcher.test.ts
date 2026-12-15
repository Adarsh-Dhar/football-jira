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

  it("staff bundle contains no restricted reads at all", () => {
    for (const p of DEFAULT_ROLE_PERMISSIONS.staff) {
      assert.ok(!p.includes("restricted"), p);
    }
  });
});
