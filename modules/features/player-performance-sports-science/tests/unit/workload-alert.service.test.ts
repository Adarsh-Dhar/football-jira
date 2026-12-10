import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { WorkloadAlertService } from "../../services/workload-alert.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("WorkloadAlertService", () => {
  it("creates an open alert and acknowledges it", async () => {
    const db = new FakeSqlClient();
    const service = new WorkloadAlertService(db);

    const alert = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      alertType: "high_training_load",
    });
    assert.equal(alert.status, "open");

    const acked = await service.update(CLUB, "user-1", alert.id, {
      status: "acknowledged",
    });
    assert.equal(acked.status, "acknowledged");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("perf.workload_alert.created"));
    assert.ok(eventTypes.includes("perf.workload_alert.acknowledged"));
  });

  it("walks open -> acknowledged -> resolved and locks resolved alerts", async () => {
    const db = new FakeSqlClient();
    const service = new WorkloadAlertService(db);

    const alert = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      alertType: "fatigue_risk",
    });
    await service.update(CLUB, "user-1", alert.id, {
      status: "acknowledged",
    });
    const resolved = await service.update(CLUB, "user-1", alert.id, {
      status: "resolved",
    });
    assert.equal(resolved.status, "resolved");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", alert.id, {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.WORKLOAD_ALERT_INVALID_TRANSITION,
    );
  });
});
