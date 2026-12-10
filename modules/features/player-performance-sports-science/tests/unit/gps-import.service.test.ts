import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { GpsImportService } from "../../services/gps-import.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("GpsImportService", () => {
  it("creates a pending GPS import and emits an outbox event", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const gpsImport = await service.create(CLUB, "user-1", {
      source: "gps_tracker",
      sessionRef: "session-42",
    });

    assert.equal(gpsImport.status, "pending");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.gps_import.created"),
    );
  });

  it("walks pending -> processed and blocks further edits", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const created = await service.create(CLUB, "user-1", {
      source: "wearable",
    });

    const processed = await service.update(CLUB, "user-1", created.id, {
      status: "processed",
    });
    assert.equal(processed.status, "processed");

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          source: "other",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.GPS_IMPORT_INVALID_TRANSITION,
    );
  });

  it("allows failed imports to be retried back to pending", async () => {
    const db = new FakeSqlClient();
    const service = new GpsImportService(db);

    const created = await service.create(CLUB, "user-1", {
      source: "manual_import",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "failed",
    });
    const retried = await service.update(CLUB, "user-1", created.id, {
      status: "pending",
    });
    assert.equal(retried.status, "pending");
  });
});
