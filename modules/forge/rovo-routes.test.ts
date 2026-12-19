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
  it("exposes exactly the six read-only GET endpoints", () => {
    const routes = (router as unknown as { stack: Layer[] }).stack
      .map((l) => l.route)
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    const getPaths = routes
      .filter((r) => r.methods.get)
      .map((r) => r.path)
      .sort();

    assert.deepEqual(getPaths, [
      "/rovo/assignments",
      "/rovo/compare-players",
      "/rovo/pipeline-summary",
      "/rovo/player-profile",
      "/rovo/scouting-reports",
      "/rovo/scouting-targets",
    ]);
    // Read-only surface: no POST/PUT/PATCH/DELETE handlers.
    for (const route of routes) {
      for (const method of ["post", "put", "patch", "delete"]) {
        assert.equal(route.methods[method], undefined, method);
      }
    }
  });
});
