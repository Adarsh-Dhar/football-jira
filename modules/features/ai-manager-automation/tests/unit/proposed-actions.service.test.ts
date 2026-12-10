import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ProposedActionsService } from "../../services/proposed-actions.service.ts";
import { AUTOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedProposedActions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "proposed_actions-1",
    club_id: CLUB,
    title: null,
    run_id: null,
    action_type: null,
    decided_by_id: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("autom_proposed_actions", [row]);
  return row;
}

describe("ProposedActionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ProposedActionsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "proposed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "autom.proposed_actions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedProposedActions(db);
    const service = new ProposedActionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ProposedActionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedProposedActions(db, { status: "proposed" });
    const service = new ProposedActionsService(db);

    const record = await service.approve(CLUB, "user-1", "proposed_actions-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.proposed_actions.approved"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedProposedActions(db, { status: "proposed" });
    const service = new ProposedActionsService(db);

    const record = await service.reject(CLUB, "user-1", "proposed_actions-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.proposed_actions.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedProposedActions(db, { status: "rejected" });
    const service = new ProposedActionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "proposed_actions-1", {
          status: "proposed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AUTOM_ERROR_CODES.PROPOSED_ACTIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedProposedActions(db, { status: "proposed" });
    const service = new ProposedActionsService(db);

    const record = await service.update(CLUB, "user-1", "proposed_actions-1", {
      status: "approved",
    });

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "autom.proposed_actions.approved"),
    );
  });
});
