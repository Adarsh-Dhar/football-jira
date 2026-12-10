import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { WorkPermitService } from "../../services/work-permit.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedWorkPermit(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "p-1",
    club_id: CLUB,
    title: "Work permit",
    player_id: null,
    permit_type: null,
    expires_on: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_work_permits", [row]);
  return row;
}

describe("WorkPermitService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new WorkPermitService(db);

    const workPermit = await service.create(CLUB, "user-1", { title: "Work permit" });

    assert.equal(workPermit.clubId, CLUB);
    assert.equal(workPermit.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.work_permit.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedWorkPermit(db);
    const service = new WorkPermitService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new WorkPermitService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedWorkPermit(db, { status: "expired" });
    const service = new WorkPermitService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "p-1", {
          status: "granted",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.WORK_PERMIT_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedWorkPermit(db, { status: "pending" });
    const service = new WorkPermitService(db);

    const workPermit = await service.update(CLUB, "user-1", "p-1", {
      status: "granted",
    });

    assert.equal(workPermit.status, "granted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.work_permit.granted"),
    );
  });
});
