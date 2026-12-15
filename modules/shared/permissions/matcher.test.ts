import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hasAllPermissions,
  hasPermission,
} from "./matcher.ts";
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
