import assert from "node:assert/strict";
import { describe, it } from "node:test";

import medpRoutes from "../../routes/index.ts";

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
            "isMedpPermissionGuard"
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
  it("every registered route requires a medp permission", () => {
    const routes = collectRoutes(
      (medpRoutes as unknown as { stack: Layer[] }).stack,
    );
    assert.ok(routes.length >= 40, `expected many routes, got ${routes.length}`);

    const unguarded = routes.filter((r) => !r.guarded);
    assert.deepEqual(
      unguarded.map((r) => `${r.method} ${r.path}`),
      [],
      "routes missing a permission guard",
    );
  });

  it("every route sits behind authenticate + club context", () => {
    // The domain routers all start with
    // router.use(authenticate(), requireClubContext()) - verify
    // by checking each mounted sub-router has router-level
    // middleware before its routes.
    const root = medpRoutes as unknown as {
      stack: Layer[];
    };
    const subRouters = root.stack.filter(
      (l) => l.handle && "stack" in l.handle,
    );
    assert.ok(subRouters.length >= 10);

    for (const sub of subRouters) {
      const stack = (sub.handle as { stack: Layer[] }).stack;
      // router.use layers appear before route layers.
      const firstRouteIndex = stack.findIndex((l) => l.route);
      const useLayers = stack.slice(0, firstRouteIndex);
      assert.ok(
        useLayers.length >= 2,
        "sub-router missing router-level middleware",
      );
    }
  });

  it("restricted resources use medp.restricted.* permissions", async () => {
    const { Permission } = await import("../../policies/permissions.ts");
    assert.ok(Permission.AppointmentsRead.startsWith("medp.restricted."));
    assert.ok(Permission.ClearanceRequestsRead.startsWith("medp.restricted."));
    assert.ok(Permission.SystemLinksManage.startsWith("medp.restricted."));
    assert.ok(Permission.ClearanceRequestsApprove.includes("approve"));
  });
});
