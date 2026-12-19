import assert from "node:assert/strict";
import { describe, it } from "node:test";

import router from "./rovo-routes.ts";

interface Layer {
  route?: {
    path: string;
    methods: Record<string, boolean>;
  };
}

describe("rovo scout intelligence routes", () => {
  it("exposes exactly the eight read-only endpoints on GET and POST", () => {
    const routes = (router as unknown as { stack: Layer[] }).stack
      .map((l) => l.route)
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    // Forge remote agent invocations arrive as POST even when the
    // action declares actionVerb GET, so every read endpoint must
    // accept both verbs.
    // GET and POST register as separate layers on the same path;
    // merge the verbs each path supports.
    const byPath = new Map<string, Set<string>>();
    for (const route of routes) {
      const verbs = byPath.get(route.path) ?? new Set<string>();
      for (const [method, enabled] of Object.entries(route.methods)) {
        if (enabled) verbs.add(method);
      }
      byPath.set(route.path, verbs);
    }
    assert.deepEqual([...byPath.keys()].sort(), [
      "/rovo/assignments",
      "/rovo/compare-players",
      "/rovo/pipeline-summary",
      "/rovo/player-profile",
      "/rovo/positional-analysis",
      "/rovo/scouting-reports",
      "/rovo/scouting-shortlist",
      "/rovo/scouting-targets",
    ]);
    for (const [path, verbs] of byPath) {
      assert.ok(verbs.has("get"), `${path} missing GET`);
      assert.ok(verbs.has("post"), `${path} missing POST`);
      for (const method of ["put", "patch", "delete"]) {
        assert.equal(verbs.has(method), false, `${path} ${method}`);
      }
    }
  });
});
