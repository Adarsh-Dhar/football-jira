import assert from "node:assert/strict";
import { describe, it } from "node:test";

import dependencyEngineRoutes from "../../routes/index.ts";

interface Layer {
  route?: {
    path: string;
    methods: Record<string, boolean>;
    stack: { handle: (...args: never[]) => void }[];
  };
  handle?: { stack?: Layer[] } & ((...args: never[]) => void);
  regexp?: RegExp;
}

function collectRoutes(
  stack: Layer[],
  prefix = "",
): { method: string; path: string; guarded: boolean }[] {
  const out: {
    method: string;
    path: string;
    guarded: boolean;
  }[] = [];
  for (const layer of stack) {
    if (layer.route) {
      const guarded = layer.route.stack.some(
        (s) =>
          (s.handle as unknown as Record<string, unknown>)[
            "isDependencyEnginePermissionGuard"
          ] === true,
      );
      for (const [method, enabled] of Object.entries(
        layer.route.methods,
      )) {
        if (enabled) {
          out.push({
            method: method.toUpperCase(),
            path: `${prefix}${layer.route.path === "/" ? "" : layer.route.path}` || "/",
            guarded,
          });
        }
      }
    } else if (layer.handle && "stack" in layer.handle) {
      // Mounted sub-router: recover its mount path from regexp.
      const mount = layer.regexp?.source
        ?.replace(/^\^/, "")
        .replace(/\$$/, "")
        .replace(/\\\//g, "/")
        .replace(/\(\?\:\(\[\\\/\]\+\)\?\)/g, "")
        .replace(/\(\[\\\/\]\+\)\?/g, "")
        .replace(/\(\[\\\/\]\)\*/g, "")
        .replace(/\(\[\\\/\.\]\+\)\?/g, "")
        .replace(/\(\[\\\/\.\]\*\)/g, "")
        .replace(/\.\*/g, "")
        .replace(/\?/g, "")
        .replace(/\+/g, "")
        .replace(/\^|\$/g, "")
        .replace(/\(\?:|\)/g, "")
        .replace(/\[\\\/\]/g, "/")
        .replace(/\[\\\/\.\]/g, "/")
        .trim();
      out.push(
        ...collectRoutes(
          (layer.handle as { stack: Layer[] }).stack,
          prefix + (mount ?? ""),
        ),
      );
    }
  }
  return out;
}

describe("Route permission coverage", () => {
  it("every registered route requires a dependency-engine permission", () => {
    const routes = collectRoutes(
      (dependencyEngineRoutes as unknown as { stack: Layer[] }).stack,
    );
    assert.ok(
      routes.length >= 16,
      `expected at least 16 routes, got ${routes.length}`,
    );

    const unguarded = routes.filter((r) => !r.guarded);
    assert.deepEqual(
      unguarded.map((r) => `${r.method} ${r.path}`),
      [],
      "routes missing a permission guard",
    );
  });
});
