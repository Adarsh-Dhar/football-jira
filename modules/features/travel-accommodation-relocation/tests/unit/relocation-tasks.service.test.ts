import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RelocationTasksService } from "../../services/relocation-tasks.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRelocationTasks(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "relocation_tasks-1",
    club_id: CLUB,
    case_id: null,
    title: null,
    due_on: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_relocation_tasks", [row]);
  return row;
}

describe("RelocationTasksService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RelocationTasksService(db);

    const record = await service.create(CLUB, "user-1", {
      caseId: "test-caseId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.relocation_tasks.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRelocationTasks(db);
    const service = new RelocationTasksService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RelocationTasksService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRelocationTasks(db, { status: "done" });
    const service = new RelocationTasksService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "relocation_tasks-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.RELOCATION_TASKS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRelocationTasks(db, { status: "open" });
    const service = new RelocationTasksService(db);

    const record = await service.update(CLUB, "user-1", "relocation_tasks-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.relocation_tasks.done"),
    );
  });
});
