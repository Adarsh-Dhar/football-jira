import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DelegationsService } from "../../services/delegations.service.ts";
import { GOV_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDelegations(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "delegations-1",
    club_id: CLUB,
    delegator_id: null,
    delegate_id: null,
    scope: null,
    starts_on: null,
    ends_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("gov_delegations", [row]);
  return row;
}

describe("DelegationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DelegationsService(db);

    const record = await service.create(CLUB, "user-1", {
      delegatorId: "test-delegatorId",
      delegateId: "test-delegateId",
      scope: "test-scope",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "gov.delegations.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDelegations(db);
    const service = new DelegationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DelegationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a active event", async () => {
    const db = new FakeSqlClient();
    seedDelegations(db, { status: "revoked" });
    const service = new DelegationsService(db);

    const record = await service.approve(CLUB, "user-1", "delegations-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.delegations.active"),
    );
  });

  it("Reject emits a active event", async () => {
    const db = new FakeSqlClient();
    seedDelegations(db, { status: "revoked" });
    const service = new DelegationsService(db);

    const record = await service.reject(CLUB, "user-1", "delegations-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.delegations.active"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDelegations(db, { status: "expired" });
    const service = new DelegationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "delegations-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === GOV_ERROR_CODES.DELEGATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDelegations(db, { status: "active" });
    const service = new DelegationsService(db);

    const record = await service.update(CLUB, "user-1", "delegations-1", {
      status: "expired",
    });

    assert.equal(record.status, "expired");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "gov.delegations.expired"),
    );
  });
});
