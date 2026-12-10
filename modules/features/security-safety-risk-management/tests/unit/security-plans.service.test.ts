import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SecurityPlansService } from "../../services/security-plans.service.ts";
import { SEC_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSecurityPlans(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "security_plans-1",
    club_id: CLUB,
    title: null,
    fixture_id: null,
    plan_type: null,
    document_key: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sec_security_plans", [row]);
  return row;
}

describe("SecurityPlansService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SecurityPlansService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sec.security_plans.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSecurityPlans(db);
    const service = new SecurityPlansService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SecurityPlansService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedSecurityPlans(db, { status: "draft" });
    const service = new SecurityPlansService(db);

    const record = await service.approve(CLUB, "user-1", "security_plans-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.security_plans.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSecurityPlans(db, { status: "approved" });
    const service = new SecurityPlansService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "security_plans-1", {
          status: "approved",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEC_ERROR_CODES.SECURITY_PLANS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSecurityPlans(db, { status: "draft" });
    const service = new SecurityPlansService(db);

    const record = await service.update(CLUB, "user-1", "security_plans-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sec.security_plans.approved"),
    );
  });
});
