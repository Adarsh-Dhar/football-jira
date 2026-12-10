import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TrainingLoadService } from "../../services/training-load.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("TrainingLoadService", () => {
  it("creates a training load record", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingLoadService(db);

    const load = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      loadDate: "2026-03-01",
      loadValue: 420,
      loadUnit: "au",
    });

    assert.equal(load.playerId, "player-1");
    assert.equal(load.loadValue, 420);
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.training_load.created"),
    );
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TrainingLoadService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PERF_ERROR_CODES.TRAINING_LOAD_NOT_FOUND,
    );
  });
});
