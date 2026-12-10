import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RecoveryActivityService } from "../../services/recovery-activity.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("RecoveryActivityService", () => {
  it("schedules a recovery activity and marks it done", async () => {
    const db = new FakeSqlClient();
    const service = new RecoveryActivityService(db);

    const activity = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      activity: "Compression boots",
      scheduledAt: "2026-03-02T18:00:00.000Z",
    });
    assert.equal(activity.status, "scheduled");

    const done = await service.update(CLUB, "user-1", activity.id, {
      status: "done",
    });
    assert.equal(done.status, "done");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.recovery_activity.done"),
    );
  });

  it("rejects status rewinds", async () => {
    const db = new FakeSqlClient();
    const service = new RecoveryActivityService(db);

    const activity = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      activity: "Cold water immersion",
    });
    await service.update(CLUB, "user-1", activity.id, {
      status: "skipped",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", activity.id, {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.RECOVERY_ACTIVITY_INVALID_TRANSITION,
    );
  });
});
