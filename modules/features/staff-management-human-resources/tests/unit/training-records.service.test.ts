import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TrainingRecordsService } from "../../services/training-records.service.ts";
import { HR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedTrainingRecords(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "training_records-1",
    club_id: CLUB,
    staff_id: null,
    course: null,
    completed_on: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("hr_training_records", [row]);
  return row;
}

describe("TrainingRecordsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingRecordsService(db);

    const record = await service.create(CLUB, "user-1", {
      staffId: "test-staffId",
      course: "test-course",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "hr.training_records.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTrainingRecords(db);
    const service = new TrainingRecordsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingRecordsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
