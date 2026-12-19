import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasMatchdayOpsAccess } from "../../forge/rovo-routes.ts";

describe("Rovo matchday operations access", () => {
  const clubId = "11111111-1111-4111-8111-111111111111";

  it("allows wildcard and exact impact read grants", () => {
    for (const permissions of [
      ["*"],
      ["impact.*"],
      ["impact.action-plans.read"],
      ["squad.*", "impact.action-plans.read"],
    ]) {
      assert.ok(
        hasMatchdayOpsAccess({ clubId, permissions }),
        `expected ${permissions.join(",")} to grant access`,
      );
    }
  });

  it("denies missing clubs and unrelated permissions", () => {
    assert.ok(!hasMatchdayOpsAccess(null));
    assert.ok(!hasMatchdayOpsAccess({ permissions: ["*"] }));
    assert.ok(
      !hasMatchdayOpsAccess({
        clubId,
        permissions: ["impact.action-plans.manage", "fixt.*"],
      }),
    );
    assert.ok(!hasMatchdayOpsAccess({ clubId, permissions: [] }));
  });
});
