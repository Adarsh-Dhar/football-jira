import assert from "node:assert/strict";
import { describe, it } from "node:test";

import router from "./rovo-routes.ts";

describe("legacy rovo routes", () => {
  it("is a single catch-all stub with no data handlers", () => {
    const stack = (router as unknown as { stack: { route?: unknown }[] }).stack;
    assert.equal(stack.length, 1);
    assert.equal(stack[0]?.route, undefined);
  });
});
