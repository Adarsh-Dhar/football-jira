import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FitnessResultService } from "../../services/fitness-result.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("FitnessResultService", () => {
  it("records a result against an existing test", async () => {
    const db = new FakeSqlClient();
    db.seed("perf_fitness_tests", [
      {
        id: "test-1",
        club_id: CLUB,
        test_name: "Yo-Yo IR2",
        scheduled_on: "2026-03-10",
        status: "completed",
        created_at: "2026-03-01T00:00:00.000Z",
        updated_at: "2026-03-10T00:00:00.000Z",
      },
    ]);
    const service = new FitnessResultService(db);

    const result = await service.create(CLUB, "user-1", {
      testId: "test-1",
      playerId: "player-1",
      resultValue: 1840,
    });

    assert.equal(result.testId, "test-1");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.fitness_result.created"),
    );
  });

  it("rejects results for unknown tests", async () => {
    const db = new FakeSqlClient();
    const service = new FitnessResultService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          testId: "missing",
          playerId: "player-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.FITNESS_RESULT_TEST_NOT_FOUND,
    );
  });
});
