import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { OffboardingTasksService } from "../../services/offboarding-tasks.service.ts";
import { HR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedOffboardingTasks(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "offboarding_tasks-1",
    club_id: CLUB,
    staff_id: null,
    title: null,
    due_on: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("hr_offboarding_tasks", [row]);
  return row;
}

describe("OffboardingTasksService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new OffboardingTasksService(db);

    const record = await service.create(CLUB, "user-1", {
      staffId: "test-staffId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "hr.offboarding_tasks.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedOffboardingTasks(db);
    const service = new OffboardingTasksService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new OffboardingTasksService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedOffboardingTasks(db, { status: "done" });
    const service = new OffboardingTasksService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "offboarding_tasks-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === HR_ERROR_CODES.OFFBOARDING_TASKS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedOffboardingTasks(db, { status: "open" });
    const service = new OffboardingTasksService(db);

    const record = await service.update(CLUB, "user-1", "offboarding_tasks-1", {
      status: "done",
    });

    assert.equal(record.status, "done");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "hr.offboarding_tasks.done"),
    );
  });
});
