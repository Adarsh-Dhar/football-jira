import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Request, Response } from "express";

import {
  confidentialWriteCheck,
  confidentialFieldFilter,
} from "./response-filter.ts";
import { registerSensitiveFields } from "./field-policy.ts";

registerSensitiveFields("write-test", [
  { field: "diagnosis", cls: "clinical" },
  { field: "notes", cls: "welfare" },
]);

function fakeReq(body: unknown, permissions: string[]): Request {
  return {
    body,
    auth: { userId: "u1", permissions },
  } as unknown as Request;
}

function fakeRes() {
  const res = {
    statusCode: 200,
    payload: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.payload = body;
      return this;
    },
  };
  return res as unknown as Response & {
    statusCode: number;
    payload: unknown;
  };
}

describe("confidentialWriteCheck", () => {
  it("rejects bodies containing restricted fields without the grant", () => {
    const res = fakeRes();
    const ok = confidentialWriteCheck(
      "write-test",
      fakeReq({ diagnosis: "sprain" }, ["write-test.read"]),
      res,
    );
    assert.equal(ok, false);
    assert.equal(res.statusCode, 403);
  });

  it("rejects nested and array occurrences", () => {
    const res = fakeRes();
    const ok = confidentialWriteCheck(
      "write-test",
      fakeReq(
        { items: [{ label: "x", notes: "private" }] },
        [],
      ),
      res,
    );
    assert.equal(ok, false);
    assert.equal(res.statusCode, 403);
  });

  it("rejects writes when only the restricted READ grant is held", () => {
    // Viewing confidential data must not imply changing it.
    const res = fakeRes();
    const ok = confidentialWriteCheck(
      "write-test",
      fakeReq(
        { diagnosis: "sprain", notes: "ok" },
        [
          "write-test.restricted.clinical.read",
          "write-test.restricted.welfare.read",
        ],
      ),
      res,
    );
    assert.equal(ok, false);
    assert.equal(res.statusCode, 403);
  });

  it("allows restricted fields when the class WRITE permission is held", () => {
    const res = fakeRes();
    const ok = confidentialWriteCheck(
      "write-test",
      fakeReq(
        { diagnosis: "sprain", notes: "ok" },
        [
          "write-test.restricted.clinical.update",
          "write-test.restricted.welfare.update",
        ],
      ),
      res,
    );
    assert.equal(ok, true);
  });

  it("allows ordinary fields and empty bodies", () => {
    for (const body of [
      { title: "session", count: 3 },
      {},
      undefined,
      null,
      ["a", "b"],
    ]) {
      const res = fakeRes();
      assert.equal(
        confidentialWriteCheck("write-test", fakeReq(body, []), res),
        true,
      );
    }
  });
});

describe("confidentialFieldFilter lazy permissions", () => {
  it("resolves permissions at response time, after auth ran", () => {
    // Simulates the real ordering: the filter middleware runs before
    // the domain router's authenticate(), so req.auth is only set
    // later. The wrapped res.json must read permissions lazily.
    const req = { headers: {} } as unknown as Request;
    const res = fakeRes();
    const next = () => undefined;

    confidentialFieldFilter("write-test")(req, res, next);

    // Auth populates req.auth after the middleware already ran.
    (req as Request & { auth?: { permissions: string[] } }).auth = {
      permissions: [],
    };

    // The middleware replaced res.json; call it with a record.
    res.json({
      id: "r1",
      diagnosis: "hidden",
      label: "shown",
    });

    const payload = res.payload as Record<string, unknown>;
    assert.equal(payload.id, "r1");
    assert.equal(payload.label, "shown");
    assert.equal("diagnosis" in payload, false);
  });
});
