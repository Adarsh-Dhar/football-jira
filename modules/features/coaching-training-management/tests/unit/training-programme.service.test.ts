import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TrainingProgrammeService } from "../../services/training-programme.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedProgramme(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "prog-1",
    club_id: CLUB,
    title: "Spring Development Block",
    start_on: "2026-03-01",
    end_on: "2026-05-31",
    matchweek_ref: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_training_programmes", [row]);
  return row;
}

describe("TrainingProgrammeService", () => {
  it("creates a draft programme and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingProgrammeService(db);

    const programme = await service.create(CLUB, "user-1", {
      title: "Spring Development Block",
      startOn: "2026-03-01",
      endOn: "2026-05-31",
      matchweekRef: "MW-12",
    });

    assert.equal(programme.status, "draft");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_programme.created"),
    );
  });

  it("rejects programmes whose end precedes their start", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingProgrammeService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          title: "Bad Block",
          startOn: "2026-05-31",
          endOn: "2026-03-01",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_DATES,
    );
  });

  it("activates a draft programme and emits an activated event", async () => {
    const db = new FakeSqlClient();
    seedProgramme(db);
    const service = new TrainingProgrammeService(db);

    const updated = await service.update(CLUB, "user-1", "prog-1", {
      status: "active",
    });

    assert.equal(updated.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_programme.activated"),
    );
  });

  it("completes an active programme and emits a completed event", async () => {
    const db = new FakeSqlClient();
    seedProgramme(db, { status: "active" });
    const service = new TrainingProgrammeService(db);

    const updated = await service.update(CLUB, "user-1", "prog-1", {
      status: "completed",
    });

    assert.equal(updated.status, "completed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.training_programme.completed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedProgramme(db, { status: "completed" });
    const service = new TrainingProgrammeService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "prog-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_STATUS,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedProgramme(db);
    const service = new TrainingProgrammeService(db);

    await assert.rejects(
      () => service.get("other-club", "prog-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COACH_ERROR_CODES.TRAINING_PROGRAMME_NOT_FOUND,
    );
  });
});
