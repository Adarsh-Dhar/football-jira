import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TransferService } from "../../services/transfer.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTransfer(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "t-1",
    club_id: CLUB,
    title: "Summer move",
    player_id: null,
    other_club: null,
    direction: null,
    window_id: null,
    status: "negotiating",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_transfers", [row]);
  return row;
}

describe("TransferService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TransferService(db);

    const transfer = await service.create(CLUB, "user-1", { title: "Summer move" });

    assert.equal(transfer.clubId, CLUB);
    assert.equal(transfer.status, "negotiating");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.transfer.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTransfer(db);
    const service = new TransferService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TransferService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedTransfer(db, { status: "negotiating" });
    const service = new TransferService(db);

    const transfer = await service.approve(CLUB, "user-1", "t-1");

    assert.equal(transfer.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.transfer.approved"),
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTransfer(db, { status: "completed" });
    const service = new TransferService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "t-1", {
          status: "completed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.TRANSFER_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTransfer(db, { status: "approved" });
    const service = new TransferService(db);

    const transfer = await service.update(CLUB, "user-1", "t-1", {
      status: "completed",
    });

    assert.equal(transfer.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.transfer.completed"),
    );
  });
});
