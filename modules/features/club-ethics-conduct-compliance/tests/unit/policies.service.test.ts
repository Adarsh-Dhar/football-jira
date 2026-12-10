import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { PoliciesService } from "../../services/policies.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedPolicies(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "policies-1",
    club_id: CLUB,
    title: null,
    policy_type: null,
    version: null,
    effective_from: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_policies", [row]);
  return row;
}

describe("PoliciesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new PoliciesService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      policyType: "test-policyType",
      version: "test-version",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.policies.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedPolicies(db);
    const service = new PoliciesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new PoliciesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a active event", async () => {
    const db = new FakeSqlClient();
    seedPolicies(db, { status: "draft" });
    const service = new PoliciesService(db);

    const record = await service.approve(CLUB, "user-1", "policies-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.policies.active"),
    );
  });

  it("Reject emits a active event", async () => {
    const db = new FakeSqlClient();
    seedPolicies(db, { status: "draft" });
    const service = new PoliciesService(db);

    const record = await service.reject(CLUB, "user-1", "policies-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.policies.active"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedPolicies(db, { status: "retired" });
    const service = new PoliciesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "policies-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ETHICS_ERROR_CODES.POLICIES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedPolicies(db, { status: "draft" });
    const service = new PoliciesService(db);

    const record = await service.update(CLUB, "user-1", "policies-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ethics.policies.active"),
    );
  });
});
