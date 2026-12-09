import assert from "node:assert/strict";
import { describe, it } from "node:test";

import academyRoutes from "../../routes/index.ts";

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
            "isAcademyPermissionGuard"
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
  it("every registered route requires an academy permission", () => {
    const routes = collectRoutes(
      (academyRoutes as unknown as { stack: Layer[] }).stack,
    );
    assert.ok(routes.length > 100, `expected many routes, got ${routes.length}`);

    // POST /trials/applications is the public intake for
    // external applicants — deliberately registered before the
    // auth middleware and guarded by its own validation/rate
    // limiting instead of a permission.
    // POST /contracts/webhooks/docusign is called by DocuSign's
    // servers; it is authenticated by the webhook signature
    // check inside the handler rather than a user permission.
    const PUBLIC_ROUTES = new Set([
      "POST /applications",
      "POST /webhooks/docusign",
    ]);
    const unguarded = routes.filter(
      (r) => !r.guarded && !PUBLIC_ROUTES.has(`${r.method} ${r.path}`),
    );
    assert.deepEqual(
      unguarded.map((r) => `${r.method} ${r.path}`),
      [],
      "routes missing a permission guard",
    );
  });
});
