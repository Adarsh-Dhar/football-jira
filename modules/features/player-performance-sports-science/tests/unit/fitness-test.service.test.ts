import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FitnessTestService } from "../../services/fitness-test.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("FitnessTestService", () => {
  it("creates a planned fitness test", async () => {
    const db = new FakeSqlClient();
    const service = new FitnessTestService(db);

    const test = await service.create(CLUB, "user-1", {
      testName: "Yo-Yo IR2",
      scheduledOn: "2026-03-10",
    });

    assert.equal(test.status, "planned");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.fitness_test.created"),
    );
  });

  it("completes a planned test and rejects edits afterwards", async () => {
    const db = new FakeSqlClient();
    const service = new FitnessTestService(db);

    const test = await service.create(CLUB, "user-1", {
      testName: "Sprint test",
    });
    const completed = await service.update(CLUB, "user-1", test.id, {
      status: "completed",
    });
    assert.equal(completed.status, "completed");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", test.id, {
          testName: "Renamed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.FITNESS_TEST_INVALID_TRANSITION,
    );
  });
});
