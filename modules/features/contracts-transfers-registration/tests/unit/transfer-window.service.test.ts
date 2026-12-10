import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TransferWindowService } from "../../services/transfer-window.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTransferWindow(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "w-1",
    club_id: CLUB,
    title: "January window",
    opens_on: null,
    closes_on: null,
    status: "upcoming",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_transfer_windows", [row]);
  return row;
}

describe("TransferWindowService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TransferWindowService(db);

    const transferWindow = await service.create(CLUB, "user-1", { title: "January window", opensOn: "2026-01-01", closesOn: "2026-01-31" });

    assert.equal(transferWindow.clubId, CLUB);
    assert.equal(transferWindow.status, "upcoming");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.transfer_window.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTransferWindow(db);
    const service = new TransferWindowService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TransferWindowService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTransferWindow(db, { status: "closed" });
    const service = new TransferWindowService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "w-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.TRANSFER_WINDOW_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTransferWindow(db, { status: "upcoming" });
    const service = new TransferWindowService(db);

    const transferWindow = await service.update(CLUB, "user-1", "w-1", {
      status: "open",
    });

    assert.equal(transferWindow.status, "open");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.transfer_window.opened"),
    );
  });
});
