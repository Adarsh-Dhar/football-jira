import { describe, expect, it, vi } from "vitest";

// FixtureCentre and its children import UI Kit components; stub the
// whole module so the tab contract can be checked without a DOM or
// Forge runtime.
vi.mock("@forge/react", () => {
  const stub = () => null;
  return new Proxy(
    {},
    {
      get: (target, prop) => {
        if (prop === "__esModule") return true;
        if (prop === "then" || prop === "catch" || prop === "finally") {
          return undefined;
        }
        if (typeof prop === "symbol") return undefined;
        if (!(prop in target)) target[prop] = stub;
        return target[prop];
      },
    },
  );
});

import { TABS } from "../components/navigation/FixtureCentre";

describe("fixture workspace tabs", () => {
  it("exposes exactly Overview, Runbook and Changes", () => {
    expect(TABS.map((t) => t.id)).toEqual(["overview", "runbook", "changes"]);
    expect(TABS.map((t) => t.label)).toEqual(["Overview", "Runbook", "Changes"]);
  });
});
