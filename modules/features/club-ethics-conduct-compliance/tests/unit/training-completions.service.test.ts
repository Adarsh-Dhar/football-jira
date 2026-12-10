import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TrainingCompletionsService } from "../../services/training-completions.service.ts";
import { ETHICS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTrainingCompletions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "training_completions-1",
    club_id: CLUB,
    course_id: null,
    person_id: null,
    completed_on: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ethics_training_completions", [row]);
  return row;
}

describe("TrainingCompletionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingCompletionsService(db);

    const record = await service.create(CLUB, "user-1", {
      courseId: "test-courseId",
      personId: "test-personId",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ethics.training_completions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTrainingCompletions(db);
    const service = new TrainingCompletionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingCompletionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
