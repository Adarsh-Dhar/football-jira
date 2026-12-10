import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ObjectiveService } from "../../services/objective.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ObjectiveService", () => {
  it("creates an active objective and marks it achieved", async () => {
    const db = new FakeSqlClient();
    const service = new ObjectiveService(db);

    const objective = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      title: "Improve repeat sprint ability",
      reviewOn: "2026-04-01",
    });
    assert.equal(objective.status, "active");

    const achieved = await service.update(CLUB, "user-1", objective.id, {
      status: "achieved",
    });
    assert.equal(achieved.status, "achieved");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.objective.achieved"),
    );
  });

  it("locks terminal objectives", async () => {
    const db = new FakeSqlClient();
    const service = new ObjectiveService(db);

    const objective = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      title: "Old objective",
    });
    await service.update(CLUB, "user-1", objective.id, {
      status: "dropped",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", objective.id, {
          title: "Rename",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PERF_ERROR_CODES.OBJECTIVE_INVALID_TRANSITION,
    );
  });
});
